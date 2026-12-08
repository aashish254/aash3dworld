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
  getRiverHalfWidthAt,
  getRiverSteppingStones,
  getSculptedRiverBedY,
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
  // Smooth high-detail river-worn boulder geometry with stratified erosion planes
  const geo = new THREE.SphereGeometry(1.0, 24, 16);
  if (geo.attributes.uv) {
    geo.setAttribute('uv1', geo.attributes.uv.clone());
  }
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 2.3 + seed) * Math.cos(vz * 2.6 - seed * 0.7);
    const n2 = Math.sin(vy * 3.7 + vx * 2.9 + seed * 1.9);
    const n3 = Math.cos(vx * 5.2 - vz * 4.8 + vy * 3.1 + seed * 2.7) * 0.04;
    const strata = Math.sin(vy * 7.2 + vx * 1.5 + seed) * 0.025;
    const disp = 0.86 + 0.14 * n1 + 0.055 * n2 + n3 + strata;
    let ny = vy * disp * 0.76;
    if (flattenBottom && ny < -0.22) {
      ny = -0.22 + (ny + 0.22) * 0.52;
    }
    pos.setXYZ(i, vx * disp, ny, vz * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSteppingStoneGeometry(): THREE.BufferGeometry {
  // Flat-topped chamfered natural slab: top surface strictly at local y = 0.0, extending down to -1.05
  const geo = new THREE.CylinderGeometry(0.95, 1.14, 1.05, 22, 4);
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
    const radialWobble =
      1.0 +
      0.068 * Math.sin(ang * 3.0 + 0.6) +
      0.038 * Math.cos(ang * 5.0 - 0.9) +
      0.020 * Math.sin(ang * 7.0 + 1.4);
    const isTopFace = vy > -0.03;
    const sideFacet = isTopFace ? 0 : Math.sin(ang * 4.0 + vy * 5.0) * 0.028;
    const scaleR = (isTopFace ? radialWobble * 0.97 : radialWobble) + sideFacet;
    pos.setXYZ(i, vx * scaleR, vy, vz * scaleR);
  }
  geo.computeVertexNormals();
  return geo;
}

function createWetRiverRockMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.84,
    color: 0xc2beb6,
    roughness: 0.72,
    metalness: 0.05,
  });

  mat.customProgramCacheKey = () => 'river-wet-moss-rock-v2';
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

      float rkHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 39.47);
        return fract(p.x * p.y);
      }

      float rkNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(rkHash(i), rkHash(i + vec2(1.0, 0.0)), u.x),
          mix(rkHash(i + vec2(0.0, 1.0)), rkHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float rkFbm(vec2 p) {
        float v = rkNoise(p) * 0.56;
        v += rkNoise(p * 2.13 + vec2(3.7, 8.1)) * 0.29;
        v += rkNoise(p * 4.41 + vec2(9.2, 4.3)) * 0.15;
        return v;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 rkWp = vRockWorldPos;
         vec3 rkN = normalize(vRockWorldNorm);
         float rockWaterY = ${RIVER_EXTENT.waterY.toFixed(2)};
         float rockSplashMask = 1.0 - smoothstep(rockWaterY - 0.04, rockWaterY + 0.34, rkWp.y);
         float rockSubmergeMask = 1.0 - smoothstep(rockWaterY - 0.36, rockWaterY + 0.02, rkWp.y);

         // Smooth mineral granite grain & fluvial striations (zero blocky integer quantization!)
         float mineralGrain = rkFbm(rkWp.xz * 4.8 + vec2(rkWp.y * 3.1, -rkWp.y * 2.4));
         float fineSpeck = rkNoise(rkWp.xz * 18.5 + rkWp.y * 14.0);
         diffuseColor.rgb *= mix(0.84, 1.14, mineralGrain) * (0.94 + 0.12 * fineSpeck);

         // Damp darkened stone zone near water + cool turquoise underwater tint
         diffuseColor.rgb *= mix(1.0, 0.44, rockSplashMask);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.90, 0.92), rockSubmergeMask * 0.48);

         // Smooth multi-scale velvet river moss on upward-facing damp stone crests
         float mossFbm = rkFbm(rkWp.xz * 1.45 + vec2(rkWp.y * 0.85, 2.3));
         float mossDetail = rkNoise(rkWp.xz * 7.2 + 5.1);
         float mossUp = smoothstep(0.48, 0.88, rkN.y);
         float mossBand = smoothstep(rockWaterY + 0.03, rockWaterY + 0.19, rkWp.y)
                        * (1.0 - smoothstep(rockWaterY + 0.48, rockWaterY + 1.05, rkWp.y));
         float mossDensity = smoothstep(0.46, 0.74, mossFbm * 0.78 + mossDetail * 0.28);
         float mossMask = mossUp * mossBand * mossDensity * 0.68;
         vec3 mossColor = mix(vec3(0.14, 0.25, 0.09), vec3(0.28, 0.42, 0.15), smoothstep(0.3, 0.85, mossDetail));
         diffuseColor.rgb = mix(diffuseColor.rgb, mossColor, mossMask);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float rockWetR = 1.0 - smoothstep(${RIVER_EXTENT.waterY.toFixed(2)} - 0.03, ${RIVER_EXTENT.waterY.toFixed(2)} + 0.28, vRockWorldPos.y);
         roughnessFactor = mix(roughnessFactor, 0.12, rockWetR * 0.92);`,
      );
  };
  return mat;
}

/**
 * Builds high-resolution contoured riverbed + organic wet-pebble shoreline + mossy bank collar meshes
 * cleanly bypassing Pashupatinath stone Aryaghat masonry (z = 234..366) so shorelines curve silkily
 * with zero 3.36m sawtooth terrain triangles or exposed dry gray patches inside the river.
 */
function buildSculptedRiverbedMeshes(
  group: THREE.Group,
  textures: ProceduralTextureSet,
  terrainMesh?: THREE.Mesh,
): void {
  const bedMat = new THREE.MeshStandardMaterial({
    map: textures.pebbleMap ?? textures.rockMap,
    normalMap: textures.pebbleNormal ?? textures.rockNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: textures.pebbleRough ?? textures.rockRough,
    aoMap: textures.pebbleAo ?? textures.rockAo,
    aoMapIntensity: 0.86,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.03,
    vertexColors: true,
  });

  bedMat.customProgramCacheKey = () => 'sculpted-riverbed-wet-shore-v1';
  bedMat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      attribute float aBedShoreBlend;
      varying vec3 vBedWorldPos;
      varying float vBedShoreBlend;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vBedShoreBlend = aBedShoreBlend;
       vec4 bwp = modelMatrix * vec4(transformed, 1.0);
       vBedWorldPos = bwp.xyz;
       #include <project_vertex>`,
    );
    shader.fragmentShader = `
      varying vec3 vBedWorldPos;
      varying float vBedShoreBlend;
      float rbHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.32);
        return fract(p.x * p.y);
      }
      float rbNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(rbHash(i), rbHash(i + vec2(1.0, 0.0)), u.x),
          mix(rbHash(i + vec2(0.0, 1.0)), rbHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float rbFbm(vec2 p) {
        return rbNoise(p) * 0.58 + rbNoise(p * 2.17 + vec2(4.2, 1.9)) * 0.28 + rbNoise(p * 4.35 + vec2(8.1, 6.7)) * 0.14;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float rWy = ${RIVER_EXTENT.waterY.toFixed(2)};
         vec2 wpB = vBedWorldPos.xz;
         float pebVar = rbFbm(wpB * 0.55);
         float siltNoise = rbFbm(wpB * 1.45 + 3.2);
         float wetZone = 1.0 - smoothstep(rWy - 0.02, rWy + 0.18, vBedWorldPos.y);
         float submergeZone = 1.0 - smoothstep(rWy - 0.45, rWy + 0.01, vBedWorldPos.y);

         // Warm wet cobbles near waterline -> mossy bank verge -> seamless meadow skirt color
         diffuseColor.rgb *= mix(0.84, 1.14, pebVar);
         diffuseColor.rgb *= mix(1.0, 0.48, wetZone * (1.0 - submergeZone * 0.25));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.68, 0.92, 0.90), submergeZone * 0.36);

         // Damp bank moss hugging the upper wet edge (0.04m..0.38m above waterline)
         float bankMossBand = smoothstep(rWy + 0.05, rWy + 0.24, vBedWorldPos.y) * (1.0 - smoothstep(rWy + 0.45, rWy + 0.85, vBedWorldPos.y));
         float bankMoss = bankMossBand * smoothstep(0.42, 0.72, siltNoise) * (1.0 - vBedShoreBlend * 0.5);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.31, 0.13), bankMoss * 0.58);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float rWet = 1.0 - smoothstep(${RIVER_EXTENT.waterY.toFixed(2)} - 0.02, ${RIVER_EXTENT.waterY.toFixed(2)} + 0.16, vBedWorldPos.y);
         roughnessFactor = mix(roughnessFactor, 0.14, rWet * 0.90);`,
      );
  };

  const buildReach = (name: string, zStart: number, zEnd: number, rowStep: number) => {
    const zSpan = zEnd - zStart;
    const zSegs = Math.max(8, Math.round(zSpan / rowStep));
    const rows = zSegs + 1;
    const crossSegs = 34;
    const cols = crossSegs + 1;
    const vertCount = rows * cols;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const shoreBlend = new Float32Array(vertCount);
    const indices: number[] = [];

    const westGrassCol = new THREE.Color(0x5d7a3d);
    const eastGrassCol = new THREE.Color(0x887f47);
    const gravelCol = new THREE.Color(0xa6a196);

    for (let ir = 0; ir < rows; ir++) {
      const rz = zStart + (ir / zSegs) * zSpan;
      const cx = getRiverCenterX(rz);
      const hwL = getRiverHalfWidthAt(rz, -1);
      const hwR = getRiverHalfWidthAt(rz, 1);

      // Blend cleanly down under Pashupatinath courtyard edges at z ~ 232 & z ~ 368
      let endTuck = 0;
      if (zEnd <= 240 && rz > zEnd - 10) {
        endTuck = THREE.MathUtils.smoothstep(rz, zEnd - 10, zEnd);
      } else if (zStart >= 360 && rz < zStart + 10) {
        endTuck = 1 - THREE.MathUtils.smoothstep(rz, zStart, zStart + 10);
      }

      for (let ic = 0; ic < cols; ic++) {
        const uNorm = (ic / crossSegs) * 2 - 1; // -1 .. +1
        const side: -1 | 1 = uNorm < 0 ? -1 : 1;
        const hw = side < 0 ? hwL : hwR;
        const maxExtent = hw + 3.45;
        const dx = uNorm * maxExtent;
        const wx = cx + dx;
        const absDx = Math.abs(dx);

        let wy = getSculptedRiverBedY(wx, rz);
        const outerOver = absDx - (hw + 1.55);
        let skirtBlend = 0;
        if (outerOver > 0) {
          skirtBlend = THREE.MathUtils.smoothstep(outerOver, 0, 1.9);
          const terrainBaseY = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, wx, rz) : groundHeightAt(wx, rz, { includeBridges: false });
          wy = THREE.MathUtils.lerp(wy, terrainBaseY - 0.22, skirtBlend);
        } else if (absDx > hw + 0.1) {
          // Slightly proud sculpted shoulder at waterline so coarse 3.36m terrain never pierces shoreline
          wy += 0.04 * THREE.MathUtils.smoothstep(absDx, hw + 0.1, hw + 0.9);
        }
        if (endTuck > 0) {
          const fallbackY = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, wx, rz) : groundHeightAt(wx, rz, { includeBridges: false });
          wy = THREE.MathUtils.lerp(wy, fallbackY - 0.24, endTuck);
        }

        const idx = ir * cols + ic;
        positions[idx * 3] = wx;
        positions[idx * 3 + 1] = wy;
        positions[idx * 3 + 2] = rz;
        uvs[idx * 2] = (dx + 12) / 3.4;
        uvs[idx * 2 + 1] = rz / 3.4;
        shoreBlend[idx] = skirtBlend;

        const grassTint = side < 0 ? westGrassCol : eastGrassCol;
        const grassMix = THREE.MathUtils.smoothstep(absDx, hw + 0.65, hw + 2.35);
        _color.copy(gravelCol).lerp(grassTint, grassMix * 0.85);
        colors[idx * 3] = _color.r;
        colors[idx * 3 + 1] = _color.g;
        colors[idx * 3 + 2] = _color.b;
      }
    }

    for (let ir = 0; ir < zSegs; ir++) {
      for (let ic = 0; ic < crossSegs; ic++) {
        const a = ir * cols + ic;
        const b = (ir + 1) * cols + ic;
        const c = (ir + 1) * cols + (ic + 1);
        const d = ir * cols + (ic + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const bedGeo = new THREE.BufferGeometry();
    bedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    bedGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    bedGeo.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(), 2));
    bedGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    bedGeo.setAttribute('aBedShoreBlend', new THREE.BufferAttribute(shoreBlend, 1));
    bedGeo.setIndex(indices);
    bedGeo.computeVertexNormals();

    const bedMesh = new THREE.Mesh(bedGeo, bedMat);
    bedMesh.name = name;
    bedMesh.receiveShadow = true;
    bedMesh.userData.isSculptedRiverbed = true;
    group.add(bedMesh);
  };

  buildReach('sculpted-riverbed-north', RIVER_EXTENT.minZ - 2, 232, 0.95);
  buildReach('sculpted-riverbed-south', 368, RIVER_EXTENT.maxZ + 2, 0.95);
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

  const sampleRiverBedOrTerrainY = (x: number, z: number, rim = 0.45): number => {
    if (z >= RIVER_EXTENT.minZ - 2 && z <= RIVER_EXTENT.maxZ + 2 && (z < 232 || z > 368)) {
      const dist = Math.abs(x - getRiverCenterX(z));
      const side: -1 | 1 = x - getRiverCenterX(z) < 0 ? -1 : 1;
      const hw = getRiverHalfWidthAt(z, side);
      if (dist <= hw + 1.6) {
        return getSculptedRiverBedY(x, z);
      }
    }
    return sampleActualBedY(x, z, rim);
  };

  const boulderGeoA = createSculptedRiverRockGeometry(1.3, true);
  const boulderGeoB = createSculptedRiverRockGeometry(4.7, false);
  const rockMat = createWetRiverRockMaterial(textures);

  // Build silky-smooth contoured high-res riverbed & wet-bank collar outside Pashupatinath masonry
  buildSculptedRiverbedMeshes(group, textures, terrainMesh);

  // 1. Mountain-Foot Glacial Ice Blocks & Connected Meltwater Stream Network (z = -572..-408)
  const headGroup = new THREE.Group();
  headGroup.name = 'glacial-ice-shard-headwaters';

  // 1a. High-detail subdivided fractured Himalayan granite/gneiss boulders & multi-tier talus scree
  const createFracturedMoraineGeo = (seed: number): THREE.BufferGeometry => {
    const geo = new THREE.IcosahedronGeometry(1.0, 5);
    const pos = geo.attributes.position;
    const planes: Array<[number, number, number, number]> = [
      [Math.sin(seed * 1.7), 0.72, Math.cos(seed * 1.7), 0.70],
      [-Math.cos(seed * 2.3), 0.44, Math.sin(seed * 2.3), 0.72],
      [Math.sin(seed * 3.1 + 1.1), -0.32, Math.cos(seed * 3.1 + 1.1), 0.73],
      [Math.cos(seed * 4.3), 0.22, -Math.sin(seed * 4.3), 0.74],
      [-Math.sin(seed * 5.7), 0.56, -Math.cos(seed * 5.7), 0.74],
      [Math.cos(seed * 6.9), -0.18, Math.sin(seed * 6.9), 0.76],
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
      // Sharp multi-octave Himalayan gneiss strata & angular fracture cleavages
      const ridge1 = 1 - Math.abs(Math.sin(vx * 3.8 + seed) * Math.cos(vz * 4.2 - vy * 2.6));
      const ridge2 = 1 - Math.abs(Math.sin(vx * 8.4 - vy * 6.9 + vz * 5.8 + seed * 1.7));
      const stepLedge = Math.sin(vy * 11.2 + vx * 3.4 - vz * 2.2 + seed) * 0.048;
      const chip = Math.sin(vx * 16.5 + vz * 14.1 + vy * 12.4 + seed * 2.3) * 0.036;
      const crag = 0.76 + ridge1 * 0.23 + ridge2 * 0.11 + chip + stepLedge;
      vx *= crag * 1.12;
      vy *= crag * 0.88;
      vz *= crag * 1.07;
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
    normalScale: new THREE.Vector2(1.85, 1.85),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.94,
    color: 0xcfd2d6,
    roughness: 0.86,
    metalness: 0.06,
  });
  moraineRockMat.customProgramCacheKey = () => 'glacial-moraine-granite-v2';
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
      float mrFbm(vec2 p) {
        return mrNoise(p) * 0.56 + mrNoise(p * 2.13 + vec2(4.1, 7.3)) * 0.29 + mrNoise(p * 4.41 + vec2(9.2, 2.7)) * 0.15;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 wp = vMoraineWorldPos;
         vec3 wn = normalize(vMoraineWorldNorm);
         float grain = mrFbm(wp.xz * 6.5 + wp.y * 4.8);
         float fineCrack = 1.0 - smoothstep(0.0, 0.075, abs(mrFbm(wp.xy * 4.8 + wp.zy * 3.7) - 0.5));
         float strataBand = mrFbm(vec2(wp.x * 1.3 + wp.z * 1.1, wp.y * 5.8));
         float quartzVein = 1.0 - smoothstep(0.0, 0.055, abs(mrFbm(vec2(wp.x * 2.4 - wp.y * 3.2, wp.z * 2.2)) - 0.5));
         float micaGlint = step(0.85, mrNoise(wp.xz * 26.0 + wp.y * 22.0));
         float oxidePatch = smoothstep(0.54, 0.80, mrFbm(wp.xz * 1.8 + wp.y * 1.4));
         float mapLichen = smoothstep(0.56, 0.82, mrFbm(wp.xz * 2.6 + 9.2)) * smoothstep(0.22, 0.68, wn.y);
         float frostDust = smoothstep(0.58, 0.88, wn.y + (grain - 0.5) * 0.26) * smoothstep(-490.0, -555.0, wp.z);

         vec3 graniteDark = vec3(0.21, 0.23, 0.25);
         vec3 graniteMid  = vec3(0.46, 0.48, 0.50);
         vec3 ironOchre   = vec3(0.48, 0.36, 0.25);
         vec3 alpineLichen = vec3(0.42, 0.49, 0.22);
         vec3 baseStone = mix(graniteDark, graniteMid, clamp(grain * 0.62 + strataBand * 0.45, 0.0, 1.0));
         baseStone = mix(baseStone, ironOchre, oxidePatch * 0.30);
         baseStone *= (1.0 - fineCrack * 0.52);
         baseStone = mix(baseStone, vec3(0.78, 0.80, 0.82), quartzVein * 0.55);
         baseStone += vec3(0.18, 0.19, 0.20) * micaGlint;
         baseStone = mix(baseStone, alpineLichen, mapLichen * 0.42);
         baseStone = mix(baseStone, vec3(0.84, 0.91, 0.96), frostDust * 0.52);

         // Wet glossy meltwater skirt near local mountain-foot elevation
         float wetRim = 1.0 - smoothstep(-0.08, 0.45, wp.y - (1.85 + (wp.z + 560.0) * -0.014));
         baseStone = mix(baseStone, baseStone * vec3(0.48, 0.53, 0.58), wetRim * 0.58);
         diffuseColor.rgb *= baseStone * 1.78;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float mrWet = 1.0 - smoothstep(-0.08, 0.45, vMoraineWorldPos.y - (1.85 + (vMoraineWorldPos.z + 560.0) * -0.014));
         roughnessFactor = mix(roughnessFactor, 0.14, mrWet * 0.88);`,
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

    // Nest 4 angular satellite talus scree stones solidly around each outcrop base
    for (let si = 0; si < 4; si++) {
      const ang = rk.ry + (si - 1.5) * 1.48 + (ri % 3) * 0.31;
      const ringDist = si < 2 ? 0.56 : 0.72;
      const offX = Math.cos(ang) * rk.sx * ringDist;
      const offZ = Math.sin(ang) * rk.sz * ringDist;
      const subGround = sampleActualBedY(rk.x + offX, rk.z + offZ, 0.25);
      const subScale = (si < 2 ? 0.38 : 0.24) + ((ri + si) % 3) * 0.11;
      const scree = new THREE.Mesh(screeGeo, moraineRockMat);
      scree.position.set(rk.x + offX, subGround + rk.sy * subScale * 0.24 - 0.18, rk.z + offZ);
      scree.scale.set(rk.sx * subScale, rk.sy * subScale * 0.74, rk.sz * subScale);
      scree.rotation.set(0.14 * (si - 1.5), ang * 1.4, 0.09);
      scree.castShadow = false;
      scree.receiveShadow = true;
      scree.userData.skipNavMesh = true;
      headGroup.add(scree);
    }
  }

  // 1b. Sculpted High-Res Gravel Meltwater Streambeds & Crystal-Clear Mountain Brook Shader
  const buildOrganicMeltStreamGeo = (
    branch: (typeof GLACIAL_STREAM_BRANCHES)[number],
    samplesPerSpan = 26,
    braidSideBias = 0,
    widthScale = 1.0,
    featherStart = 0.04,
    featherEnd = 0.07,
  ): THREE.BufferGeometry => {
    const pts = sampleGlacialStreamCenterline(branch, samplesPerSpan, braidSideBias);
    const totalLenSegs = pts.length - 1;
    const crossSegs = 12;
    const cols = crossSegs + 1;
    const rows = pts.length;
    const positions = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const halfWidths = new Float32Array(rows * cols);
    const endFades = new Float32Array(rows * cols);
    const bedDepths = new Float32Array(rows * cols);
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
      const nominalWY = getGlacialStreamWaterY(sp.z) + 0.028;
      const gMid = sampleMaxTerrainBedY(sp.x, sp.z, 0.35);
      const gL1 = sampleMaxTerrainBedY(sp.x - sp.sideX * sampleSpan * 0.52, sp.z - sp.sideZ * sampleSpan * 0.52, 0.35);
      const gR1 = sampleMaxTerrainBedY(sp.x + sp.sideX * sampleSpan * 0.52, sp.z + sp.sideZ * sampleSpan * 0.52, 0.35);
      const gL2 = sampleMaxTerrainBedY(sp.x - sp.sideX * sampleSpan, sp.z - sp.sideZ * sampleSpan, 0.35);
      const gR2 = sampleMaxTerrainBedY(sp.x + sp.sideX * sampleSpan, sp.z + sp.sideZ * sampleSpan, 0.35);
      let wy = Math.max(nominalWY, Math.max(gMid, gL1, gR1, gL2, gR2) + 0.042);
      if (!isTributary && sp.z >= -412.5) {
        const mouthT = THREE.MathUtils.smoothstep(sp.z, -412.5, -409.5);
        const targetRiverY = Math.max(RIVER_EXTENT.waterY + 0.022, Math.max(gMid, gL1, gR1, gL2, gR2) + 0.038);
        wy = THREE.MathUtils.lerp(wy, targetRiverY, mouthT);
      }
      rowData.push({ px: sp.x, pz: sp.z, sideX: sp.sideX, sideZ: sp.sideZ, hw, wy, u: sp.u });
    }

    for (let pass = 0; pass < 3; pass++) {
      for (let ir = 1; ir < rows - 1; ir++) {
        const avg = (rowData[ir - 1].wy + rowData[ir].wy + rowData[ir + 1].wy) / 3;
        if (avg > rowData[ir].wy) rowData[ir].wy = avg;
      }
    }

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
        const centerDepthFactor = Math.max(0, 1 - Math.pow(Math.abs(offNorm) / 0.88, 1.8));
        bedDepths[vIdx] = centerDepthFactor * Math.min(0.32, 0.09 + hw * 0.12);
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
    streamGeo.setAttribute('aStreamDepth', new THREE.BufferAttribute(bedDepths, 1));
    streamGeo.setIndex(indices);
    streamGeo.computeVertexNormals();
    return streamGeo;
  };

  // Sculpted high-resolution wet-shingle & mossy-gravel creek beds strictly beneath each meltwater stream
  const meltBedMat = new THREE.MeshStandardMaterial({
    map: textures.pebbleMap ?? textures.rockMap,
    normalMap: textures.pebbleNormal ?? textures.rockNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: textures.pebbleRough ?? textures.rockRough,
    aoMap: textures.pebbleAo ?? textures.rockAo,
    aoMapIntensity: 0.86,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
    vertexColors: true,
  });
  meltBedMat.customProgramCacheKey = () => 'glacial-melt-bed-shingle-v1';
  meltBedMat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      varying vec3 vMbWorldPos;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vMbWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       #include <project_vertex>`,
    );
    shader.fragmentShader = `
      varying vec3 vMbWorldPos;
      float mbHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.32);
        return fract(p.x * p.y);
      }
      float mbNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mbHash(i), mbHash(i + vec2(1.0, 0.0)), u.x),
          mix(mbHash(i + vec2(0.0, 1.0)), mbHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec2 wpM = vMbWorldPos.xz;
         float gravelGrain = mbNoise(wpM * 2.4) * 0.6 + mbNoise(wpM * 6.8) * 0.4;
         float lichenMoss = smoothstep(0.50, 0.80, mbNoise(wpM * 1.4 + 2.7));
         diffuseColor.rgb *= mix(0.74, 1.18, gravelGrain);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.34, 0.16), lichenMoss * 0.28);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = mix(roughnessFactor, 0.18, 0.72);`,
      );
  };

  for (const branch of GLACIAL_STREAM_BRANCHES) {
    const pts = sampleGlacialStreamCenterline(branch, 26, 0);
    const rows = pts.length;
    const crossSegs = 16;
    const cols = crossSegs + 1;
    const pos = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const colors = new Float32Array(rows * cols * 3);
    const idxList: number[] = [];
    const wetCol = new THREE.Color(0x52575a);
    const pebbleCol = new THREE.Color(0x7c7d78);
    const vergeCol = new THREE.Color(0x4f5a38);
    const nodes = branch.nodes;

    for (let ir = 0; ir < rows; ir++) {
      const sp = pts[ir];
      let hw = sp.hw;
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
      const bedSpan = hw * 2.1;
      const waterY = getGlacialStreamWaterY(sp.z) + 0.025;
      for (let ic = 0; ic < cols; ic++) {
        const u = ic / crossSegs;
        const offNorm = (u - 0.5) * 2.0; // -1..1
        const absN = Math.abs(offNorm);
        const wx = sp.x + sp.sideX * offNorm * bedSpan;
        const wz = sp.z + sp.sideZ * offNorm * bedSpan;
        const tY = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, wx, wz) : groundHeightAt(wx, wz, { includeBridges: false });

        let by: number;
        if (absN <= 0.48) {
          // Concave pebbled creek bed clearly submerged 8..16cm beneath clear stream surface
          const rimT = THREE.MathUtils.smoothstep(absN, 0.14, 0.48);
          const channelFloor = Math.max(tY + 0.008, waterY - THREE.MathUtils.lerp(0.16, 0.025, rimT));
          by = Math.min(waterY - 0.022, channelFloor);
        } else if (absN <= 0.72) {
          // Wet cobble margin rising smoothly just proud of terrain & waterline
          const lipT = THREE.MathUtils.smoothstep(absN, 0.48, 0.72);
          by = THREE.MathUtils.lerp(Math.min(waterY - 0.022, tY + 0.02), tY + 0.032, lipT);
        } else {
          // Outer mossy scree skirt tucked seamlessly below terrainMesh
          const tuckT = THREE.MathUtils.smoothstep(absN, 0.72, 1.0);
          by = THREE.MathUtils.lerp(tY + 0.032, tY - 0.16, tuckT);
        }
        // Tuck ends cleanly below main river mouth
        if (branch.id === 'central-melt-spine' && wz > -415) {
          const mT = THREE.MathUtils.smoothstep(wz, -415, -409.5);
          by = THREE.MathUtils.lerp(by, tY - 0.20, mT);
        }

        const vIdx = ir * cols + ic;
        pos[vIdx * 3] = wx;
        pos[vIdx * 3 + 1] = by;
        pos[vIdx * 3 + 2] = wz;
        uvs[vIdx * 2] = (offNorm * bedSpan) / 2.2;
        uvs[vIdx * 2 + 1] = wz / 2.2;

        if (absN <= 0.46) {
          _color.copy(wetCol).lerp(pebbleCol, THREE.MathUtils.smoothstep(absN, 0.2, 0.46));
        } else {
          _color.copy(pebbleCol).lerp(vergeCol, THREE.MathUtils.smoothstep(absN, 0.46, 0.85));
        }
        colors[vIdx * 3] = _color.r;
        colors[vIdx * 3 + 1] = _color.g;
        colors[vIdx * 3 + 2] = _color.b;
      }
    }
    for (let ir = 0; ir < rows - 1; ir++) {
      for (let ic = 0; ic < crossSegs; ic++) {
        const a = ir * cols + ic;
        const b = (ir + 1) * cols + ic;
        const c = (ir + 1) * cols + (ic + 1);
        const d = ir * cols + (ic + 1);
        idxList.push(a, b, d, b, c, d);
      }
    }
    const bedGeo = new THREE.BufferGeometry();
    bedGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bedGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    bedGeo.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(), 2));
    bedGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    bedGeo.setIndex(idxList);
    bedGeo.computeVertexNormals();
    const bedMesh = new THREE.Mesh(bedGeo, meltBedMat);
    bedMesh.receiveShadow = true;
    bedMesh.userData.nonCollidable = true;
    bedMesh.userData.isMeltBed = true;
    headGroup.add(bedMesh);
  }

  const meltStreamSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: textures.waterNormal ?? undefined,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.05,
    metalness: 0.16,
    envMapIntensity: 0.24,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  meltStreamSurfaceMat.customProgramCacheKey = () => 'glacial-melt-stream-surface-v4';
  meltStreamSurfaceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uStreamTime = uTime;
    shader.uniforms.uSkyColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSkyColor;
    shader.uniforms.uSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
    shader.vertexShader = `
      attribute float aStreamHalfW;
      attribute float aStreamFade;
      attribute float aStreamDepth;
      varying vec2 vStreamUv;
      varying vec3 vStreamWorldPos;
      varying float vStreamHalfW;
      varying float vStreamFade;
      varying float vStreamDepth;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vStreamUv = uv;
       vStreamHalfW = aStreamHalfW;
       vStreamFade = aStreamFade;
       vStreamDepth = aStreamDepth;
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
      varying float vStreamDepth;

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
        float v = stNoise(p) * 0.55;
        v += stNoise(p * 2.13 + vec2(5.1, 1.7)) * 0.30;
        v += stNoise(p * 4.31 + vec2(9.3, 6.4)) * 0.15;
        return v;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float wt = uStreamTime * 2.35;
         float edgeNorm = abs(vStreamUv.x - 0.5) * 2.0;
         vec2 wp = vStreamWorldPos.xz;
         // Crisp organic sinuous gravel shoreline (zero blurry white fog halo!)
         float shoreFbm = stFbm(wp * 1.45 + vec2(2.1, 4.7));
         float shoreMicro = stNoise(wp * 6.8 + vec2(0.0, -wt * 0.25)) * 0.07;
         float flowA = stFbm(vec2(wp.x * 0.72, wp.y * 0.44 - wt * 0.65));
         float flowB = stFbm(vec2(vStreamUv.x * 5.8 + flowA * 1.2, vStreamUv.y * 1.9 - wt * 1.18));
         float bubbleNoise = stFbm(vec2(wp.x * 3.8 + flowA * 1.4, wp.y * 3.4 - wt * 1.35));

         float edgePerturb = (shoreFbm - 0.5) * 0.24 + (shoreMicro - 0.035);
         float effEdge = edgeNorm + edgePerturb;
         if (effEdge > 0.96) discard;

         float meniscusFade = 1.0 - smoothstep(0.76, 0.96, effEdge);
         float centerT = 1.0 - smoothstep(0.10, 0.78, effEdge);

         // Crystal-clear glacial mineral tint: shallow transparent edge revealing wet cobbles -> rich turquoise thalweg
         vec3 crystalEdge = vec3(0.24, 0.64, 0.66);
         vec3 glacialTeal = vec3(0.06, 0.38, 0.45);
         vec3 deepSapphire = vec3(0.03, 0.23, 0.31);
         float absDepth = clamp(vStreamDepth * centerT * 3.2, 0.0, 1.0);
         vec3 col = mix(crystalEdge, glacialTeal, smoothstep(0.0, 0.55, absDepth));
         col = mix(col, deepSapphire, smoothstep(0.55, 1.0, absDepth));
         col = mix(col, col * vec3(0.86, 1.08, 1.12), flowA * 0.26);

         // Crisp sunlit refracted caustic filaments dancing on submerged pebbles
         float rCausA = 1.0 - smoothstep(0.0, 0.24, abs(sin(wp.x * 3.4 + cos(wp.y * 3.1 - wt * 1.1)) + cos(wp.y * 3.2 - wt * 1.25 - sin(wp.x * 2.8))));
         float rCausB = 1.0 - smoothstep(0.0, 0.26, abs(cos(wp.x * 4.6 - sin(wp.y * 4.1 - wt * 1.35)) - sin(wp.y * 4.0 - wt * 1.05 + cos(wp.x * 3.6))));
         float causticWeb = clamp(rCausA * 0.58 + rCausB * 0.50, 0.0, 1.0) * (0.35 + 0.65 * (1.0 - absDepth));
         col += vec3(0.075, 0.19, 0.18) * causticWeb;

         // Delicate silver-white current threads & subtle cellular shore micro-foam (no thick blur lines)
         float shoreEdgeBand = smoothstep(0.72, 0.84, effEdge) * (1.0 - smoothstep(0.86, 0.94, effEdge));
         float fineEdgeFoam = smoothstep(0.62, 0.84, bubbleNoise) * shoreEdgeBand * 0.44;
         float currentThread = smoothstep(0.68, 0.88, flowB * 0.62 + bubbleNoise * 0.46) * centerT * 0.34;
         float totalFoam = clamp(fineEdgeFoam + currentThread, 0.0, 0.58);
         col = mix(col, vec3(0.93, 0.98, 1.0), totalFoam);

         // True optical Beer-Lambert transparency so submerged pebbles & caustics read vividly
         float beerAlpha = 1.0 - exp(-max(0.02, absDepth) * 1.45);
         float baseAlpha = clamp(mix(0.14, 0.78, beerAlpha) + totalFoam * 0.42, 0.12, 0.88);
         diffuseColor.rgb = col;
         diffuseColor.a = baseAlpha * meniscusFade * clamp(vStreamFade, 0.0, 1.0);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float wtn = uStreamTime * 2.45;
           vec2 wpN = vStreamWorldPos.xz;
           vec2 d1N = vec2(0.88, 0.47);
           vec2 d2N = vec2(-0.79, 0.61);
           vec2 d3N = vec2(0.45, 0.89);
           vec2 d4N = vec2(-0.56, -0.83);
           vec2 wpFlow = wpN + vec2(0.0, -wtn * 0.82);
           float warp1N = stFbm(wpFlow * 0.95) * 1.65;
           float warp2N = stFbm(wpFlow * 1.85 + vec2(4.1, 8.3)) * 1.25;
           vec2 nGrad = d1N * cos(dot(wpFlow, d1N) * 3.8 + warp1N) * 0.048
                      - d2N * sin(dot(wpFlow, d2N) * 5.2 + warp2N) * 0.038
                      + d3N * cos(dot(wpFlow, d3N) * 7.6 - warp1N * 0.72) * 0.026
                      - d4N * sin(dot(wpFlow, d4N) * 11.4 + warp2N * 0.65) * 0.016;
           vec3 wNorm = normalize(vec3(-nGrad.x, 1.0, -nGrad.y));
           normal = normalize((viewMatrix * vec4(wNorm, 0.0)).xyz);
           vec3 toCam = cameraPosition - vStreamWorldPos;
           float cLen = length(toCam);
           vec3 vDir = cLen > 1e-5 ? toCam / cLen : vec3(0.0, 1.0, 0.0);
           float F0 = 0.02;
           float fres = F0 + (1.0 - F0) * pow(max(1.0 - clamp(dot(wNorm, vDir), 0.0, 1.0), 0.0001), 4.2);
           vec3 refl = reflect(-vDir, wNorm);
           vec3 skyRef = mix(vec3(0.32, 0.48, 0.56), uSkyColor * 0.95 + vec3(0.18, 0.24, 0.30), smoothstep(0.0, 0.55, max(0.0, refl.y)));
           diffuseColor.rgb = mix(diffuseColor.rgb, skyRef, fres * 0.78 * (1.0 - totalFoam * 0.75));
           float sLen = length(uSunDir);
           vec3 sDir = sLen > 1e-5 ? uSunDir / sLen : vec3(0.0, 1.0, 0.0);
           vec3 hVec = normalize(sDir + vDir);
           float specGlint = pow(max(dot(wNorm, hVec), 0.0001), 220.0) * 1.85;
           float specSheen = pow(max(dot(wNorm, hVec), 0.0001), 38.0) * 0.16;
           diffuseColor.rgb += uSunColor * (specGlint + specSheen) * max(0.15, sDir.y + 0.25) * (1.0 - totalFoam * 0.65);
         }`,
      );
  };

  for (const branch of GLACIAL_STREAM_BRANCHES) {
    const isMainSpine = branch.id === 'central-melt-spine';
    const streamGeo = buildOrganicMeltStreamGeo(
      branch,
      26,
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

  // Organic scalloped basal glacial melt-pools surrounding mountain-foot shard anchor nodes
  const createScallopedPoolGeo = (seed: number): THREE.BufferGeometry => {
    const rings = 4;
    const segs = 32;
    const positions: number[] = [0, 0, 0];
    const uvs: number[] = [0.5, 0.5];
    const hwAttr: number[] = [1.4];
    const fadeAttr: number[] = [1.0];
    const depthAttr: number[] = [0.24];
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
        uvs.push(0.5 + rFrac * 0.48, (is / segs) * 4.0);
        hwAttr.push(1.3);
        fadeAttr.push(ir === rings ? 0.0 : ir === rings - 1 ? 0.72 : 1.0);
        depthAttr.push((1 - rFrac * 0.85) * 0.22);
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
    geo.setAttribute('aStreamDepth', new THREE.Float32BufferAttribute(depthAttr, 1));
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
        const wy = Math.max(getGlacialStreamWaterY(nd.z) + 0.018, gY + 0.036);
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

  // 1c. High-Resolution Sculpted Himalayan Glacial Serac & Crevasse Formations
  //     (14-16 faceted ablation-cupped ribs, fluted melt grooves, stepped cleavage planes, zero 5-sided primitive cones!)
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
      const jitter = Math.sin(c * 3.7 + seed * 1.9) * (Math.PI / cols) * 0.34;
      baseCorners.push((c / cols) * Math.PI * 2 + jitter);
    }
    for (let r = 0; r < rows; r++) {
      const t = r / rings;
      for (let c = 0; c < cols; c++) {
        const ang = baseCorners[c];
        const p = profileFn(t, ang, c);
        // Sculpted ablation sun-cups, vertical fluted melt channels, and crisp fracture shelf ribs
        const flute = 1.0 - 0.085 * Math.abs(Math.sin(ang * 4.5 + seed * 1.3 + t * 2.1));
        const sunCup = 1.0 - 0.055 * Math.sin(t * Math.PI * 5.0 + ang * 3.0 + seed);
        const stepPlane = (t > 0.25 && t < 0.85) ? (Math.sin(t * 14.0 + ang * 2.0 + seed) > 0.72 ? 0.94 : 1.0) : 1.0;
        const rad = p.r * flute * sunCup * stepPlane;
        positions.push(Math.cos(ang) * rad + p.dx, p.y, Math.sin(ang) * rad + p.dz);
      }
    }
    const bottomCenterIdx = positions.length / 3;
    positions.push(0, -0.32, 0);
    const topCenterIdx = positions.length / 3;
    const apex = profileFn(1.0, 0, 0);
    positions.push(apex.dx, apex.y + 0.025, apex.dz);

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
    // Keep non-indexed faceted crystal planes so angular ablation ribs catch crisp sunlight glints
    const facetGeo = indexed.toNonIndexed();
    facetGeo.computeVertexNormals();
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
      const mainBlade = buildRawCrystalPrism(14, 16, seed, (t, ang, c) => {
        const undercut = t > 0.06 && t < 0.32 ? 1 - 0.16 * Math.sin(((t - 0.06) / 0.26) * Math.PI) : 1.0;
        const taper = Math.max(0.03, (1.0 - Math.pow(t, 1.32) * 0.96) * undercut);
        const chisel = Math.sin(ang + seed) * 0.14 * t;
        return { r: (0.70 + (c % 3) * 0.09) * taper, dx: 0.08 * t, dz: -0.04 * t, y: -0.28 + t * 1.28 + chisel };
      });
      const subBladeA = buildRawCrystalPrism(12, 12, seed + 2.3, (t, ang) => {
        const taper = Math.max(0.03, 1.0 - Math.pow(t, 1.24) * 0.95);
        return { r: 0.52 * taper, dx: -0.28 - t * 0.24, dz: 0.18 + t * 0.14, y: -0.26 + t * 0.96 + Math.cos(ang) * 0.08 * t };
      });
      const subBladeB = buildRawCrystalPrism(10, 12, seed + 5.1, (t, ang) => {
        const taper = Math.max(0.03, 1.0 - Math.pow(t, 1.28) * 0.95);
        return { r: 0.46 * taper, dx: 0.26 + t * 0.22, dz: 0.24 + t * 0.18, y: -0.26 + t * 0.80 + Math.sin(ang) * 0.06 * t };
      });
      const baseApron = buildRawCrystalPrism(14, 8, seed + 8.4, (t, ang, c) => {
        const taper = Math.max(0.22, 1.0 - Math.pow(t, 1.55) * 0.72);
        return { r: (0.96 + (c % 2) * 0.10) * taper, dx: -0.04, dz: 0.05, y: -0.30 + t * 0.44 + Math.sin(ang * 2.0) * 0.05 * t };
      });
      const merged = mergeGeometries([mainBlade, subBladeA, subBladeB, baseApron], false) ?? mainBlade;
      merged.computeVertexNormals();
      return merged;
    }
    if (archetype === 'slab') {
      const wall = buildRawCrystalPrism(16, 15, seed, (t, ang, c) => {
        const undercut = t > 0.05 && t < 0.28 ? 1 - 0.15 * Math.sin(((t - 0.05) / 0.23) * Math.PI) : 1.0;
        const sawTop = t > 0.70 ? (c % 3 === 0 ? 0.16 : -0.10) * ((t - 0.70) / 0.30) : 0;
        const aspectR = (0.56 + 0.42 * Math.abs(Math.cos(ang))) * (1.0 - Math.pow(t, 1.75) * 0.48) * undercut;
        return { r: aspectR, dx: 0.06 * t, dz: 0, y: -0.28 + t * 1.18 + sawTop };
      });
      const stepButtress = buildRawCrystalPrism(12, 10, seed + 3.4, (t, ang) => {
        const taper = Math.max(0.06, 1.0 - Math.pow(t, 1.4) * 0.88);
        return { r: 0.48 * taper, dx: -0.32 * (1 - t * 0.3), dz: 0.24, y: -0.28 + t * 0.68 + Math.sin(ang) * 0.06 * t };
      });
      const merged = mergeGeometries([wall, stepButtress], false) ?? wall;
      merged.computeVertexNormals();
      return merged;
    }
    if (archetype === 'fang') {
      const fangMain = buildRawCrystalPrism(14, 16, seed, (t, ang, c) => {
        const undercut = t > 0.06 && t < 0.28 ? 1 - 0.17 * Math.sin(((t - 0.06) / 0.22) * Math.PI) : 1.0;
        const taper = Math.max(0.025, (1.0 - Math.pow(t, 1.2) * 0.96) * undercut);
        const curveForward = Math.pow(t, 1.75) * 0.44;
        return {
          r: (0.68 + (c % 3) * 0.09) * taper,
          dx: curveForward * 0.35,
          dz: curveForward,
          y: -0.28 + t * 1.25 + Math.sin(ang + seed) * 0.08 * t,
        };
      });
      const sideTooth = buildRawCrystalPrism(10, 10, seed + 4.1, (t, ang) => {
        const taper = Math.max(0.03, 1.0 - Math.pow(t, 1.3) * 0.94);
        return { r: 0.38 * taper, dx: -0.26, dz: -0.14 + Math.pow(t, 1.6) * 0.24, y: -0.28 + t * 0.72 + Math.cos(ang) * 0.05 * t };
      });
      const merged = mergeGeometries([fangMain, sideTooth], false) ?? fangMain;
      merged.computeVertexNormals();
      return merged;
    }
    if (archetype === 'shelf') {
      return buildRawCrystalPrism(16, 12, seed, (t, ang, c) => {
        const notch = t > 0.08 && t < 0.38 ? 1 - 0.24 * Math.sin(((t - 0.08) / 0.30) * Math.PI) : 1.0;
        const slopeCut = Math.sin(ang + seed * 0.8) * 0.14 * t;
        const taper = Math.max(0.18, (1.05 - Math.pow(t, 1.65) * 0.62) * notch);
        return { r: (0.86 + (c % 2) * 0.10) * taper, dx: 0.10 * t, dz: 0.05 * t, y: -0.28 + t * 0.84 + slopeCut };
      });
    }
    if (archetype === 'prism') {
      return buildRawCrystalPrism(14, 14, seed, (t, ang, c) => {
        const shearCut = Math.cos(ang - seed) * 0.16 * Math.max(0, t - 0.45);
        const taper = Math.max(0.08, 1.0 - Math.pow(t, 2.0) * 0.72);
        return { r: (0.76 + (c % 3) * 0.08) * taper, dx: 0, dz: 0, y: -0.28 + t * 1.12 + shearCut };
      });
    }
    // 'spire': high-facet serrated Himalayan serac blade
    return buildRawCrystalPrism(14, 16, seed, (t, ang, c) => {
      const undercut = t > 0.06 && t < 0.26 ? 1 - 0.14 * Math.sin(((t - 0.06) / 0.20) * Math.PI) : 1.0;
      const taper = Math.max(0.018, (1.0 - Math.pow(t, 1.18) * 0.98) * undercut);
      return {
        r: (0.64 + (c % 3) * 0.10) * taper,
        dx: Math.sin(seed) * 0.08 * t,
        dz: Math.cos(seed) * 0.08 * t,
        y: -0.28 + t * 1.32 + Math.sin(ang * 2 + seed) * 0.08 * t,
      };
    });
  };

  // 1d. Photorealistic Glacial Crystal Ice Shard Material:
  //     3-layer volumetric parallax internal fracture planes, Voronoi ablation sun-cups,
  //     deep cobalt-turquoise glacial core absorption, basal silt dust & wet glassy drip glaze!
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.06,
    envMapIntensity: 1.05,
  });
  iceMat.customProgramCacheKey = () => 'glacial-ice-shard-v3';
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

      vec2 iceHash2(vec2 p) {
        return vec2(iceHash(p), iceHash(p + vec2(39.7, 17.3)));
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

      // Voronoi concave ablation sun-cups carved into real mountain glacier seracs
      float iceSunCups(vec3 wp) {
        vec2 p = vec2(wp.x * 2.1 + wp.z * 1.4, wp.y * 2.3);
        vec2 n = floor(p);
        vec2 f = fract(p);
        float minD = 1.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = iceHash2(n + g) * 0.72 + 0.14;
            float d = length(g + o - f);
            minD = min(minD, d);
          }
        }
        return clamp(minD, 0.0, 1.0);
      }

      float iceScallopField(vec3 wp) {
        float cups = iceSunCups(wp);
        float flute = 1.0 - abs(iceNoise(vec2((wp.x + wp.z * 0.7) * 5.6, wp.y * 0.8)) * 2.0 - 1.0);
        return cups * 0.65 + pow(max(flute, 0.0001), 1.8) * 0.35;
      }

      float iceInteriorFracture(vec3 p) {
        float c1 = 1.0 - smoothstep(0.0, 0.065, abs(iceNoise(p.xy * 3.1 + p.zy * 1.9) - 0.5));
        float c2 = 1.0 - smoothstep(0.0, 0.055, abs(iceNoise(p.xz * 4.2 - p.xy * 2.4 + 4.3) - 0.5));
        float bubbles = smoothstep(0.66, 0.88, iceNoise(p.xz * 9.5 + p.y * 6.0));
        return clamp(c1 * 0.65 + c2 * 0.55 + bubbles * 0.30, 0.0, 1.0);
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

         float eps = 0.045;
         float sC = iceScallopField(wp);
         float sX = iceScallopField(wp + vec3(eps, 0.0, 0.0));
         float sY = iceScallopField(wp + vec3(0.0, eps, 0.0));
         float sZ = iceScallopField(wp + vec3(0.0, 0.0, eps));
         vec3 sGrad = vec3(sX - sC, sY - sC, sZ - sC) / eps;
         vec3 pN = iceSafeNorm(wN - sGrad * 0.26);

         // Multi-depth refracted parallax interior planes for real 3D translucent crystal depth!
         vec3 refrRay = refract(-viewD, pN, 0.76);
         float depthFrac1 = iceInteriorFracture(wp + refrRay * 0.22);
         float depthFrac2 = iceInteriorFracture(wp + refrRay * 0.58 + vec3(1.7, 2.3, 0.9));
         float depthFrac3 = iceInteriorFracture(wp + refrRay * 1.05 + vec3(4.2, 1.1, 3.4));
         float internalVeins = clamp(depthFrac1 * 0.52 + depthFrac2 * 0.34 + depthFrac3 * 0.20, 0.0, 1.0);

         // Stratified ancient compression snow-firn & basal rock-flour silt bands
         float strata = iceNoise(vec2((wp.x * 0.4 + wp.z * 0.35), wp.y * 3.8 + iceNoise(wp.xz * 0.9) * 0.9));
         float firnDust = smoothstep(0.58, 0.85, strata) * (1.0 - smoothstep(0.28, 0.65, vIceLocalUv.y));
         float cupRimFrost = smoothstep(0.56, 0.82, sC);
         float snowTop = smoothstep(0.42, 0.78, pN.y + (iceNoise(wp.xz * 3.4) - 0.5) * 0.24) * smoothstep(0.32, 0.74, vIceLocalUv.y);
         float baseMeltZone = 1.0 - smoothstep(0.08, 0.32, vIceLocalUv.y);

         // Animated meltwater rivulets glistening down steep sun-cupped crystal flanks
         float dripChannel = iceNoise(vec2((wp.x * 1.8 + wp.z * 1.2) * 3.4, wp.y * 0.55 + uIceTime * 0.78));
         float dripStream = smoothstep(0.58, 0.84, dripChannel) * (1.0 - snowTop * 0.88) * smoothstep(0.05, 0.35, vIceLocalUv.y);

         vec3 deepCobaltCore  = vec3(0.05, 0.26, 0.50);
         vec3 glacialAzure    = vec3(0.22, 0.64, 0.84);
         vec3 clearCyanRim    = vec3(0.64, 0.89, 0.98);
         vec3 rimeFrost       = vec3(0.91, 0.97, 1.00);
         vec3 iceAlbedo = mix(deepCobaltCore, glacialAzure, smoothstep(0.18, 0.82, sC));
         iceAlbedo = mix(iceAlbedo, clearCyanRim, internalVeins * 0.62 * (1.0 - baseMeltZone * 0.35));
         iceAlbedo = mix(iceAlbedo, vec3(0.84, 0.94, 0.99), cupRimFrost * 0.24);
         iceAlbedo = mix(iceAlbedo, vec3(0.36, 0.43, 0.48), firnDust * 0.28);
         iceAlbedo = mix(iceAlbedo, rimeFrost, snowTop * 0.86);
         iceAlbedo = mix(iceAlbedo, vec3(0.04, 0.22, 0.38), max(baseMeltZone * 0.54, dripStream * 0.34));

         float sunEnergy = clamp(max(uIceSunColor.r, max(uIceSunColor.g, uIceSunColor.b)), 0.14, 1.0);
         float fresnel = pow(max(1.0 - max(dot(pN, viewD), 0.0), 0.0001), 2.5);
         float backScatter = pow(clamp(dot(-sunD, viewD) * 0.5 + 0.5, 0.0, 1.0), 2.2);
         float tipThinness = smoothstep(0.30, 0.95, vIceLocalUv.y);
         vec3 sssGlow = vec3(0.18, 0.68, 0.90) * (fresnel * 0.38 + backScatter * 0.38 * (0.45 + 0.55 * tipThinness)) * sunEnergy;
         float sparkle = step(0.92, iceNoise(wp.xy * 15.0 + wp.xz * 12.0)) * (snowTop * 0.8 + cupRimFrost * 0.4) * sunEnergy;

         diffuseColor.rgb = iceAlbedo + sssGlow + uIceSunColor * (sparkle * 0.28);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float baseWet = 1.0 - smoothstep(0.08, 0.32, vIceLocalUv.y);
         float snowRough = smoothstep(0.42, 0.78, iceSafeNorm(vIceWorldNorm).y) * smoothstep(0.32, 0.74, vIceLocalUv.y);
         float meltRun = smoothstep(0.58, 0.84, iceNoise(vec2((vIceWorldPos.x * 1.8 + vIceWorldPos.z * 1.2) * 3.4, vIceWorldPos.y * 0.55 + uIceTime * 0.78)));
         roughnessFactor = mix(mix(0.09, 0.44, snowRough), 0.03, max(baseWet * 0.94, meltRun * 0.82));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         float epsN = 0.045;
         float nC = iceScallopField(vIceWorldPos);
         float nX = iceScallopField(vIceWorldPos + vec3(epsN, 0.0, 0.0));
         float nY = iceScallopField(vIceWorldPos + vec3(0.0, epsN, 0.0));
         float nZ = iceScallopField(vIceWorldPos + vec3(0.0, 0.0, epsN));
         vec3 icePerturb = -vec3(nX - nC, nY - nC, nZ - nC) / epsN;
         normal = iceSafeNorm(normal + (mat3(viewMatrix) * icePerturb) * 0.28);`,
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
  const shardBaseScree: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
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
    mesh.position.set(b.x, bedY + b.sy * 0.08, b.z);
    mesh.scale.set(b.sx, b.sy, b.sz);
    mesh.rotation.set(b.tiltX, b.ry, b.tiltZ);
    mesh.castShadow = b.sy >= 2.2;
    mesh.receiveShadow = true;
    mesh.userData.skipNavMesh = true;
    mesh.userData.isGlacialShard = true;
    headGroup.add(mesh);

    // Tuck glacial moraine gravel & frost-collar stones around the base of shards so zero sit cleanly on turf
    const screeCount = b.sy >= 4.0 ? 5 : 3;
    for (let k = 0; k < screeCount; k++) {
      const ang = b.ry + (k / screeCount) * Math.PI * 2 + (si % 3) * 0.35;
      const rad = Math.max(b.sx, b.sz) * (0.48 + (k % 2) * 0.12);
      const rx = b.x + Math.cos(ang) * rad;
      const rz = b.z + Math.sin(ang) * rad;
      const ryBed = sampleActualBedY(rx, rz, 0.22);
      const sc = Math.min(0.75, 0.24 + b.sx * 0.08 + (k % 3) * 0.09);
      shardBaseScree.push({
        x: rx,
        y: ryBed - sc * 0.18,
        z: rz,
        sx: sc * 1.28,
        sy: sc * 0.54,
        sz: sc * 0.96,
        ry: ang * 1.6,
        tone: 0.42 + (k % 3) * 0.09,
      });
    }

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

  // 1e. 110 Varied Small Melting Ice Splinters & Half-Dissolved Slivers scattered along all 6 streams & block bases
  const splinterCount = 110;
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
    const dimBase = 0.22 + (i % 6) * 0.10;
    const aspectShape = i % 3;
    splinterMeta.push({
      x: sx,
      y: inWater ? streamY - 0.05 : groundY - 0.03,
      z: sz,
      sx: aspectShape === 0 ? dimBase * 1.55 : aspectShape === 1 ? dimBase * 0.72 : dimBase * 1.15,
      sy: aspectShape === 1 ? dimBase * 2.15 : aspectShape === 2 ? dimBase * 0.65 : dimBase * 1.35,
      sz: aspectShape === 0 ? dimBase * 0.78 : dimBase * 1.05,
      rx: Math.sin(i * 1.7) * 0.32,
      ry: (i * 1.47) % (Math.PI * 2),
      rz: Math.cos(i * 2.1) * 0.34,
      phase: i * 0.83,
      inWater,
    });
  }
  headGroup.add(splinterInst);

  // 1f. Dense Submerged Slate Pebbles, Bank Cobbles, Turbulent Riffle V-Wakes & Subalpine Moss/Sedge Tundra
  const moraineCobbleGeo = createSculptedRiverRockGeometry(3.4, true);
  const moraineCobbles: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [
    ...shardBaseScree,
  ];
  const riffleFoamSpots: Array<{ x: number; y: number; z: number; radius: number; yaw: number; phase: number }> = [];
  const alpineMossSpots: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
  const alpineSedgeSpots: Array<{ x: number; y: number; z: number; scale: number; ry: number }> = [];

  let cobbleAttempt = 0;
  for (const branch of GLACIAL_STREAM_BRANCHES) {
    const pts = sampleGlacialStreamCenterline(branch, 22);
    for (let pi = 0; pi < pts.length; pi++) {
      const sp = pts[pi];
      cobbleAttempt++;
      const streamYaw = Math.atan2(sp.sideZ, sp.sideX) + Math.PI * 0.5;
      for (const side of [-1, 1] as const) {
        // Dense wet bank gravel & stone border lining both sides of every melt stream
        const bankJitter = 0.68 + ((cobbleAttempt * 7 + (side > 0 ? 3 : 0)) % 9) * 0.11;
        const px = sp.x + sp.sideX * side * (sp.hw * bankJitter);
        const pz = sp.z + sp.sideZ * side * (sp.hw * bankJitter);
        const bedY = sampleActualBedY(px, pz, 0.18);
        const sc = 0.13 + (cobbleAttempt % 5) * 0.048;
        moraineCobbles.push({
          x: px,
          y: bedY - sc * 0.16,
          z: pz,
          sx: sc * (1.18 + (cobbleAttempt % 3) * 0.22),
          sy: sc * 0.52,
          sz: sc * (0.94 + ((cobbleAttempt + 1) % 3) * 0.18),
          ry: (cobbleAttempt * 1.63 + side) % (Math.PI * 2),
          tone: 0.40 + (cobbleAttempt % 6) * 0.06,
        });

        // Submerged inner-channel pebble stones visible through crystal-clear shallow brook water
        if ((cobbleAttempt + (side > 0 ? 2 : 0)) % 2 === 0) {
          const innerFrac = (0.15 + ((cobbleAttempt * 5) % 7) * 0.09) * side;
          const ix = sp.x + sp.sideX * sp.hw * innerFrac;
          const iz = sp.z + sp.sideZ * sp.hw * innerFrac;
          const waterY = getGlacialStreamWaterY(iz);
          const scIn = 0.09 + (cobbleAttempt % 4) * 0.036;
          moraineCobbles.push({
            x: ix,
            y: waterY - 0.11,
            z: iz,
            sx: scIn * 1.25,
            sy: scIn * 0.45,
            sz: scIn * 1.05,
            ry: (cobbleAttempt * 2.17) % (Math.PI * 2),
            tone: 0.46 + (cobbleAttempt % 4) * 0.07,
          });
        }

        // Subalpine moss cushions & curved alpine sedge clumps hugging wet creek banks
        if (pi % 4 === (side > 0 ? 1 : 3)) {
          const bankOff = sp.hw * (1.18 + ((cobbleAttempt * 3) % 5) * 0.18);
          const mx = sp.x + sp.sideX * side * bankOff;
          const mz = sp.z + sp.sideZ * side * bankOff;
          const mBedY = sampleActualBedY(mx, mz, 0.20);
          alpineMossSpots.push({
            x: mx,
            y: mBedY - 0.03,
            z: mz,
            sx: 0.34 + (cobbleAttempt % 4) * 0.12,
            sy: 0.12 + (cobbleAttempt % 3) * 0.04,
            sz: 0.30 + ((cobbleAttempt + 1) % 4) * 0.10,
            ry: cobbleAttempt * 0.85,
            tone: 0.68 + (cobbleAttempt % 4) * 0.08,
          });
          alpineSedgeSpots.push({
            x: mx + Math.sin(cobbleAttempt) * 0.25,
            y: mBedY - 0.02,
            z: mz + Math.cos(cobbleAttempt) * 0.25,
            scale: 0.32 + (cobbleAttempt % 4) * 0.08,
            ry: (cobbleAttempt * 1.9) % (Math.PI * 2),
          });
        }
      }

      // Emergent shallow-water riffle stones with organic frothy V-wakes (zero cartoon white circle rings!)
      if (pi % 11 === 4 && sp.hw >= 0.56 && riffleFoamSpots.length < 44) {
        const latOff = ((cobbleAttempt % 3) - 1) * sp.hw * 0.34;
        const rx = sp.x + sp.sideX * latOff;
        const rz = sp.z + sp.sideZ * latOff;
        const waterY = getGlacialStreamWaterY(rz) + 0.024;
        const sc = 0.22 + (cobbleAttempt % 3) * 0.07;
        moraineCobbles.push({
          x: rx,
          y: waterY - sc * 0.16,
          z: rz,
          sx: sc * 1.25,
          sy: sc * 0.54,
          sz: sc * 1.05,
          ry: cobbleAttempt * 0.91,
          tone: 0.38,
        });
        riffleFoamSpots.push({
          x: rx,
          y: waterY + 0.014,
          z: rz,
          radius: sc * 1.25,
          yaw: streamYaw,
          phase: cobbleAttempt * 0.71,
        });
      }
    }
  }
  const moraineCobbleInst = new THREE.InstancedMesh(moraineCobbleGeo, rockMat, Math.max(1, moraineCobbles.length));
  moraineCobbleInst.receiveShadow = true;
  moraineCobbleInst.userData.nonCollidable = true;
  moraineCobbleInst.userData.isMoraineCobble = true;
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

  // Subalpine cushioned tundra moss pads hugging creek edges & moraine bases
  if (alpineMossSpots.length > 0) {
    const mossGeo = createSculptedRiverRockGeometry(8.5, true);
    const mossMat = new THREE.MeshStandardMaterial({
      map: textures.meadowMap ?? textures.pebbleMap,
      normalMap: textures.meadowNormal ?? textures.pebbleNormal,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
    });
    const mossInst = new THREE.InstancedMesh(mossGeo, mossMat, alpineMossSpots.length);
    mossInst.receiveShadow = true;
    mossInst.userData.nonCollidable = true;
    mossInst.userData.isAlpineMoss = true;
    const mossPalette = [0x3b5927, 0x4b682c, 0x5d7232, 0x334d22];
    alpineMossSpots.forEach((ms, idx) => {
      _vec3.set(ms.x, ms.y, ms.z);
      _quat.setFromEuler(_euler.set(0.05, ms.ry, -0.04));
      _scale.set(ms.sx, ms.sy, ms.sz);
      _mat4.compose(_vec3, _quat, _scale);
      mossInst.setMatrixAt(idx, _mat4);
      _color.setHex(mossPalette[idx % mossPalette.length]).multiplyScalar(ms.tone * 1.15);
      mossInst.setColorAt(idx, _color);
    });
    mossInst.instanceMatrix.needsUpdate = true;
    if (mossInst.instanceColor) mossInst.instanceColor.needsUpdate = true;
    mossInst.computeBoundingSphere();
    headGroup.add(mossInst);
  }

  // Organic frosted V-wake & aerated upstream pillow filaments around mid-creek riffle stones
  if (riffleFoamSpots.length > 0) {
    const streamWakeGeo = new THREE.PlaneGeometry(1.15, 1.85, 1, 1);
    streamWakeGeo.rotateX(-Math.PI / 2);
    streamWakeGeo.translate(0, 0, 0.25);
    const streamWakeMat = new THREE.MeshBasicMaterial({
      color: 0xf4fbff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    streamWakeMat.customProgramCacheKey = () => 'glacial-stream-riffle-wake-v1';
    streamWakeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uStreamWakeTime = uTime;
      shader.vertexShader = `
        varying vec2 vSwUv;
        varying vec3 vSwWorld;
        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vSwUv = uv;
         #ifdef USE_INSTANCING
           vSwWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
         #else
           vSwWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
         #endif`,
      );
      shader.fragmentShader = `
        uniform float uStreamWakeTime;
        varying vec2 vSwUv;
        varying vec3 vSwWorld;
        float swHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 39.21);
          return fract(p.x * p.y);
        }
        float swNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(swHash(i), swHash(i + vec2(1.0, 0.0)), u.x),
            mix(swHash(i + vec2(0.0, 1.0)), swHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        ${shader.fragmentShader}
      `.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec2 p = vec2((vSwUv.x - 0.5) * 2.0, 1.0 - vSwUv.y);
         float ringD = length(vec2(p.x * 1.25, (p.y - 0.36) * 1.65));
         float pillow = smoothstep(0.54, 0.38, ringD) * smoothstep(0.22, 0.34, ringD);
         float downT = max(0.0, p.y - 0.35);
         float armDist = abs(abs(p.x) - (0.24 + downT * 0.44));
         float wakeV = exp(-armDist * armDist * 48.0) * smoothstep(0.0, 0.14, downT) * (1.0 - smoothstep(0.46, 0.88, p.y));
         float lace = swNoise(vSwWorld.xz * 7.5 - vec2(0.0, uStreamWakeTime * 2.9)) * 0.65
                    + swNoise(vSwWorld.xz * 15.0 - vec2(0.0, uStreamWakeTime * 4.4)) * 0.35;
         float fil = smoothstep(0.38, 0.72, lace);
         float edgeFade = smoothstep(0.0, 0.26, vSwUv.x) * smoothstep(1.0, 0.74, vSwUv.x)
                        * smoothstep(0.0, 0.26, vSwUv.y) * smoothstep(1.0, 0.74, vSwUv.y);
         diffuseColor.a *= clamp((pillow * 0.52 + wakeV * 0.78) * (0.35 + 0.65 * fil) * edgeFade, 0.0, 1.0) * 0.55;`,
      );
    };
    const riffleFoamInst = new THREE.InstancedMesh(streamWakeGeo, streamWakeMat, riffleFoamSpots.length);
    riffleFoamInst.userData.nonCollidable = true;
    riffleFoamInst.userData.isStreamRiffleWake = true;
    riffleFoamSpots.forEach((rf, idx) => {
      _vec3.set(rf.x, rf.y, rf.z);
      _quat.setFromEuler(_euler.set(0, rf.yaw, 0));
      _scale.set(rf.radius * 1.15, 1, rf.radius * 1.45);
      _mat4.compose(_vec3, _quat, _scale);
      riffleFoamInst.setMatrixAt(idx, _mat4);
    });
    riffleFoamInst.instanceMatrix.needsUpdate = true;
    riffleFoamInst.computeBoundingSphere();
    headGroup.add(riffleFoamInst);
  }

  // Curved 3D subalpine sedge blades & tiny Himalayan mountain saxifrage blooms along creek banks
  if (alpineSedgeSpots.length > 0) {
    const sPos: number[] = [];
    const sNorm: number[] = [];
    const sTip: number[] = [];
    const sKind: number[] = []; // 0 = arched sedge blade, 1 = stem, 2 = alpine cream blossom

    const addSedgeBlade = (xOff: number, zOff: number, yaw: number, arch: number, h: number, baseW: number) => {
      const segs = 5;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const pts: Array<[number, number, number, number, number, number]> = [];
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const py = t * h;
        const bend = t * t * arch;
        const w = baseW * (1 - Math.pow(t, 1.35)) * (s === segs ? 0.04 : 1.0);
        const lx1 = -w * 0.5;
        const lx2 = w * 0.5;
        pts.push([
          xOff + lx1 * cosY - bend * sinY,
          py,
          zOff + lx1 * sinY + bend * cosY,
          xOff + lx2 * cosY - bend * sinY,
          py,
          zOff + lx2 * sinY + bend * cosY,
        ]);
      }
      const nx = sinY * 0.42;
      const ny = 0.84;
      const nz = -cosY * 0.42;
      const nl = Math.hypot(nx, ny, nz) || 1;
      for (let s = 0; s < segs; s++) {
        const [a1x, a1y, a1z, a2x, a2y, a2z] = pts[s];
        const [b1x, b1y, b1z, b2x, b2y, b2z] = pts[s + 1];
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        sPos.push(a1x, a1y, a1z, a2x, a2y, a2z, b1x, b1y, b1z);
        sNorm.push(nx / nl, ny / nl, nz / nl, nx / nl, ny / nl, nz / nl, nx / nl, ny / nl, nz / nl);
        sTip.push(t0, t0, t1);
        sKind.push(0, 0, 0);
        sPos.push(a2x, a2y, a2z, b2x, b2y, b2z, b1x, b1y, b1z);
        sNorm.push(nx / nl, ny / nl, nz / nl, nx / nl, ny / nl, nz / nl, nx / nl, ny / nl, nz / nl);
        sTip.push(t0, t1, t1);
        sKind.push(0, 0, 0);
      }
    };

    const addSedgePart = (raw: THREE.BufferGeometry, kind: number, xOff: number, yOff: number, zOff: number, rx: number, rz: number) => {
      const g = raw.index ? raw.toNonIndexed() : raw.clone();
      g.rotateX(rx);
      g.rotateZ(rz);
      g.translate(xOff, yOff, zOff);
      if (!g.attributes.normal) g.computeVertexNormals();
      const gp = g.attributes.position;
      const gn = g.attributes.normal;
      for (let vi = 0; vi < gp.count; vi++) {
        const py = gp.getY(vi);
        sPos.push(gp.getX(vi), py, gp.getZ(vi));
        sNorm.push(gn.getX(vi), gn.getY(vi), gn.getZ(vi));
        sTip.push(THREE.MathUtils.clamp(py / 0.72, 0, 1));
        sKind.push(kind);
      }
    };

    for (let bi = 0; bi < 9; bi++) {
      const yaw = (bi / 9) * Math.PI * 2 + (bi % 2) * 0.25;
      addSedgeBlade(
        Math.cos(yaw) * 0.04,
        Math.sin(yaw) * 0.04,
        yaw,
        0.16 + (bi % 3) * 0.06,
        0.46 + (bi % 4) * 0.075,
        0.052 + (bi % 2) * 0.014,
      );
    }
    const saxStem = new THREE.CylinderGeometry(0.008, 0.011, 0.42, 5, 2);
    saxStem.translate(0, 0.21, 0);
    const saxBloom = new THREE.IcosahedronGeometry(0.036, 1);
    const bloomSpots: Array<[number, number, number, number]> = [
      [0.05, 0.42, 0.04, 0.08],
      [-0.06, 0.38, -0.03, -0.09],
      [0.01, 0.45, -0.06, 0.04],
    ];
    for (const [bx, bh, bz, tilt] of bloomSpots) {
      addSedgePart(saxStem, 1, bx, 0, bz, tilt, -tilt);
      addSedgePart(saxBloom, 2, bx, bh, bz, 0, 0);
    }

    const alpineSedgeGeo = new THREE.BufferGeometry();
    alpineSedgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    alpineSedgeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sNorm, 3));
    alpineSedgeGeo.setAttribute('aSedgeTip', new THREE.Float32BufferAttribute(sTip, 1));
    alpineSedgeGeo.setAttribute('aSedgeKind', new THREE.Float32BufferAttribute(sKind, 1));

    const alpineSedgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.76,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    alpineSedgeMat.customProgramCacheKey = () => 'glacial-alpine-sedge-v1';
    alpineSedgeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSedgeTime = uTime;
      shader.vertexShader = `
        attribute float aSedgeTip;
        attribute float aSedgeKind;
        uniform float uSedgeTime;
        varying float vSedgeTip;
        varying float vSedgeKind;
        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vSedgeTip = aSedgeTip;
         vSedgeKind = aSedgeKind;
         vec4 sOrig = vec4(0.0, 0.0, 0.0, 1.0);
         #ifdef USE_INSTANCING
           sOrig = instanceMatrix * sOrig;
         #endif
         float wp = uSedgeTime * 2.15 + sOrig.x * 0.45 + sOrig.z * 0.38;
         float bend = aSedgeTip * aSedgeTip;
         transformed.x += sin(wp) * 0.055 * bend;
         transformed.z += cos(wp * 0.85) * 0.042 * bend;`,
      );
      shader.fragmentShader = `
        varying float vSedgeTip;
        varying float vSedgeKind;
        ${shader.fragmentShader}
      `.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (vSedgeKind > 1.5) {
           // Delicate cream-white alpine saxifrage blossom with warm golden center
           diffuseColor.rgb *= mix(vec3(0.95, 0.88, 0.56), vec3(0.98, 0.98, 0.95), vSedgeTip);
         } else if (vSedgeKind > 0.5) {
           diffuseColor.rgb *= vec3(0.24, 0.38, 0.16);
         } else {
           vec3 baseGreen = vec3(0.18, 0.30, 0.12);
           vec3 midOlive  = vec3(0.35, 0.46, 0.19);
           vec3 dryGold   = vec3(0.62, 0.54, 0.28);
           vec3 bladeCol = mix(baseGreen, midOlive, smoothstep(0.0, 0.60, vSedgeTip));
           bladeCol = mix(bladeCol, dryGold, smoothstep(0.60, 1.0, vSedgeTip));
           diffuseColor.rgb *= bladeCol;
         }`,
      );
    };

    const alpineSedgeInst = new THREE.InstancedMesh(alpineSedgeGeo, alpineSedgeMat, alpineSedgeSpots.length);
    alpineSedgeInst.userData.nonCollidable = true;
    alpineSedgeInst.userData.isAlpineSedge = true;
    alpineSedgeInst.receiveShadow = true;
    alpineSedgeSpots.forEach((sp, idx) => {
      _vec3.set(sp.x, sp.y, sp.z);
      _quat.setFromEuler(_euler.set(0, sp.ry, 0));
      _scale.setScalar(sp.scale);
      _mat4.compose(_vec3, _quat, _scale);
      alpineSedgeInst.setMatrixAt(idx, _mat4);
      const shade = 0.84 + (idx % 5) * 0.07;
      _color.setRGB(shade, shade * 1.02, shade * 0.95);
      alpineSedgeInst.setColorAt(idx, _color);
    });
    alpineSedgeInst.instanceMatrix.needsUpdate = true;
    if (alpineSedgeInst.instanceColor) alpineSedgeInst.instanceColor.needsUpdate = true;
    alpineSedgeInst.computeBoundingSphere();
    headGroup.add(alpineSedgeInst);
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

  // 4. Dense Submerged Riverbed Cobbles & Shingle Bars (visible through crystal-clear shallow water)
  const cobbleGeo = createSculptedRiverRockGeometry(6.8, true);
  cobbleGeo.scale(0.32, 0.16, 0.27);
  const cobbleCoords: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
  for (let i = 0; i < 1380; i++) {
    const z = -408 + i * 0.75 + Math.sin(i * 3.7) * 0.32;
    if (z >= 232 && z <= 368) continue;
    const rcX = getRiverCenterX(z);
    const side: -1 | 1 = (i % 2 === 0 ? 1 : -1);
    const hw = getRiverHalfWidthAt(z, side);
    const spreadFrac = Math.sin(i * 5.13 + Math.cos(i * 1.7));
    const offset = spreadFrac * (hw * 0.92);
    const x = rcX + offset;
    const bedY = getSculptedRiverBedY(x, z);
    if (bedY > -0.30) continue;
    const sc = 0.72 + ((i * 13) % 7) * 0.15;
    cobbleCoords.push({
      x,
      y: bedY + 0.012,
      z,
      sx: sc * (0.92 + (i % 3) * 0.18),
      sy: sc * 0.74,
      sz: sc * (0.88 + ((i + 1) % 3) * 0.16),
      ry: (i * 1.73) % (Math.PI * 2),
      tone: 0.44 + (i % 5) * 0.08,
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

  // 5. Sculpted Riverbank Boulders + Mid-Stream Rapid Clusters + Delicate Frothy V-Wake Filaments
  const bankBoulders: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; rx: number; tone: number }> = [];
  const wakeTargets: Array<{ x: number; z: number; scale: number; phase: number }> = [];

  for (let i = 0; i < 460; i++) {
    const z = -405 + i * 2.24 + Math.sin(i * 2.3) * 0.52;
    if (z >= 224 && z <= 376) continue;
    if (isNearAnyRiverCrossing(z, 6.8, 3.6)) continue;
    const rcX = getRiverCenterX(z);
    const isMidRiffle = i % 5 === 0;
    const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
    const hw = getRiverHalfWidthAt(z, side);
    const offset = isMidRiffle
      ? Math.sin(i * 3.17) * (hw * 0.54)
      : side * (hw - 0.15 + ((i * 7) % 9) * 0.18);
    const x = rcX + offset;
    const bedY = sampleRiverBedOrTerrainY(x, z, 0.35);
    const s = isMidRiffle ? 0.44 + (i % 4) * 0.13 : 0.52 + (i % 5) * 0.17;
    const y = bedY - s * 0.08;
    bankBoulders.push({
      x,
      y,
      z,
      sx: s * (1.06 + (i % 3) * 0.16),
      sy: s * (0.68 + (i % 2) * 0.14),
      sz: s * (0.94 + ((i + 1) % 3) * 0.14),
      ry: (i * 1.43) % (Math.PI * 2),
      rx: Math.sin(i * 0.9) * 0.12,
      tone: 0.46 + (i % 5) * 0.07,
    });
    const topY = y + s * 0.52;
    if (topY > RIVER_EXTENT.waterY - 0.02 && bedY < RIVER_EXTENT.waterY - 0.08) {
      wakeTargets.push({ x, z, scale: s * 0.88, phase: i * 0.77 });
    }
  }
  for (let i = 0; i < steppingStones.length; i++) {
    wakeTargets.push({
      x: steppingStones[i].x,
      z: steppingStones[i].z,
      scale: 0.86,
      phase: i * 1.15,
    });
  }

  const smallBoulders = bankBoulders.filter((b) => b.sx < 0.68);
  const largeBankBoulders = bankBoulders.filter((b) => b.sx >= 0.68);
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

  // Delicate Aerated Foam Collars & Downstream V-Wake Filaments (no solid white blobs!)
  const wakeGeo = new THREE.PlaneGeometry(2.2, 3.2, 1, 1);
  wakeGeo.rotateX(-Math.PI / 2);
  wakeGeo.translate(0, 0, 0.48); // extend gently downstream (+Z)
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  wakeMat.customProgramCacheKey = () => 'river-boulder-wake-v3';
  wakeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWakeTime = uTime;
    shader.vertexShader = `
      varying vec2 vWakeUv;
      varying vec3 vWakeWorld;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vWakeUv = uv;
       #ifdef USE_INSTANCING
         vWakeWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
       #else
         vWakeWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
       #endif`,
    );
    shader.fragmentShader = `
      uniform float uWakeTime;
      varying vec2 vWakeUv;
      varying vec3 vWakeWorld;

      float wkHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.17);
        return fract(p.x * p.y);
      }
      float wkNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(wkHash(i), wkHash(i + vec2(1.0, 0.0)), u.x),
          mix(wkHash(i + vec2(0.0, 1.0)), wkHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       vec2 p = vec2((vWakeUv.x - 0.5) * 2.0, 1.0 - vWakeUv.y);
       // Stone center near p.y = 0.35; narrow frothy upstream pillow + broken downstream V-lines
       float ringDist = length(vec2(p.x * 1.18, (p.y - 0.35) * 1.65));
       float collar = smoothstep(0.60, 0.44, ringDist) * smoothstep(0.28, 0.40, ringDist);
       float downT = max(0.0, p.y - 0.34);
       float armDist = abs(abs(p.x) - (0.30 + downT * 0.42));
       float wakeV = exp(-armDist * armDist * 42.0) * smoothstep(0.0, 0.14, downT) * (1.0 - smoothstep(0.48, 0.88, p.y));
       float bubbleLace = wkNoise(vWakeWorld.xz * 4.5 - vec2(0.0, uWakeTime * 2.4)) * 0.65
                        + wkNoise(vWakeWorld.xz * 9.5 - vec2(0.0, uWakeTime * 3.8)) * 0.35;
       float filament = smoothstep(0.38, 0.72, bubbleLace);
       float ripple = sin(p.y * 24.0 - uWakeTime * 6.2 + abs(p.x) * 9.0) * 0.5 + 0.5;
       float quadEdgeFade = smoothstep(0.0, 0.24, vWakeUv.x) * smoothstep(1.0, 0.76, vWakeUv.x)
                          * smoothstep(0.0, 0.24, vWakeUv.y) * smoothstep(1.0, 0.76, vWakeUv.y);
       float foamMask = clamp((collar * 0.62 + wakeV * 0.78) * (0.35 + 0.65 * filament) * (0.55 + 0.45 * ripple) * quadEdgeFade, 0.0, 1.0);
       diffuseColor.a *= foamMask * 0.52;`,
    );
  };
  const wakeInst = new THREE.InstancedMesh(wakeGeo, wakeMat, Math.max(1, wakeTargets.length));
  wakeInst.userData.nonCollidable = true;
  wakeTargets.forEach((wt, idx) => {
    _vec3.set(wt.x, RIVER_EXTENT.waterY + 0.015, wt.z);
    _quat.setFromEuler(_euler.set(0, 0, 0));
    _scale.setScalar(wt.scale);
    _mat4.compose(_vec3, _quat, _scale);
    wakeInst.setMatrixAt(idx, _mat4);
  });
  wakeInst.instanceMatrix.needsUpdate = true;
  wakeInst.computeBoundingSphere();
  group.add(wakeInst);

  // 6. Sculpted Curved 3D Riparian Reeds, Tapered Cattails & Water-Edge Iris Blooms
  const reedPositions: number[] = [];
  const reedNormals: number[] = [];
  const reedTips: number[] = [];
  const reedPartKind: number[] = []; // 0 = arched reed blade, 1 = cattail velvet head, 2 = stem

  const pushArchBlade = (
    xOff: number,
    zOff: number,
    yaw: number,
    archSpan: number,
    height: number,
    baseWidth: number,
  ) => {
    const segsY = 6;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const localPts: Array<[number, number, number, number, number, number]> = [];
    for (let s = 0; s <= segsY; s++) {
      const t = s / segsY;
      const py = t * height;
      const bend = t * t * archSpan;
      const w = baseWidth * (1 - Math.pow(t, 1.45)) * (s === segsY ? 0.02 : 1.0);
      const midZ = Math.sin((1 - t) * Math.PI * 0.5) * 0.012;
      const lx1 = -w * 0.5;
      const lx2 = w * 0.5;
      const px1 = xOff + lx1 * cosY - (bend + midZ) * sinY;
      const pz1 = zOff + lx1 * sinY + (bend + midZ) * cosY;
      const px2 = xOff + lx2 * cosY - (bend + midZ) * sinY;
      const pz2 = zOff + lx2 * sinY + (bend + midZ) * cosY;
      localPts.push([px1, py, pz1, px2, py, pz2]);
    }
    const nx = sinY * 0.45;
    const ny = 0.82;
    const nz = -cosY * 0.45;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    for (let s = 0; s < segsY; s++) {
      const [a1x, a1y, a1z, a2x, a2y, a2z] = localPts[s];
      const [b1x, b1y, b1z, b2x, b2y, b2z] = localPts[s + 1];
      const t0 = s / segsY;
      const t1 = (s + 1) / segsY;
      // Tri 1: a1, a2, b1
      reedPositions.push(a1x, a1y, a1z, a2x, a2y, a2z, b1x, b1y, b1z);
      reedNormals.push(nx / nLen, ny / nLen, nz / nLen, nx / nLen, ny / nLen, nz / nLen, nx / nLen, ny / nLen, nz / nLen);
      reedTips.push(t0, t0, t1);
      reedPartKind.push(0, 0, 0);
      // Tri 2: a2, b2, b1
      reedPositions.push(a2x, a2y, a2z, b2x, b2y, b2z, b1x, b1y, b1z);
      reedNormals.push(nx / nLen, ny / nLen, nz / nLen, nx / nLen, ny / nLen, nz / nLen, nx / nLen, ny / nLen, nz / nLen);
      reedTips.push(t0, t1, t1);
      reedPartKind.push(0, 0, 0);
    }
  };

  const pushGeoPart = (raw: THREE.BufferGeometry, kind: number, xOff: number, zOff: number, tiltZ: number, tiltX: number) => {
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
      reedTips.push(THREE.MathUtils.clamp(py / 1.38, 0, 1));
      reedPartKind.push(kind);
    }
  };

  // Rich 7-blade radiating curved sedge tuft + twin slender cylindrical cattail stalks
  pushArchBlade(0.00, 0.00, 0.20, 0.24, 1.18, 0.068);
  pushArchBlade(0.06, -0.05, 1.35, 0.28, 1.05, 0.062);
  pushArchBlade(-0.07, 0.04, 2.55, 0.30, 1.12, 0.064);
  pushArchBlade(-0.04, -0.07, 3.70, 0.25, 0.92, 0.056);
  pushArchBlade(0.08, 0.06, 4.95, 0.32, 0.98, 0.058);
  pushArchBlade(0.02, 0.09, 5.75, 0.20, 0.84, 0.052);
  pushArchBlade(-0.09, -0.02, 0.85, 0.22, 0.78, 0.048);

  const stalkGeo = new THREE.CylinderGeometry(0.013, 0.020, 1.34, 6, 4);
  stalkGeo.translate(0, 0.67, 0);
  pushGeoPart(stalkGeo, 2.0, 0.02, 0.03, 0.04, -0.03);
  pushGeoPart(stalkGeo, 2.0, -0.05, -0.04, -0.07, 0.04);

  const headGeo = new THREE.CapsuleGeometry(0.028, 0.16, 4, 8);
  headGeo.translate(0, 1.16, 0);
  pushGeoPart(headGeo, 1.0, 0.02, 0.03, 0.04, -0.03);
  const headGeo2 = new THREE.CapsuleGeometry(0.024, 0.13, 4, 8);
  headGeo2.translate(0, 1.04, 0);
  pushGeoPart(headGeo2, 1.0, -0.05, -0.04, -0.07, 0.04);

  const reedClusterGeo = new THREE.BufferGeometry();
  reedClusterGeo.setAttribute('position', new THREE.Float32BufferAttribute(reedPositions, 3));
  reedClusterGeo.setAttribute('normal', new THREE.Float32BufferAttribute(reedNormals, 3));
  reedClusterGeo.setAttribute('aReedTip', new THREE.Float32BufferAttribute(reedTips, 1));
  reedClusterGeo.setAttribute('aCattail', new THREE.Float32BufferAttribute(reedPartKind, 1));

  const reedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });
  reedMat.customProgramCacheKey = () => 'river-riparian-reeds-v2';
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
       float windPhase = uReedTime * 1.95 + rOrig.x * 0.34 + rOrig.z * 0.27;
       float gust = sin(windPhase) * 0.12 + cos(windPhase * 1.65 + rOrig.z * 0.4) * 0.04;
       float swayZ = cos(windPhase * 0.82) * 0.07;
       float tipBend = aReedTip * aReedTip;
       transformed.x += gust * tipBend;
       transformed.z += swayZ * tipBend;`,
    );
    shader.fragmentShader = `
      varying float vReedTip;
      varying float vIsCattail;
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       if (vIsCattail > 0.5 && vIsCattail < 1.5) {
         // Velvety dark umber cattail seed head with subtle warm fuzz
         diffuseColor.rgb = mix(vec3(0.24, 0.12, 0.06), vec3(0.38, 0.20, 0.10), vReedTip);
       } else if (vIsCattail >= 1.5) {
         diffuseColor.rgb *= mix(vec3(0.22, 0.34, 0.12), vec3(0.42, 0.52, 0.20), vReedTip);
       } else {
         vec3 rootCol = vec3(0.16, 0.31, 0.11);
         vec3 midCol = vec3(0.30, 0.48, 0.18);
         vec3 tipCol = vec3(0.58, 0.62, 0.26);
         vec3 gCol = mix(rootCol, midCol, smoothstep(0.0, 0.55, vReedTip));
         gCol = mix(gCol, tipCol, smoothstep(0.55, 1.0, vReedTip));
         diffuseColor.rgb *= gCol;
       }`,
    );
  };

  const reedSpots: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
  for (let i = 0; i < 640; i++) {
    const z = -402 + i * 1.62 + Math.sin(i * 4.7) * 0.58;
    if (z >= 224 && z <= 376) continue;
    if (isNearAnyRiverCrossing(z, 6.2, 3.2)) continue;
    const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
    const hw = getRiverHalfWidthAt(z, side);
    const x = getRiverCenterX(z) + side * (hw - 0.05 + ((i * 11) % 8) * 0.19);
    const gy = sampleRiverBedOrTerrainY(x, z, 0.25);
    if (gy < -0.46 || gy > 0.32) continue;
    reedSpots.push({
      x,
      y: gy - 0.10,
      z,
      scale: 0.78 + (i % 5) * 0.14,
      rot: (i * 2.13) % (Math.PI * 2),
    });
  }
  const reedInst = new THREE.InstancedMesh(reedClusterGeo, reedMat, Math.max(1, reedSpots.length));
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

  // 6b. Himalayan Marsh Iris & Bank Fern Clumps nestled beside reeds and mossy boulders
  const toNonIndexed = (g: THREE.BufferGeometry): THREE.BufferGeometry => (g.index ? g.toNonIndexed() : g.clone());
  const irisLeaf = new THREE.ConeGeometry(0.055, 0.58, 4);
  irisLeaf.translate(0, 0.29, 0);
  irisLeaf.scale(1.0, 1.0, 0.22);
  const irisPetal = new THREE.OctahedronGeometry(0.065, 0);
  irisPetal.scale(1.25, 0.72, 1.25);
  irisPetal.translate(0, 0.58, 0.06);
  const irisParts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 5; b++) {
    const lf = toNonIndexed(irisLeaf);
    lf.rotateZ((b % 2 === 0 ? 1 : -1) * (0.22 + b * 0.07));
    lf.rotateY((b / 5) * Math.PI * 2);
    irisParts.push(lf);
  }
  irisParts.push(toNonIndexed(irisPetal));
  const irisClusterGeo = mergeGeometries(irisParts, false) ?? toNonIndexed(irisLeaf);
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.70,
  });
  const irisInst = new THREE.InstancedMesh(irisClusterGeo, irisMat, Math.max(1, Math.floor(reedSpots.length / 3)));
  irisInst.userData.nonCollidable = true;
  const irisPalette = [0x4c6b32, 0x5c52a8, 0x6b5cb8, 0xd8a836];
  let irisIdx = 0;
  for (let i = 0; i < reedSpots.length && irisIdx < irisInst.count; i += 3) {
    const rs = reedSpots[i];
    _vec3.set(rs.x + Math.sin(i) * 0.35, rs.y + 0.04, rs.z + Math.cos(i) * 0.35);
    _quat.setFromEuler(_euler.set(0, rs.rot + 0.9, 0));
    _scale.setScalar(0.85 + (i % 3) * 0.18);
    _mat4.compose(_vec3, _quat, _scale);
    irisInst.setMatrixAt(irisIdx, _mat4);
    _color.setHex(irisPalette[irisIdx % irisPalette.length]);
    irisInst.setColorAt(irisIdx, _color);
    irisIdx++;
  }
  irisInst.count = Math.max(1, irisIdx);
  irisInst.instanceMatrix.needsUpdate = true;
  if (irisInst.instanceColor) irisInst.instanceColor.needsUpdate = true;
  irisInst.computeBoundingSphere();
  group.add(irisInst);

  // 7. Weathered Branched Driftwood Snags along shore bends
  const mainTrunkGeo = new THREE.CylinderGeometry(0.095, 0.175, 2.85, 8, 3);
  mainTrunkGeo.rotateZ(Math.PI / 2);
  const branchStubA = new THREE.CylinderGeometry(0.038, 0.082, 0.95, 6, 1);
  branchStubA.translate(0, 0.45, 0);
  branchStubA.rotateZ(0.62);
  branchStubA.rotateY(0.38);
  branchStubA.translate(-0.45, 0.05, 0.06);
  const branchStubB = new THREE.CylinderGeometry(0.032, 0.068, 0.78, 6, 1);
  branchStubB.translate(0, 0.36, 0);
  branchStubB.rotateZ(-0.55);
  branchStubB.rotateY(-0.45);
  branchStubB.translate(0.55, 0.04, -0.05);
  const logGeo =
    mergeGeometries([toNonIndexed(mainTrunkGeo), toNonIndexed(branchStubA), toNonIndexed(branchStubB)], false) ??
    mainTrunkGeo;
  const logMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0x6f5b48,
    roughness: 0.72,
  });
  const logCount = 24;
  const logInst = new THREE.InstancedMesh(logGeo, logMat, logCount);
  logInst.castShadow = true;
  logInst.receiveShadow = true;
  logInst.userData.nonCollidable = true;
  for (let i = 0; i < logCount; i++) {
    let z = -385 + i * 42;
    if (z >= 224 && z <= 376) z += 160;
    const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
    const hw = getRiverHalfWidthAt(z, side);
    const x = getRiverCenterX(z) + side * (hw - 0.95);
    const gy = sampleRiverBedOrTerrainY(x, z, 0.35);
    _vec3.set(x, Math.max(gy + 0.02, RIVER_EXTENT.waterY - 0.05), z);
    _quat.setFromEuler(_euler.set(0.06 * side, side * 0.56 + (i % 3) * 0.24, -0.07 * side));
    _scale.set(0.85 + (i % 3) * 0.20, 1, 1);
    _mat4.compose(_vec3, _quat, _scale);
    logInst.setMatrixAt(i, _mat4);
  }
  logInst.instanceMatrix.needsUpdate = true;
  logInst.computeBoundingSphere();
  group.add(logInst);

  // 8. Drifting Sakura & Autumn Leaves riding the river current
  const leafCount = 150;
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
      offset: Math.sin(i * 19.37) * 0.58 * 4.2,
      zBase: RIVER_EXTENT.minZ + 8 + (i / leafCount) * leafSpan,
      speed: 1.45 + (i % 5) * 0.24,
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
