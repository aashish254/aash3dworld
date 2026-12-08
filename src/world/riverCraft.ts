import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ProceduralTextureSet } from './proceduralTextures';
import {
  BRIDGE_BOUNDS,
  GLACIAL_MORAINE_ROCK_SPECS,
  GLACIAL_SHARD_SPECS,
  GLACIAL_STREAM_BRANCHES,
  GlacialShardArchetype,
  RIVER_EXTENT,
  RIVER_FOOTBRIDGES,
  RIVER_STEPPING_FORD_Z,
  getGlacialStreamWaterY,
  getRiverCenterX,
  getRiverFootbridgeBounds,
  getRiverSteppingStones,
  groundHeightAt,
  sampleGlacialStreamCenterline,
} from './worldLogic';
import { AnimatedWaterController, WORLD_HAZE_UNIFORMS, sampleTerrainMeshHeight } from './mountainAndTerrain';
import { REFLECTIVE_WATER_ENV_UNIFORMS } from './waterShader';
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

  const sampleMaxTerrainBedY = (x: number, z: number, rim = 0.25): number => {
    const analyticY = groundHeightAt(x, z);
    if (!terrainMesh) return analyticY;
    return Math.max(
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

  // 1. Mountain-Foot Glacial Ice Blocks & Connected Meltwater Stream Network (z = -572..-408)
  const headGroup = new THREE.Group();
  headGroup.name = 'glacial-ice-shard-headwaters';

  // 1a. High-detail subdivided fractured Himalayan granite/gneiss boulders & scree outcrops
  const createFracturedMoraineGeo = (seed: number): THREE.BufferGeometry => {
    const geo = new THREE.IcosahedronGeometry(1.0, 5);
    const pos = geo.attributes.position;
    const planes: Array<[number, number, number, number]> = [
      [Math.sin(seed * 1.7), 0.72, Math.cos(seed * 1.7), 0.74],
      [-Math.cos(seed * 2.3), 0.44, Math.sin(seed * 2.3), 0.76],
      [Math.sin(seed * 3.1 + 1.1), -0.32, Math.cos(seed * 3.1 + 1.1), 0.75],
      [Math.cos(seed * 4.3), 0.22, -Math.sin(seed * 4.3), 0.78],
      [-Math.sin(seed * 5.7), 0.56, -Math.cos(seed * 5.7), 0.77],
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
          const push = (d - limit) * 0.72;
          vx -= nx * push;
          vy -= ny * push;
          vz -= nz * push;
        }
      }
      // Multi-octave sharp ridged strata & micro-fractures for close-up realism
      const ridge1 = 1 - Math.abs(Math.sin(vx * 3.4 + seed) * Math.cos(vz * 3.8 - vy * 2.4));
      const ridge2 = 1 - Math.abs(Math.sin(vx * 7.6 - vy * 6.1 + vz * 5.3 + seed * 1.7));
      const chip = Math.sin(vx * 14.5 + vz * 12.1 + vy * 11.4 + seed * 2.3) * 0.032;
      const strata = Math.sin(vy * 8.5 + vx * 2.1 + seed) * 0.045;
      const crag = 0.78 + ridge1 * 0.21 + ridge2 * 0.095 + chip + strata;
      vx *= crag * 1.10;
      vy *= crag * 0.88;
      vz *= crag * 1.06;
      if (vy < -0.46) vy = -0.46 + (vy + 0.46) * 0.35;
      pos.setXYZ(i, vx, vy, vz);
    }
    const nonIdx = geo.index ? geo.toNonIndexed() : geo;
    nonIdx.computeVertexNormals();
    if (nonIdx.attributes.uv) nonIdx.setAttribute('uv1', nonIdx.attributes.uv.clone());
    return nonIdx;
  };

  const moraineRockMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal ?? textures.meadowNormal,
    normalScale: new THREE.Vector2(1.65, 1.65),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.92,
    color: 0xc2c5c8,
    roughness: 0.88,
    metalness: 0.06,
  });
  moraineRockMat.customProgramCacheKey = () => 'glacial-moraine-granite-v1';
  moraineRockMat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      varying vec3 vMoraineWorldPos;
      varying vec3 vMoraineWorldNorm;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vec4 mwp = modelMatrix * vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         mwp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
         vMoraineWorldNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
       #else
         vMoraineWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
       #endif
       vMoraineWorldPos = mwp.xyz;
       #include <project_vertex>`,
    );
    shader.fragmentShader = `
      varying vec3 vMoraineWorldPos;
      varying vec3 vMoraineWorldNorm;
      float mrHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float mrNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mrHash(i), mrHash(i + vec2(1.0, 0.0)), u.x),
          mix(mrHash(i + vec2(0.0, 1.0)), mrHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 wp = vMoraineWorldPos;
         vec3 wn = normalize(vMoraineWorldNorm);
         float grain = mrNoise(wp.xz * 7.5 + wp.y * 5.2);
         float fineCrack = 1.0 - smoothstep(0.0, 0.08, abs(mrNoise(wp.xy * 5.4 + wp.zy * 4.1) - 0.5));
         float strataBand = mrNoise(vec2(wp.x * 1.4 + wp.z * 1.1, wp.y * 6.8));
         float quartzSpeck = step(0.84, mrNoise(wp.xz * 22.0 + wp.y * 19.0));
         float lichen = smoothstep(0.58, 0.85, mrNoise(wp.xz * 2.4 + 9.2)) * smoothstep(0.18, 0.65, wn.y);
         float frostDust = smoothstep(0.62, 0.90, wn.y + (grain - 0.5) * 0.25) * smoothstep(-490.0, -555.0, wp.z);

         vec3 graniteDark = vec3(0.16, 0.18, 0.20);
         vec3 graniteMid  = vec3(0.35, 0.38, 0.41);
         vec3 alpineLichen = vec3(0.28, 0.33, 0.24);
         vec3 baseStone = mix(graniteDark, graniteMid, clamp(grain * 0.65 + strataBand * 0.45, 0.0, 1.0));
         baseStone *= (1.0 - fineCrack * 0.46);
         baseStone += vec3(0.16, 0.17, 0.18) * quartzSpeck;
         baseStone = mix(baseStone, alpineLichen, lichen * 0.34);
         baseStone = mix(baseStone, vec3(0.82, 0.90, 0.95), frostDust * 0.48);

         // Wet glossy meltwater skirt near local mountain-foot elevation
         float wetRim = 1.0 - smoothstep(-0.08, 0.42, wp.y - (1.85 + (wp.z + 560.0) * -0.014));
         baseStone = mix(baseStone, baseStone * vec3(0.50, 0.54, 0.58), wetRim * 0.55);
         diffuseColor.rgb *= baseStone * 1.9;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float mrWet = 1.0 - smoothstep(-0.08, 0.42, vMoraineWorldPos.y - (1.85 + (vMoraineWorldPos.z + 560.0) * -0.014));
         roughnessFactor = mix(roughnessFactor, 0.16, mrWet * 0.85);`,
      );
  };

  const moraineGeos = [
    createFracturedMoraineGeo(2.4),
    createFracturedMoraineGeo(7.9),
    createFracturedMoraineGeo(13.5),
  ];
  const screeGeo = createFracturedMoraineGeo(19.1);
  for (let ri = 0; ri < GLACIAL_MORAINE_ROCK_SPECS.length; ri++) {
    const rk = GLACIAL_MORAINE_ROCK_SPECS[ri];
    const mRock = new THREE.Mesh(moraineGeos[ri % moraineGeos.length], moraineRockMat);
    const minGround = Math.min(
      sampleActualBedY(rk.x, rk.z, 0.4),
      sampleActualBedY(rk.x + rk.sx * 0.3, rk.z + rk.sz * 0.3, 0.4),
      sampleActualBedY(rk.x - rk.sx * 0.3, rk.z - rk.sz * 0.3, 0.4),
    );
    mRock.position.set(rk.x, minGround + rk.sy * 0.38 - rk.embed * 0.45, rk.z);
    mRock.scale.set(rk.sx, rk.sy, rk.sz);
    mRock.rotation.set(0.06 * ((ri % 3) - 1), rk.ry, -0.05 * ((ri % 2) * 2 - 1));
    mRock.castShadow = true;
    mRock.receiveShadow = true;
    mRock.userData.skipNavMesh = true;
    mRock.userData.isMoraineRock = true;
    headGroup.add(mRock);

    // Add 2 tucked satellite scree stones seated solidly against the outcrop base
    for (let si = 0; si < 2; si++) {
      const ang = rk.ry + (si === 0 ? 1.15 : -1.35);
      const offX = Math.cos(ang) * rk.sx * 0.56;
      const offZ = Math.sin(ang) * rk.sz * 0.56;
      const subGround = sampleActualBedY(rk.x + offX, rk.z + offZ, 0.25);
      const subScale = 0.42 + ((ri + si) % 3) * 0.14;
      const scree = new THREE.Mesh(screeGeo, moraineRockMat);
      scree.position.set(rk.x + offX, subGround + rk.sy * subScale * 0.26 - 0.18, rk.z + offZ);
      scree.scale.set(rk.sx * subScale, rk.sy * subScale * 0.78, rk.sz * subScale);
      scree.rotation.set(0.12 * (si - 0.5), ang * 1.4, 0.08);
      scree.castShadow = false;
      scree.receiveShadow = true;
      scree.userData.skipNavMesh = true;
      headGroup.add(scree);
    }
  }

  // 1b. Organic Meandering Meltwater Channels, Braided Rills & Basal Shard Melt Pools
  //     (blends directly onto the sculpted wet-pebble terrain mesh with zero floating bed sheets!)
  const buildOrganicMeltStreamGeo = (
    branch: (typeof GLACIAL_STREAM_BRANCHES)[number],
    samplesPerSpan = 24,
    braidSideBias = 0,
    widthScale = 1.0,
    featherStart = 0.04,
    featherEnd = 0.07,
  ): THREE.BufferGeometry => {
    const pts = sampleGlacialStreamCenterline(branch, samplesPerSpan, braidSideBias);
    const totalLenSegs = pts.length - 1;
    const crossSegs = 8;
    const cols = crossSegs + 1;
    const rows = pts.length;
    const positions = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const halfWidths = new Float32Array(rows * cols);
    const endFades = new Float32Array(rows * cols);
    const indices: number[] = [];

    const nodes = branch.nodes;
    const isTributary = branch.id !== 'central-melt-spine';
    const rowData: Array<{
      px: number;
      pz: number;
      sideX: number;
      sideZ: number;
      hw: number;
      wy: number;
      u: number;
    }> = [];

    for (let ir = 0; ir < rows; ir++) {
      const sp = pts[ir];
      let hw = sp.hw * widthScale;
      if (braidSideBias === 0) {
        for (let ni = 0; ni < nodes.length; ni++) {
          const nd = nodes[ni];
          if (nd.poolRadius > 0.15) {
            const d = Math.hypot(sp.x - nd.x, sp.z - nd.z);
            if (d < nd.poolRadius * 1.45) {
              const k = 1 - THREE.MathUtils.smoothstep(d, nd.poolRadius * 0.25, nd.poolRadius * 1.45);
              hw = Math.max(hw, THREE.MathUtils.lerp(hw, nd.poolRadius * 0.88, k));
            }
          }
        }
      }
      const meshHW = hw * 1.18;
      const sampleSpan = meshHW;
      const nominalWY = getGlacialStreamWaterY(sp.z) + 0.020;
      const gMid = sampleMaxTerrainBedY(sp.x, sp.z, 0.35);
      const gL1 = sampleMaxTerrainBedY(sp.x - sp.sideX * sampleSpan * 0.52, sp.z - sp.sideZ * sampleSpan * 0.52, 0.35);
      const gR1 = sampleMaxTerrainBedY(sp.x + sp.sideX * sampleSpan * 0.52, sp.z + sp.sideZ * sampleSpan * 0.52, 0.35);
      const gL2 = sampleMaxTerrainBedY(sp.x - sp.sideX * sampleSpan, sp.z - sp.sideZ * sampleSpan, 0.35);
      const gR2 = sampleMaxTerrainBedY(sp.x + sp.sideX * sampleSpan, sp.z + sp.sideZ * sampleSpan, 0.35);
      let wy = Math.max(nominalWY, Math.max(gMid, gL1, gR1, gL2, gR2) + 0.036);
      // Match river elevation seamlessly at central delta mouth (z >= -412.5)
      if (!isTributary && sp.z >= -412.5) {
        const mouthT = THREE.MathUtils.smoothstep(sp.z, -412.5, -409.5);
        const targetRiverY = Math.max(RIVER_EXTENT.waterY + 0.022, Math.max(gMid, gL1, gR1, gL2, gR2) + 0.036);
        wy = THREE.MathUtils.lerp(wy, targetRiverY, mouthT);
      }
      rowData.push({ px: sp.x, pz: sp.z, sideX: sp.sideX, sideZ: sp.sideZ, hw, wy, u: sp.u });
    }

    // Smooth wy cleanly across neighboring rows while strictly preserving terrain clearance
    for (let pass = 0; pass < 3; pass++) {
      for (let ir = 1; ir < rows - 1; ir++) {
        const avg = (rowData[ir - 1].wy + rowData[ir].wy + rowData[ir + 1].wy) / 3;
        if (avg > rowData[ir].wy) rowData[ir].wy = avg;
      }
    }

    // Compute accumulated arc length for uniform flow UVs without stretching
    const arcLen = new Float32Array(rows);
    for (let ir = 1; ir < rows; ir++) {
      arcLen[ir] =
        arcLen[ir - 1] +
        Math.hypot(rowData[ir].px - rowData[ir - 1].px, rowData[ir].pz - rowData[ir - 1].pz);
    }

    for (let ir = 0; ir < rows; ir++) {
      const { px, pz, sideX, sideZ, hw, wy, u: uAlong } = rowData[ir];
      const meshHW = hw * 1.18;
      const startAlpha = featherStart > 0 ? THREE.MathUtils.smoothstep(uAlong, 0.0, featherStart) : 1.0;
      const endAlpha = featherEnd > 0 ? 1.0 - THREE.MathUtils.smoothstep(uAlong, 1.0 - featherEnd, 1.0) : 1.0;
      const rowFade = startAlpha * endAlpha;
      for (let ic = 0; ic < cols; ic++) {
        const u = ic / crossSegs;
        const offNorm = (u - 0.5) * 2.0;
        const offset = offNorm * meshHW;
        const vIdx = ir * cols + ic;
        positions[vIdx * 3] = px + sideX * offset;
        positions[vIdx * 3 + 1] = wy;
        positions[vIdx * 3 + 2] = pz + sideZ * offset;
        uvs[vIdx * 2] = u;
        uvs[vIdx * 2 + 1] = arcLen[ir] * 0.42;
        halfWidths[vIdx] = hw;
        endFades[vIdx] = rowFade;
      }
    }
    for (let ir = 0; ir < totalLenSegs; ir++) {
      for (let ic = 0; ic < crossSegs; ic++) {
        const a = ir * cols + ic;
        const b = (ir + 1) * cols + ic;
        const c = (ir + 1) * cols + (ic + 1);
        const d = ir * cols + (ic + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const streamGeo = new THREE.BufferGeometry();
    streamGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    streamGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    streamGeo.setAttribute('aStreamHalfW', new THREE.BufferAttribute(halfWidths, 1));
    streamGeo.setAttribute('aStreamFade', new THREE.BufferAttribute(endFades, 1));
    streamGeo.setIndex(indices);
    streamGeo.computeVertexNormals();
    return streamGeo;
  };

  const meltStreamSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: textures.waterNormal ?? undefined,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.07,
    metalness: 0.14,
    envMapIntensity: 0.22,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  meltStreamSurfaceMat.customProgramCacheKey = () => 'glacial-melt-stream-surface-v3';
  meltStreamSurfaceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uStreamTime = uTime;
    shader.uniforms.uSkyColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSkyColor;
    shader.uniforms.uSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
    shader.vertexShader = `
      attribute float aStreamHalfW;
      attribute float aStreamFade;
      varying vec2 vStreamUv;
      varying vec3 vStreamWorldPos;
      varying float vStreamHalfW;
      varying float vStreamFade;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vStreamUv = uv;
       vStreamHalfW = aStreamHalfW;
       vStreamFade = aStreamFade;
       vec4 swp = modelMatrix * vec4(transformed, 1.0);
       vStreamWorldPos = swp.xyz;
       #include <project_vertex>`,
    );
    shader.fragmentShader = `
      uniform float uStreamTime;
      uniform vec3 uSkyColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec2 vStreamUv;
      varying vec3 vStreamWorldPos;
      varying float vStreamHalfW;
      varying float vStreamFade;

      float stHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.32);
        return fract(p.x * p.y);
      }
      float stNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(stHash(i), stHash(i + vec2(1.0, 0.0)), u.x),
          mix(stHash(i + vec2(0.0, 1.0)), stHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float stFbm(vec2 p) {
        float v = stNoise(p) * 0.56;
        v += stNoise(p * 2.09 + vec2(5.1, 1.7)) * 0.30;
        v += stNoise(p * 4.21 + vec2(9.3, 6.4)) * 0.14;
        return v;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float wt = uStreamTime * 2.15;
         float edgeNorm = abs(vStreamUv.x - 0.5) * 2.0;
         vec2 wp = vStreamWorldPos.xz;
         // Organic FBM coastline modulation so water laps around wet gravel pockets instead of straight lines
         float shoreFbm = stFbm(wp * 0.85 + vec2(1.4, 2.9));
         float macroFlowA = stFbm(vec2(wp.x * 0.55, wp.y * 0.32 - wt * 0.48));
         float macroFlowB = stFbm(vec2(vStreamUv.x * 4.2 + macroFlowA * 1.1, vStreamUv.y * 1.35 - wt * 0.92));
         float foamNoise = stFbm(vec2(wp.x * 2.1 + macroFlowA * 1.3, wp.y * 1.8 - wt * 1.05));

         float edgePerturb = (shoreFbm - 0.5) * 0.28 + (macroFlowA - 0.5) * 0.12;
         float edgeDist = clamp(edgeNorm + edgePerturb, 0.0, 1.12);
         float centerT = 1.0 - smoothstep(0.14, 0.72, edgeDist);

         // Matches valley river palette (0x0a4a56 deep -> 0x26898a shallow) for seamless confluence
         vec3 deepIceWater = vec3(0.039, 0.290, 0.337);
         vec3 shallowIceWater = vec3(0.149, 0.537, 0.541);
         float depthFactor = clamp(centerT * (0.28 + 0.72 * smoothstep(0.32, 2.4, vStreamHalfW)), 0.0, 1.0);
         vec3 col = mix(shallowIceWater, deepIceWater, pow(max(depthFactor, 0.0001), 0.82));
         col = mix(col, col * vec3(0.88, 1.06, 1.08), macroFlowA * 0.32);

         // Dual-layer refracted glacial caustics visible over the submerged pebble bed
         float rCausA = 1.0 - smoothstep(0.0, 0.34, abs(sin(wp.x * 2.3 + cos(wp.y * 2.0 - wt * 0.85)) + cos(wp.y * 2.2 - wt * 0.98 - sin(wp.x * 1.85))));
         float rCausB = 1.0 - smoothstep(0.0, 0.36, abs(cos(wp.x * 3.1 - sin(wp.y * 2.7 - wt * 1.12)) - sin(wp.y * 2.8 - wt * 0.88 + cos(wp.x * 2.5))));
         float causticWeb = clamp(rCausA * 0.56 + rCausB * 0.48, 0.0, 1.0) * (0.48 + 0.52 * (1.0 - centerT));
         col += vec3(0.055, 0.165, 0.155) * causticWeb;

         // Flowing whitewater riffles, current threads & lacy shore foam
         float shoreBand = smoothstep(0.46, 0.66, edgeDist) * (1.0 - smoothstep(0.72, 0.90, edgeDist));
         float lacyEdge = smoothstep(0.48, 0.76, foamNoise + shoreBand * 0.24) * shoreBand;
         float currentStreak = smoothstep(0.60, 0.82, macroFlowB * 0.65 + foamNoise * 0.45) * (1.0 - smoothstep(0.38, 0.68, edgeDist));
         float riffleRapids = smoothstep(0.58, 0.84, stFbm(wp * 2.4 - vec2(0.0, wt * 1.25))) * (1.0 - smoothstep(0.45, 2.0, vStreamHalfW)) * centerT;
         float totalFoam = clamp(lacyEdge * 0.78 + currentStreak * 0.42 + riffleRapids * 0.36, 0.0, 0.84);
         col = mix(col, vec3(0.92, 0.97, 0.99), totalFoam);

         float edgeAlpha = 1.0 - smoothstep(0.58, 0.92, edgeDist);
         float baseAlpha = clamp(mix(0.46, 0.88, depthFactor) + totalFoam * 0.34, 0.32, 0.94);
         diffuseColor.rgb = col;
         diffuseColor.a = baseAlpha * edgeAlpha * clamp(vStreamFade, 0.0, 1.0);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float wtn = uStreamTime * 2.15;
           vec2 wpN = vStreamWorldPos.xz;
           vec2 d1N = vec2(0.88, 0.47);
           vec2 d2N = vec2(-0.79, 0.61);
           vec2 d3N = vec2(0.45, 0.89);
           vec2 d4N = vec2(-0.56, -0.83);
           vec2 wpFlow = wpN + vec2(0.0, -wtn * 0.72);
           float warp1N = stFbm(wpFlow * 0.75) * 1.45;
           float warp2N = stFbm(wpFlow * 1.35 + vec2(4.1, 8.3)) * 1.15;
           vec2 nGrad = d1N * cos(dot(wpFlow, d1N) * 2.65 + warp1N) * 0.040
                      - d2N * sin(dot(wpFlow, d2N) * 3.65 + warp2N) * 0.032
                      + d3N * cos(dot(wpFlow, d3N) * 5.20 - warp1N * 0.65) * 0.022
                      - d4N * sin(dot(wpFlow, d4N) * 7.40 + warp2N * 0.55) * 0.014;
           vec3 wNorm = normalize(vec3(-nGrad.x, 1.0, -nGrad.y));
           normal = normalize((viewMatrix * vec4(wNorm, 0.0)).xyz);
           vec3 toCam = cameraPosition - vStreamWorldPos;
           float cLen = length(toCam);
           vec3 vDir = cLen > 1e-5 ? toCam / cLen : vec3(0.0, 1.0, 0.0);
           float fres = mix(0.04, 0.90, pow(max(1.0 - clamp(dot(wNorm, vDir), 0.0, 1.0), 0.0001), 3.5));
           vec3 skyRef = mix(uSkyColor * 0.85, vec3(0.62, 0.78, 0.88), 0.28);
           diffuseColor.rgb = mix(diffuseColor.rgb, skyRef, fres * 0.62 * (1.0 - totalFoam * 0.7));
           float sLen = length(uSunDir);
           vec3 sDir = sLen > 1e-5 ? uSunDir / sLen : vec3(0.0, 1.0, 0.0);
           vec3 hVec = normalize(sDir + vDir);
           float specMain = pow(max(dot(wNorm, hVec), 0.0001), 104.0);
           float specGlint = pow(max(dot(wNorm, hVec), 0.0001), 28.0) * 0.16;
           diffuseColor.rgb += uSunColor * (specMain * 1.15 + specGlint) * max(0.15, sDir.y + 0.25) * (1.0 - totalFoam * 0.6);
         }`,
      );
  };

  for (const branch of GLACIAL_STREAM_BRANCHES) {
    const isMainSpine = branch.id === 'central-melt-spine';
    const streamGeo = buildOrganicMeltStreamGeo(
      branch,
      24,
      0,
      1.0,
      0.045,
      isMainSpine ? 0.04 : 0.075,
    );
    const streamMesh = new THREE.Mesh(streamGeo, meltStreamSurfaceMat);
    streamMesh.receiveShadow = true;
    streamMesh.userData.nonCollidable = true;
    streamMesh.userData.isMeltStream = true;
    headGroup.add(streamMesh);
  }

  // Subtle inner-channel flow highlight confined strictly inside the dug central melt spine
  const braidedBranchSpecs: Array<{ branchId: string; bias: number; widthScale: number }> = [
    { branchId: 'central-melt-spine', bias: 0.14, widthScale: 0.42 },
  ];
  for (const brSpec of braidedBranchSpecs) {
    const baseBranch = GLACIAL_STREAM_BRANCHES.find((b) => b.id === brSpec.branchId);
    if (!baseBranch) continue;
    const rillGeo = buildOrganicMeltStreamGeo(baseBranch, 18, brSpec.bias, brSpec.widthScale, 0.14, 0.12);
    const rillMesh = new THREE.Mesh(rillGeo, meltStreamSurfaceMat);
    rillMesh.receiveShadow = true;
    rillMesh.userData.nonCollidable = true;
    headGroup.add(rillMesh);
  }

  // Organic scalloped basal glacial melt-pools surrounding mountain-foot shard anchor nodes
  const createScallopedPoolGeo = (seed: number): THREE.BufferGeometry => {
    const rings = 3;
    const segs = 28;
    const positions: number[] = [0, 0, 0];
    const uvs: number[] = [0.5, 0.5];
    const hwAttr: number[] = [1.4];
    const fadeAttr: number[] = [1.0];
    const indices: number[] = [];
    for (let ir = 1; ir <= rings; ir++) {
      const rFrac = ir / rings;
      for (let is = 0; is < segs; is++) {
        const ang = (is / segs) * Math.PI * 2;
        const lobe =
          1.0 +
          0.22 * Math.sin(ang * 3 + seed) +
          0.14 * Math.cos(ang * 5 - seed * 1.7) +
          0.08 * Math.sin(ang * 7 + seed * 2.3);
        const rad = rFrac * lobe;
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        positions.push(px, 0, pz);
        // Edge normalization mapped cleanly to shader's vStreamUv.x (0.5 center -> 0.0/1.0 rim)
        uvs.push(0.5 + rFrac * 0.48, (is / segs) * 4.0);
        hwAttr.push(1.3);
        fadeAttr.push(ir === rings ? 0.0 : ir === rings - 1 ? 0.65 : 1.0);
      }
    }
    for (let is = 0; is < segs; is++) {
      const ns = (is + 1) % segs;
      indices.push(0, 1 + ns, 1 + is);
    }
    for (let ir = 1; ir < rings; ir++) {
      const baseA = 1 + (ir - 1) * segs;
      const baseB = 1 + ir * segs;
      for (let is = 0; is < segs; is++) {
        const ns = (is + 1) % segs;
        indices.push(baseA + is, baseA + ns, baseB + is, baseA + ns, baseB + ns, baseB + is);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('aStreamHalfW', new THREE.Float32BufferAttribute(hwAttr, 1));
    geo.setAttribute('aStreamFade', new THREE.Float32BufferAttribute(fadeAttr, 1));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };
  const poolGeos = [
    createScallopedPoolGeo(1.3),
    createScallopedPoolGeo(4.7),
    createScallopedPoolGeo(8.2),
  ];
  let poolIdx = 0;
  for (const branch of GLACIAL_STREAM_BRANCHES) {
    for (const nd of branch.nodes) {
      if (nd.poolRadius > 0.15) {
        const poolMesh = new THREE.Mesh(poolGeos[poolIdx % poolGeos.length], meltStreamSurfaceMat);
        const gY = sampleMaxTerrainBedY(nd.x, nd.z, 0.45);
        const wy = Math.max(getGlacialStreamWaterY(nd.z) + 0.014, gY + 0.032);
        poolMesh.position.set(nd.x, wy, nd.z);
        poolMesh.scale.set(nd.poolRadius * 0.72, 1, nd.poolRadius * 0.68);
        poolMesh.rotation.y = (poolIdx * 1.43) % (Math.PI * 2);
        poolMesh.receiveShadow = true;
        poolMesh.userData.nonCollidable = true;
        headGroup.add(poolMesh);
        poolIdx++;
      }
    }
  }

  // 1c. Sculpted Faceted Glacial Ice Shard Geometries (6 crisp crystalline archetypes — zero rounded blobs!)
  const buildRawCrystalPrism = (
    sides: number,
    rings: number,
    seed: number,
    profileFn: (t: number, angle: number, cornerIdx: number) => { r: number; dx: number; dz: number; y: number },
  ): THREE.BufferGeometry => {
    const cols = sides;
    const rows = rings + 1;
    const positions: number[] = [];
    const indices: number[] = [];
    const baseCorners: number[] = [];
    for (let c = 0; c < cols; c++) {
      const jitter = Math.sin(c * 3.7 + seed * 1.9) * (Math.PI / cols) * 0.42;
      baseCorners.push((c / cols) * Math.PI * 2 + jitter);
    }
    for (let r = 0; r < rows; r++) {
      const t = r / rings;
      for (let c = 0; c < cols; c++) {
        const ang = baseCorners[c];
        const p = profileFn(t, ang, c);
        positions.push(Math.cos(ang) * p.r + p.dx, p.y, Math.sin(ang) * p.r + p.dz);
      }
    }
    const bottomCenterIdx = positions.length / 3;
    positions.push(0, -0.30, 0);
    const topCenterIdx = positions.length / 3;
    const apex = profileFn(1.0, 0, 0);
    positions.push(apex.dx, apex.y + 0.03, apex.dz);

    for (let r = 0; r < rings; r++) {
      for (let c = 0; c < cols; c++) {
        const nc = (c + 1) % cols;
        const a = r * cols + c;
        const b = r * cols + nc;
        const d = (r + 1) * cols + c;
        const e = (r + 1) * cols + nc;
        indices.push(a, d, b, b, d, e);
      }
    }
    for (let c = 0; c < cols; c++) {
      const nc = (c + 1) % cols;
      indices.push(bottomCenterIdx, c, nc);
      const topRow = rings * cols;
      indices.push(topCenterIdx, topRow + nc, topRow + c);
    }

    const indexed = new THREE.BufferGeometry();
    indexed.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    indexed.setIndex(indices);
    const facetGeo = indexed.toNonIndexed();
    facetGeo.computeVertexNormals();
    // Planar UVs + local Y normalized attribute for melt undercut & frost cap transitions
    const fPos = facetGeo.attributes.position;
    const fUv = new Float32Array(fPos.count * 2);
    for (let i = 0; i < fPos.count; i++) {
      fUv[i * 2] = (fPos.getX(i) + fPos.getZ(i)) * 0.5 + 0.5;
      fUv[i * 2 + 1] = THREE.MathUtils.clamp((fPos.getY(i) + 0.3) / 1.3, 0, 1);
    }
    facetGeo.setAttribute('uv', new THREE.BufferAttribute(fUv, 2));
    facetGeo.setAttribute('uv1', new THREE.BufferAttribute(fUv.slice(), 2));
    return facetGeo;
  };

  const createGlacialShardGeo = (archetype: GlacialShardArchetype, seed: number): THREE.BufferGeometry => {
    if (archetype === 'cluster') {
      const mainBlade = buildRawCrystalPrism(5, 6, seed, (t, ang, c) => {
        const undercut = t > 0.08 && t < 0.34 ? 1 - 0.14 * Math.sin(((t - 0.08) / 0.26) * Math.PI) : 1.0;
        const taper = Math.max(0.03, (1.0 - Math.pow(t, 1.35) * 0.96) * undercut);
        const chisel = Math.sin(ang + seed) * 0.12 * t;
        return { r: (0.72 + (c % 2) * 0.18) * taper, dx: 0.08 * t, dz: -0.04 * t, y: -0.28 + t * 1.28 + chisel };
      });
      const subBladeA = buildRawCrystalPrism(5, 5, seed + 2.3, (t, ang) => {
        const taper = Math.max(0.03, 1.0 - Math.pow(t, 1.25) * 0.95);
        return { r: 0.54 * taper, dx: -0.26 - t * 0.24, dz: 0.16 + t * 0.14, y: -0.26 + t * 0.98 + Math.cos(ang) * 0.07 * t };
      });
      const subBladeB = buildRawCrystalPrism(4, 5, seed + 5.1, (t, ang) => {
        const taper = Math.max(0.03, 1.0 - Math.pow(t, 1.3) * 0.95);
        return { r: 0.48 * taper, dx: 0.24 + t * 0.22, dz: 0.22 + t * 0.18, y: -0.26 + t * 0.82 + Math.sin(ang) * 0.06 * t };
      });
      const merged = mergeGeometries([mainBlade, subBladeA, subBladeB], false);
      merged.computeVertexNormals();
      return merged;
    }
    if (archetype === 'slab') {
      return buildRawCrystalPrism(6, 6, seed, (t, ang, c) => {
        const undercut = t > 0.06 && t < 0.30 ? 1 - 0.13 * Math.sin(((t - 0.06) / 0.24) * Math.PI) : 1.0;
        const sawTop = t > 0.72 ? (c % 2 === 0 ? 0.14 : -0.10) * ((t - 0.72) / 0.28) : 0;
        const aspectR = (0.58 + 0.42 * Math.abs(Math.cos(ang))) * (1.0 - Math.pow(t, 1.8) * 0.48) * undercut;
        return { r: aspectR, dx: 0.06 * t, dz: 0, y: -0.28 + t * 1.18 + sawTop };
      });
    }
    if (archetype === 'fang') {
      return buildRawCrystalPrism(5, 7, seed, (t, ang, c) => {
        const undercut = t > 0.08 && t < 0.30 ? 1 - 0.16 * Math.sin(((t - 0.08) / 0.22) * Math.PI) : 1.0;
        const taper = Math.max(0.025, (1.0 - Math.pow(t, 1.2) * 0.96) * undercut);
        const curveForward = Math.pow(t, 1.75) * 0.42;
        return {
          r: (0.68 + (c % 2) * 0.16) * taper,
          dx: curveForward * 0.35,
          dz: curveForward,
          y: -0.28 + t * 1.25 + Math.sin(ang + seed) * 0.08 * t,
        };
      });
    }
    if (archetype === 'shelf') {
      return buildRawCrystalPrism(6, 5, seed, (t, ang, c) => {
        // Pronounced meltwater thermal undercut notch around y = 0.05..0.28
        const notch = t > 0.08 && t < 0.38 ? 1 - 0.24 * Math.sin(((t - 0.08) / 0.30) * Math.PI) : 1.0;
        const slopeCut = Math.sin(ang + seed * 0.8) * 0.14 * t;
        const taper = Math.max(0.18, (1.05 - Math.pow(t, 1.65) * 0.62) * notch);
        return { r: (0.86 + (c % 2) * 0.14) * taper, dx: 0.10 * t, dz: 0.05 * t, y: -0.28 + t * 0.84 + slopeCut };
      });
    }
    if (archetype === 'prism') {
      return buildRawCrystalPrism(6, 5, seed, (t, ang, c) => {
        const shearCut = Math.cos(ang - seed) * 0.16 * Math.max(0, t - 0.45);
        const taper = Math.max(0.08, 1.0 - Math.pow(t, 2.0) * 0.72);
        return { r: (0.78 + (c % 2) * 0.15) * taper, dx: 0, dz: 0, y: -0.28 + t * 1.12 + shearCut };
      });
    }
    // 'spire': razor-sharp 5-sided dagger crystal
    return buildRawCrystalPrism(5, 7, seed, (t, ang, c) => {
      const undercut = t > 0.07 && t < 0.28 ? 1 - 0.12 * Math.sin(((t - 0.07) / 0.21) * Math.PI) : 1.0;
      const taper = Math.max(0.018, (1.0 - Math.pow(t, 1.18) * 0.98) * undercut);
      return {
        r: (0.64 + (c % 2) * 0.20) * taper,
        dx: Math.sin(seed) * 0.08 * t,
        dz: Math.cos(seed) * 0.08 * t,
        y: -0.28 + t * 1.32 + Math.sin(ang * 2 + seed) * 0.07 * t,
      };
    });
  };

  // 1d. Photorealistic Glacial Crystal Ice Shard Material:
  //     deep sapphire-cobalt interior, internal hairline fracture cracks, translucent edge backscatter,
  //     frosted upper rime snow, glossy wet melt undercut skirt, and animated meltwater trickles!
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.05,
    envMapIntensity: 0.92,
  });
  iceMat.customProgramCacheKey = () => 'glacial-ice-shard-v2';
  iceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uIceTime = uTime;
    shader.uniforms.uIceSunDir = WORLD_HAZE_UNIFORMS.uSunDir;
    shader.uniforms.uIceSunColor = WORLD_HAZE_UNIFORMS.uSunColor;
    shader.vertexShader = `
      varying vec3 vIceWorldPos;
      varying vec3 vIceWorldNorm;
      varying vec2 vIceLocalUv;
      vec3 iceSafeNormV(vec3 v) {
        float l = length(v);
        return l > 1e-5 ? v / l : vec3(0.0, 1.0, 0.0);
      }
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vIceLocalUv = uv;
       #ifdef USE_INSTANCING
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
      varying vec2 vIceLocalUv;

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
        float n1 = 1.0 - abs(iceNoise(wp.xy * 1.75 + wp.zy * 1.1) * 2.0 - 1.0);
        float n2 = 1.0 - abs(iceNoise(wp.zy * 3.8 - wp.xy * 2.2) * 2.0 - 1.0);
        float runnel = 1.0 - abs(iceNoise(vec2((wp.x + wp.z * 0.7) * 5.1, wp.y * 0.9)) * 2.0 - 1.0);
        return pow(max(n1, 0.0001), 1.6) * 0.42 + pow(max(n2, 0.0001), 1.5) * 0.32 + pow(max(runnel, 0.0001), 1.9) * 0.26;
      }

      float iceFractureCracks(vec3 wp) {
        float c1 = 1.0 - smoothstep(0.0, 0.09, abs(iceNoise(wp.xy * 2.8 + wp.yz * 1.4) - 0.5));
        float c2 = 1.0 - smoothstep(0.0, 0.07, abs(iceNoise(wp.xz * 3.9 - wp.xy * 2.1 + 4.3) - 0.5));
        return clamp(c1 * 0.65 + c2 * 0.55, 0.0, 1.0);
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

         float eps = 0.06;
         float sC = iceScallopField(wp);
         float sX = iceScallopField(wp + vec3(eps, 0.0, 0.0));
         float sY = iceScallopField(wp + vec3(0.0, eps, 0.0));
         float sZ = iceScallopField(wp + vec3(0.0, 0.0, eps));
         vec3 sGrad = vec3(sX - sC, sY - sC, sZ - sC) / eps;
         vec3 pN = iceSafeNorm(wN - sGrad * 0.22);

         float snowTop = smoothstep(0.46, 0.80, pN.y + (iceNoise(wp.xz * 2.9) - 0.5) * 0.22) * smoothstep(0.28, 0.72, vIceLocalUv.y);
         float baseMeltZone = 1.0 - smoothstep(0.14, 0.42, vIceLocalUv.y);
         float cracks = iceFractureCracks(wp);

         // Animated shimmering meltwater film trickling continuously down slanted ice crystal faces
         float dripChannel = iceNoise(vec2((wp.x * 1.6 + wp.z * 1.1) * 3.0, wp.y * 0.45 + uIceTime * 0.68));
         float dripStream = smoothstep(0.56, 0.84, dripChannel) * (1.0 - snowTop * 0.85) * smoothstep(0.08, 0.35, vIceLocalUv.y);

         vec3 deepGlacialBlue = vec3(0.08, 0.32, 0.54);
         vec3 clearCyanIce    = vec3(0.32, 0.72, 0.89);
         vec3 crystalRim      = vec3(0.76, 0.93, 0.99);
         vec3 frostWhite      = vec3(0.89, 0.96, 1.00);
         vec3 iceAlbedo = mix(deepGlacialBlue, clearCyanIce, smoothstep(0.22, 0.82, sC));
         // Internal white air-bubble fissures & stress fractures
         iceAlbedo = mix(iceAlbedo, crystalRim, cracks * 0.58 * (1.0 - baseMeltZone * 0.45));
         iceAlbedo = mix(iceAlbedo, frostWhite, snowTop * 0.82);
         // Dark glassy wet melting zone near base puddle & down meltwater rivulets
         iceAlbedo = mix(iceAlbedo, vec3(0.06, 0.26, 0.42), max(baseMeltZone * 0.58, dripStream * 0.36));

         float sunEnergy = clamp(max(uIceSunColor.r, max(uIceSunColor.g, uIceSunColor.b)), 0.14, 1.0);
         float fresnel = pow(max(1.0 - max(dot(pN, viewD), 0.0), 0.0001), 2.2);
         float backScatterBase = clamp(dot(-sunD, viewD) * 0.5 + 0.5, 0.0, 1.0);
         float backScatter = backScatterBase * backScatterBase;
         float tipThinness = smoothstep(0.35, 0.95, vIceLocalUv.y);
         vec3 sssGlow = vec3(0.20, 0.66, 0.86) * (fresnel * 0.42 + backScatter * 0.32 * (0.45 + 0.55 * tipThinness)) * sunEnergy;
         float sparkle = step(0.93, iceNoise(wp.xy * 11.5 + wp.xz * 8.2)) * snowTop * sunEnergy;

         diffuseColor.rgb = iceAlbedo + sssGlow + uIceSunColor * (sparkle * 0.24);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float baseWet = 1.0 - smoothstep(0.14, 0.42, vIceLocalUv.y);
         float snowRough = smoothstep(0.46, 0.80, iceSafeNorm(vIceWorldNorm).y) * smoothstep(0.28, 0.72, vIceLocalUv.y);
         float meltRun = smoothstep(0.56, 0.84, iceNoise(vec2((vIceWorldPos.x * 1.6 + vIceWorldPos.z * 1.1) * 3.0, vIceWorldPos.y * 0.45 + uIceTime * 0.68)));
         roughnessFactor = mix(mix(0.11, 0.48, snowRough), 0.04, max(baseWet * 0.92, meltRun * 0.78));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         float epsN = 0.06;
         float nC = iceScallopField(vIceWorldPos);
         float nX = iceScallopField(vIceWorldPos + vec3(epsN, 0.0, 0.0));
         float nY = iceScallopField(vIceWorldPos + vec3(0.0, epsN, 0.0));
         float nZ = iceScallopField(vIceWorldPos + vec3(0.0, 0.0, epsN));
         vec3 icePerturb = -vec3(nX - nC, nY - nC, nZ - nC) / epsN;
         normal = iceSafeNorm(normal + (mat3(viewMatrix) * icePerturb) * 0.24);`,
      );
  };

  // Build shared cached crystal shard geometries across all 6 archetypes
  const shardGeos: Record<GlacialShardArchetype, THREE.BufferGeometry[]> = {
    spire: [createGlacialShardGeo('spire', 1.1), createGlacialShardGeo('spire', 3.7)],
    slab: [createGlacialShardGeo('slab', 2.2), createGlacialShardGeo('slab', 5.4)],
    fang: [createGlacialShardGeo('fang', 3.1), createGlacialShardGeo('fang', 6.8)],
    prism: [createGlacialShardGeo('prism', 1.9), createGlacialShardGeo('prism', 4.6)],
    shelf: [createGlacialShardGeo('shelf', 2.6), createGlacialShardGeo('shelf', 6.1)],
    cluster: [createGlacialShardGeo('cluster', 1.5), createGlacialShardGeo('cluster', 4.2)],
  };

  const trickleAnchors: Array<{ x: number; y: number; z: number; poolY: number; rotY: number }> = [];
  for (let si = 0; si < GLACIAL_SHARD_SPECS.length; si++) {
    const b = GLACIAL_SHARD_SPECS[si];
    const pool = shardGeos[b.archetype];
    const geo = pool[si % pool.length];
    const mesh = new THREE.Mesh(geo, iceMat);
    const streamY = getGlacialStreamWaterY(b.z);
    const minEdgeBedY = Math.min(
      sampleActualBedY(b.x, b.z, 0.35),
      sampleActualBedY(b.x + b.sx * 0.34, b.z + b.sz * 0.34, 0.35),
      sampleActualBedY(b.x - b.sx * 0.34, b.z - b.sz * 0.34, 0.35),
    );
    const bedY = Math.min(streamY - 0.16, minEdgeBedY);
    // Anchor prism base deeply below lowest terrain rim so even monumental tilted glacier blocks never float
    mesh.position.set(b.x, bedY + b.sy * 0.08, b.z);
    mesh.scale.set(b.sx, b.sy, b.sz);
    mesh.rotation.set(b.tiltX, b.ry, b.tiltZ);
    mesh.castShadow = b.sy >= 2.2;
    mesh.receiveShadow = true;
    // Collidable solid ice faces (skipNavMesh prevents walking onto tops of vertical ice blocks)
    mesh.userData.skipNavMesh = true;
    mesh.userData.isGlacialShard = true;
    headGroup.add(mesh);

    if (b.sy >= 2.8 || b.archetype === 'fang') {
      trickleAnchors.push({
        x: b.x + Math.sin(b.ry) * b.sx * 0.24,
        y: bedY + b.sy * 0.66,
        z: b.z + Math.cos(b.ry) * b.sz * 0.24 + 0.18,
        poolY: Math.max(streamY, minEdgeBedY),
        rotY: b.ry,
      });
    }
  }

  // 1e. 96 Varied Small Melting Ice Splinters & Half-Dissolved Slivers scattered along all 6 streams & block bases
  const splinterCount = 96;
  const splinterGeo = createGlacialShardGeo('prism', 9.2);
  const splinterInst = new THREE.InstancedMesh(splinterGeo, iceMat, splinterCount);
  splinterInst.castShadow = false;
  splinterInst.receiveShadow = true;
  splinterInst.userData.nonCollidable = true;
  const splinterMeta: Array<{
    x: number;
    y: number;
    z: number;
    sx: number;
    sy: number;
    sz: number;
    rx: number;
    ry: number;
    rz: number;
    phase: number;
    inWater: boolean;
  }> = [];
  for (let i = 0; i < splinterCount; i++) {
    const anchor = GLACIAL_SHARD_SPECS[i % GLACIAL_SHARD_SPECS.length];
    const ang = i * 2.39996 + anchor.seed;
    const rad = anchor.collisionRadius + 0.45 + (i % 5) * 0.52;
    const sx = anchor.x + Math.cos(ang) * rad;
    const sz = anchor.z + Math.sin(ang) * rad;
    const streamY = getGlacialStreamWaterY(sz);
    const groundY = sampleActualBedY(sx, sz, 0.2);
    const inWater = groundY < streamY - 0.04;
    const dimBase = 0.24 + (i % 6) * 0.11;
    const aspectShape = i % 3;
    splinterMeta.push({
      x: sx,
      y: inWater ? streamY - 0.05 : groundY - 0.03,
      z: sz,
      sx: aspectShape === 0 ? dimBase * 1.55 : aspectShape === 1 ? dimBase * 0.72 : dimBase * 1.15,
      sy: aspectShape === 1 ? dimBase * 2.25 : aspectShape === 2 ? dimBase * 0.65 : dimBase * 1.35,
      sz: aspectShape === 0 ? dimBase * 0.78 : dimBase * 1.05,
      rx: Math.sin(i * 1.7) * 0.32,
      ry: (i * 1.47) % (Math.PI * 2),
      rz: Math.cos(i * 2.1) * 0.34,
      phase: i * 0.83,
      inWater,
    });
  }
  headGroup.add(splinterInst);

  // 1f. 420 Instanced Wet Moraine Slate Cobbles & Mid-Stream Riffle Stones following the meandering creeks
  const moraineCobbleGeo = createSculptedRiverRockGeometry(3.4, true);
  const moraineCobbles: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
  const riffleFoamSpots: Array<{ x: number; y: number; z: number; radius: number; phase: number }> = [];
  let cobbleAttempt = 0;
  for (const branch of GLACIAL_STREAM_BRANCHES) {
    const pts = sampleGlacialStreamCenterline(branch, 10);
    for (let pi = 0; pi < pts.length; pi++) {
      const sp = pts[pi];
      cobbleAttempt++;
      for (const side of [-1, 1] as const) {
        if ((cobbleAttempt + (side > 0 ? 1 : 0)) % 3 === 0) continue;
        const bankJitter = 0.72 + ((cobbleAttempt * 7 + (side > 0 ? 3 : 0)) % 7) * 0.14;
        const px = sp.x + sp.sideX * side * (sp.hw * bankJitter);
        const pz = sp.z + sp.sideZ * side * (sp.hw * bankJitter);
        const bedY = sampleActualBedY(px, pz, 0.18);
        const sc = 0.16 + (cobbleAttempt % 5) * 0.055;
        moraineCobbles.push({
          x: px,
          y: bedY - sc * 0.16,
          z: pz,
          sx: sc * (1.15 + (cobbleAttempt % 3) * 0.22),
          sy: sc * 0.56,
          sz: sc * (0.95 + ((cobbleAttempt + 1) % 3) * 0.18),
          ry: (cobbleAttempt * 1.63 + side) % (Math.PI * 2),
          tone: 0.44 + (cobbleAttempt % 5) * 0.06,
        });
      }
      // Subtle shallow-water riffle stones emerging slightly above stream water with whitewater foam rings
      if (pi % 5 === 2 && sp.hw >= 0.58 && riffleFoamSpots.length < 48) {
        const latOff = ((cobbleAttempt % 3) - 1) * sp.hw * 0.38;
        const rx = sp.x + sp.sideX * latOff;
        const rz = sp.z + sp.sideZ * latOff;
        const waterY = getGlacialStreamWaterY(rz) + 0.018;
        const sc = 0.22 + (cobbleAttempt % 3) * 0.07;
        moraineCobbles.push({
          x: rx,
          y: waterY - sc * 0.18,
          z: rz,
          sx: sc * 1.25,
          sy: sc * 0.52,
          sz: sc * 1.05,
          ry: cobbleAttempt * 0.91,
          tone: 0.36,
        });
        riffleFoamSpots.push({
          x: rx,
          y: waterY + 0.022,
          z: rz,
          radius: sc * 1.38,
          phase: cobbleAttempt * 0.71,
        });
      }
    }
  }
  const moraineCobbleInst = new THREE.InstancedMesh(moraineCobbleGeo, rockMat, Math.max(1, moraineCobbles.length));
  moraineCobbleInst.receiveShadow = true;
  moraineCobbleInst.userData.nonCollidable = true;
  moraineCobbles.forEach((mc, idx) => {
    _vec3.set(mc.x, mc.y, mc.z);
    _quat.setFromEuler(_euler.set(Math.sin(idx) * 0.14, mc.ry, Math.cos(idx) * 0.14));
    _scale.set(mc.sx, mc.sy, mc.sz);
    _mat4.compose(_vec3, _quat, _scale);
    moraineCobbleInst.setMatrixAt(idx, _mat4);
    _color.setRGB(mc.tone * 0.92, mc.tone * 0.96, mc.tone * 1.04);
    moraineCobbleInst.setColorAt(idx, _color);
  });
  moraineCobbleInst.instanceMatrix.needsUpdate = true;
  if (moraineCobbleInst.instanceColor) moraineCobbleInst.instanceColor.needsUpdate = true;
  moraineCobbleInst.computeBoundingSphere();
  headGroup.add(moraineCobbleInst);

  if (riffleFoamSpots.length > 0) {
    const riffleRingGeo = new THREE.RingGeometry(0.65, 1.0, 16);
    riffleRingGeo.rotateX(-Math.PI / 2);
    const riffleFoamMat = new THREE.MeshBasicMaterial({
      color: 0xecf9fc,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const riffleFoamInst = new THREE.InstancedMesh(riffleRingGeo, riffleFoamMat, riffleFoamSpots.length);
    riffleFoamInst.userData.nonCollidable = true;
    riffleFoamSpots.forEach((rf, idx) => {
      _vec3.set(rf.x, rf.y, rf.z);
      _quat.identity();
      _scale.set(rf.radius * 1.1, 1, rf.radius * 1.35);
      _mat4.compose(_vec3, _quat, _scale);
      riffleFoamInst.setMatrixAt(idx, _mat4);
    });
    riffleFoamInst.instanceMatrix.needsUpdate = true;
    riffleFoamInst.computeBoundingSphere();
    headGroup.add(riffleFoamInst);
  }

  // 1g. Thin Shimmering Meltwater Trickle Ribbons flowing down shard faces into basal melt-pools
  const meltStreamMat = new THREE.MeshStandardMaterial({
    color: 0xdff7fc,
    roughness: 0.10,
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
       float mt = uMeltTime * 1.85;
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
      const v = iy / segY;
      const py = (0.5 - iy / segY) * h;
      const t = THREE.MathUtils.clamp((h * 0.5 - py) / h, 0, 1);
      const pz = Math.pow(t, 1.4) * 0.42;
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

  for (let i = 0; i < Math.min(18, trickleAnchors.length); i++) {
    const ta = trickleAnchors[i];
    const spanH = Math.max(0.95, Math.min(5.2, ta.y - ta.poolY));
    const streamGeo = createTrickleRibbonGeo(0.28 + (i % 3) * 0.12, spanH, 3, 6);
    const sMesh = new THREE.Mesh(streamGeo, meltStreamMat);
    sMesh.position.set(ta.x, ta.poolY + spanH * 0.5, ta.z);
    sMesh.rotation.y = ta.rotY * 0.35;
    sMesh.userData.nonCollidable = true;
    headGroup.add(sMesh);
  }

  // 1h. Expanding Concentric Meltwater Drip Ripples on the Shard Melt-Pools
  const dripRingGeo = new THREE.RingGeometry(0.12, 0.24, 18);
  dripRingGeo.rotateX(-Math.PI / 2);
  const dripRingMat = new THREE.MeshBasicMaterial({
    color: 0xe6f8fc,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const dripRingCount = Math.max(20, Math.min(26, trickleAnchors.length));
  const dripRings = new THREE.InstancedMesh(dripRingGeo, dripRingMat, dripRingCount);
  dripRings.userData.nonCollidable = true;
  const dripRingMeta = Array.from({ length: dripRingCount }, (_, i) => {
    const a = trickleAnchors[i % Math.max(1, trickleAnchors.length)] ?? { x: 36, y: 2.0, z: -500, poolY: 0.7, rotY: 0 };
    return {
      x: a.x + Math.sin(i * 2.1) * 0.22,
      y: a.poolY + 0.024,
      z: a.z + 0.34,
      phase: i / dripRingCount,
      speed: 0.46 + (i % 3) * 0.12,
    };
  });
  headGroup.add(dripRings);

  // 1i. Slow Falling Meltwater Droplets dripping off overhanging shard crystal tips
  const mistCount = 64;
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
  const mistMeta: Array<{ ax: number; ay: number; az: number; poolY: number; phase: number; speed: number }> = [];
  for (let i = 0; i < mistCount; i++) {
    const a = trickleAnchors[i % Math.max(1, trickleAnchors.length)] ?? { x: 36, y: 2.0, z: -500, poolY: 0.7, rotY: 0 };
    mistMeta.push({
      ax: a.x + Math.sin(i * 5.7) * 0.42,
      ay: a.poolY + 1.8 + (i % 4) * 0.65,
      az: a.z + 0.24 + Math.cos(i * 3.1) * 0.22,
      poolY: a.poolY,
      phase: i / mistCount,
      speed: 0.56 + (i % 4) * 0.14,
    });
  }
  headGroup.add(mistInst);

  // 1j. Low-lying Cold Glacial Frost Mist hugging the mountain-foot shards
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
    g.addColorStop(0, 'rgba(225, 244, 255, 0.52)');
    g.addColorStop(0.5, 'rgba(205, 232, 248, 0.20)');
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
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const vaporCount = 32;
  const vaporInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.6, 2.0), vaporMat, vaporCount);
  vaporInst.userData.nonCollidable = true;
  const vaporMeta = Array.from({ length: vaporCount }, (_, i) => {
    const anchor = GLACIAL_SHARD_SPECS[i % GLACIAL_SHARD_SPECS.length];
    return {
      x: anchor.x + Math.sin(i * 3.9) * 3.2,
      yBase: getGlacialStreamWaterY(anchor.z) + 0.42,
      oz: anchor.z,
      phase: i * 0.63,
      speed: 0.14 + (i % 4) * 0.04,
      scale: 0.95 + (i % 4) * 0.34,
    };
  });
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

  // 4. Submerged Riverbed Cobbles (visible through clear translucent shallow water from z = -408..632!)
  const cobbleGeo = new THREE.IcosahedronGeometry(0.27, 1);
  const cAttr = cobbleGeo.attributes.position;
  for (let i = 0; i < cAttr.count; i++) {
    cAttr.setXYZ(i, cAttr.getX(i) * 1.24, cAttr.getY(i) * 0.42, cAttr.getZ(i) * 0.96);
  }
  cobbleGeo.computeVertexNormals();
  const cobbleCoords: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
  for (let i = 0; i < 940; i++) {
    const z = -406 + i * 1.09 + Math.sin(i * 3.7) * 0.35;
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

  for (let i = 0; i < 380; i++) {
    const z = -404 + i * 2.71 + Math.sin(i * 2.3) * 0.55;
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

  const smallBoulders = bankBoulders.filter((b) => b.sx < 0.72);
  const largeBankBoulders = bankBoulders.filter((b) => b.sx >= 0.72);
  const smallBoulderInst = new THREE.InstancedMesh(boulderGeoB, rockMat, Math.max(1, smallBoulders.length));
  smallBoulderInst.castShadow = true;
  smallBoulderInst.receiveShadow = true;
  smallBoulderInst.userData.nonCollidable = true;
  smallBoulders.forEach((b, idx) => {
    _vec3.set(b.x, b.y, b.z);
    _quat.setFromEuler(_euler.set(b.rx, b.ry, Math.cos(idx) * 0.15));
    _scale.set(b.sx, b.sy, b.sz);
    _mat4.compose(_vec3, _quat, _scale);
    smallBoulderInst.setMatrixAt(idx, _mat4);
    _color.setRGB(b.tone, b.tone * 0.98, b.tone * 0.94);
    smallBoulderInst.setColorAt(idx, _color);
  });
  smallBoulderInst.instanceMatrix.needsUpdate = true;
  if (smallBoulderInst.instanceColor) smallBoulderInst.instanceColor.needsUpdate = true;
  smallBoulderInst.computeBoundingSphere();
  group.add(smallBoulderInst);

  const boulderInst = new THREE.InstancedMesh(boulderGeoA, rockMat, Math.max(1, largeBankBoulders.length));
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  boulderInst.userData.skipNavMesh = true;
  largeBankBoulders.forEach((b, idx) => {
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
  for (let i = 0; i < 540; i++) {
    const z = -402 + i * 1.92 + Math.sin(i * 4.7) * 0.6;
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
  const logCount = 22;
  const logInst = new THREE.InstancedMesh(logGeo, logMat, logCount);
  logInst.castShadow = true;
  logInst.receiveShadow = true;
  logInst.userData.nonCollidable = true;
  for (let i = 0; i < logCount; i++) {
    let z = -375 + i * 44;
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
  const leafCount = 140;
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

    // Gently bob only the partially submerged small crystal splinters; grounded splinters stay settled
    for (let i = 0; i < splinterCount; i++) {
      const s = splinterMeta[i];
      const bob = s.inWater ? Math.sin(elapsed * 1.05 + s.phase) * 0.016 : 0;
      _vec3.set(s.x, s.y + bob, s.z);
      _quat.setFromEuler(
        _euler.set(
          s.rx + (s.inWater ? Math.sin(elapsed * 0.75 + s.phase) * 0.025 : 0),
          s.ry,
          s.rz + (s.inWater ? Math.cos(elapsed * 0.65 + s.phase) * 0.025 : 0),
        ),
      );
      _scale.set(s.sx, s.sy, s.sz);
      _mat4.compose(_vec3, _quat, _scale);
      splinterInst.setMatrixAt(i, _mat4);
    }
    splinterInst.instanceMatrix.needsUpdate = true;

    // Animate expanding melt-drip concentric ripples on shard melt-pools
    for (let i = 0; i < dripRingCount; i++) {
      const dr = dripRingMeta[i];
      const cyc = (elapsed * dr.speed + dr.phase) % 1.0;
      const sc = 0.28 + cyc * 2.4;
      _vec3.set(dr.x, dr.y, dr.z);
      _quat.setFromEuler(_euler.set(0, 0, 0));
      _scale.set(sc, 1.0, sc);
      _mat4.compose(_vec3, _quat, _scale);
      dripRings.setMatrixAt(i, _mat4);
    }
    dripRings.instanceMatrix.needsUpdate = true;

    // Animate slow falling meltwater droplets dripping off sharp shard overhangs
    for (let i = 0; i < mistCount; i++) {
      const m = mistMeta[i];
      const cycle = (elapsed * m.speed + m.phase) % 1.0;
      const fallDist = Math.max(0.45, m.ay - m.poolY);
      const y = m.ay - Math.pow(Math.max(0, cycle), 1.75) * fallDist;
      const sc = cycle > 0.94 ? 0.01 : 1.0;
      _vec3.set(m.ax, y, m.az);
      _quat.setFromEuler(_euler.set(0, 0, 0));
      _scale.setScalar(sc);
      _mat4.compose(_vec3, _quat, _scale);
      mistInst.setMatrixAt(i, _mat4);
    }
    mistInst.instanceMatrix.needsUpdate = true;

    // Animate low cold glacial mist wisps drifting over the mountain-foot shard field
    for (let i = 0; i < vaporCount; i++) {
      const vp = vaporMeta[i];
      const cyc = (elapsed * vp.speed + vp.phase) % 1.0;
      const y = vp.yBase + Math.sin(cyc * Math.PI) * 0.36;
      const sc = vp.scale * (0.65 + Math.sin(cyc * Math.PI) * 0.50);
      _vec3.set(vp.x + Math.sin(elapsed * 0.42 + vp.phase) * 0.95, y, vp.oz + cyc * 3.4);
      _quat.setFromEuler(_euler.set(0, 0.14 * Math.sin(vp.phase), 0));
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
  splinterInst.computeBoundingSphere();
  dripRings.computeBoundingSphere();
  mistInst.computeBoundingSphere();
  vaporInst.computeBoundingSphere();
  floatingLeaves.computeBoundingSphere();

  return {
    group,
    update: applyDynamicTransforms,
  };
}
