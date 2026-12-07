import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';
import {
  BRIDGE_BOUNDS,
  RIVER_EXTENT,
  RIVER_FOOTBRIDGES,
  RIVER_STEPPING_FORD_Z,
  getRiverCenterX,
  getRiverFootbridgeBounds,
  getRiverSteppingStones,
  groundHeightAt,
} from './worldLogic';
import { AnimatedWaterController, WORLD_HAZE_UNIFORMS, sampleTerrainMeshHeight } from './mountainAndTerrain';
import { applyRealisticWaterShader } from './waterShader';
import { getCachedTexture } from './meshOptimization';

const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

function isNearAnyRiverCrossing(z: number, padBridge = 6.2, padFord = 3.2): boolean {
  if (Math.abs(z - BRIDGE_BOUNDS.centerZ) < padBridge) return true;
  if (z >= 224 && z <= 376) return true;
  for (let i = 0; i < RIVER_FOOTBRIDGES.length; i++) {
    if (Math.abs(z - RIVER_FOOTBRIDGES[i].centerZ) < padBridge) return true;
  }
  for (let i = 0; i < RIVER_STEPPING_FORD_Z.length; i++) {
    if (Math.abs(z - RIVER_STEPPING_FORD_Z[i]) < padFord) return true;
  }
  return false;
}

function createSculptedRiverRockGeometry(seed: number, flattenBottom = true): THREE.BufferGeometry {
  // Smooth indexed SphereGeometry avoids faceted non-indexed flat-shaded Icosahedron triangles
  const geo = new THREE.SphereGeometry(1.0, 18, 12);
  if (geo.attributes.uv) {
    geo.setAttribute('uv1', geo.attributes.uv.clone());
  }
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 2.4 + seed) * Math.cos(vz * 2.7 - seed * 0.7);
    const n2 = Math.sin(vy * 3.8 + vx * 3.1 + seed * 1.9);
    const disp = 0.86 + 0.14 * n1 + 0.06 * n2;
    let ny = vy * disp * 0.76;
    if (flattenBottom && ny < -0.22) {
      ny = -0.22 + (ny + 0.22) * 0.55;
    }
    pos.setXYZ(i, vx * disp, ny, vz * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSteppingStoneGeometry(): THREE.BufferGeometry {
  // Flat-topped chamfered boulder slab: top surface strictly at local y = 0.0, extending down to -1.05
  const geo = new THREE.CylinderGeometry(0.96, 1.12, 1.05, 14, 3);
  geo.translate(0, -0.525, 0);
  if (geo.attributes.uv) {
    geo.setAttribute('uv1', geo.attributes.uv.clone());
  }
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const radialWobble = 1.0 + 0.07 * Math.sin(ang * 3.0 + 0.6) + 0.04 * Math.cos(ang * 5.0 - 0.9);
    // Keep top rim flat at y = 0 for secure footing; bevel outer sides slightly
    const isTopFace = vy > -0.04;
    const scaleR = isTopFace ? radialWobble * 0.98 : radialWobble;
    pos.setXYZ(i, vx * scaleR, vy, vz * scaleR);
  }
  geo.computeVertexNormals();
  return geo;
}

function createWetRiverRockMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.82,
    color: 0xc2beb6,
    roughness: 0.72,
    metalness: 0.05,
  });

  mat.customProgramCacheKey = () => 'river-wet-moss-rock-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      varying vec3 vRockWorldPos;
      varying vec3 vRockWorldNorm;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `#ifdef USE_INSTANCING
         vec4 rwPos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
         vRockWorldNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
       #else
         vec4 rwPos = modelMatrix * vec4(transformed, 1.0);
         vRockWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
       #endif
       vRockWorldPos = rwPos.xyz;
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      varying vec3 vRockWorldPos;
      varying vec3 vRockWorldNorm;
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float rockWaterY = ${RIVER_EXTENT.waterY.toFixed(2)};
         float rockSplashMask = 1.0 - smoothstep(rockWaterY - 0.05, rockWaterY + 0.36, vRockWorldPos.y);
         float rockSubmergeMask = 1.0 - smoothstep(rockWaterY - 0.35, rockWaterY + 0.02, vRockWorldPos.y);
         // Damp darkened stone zone near water + cool turquoise underwater tint
         diffuseColor.rgb *= mix(1.0, 0.48, rockSplashMask);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.68, 0.92, 0.94), rockSubmergeMask * 0.45);
         // Soft river-bank moss on upward-facing damp stone crests just above water
         float mossNoise = fract(sin(dot(floor(vRockWorldPos.xz * 3.0), vec2(12.9898, 78.233))) * 43758.5453);
         float mossUp = smoothstep(0.55, 0.90, vRockWorldNorm.y);
         float mossBand = smoothstep(rockWaterY + 0.05, rockWaterY + 0.25, vRockWorldPos.y) * (1.0 - smoothstep(rockWaterY + 0.55, rockWaterY + 1.1, vRockWorldPos.y));
         float mossMask = mossUp * mossBand * smoothstep(0.25, 0.75, mossNoise) * 0.62;
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.34, 0.14), mossMask);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float rockWetR = 1.0 - smoothstep(${RIVER_EXTENT.waterY.toFixed(2)} - 0.04, ${RIVER_EXTENT.waterY.toFixed(2)} + 0.32, vRockWorldPos.y);
         roughnessFactor = mix(roughnessFactor, 0.18, rockWetR * 0.88);`,
      );
  };
  return mat;
}

