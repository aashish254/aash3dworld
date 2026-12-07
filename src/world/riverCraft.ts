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
import { AnimatedWaterController, sampleTerrainMeshHeight } from './mountainAndTerrain';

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

  // 1. Northern Himalayan Cascade Headwaters Cliff Alcove + 3-Tiered Waterfall (z = -172..-152)
  const headX = getRiverCenterX(-166);
  const headGroup = new THREE.Group();
  const cliffBlocks: Array<[number, number, number, number, number, number, number]> = [
    [headX, 3.2, -172.0, 9.5, 4.6, 4.2, 0.08],
    [headX - 8.6, 2.8, -167.2, 4.8, 4.2, 5.4, 0.36],
    [headX + 8.6, 2.7, -166.8, 4.8, 4.1, 5.4, -0.34],
    [headX - 5.2, 1.4, -165.4, 3.4, 2.5, 3.2, 0.22],
    [headX + 5.2, 1.3, -165.1, 3.4, 2.4, 3.2, -0.25],
    [headX - 2.6, 0.65, -164.0, 2.4, 1.35, 2.2, 0.15],
    [headX + 2.8, 0.72, -163.8, 2.5, 1.45, 2.2, -0.18],
    [headX - 7.8, 0.55, -159.5, 2.6, 1.4, 2.8, 0.45],
    [headX + 7.9, 0.58, -159.0, 2.7, 1.4, 2.9, -0.42],
  ];
  for (const [cx, cy, cz, sx, sy, sz, ry] of cliffBlocks) {
    const cliff = new THREE.Mesh(boulderGeoA, rockMat);
    cliff.position.set(cx, cy, cz);
    cliff.scale.set(sx, sy, sz);
    cliff.rotation.set(0.06, ry, 0.04);
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    headGroup.add(cliff);
  }

  // Waterfall curtain shader (3 scrolling frothy water ribbons pouring into the plunge pool)
  const cascadeMat = new THREE.MeshStandardMaterial({
    color: 0xdff5f7,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  cascadeMat.customProgramCacheKey = () => 'river-headwater-cascade-v1';
  cascadeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uCascadeTime = uTime;
    shader.vertexShader = `
      varying vec2 vCasUv;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vCasUv = uv;`,
    );
    shader.fragmentShader = `
      uniform float uCascadeTime;
      varying vec2 vCasUv;
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float ct = uCascadeTime * 2.4;
       float streamA = sin(vCasUv.x * 26.0 + sin(vCasUv.y * 8.0 + ct * 1.4) * 1.3) * 0.5 + 0.5;
       float streamB = cos(vCasUv.x * 42.0 - vCasUv.y * 14.0 - ct * 2.2) * 0.5 + 0.5;
       float fallBand = sin(vCasUv.y * 18.0 + ct * 3.1 + streamA * 1.6) * 0.5 + 0.5;
       float edgeFade = smoothstep(0.0, 0.14, vCasUv.x) * (1.0 - smoothstep(0.86, 1.0, vCasUv.x));
       float bottomSplash = smoothstep(0.24, 0.0, vCasUv.y);
       float whiteFoam = clamp(streamA * 0.42 + streamB * 0.34 + fallBand * 0.38 + bottomSplash * 0.65, 0.0, 1.0);
       vec3 turquoiseBody = vec3(0.16, 0.52, 0.58);
       vec3 foamCol = vec3(0.92, 0.98, 1.0);
       diffuseColor.rgb = mix(turquoiseBody, foamCol, smoothstep(0.25, 0.88, whiteFoam));
       diffuseColor.a = clamp((0.56 + whiteFoam * 0.40) * edgeFade, 0.0, 0.94);`,
    );
  };

  const tmpCascadePlane = new THREE.PlaneGeometry(6.8, 6.4, 16, 20);
  const cPos = tmpCascadePlane.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const py = cPos.getY(i);
    const t = (3.2 - py) / 6.4;
    // Parabolic waterfall arc projecting forward (+Z) as water drops from cliff lip into pool
    const bulgeZ = Math.sin(t * Math.PI * 0.55) * 2.6 + Math.cos(px * 0.7) * 0.24;
    cPos.setZ(i, bulgeZ);
  }
  tmpCascadePlane.computeVertexNormals();
  const cascadeGeo = new THREE.BufferGeometry();
  cascadeGeo.setAttribute('position', tmpCascadePlane.getAttribute('position').clone());
  cascadeGeo.setAttribute('normal', tmpCascadePlane.getAttribute('normal').clone());
  cascadeGeo.setAttribute('uv', tmpCascadePlane.getAttribute('uv').clone());
  if (tmpCascadePlane.index) cascadeGeo.setIndex(tmpCascadePlane.index.clone());
  tmpCascadePlane.dispose();

  const cascadeMesh = new THREE.Mesh(cascadeGeo, cascadeMat);
  cascadeMesh.position.set(headX, 2.3, -167.2);
  cascadeMesh.userData.nonCollidable = true;
  headGroup.add(cascadeMesh);

  // Churning whitewater plunge pool apron at waterfall base
  const plungeFoamGeo = new THREE.CircleGeometry(6.2, 28);
  plungeFoamGeo.rotateX(-Math.PI / 2);
  const plungeFoamMat = new THREE.MeshBasicMaterial({
    color: 0xeef9fc,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  plungeFoamMat.customProgramCacheKey = () => 'river-plunge-foam-v1';
  plungeFoamMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPlungeTime = uTime;
    shader.vertexShader = `
      varying vec3 vPPos;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vPPos = position;`,
    );
    shader.fragmentShader = `
      uniform float uPlungeTime;
      varying vec3 vPPos;
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float r = length(vPPos.xz) / 6.2;
       float ang = atan(vPPos.z, vPPos.x);
       float ring = sin(r * 22.0 - uPlungeTime * 4.5 + sin(ang * 5.0) * 0.9) * 0.5 + 0.5;
       float churn = cos(vPPos.x * 2.8 - uPlungeTime * 2.2) * sin(vPPos.z * 2.6 + uPlungeTime * 2.7) * 0.5 + 0.5;
       float mask = (1.0 - smoothstep(0.18, 0.98, r)) * smoothstep(0.32, 0.85, ring * 0.65 + churn * 0.55);
       diffuseColor.a *= clamp(mask * 0.92, 0.0, 0.85);`,
    );
  };
  const plungeFoamMesh = new THREE.Mesh(plungeFoamGeo, plungeFoamMat);
  plungeFoamMesh.position.set(headX, -0.322, -162.8);
  plungeFoamMesh.userData.nonCollidable = true;
  headGroup.add(plungeFoamMesh);

  // Rising waterfall mist spray puffs
  const mistCount = 26;
  const mistGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xeaf6fa,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistInst = new THREE.InstancedMesh(mistGeo, mistMat, mistCount);
  mistInst.userData.nonCollidable = true;
  const mistMeta: Array<{ ox: number; oz: number; phase: number; speed: number; scale: number }> = [];
  for (let i = 0; i < mistCount; i++) {
    mistMeta.push({
      ox: (Math.sin(i * 7.3) * 0.5) * 6.4,
      oz: -164.6 + (Math.cos(i * 4.1) * 0.5 + 0.5) * 3.8,
      phase: (i / mistCount) * Math.PI * 2,
      speed: 0.45 + (i % 4) * 0.14,
      scale: 0.85 + (i % 5) * 0.28,
    });
  }
  mistInst.computeBoundingSphere();
  headGroup.add(mistInst);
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
  floatingLeaves.computeBoundingSphere();
  group.add(floatingLeaves);

  return {
    group,
    update: (elapsed: number) => {
      uTime.value = elapsed;

      // Animate waterfall mist spray puffs
      for (let i = 0; i < mistCount; i++) {
        const m = mistMeta[i];
        const cycle = (elapsed * m.speed + m.phase) % 1.0;
        const y = -0.15 + cycle * 2.4;
        const spread = 1.0 + cycle * 1.1;
        const sc = m.scale * Math.sin(cycle * Math.PI) * 1.15;
        _vec3.set(headX + m.ox * spread, y, m.oz + cycle * 1.8);
        _quat.setFromEuler(_euler.set(0, elapsed * 0.4 + m.phase, 0));
        _scale.setScalar(Math.max(0.01, sc));
        _mat4.compose(_vec3, _quat, _scale);
        mistInst.setMatrixAt(i, _mat4);
      }
      mistInst.instanceMatrix.needsUpdate = true;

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
    },
  };
}