function buildRusticFootbridges(
  group: THREE.Group,
  textures: ProceduralTextureSet,
  rockMat: THREE.MeshStandardMaterial,
): void {
  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0x825533,
    roughness: 0.78,
    metalness: 0.04,
  });

  const darkBeamMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0x56351f,
    roughness: 0.84,
    metalness: 0.04,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    roughnessMap: textures.cobbleRough,
    color: 0x9b968c,
    roughness: 0.88,
    metalness: 0.04,
  });

  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xa6895a,
    roughness: 0.9,
  });

  const flagPalette = [0x2a6fb8, 0xf2f0eb, 0xc83e2b, 0x3b8c4c, 0xe5ad28];
  const flagInstMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  for (const fb of RIVER_FOOTBRIDGES) {
    const bGroup = new THREE.Group();
    const bounds = getRiverFootbridgeBounds(fb);
    const cx = bounds.centerX;
    const cz = fb.centerZ;
    const span = fb.spanHalfX * 2;
    const deckW = fb.halfWidth * 2 - 0.2;

    // 1. Dry-stone masonry abutment piers & entry thresholds at both riverbanks
    for (const side of [-1, 1] as const) {
      const endX = cx + side * fb.spanHalfX;
      const bankG = groundHeightAt(endX + side * 1.1, cz);
      const baseH = Math.max(0.65, fb.baseY - bankG + 0.52);
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, baseH, fb.halfWidth * 2 + 0.65),
        stoneMat,
      );
      pier.position.set(endX + side * 0.65, fb.baseY - baseH * 0.5 - 0.01, cz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      bGroup.add(pier);

      // Stone coping cheek bollards flanking bridge mouth
      for (const zSide of [-1, 1] as const) {
        const bollard = new THREE.Mesh(
          new THREE.BoxGeometry(0.64, 0.92, 0.64),
          stoneMat,
        );
        bollard.position.set(
          endX + side * 0.45,
          fb.baseY + 0.46,
          cz + zSide * (fb.halfWidth + 0.05),
        );
        bollard.castShadow = true;
        bollard.receiveShadow = true;
        bGroup.add(bollard);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.14, 0.76),
          rockMat,
        );
        cap.position.set(
          endX + side * 0.45,
          fb.baseY + 0.96,
          cz + zSide * (fb.halfWidth + 0.05),
        );
        cap.castShadow = true;
        bGroup.add(cap);
      }
    }

    // 2. Watertight arched collision deck slab (hidden thickness below plank tops, keeps raycast floor exact)
    const segs = 28;
    const deckPos: number[] = [];
    const deckIndices: number[] = [];
    const halfD = (deckW - 0.25) * 0.5;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const px = cx - fb.spanHalfX + t * span;
      const py = fb.baseY + Math.sin(t * Math.PI) * fb.archLift - 0.03;
      deckPos.push(px, py, cz - halfD);
      deckPos.push(px, py, cz + halfD);
      deckPos.push(px, py - 0.14, cz - halfD);
      deckPos.push(px, py - 0.14, cz + halfD);
    }
    for (let s = 0; s < segs; s++) {
      const a = s * 4;
      const b = (s + 1) * 4;
      // Top face
      deckIndices.push(a, a + 1, b, a + 1, b + 1, b);
      // Bottom face
      deckIndices.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
      // North side
      deckIndices.push(a, b, a + 2, a + 2, b, b + 2);
      // South side
      deckIndices.push(a + 1, a + 3, b + 1, a + 3, b + 3, b + 1);
    }
    const deckCollisionGeo = new THREE.BufferGeometry();
    deckCollisionGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPos, 3));
    deckCollisionGeo.setIndex(deckIndices);
    deckCollisionGeo.computeVertexNormals();
    const deckCollisionMesh = new THREE.Mesh(deckCollisionGeo, darkBeamMat);
    deckCollisionMesh.castShadow = true;
    deckCollisionMesh.receiveShadow = true;
    bGroup.add(deckCollisionMesh);

    // 3. Individual weathered Sal-timber cross-planks following the arch
    const plankCount = 40;
    const plankGeo = new THREE.BoxGeometry(0.42, 0.065, deckW);
    const plankInst = new THREE.InstancedMesh(plankGeo, timberMat, plankCount);
    plankInst.castShadow = true;
    plankInst.receiveShadow = true;
    plankInst.userData.nonCollidable = true;
    for (let p = 0; p < plankCount; p++) {
      const t = (p + 0.5) / plankCount;
      const px = cx - fb.spanHalfX + t * span;
      const py = fb.baseY + Math.sin(t * Math.PI) * fb.archLift;
      const slope = (Math.PI / span) * Math.cos(t * Math.PI) * fb.archLift;
      const tilt = Math.atan(slope);
      _vec3.set(px, py - 0.025, cz);
      _quat.setFromEuler(_euler.set(0, 0, tilt));
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      plankInst.setMatrixAt(p, _mat4);
      const tone = 0.85 + ((p * 7) % 5) * 0.06;
      _color.setRGB(tone, tone * 0.96, tone * 0.92);
      plankInst.setColorAt(p, _color);
    }
    plankInst.instanceMatrix.needsUpdate = true;
    if (plankInst.instanceColor) plankInst.instanceColor.needsUpdate = true;
    plankInst.computeBoundingSphere();
    bGroup.add(plankInst);

    // 4. Curved twin under-deck Sal-wood arch stringer beams + side curb rails
    for (const zOff of [-1.45, 1.45]) {
      const beamPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 16; s++) {
        const t = s / 16;
        const px = cx - fb.spanHalfX + t * span;
        const py = fb.baseY + Math.sin(t * Math.PI) * fb.archLift - 0.16;
        beamPts.push(new THREE.Vector3(px, py, cz + zOff));
      }
      const curve = new THREE.CatmullRomCurve3(beamPts);
      const beamMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.14, 6, false), darkBeamMat);
      beamMesh.castShadow = true;
      beamMesh.userData.nonCollidable = true;
      bGroup.add(beamMesh);
    }

    // 5. Mortised timber balustrade posts, twin handrails, and small Nepali prayer flags
    const postCount = 9;
    for (const zSide of [-1, 1] as const) {
      const railZ = cz + zSide * (fb.halfWidth - 0.16);
      const topPts: THREE.Vector3[] = [];
      const midPts: THREE.Vector3[] = [];
      for (let k = 0; k < postCount; k++) {
        const t = (k + 0.5) / postCount;
        const px = cx - fb.spanHalfX + 0.7 + t * (span - 1.4);
        const py = fb.baseY + Math.sin(t * Math.PI) * fb.archLift;
        const postH = 0.96;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, postH, 0.14), darkBeamMat);
        post.position.set(px, py + postH * 0.5 - 0.04, railZ);
        post.castShadow = true;
        post.userData.nonCollidable = true;
        bGroup.add(post);

        const capKnob = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.18), timberMat);
        capKnob.position.set(px, py + postH, railZ);
        capKnob.userData.nonCollidable = true;
        bGroup.add(capKnob);

        topPts.push(new THREE.Vector3(px, py + 0.88, railZ));
        midPts.push(new THREE.Vector3(px, py + 0.46, railZ));
      }
      const topCurve = new THREE.CatmullRomCurve3(topPts);
      const midCurve = new THREE.CatmullRomCurve3(midPts);
      const topRail = new THREE.Mesh(new THREE.TubeGeometry(topCurve, 28, 0.055, 6, false), timberMat);
      const midRail = new THREE.Mesh(new THREE.TubeGeometry(midCurve, 28, 0.036, 5, false), ropeMat);
      topRail.castShadow = true;
      topRail.userData.nonCollidable = true;
      midRail.userData.nonCollidable = true;
      bGroup.add(topRail, midRail);

      // Prayer flags slung beneath the handrail between center posts (InstancedMesh for low draw calls)
      const flagGeo = new THREE.PlaneGeometry(0.24, 0.30);
      const flagCount = 16;
      const flagInst = new THREE.InstancedMesh(flagGeo, flagInstMat, flagCount);
      flagInst.userData.nonCollidable = true;
      for (let f = 0; f < flagCount; f++) {
        const ft = 0.14 + (f / 15) * 0.72;
        const pt = topCurve.getPoint(ft);
        _vec3.set(pt.x, pt.y - 0.18, railZ + zSide * 0.02);
        _quat.setFromEuler(_euler.set(0, 0, Math.sin(f * 1.4) * 0.14));
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3, _quat, _scale);
        flagInst.setMatrixAt(f, _mat4);
        _color.setHex(flagPalette[f % flagPalette.length]);
        flagInst.setColorAt(f, _color);
      }
      flagInst.instanceMatrix.needsUpdate = true;
      if (flagInst.instanceColor) flagInst.instanceColor.needsUpdate = true;
      flagInst.computeBoundingSphere();
      bGroup.add(flagInst);
    }

    group.add(bGroup);
  }
}

export function createDetailedRiverEcosystem(
  textures: ProceduralTextureSet,
  uTime: { value: number },
  terrainMesh?: THREE.Mesh,
): AnimatedWaterController {
  const group = new THREE.Group();

  const sampleActualBedY = (x: number, z: number, rim = 0.45): number => {
    const analyticY = groundHeightAt(x, z);
    if (!terrainMesh) return analyticY;
    return Math.min(
      analyticY,
      sampleTerrainMeshHeight(terrainMesh, x, z),
      sampleTerrainMeshHeight(terrainMesh, x + rim, z),
      sampleTerrainMeshHeight(terrainMesh, x - rim, z),
      sampleTerrainMeshHeight(terrainMesh, x, z + rim),
      sampleTerrainMeshHeight(terrainMesh, x, z - rim),
    );
  };

  const boulderGeoA = createSculptedRiverRockGeometry(1.3, true);
  const boulderGeoB = createSculptedRiverRockGeometry(4.7, false);
  const rockMat = createWetRiverRockMaterial(textures);

  // 1. Himalayan Glacial Moraine & Slowly Melting Fallen Iceberg Headwaters (z = -176..-153)
  const headX = getRiverCenterX(-166);
  const headGroup = new THREE.Group();
  headGroup.name = 'glacial-iceberg-headwaters';

  // 1a. Glacial meltwater tarn basin feeding smoothly into the river channel
  const tarnMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: textures.waterNormal ?? undefined,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.08,
    metalness: 0.14,
    envMapIntensity: 0.24,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  applyRealisticWaterShader(tarnMat, uTime, {
    mode: 'lake',
    maxRadius: 12.2,
    flowSpeed: 0.95,
    deepTint: 0x0b5264,
    shallowTint: 0x3ea4b4,
  });
  const tarnMesh = new THREE.Mesh(new THREE.CircleGeometry(11.6, 36), tarnMat);
  tarnMesh.rotation.x = -Math.PI / 2;
  tarnMesh.position.set(headX, RIVER_EXTENT.waterY - 0.002, -166.2);
  tarnMesh.receiveShadow = true;
  tarnMesh.userData.nonCollidable = true;
  headGroup.add(tarnMesh);

  // 1b. Frost-shattered angular moraine granite boulders grounded solidly in the basin & rim
  const createFracturedMoraineGeo = (seed: number): THREE.BufferGeometry => {
    const geo = new THREE.IcosahedronGeometry(1.0, 2);
    const pos = geo.attributes.position;
    // Deterministic planar rock fracture normals
    const planes: Array<[number, number, number, number]> = [
      [Math.sin(seed * 1.7), 0.72, Math.cos(seed * 1.7), 0.68],
      [-Math.cos(seed * 2.3), 0.42, Math.sin(seed * 2.3), 0.74],
      [Math.sin(seed * 3.1 + 1.1), -0.35, Math.cos(seed * 3.1 + 1.1), 0.70],
      [Math.cos(seed * 4.3), 0.18, -Math.sin(seed * 4.3), 0.76],
    ];
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      for (const [px, py, pz, limit] of planes) {
        const len = Math.hypot(px, py, pz) || 1;
        const nx = px / len;
        const ny = py / len;
        const nz = pz / len;
        const d = vx * nx + vy * ny + vz * nz;
        if (d > limit) {
          const push = (d - limit) * 0.78;
          vx -= nx * push;
          vy -= ny * push;
          vz -= nz * push;
        }
      }
      const crag = 0.88 + 0.14 * Math.sin(vx * 3.9 + seed) * Math.cos(vz * 4.1 - vy * 2.7);
      vx *= crag * 1.12;
      vy *= crag * 0.82;
      vz *= crag * 1.06;
      if (vy < -0.45) vy = -0.45 + (vy + 0.45) * 0.45;
      pos.setXYZ(i, vx, vy, vz);
    }
    geo.computeVertexNormals();
    if (geo.attributes.uv) geo.setAttribute('uv1', geo.attributes.uv.clone());
    return geo;
  };

  const moraineGeoA = createFracturedMoraineGeo(2.4);
  const moraineGeoB = createFracturedMoraineGeo(7.9);
  const moraineRocks: Array<[number, number, number, number, number, number, number]> = [
    // [wx, wz, sx, sy, sz, rotY, embedDepth] — grounded cleanly on terrain/bed, never floating
    [headX - 10.6, -169.5, 2.8, 1.9, 2.4, 0.45, 0.55],
    [headX + 10.8, -169.0, 2.9, 2.0, 2.6, -0.52, 0.55],
    [headX - 6.8, -173.4, 3.2, 2.3, 2.7, 0.95, 0.65],
    [headX + 6.4, -173.0, 3.1, 2.2, 2.5, -0.88, 0.65],
    [headX - 0.6, -174.6, 3.6, 2.5, 2.8, 0.22, 0.72],
    [headX - 11.4, -163.2, 2.2, 1.3, 2.1, 1.24, 0.42],
    [headX + 11.2, -162.8, 2.3, 1.4, 2.0, -1.12, 0.42],
    [headX - 9.2, -157.8, 1.7, 0.95, 1.6, 0.72, 0.35],
    [headX + 9.4, -157.4, 1.8, 1.0, 1.6, -0.64, 0.35],
    [headX - 4.8, -161.2, 1.35, 0.72, 1.25, 2.1, 0.28],
    [headX + 5.1, -160.5, 1.4, 0.75, 1.3, 0.8, 0.28],
  ];
  moraineRocks.forEach(([rx, rz, sx, sy, sz, ry, embed], idx) => {
    const mRock = new THREE.Mesh(idx % 2 === 0 ? moraineGeoA : moraineGeoB, rockMat);
    const baseGround = sampleActualBedY(rx, rz, 0.4);
    mRock.position.set(rx, baseGround + sy * 0.36 - embed, rz);
    mRock.scale.set(sx, sy, sz);
    mRock.rotation.set(0.06 * ((idx % 3) - 1), ry, -0.05 * ((idx % 2) * 2 - 1));
    mRock.castShadow = true;
    mRock.receiveShadow = true;
    headGroup.add(mRock);
  });

  // 1c. Procedural Glacial Iceberg Geometry (faceted serac spires + conchoidal melt scallops + deep submerged keel)
  const createGlacialIcebergGeo = (
    seed: number,
    heightRatio: number,
    leanX: number,
    leanZ: number,
  ): THREE.BufferGeometry => {
    const geo = new THREE.IcosahedronGeometry(1.0, 3);
    const pos = geo.attributes.position;
    const cleavagePlanes: Array<[number, number, number, number]> = [
      [Math.sin(seed * 1.3) * 0.72, 0.45, Math.cos(seed * 1.3) * 0.52, 0.64],
      [-Math.cos(seed * 2.1) * 0.68, 0.32, Math.sin(seed * 2.1) * 0.66, 0.62],
      [Math.sin(seed * 3.7) * 0.55, 0.18, -Math.cos(seed * 3.7) * 0.78, 0.66],
      [Math.cos(seed * 4.9) * 0.80, -0.15, Math.sin(seed * 4.9) * 0.45, 0.72],
    ];
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);

      // Taper upper spire into angular glacial serac wedge while keeping broad submerged keel
      const upT = Math.max(0, Math.min(1, (vy + 1.0) * 0.5));
      const spireTaper = 1.08 - Math.pow(upT, 1.35) * 0.66;
      vx *= spireTaper;
      vz *= spireTaper * (0.86 + 0.18 * Math.sin(seed + vy * 1.5));

      // Sharp cleavage fracture planes (authentic calved glacial facets)
      for (const [px, py, pz, limit] of cleavagePlanes) {
        const plen = Math.hypot(px, py, pz) || 1;
        const nx = px / plen;
        const ny = py / plen;
        const nz = pz / plen;
        const d = vx * nx + vy * ny + vz * nz;
        if (d > limit) {
          const push = (d - limit) * 0.88;
          vx -= nx * push;
          vy -= ny * push;
          vz -= nz * push;
        }
      }

      // Conchoidal melt-scallops + vertical melt runnel flutes carved by slow melting
      const scallopA = Math.abs(Math.sin(vx * 3.6 + seed * 1.9) * Math.cos(vy * 3.2 - vz * 2.8));
      const scallopB = Math.abs(Math.sin(vz * 4.8 - seed * 2.4) * Math.sin(vy * 4.1 + vx * 2.1));
      const meltCut = (1.0 - scallopA) * 0.11 + (1.0 - scallopB) * 0.07;
      const flute = Math.pow(Math.abs(Math.sin(Math.atan2(vz, vx) * 7.0 + seed)), 1.6) * 0.08 * upT;
      vx *= 1.0 - meltCut * 0.45 + flute;
      vz *= 1.0 - meltCut * 0.45 + flute;

      // Natural calving lean + deep bottom keel
      vy = vy * heightRatio + 0.35 * heightRatio;
      vx += Math.max(0, vy) * leanX;
      vz += Math.max(0, vy) * leanZ;
      pos.setXYZ(i, vx, vy, vz);
    }
    geo.computeVertexNormals();
    if (geo.attributes.uv) geo.setAttribute('uv1', geo.attributes.uv.clone());
    return geo;
  };

  // 1d. Photorealistic Glacial Ice Material: translucent cyan-cobalt ice core, frosted snow shelves,
  //     conchoidal micro-normal relief, and animated shimmering meltwater streams running down the ice!
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.06,
    envMapIntensity: 0.85,
  });
  iceMat.customProgramCacheKey = () => 'glacial-melting-iceberg-v1';
  iceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uIceTime = uTime;
    shader.uniforms.uIceSunDir = WORLD_HAZE_UNIFORMS.uSunDir;
    shader.uniforms.uIceSunColor = WORLD_HAZE_UNIFORMS.uSunColor;
    shader.vertexShader = `
      varying vec3 vIceWorldPos;
      varying vec3 vIceWorldNorm;
      vec3 iceSafeNormV(vec3 v) {
        float l = length(v);
        return l > 1e-5 ? v / l : vec3(0.0, 1.0, 0.0);
      }
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `#ifdef USE_INSTANCING
         vec4 iceWp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
         vIceWorldNorm = iceSafeNormV(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
       #else
         vec4 iceWp = modelMatrix * vec4(transformed, 1.0);
         vIceWorldNorm = iceSafeNormV(mat3(modelMatrix) * objectNormal);
       #endif
       vIceWorldPos = iceWp.xyz;
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      uniform float uIceTime;
      uniform vec3 uIceSunDir;
      uniform vec3 uIceSunColor;
      varying vec3 vIceWorldPos;
      varying vec3 vIceWorldNorm;

      vec3 iceSafeNorm(vec3 v) {
        float l = length(v);
        return l > 1e-5 ? v / l : vec3(0.0, 1.0, 0.0);
      }

      float iceHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 37.1);
        return fract(p.x * p.y);
      }

      float iceNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(iceHash(i), iceHash(i + vec2(1.0, 0.0)), u.x),
          mix(iceHash(i + vec2(0.0, 1.0)), iceHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float iceScallopField(vec3 wp) {
        float n1 = 1.0 - abs(iceNoise(wp.xy * 1.45 + wp.zy * 0.9) * 2.0 - 1.0);
        float n2 = 1.0 - abs(iceNoise(wp.zy * 3.1 - wp.xy * 1.8) * 2.0 - 1.0);
        float runnel = 1.0 - abs(iceNoise(vec2((wp.x + wp.z * 0.6) * 4.2, wp.y * 0.85)) * 2.0 - 1.0);
        return pow(max(n1, 0.0001), 1.5) * 0.45 + pow(max(n2, 0.0001), 1.4) * 0.30 + pow(max(runnel, 0.0001), 1.8) * 0.25;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 wp = vIceWorldPos;
         vec3 wN = iceSafeNorm(vIceWorldNorm);
         vec3 viewD = iceSafeNorm(cameraPosition - wp);
         vec3 sunD = iceSafeNorm(uIceSunDir);

         // Analytical 3D glacial facet & conchoidal melt-scallop normal relief
         float eps = 0.07;
         float sC = iceScallopField(wp);
         float sX = iceScallopField(wp + vec3(eps, 0.0, 0.0));
         float sY = iceScallopField(wp + vec3(0.0, eps, 0.0));
         float sZ = iceScallopField(wp + vec3(0.0, 0.0, eps));
         vec3 sGrad = vec3(sX - sC, sY - sC, sZ - sC) / eps;
         vec3 pN = iceSafeNorm(wN - sGrad * 0.26);

         float snowTop = smoothstep(0.38, 0.72, pN.y + (iceNoise(wp.xz * 2.4) - 0.5) * 0.25);
         float waterH = ${RIVER_EXTENT.waterY.toFixed(2)};
         float waterlineWet = 1.0 - smoothstep(waterH - 0.05, waterH + 0.52, wp.y);

         // Animated shimmering meltwater film trickling down vertical ice faces
         float dripChannel = iceNoise(vec2((wp.x * 1.4 + wp.z * 0.9) * 2.6, wp.y * 0.35 + uIceTime * 0.55));
         float dripStream = smoothstep(0.58, 0.84, dripChannel) * (1.0 - snowTop * 0.82) * smoothstep(waterH - 0.1, waterH + 2.8, wp.y);

         // Compressed glacial sapphire-cyan core vs aerated rime snow cap
         vec3 deepGlacialBlue = vec3(0.11, 0.42, 0.68);
         vec3 clearCyanIce    = vec3(0.36, 0.74, 0.92);
         vec3 frostWhite      = vec3(0.88, 0.95, 1.00);
         vec3 iceAlbedo = mix(deepGlacialBlue, clearCyanIce, smoothstep(0.25, 0.85, sC));
         iceAlbedo = mix(iceAlbedo, frostWhite, snowTop * 0.84);
         // Wet dark-blue translucency right at the waterline & along melting rivulets
         iceAlbedo = mix(iceAlbedo, vec3(0.09, 0.36, 0.56), max(waterlineWet * 0.55, dripStream * 0.35));

         // Subsurface glacial light scattering (scaled naturally by ambient/sun brightness)
         float sunEnergy = clamp(max(uIceSunColor.r, max(uIceSunColor.g, uIceSunColor.b)), 0.16, 1.0);
         float fresnel = pow(max(1.0 - max(dot(pN, viewD), 0.0), 0.0001), 2.3);
         float backScatterBase = clamp(dot(-sunD, viewD) * 0.5 + 0.5, 0.0, 1.0);
         float backScatter = backScatterBase * backScatterBase;
         vec3 sssGlow = vec3(0.18, 0.64, 0.86) * (fresnel * 0.45 + backScatter * 0.28) * sunEnergy;
         float sparkle = step(0.92, iceNoise(wp.xy * 9.5 + wp.xz * 7.2)) * snowTop * sunEnergy;

         diffuseColor.rgb = iceAlbedo + sssGlow + uIceSunColor * (sparkle * 0.22);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float wH2 = ${RIVER_EXTENT.waterY.toFixed(2)};
         float wetZone = 1.0 - smoothstep(wH2 - 0.05, wH2 + 0.55, vIceWorldPos.y);
         float snowRough = smoothstep(0.42, 0.75, iceSafeNorm(vIceWorldNorm).y);
         float meltRun = smoothstep(0.58, 0.84, iceNoise(vec2((vIceWorldPos.x * 1.4 + vIceWorldPos.z * 0.9) * 2.6, vIceWorldPos.y * 0.35 + uIceTime * 0.55)));
         roughnessFactor = mix(mix(0.14, 0.42, snowRough), 0.05, max(wetZone * 0.9, meltRun * 0.75));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         float epsN = 0.07;
         float nC = iceScallopField(vIceWorldPos);
         float nX = iceScallopField(vIceWorldPos + vec3(epsN, 0.0, 0.0));
         float nY = iceScallopField(vIceWorldPos + vec3(0.0, epsN, 0.0));
         float nZ = iceScallopField(vIceWorldPos + vec3(0.0, 0.0, epsN));
         vec3 icePerturb = -vec3(nX - nC, nY - nC, nZ - nC) / epsN;
         normal = iceSafeNorm(normal + (mat3(viewMatrix) * icePerturb) * 0.22);`,
      );
  };

  // 1e. Arrange Hero Fallen Serac Icebergs + Calved Melting Ice Blocks + Drifting Brash Ice
  const bergGeoA = createGlacialIcebergGeo(1.4, 1.35, 0.14, 0.10);
  const bergGeoB = createGlacialIcebergGeo(3.8, 1.15, -0.11, 0.14);
  const bergGeoC = createGlacialIcebergGeo(6.2, 0.92, 0.08, -0.09);

  const heroIcebergs: Array<{
    x: number;
    z: number;
    sx: number;
    sy: number;
    sz: number;
    ry: number;
    tiltX: number;
    tiltZ: number;
    variant: number;
  }> = [
    // 3 monumental tilted fallen serac icebergs resting in the northern glacial tarn
    { x: headX - 2.6, z: -169.8, sx: 3.1, sy: 2.8, sz: 2.7, ry: 0.42, tiltX: 0.12, tiltZ: -0.08, variant: 0 },
    { x: headX + 2.8, z: -168.4, sx: 2.7, sy: 2.4, sz: 2.4, ry: -0.68, tiltX: 0.16, tiltZ: 0.11, variant: 1 },
    { x: headX + 0.1, z: -171.8, sx: 3.5, sy: 3.2, sz: 2.9, ry: 1.15, tiltX: 0.08, tiltZ: 0.05, variant: 0 },
    // 6 medium calved melting ice blocks stepping down into the meltwater pool
    { x: headX - 5.4, z: -165.4, sx: 1.9, sy: 1.5, sz: 1.7, ry: 0.92, tiltX: -0.14, tiltZ: 0.18, variant: 2 },
    { x: headX + 5.6, z: -164.6, sx: 1.8, sy: 1.35, sz: 1.65, ry: -1.18, tiltX: 0.10, tiltZ: -0.15, variant: 1 },
    { x: headX - 1.2, z: -164.2, sx: 1.6, sy: 1.18, sz: 1.45, ry: 2.15, tiltX: 0.18, tiltZ: 0.09, variant: 2 },
    { x: headX + 2.1, z: -162.8, sx: 1.45, sy: 1.05, sz: 1.35, ry: 0.35, tiltX: -0.09, tiltZ: 0.14, variant: 2 },
    { x: headX - 4.0, z: -160.8, sx: 1.3, sy: 0.92, sz: 1.2, ry: 1.62, tiltX: 0.11, tiltZ: -0.12, variant: 1 },
    { x: headX + 4.2, z: -159.4, sx: 1.25, sy: 0.85, sz: 1.15, ry: -0.44, tiltX: -0.12, tiltZ: 0.08, variant: 2 },
  ];

  const trickleAnchors: Array<{ x: number; y: number; z: number }> = [];
  for (const b of heroIcebergs) {
    const geo = b.variant === 0 ? bergGeoA : b.variant === 1 ? bergGeoB : bergGeoC;
    const mesh = new THREE.Mesh(geo, iceMat);
    const bedY = Math.min(RIVER_EXTENT.waterY - 0.35, sampleActualBedY(b.x, b.z, 0.3));
    mesh.position.set(b.x, bedY + b.sy * 0.42, b.z);
    mesh.scale.set(b.sx, b.sy, b.sz);
    mesh.rotation.set(b.tiltX, b.ry, b.tiltZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    headGroup.add(mesh);

    // Register overhanging melt-drip & rivulet anchor points on the sunlit/front side of larger icebergs
    if (b.sy >= 1.15) {
      trickleAnchors.push({
        x: b.x + Math.sin(b.ry) * b.sx * 0.35,
        y: bedY + b.sy * 1.18,
        z: b.z + b.sz * 0.48,
      });
    }
  }

  // Smaller floating/semi-grounded brash ice chunks gently bobbing in the meltwater head
  const brashCount = 14;
  const brashInst = new THREE.InstancedMesh(bergGeoC, iceMat, brashCount);
  brashInst.castShadow = true;
  brashInst.receiveShadow = true;
  brashInst.userData.nonCollidable = true;
  const brashMeta: Array<{ x: number; z: number; sx: number; sy: number; sz: number; ry: number; phase: number }> = [];
  for (let i = 0; i < brashCount; i++) {
    const z = -163.5 + (i / brashCount) * 10.5;
    const bx = getRiverCenterX(z) + Math.sin(i * 4.3 + 0.7) * 4.6;
    const sc = 0.36 + (i % 5) * 0.14;
    brashMeta.push({
      x: bx,
      z,
      sx: sc * 1.25,
      sy: sc * 0.52,
      sz: sc * 1.05,
      ry: i * 1.37,
      phase: i * 0.91,
    });
  }
  headGroup.add(brashInst);

  // 1f. Thin Shimmering Meltwater Trickle Ribbons flowing down the ice faces into the river pool
  const meltStreamMat = new THREE.MeshStandardMaterial({
    color: 0xdff7fc,
    roughness: 0.12,
    metalness: 0.08,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  meltStreamMat.customProgramCacheKey = () => 'glacial-melt-stream-v1';
  meltStreamMat.onBeforeCompile = (shader) => {
    shader.uniforms.uMeltTime = uTime;
    shader.vertexShader = `
      varying vec2 vMeltUv;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vMeltUv = uv;`,
    );
    shader.fragmentShader = `
      uniform float uMeltTime;
      varying vec2 vMeltUv;
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float mt = uMeltTime * 1.65;
       float rill = sin(vMeltUv.x * 18.0 + sin(vMeltUv.y * 6.0 + mt) * 1.1) * 0.5 + 0.5;
       float pulse = sin(vMeltUv.y * 14.0 + mt * 2.2) * 0.5 + 0.5;
       float edge = smoothstep(0.0, 0.25, vMeltUv.x) * (1.0 - smoothstep(0.75, 1.0, vMeltUv.x));
       float topBotFade = smoothstep(1.0, 0.75, vMeltUv.y) * smoothstep(0.0, 0.18, vMeltUv.y);
       diffuseColor.rgb = mix(vec3(0.45, 0.85, 0.94), vec3(0.92, 0.99, 1.0), rill * 0.55 + pulse * 0.35);
       diffuseColor.a = clamp((0.35 + pulse * 0.45) * edge * topBotFade, 0.0, 0.78);`,
    );
  };

  const createTrickleRibbonGeo = (w: number, h: number, segX: number, segY: number): THREE.BufferGeometry => {
    const cols = segX + 1;
    const rows = segY + 1;
    const vertCount = cols * rows;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];
    for (let iy = 0; iy < rows; iy++) {
      const v = iy / segY; // 0 bottom -> 1 top (matching PlaneGeometry UV.y = 1 - iy/segY or vice versa)
      const py = (0.5 - iy / segY) * h;
      const t = THREE.MathUtils.clamp((h * 0.5 - py) / h, 0, 1);
      const pz = Math.pow(t, 1.4) * 0.65;
      for (let ix = 0; ix < cols; ix++) {
        const u = ix / segX;
        const px = (u - 0.5) * w;
        const idx = iy * cols + ix;
        positions[idx * 3] = px;
        positions[idx * 3 + 1] = py;
        positions[idx * 3 + 2] = pz;
        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = 1 - v;
      }
    }
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iy * cols + ix;
        const b = (iy + 1) * cols + ix;
        const c = (iy + 1) * cols + (ix + 1);
        const d = iy * cols + (ix + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  for (let i = 0; i < Math.min(5, trickleAnchors.length); i++) {
    const ta = trickleAnchors[i];
    const spanH = Math.max(0.8, ta.y - RIVER_EXTENT.waterY);
    const streamGeo = createTrickleRibbonGeo(0.42 + (i % 2) * 0.18, spanH, 4, 8);
    const sMesh = new THREE.Mesh(streamGeo, meltStreamMat);
    sMesh.position.set(ta.x, RIVER_EXTENT.waterY + spanH * 0.5, ta.z);
    sMesh.rotation.y = ((i % 3) - 1) * 0.22;
    sMesh.userData.nonCollidable = true;
    headGroup.add(sMesh);
  }

  // 1g. Expanding Concentric Meltwater Drip Ripples on the Tarn Surface
  const dripRingGeo = new THREE.RingGeometry(0.18, 0.34, 20);
  dripRingGeo.rotateX(-Math.PI / 2);
  const dripRingMat = new THREE.MeshBasicMaterial({
    color: 0xe6f8fc,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const dripRingCount = Math.max(6, trickleAnchors.length);
  const dripRings = new THREE.InstancedMesh(dripRingGeo, dripRingMat, dripRingCount);
  dripRings.userData.nonCollidable = true;
  const dripRingMeta = Array.from({ length: dripRingCount }, (_, i) => {
    const a = trickleAnchors[i % trickleAnchors.length] ?? { x: headX, y: 1.0, z: -165 };
    return {
      x: a.x + Math.sin(i * 2.1) * 0.25,
      z: a.z + 0.58,
      phase: (i / dripRingCount) * 1.0,
      speed: 0.42 + (i % 3) * 0.12,
    };
  });
  headGroup.add(dripRings);

  // 1h. Slow Falling Meltwater Droplets dripping off overhanging ice shelves
  const mistCount = 28;
  const dropletGeo = new THREE.SphereGeometry(0.036, 6, 6);
  dropletGeo.scale(1, 1.9, 1);
  const dropletMat = new THREE.MeshStandardMaterial({
    color: 0xe6f8ff,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });
  const mistInst = new THREE.InstancedMesh(dropletGeo, dropletMat, mistCount);
  mistInst.userData.nonCollidable = true;
  const mistMeta: Array<{ ax: number; ay: number; az: number; phase: number; speed: number }> = [];
  for (let i = 0; i < mistCount; i++) {
    const a = trickleAnchors[i % Math.max(1, trickleAnchors.length)] ?? { x: headX, y: 1.4, z: -166 };
    mistMeta.push({
      ax: a.x + Math.sin(i * 5.7) * 0.45,
      ay: a.y + 0.25 + (i % 3) * 0.25,
      az: a.z + 0.32 + Math.cos(i * 3.1) * 0.22,
      phase: (i / mistCount),
      speed: 0.52 + (i % 4) * 0.14,
    });
  }
  headGroup.add(mistInst);

  // 1i. Low-lying Cold Glacial Vapor Wisps hugging the icy tarn & melting bergs
  const vaporTex = getCachedTexture('glacial-ice-vapor-tex', () => {
    if (typeof document === 'undefined') {
      const dt = new THREE.DataTexture(new Uint8Array([220, 240, 255, 140]), 1, 1);
      dt.needsUpdate = true;
      return dt;
    }
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(225, 244, 255, 0.55)');
    g.addColorStop(0.5, 'rgba(205, 232, 248, 0.22)');
    g.addColorStop(1, 'rgba(195, 226, 246, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  const vaporMat = new THREE.MeshBasicMaterial({
    map: vaporTex,
    color: 0xdff2fc,
    transparent: true,
    opacity: 0.20,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const vaporCount = 16;
  const vaporInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.8, 1.6), vaporMat, vaporCount);
  vaporInst.userData.nonCollidable = true;
  const vaporMeta = Array.from({ length: vaporCount }, (_, i) => ({
    ox: Math.sin(i * 3.9) * 5.8,
    oz: -170.5 + (i / vaporCount) * 14.5,
    phase: i * 0.63,
    speed: 0.16 + (i % 4) * 0.04,
    scale: 0.9 + (i % 4) * 0.32,
  }));
  headGroup.add(vaporInst);

  group.add(headGroup);

  // 2. Walkable Rustic Nepali Timber-and-Stone Arched Footbridges (z = 115, 435)
  buildRusticFootbridges(group, textures, rockMat);

  // 3. 4 Walkable Mossy Stepping-Stone Fords (z = -85, 18, 185, 505)
  const steppingStones = getRiverSteppingStones();
  const steppingGeo = createSteppingStoneGeometry();
  const steppingInst = new THREE.InstancedMesh(steppingGeo, rockMat, steppingStones.length);
  steppingInst.castShadow = true;
  steppingInst.receiveShadow = true;
  // Collidable so StaticPhysicsWorld matches getRiverSteppingStoneY!
  steppingStones.forEach((st, idx) => {
    _vec3.set(st.x, st.topY, st.z);
    _quat.setFromEuler(_euler.set(0, idx * 1.17, 0));
    _scale.set(1, 1, 1);
    _mat4.compose(_vec3, _quat, _scale);
    steppingInst.setMatrixAt(idx, _mat4);
    const tone = 0.72 + (idx % 4) * 0.06;
    _color.setRGB(tone, tone * 0.99, tone * 0.95);
    steppingInst.setColorAt(idx, _color);
  });
  steppingInst.instanceMatrix.needsUpdate = true;
  if (steppingInst.instanceColor) steppingInst.instanceColor.needsUpdate = true;
  steppingInst.computeBoundingSphere();
  group.add(steppingInst);

  // 4. Submerged Riverbed Cobbles (visible through clear translucent shallow water!)
  const cobbleGeo = new THREE.IcosahedronGeometry(0.27, 1);
  const cAttr = cobbleGeo.attributes.position;
  for (let i = 0; i < cAttr.count; i++) {
    cAttr.setXYZ(i, cAttr.getX(i) * 1.24, cAttr.getY(i) * 0.42, cAttr.getZ(i) * 0.96);
  }
  cobbleGeo.computeVertexNormals();
  const cobbleCoords: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
  for (let i = 0; i < 720; i++) {
    const z = -156 + i * 1.09 + Math.sin(i * 3.7) * 0.35;
    if (z >= 232 && z <= 368) continue;
    const rcX = getRiverCenterX(z);
    const offset = Math.sin(i * 5.13 + Math.cos(i * 1.7)) * 6.4;
    const x = rcX + offset;
    const bedY = sampleActualBedY(x, z, 0.25);
    if (bedY > -0.36) continue;
    const sc = 0.72 + ((i * 13) % 7) * 0.14;
    cobbleCoords.push({
      x,
      y: bedY + 0.015,
      z,
      sx: sc * (0.9 + (i % 3) * 0.18),
      sy: sc * 0.75,
      sz: sc * (0.85 + ((i + 1) % 3) * 0.16),
      ry: (i * 1.73) % (Math.PI * 2),
      tone: 0.42 + (i % 5) * 0.08,
    });
  }
  const cobbleInst = new THREE.InstancedMesh(cobbleGeo, rockMat, cobbleCoords.length);
  cobbleInst.receiveShadow = true;
  cobbleInst.userData.nonCollidable = true;
  cobbleCoords.forEach((cb, idx) => {
    _vec3.set(cb.x, cb.y, cb.z);
    _quat.setFromEuler(_euler.set(Math.sin(idx) * 0.12, cb.ry, Math.cos(idx) * 0.12));
    _scale.set(cb.sx, cb.sy, cb.sz);
    _mat4.compose(_vec3, _quat, _scale);
    cobbleInst.setMatrixAt(idx, _mat4);
    _color.setRGB(cb.tone * 0.96, cb.tone * 0.98, cb.tone * 1.02);
    cobbleInst.setColorAt(idx, _color);
  });
  cobbleInst.instanceMatrix.needsUpdate = true;
  if (cobbleInst.instanceColor) cobbleInst.instanceColor.needsUpdate = true;
  cobbleInst.computeBoundingSphere();
  group.add(cobbleInst);

  // 5. Riverbank Boulders + Mid-Stream Rapid Clusters + Animated Whitewater Wake Foam Collars
  const bankBoulders: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; rx: number; tone: number }> = [];
  const wakeTargets: Array<{ x: number; z: number; scale: number; phase: number }> = [];

  for (let i = 0; i < 290; i++) {
    const z = -155 + i * 2.71 + Math.sin(i * 2.3) * 0.55;
    if (z >= 224 && z <= 376) continue;
    if (isNearAnyRiverCrossing(z, 6.8, 3.6)) continue;
    const rcX = getRiverCenterX(z);
    const isMidRiffle = i % 4 === 0;
    const side = i % 2 === 0 ? 1 : -1;
    const offset = isMidRiffle
      ? Math.sin(i * 3.17) * 3.8
      : side * (6.1 + ((i * 7) % 10) * 0.24);
    const x = rcX + offset;
    const bedY = sampleActualBedY(x, z, 0.55);
    const s = isMidRiffle ? 0.50 + (i % 4) * 0.14 : 0.60 + (i % 5) * 0.18;
    // Sink boulder center slightly below bedY so bases embed deeply with zero hovering gap
    const y = bedY - s * 0.06;
    bankBoulders.push({
      x,
      y,
      z,
      sx: s * (1.05 + (i % 3) * 0.16),
      sy: s * (0.70 + (i % 2) * 0.14),
      sz: s * (0.95 + ((i + 1) % 3) * 0.14),
      ry: (i * 1.43) % (Math.PI * 2),
      rx: Math.sin(i * 0.9) * 0.12,
      tone: 0.45 + (i % 5) * 0.07,
    });
    const topY = y + s * 0.56;
    if (topY > RIVER_EXTENT.waterY - 0.04 && bedY < -0.22) {
      wakeTargets.push({ x, z, scale: s * 1.18, phase: i * 0.77 });
    }
  }
  // Add wake collars around every stepping stone too!
  for (let i = 0; i < steppingStones.length; i++) {
    wakeTargets.push({
      x: steppingStones[i].x,
      z: steppingStones[i].z,
      scale: 1.08,
      phase: i * 1.15,
    });
  }

  const boulderInst = new THREE.InstancedMesh(boulderGeoB, rockMat, bankBoulders.length);
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  // Keep boulders nonCollidable so shallow wading never snags on shore pebbles
  boulderInst.userData.nonCollidable = true;
  bankBoulders.forEach((b, idx) => {
    _vec3.set(b.x, b.y, b.z);
    _quat.setFromEuler(_euler.set(b.rx, b.ry, Math.cos(idx) * 0.15));
    _scale.set(b.sx, b.sy, b.sz);
    _mat4.compose(_vec3, _quat, _scale);
    boulderInst.setMatrixAt(idx, _mat4);
    _color.setRGB(b.tone, b.tone * 0.98, b.tone * 0.94);
    boulderInst.setColorAt(idx, _color);
  });
  boulderInst.instanceMatrix.needsUpdate = true;
  if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  group.add(boulderInst);

  // V-Wake Whitewater Foam Collars around emergent boulders & stepping stones (faded cleanly at all 4 UV edges)
  const wakeGeo = new THREE.PlaneGeometry(2.6, 3.6, 1, 1);
  wakeGeo.rotateX(-Math.PI / 2);
  wakeGeo.translate(0, 0, 0.45); // extend downstream (+Z)
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  wakeMat.customProgramCacheKey = () => 'river-boulder-wake-v2';
  wakeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWakeTime = uTime;
    shader.vertexShader = `
      varying vec2 vWakeUv;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vWakeUv = uv;`,
    );
    shader.fragmentShader = `
      uniform float uWakeTime;
      varying vec2 vWakeUv;
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       vec2 p = vec2((vWakeUv.x - 0.5) * 2.0, 1.0 - vWakeUv.y);
       // Stone centered at p.y = 0.38 so full upstream collar fits cleanly inside quad
       float ringDist = length(vec2(p.x * 1.25, (p.y - 0.38) * 1.65));
       float collar = smoothstep(0.68, 0.44, ringDist) * smoothstep(0.24, 0.36, ringDist);
       // V-shaped turbulent wake streaming downstream (p.y > 0.36)
       float downT = max(0.0, p.y - 0.35);
       float armDist = abs(abs(p.x) - (0.24 + downT * 0.48));
       float wakeV = exp(-armDist * armDist * 28.0) * smoothstep(0.0, 0.14, downT) * (1.0 - smoothstep(0.48, 0.88, p.y));
       float ripple = sin(p.y * 20.0 - uWakeTime * 6.5 + abs(p.x) * 8.0) * 0.5 + 0.5;
       float quadEdgeFade = smoothstep(0.0, 0.22, vWakeUv.x) * smoothstep(1.0, 0.78, vWakeUv.x)
                          * smoothstep(0.0, 0.22, vWakeUv.y) * smoothstep(1.0, 0.78, vWakeUv.y);
       float foamMask = clamp((collar * 0.78 + wakeV * 0.72) * (0.48 + 0.52 * ripple) * quadEdgeFade, 0.0, 1.0);
       diffuseColor.a *= foamMask * 0.72;`,
    );
  };
  const wakeInst = new THREE.InstancedMesh(wakeGeo, wakeMat, wakeTargets.length);
  wakeInst.userData.nonCollidable = true;
  wakeTargets.forEach((wt, idx) => {
    _vec3.set(wt.x, RIVER_EXTENT.waterY + 0.016, wt.z);
    _quat.setFromEuler(_euler.set(0, 0, 0));
    _scale.setScalar(wt.scale);
    _mat4.compose(_vec3, _quat, _scale);
    wakeInst.setMatrixAt(idx, _mat4);
  });
  wakeInst.instanceMatrix.needsUpdate = true;
  wakeInst.computeBoundingSphere();
  group.add(wakeInst);

  // 6. Swaying Riparian Reeds & Cattails along damp gravel bends
  const bladePart = new THREE.PlaneGeometry(0.11, 1.28, 1, 5);
  bladePart.translate(0, 0.64, 0);
  const reedPositions: number[] = [];
  const reedNormals: number[] = [];
  const reedTips: number[] = [];
  const reedCattailMask: number[] = [];
  const pushGeoPart = (raw: THREE.BufferGeometry, isCattail: number, xOff: number, zOff: number, tiltZ: number, tiltX: number) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    g.rotateZ(tiltZ);
    g.rotateX(tiltX);
    g.translate(xOff, 0, zOff);
    if (!g.attributes.normal) g.computeVertexNormals();
    const gp = g.attributes.position;
    const gn = g.attributes.normal;
    for (let vi = 0; vi < gp.count; vi++) {
      const py = gp.getY(vi);
      reedPositions.push(gp.getX(vi), py, gp.getZ(vi));
      reedNormals.push(gn.getX(vi), gn.getY(vi), gn.getZ(vi));
      reedTips.push(THREE.MathUtils.clamp(py / 1.35, 0, 1));
      reedCattailMask.push(isCattail);
    }
  };
  pushGeoPart(bladePart, 0.0, 0.0, 0.0, 0.08, 0.04);
  pushGeoPart(bladePart, 0.0, 0.07, -0.05, -0.14, 0.08);
  pushGeoPart(bladePart, 0.0, -0.06, 0.06, 0.16, -0.06);
  const stalkGeo = new THREE.CylinderGeometry(0.018, 0.024, 1.25, 5, 3);
  stalkGeo.translate(0, 0.625, 0);
  pushGeoPart(stalkGeo, 0.0, 0.02, 0.03, 0.03, -0.02);
  const headGeo = new THREE.CylinderGeometry(0.042, 0.040, 0.24, 6, 1);
  headGeo.translate(0, 1.12, 0);
  pushGeoPart(headGeo, 1.0, 0.02, 0.03, 0.03, -0.02);

  const reedClusterGeo = new THREE.BufferGeometry();
  reedClusterGeo.setAttribute('position', new THREE.Float32BufferAttribute(reedPositions, 3));
  reedClusterGeo.setAttribute('normal', new THREE.Float32BufferAttribute(reedNormals, 3));
  reedClusterGeo.setAttribute('aReedTip', new THREE.Float32BufferAttribute(reedTips, 1));
  reedClusterGeo.setAttribute('aCattail', new THREE.Float32BufferAttribute(reedCattailMask, 1));

  const reedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  reedMat.customProgramCacheKey = () => 'river-riparian-reeds-v1';
  reedMat.onBeforeCompile = (shader) => {
    shader.uniforms.uReedTime = uTime;
    shader.vertexShader = `
      attribute float aReedTip;
      attribute float aCattail;
      uniform float uReedTime;
      varying float vReedTip;
      varying float vIsCattail;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vReedTip = aReedTip;
       vIsCattail = aCattail;
       vec4 rOrig = vec4(0.0, 0.0, 0.0, 1.0);
       #ifdef USE_INSTANCING
         rOrig = instanceMatrix * rOrig;
       #endif
       float sway = sin(uReedTime * 1.85 + rOrig.x * 0.35 + rOrig.z * 0.28) * 0.14;
       float swayZ = cos(uReedTime * 1.45 + rOrig.z * 0.31) * 0.08;
       float tipBend = aReedTip * aReedTip;
       transformed.x += sway * tipBend;
       transformed.z += swayZ * tipBend;`,
    );
    shader.fragmentShader = `
      varying float vReedTip;
      varying float vIsCattail;
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       if (vIsCattail > 0.5) {
         diffuseColor.rgb = vec3(0.32, 0.17, 0.09);
       } else {
         vec3 baseReed = vec3(0.24, 0.38, 0.14);
         vec3 tipReed = vec3(0.56, 0.64, 0.28);
         diffuseColor.rgb *= mix(baseReed, tipReed, vReedTip);
       }`,
    );
  };

  const reedSpots: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
  for (let i = 0; i < 420; i++) {
    const z = -150 + i * 1.84 + Math.sin(i * 4.7) * 0.6;
    if (z >= 224 && z <= 376) continue;
    if (isNearAnyRiverCrossing(z, 6.2, 3.2)) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const x = getRiverCenterX(z) + side * (6.9 + ((i * 11) % 7) * 0.24);
    const gy = sampleActualBedY(x, z, 0.35);
    if (gy < -0.52 || gy > 0.28) continue;
    reedSpots.push({
      x,
      y: gy - 0.16,
      z,
      scale: 0.92 + (i % 5) * 0.14,
      rot: (i * 2.13) % (Math.PI * 2),
    });
  }
  const reedInst = new THREE.InstancedMesh(reedClusterGeo, reedMat, reedSpots.length);
  reedInst.userData.nonCollidable = true;
  reedInst.receiveShadow = true;
  reedSpots.forEach((rs, idx) => {
    _vec3.set(rs.x, rs.y, rs.z);
    _quat.setFromEuler(_euler.set(0, rs.rot, 0));
    _scale.setScalar(rs.scale);
    _mat4.compose(_vec3, _quat, _scale);
    reedInst.setMatrixAt(idx, _mat4);
  });
  reedInst.instanceMatrix.needsUpdate = true;
  reedInst.computeBoundingSphere();
  group.add(reedInst);

  // 7. Weathered Half-Submerged Driftwood Logs along shore bends
  const logGeo = new THREE.CylinderGeometry(0.11, 0.17, 2.8, 7, 2);
  logGeo.rotateZ(Math.PI / 2);
  const logMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0x6f5b48,
    roughness: 0.72,
  });
  const logCount = 16;
  const logInst = new THREE.InstancedMesh(logGeo, logMat, logCount);
  logInst.castShadow = true;
  logInst.receiveShadow = true;
  logInst.userData.nonCollidable = true;
  for (let i = 0; i < logCount; i++) {
    let z = -125 + i * 44;
    if (z >= 224 && z <= 376) z += 160;
    const side = i % 2 === 0 ? 1 : -1;
    const x = getRiverCenterX(z) + side * 5.6;
    const gy = sampleActualBedY(x, z, 0.45);
    _vec3.set(x, Math.max(gy - 0.04, RIVER_EXTENT.waterY - 0.06), z);
    _quat.setFromEuler(_euler.set(0.08 * side, side * 0.52 + (i % 3) * 0.22, -0.07 * side));
    _scale.set(0.85 + (i % 3) * 0.22, 1, 1);
    _mat4.compose(_vec3, _quat, _scale);
    logInst.setMatrixAt(i, _mat4);
  }
  logInst.instanceMatrix.needsUpdate = true;
  logInst.computeBoundingSphere();
  group.add(logInst);

  // 8. Drifting Sakura & Autumn Leaves riding the river current
  const leafCount = 110;
  const leafGeo = new THREE.PlaneGeometry(0.24, 0.14);
  leafGeo.rotateX(-Math.PI / 2);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const floatingLeaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  floatingLeaves.userData.nonCollidable = true;
  const leafMeta: Array<{ offset: number; zBase: number; speed: number; rot: number; phase: number }> = [];
  const leafColors = [0xd95338, 0xe88d3a, 0xf2b5c8, 0xd4a438, 0xc7402a];
  const leafSpan = RIVER_EXTENT.maxZ - (RIVER_EXTENT.minZ + 8);
  for (let i = 0; i < leafCount; i++) {
    leafMeta.push({
      offset: Math.sin(i * 19.37) * 0.65 * 4.8,
      zBase: RIVER_EXTENT.minZ + 8 + (i / leafCount) * leafSpan,
      speed: 1.35 + (i % 5) * 0.22,
      rot: i * 1.4,
      phase: i * 0.87,
    });
    _color.setHex(leafColors[i % leafColors.length]);
    floatingLeaves.setColorAt(i, _color);
  }
  if (floatingLeaves.instanceColor) floatingLeaves.instanceColor.needsUpdate = true;
  group.add(floatingLeaves);

  const applyDynamicTransforms = (elapsed: number): void => {
    uTime.value = elapsed;

    // Gently bob floating brash ice fragments in the meltwater headwaters
    for (let i = 0; i < brashCount; i++) {
      const b = brashMeta[i];
      const bob = Math.sin(elapsed * 1.15 + b.phase) * 0.032;
      _vec3.set(b.x, RIVER_EXTENT.waterY - 0.04 + bob, b.z);
      _quat.setFromEuler(
        _euler.set(
          Math.sin(elapsed * 0.8 + b.phase) * 0.04,
          b.ry + Math.sin(elapsed * 0.25 + b.phase) * 0.08,
          Math.cos(elapsed * 0.7 + b.phase) * 0.04,
        ),
      );
      _scale.set(b.sx, b.sy, b.sz);
      _mat4.compose(_vec3, _quat, _scale);
      brashInst.setMatrixAt(i, _mat4);
    }
    brashInst.instanceMatrix.needsUpdate = true;

    // Animate expanding melt-drip concentric ripples on glacial tarn surface
    for (let i = 0; i < dripRingCount; i++) {
      const dr = dripRingMeta[i];
      const cyc = (elapsed * dr.speed + dr.phase) % 1.0;
      const sc = 0.35 + cyc * 3.2;
      _vec3.set(dr.x, RIVER_EXTENT.waterY + 0.014, dr.z);
      _quat.setFromEuler(_euler.set(0, 0, 0));
      _scale.set(sc, 1.0, sc);
      _mat4.compose(_vec3, _quat, _scale);
      dripRings.setMatrixAt(i, _mat4);
    }
    dripRings.instanceMatrix.needsUpdate = true;

    // Animate slow falling meltwater droplets dripping off iceberg overhangs
    for (let i = 0; i < mistCount; i++) {
      const m = mistMeta[i];
      const cycle = (elapsed * m.speed + m.phase) % 1.0;
      const fallDist = Math.max(0.45, m.ay - RIVER_EXTENT.waterY);
      const y = m.ay - Math.pow(Math.max(0, cycle), 1.75) * fallDist;
      const sc = cycle > 0.94 ? 0.01 : 1.0;
      _vec3.set(m.ax, y, m.az);
      _quat.setFromEuler(_euler.set(0, 0, 0));
      _scale.setScalar(sc);
      _mat4.compose(_vec3, _quat, _scale);
      mistInst.setMatrixAt(i, _mat4);
    }
    mistInst.instanceMatrix.needsUpdate = true;

    // Animate low cold glacial vapor wisps drifting slowly down over the melting ice
    for (let i = 0; i < vaporCount; i++) {
      const vp = vaporMeta[i];
      const cyc = (elapsed * vp.speed + vp.phase) % 1.0;
      const y = RIVER_EXTENT.waterY + 0.32 + Math.sin(cyc * Math.PI) * 0.42;
      const sc = vp.scale * (0.65 + Math.sin(cyc * Math.PI) * 0.55);
      _vec3.set(headX + vp.ox + Math.sin(elapsed * 0.45 + vp.phase) * 0.9, y, vp.oz + cyc * 3.8);
      _quat.setFromEuler(_euler.set(0, 0.12 * Math.sin(vp.phase), 0));
      _scale.set(sc, sc * 0.72, 1);
      _mat4.compose(_vec3, _quat, _scale);
      vaporInst.setMatrixAt(i, _mat4);
    }
    vaporInst.instanceMatrix.needsUpdate = true;

    // Animate drifting leaves downstream
    const minLeafZ = RIVER_EXTENT.minZ + 8;
    for (let i = 0; i < leafCount; i++) {
      const m = leafMeta[i];
      const z = ((m.zBase + elapsed * m.speed - minLeafZ) % leafSpan) + minLeafZ;
      const x = getRiverCenterX(z) + m.offset + Math.sin(elapsed * 0.9 + m.phase) * 0.45;
      const y = RIVER_EXTENT.waterY + 0.025 + Math.sin(elapsed * 2.2 + m.phase) * 0.012;
      _vec3.set(x, y, z);
      _quat.setFromEuler(
        _euler.set(
          0.05 * Math.sin(elapsed * 2 + m.phase),
          m.rot + elapsed * 0.35,
          0.04 * Math.cos(elapsed * 1.7 + m.phase),
        ),
      );
      _scale.setScalar(1.0);
      _mat4.compose(_vec3, _quat, _scale);
      floatingLeaves.setMatrixAt(i, _mat4);
    }
    floatingLeaves.instanceMatrix.needsUpdate = true;
  };

  // Initialize non-zero instance matrices immediately before renderer.compile() & initial render
  applyDynamicTransforms(0);
  brashInst.computeBoundingSphere();
  dripRings.computeBoundingSphere();
  mistInst.computeBoundingSphere();
  vaporInst.computeBoundingSphere();
  floatingLeaves.computeBoundingSphere();

  return {
    group,
    update: applyDynamicTransforms,
  };
}
