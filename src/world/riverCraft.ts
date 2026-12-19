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
import { REFLECTIVE_WATER_ENV_UNIFORMS, WATER_VORONOI_CAUSTICS_GLSL } from './waterShader';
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
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.84,
    color: 0xc8c4bc,
    roughness: 0.76,
    metalness: 0.03,
    envMapIntensity: 0.42,
  });

  mat.customProgramCacheKey = () => 'river-wet-moss-rock-v3';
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
         float rockWaterY = rkWp.z < -410.0
           ? (2.05 + (-0.34 - 2.05) * pow(clamp((rkWp.z + 570.0) / 158.0, 0.0, 1.0), 0.88))
           : ${RIVER_EXTENT.waterY.toFixed(2)};
         float rockSplashMask = 1.0 - smoothstep(rockWaterY - 0.04, rockWaterY + 0.30, rkWp.y);
         float rockSubmergeMask = 1.0 - smoothstep(rockWaterY - 0.36, rockWaterY + 0.02, rkWp.y);

         // Smooth mineral granite grain & fluvial striations
         float mineralGrain = rkFbm(rkWp.xz * 4.8 + vec2(rkWp.y * 3.1, -rkWp.y * 2.4));
         float fineSpeck = rkNoise(rkWp.xz * 18.5 + rkWp.y * 14.0);
         diffuseColor.rgb *= mix(0.86, 1.14, mineralGrain) * (0.94 + 0.12 * fineSpeck);

         // Natural wet darkened stone near water (preserves mineral hue without turning black)
         diffuseColor.rgb *= mix(1.0, 0.58, rockSplashMask);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.68, 0.92, 0.94), rockSubmergeMask * 0.44);

         // Smooth multi-scale velvet river moss on upward-facing damp stone crests
         float mossFbm = rkFbm(rkWp.xz * 1.45 + vec2(rkWp.y * 0.85, 2.3));
         float mossDetail = rkNoise(rkWp.xz * 7.2 + 5.1);
         float mossUp = smoothstep(0.48, 0.88, rkN.y);
         float mossBand = smoothstep(rockWaterY + 0.03, rockWaterY + 0.19, rkWp.y)
                        * (1.0 - smoothstep(rockWaterY + 0.48, rockWaterY + 1.05, rkWp.y));
         float mossDensity = smoothstep(0.46, 0.74, mossFbm * 0.78 + mossDetail * 0.28);
         float mossMask = mossUp * mossBand * mossDensity * 0.66;
         vec3 mossColor = mix(vec3(0.15, 0.26, 0.10), vec3(0.28, 0.42, 0.16), smoothstep(0.3, 0.85, mossDetail));
         diffuseColor.rgb = mix(diffuseColor.rgb, mossColor, mossMask);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float rkWRef = vRockWorldPos.z < -410.0
           ? (2.05 + (-0.34 - 2.05) * pow(clamp((vRockWorldPos.z + 570.0) / 158.0, 0.0, 1.0), 0.88))
           : ${RIVER_EXTENT.waterY.toFixed(2)};
         float rockWetR = 1.0 - smoothstep(rkWRef - 0.03, rkWRef + 0.26, vRockWorldPos.y);
         roughnessFactor = mix(roughnessFactor, 0.28, rockWetR * 0.84);`,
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
  uTime: { value: number },
  terrainMesh?: THREE.Mesh,
): void {
  const bedMat = new THREE.MeshStandardMaterial({
    map: textures.pebbleMap ?? textures.rockMap,
    normalMap: textures.pebbleNormal ?? textures.rockNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.pebbleRough ?? textures.rockRough,
    aoMap: textures.pebbleAo ?? textures.rockAo,
    aoMapIntensity: 0.78,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.34,
    vertexColors: true,
  });

  bedMat.customProgramCacheKey = () => 'sculpted-riverbed-wet-shore-v3';
  bedMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBedTime = uTime;
    shader.uniforms.uBedSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
    shader.uniforms.uBedSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
    shader.uniforms.uBedPebbleMap = { value: textures.pebbleMap ?? textures.rockMap };
    shader.uniforms.uBedGrassMap = { value: textures.meadowMap ?? textures.pebbleMap };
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
      uniform float uBedTime;
      uniform vec3 uBedSunDir;
      uniform vec3 uBedSunColor;
      uniform sampler2D uBedPebbleMap;
      uniform sampler2D uBedGrassMap;
      varying vec3 vBedWorldPos;
      varying float vBedShoreBlend;
      ${WATER_VORONOI_CAUSTICS_GLSL}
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
        '#include <map_fragment>',
        `{
           vec2 wpUv = vec2(vBedWorldPos.x, -vBedWorldPos.z);
           vec2 uvPebA = wpUv * 0.44;
           vec2 uvPebB = vec2(wpUv.x * 0.21 + wpUv.y * 0.17, -wpUv.x * 0.17 + wpUv.y * 0.21) + vec2(0.37, 0.71);
           vec3 pebTex = mix(texture2D(uBedPebbleMap, uvPebA).rgb, texture2D(uBedPebbleMap, uvPebB).rgb, 0.42);
           vec3 grassTex = texture2D(uBedGrassMap, wpUv * 0.175).rgb;
           float grassBlend = smoothstep(0.18, 0.85, vBedShoreBlend);
           diffuseColor.rgb *= mix(pebTex, grassTex, grassBlend);
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float rWy = ${RIVER_EXTENT.waterY.toFixed(2)};
         vec2 wpB = vBedWorldPos.xz;
         float pebVar = rbFbm(wpB * 0.55);
         float siltNoise = rbFbm(wpB * 1.45 + 3.2);
         float wetZone = 1.0 - smoothstep(rWy - 0.02, rWy + 0.18, vBedWorldPos.y);
         float submergeZone = 1.0 - smoothstep(rWy - 0.45, rWy + 0.01, vBedWorldPos.y);

         // Natural mineral stones + gentle wet saturation + Voronoi underwater caustics
         diffuseColor.rgb *= mix(0.88, 1.16, pebVar);
         diffuseColor.rgb *= mix(1.0, 0.66, wetZone * (1.0 - submergeZone * 0.26));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.74, 0.98, 1.02), submergeZone * 0.38);

         if (submergeZone > 0.01) {
           float cDist = length(cameraPosition - vBedWorldPos);
           float bedCaustics = evalWaterCaustics(wpB - vec2(0.0, uBedTime * 0.55), uBedTime * 0.95, cDist, 1.15) * submergeZone;
           float daySun = smoothstep(-0.08, 0.36, uBedSunDir.y) * 0.86 + 0.14;
           vec3 cTint = mix(vec3(0.24, 0.84, 0.96), uBedSunColor * vec3(0.70, 0.96, 1.0), 0.30);
           diffuseColor.rgb += cTint * (bedCaustics * 0.44 * daySun);
         }

         // Damp bank moss hugging the upper wet edge (0.05m..0.38m above waterline)
         float bankMossBand = smoothstep(rWy + 0.05, rWy + 0.24, vBedWorldPos.y) * (1.0 - smoothstep(rWy + 0.45, rWy + 0.85, vBedWorldPos.y));
         float bankMoss = bankMossBand * smoothstep(0.42, 0.72, siltNoise) * (1.0 - vBedShoreBlend * 0.5);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.33, 0.14), bankMoss * 0.52);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float rWet = 1.0 - smoothstep(${RIVER_EXTENT.waterY.toFixed(2)} - 0.02, ${RIVER_EXTENT.waterY.toFixed(2)} + 0.16, vBedWorldPos.y);
         roughnessFactor = mix(roughnessFactor, 0.34, rWet * 0.82);`,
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

    const westGrassCol = new THREE.Color(0x648244);
    const eastGrassCol = new THREE.Color(0x8e844d);
    const gravelCol = new THREE.Color(0xb4afa4);

    for (let ir = 0; ir < rows; ir++) {
      const rz = zStart + (ir / zSegs) * zSpan;
      const cx = getRiverCenterX(rz);
      const hwL = getRiverHalfWidthAt(rz, -1);
      const hwR = getRiverHalfWidthAt(rz, 1);

      // Blend cleanly down under Pashupatinath courtyard edges (z ~ 232, 368) and north confluence head (z ~ -414..-404)
      let endTuck = 0;
      if (zStart < -400 && rz < zStart + 10) {
        endTuck = 1 - THREE.MathUtils.smoothstep(rz, zStart, zStart + 10);
      } else if (zEnd <= 240 && rz > zEnd - 10) {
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
          const targetTuckY = zStart < -400 ? Math.min(wy, fallbackY - 0.18) : fallbackY - 0.24;
          wy = THREE.MathUtils.lerp(wy, targetTuckY, endTuck);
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
  buildSculptedRiverbedMeshes(group, textures, uTime, terrainMesh);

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

  // 1b. Contained U-Basin Stone Streambeds & Photorealistic Glacial Meltwater Surface
  interface MeltBranchRow {
    px: number;
    pz: number;
    sideX: number;
    sideZ: number;
    flowX: number;
    flowZ: number;
    hw: number;
    wy: number;
    u: number;
  }

  const computeMeltBranchProfile = (
    branch: (typeof GLACIAL_STREAM_BRANCHES)[number],
    samplesPerSpan = 28,
  ): MeltBranchRow[] => {
    const pts = sampleGlacialStreamCenterline(branch, samplesPerSpan, 0);
    const rows = pts.length;
    const nodes = branch.nodes;
    const isTributary = branch.id !== 'central-melt-spine';
    const rowData: MeltBranchRow[] = [];

    for (let ir = 0; ir < rows; ir++) {
      const sp = pts[ir];
      const pPrev = pts[Math.max(0, ir - 1)];
      const pNext = pts[Math.min(rows - 1, ir + 1)];
      const fdx = pNext.x - pPrev.x;
      const fdz = pNext.z - pPrev.z;
      const fLen = Math.hypot(fdx, fdz) || 1;

      let hw = sp.hw;
      for (let ni = 0; ni < nodes.length; ni++) {
        const nd = nodes[ni];
        if (nd.poolRadius > 0.15) {
          const d = Math.hypot(sp.x - nd.x, sp.z - nd.z);
          if (d < nd.poolRadius * 1.65) {
            const k = 1 - THREE.MathUtils.smoothstep(d, nd.poolRadius * 0.22, nd.poolRadius * 1.65);
            hw = Math.max(hw, THREE.MathUtils.lerp(hw, nd.poolRadius * 0.96, k));
          }
        }
      }
      // Subtle organic shoreline width undulation (replaces separate overlapping pool discs!)
      const edgeSinuosity =
        1.0 +
        0.08 * Math.sin(sp.z * 0.42 + sp.x * 0.31) +
        0.045 * Math.cos(sp.z * 0.85 - sp.x * 0.52);
      hw *= edgeSinuosity;

      const meshHW = hw * 1.28;
      const nominalWY = getGlacialStreamWaterY(sp.z) + 0.028;
      const gMid = sampleMaxTerrainBedY(sp.x, sp.z, 0.35);
      const gL1 = sampleMaxTerrainBedY(sp.x - sp.sideX * meshHW * 0.52, sp.z - sp.sideZ * meshHW * 0.52, 0.35);
      const gR1 = sampleMaxTerrainBedY(sp.x + sp.sideX * meshHW * 0.52, sp.z + sp.sideZ * meshHW * 0.52, 0.35);
      const gL2 = sampleMaxTerrainBedY(sp.x - sp.sideX * meshHW, sp.z - sp.sideZ * meshHW, 0.35);
      const gR2 = sampleMaxTerrainBedY(sp.x + sp.sideX * meshHW, sp.z + sp.sideZ * meshHW, 0.35);
      const maxTerrY = Math.max(gMid, gL1, gR1, gL2, gR2);
      let wy = Math.max(nominalWY, maxTerrY + 0.042);

      if (!isTributary && sp.z >= -414.5) {
        const mouthT = THREE.MathUtils.smoothstep(sp.z, -414.5, -407.0);
        const targetRiverY = Math.max(RIVER_EXTENT.waterY + 0.008, maxTerrY + 0.036);
        wy = THREE.MathUtils.lerp(wy, targetRiverY, mouthT);
      }

      rowData.push({
        px: sp.x,
        pz: sp.z,
        sideX: sp.sideX,
        sideZ: sp.sideZ,
        flowX: fdx / fLen,
        flowZ: fdz / fLen,
        hw,
        wy,
        u: sp.u,
      });
    }

    for (let pass = 0; pass < 3; pass++) {
      for (let ir = 1; ir < rows - 1; ir++) {
        const avg = (rowData[ir - 1].wy + rowData[ir].wy + rowData[ir + 1].wy) / 3;
        if (avg > rowData[ir].wy) rowData[ir].wy = avg;
      }
    }
    return rowData;
  };

  const orderedBranches = [...GLACIAL_STREAM_BRANCHES].sort((a, b) =>
    a.id === 'central-melt-spine' ? -1 : b.id === 'central-melt-spine' ? 1 : 0,
  );
  const allBranchProfiles = new Map<string, MeltBranchRow[]>();
  for (const branch of orderedBranches) {
    allBranchProfiles.set(branch.id, computeMeltBranchProfile(branch, 28));
  }

  const spineProfile = allBranchProfiles.get('central-melt-spine')!;
  // Align every tributary's downstream approach & mouth elevation seamlessly with the adjacent spine surface
  for (const branch of orderedBranches) {
    if (branch.id === 'central-melt-spine') continue;
    const rows = allBranchProfiles.get(branch.id)!;
    for (let ir = 0; ir < rows.length; ir++) {
      if (rows[ir].u > 0.58) {
        let localSpine = spineProfile[0];
        let localD2 = Infinity;
        for (let si = 0; si < spineProfile.length; si++) {
          const dx = spineProfile[si].px - rows[ir].px;
          const dz = spineProfile[si].pz - rows[ir].pz;
          const d2 = dx * dx + dz * dz;
          if (d2 < localD2) {
            localD2 = d2;
            localSpine = spineProfile[si];
          }
        }
        const uBlend = THREE.MathUtils.smoothstep(rows[ir].u, 0.58, 0.90);
        const proxBlend = 1.0 - THREE.MathUtils.smoothstep(Math.sqrt(localD2), localSpine.hw * 0.9, localSpine.hw * 0.9 + 3.2);
        const jBlend = Math.max(uBlend, proxBlend * THREE.MathUtils.smoothstep(rows[ir].u, 0.45, 0.72));
        const terrSafe = sampleMaxTerrainBedY(rows[ir].px, rows[ir].pz, 0.35) + 0.032;
        rows[ir].wy = Math.max(terrSafe, THREE.MathUtils.lerp(rows[ir].wy, localSpine.wy, jBlend));
      }
    }
    // Gentle downstream monotonicity pass along the junction reach so water never runs uphill
    for (let ir = 1; ir < rows.length; ir++) {
      if (rows[ir].u > 0.58 && rows[ir].wy > rows[ir - 1].wy) {
        rows[ir].wy = rows[ir - 1].wy;
      }
    }
  }

  const getBranchPolylineEdgeDist = (
    branchRows: MeltBranchRow[],
    wx: number,
    wz: number,
  ): { edgeDist: number; centerDist: number; nearestRow: MeltBranchRow } => {
    let bestEdge = Infinity;
    let bestCenter = Infinity;
    let bestRow = branchRows[0];
    for (let i = 0; i < branchRows.length - 1; i++) {
      const a = branchRows[i];
      const b = branchRows[i + 1];
      const abx = b.px - a.px;
      const abz = b.pz - a.pz;
      const lenSq = abx * abx + abz * abz || 1;
      const t = Math.max(0, Math.min(1, ((wx - a.px) * abx + (wz - a.pz) * abz) / lenSq));
      const px = a.px + abx * t;
      const pz = a.pz + abz * t;
      const hw = a.hw + (b.hw - a.hw) * t;
      const centerD = Math.hypot(wx - px, wz - pz);
      const edgeD = centerD - hw;
      if (edgeD < bestEdge) {
        bestEdge = edgeD;
        bestCenter = centerD;
        bestRow = t < 0.5 ? a : b;
      }
    }
    return { edgeDist: bestEdge, centerDist: bestCenter, nearestRow: bestRow };
  };

  const getOtherBranchEdgeDist = (currentBranchId: string, wx: number, wz: number): number => {
    let bestDist = Infinity;
    for (const [id, rows] of allBranchProfiles) {
      if (id === currentBranchId) continue;
      const { edgeDist } = getBranchPolylineEdgeDist(rows, wx, wz);
      if (edgeDist < bestDist) bestDist = edgeDist;
    }
    return bestDist;
  };

  // Evaluates exact sculpted U-basin height at lateral offset `offDist` from branch centerline:
  // - Submerged deep rocky thalweg & shallow gravel floor strictly beneath `wy` (uWater <= 0.88)
  // - Broad rounded cobble containment berm rising cleanly ABOVE `wy` (0.88 < uWater <= 1.85, peaking +0.16m at 1.48)
  //   so `streamMesh` (ending at uWater = 1.26) tucks deep inside the stone bank with zero floating paper edge!
  const evalMeltBedElevation = (
    currentBranchId: string,
    wx: number,
    wz: number,
    offDist: number,
    bedSpan: number,
    hw: number,
    wy: number,
    tY: number,
    uAlong: number,
    isMainSpine: boolean,
    flowX: number,
    flowZ: number,
    skipJunctionBlend = false,
  ): { y: number; bankMix: number } => {
    const uWater = offDist / Math.max(0.25, hw);
    const centerDepth = Math.min(0.44, 0.24 + hw * 0.11);
    const bedMicro =
      Math.sin(wx * 0.72 + wz * 0.54) * 0.020 +
      Math.cos(wx * 1.45 - wz * 1.18) * 0.011;

    // Suppress rising outer bank walls ONLY where a tributary enters the spine or intersects ANOTHER branch
    let bankLiftScale = isMainSpine ? 1.0 : 1.0 - THREE.MathUtils.smoothstep(uAlong, 0.80, 0.94);
    if (uWater > 0.88) {
      const otherEdge = getOtherBranchEdgeDist(currentBranchId, wx, wz);
      if (otherEdge < 0.45) {
        bankLiftScale *= THREE.MathUtils.smoothstep(otherEdge, -0.08, 0.45);
      }
    }
    const thalwegBias = (flowX * 0.08 - flowZ * 0.04) * Math.max(0, 1 - uWater);
    const effectiveDepth = centerDepth * (1.0 + thalwegBias);
    // When bankLiftScale drops at a confluence, carve the shoreline all the way down to submerged channel floor (no dry gravel bar!)
    const floorSubmerged = wy - Math.min(0.18, effectiveDepth * 0.68);
    const naturalCrest = THREE.MathUtils.lerp(
      floorSubmerged,
      wy + 0.165 + Math.sin(wx * 0.48 + wz * 0.37) * 0.028,
      bankLiftScale,
    );
    const bankCrestY = Math.max(naturalCrest, tY + THREE.MathUtils.lerp(0.004, 0.10, bankLiftScale));

    let by: number;
    let bankMix = 0;

    if (uWater <= 0.88) {
      const edgeCurve = THREE.MathUtils.smoothstep(uWater, 0.12, 0.88);
      const floorTarget = wy - THREE.MathUtils.lerp(effectiveDepth, 0.048, edgeCurve) + bedMicro * (1 - uWater * 0.65);
      by = Math.min(wy - 0.030, Math.max(tY + 0.004, floorTarget));
      bankMix = 0;
    } else if (uWater <= 1.44) {
      const bankT = THREE.MathUtils.smoothstep(uWater, 0.88, 1.44);
      const innerStart = Math.min(wy - 0.030, Math.max(tY + 0.004, wy - 0.048));
      by = THREE.MathUtils.lerp(innerStart, bankCrestY, bankT);
      bankMix = bankT * 0.32;
    } else if (uWater <= 1.78) {
      // Broad rounded rocky berm crest so low camera angles always see a real contained bank shoulder
      const bermT = THREE.MathUtils.smoothstep(uWater, 1.44, 1.78);
      by = THREE.MathUtils.lerp(bankCrestY, bankCrestY - 0.035, bermT);
      bankMix = THREE.MathUtils.lerp(0.32, 0.56, bermT);
    } else {
      const shoulderFrac = THREE.MathUtils.clamp((offDist - hw * 1.78) / Math.max(0.35, bedSpan - hw * 1.78), 0, 1);
      const bermEdgeY = bankCrestY - 0.035;
      if (shoulderFrac <= 0.72) {
        const easeT = THREE.MathUtils.smoothstep(shoulderFrac, 0, 0.72);
        by = THREE.MathUtils.lerp(bermEdgeY, tY + 0.008, easeT);
        bankMix = THREE.MathUtils.lerp(0.56, 0.96, easeT);
      } else {
        const tuckT = THREE.MathUtils.smoothstep(shoulderFrac, 0.72, 1.0);
        by = THREE.MathUtils.lerp(tY + 0.008, tY - 0.16, tuckT);
        bankMix = 1.0;
      }
    }

    // Smoothly blend tributary bed & banks right into the spine's carved canyon (zero gravel dam or wedge!)
    if (!skipJunctionBlend && !isMainSpine && uAlong > 0.65) {
      const spInfo = getBranchPolylineEdgeDist(spineProfile, wx, wz);
      if (spInfo.edgeDist < 1.35) {
        const jMask =
          THREE.MathUtils.smoothstep(uAlong, 0.65, 0.88) *
          (1.0 - THREE.MathUtils.smoothstep(spInfo.edgeDist, 0.05, 1.35));
        const spBedSpan = Math.max(spInfo.nearestRow.hw * 2.85, spInfo.nearestRow.hw + 3.85);
        const spineRes = evalMeltBedElevation(
          'central-melt-spine',
          wx,
          wz,
          spInfo.centerDist,
          spBedSpan,
          spInfo.nearestRow.hw,
          spInfo.nearestRow.wy,
          tY,
          spInfo.nearestRow.u,
          true,
          spInfo.nearestRow.flowX,
          spInfo.nearestRow.flowZ,
          true,
        );
        // Slightly tuck tributary floor below spine floor once inside spine so only one clean bed renders
        const tuckedSpineY = spInfo.edgeDist < 0.0 ? spineRes.y - 0.025 : spineRes.y;
        by = THREE.MathUtils.lerp(by, tuckedSpineY, jMask);
        bankMix = THREE.MathUtils.lerp(bankMix, spineRes.bankMix, jMask);
      }
    }

    // Smoothly blend central spine mouth into main river sculpted riverbed
    if (isMainSpine && wz > -415.0) {
      const mT = THREE.MathUtils.smoothstep(wz, -415.0, -406.5);
      const riverBedTarget = uWater <= 1.05 ? getSculptedRiverBedY(wx, wz) - 0.03 : tY - 0.22;
      by = THREE.MathUtils.lerp(by, riverBedTarget, mT);
    }

    return { y: by, bankMix };
  };

  // Sculpted high-resolution wet-shingle & mossy-gravel creek beds strictly containing each meltwater stream
  const meltBedMat = new THREE.MeshStandardMaterial({
    map: textures.pebbleMap ?? textures.rockMap,
    normalMap: textures.pebbleNormal ?? textures.rockNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: textures.pebbleRough ?? textures.rockRough,
    aoMap: textures.pebbleAo ?? textures.rockAo,
    aoMapIntensity: 0.78,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.26,
    vertexColors: true,
  });
  meltBedMat.customProgramCacheKey = () => 'glacial-melt-bed-shingle-v4';
  meltBedMat.onBeforeCompile = (shader) => {
    shader.uniforms.uMbTime = uTime;
    shader.uniforms.uMbSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
    shader.uniforms.uMbSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
    shader.uniforms.uMbPebbleMap = { value: textures.pebbleMap ?? textures.rockMap };
    shader.uniforms.uMbRockMap = { value: textures.rockMap ?? textures.pebbleMap };
    shader.uniforms.uMbGrassMap = { value: textures.meadowMap ?? textures.pebbleMap };
    shader.vertexShader = `
      attribute float aBedWaterY;
      attribute float aBedBankMix;
      varying vec3 vMbWorldPos;
      varying vec3 vMbWorldNorm;
      varying float vMbWaterY;
      varying float vMbBankMix;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vMbWaterY = aBedWaterY;
       vMbBankMix = aBedBankMix;
       vMbWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
       vMbWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       #include <project_vertex>`,
    );
    shader.fragmentShader = `
      uniform float uMbTime;
      uniform vec3 uMbSunDir;
      uniform vec3 uMbSunColor;
      uniform sampler2D uMbPebbleMap;
      uniform sampler2D uMbRockMap;
      uniform sampler2D uMbGrassMap;
      varying vec3 vMbWorldPos;
      varying vec3 vMbWorldNorm;
      varying float vMbWaterY;
      varying float vMbBankMix;
      ${WATER_VORONOI_CAUSTICS_GLSL}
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
      float mbFbm(vec2 p) {
        return mbNoise(p) * 0.56 + mbNoise(p * 2.13 + vec2(3.9, 1.7)) * 0.29 + mbNoise(p * 4.31 + vec2(8.3, 6.4)) * 0.15;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <map_fragment>',
        `{
           vec2 wpM = vec2(vMbWorldPos.x, -vMbWorldPos.z);
           vec2 uvPebA = wpM * 0.62;
           vec2 uvPebB = vec2(wpM.x * 0.34 + wpM.y * 0.27, -wpM.x * 0.27 + wpM.y * 0.34) + vec2(0.41, 0.29);
           vec3 pebTex = mix(texture2D(uMbPebbleMap, uvPebA).rgb, texture2D(uMbPebbleMap, uvPebB).rgb, 0.42);
           vec3 rockTex = texture2D(uMbRockMap, wpM * 0.22).rgb;
           vec3 grassTex = texture2D(uMbGrassMap, wpM * 0.175).rgb;
           float slopeSteep = 1.0 - clamp(vMbWorldNorm.y, 0.0, 1.0);
           vec3 stoneMix = mix(pebTex, rockTex, clamp(slopeSteep * 1.15, 0.0, 0.52));
           float grassBlend = smoothstep(0.24, 0.90, vMbBankMix);
           diffuseColor.rgb *= mix(stoneMix, grassTex, grassBlend);
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec2 wpC = vMbWorldPos.xz;
         float gravelGrain = mbFbm(wpC * 2.2);
         float lichenMoss = smoothstep(0.46, 0.78, mbFbm(wpC * 1.35 + 2.7));
         float waterDepth = vMbWaterY - vMbWorldPos.y;
         float submergeT = smoothstep(0.008, 0.095, waterDepth);
         float wetCapillary = 1.0 - smoothstep(-0.02, 0.12, -waterDepth);

         diffuseColor.rgb *= mix(0.88, 1.16, gravelGrain);
         diffuseColor.rgb *= mix(1.0, 0.70, wetCapillary * (1.0 - submergeT * 0.24));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.75, 0.98, 1.02), submergeT * 0.38);

         if (submergeT > 0.01) {
           float cDist = length(cameraPosition - vMbWorldPos);
           float mbCaustic = evalWaterCaustics(wpC - vec2(0.0, uMbTime * 0.5), uMbTime * 1.05, cDist, 1.55) * submergeT;
           float daySun = smoothstep(-0.08, 0.36, uMbSunDir.y) * 0.86 + 0.14;
           vec3 cTint = mix(vec3(0.26, 0.88, 0.98), uMbSunColor * vec3(0.72, 0.96, 1.0), 0.30);
           diffuseColor.rgb += cTint * (mbCaustic * 0.48 * daySun);
         }

         float bankMossMask = smoothstep(0.03, 0.15, -waterDepth) * (1.0 - smoothstep(0.35, 0.85, vMbBankMix));
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.34, 0.15), lichenMoss * bankMossMask * 0.48);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float mbDepth = vMbWaterY - vMbWorldPos.y;
         float mbWet = 1.0 - smoothstep(-0.02, 0.12, -mbDepth);
         float dryBankR = mix(0.76, 0.90, smoothstep(0.25, 0.90, vMbBankMix));
         roughnessFactor = mix(mix(roughnessFactor, dryBankR, 0.55), 0.38, mbWet * 0.82);`,
      );
  };

  // NOTE: polygonOffset MUST be false so hardware Z-buffer naturally clips water edges inside rising stone banks!
  const meltStreamSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
  });
  meltStreamSurfaceMat.customProgramCacheKey = () => 'glacial-melt-stream-surface-v8';
  meltStreamSurfaceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uStreamTime = uTime;
    shader.uniforms.uSkyColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSkyColor;
    shader.uniforms.uSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
    shader.vertexShader = `
      attribute float aStreamHalfW;
      attribute float aStreamFade;
      attribute float aStreamDepth;
      attribute vec2 aFlowDir;
      varying vec2 vStreamUv;
      varying vec3 vStreamWorldPos;
      varying float vStreamHalfW;
      varying float vStreamFade;
      varying float vStreamDepth;
      varying vec2 vStreamFlowDir;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vStreamUv = uv;
       vStreamHalfW = aStreamHalfW;
       vStreamFade = aStreamFade;
       vStreamDepth = aStreamDepth;
       vStreamFlowDir = aFlowDir;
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
      varying vec2 vStreamFlowDir;

      ${WATER_VORONOI_CAUSTICS_GLSL}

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
         float wt = uStreamTime * 2.15;
         vec2 wp = vStreamWorldPos.xz;
         float fLen = length(vStreamFlowDir);
         vec2 flowDir = fLen > 1e-4 ? vStreamFlowDir / fLen : vec2(0.0, 1.0);
         vec2 flowPerp = vec2(-flowDir.y, flowDir.x);
         vec2 flowCoords = vec2(dot(wp, flowPerp), dot(wp, flowDir));

         float shoreMicro = (stFbm(wp * 2.4 + vec2(1.7, -wt * 0.12)) - 0.5) * 0.026;
         float effDepth = vStreamDepth + shoreMicro;
         if (effDepth < -0.008) discard;

         float meniscusFade = smoothstep(0.004, 0.068, effDepth);
         float flowA = stFbm(vec2(flowCoords.x * 0.85, flowCoords.y * 0.42 - wt * 0.68));
         float flowB = stFbm(vec2(flowCoords.x * 2.4 + flowA * 1.1, flowCoords.y * 1.25 - wt * 1.15));
         float bubbleNoise = stFbm(vec2(flowCoords.x * 3.6 + flowA * 1.3, flowCoords.y * 2.8 - wt * 1.32));

         // Crystal-clear glacial turquoise -> vibrant cyan -> deep alpine cerulean
         vec3 crystalEdge = vec3(0.22, 0.84, 0.94);
         vec3 glacialTeal = vec3(0.06, 0.56, 0.78);
         vec3 deepSapphire = vec3(0.03, 0.34, 0.58);
         float absDepth = clamp(max(0.0, effDepth) / 0.36, 0.0, 1.0);
         vec3 col = mix(crystalEdge, glacialTeal, smoothstep(0.0, 0.52, absDepth));
         col = mix(col, deepSapphire, smoothstep(0.52, 1.0, absDepth));
         col = mix(col, col * vec3(0.90, 1.06, 1.08), flowA * 0.22);

         float shoreEdgeBand = smoothstep(0.006, 0.028, effDepth) * (1.0 - smoothstep(0.036, 0.095, effDepth));
         float fineEdgeFoam = smoothstep(0.56, 0.86, bubbleNoise) * shoreEdgeBand * 0.44;
         float currentThread = smoothstep(0.70, 0.90, flowB * 0.62 + bubbleNoise * 0.44) * smoothstep(0.18, 0.68, absDepth) * 0.26;
         float totalFoam = clamp(fineEdgeFoam + currentThread, 0.0, 0.52);
         col = mix(col, vec3(0.94, 0.99, 1.0), totalFoam);

         float beerAlpha = 1.0 - exp(-max(0.015, absDepth) * 1.75);
         float baseAlpha = clamp(mix(0.16, 0.54, beerAlpha) + totalFoam * 0.36, 0.14, 0.84);
         diffuseColor.rgb = col;
         diffuseColor.a = baseAlpha * meniscusFade * clamp(vStreamFade, 0.0, 1.0);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = 0.06;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         vec3 sWorldNorm = vec3(0.0, 1.0, 0.0);
         {
           float wtn = uStreamTime * 2.25;
           vec2 wpN = vStreamWorldPos.xz;
           vec3 toCam = cameraPosition - vStreamWorldPos;
           float cLen = length(toCam);

           float fLenN = length(vStreamFlowDir);
           vec2 fDir = fLenN > 1e-4 ? vStreamFlowDir / fLenN : vec2(0.0, 1.0);
           vec2 fPerp = vec2(-fDir.y, fDir.x);

           vec2 d1N = normalize(fDir * 0.72 + fPerp * 0.69);
           vec2 d2N = normalize(fDir * 0.64 - fPerp * 0.77);
           vec2 d3N = normalize(fDir * 0.91 + fPerp * 0.41);
           vec2 d4N = normalize(-fDir * 0.48 + fPerp * 0.88);
           vec2 wpFlow = wpN - fDir * (wtn * 0.78);

           float warp1N = stFbm(wpFlow * 0.85) * 1.55;
           float warp2N = stFbm(wpFlow * 1.65 + vec2(4.1, 8.3)) * 1.25;
           float aaMid = 1.0 - smoothstep(20.0, 62.0, cLen);
           float aaHigh = 1.0 - smoothstep(10.0, 32.0, cLen);
           float depthWaveGain = 0.42 + 0.68 * smoothstep(0.01, 0.14, effDepth);

           vec2 nGrad = (d1N * cos(dot(wpFlow, d1N) * 3.1 + warp1N) * 0.052
                       - d2N * sin(dot(wpFlow, d2N) * 4.4 + warp2N) * 0.038 * aaMid
                       + d3N * cos(dot(wpFlow, d3N) * 6.5 - warp1N * 0.72) * 0.025 * aaHigh
                       - d4N * sin(dot(wpFlow, d4N) * 9.4 + warp2N * 0.65) * 0.015 * aaHigh) * depthWaveGain;
           sWorldNorm = normalize(vec3(-nGrad.x, 1.0, -nGrad.y));
           normal = normalize((viewMatrix * vec4(sWorldNorm, 0.0)).xyz);
         }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
           vec3 toCamO = cameraPosition - vStreamWorldPos;
           float cLenO = length(toCamO);
           vec3 vDir = cLenO > 1e-5 ? toCamO / cLenO : vec3(0.0, 1.0, 0.0);
           float sLen = length(uSunDir);
           vec3 sDir = sLen > 1e-5 ? uSunDir / sLen : vec3(0.0, 1.0, 0.0);
           float dayLight = clamp(smoothstep(-0.10, 0.36, sDir.y) * 0.84 + 0.16, 0.16, 1.0);

           // Snell-refracted Voronoi caustics dancing across shallow mountain stones
           vec3 refrDir = refract(-vDir, sWorldNorm, 0.75);
           vec2 refrXZ = vStreamWorldPos.xz
             + refrDir.xz / max(abs(refrDir.y), 0.30) * max(0.08, effDepth) * 0.50
             + sWorldNorm.xz * 0.34
             - vec2(0.0, uStreamTime * 0.45);
           float causticVal = evalWaterCaustics(refrXZ, uStreamTime * 1.05, cLenO, 1.55);
           float causticDisp = evalWaterCaustics(refrXZ + refrDir.xz * 0.045, uStreamTime * 1.05, cLenO, 1.55);
           vec3 causticGlow = vec3(0.16 * causticDisp, 0.44 * causticVal, 0.52 * causticVal) * (0.35 + 0.65 * (1.0 - absDepth)) * dayLight;
           outgoingLight += causticGlow * (1.0 - totalFoam * 0.72) * meniscusFade;

           float F0 = 0.02;
           float fres = F0 + (1.0 - F0) * pow(max(1.0 - clamp(dot(sWorldNorm, vDir), 0.0, 1.0), 0.0001), 4.4);
           vec3 refl = reflect(-vDir, sWorldNorm);
           float skyAlt = clamp(refl.y, 0.0, 1.0);
           vec3 horizonRef = mix(uSkyColor * 0.92, vec3(0.72, 0.86, 0.94), 0.28);
           vec3 zenithRef = uSkyColor * vec3(0.52, 0.74, 0.94);
           vec3 skyRef = mix(horizonRef, zenithRef, pow(max(skyAlt, 0.0001), 0.68));
           float bankGreenRef = (1.0 - smoothstep(-0.02, 0.26, refl.y)) * smoothstep(0.18, 0.76, abs(refl.x));
           skyRef = mix(skyRef, vec3(0.14, 0.25, 0.16), bankGreenRef * 0.46);

           outgoingLight = mix(outgoingLight, skyRef, fres * 0.80 * (1.0 - totalFoam * 0.75) * meniscusFade);

           vec3 hVec = normalize(sDir + vDir);
           float specGlint = pow(max(dot(sWorldNorm, hVec), 0.0001), 280.0) * 1.15;
           float specSheen = pow(max(dot(sWorldNorm, hVec), 0.0001), 46.0) * 0.11;
           float specTotal = min(specGlint + specSheen, 1.35);
           outgoingLight += uSunColor * specTotal * smoothstep(0.01, 0.24, sDir.y) * (1.0 - totalFoam * 0.65) * meniscusFade;

           diffuseColor.a = clamp(mix(baseAlpha, 0.88, pow(fres, 0.88)) + totalFoam * 0.34, 0.12, 0.90) * meniscusFade * clamp(vStreamFade, 0.0, 1.0);
         }
         #include <opaque_fragment>`,
      );
  };

  const streamCobbles: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
  const riffleFoamSpots: Array<{ x: number; y: number; z: number; radius: number; yaw: number; phase: number }> = [];
  const alpineMossSpots: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; tone: number }> = [];
  const alpineSedgeSpots: Array<{ x: number; y: number; z: number; scale: number; ry: number }> = [];
  let cobbleAttempt = 0;

  for (const branch of orderedBranches) {
    const isMainSpine = branch.id === 'central-melt-spine';
    const rowData = allBranchProfiles.get(branch.id)!;
    const rows = rowData.length;

    // 1) High-density contained U-basin & rounded stone berm bed mesh (concentrated cross-resolution inside 0..1.9*hw!)
    const bedCrossSegs = 28;
    const bedCols = bedCrossSegs + 1;
    const bedPos = new Float32Array(rows * bedCols * 3);
    const bedUvs = new Float32Array(rows * bedCols * 2);
    const bedColors = new Float32Array(rows * bedCols * 3);
    const bedWaterY = new Float32Array(rows * bedCols);
    const bedBankMix = new Float32Array(rows * bedCols);
    const bedIdxList: number[] = [];

    const wetCol = new THREE.Color(0xb2b0aa);
    const pebbleCol = new THREE.Color(0xc8c4ba);
    const vergeCol = new THREE.Color(0x8fa176);

    for (let ir = 0; ir < rows; ir++) {
      const { px, pz, sideX, sideZ, flowX, flowZ, hw, wy, u: uAlong } = rowData[ir];
      const innerSpan = hw * 1.90;
      const bedSpan = Math.max(hw * 2.85, hw + 3.85);
      for (let ic = 0; ic < bedCols; ic++) {
        const u = ic / bedCrossSegs;
        const s = (u - 0.5) * 2.0; // -1..1
        const absS = Math.abs(s);
        const offDist =
          absS <= 0.72
            ? (absS / 0.72) * innerSpan
            : innerSpan + THREE.MathUtils.smoothstep(absS, 0.72, 1.0) * (bedSpan - innerSpan);
        const signedDist = (s < 0 ? -1 : 1) * offDist;
        const wx = px + sideX * signedDist;
        const wz = pz + sideZ * signedDist;
        const tY = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, wx, wz) : groundHeightAt(wx, wz, { includeBridges: false });

        const { y: by, bankMix } = evalMeltBedElevation(
          branch.id,
          wx,
          wz,
          offDist,
          bedSpan,
          hw,
          wy,
          tY,
          uAlong,
          isMainSpine,
          flowX,
          flowZ,
        );

        const vIdx = ir * bedCols + ic;
        bedPos[vIdx * 3] = wx;
        bedPos[vIdx * 3 + 1] = by;
        bedPos[vIdx * 3 + 2] = wz;
        bedUvs[vIdx * 2] = wx * 0.45;
        bedUvs[vIdx * 2 + 1] = wz * 0.45;
        bedWaterY[vIdx] = wy;
        bedBankMix[vIdx] = bankMix;

        const uWater = offDist / Math.max(0.25, hw);
        if (uWater <= 0.95) {
          _color.copy(wetCol).lerp(pebbleCol, THREE.MathUtils.smoothstep(uWater, 0.25, 0.95));
        } else {
          _color.copy(pebbleCol).lerp(vergeCol, THREE.MathUtils.smoothstep(uWater, 0.95, 2.15));
        }
        bedColors[vIdx * 3] = _color.r;
        bedColors[vIdx * 3 + 1] = _color.g;
        bedColors[vIdx * 3 + 2] = _color.b;
      }
    }
    for (let ir = 0; ir < rows - 1; ir++) {
      for (let ic = 0; ic < bedCrossSegs; ic++) {
        const a = ir * bedCols + ic;
        const b = (ir + 1) * bedCols + ic;
        const c = (ir + 1) * bedCols + (ic + 1);
        const d = ir * bedCols + (ic + 1);
        bedIdxList.push(a, b, d, b, c, d);
      }
    }
    const bedGeo = new THREE.BufferGeometry();
    bedGeo.setAttribute('position', new THREE.BufferAttribute(bedPos, 3));
    bedGeo.setAttribute('uv', new THREE.BufferAttribute(bedUvs, 2));
    bedGeo.setAttribute('uv1', new THREE.BufferAttribute(bedUvs.slice(), 2));
    bedGeo.setAttribute('color', new THREE.BufferAttribute(bedColors, 3));
    bedGeo.setAttribute('aBedWaterY', new THREE.BufferAttribute(bedWaterY, 1));
    bedGeo.setAttribute('aBedBankMix', new THREE.BufferAttribute(bedBankMix, 1));
    bedGeo.setIndex(bedIdxList);
    bedGeo.computeVertexNormals();
    const bedMesh = new THREE.Mesh(bedGeo, meltBedMat);
    bedMesh.receiveShadow = true;
    bedMesh.userData.nonCollidable = true;
    bedMesh.userData.isMeltBed = true;
    headGroup.add(bedMesh);

    // 2) Single unified water surface per branch (tucked cleanly into rising banks + curved spine hand-off!)
    const crossSegs = 14;
    const cols = crossSegs + 1;
    const positions = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const halfWidths = new Float32Array(rows * cols);
    const endFades = new Float32Array(rows * cols);
    const bedDepths = new Float32Array(rows * cols);
    const flowDirs = new Float32Array(rows * cols * 2);
    const indices: number[] = [];

    const arcLen = new Float32Array(rows);
    for (let ir = 1; ir < rows; ir++) {
      arcLen[ir] =
        arcLen[ir - 1] +
        Math.hypot(rowData[ir].px - rowData[ir - 1].px, rowData[ir].pz - rowData[ir - 1].pz);
    }

    const featherStart = 0.045;
    for (let ir = 0; ir < rows; ir++) {
      const { px, pz, sideX, sideZ, flowX, flowZ, hw, wy, u: uAlong } = rowData[ir];
      const meshHW = hw * 1.26;
      const bedSpan = Math.max(hw * 2.85, hw + 3.85);
      const startAlpha = THREE.MathUtils.smoothstep(uAlong, 0.0, featherStart);
      let rowEndAlpha = 1.0;
      if (isMainSpine && pz >= -412.2) {
        rowEndAlpha = 1.0 - THREE.MathUtils.smoothstep(pz, -412.0, -405.8);
      }
      const baseRowFade = startAlpha * rowEndAlpha;

      for (let ic = 0; ic < cols; ic++) {
        const u = ic / crossSegs;
        const offNorm = (u - 0.5) * 2.0;
        const offset = offNorm * meshHW;
        const wx = px + sideX * offset;
        const wz = pz + sideZ * offset;
        const tY = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, wx, wz) : groundHeightAt(wx, wz, { includeBridges: false });
        const { y: exactBedY } = evalMeltBedElevation(
          branch.id,
          wx,
          wz,
          Math.abs(offset),
          bedSpan,
          hw,
          wy,
          tY,
          uAlong,
          isMainSpine,
          flowX,
          flowZ,
        );

        let vertFade = baseRowFade;
        if (!isMainSpine && uAlong > 0.65) {
          const spInfo = getBranchPolylineEdgeDist(spineProfile, wx, wz);
          if (spInfo.edgeDist < 0.16) {
            vertFade *= THREE.MathUtils.smoothstep(spInfo.edgeDist, -0.18, 0.16);
          }
        } else if (isMainSpine && Math.abs(offset) > hw - 0.15) {
          const otherEdge = getOtherBranchEdgeDist(branch.id, wx, wz);
          if (otherEdge < 0.25) {
            const crossAlpha = 1.0 - THREE.MathUtils.smoothstep(Math.abs(offset), hw - 0.12, hw + 0.16);
            const jProx = 1.0 - THREE.MathUtils.smoothstep(otherEdge, -0.15, 0.25);
            vertFade *= THREE.MathUtils.lerp(1.0, crossAlpha, jProx);
          }
        }

        const vIdx = ir * cols + ic;
        positions[vIdx * 3] = wx;
        positions[vIdx * 3 + 1] = wy;
        positions[vIdx * 3 + 2] = wz;
        uvs[vIdx * 2] = u;
        uvs[vIdx * 2 + 1] = arcLen[ir] * 0.42;
        halfWidths[vIdx] = hw;
        endFades[vIdx] = vertFade;
        bedDepths[vIdx] = wy - exactBedY;
        flowDirs[vIdx * 2] = flowX;
        flowDirs[vIdx * 2 + 1] = flowZ;
      }

      // 3) Ground submerged cobbles, bank armor rocks, moss, sedge & riffle wakes strictly onto exact `evalMeltBedElevation`!
      cobbleAttempt++;
      const streamYaw = Math.atan2(sideZ, sideX) + Math.PI * 0.5;
      for (const side of [-1, 1] as const) {
        // Dense wet waterline stones hugging the rising embankment right at water level
        const bankJitter = 0.96 + ((cobbleAttempt * 7 + (side > 0 ? 3 : 0)) % 7) * 0.08;
        const bankOff = hw * bankJitter;
        const pxB = px + sideX * side * bankOff;
        const pzB = pz + sideZ * side * bankOff;
        if (getOtherBranchEdgeDist(branch.id, pxB, pzB) > 0.15) {
          const tYB = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, pxB, pzB) : groundHeightAt(pxB, pzB, { includeBridges: false });
          const { y: bankBedY } = evalMeltBedElevation(branch.id, pxB, pzB, bankOff, bedSpan, hw, wy, tYB, uAlong, isMainSpine, flowX, flowZ);
          const sc = 0.13 + (cobbleAttempt % 5) * 0.042;
          streamCobbles.push({
            x: pxB,
            y: bankBedY - sc * 0.14,
            z: pzB,
            sx: sc * (1.22 + (cobbleAttempt % 3) * 0.22),
            sy: sc * 0.48,
            sz: sc * (0.96 + ((cobbleAttempt + 1) % 3) * 0.18),
            ry: (cobbleAttempt * 1.63 + side) % (Math.PI * 2),
            tone: 0.68 + (cobbleAttempt % 6) * 0.05,
          });
        }

        // Secondary outer bank cobbles framing the upper stone shoulder
        if (ir % 2 === 0) {
          const outerFrac = 1.28 + ((cobbleAttempt * 3 + (side > 0 ? 1 : 2)) % 5) * 0.12;
          const outerOff = hw * outerFrac;
          const ox = px + sideX * side * outerOff;
          const oz = pz + sideZ * side * outerOff;
          if (getOtherBranchEdgeDist(branch.id, ox, oz) > 0.28) {
            const tYO = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, ox, oz) : groundHeightAt(ox, oz, { includeBridges: false });
            const { y: outBedY } = evalMeltBedElevation(branch.id, ox, oz, outerOff, bedSpan, hw, wy, tYO, uAlong, isMainSpine, flowX, flowZ);
            const scOut = 0.11 + ((cobbleAttempt + 2) % 4) * 0.042;
            streamCobbles.push({
              x: ox,
              y: outBedY - scOut * 0.16,
              z: oz,
              sx: scOut * 1.32,
              sy: scOut * 0.45,
              sz: scOut * 1.02,
              ry: (cobbleAttempt * 2.41 + side) % (Math.PI * 2),
              tone: 0.74 + ((cobbleAttempt + 1) % 5) * 0.05,
            });
          }
        }

        // Dense submerged pebbles resting directly on the curved stone floor under crystal-clear water
        const innerFrac = 0.12 + ((cobbleAttempt * 5 + (side > 0 ? 2 : 0)) % 7) * 0.10;
        const innerOff = hw * innerFrac;
        const ix = px + sideX * side * innerOff;
        const iz = pz + sideZ * side * innerOff;
        const tYI = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, ix, iz) : groundHeightAt(ix, iz, { includeBridges: false });
        const { y: subBedY } = evalMeltBedElevation(branch.id, ix, iz, innerOff, bedSpan, hw, wy, tYI, uAlong, isMainSpine, flowX, flowZ);
        const scIn = 0.09 + ((cobbleAttempt + (side > 0 ? 1 : 0)) % 4) * 0.036;
        streamCobbles.push({
          x: ix,
          y: Math.min(wy - scIn * 0.35, subBedY - scIn * 0.10),
          z: iz,
          sx: scIn * 1.28,
          sy: scIn * 0.42,
          sz: scIn * 1.04,
          ry: (cobbleAttempt * 2.17 + side) % (Math.PI * 2),
          tone: 0.70 + (cobbleAttempt % 4) * 0.06,
        });

        // Subalpine moss cushions & curved alpine sedge clumps rooted firmly on the outer embankment
        if (ir % 3 === (side > 0 ? 1 : 2)) {
          const bankOff = hw * (1.38 + ((cobbleAttempt * 3) % 5) * 0.14);
          const mx = px + sideX * side * bankOff;
          const mz = pz + sideZ * side * bankOff;
          if (getOtherBranchEdgeDist(branch.id, mx, mz) > 0.38) {
            const tYM = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, mx, mz) : groundHeightAt(mx, mz, { includeBridges: false });
            const { y: mossBedY } = evalMeltBedElevation(branch.id, mx, mz, bankOff, bedSpan, hw, wy, tYM, uAlong, isMainSpine, flowX, flowZ);
            alpineMossSpots.push({
              x: mx,
              y: mossBedY - 0.015,
              z: mz,
              sx: 0.34 + (cobbleAttempt % 4) * 0.11,
              sy: 0.11 + (cobbleAttempt % 3) * 0.035,
              sz: 0.30 + ((cobbleAttempt + 1) % 4) * 0.10,
              ry: cobbleAttempt * 0.85,
              tone: 0.76 + (cobbleAttempt % 4) * 0.07,
            });
            alpineSedgeSpots.push({
              x: mx + Math.sin(cobbleAttempt) * 0.22,
              y: mossBedY - 0.01,
              z: mz + Math.cos(cobbleAttempt) * 0.22,
              scale: 0.34 + (cobbleAttempt % 4) * 0.08,
              ry: (cobbleAttempt * 1.9) % (Math.PI * 2),
            });
          }
        }
      }

      // Emergent shallow-water riffle stones with organic frothy V-wakes
      if (ir % 9 === 4 && hw >= 0.54 && riffleFoamSpots.length < 56) {
        const latOff = ((cobbleAttempt % 3) - 1) * hw * 0.32;
        const rx = px + sideX * latOff;
        const rz = pz + sideZ * latOff;
        const tYR = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, rx, rz) : groundHeightAt(rx, rz, { includeBridges: false });
        const { y: rifBedY } = evalMeltBedElevation(branch.id, rx, rz, Math.abs(latOff), bedSpan, hw, wy, tYR, uAlong, isMainSpine, flowX, flowZ);
        const sc = 0.24 + (cobbleAttempt % 3) * 0.07;
        streamCobbles.push({
          x: rx,
          y: Math.max(rifBedY - sc * 0.10, wy - sc * 0.22),
          z: rz,
          sx: sc * 1.25,
          sy: sc * 0.54,
          sz: sc * 1.05,
          ry: cobbleAttempt * 0.91,
          tone: 0.68,
        });
        riffleFoamSpots.push({
          x: rx,
          y: wy + 0.010,
          z: rz,
          radius: sc * 1.22,
          yaw: streamYaw,
          phase: cobbleAttempt * 0.71,
        });
      }
    }
    for (let ir = 0; ir < rows - 1; ir++) {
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
    streamGeo.setAttribute('aFlowDir', new THREE.BufferAttribute(flowDirs, 2));
    streamGeo.setIndex(indices);
    streamGeo.computeVertexNormals();

    const streamMesh = new THREE.Mesh(streamGeo, meltStreamSurfaceMat);
    streamMesh.receiveShadow = true;
    streamMesh.userData.nonCollidable = true;
    streamMesh.userData.isMeltStream = true;
    headGroup.add(streamMesh);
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
    ...streamCobbles,
  ];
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
    const warmShift = (idx % 3 === 0 ? 1.06 : idx % 3 === 1 ? 0.96 : 1.0);
    _color.setRGB(mc.tone * warmShift, mc.tone * 0.98, mc.tone * (idx % 3 === 0 ? 0.92 : 1.02));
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

  // 6. Hyper-Detailed Sculpted Botanical Cattails (Typha), V-Keeled Reeds & Male Pollen Spikes
  const reedPositions: number[] = [];
  const reedNormals: number[] = [];
  const reedTips: number[] = [];
  const reedPartKind: number[] = []; // 0=green blade, 0.35=dry ochre blade, 1=velvet cattail head, 2=stem/sheath, 3=male pollen spike, 4=seed down fuzz
  const reedVars: number[] = [];

  const pushKeeledBlade = (
    xOff: number,
    zOff: number,
    yaw: number,
    archSpan: number,
    height: number,
    baseWidth: number,
    twistAng: number,
    keelDepth: number,
    kind: number,
    toneVar: number,
    kinkAt = 0,
  ) => {
    const segsY = 9;
    const rows: Array<{
      lx: number;
      ly: number;
      lz: number;
      mx: number;
      my: number;
      mz: number;
      rx: number;
      ry: number;
      rz: number;
      nxL: number;
      nyL: number;
      nzL: number;
      nxR: number;
      nyR: number;
      nzR: number;
      t: number;
    }> = [];

    for (let s = 0; s <= segsY; s++) {
      const t = s / segsY;
      // Graceful botanical arch with optional natural dry wind-kink crease
      let py = t * height;
      let bend = Math.pow(t, 1.85) * archSpan;
      if (kinkAt > 0 && t > kinkAt) {
        const kt = (t - kinkAt) / (1 - kinkAt);
        py -= kt * kt * height * 0.28;
        bend += kt * archSpan * 0.65;
      }
      // Strap silhouette swells subtly above clasping sheath then tapers smoothly to a fine hair point
      const env = t < 0.16
        ? THREE.MathUtils.lerp(0.62, 1.0, t / 0.16)
        : Math.pow(Math.max(0, 1 - (t - 0.16) / 0.84), 0.72);
      const w = baseWidth * env * (s === segsY ? 0.03 : 1.0);
      const kDepth = keelDepth * (1 - t * 0.75);
      const curYaw = yaw + Math.sin(t * Math.PI) * twistAng;
      const cosY = Math.cos(curYaw);
      const sinY = Math.sin(curYaw);

      const cx = xOff - bend * sinY;
      const cz = zOff + bend * cosY;

      const lx = cx + (-w * 0.5) * cosY - kDepth * sinY;
      const lz = cz + (-w * 0.5) * sinY + kDepth * cosY;
      const mx = cx;
      const mz = cz;
      const rx = cx + (w * 0.5) * cosY - kDepth * sinY;
      const rz = cz + (w * 0.5) * sinY + kDepth * cosY;

      // Angled crease normals across left and right V-keel blade halves
      const nLx = -cosY * 0.48 + sinY * 0.36;
      const nLz = -sinY * 0.48 - cosY * 0.36;
      const nLy = 0.80;
      const invL = 1 / Math.hypot(nLx, nLy, nLz);

      const nRx = cosY * 0.48 + sinY * 0.36;
      const nRz = sinY * 0.48 - cosY * 0.36;
      const nRy = 0.80;
      const invR = 1 / Math.hypot(nRx, nRy, nRz);

      rows.push({
        lx,
        ly: py,
        lz,
        mx,
        my: py,
        mz,
        rx,
        ry: py,
        rz,
        nxL: nLx * invL,
        nyL: nLy * invL,
        nzL: nLz * invL,
        nxR: nRx * invR,
        nyR: nRy * invR,
        nzR: nRz * invR,
        t,
      });
    }

    for (let s = 0; s < segsY; s++) {
      const A = rows[s];
      const B = rows[s + 1];
      // Left half: (A.left, A.mid, B.left) + (A.mid, B.mid, B.left)
      reedPositions.push(A.lx, A.ly, A.lz, A.mx, A.my, A.mz, B.lx, B.ly, B.lz);
      reedNormals.push(A.nxL, A.nyL, A.nzL, A.nxL, A.nyL, A.nzL, B.nxL, B.nyL, B.nzL);
      reedTips.push(A.t, A.t, B.t);
      reedPartKind.push(kind, kind, kind);
      reedVars.push(toneVar, toneVar, toneVar);

      reedPositions.push(A.mx, A.my, A.mz, B.mx, B.my, B.mz, B.lx, B.ly, B.lz);
      reedNormals.push(A.nxL, A.nyL, A.nzL, B.nxL, B.nyL, B.nzL, B.nxL, B.nyL, B.nzL);
      reedTips.push(A.t, B.t, B.t);
      reedPartKind.push(kind, kind, kind);
      reedVars.push(toneVar, toneVar, toneVar);

      // Right half: (A.mid, A.right, B.mid) + (A.right, B.right, B.mid)
      reedPositions.push(A.mx, A.my, A.mz, A.rx, A.ry, A.rz, B.mx, B.my, B.mz);
      reedNormals.push(A.nxR, A.nyR, A.nzR, A.nxR, A.nyR, A.nzR, B.nxR, B.nyR, B.nzR);
      reedTips.push(A.t, A.t, B.t);
      reedPartKind.push(kind, kind, kind);
      reedVars.push(toneVar, toneVar, toneVar);

      reedPositions.push(A.rx, A.ry, A.rz, B.rx, B.ry, B.rz, B.mx, B.my, B.mz);
      reedNormals.push(A.nxR, A.nyR, A.nzR, B.nxR, B.nyR, B.nzR, B.nxR, B.nyR, B.nzR);
      reedTips.push(A.t, B.t, B.t);
      reedPartKind.push(kind, kind, kind);
      reedVars.push(toneVar, toneVar, toneVar);
    }
  };

  const pushReedSplineTube = (
    pts: Array<[number, number, number, number]>, // [x, y, z, radius]
    radialSegs: number,
    kind: number,
    toneVar: number,
    heightNorm: number,
    velvetRipple = 0,
  ) => {
    const ringVerts: Array<{ px: number; py: number; pz: number; nx: number; ny: number; nz: number; t: number }>[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [cx, cy, cz, r] = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const tx = next[0] - prev[0];
      const ty = next[1] - prev[1];
      const tz = next[2] - prev[2];
      const tLen = Math.hypot(tx, ty, tz) || 1;
      const tanX = tx / tLen;
      const tanY = ty / tLen;
      const tanZ = tz / tLen;
      // Compute tangent-orthogonal basis using reference X or Z
      let ux = 1, uy = 0, uz = 0;
      if (Math.abs(tanX) > 0.9) { ux = 0; uy = 0; uz = 1; }
      const bx = tanY * uz - tanZ * uy;
      const by = tanZ * ux - tanX * uz;
      const bz = tanX * uy - tanY * ux;
      const bLen = Math.hypot(bx, by, bz) || 1;
      const n1x = bx / bLen, n1y = by / bLen, n1z = bz / bLen;
      const n2x = tanY * n1z - tanZ * n1y;
      const n2y = tanZ * n1x - tanX * n1z;
      const n2z = tanX * n1y - tanY * n1x;

      const t = i / (pts.length - 1);
      const ring: typeof ringVerts[number] = [];
      for (let j = 0; j <= radialSegs; j++) {
        const ang = (j / radialSegs) * Math.PI * 2;
        const micro = velvetRipple > 0
          ? 1 + velvetRipple * (Math.sin(ang * 7 + i * 2.3) * 0.55 + Math.cos(ang * 11 - i * 3.1) * 0.45)
          : 1;
        const rr = r * micro;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const dx = n1x * ca + n2x * sa;
        const dy = n1y * ca + n2y * sa;
        const dz = n1z * ca + n2z * sa;
        ring.push({
          px: cx + dx * rr,
          py: cy + dy * rr,
          pz: cz + dz * rr,
          nx: dx,
          ny: dy,
          nz: dz,
          t: THREE.MathUtils.clamp(cy / heightNorm, 0, 1),
        });
      }
      ringVerts.push(ring);
    }

    for (let i = 0; i < ringVerts.length - 1; i++) {
      const r0 = ringVerts[i];
      const r1 = ringVerts[i + 1];
      for (let j = 0; j < radialSegs; j++) {
        const a = r0[j];
        const b = r0[j + 1];
        const c = r1[j];
        const d = r1[j + 1];
        reedPositions.push(a.px, a.py, a.pz, b.px, b.py, b.pz, c.px, c.py, c.pz);
        reedNormals.push(a.nx, a.ny, a.nz, b.nx, b.ny, b.nz, c.nx, c.ny, c.nz);
        reedTips.push(a.t, b.t, c.t);
        reedPartKind.push(kind, kind, kind);
        reedVars.push(toneVar, toneVar, toneVar);

        reedPositions.push(b.px, b.py, b.pz, d.px, d.py, d.pz, c.px, c.py, c.pz);
        reedNormals.push(b.nx, b.ny, b.nz, d.nx, d.ny, d.nz, c.nx, c.ny, c.nz);
        reedTips.push(b.t, d.t, c.t);
        reedPartKind.push(kind, kind, kind);
        reedVars.push(toneVar, toneVar, toneVar);
      }
    }
  };

  // Helper building one complete curved Typha cattail stalk: clasping sheath -> node -> curved stem -> velvety flower head -> bare gap -> slender tapered male pollen spike!
  const pushBotanicalCattailStalk = (
    ox: number,
    oz: number,
    leanX: number,
    leanZ: number,
    stemH: number,
    headStart: number,
    headEnd: number,
    headRadius: number,
    sheathEnd: number,
    spikeLen: number,
    toneVar: number,
    withSeedBurst: boolean,
  ) => {
    const evalPos = (y: number): [number, number, number] => {
      const t = THREE.MathUtils.clamp(y / (stemH + spikeLen), 0, 1);
      const curve = t * t * 0.82 + Math.sin(t * Math.PI) * 0.18;
      return [ox + leanX * curve, y, oz + leanZ * curve];
    };

    // 1. Flared clasping lower leaf sheath collar wrapping around base of stem
    const sheathPts: Array<[number, number, number, number]> = [];
    for (let i = 0; i <= 5; i++) {
      const f = i / 5;
      const y = f * sheathEnd;
      const [px, py, pz] = evalPos(y);
      const r = f < 0.85 ? THREE.MathUtils.lerp(0.017, 0.0125, f) : 0.0155;
      sheathPts.push([px, py, pz, r]);
    }
    pushReedSplineTube(sheathPts, 8, 2.0, toneVar * 0.85, stemH + spikeLen);

    // 2. Smooth tapering botanical culm up through the flower gap
    const stemPts: Array<[number, number, number, number]> = [];
    const stemSteps = 9;
    const stemTop = headEnd + 0.025;
    for (let i = 0; i <= stemSteps; i++) {
      const f = i / stemSteps;
      const y = THREE.MathUtils.lerp(sheathEnd * 0.88, stemTop, f);
      const [px, py, pz] = evalPos(y);
      const r = THREE.MathUtils.lerp(0.0115, 0.0046, f);
      stemPts.push([px, py, pz, r]);
    }
    pushReedSplineTube(stemPts, 8, 2.0, toneVar, stemH + spikeLen);

    // 3. Tactile sculpted velvety cattail head (12 axial segments x 12 radial facets, subtly organic profile)
    const headPts: Array<[number, number, number, number]> = [];
    const headSteps = 12;
    for (let i = 0; i <= headSteps; i++) {
      const f = i / headSteps;
      const y = THREE.MathUtils.lerp(headStart, headEnd, f);
      const [px, py, pz] = evalPos(y);
      const shoulder = Math.sin(Math.pow(f, 0.72) * Math.PI);
      const r = 0.0048 + headRadius * Math.pow(Math.max(0, shoulder), 0.42);
      headPts.push([px, py, pz, r]);
    }
    pushReedSplineTube(headPts, 12, 1.0, toneVar, stemH + spikeLen, 0.045);

    // Optional bursting downy pappus fluff tufts at upper shoulder of mature head
    if (withSeedBurst) {
      for (let b = 0; b < 4; b++) {
        const bY = THREE.MathUtils.lerp(headEnd - 0.045, headEnd - 0.01, b / 3);
        const [bx, by, bz] = evalPos(bY);
        const ang = b * 1.65 + 0.4;
        const rOut = headRadius * 0.92;
        const fluffPts: Array<[number, number, number, number]> = [
          [bx + Math.cos(ang) * rOut * 0.45, by, bz + Math.sin(ang) * rOut * 0.45, 0.006],
          [bx + Math.cos(ang) * rOut * 1.15, by + 0.012, bz + Math.sin(ang) * rOut * 1.15, 0.015],
          [bx + Math.cos(ang) * rOut * 1.45, by + 0.025, bz + Math.sin(ang) * rOut * 1.45, 0.003],
        ];
        pushReedSplineTube(fluffPts, 6, 4.0, toneVar, stemH + spikeLen, 0.14);
      }
    }

    // 4. Slender pointed dry pale-tan male staminate pollen spike extending ABOVE the velvet head
    const malePts: Array<[number, number, number, number]> = [];
    const maleStart = headEnd + 0.018;
    for (let i = 0; i <= 6; i++) {
      const f = i / 6;
      const y = maleStart + f * spikeLen;
      const [px, py, pz] = evalPos(y);
      // Slight graceful wind-curl at the tip of the withered male pollen spike
      const curl = f * f * 0.028;
      const r = f === 6 ? 0.0007 : 0.0052 * (1 - f * 0.78) * Math.sin(Math.max(0.08, 1 - f * 0.85) * Math.PI * 0.5);
      malePts.push([px + curl, py, pz - curl * 0.4, r]);
    }
    pushReedSplineTube(malePts, 6, 3.0, toneVar, stemH + spikeLen, 0.05);
  };

  // Rich 13-blade V-keeled radiating marsh sedge/cattail foliage + 2 full botanical cattail stalks + 1 young shoot
  const reedBladeSpecs: Array<[number, number, number, number, number, number, number, number, number, number, number]> = [
    // [xOff, zOff, yaw, archSpan, height, baseW, twist, keel, kind, toneVar, kinkAt]
    [0.00, 0.01, 0.18, 0.28, 1.32, 0.044, 0.24, 0.011, 0.0, 0.12, 0],
    [0.05, -0.04, 1.05, 0.34, 1.18, 0.042, -0.22, 0.010, 0.0, 0.35, 0],
    [-0.06, 0.03, 2.02, 0.32, 1.24, 0.043, 0.20, 0.011, 0.0, 0.55, 0],
    [-0.04, -0.06, 3.05, 0.29, 1.06, 0.039, -0.18, 0.009, 0.0, 0.24, 0],
    [0.06, 0.05, 4.02, 0.36, 1.12, 0.041, 0.26, 0.010, 0.0, 0.72, 0],
    [0.01, 0.07, 4.92, 0.26, 0.96, 0.037, -0.16, 0.009, 0.0, 0.44, 0],
    [-0.07, -0.02, 5.68, 0.28, 0.90, 0.035, 0.19, 0.008, 0.0, 0.63, 0],
    [0.08, -0.01, 0.62, 0.25, 0.84, 0.034, -0.21, 0.008, 0.0, 0.81, 0],
    // 2 bent/kinked drying golden-straw blades for natural marsh realism
    [-0.03, 0.06, 2.52, 0.22, 1.02, 0.036, 0.15, 0.009, 0.35, 0.90, 0.54],
    [0.04, -0.07, 4.48, 0.20, 0.86, 0.033, -0.14, 0.008, 0.35, 0.95, 0.58],
    // 3 short compact dark-green basal shoots hugging the root collar
    [0.03, 0.03, 1.55, 0.16, 0.58, 0.030, 0.10, 0.007, 0.0, 0.05, 0],
    [-0.05, 0.01, 3.58, 0.17, 0.52, 0.028, -0.12, 0.007, 0.0, 0.18, 0],
    [0.00, -0.05, 5.25, 0.15, 0.46, 0.027, 0.11, 0.006, 0.0, 0.10, 0],
  ];
  for (const bs of reedBladeSpecs) {
    pushKeeledBlade(...bs);
  }

  // Tall mature cattail with subtle cream seed-down fuzz collar + slender pale male pollen spike
  pushBotanicalCattailStalk(0.02, 0.02, 0.05, -0.03, 1.24, 0.98, 1.20, 0.026, 0.48, 0.145, 0.25, true);
  // Secondary medium russet cattail angled gently the opposite direction
  pushBotanicalCattailStalk(-0.04, -0.03, -0.06, 0.04, 1.06, 0.85, 1.03, 0.022, 0.42, 0.125, 0.72, false);
  // Young slender rolled foliage shoot rising between the two cattails
  pushReedSplineTube(
    [
      [0.00, 0.0, -0.01, 0.009],
      [-0.01, 0.32, 0.00, 0.007],
      [-0.02, 0.64, 0.02, 0.004],
      [-0.03, 0.88, 0.04, 0.0008],
    ],
    6,
    2.0,
    0.15,
    1.38,
  );

  const reedClusterGeo = new THREE.BufferGeometry();
  reedClusterGeo.setAttribute('position', new THREE.Float32BufferAttribute(reedPositions, 3));
  reedClusterGeo.setAttribute('normal', new THREE.Float32BufferAttribute(reedNormals, 3));
  reedClusterGeo.setAttribute('aReedTip', new THREE.Float32BufferAttribute(reedTips, 1));
  reedClusterGeo.setAttribute('aCattail', new THREE.Float32BufferAttribute(reedPartKind, 1));
  reedClusterGeo.setAttribute('aBladeVar', new THREE.Float32BufferAttribute(reedVars, 1));

  const reedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.70,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  reedMat.customProgramCacheKey = () => 'river-riparian-reeds-v3';
  reedMat.onBeforeCompile = (shader) => {
    shader.uniforms.uReedTime = uTime;
    shader.uniforms.uSunDir = WORLD_HAZE_UNIFORMS.uSunDir;
    shader.vertexShader = `
      attribute float aReedTip;
      attribute float aCattail;
      attribute float aBladeVar;
      uniform float uReedTime;
      varying float vReedTip;
      varying float vIsCattail;
      varying float vBladeVar;
      varying vec3 vReedLocalPos;
      varying vec3 vReedWorldPos;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vReedTip = aReedTip;
       vIsCattail = aCattail;
       vBladeVar = aBladeVar;
       vReedLocalPos = position;
       vec4 rOrig = vec4(0.0, 0.0, 0.0, 1.0);
       #ifdef USE_INSTANCING
         rOrig = instanceMatrix * rOrig;
       #endif
       float windPhase = uReedTime * 1.95 + rOrig.x * 0.34 + rOrig.z * 0.27;
       float gust = sin(windPhase) * 0.12 + cos(windPhase * 1.65 + rOrig.z * 0.4) * 0.04;
       float swayZ = cos(windPhase * 0.82) * 0.07;
       float tipBend = aReedTip * aReedTip;
       transformed.x += gust * tipBend;
       transformed.z += swayZ * tipBend;
       vec4 rwVert = vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         rwVert = instanceMatrix * rwVert;
       #endif
       vReedWorldPos = (modelMatrix * rwVert).xyz;`,
    );
    shader.fragmentShader = `
      uniform vec3 uSunDir;
      varying float vReedTip;
      varying float vIsCattail;
      varying float vBladeVar;
      varying vec3 vReedLocalPos;
      varying vec3 vReedWorldPos;

      float rdHash(vec3 p) {
        p = fract(p * vec3(127.1, 311.7, 74.7));
        p += dot(p, p + 31.32);
        return fract(p.x * p.y * p.z);
      }
      float rdNoise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(rdHash(i), rdHash(i + vec3(1,0,0)), u.x),
              mix(rdHash(i + vec3(0,1,0)), rdHash(i + vec3(1,1,0)), u.x), u.y),
          mix(mix(rdHash(i + vec3(0,0,1)), rdHash(i + vec3(1,0,1)), u.x),
              mix(rdHash(i + vec3(0,1,1)), rdHash(i + vec3(1,1,1)), u.x), u.y),
          u.z
        );
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 rView = normalize(cameraPosition - vReedWorldPos);
         vec3 rSun = normalize(uSunDir);
         if (vIsCattail > 3.5) {
           // Bursting creamy downy cattail seed-fluff pappus
           float fluffGrain = rdNoise(vReedLocalPos * 260.0);
           diffuseColor.rgb = mix(vec3(0.78, 0.72, 0.60), vec3(0.95, 0.91, 0.82), fluffGrain);
         } else if (vIsCattail > 2.5) {
           // Withered pale golden-tan male staminate pollen spike above cattail head
           float spikeGrain = rdNoise(vReedLocalPos * 190.0);
           diffuseColor.rgb = mix(vec3(0.56, 0.44, 0.24), vec3(0.74, 0.62, 0.38), spikeGrain * 0.75 + vReedTip * 0.25);
         } else if (vIsCattail > 1.5) {
           // Smooth ribbed green cattail culm + clasping olive leaf sheath
           float culmVein = sin((vReedLocalPos.x + vReedLocalPos.z) * 260.0) * 0.04;
           vec3 baseSheath = vec3(0.18, 0.30, 0.12);
           vec3 upperStem = vec3(0.36, 0.50, 0.20);
           diffuseColor.rgb *= mix(baseSheath, upperStem, smoothstep(0.06, 0.65, vReedTip)) + culmVein;
         } else if (vIsCattail > 0.75) {
           // Fine velvety espresso-cinnamon cattail flower spike + warm backlit fuzz rim
           float fuzzCoarse = rdNoise(vReedLocalPos * 165.0);
           float fuzzFine = rdNoise(vReedLocalPos * 390.0);
           float seam = smoothstep(0.35, 0.78, fuzzCoarse * 0.6 + fuzzFine * 0.4);
           vec3 umberBase = mix(vec3(0.19, 0.09, 0.04), vec3(0.28, 0.14, 0.07), vBladeVar);
           vec3 cinnamonVelvet = mix(vec3(0.36, 0.19, 0.09), vec3(0.46, 0.26, 0.13), vBladeVar);
           vec3 headCol = mix(umberBase, cinnamonVelvet, seam * 0.8 + (vReedTip - 0.6) * 0.4);
           float velRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), rView)), 0.0, 1.0), 2.1);
           headCol += vec3(0.28, 0.20, 0.11) * velRim * 0.62;
           diffuseColor.rgb = headCol;
         } else if (vIsCattail > 0.2) {
           // Dried bent golden-ochre marsh sedge blade
           float bladeRib = sin((vReedLocalPos.x * 180.0 - vReedLocalPos.z * 140.0)) * 0.04;
           vec3 dryRoot = vec3(0.34, 0.31, 0.15);
           vec3 dryTip = vec3(0.68, 0.57, 0.28);
           diffuseColor.rgb *= mix(dryRoot, dryTip, smoothstep(0.08, 0.92, vReedTip)) + bladeRib;
         } else {
           // Parallel-veined V-keeled marsh green blade with shaded damp collar & sunlit golden tips
           float bladeRib = sin((vReedLocalPos.x * 210.0 + vReedLocalPos.z * 170.0)) * 0.035;
           vec3 rootCol = vec3(0.14, 0.27, 0.09);
           vec3 midCol = mix(vec3(0.25, 0.44, 0.15), vec3(0.34, 0.50, 0.18), vBladeVar);
           vec3 tipCol = mix(vec3(0.46, 0.56, 0.22), vec3(0.62, 0.58, 0.25), vBladeVar);
           vec3 gCol = mix(rootCol, midCol, smoothstep(0.0, 0.52, vReedTip));
           gCol = mix(gCol, tipCol, smoothstep(0.55, 1.0, vReedTip));
           float leafSSS = pow(clamp(dot(rView, -rSun), 0.0, 1.0), 2.5) * smoothstep(0.2, 0.9, vReedTip);
           diffuseColor.rgb = diffuseColor.rgb * (gCol + bladeRib) + vec3(0.14, 0.17, 0.05) * leafSSS * 0.55;
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         if (vIsCattail > 0.75 && vIsCattail < 1.5) {
           roughnessFactor = 0.96;
         } else if (vIsCattail < 0.25) {
           roughnessFactor = mix(0.66, 0.54, vReedTip);
         }`,
      );
  };

  // Push reeds & irises cleanly out of solid boulder crowns so plants root organically in wet crevices beside stones
  const reedSpots: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
  for (let i = 0; i < 640; i++) {
    const z = -402 + i * 1.62 + Math.sin(i * 4.7) * 0.58;
    if (z >= 224 && z <= 376) continue;
    if (isNearAnyRiverCrossing(z, 7.6, 3.2)) continue;
    const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
    const hw = getRiverHalfWidthAt(z, side);
    let x = getRiverCenterX(z) + side * (hw - 0.05 + ((i * 11) % 8) * 0.19);
    let rz = z;
    for (let bi = 0; bi < bankBoulders.length; bi++) {
      const bb = bankBoulders[bi];
      if (Math.abs(bb.z - rz) > 2.2) continue;
      const dx = x - bb.x;
      const dz = rz - bb.z;
      const minClear = bb.sx * 0.82 + 0.18;
      const d = Math.hypot(dx, dz);
      if (d < minClear) {
        const inv = d > 0.01 ? 1 / d : 1;
        const pushX = d > 0.01 ? dx * inv : side * 0.8;
        const pushZ = d > 0.01 ? dz * inv : 0.6;
        x = bb.x + pushX * (minClear + 0.08);
        rz = bb.z + pushZ * (minClear + 0.08);
      }
    }
    const gy = sampleRiverBedOrTerrainY(x, rz, 0.25);
    if (gy < -0.46 || gy > 0.34) continue;
    reedSpots.push({
      x,
      y: gy - 0.08,
      z: rz,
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

  // 6b. Sculpted 3D Himalayan Marsh Iris (Ensiform Green Leaf Fans, Bank Fern Fronds & Multi-Petal Blooms)
  const toNonIndexed = (g: THREE.BufferGeometry): THREE.BufferGeometry => (g.index ? g.toNonIndexed() : g.clone());
  const irisFolPos: number[] = [];
  const irisFolNorm: number[] = [];
  const irisFolCol: number[] = [];
  const irisFolTip: number[] = [];

  const irisBloomPos: number[] = [];
  const irisBloomNorm: number[] = [];
  const irisBloomCol: number[] = [];
  const irisBloomTip: number[] = [];

  const pushVCBlade = (
    destPos: number[],
    destNorm: number[],
    destCol: number[],
    destTip: number[],
    ox: number,
    oy: number,
    oz: number,
    yaw: number,
    archSpan: number,
    height: number,
    baseWidth: number,
    keelDepth: number,
    cRoot: [number, number, number],
    cMid: [number, number, number],
    cTip: [number, number, number],
    tipNormDiv: number,
    segs = 7,
  ) => {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const rows: Array<{
      lx: number; ly: number; lz: number;
      mx: number; my: number; mz: number;
      rx: number; ry: number; rz: number;
      nxL: number; nyL: number; nzL: number;
      nxR: number; nyR: number; nzR: number;
      r: number; g: number; b: number;
      tipW: number;
    }> = [];

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const py = oy + t * height;
      const bend = Math.pow(t, 1.72) * archSpan;
      const env = t < 0.18
        ? THREE.MathUtils.lerp(0.55, 1.0, t / 0.18)
        : Math.pow(Math.max(0, 1 - (t - 0.18) / 0.82), 0.65);
      const w = baseWidth * env * (s === segs ? 0.03 : 1.0);
      const kD = keelDepth * (1 - t * 0.7);
      const cx = ox - bend * sinY;
      const cz = oz + bend * cosY;

      const lx = cx + (-w * 0.5) * cosY - kD * sinY;
      const lz = cz + (-w * 0.5) * sinY + kD * cosY;
      const rx = cx + (w * 0.5) * cosY - kD * sinY;
      const rz = cz + (w * 0.5) * sinY + kD * cosY;

      const c0 = t < 0.48 ? cRoot : cMid;
      const c1 = t < 0.48 ? cMid : cTip;
      const u = t < 0.48 ? t / 0.48 : (t - 0.48) / 0.52;
      const r = THREE.MathUtils.lerp(c0[0], c1[0], u);
      const g = THREE.MathUtils.lerp(c0[1], c1[1], u);
      const b = THREE.MathUtils.lerp(c0[2], c1[2], u);

      const nLx = -cosY * 0.45 + sinY * 0.35;
      const nLz = -sinY * 0.45 - cosY * 0.35;
      const invL = 1 / Math.hypot(nLx, 0.82, nLz);
      const nRx = cosY * 0.45 + sinY * 0.35;
      const nRz = sinY * 0.45 - cosY * 0.35;
      const invR = 1 / Math.hypot(nRx, 0.82, nRz);

      rows.push({
        lx, ly: py, lz,
        mx: cx, my: py, mz: cz,
        rx, ry: py, rz,
        nxL: nLx * invL, nyL: 0.82 * invL, nzL: nLz * invL,
        nxR: nRx * invR, nyR: 0.82 * invR, nzR: nRz * invR,
        r, g, b,
        tipW: THREE.MathUtils.clamp(py / tipNormDiv, 0, 1),
      });
    }

    for (let s = 0; s < segs; s++) {
      const A = rows[s], B = rows[s + 1];
      destPos.push(A.lx, A.ly, A.lz, A.mx, A.my, A.mz, B.lx, B.ly, B.lz);
      destNorm.push(A.nxL, A.nyL, A.nzL, A.nxL, A.nyL, A.nzL, B.nxL, B.nyL, B.nzL);
      destCol.push(A.r, A.g, A.b, A.r * 1.12, A.g * 1.12, A.b * 1.06, B.r, B.g, B.b);
      destTip.push(A.tipW, A.tipW, B.tipW);

      destPos.push(A.mx, A.my, A.mz, B.mx, B.my, B.mz, B.lx, B.ly, B.lz);
      destNorm.push(A.nxL, A.nyL, A.nzL, B.nxL, B.nyL, B.nzL, B.nxL, B.nyL, B.nzL);
      destCol.push(A.r * 1.12, A.g * 1.12, A.b * 1.06, B.r * 1.10, B.g * 1.10, B.b * 1.05, B.r, B.g, B.b);
      destTip.push(A.tipW, B.tipW, B.tipW);

      destPos.push(A.mx, A.my, A.mz, A.rx, A.ry, A.rz, B.mx, B.my, B.mz);
      destNorm.push(A.nxR, A.nyR, A.nzR, A.nxR, A.nyR, A.nzR, B.nxR, B.nyR, B.nzR);
      destCol.push(A.r * 1.12, A.g * 1.12, A.b * 1.06, A.r, A.g, A.b, B.r * 1.10, B.g * 1.10, B.b * 1.05);
      destTip.push(A.tipW, A.tipW, B.tipW);

      destPos.push(A.rx, A.ry, A.rz, B.rx, B.ry, B.rz, B.mx, B.my, B.mz);
      destNorm.push(A.nxR, A.nyR, A.nzR, B.nxR, B.nyR, B.nzR, B.nxR, B.nyR, B.nzR);
      destCol.push(A.r, A.g, A.b, B.r, B.g, B.b, B.r * 1.10, B.g * 1.10, B.b * 1.05);
      destTip.push(A.tipW, B.tipW, B.tipW);
    }
  };

  // Overlapping flat-fan glaucous Iris sword leaves (10 blades in 2 opposing fans — strictly green!)
  const irisGreenRoot: [number, number, number] = [0.16, 0.30, 0.14];
  const irisGreenMid: [number, number, number] = [0.24, 0.45, 0.21];
  const irisGreenTip: [number, number, number] = [0.36, 0.56, 0.24];
  const fanConfigs: Array<[number, number, number, number, number, number]> = [
    [-0.03, 0.02, 0.20, 0.12, 0.60, 0.044],
    [-0.02, 0.02, 0.35, 0.18, 0.56, 0.040],
    [-0.04, 0.01, -0.15, 0.20, 0.52, 0.038],
    [-0.01, 0.03, 0.60, 0.24, 0.44, 0.034],
    [0.03, -0.02, 3.25, 0.15, 0.58, 0.042],
    [0.04, -0.01, 2.95, 0.22, 0.50, 0.038],
    [0.02, -0.03, 3.55, 0.21, 0.46, 0.035],
    [0.05, 0.02, 1.55, 0.26, 0.42, 0.032],
    [-0.05, -0.02, 4.75, 0.25, 0.40, 0.032],
  ];
  for (const [fx, fz, fyaw, farch, fh, fw] of fanConfigs) {
    pushVCBlade(irisFolPos, irisFolNorm, irisFolCol, irisFolTip, fx, 0, fz, fyaw, farch, fh, fw, 0.009, irisGreenRoot, irisGreenMid, irisGreenTip, 0.72, 6);
  }

  // 4 low arching bank-fern pinnate tufts softening the mossy root collar
  const fernRoot: [number, number, number] = [0.12, 0.24, 0.08];
  const fernMid: [number, number, number] = [0.22, 0.42, 0.13];
  const fernTip: [number, number, number] = [0.34, 0.52, 0.18];
  for (let ff = 0; ff < 4; ff++) {
    const fYaw = ff * 1.57 + 0.55;
    for (let pin = -1; pin <= 1; pin++) {
      pushVCBlade(
        irisFolPos,
        irisFolNorm,
        irisFolCol,
        irisFolTip,
        Math.cos(fYaw) * 0.04,
        0,
        Math.sin(fYaw) * 0.04,
        fYaw + pin * 0.34,
        0.26,
        0.29 - Math.abs(pin) * 0.05,
        0.048,
        0.007,
        fernRoot,
        fernMid,
        fernTip,
        0.72,
        5,
      );
    }
  }

  // Helper adding a curved green flower stem + papery spathe bract + 3D multi-petal sculpted Iris bloom (3 drooping falls w/ golden beard + 3 upright domed standards)
  const addIrisFlowerScape = (bx: number, bz: number, tipX: number, tipY: number, tipZ: number, yaw: number, sc: number, isBud: boolean) => {
    const midX = (bx + tipX) * 0.52;
    const midY = tipY * 0.52;
    const midZ = (bz + tipZ) * 0.52;
    const segs = 6;
    // 1. Curved flower scape tube into foliage geometry
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs, t1 = (s + 1) / segs;
      const p0x = THREE.MathUtils.lerp(bx, midX, t0) * (1 - t0) + THREE.MathUtils.lerp(midX, tipX, t0) * t0;
      const p0y = tipY * t0;
      const p0z = THREE.MathUtils.lerp(bz, midZ, t0) * (1 - t0) + THREE.MathUtils.lerp(midZ, tipZ, t0) * t0;
      const p1x = THREE.MathUtils.lerp(bx, midX, t1) * (1 - t1) + THREE.MathUtils.lerp(midX, tipX, t1) * t1;
      const p1y = tipY * t1;
      const p1z = THREE.MathUtils.lerp(bz, midZ, t1) * (1 - t1) + THREE.MathUtils.lerp(midZ, tipZ, t1) * t1;
      const r0 = 0.0085 * (1 - t0 * 0.35), r1 = 0.0085 * (1 - t1 * 0.35);
      const radSegs = 6;
      for (let j = 0; j < radSegs; j++) {
        const a0 = (j / radSegs) * Math.PI * 2;
        const a1 = ((j + 1) / radSegs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const colR = THREE.MathUtils.lerp(0.18, 0.28, t0), colG = THREE.MathUtils.lerp(0.36, 0.48, t0), colB = THREE.MathUtils.lerp(0.15, 0.21, t0);
        const A = [p0x + c0 * r0, p0y, p0z + s0 * r0];
        const B = [p0x + c1 * r0, p0y, p0z + s1 * r0];
        const C = [p1x + c0 * r1, p1y, p1z + s0 * r1];
        const D = [p1x + c1 * r1, p1y, p1z + s1 * r1];
        irisFolPos.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
        irisFolNorm.push(c0, 0.1, s0, c1, 0.1, s1, c0, 0.1, s0);
        irisFolCol.push(colR, colG, colB, colR, colG, colB, colR, colG, colB);
        irisFolTip.push(t0 * 0.9, t0 * 0.9, t1 * 0.9);

        irisFolPos.push(B[0], B[1], B[2], D[0], D[1], D[2], C[0], C[1], C[2]);
        irisFolNorm.push(c1, 0.1, s1, c1, 0.1, s1, c0, 0.1, s0);
        irisFolCol.push(colR, colG, colB, colR, colG, colB, colR, colG, colB);
        irisFolTip.push(t0 * 0.9, t1 * 0.9, t1 * 0.9);
      }
    }

    // Paired papery spathe bracts clasping flower base
    pushVCBlade(
      irisFolPos,
      irisFolNorm,
      irisFolCol,
      irisFolTip,
      tipX,
      tipY - 0.045,
      tipZ,
      yaw,
      0.018,
      0.075,
      0.022,
      0.006,
      [0.24, 0.40, 0.18],
      [0.38, 0.48, 0.22],
      [0.64, 0.56, 0.34],
      0.72,
      3,
    );
    pushVCBlade(
      irisFolPos,
      irisFolNorm,
      irisFolCol,
      irisFolTip,
      tipX,
      tipY - 0.045,
      tipZ,
      yaw + Math.PI,
      0.018,
      0.070,
      0.020,
      0.006,
      [0.24, 0.40, 0.18],
      [0.38, 0.48, 0.22],
      [0.64, 0.56, 0.34],
      0.72,
      3,
    );

    const tipH = THREE.MathUtils.clamp(tipY / 0.72, 0, 1);
    if (isBud) {
      // Sculpted tightly furled spiral unopened Iris bud
      const budGeo = toNonIndexed(new THREE.ConeGeometry(0.016 * sc, 0.068 * sc, 7, 2));
      budGeo.translate(0, 0.034 * sc, 0);
      const bp = budGeo.attributes.position;
      const bn = budGeo.attributes.normal;
      for (let vi = 0; vi < bp.count; vi++) {
        const px = bp.getX(vi), py = bp.getY(vi), pz = bp.getZ(vi);
        const twist = py * 14.0;
        const rx = px * Math.cos(twist) - pz * Math.sin(twist);
        const rz = px * Math.sin(twist) + pz * Math.cos(twist);
        irisBloomPos.push(tipX + rx, tipY + py, tipZ + rz);
        irisBloomNorm.push(bn.getX(vi), bn.getY(vi), bn.getZ(vi));
        // Darker deep bud violet at tip, soft olive-tinted sepal base
        const f = THREE.MathUtils.clamp(py / (0.068 * sc), 0, 1);
        irisBloomCol.push(THREE.MathUtils.lerp(0.65, 0.88, f), THREE.MathUtils.lerp(0.72, 0.84, f), THREE.MathUtils.lerp(0.68, 0.98, f));
        irisBloomTip.push(tipH);
      }
      return;
    }

    // 2. Open sculpted 3D Iris Blossom: 3 drooping ruffled Falls + Golden Beard + 3 upright domed Standards!
    const pushPetalSheet = (
      pAng: number,
      ptsR: number[],
      ptsY: number[],
      ptsW: number[],
      isFall: boolean,
    ) => {
      const ca = Math.cos(pAng), sa = Math.sin(pAng);
      const steps = ptsR.length - 1;
      const ringRows: Array<{
        lx: number; ly: number; lz: number;
        mx: number; my: number; mz: number;
        rx: number; ry: number; rz: number;
        nx: number; ny: number; nz: number;
        rMid: number; gMid: number; bMid: number;
        rEdge: number; gEdge: number; bEdge: number;
      }> = [];

      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const rad = ptsR[s] * sc;
        const py = tipY + ptsY[s] * sc;
        const hw = ptsW[s] * sc * 0.5;
        const ruffle = isFall ? Math.sin(f * Math.PI * 3.5) * 0.004 * sc : 0;
        const cup = isFall ? 0.005 * sc : -0.008 * sc;

        const cx = tipX + ca * rad;
        const cz = tipZ + sa * rad;
        const px = -sa; // tangential half-width dir
        const pz = ca;

        const lx = cx - px * hw;
        const lz = cz - pz * hw;
        const rx = cx + px * hw;
        const rz = cz + pz * hw;

        // Golden nectar beard ridge down center of drooping fall!
        const hasBeard = isFall && f >= 0.14 && f <= 0.62;
        const isThroat = f < 0.25;
        const rMid = hasBeard ? 1.0 : isThroat ? 0.98 : 0.96;
        const gMid = hasBeard ? 0.82 : isThroat ? 0.94 : 0.94;
        const bMid = hasBeard ? 0.16 : isThroat ? 0.85 : 1.0;

        // White outer petal base allows instanceColor (Royal Violet, Kashmir Blue, Lavender, Golden Flag) to shine cleanly!
        const rEdge = 0.94;
        const gEdge = 0.92;
        const bEdge = 1.0;

        const nrmX = ca * (isFall ? 0.65 : -0.45);
        const nrmY = isFall ? 0.72 : 0.85;
        const nrmZ = sa * (isFall ? 0.65 : -0.45);
        const inv = 1 / Math.hypot(nrmX, nrmY, nrmZ);

        ringRows.push({
          lx, ly: py + cup + ruffle, lz,
          mx: cx, my: py, mz: cz,
          rx, ry: py + cup - ruffle, rz,
          nx: nrmX * inv, ny: nrmY * inv, nz: nrmZ * inv,
          rMid, gMid, bMid, rEdge, gEdge, bEdge,
        });
      }

      for (let s = 0; s < steps; s++) {
        const A = ringRows[s], B = ringRows[s + 1];
        irisBloomPos.push(A.lx, A.ly, A.lz, A.mx, A.my, A.mz, B.lx, B.ly, B.lz);
        irisBloomNorm.push(A.nx, A.ny, A.nz, A.nx, A.ny, A.nz, B.nx, B.ny, B.nz);
        irisBloomCol.push(A.rEdge, A.gEdge, A.bEdge, A.rMid, A.gMid, A.bMid, B.rEdge, B.gEdge, B.bEdge);
        irisBloomTip.push(tipH, tipH, tipH);

        irisBloomPos.push(A.mx, A.my, A.mz, B.mx, B.my, B.mz, B.lx, B.ly, B.lz);
        irisBloomNorm.push(A.nx, A.ny, A.nz, B.nx, B.ny, B.nz, B.nx, B.ny, B.nz);
        irisBloomCol.push(A.rMid, A.gMid, A.bMid, B.rMid, B.gMid, B.bMid, B.rEdge, B.gEdge, B.bEdge);
        irisBloomTip.push(tipH, tipH, tipH);

        irisBloomPos.push(A.mx, A.my, A.mz, A.rx, A.ry, A.rz, B.mx, B.my, B.mz);
        irisBloomNorm.push(A.nx, A.ny, A.nz, A.nx, A.ny, A.nz, B.nx, B.ny, B.nz);
        irisBloomCol.push(A.rMid, A.gMid, A.bMid, A.rEdge, A.gEdge, A.bEdge, B.rMid, B.gMid, B.bMid);
        irisBloomTip.push(tipH, tipH, tipH);

        irisBloomPos.push(A.rx, A.ry, A.rz, B.rx, B.ry, B.rz, B.mx, B.my, B.mz);
        irisBloomNorm.push(A.nx, A.ny, A.nz, B.nx, B.ny, B.nz, B.nx, B.ny, B.nz);
        irisBloomCol.push(A.rEdge, A.gEdge, A.bEdge, B.rEdge, B.gEdge, B.bEdge, B.rMid, B.gMid, B.bMid);
        irisBloomTip.push(tipH, tipH, tipH);
      }
    };

    for (let k = 0; k < 3; k++) {
      const fAng = yaw + (k / 3) * Math.PI * 2;
      // 3 drooping outer Falls
      pushPetalSheet(
        fAng,
        [0.005, 0.025, 0.052, 0.068, 0.072],
        [0.000, 0.012, -0.004, -0.032, -0.058],
        [0.012, 0.028, 0.050, 0.046, 0.016],
        true,
      );
      // 3 upright domed inner Standards staggered 60 deg
      pushPetalSheet(
        fAng + Math.PI / 3,
        [0.006, 0.026, 0.032, 0.020, 0.004],
        [0.006, 0.028, 0.058, 0.078, 0.084],
        [0.010, 0.026, 0.038, 0.030, 0.008],
        false,
      );
    }
  };

  addIrisFlowerScape(0.01, 0.01, 0.04, 0.62, 0.05, 0.4, 1.05, false);
  addIrisFlowerScape(-0.02, -0.02, -0.06, 0.49, -0.04, 2.2, 0.90, false);
  addIrisFlowerScape(0.02, -0.01, 0.07, 0.41, -0.03, 4.1, 0.95, true);

  const irisFolGeo = new THREE.BufferGeometry();
  irisFolGeo.setAttribute('position', new THREE.Float32BufferAttribute(irisFolPos, 3));
  irisFolGeo.setAttribute('normal', new THREE.Float32BufferAttribute(irisFolNorm, 3));
  irisFolGeo.setAttribute('color', new THREE.Float32BufferAttribute(irisFolCol, 3));
  irisFolGeo.setAttribute('aTip', new THREE.Float32BufferAttribute(irisFolTip, 1));

  const irisBloomGeo = new THREE.BufferGeometry();
  irisBloomGeo.setAttribute('position', new THREE.Float32BufferAttribute(irisBloomPos, 3));
  irisBloomGeo.setAttribute('normal', new THREE.Float32BufferAttribute(irisBloomNorm, 3));
  irisBloomGeo.setAttribute('color', new THREE.Float32BufferAttribute(irisBloomCol, 3));
  irisBloomGeo.setAttribute('aTip', new THREE.Float32BufferAttribute(irisBloomTip, 1));

  const applyIrisWindShader = (mat: THREE.MeshStandardMaterial, isBloom: boolean) => {
    mat.customProgramCacheKey = () => (isBloom ? 'river-iris-bloom-v2' : 'river-iris-foliage-v2');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uReedTime = uTime;
      shader.vertexShader = `
        attribute float aTip;
        uniform float uReedTime;
        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 iOrig = vec4(0.0, 0.0, 0.0, 1.0);
         #ifdef USE_INSTANCING
           iOrig = instanceMatrix * iOrig;
         #endif
         float iWind = uReedTime * 1.95 + iOrig.x * 0.34 + iOrig.z * 0.27;
         float tipB = aTip * aTip;
         transformed.x += (sin(iWind) * 0.075 + cos(iWind * 1.6) * 0.025) * tipB;
         transformed.z += cos(iWind * 0.85) * 0.045 * tipB;`,
      );
    };
  };

  const irisFolMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  applyIrisWindShader(irisFolMat, false);

  const irisBloomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  applyIrisWindShader(irisBloomMat, true);

  const maxIrisCount = Math.max(1, Math.floor(reedSpots.length / 3));
  const irisFolInst = new THREE.InstancedMesh(irisFolGeo, irisFolMat, maxIrisCount);
  const irisBloomInst = new THREE.InstancedMesh(irisBloomGeo, irisBloomMat, maxIrisCount);
  irisFolInst.userData.nonCollidable = true;
  irisBloomInst.userData.nonCollidable = true;
  irisFolInst.receiveShadow = true;

  // Foliage keeps lush natural green-to-olive variations; blooms get genuine Iris cultivar pigments!
  const irisFolPalette = [0xffffff, 0xf2f7eb, 0xe8f0e2];
  const irisBloomPalette = [0x6b4ce6, 0x5472f2, 0xa88ef5, 0xe8b92e, 0x5c3bc9];
  let irisIdx = 0;
  for (let i = 0; i < reedSpots.length && irisIdx < maxIrisCount; i += 3) {
    const rs = reedSpots[i];
    const sideDir = rs.x >= getRiverCenterX(rs.z) ? 1 : -1;
    let ix = rs.x + Math.sin(i * 1.9) * 0.32 + sideDir * 0.14;
    let iz = rs.z + Math.cos(i * 2.3) * 0.32;
    for (let bi = 0; bi < bankBoulders.length; bi++) {
      const bb = bankBoulders[bi];
      if (Math.abs(bb.z - iz) > 2.2) continue;
      const dx = ix - bb.x, dz = iz - bb.z;
      const minClear = bb.sx * 0.80 + 0.16;
      const d = Math.hypot(dx, dz);
      if (d < minClear) {
        const inv = d > 0.01 ? 1 / d : 1;
        ix = bb.x + (d > 0.01 ? dx * inv : sideDir) * (minClear + 0.06);
        iz = bb.z + (d > 0.01 ? dz * inv : 0.4) * (minClear + 0.06);
      }
    }
    const gy = sampleRiverBedOrTerrainY(ix, iz, 0.25);
    if (gy < -0.44 || gy > 0.34) continue;
    _vec3.set(ix, gy - 0.04, iz);
    _quat.setFromEuler(_euler.set(0, rs.rot + 0.9, 0));
    _scale.setScalar(0.88 + (i % 3) * 0.16);
    _mat4.compose(_vec3, _quat, _scale);
    irisFolInst.setMatrixAt(irisIdx, _mat4);
    irisBloomInst.setMatrixAt(irisIdx, _mat4);
    _color.setHex(irisFolPalette[irisIdx % irisFolPalette.length]);
    irisFolInst.setColorAt(irisIdx, _color);
    _color.setHex(irisBloomPalette[irisIdx % irisBloomPalette.length]);
    irisBloomInst.setColorAt(irisIdx, _color);
    irisIdx++;
  }
  irisFolInst.count = Math.max(1, irisIdx);
  irisBloomInst.count = Math.max(1, irisIdx);
  irisFolInst.instanceMatrix.needsUpdate = true;
  irisBloomInst.instanceMatrix.needsUpdate = true;
  if (irisFolInst.instanceColor) irisFolInst.instanceColor.needsUpdate = true;
  if (irisBloomInst.instanceColor) irisBloomInst.instanceColor.needsUpdate = true;
  irisFolInst.computeBoundingSphere();
  irisBloomInst.computeBoundingSphere();
  group.add(irisFolInst, irisBloomInst);

  // 7. Gnarled Weathered Curved Driftwood Snags along shore bends (no rigid capped tubes!)
  const makeDriftSplineGeo = (pts: Array<[number, number, number]>, rBase: number, rTip: number, lenSegs: number, radSegs: number) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const geo = new THREE.TubeGeometry(curve, lenSegs, 1, radSegs, false);
    const pos = geo.attributes.position;
    const colArr = new Float32Array(pos.count * 3);
    const ringSize = radSegs + 1;
    for (let s = 0; s <= lenSegs; s++) {
      const t = s / lenSegs;
      const center = curve.getPointAt(t);
      const radius = THREE.MathUtils.lerp(rBase, rTip, Math.pow(t, 0.85));
      // Taper & pinch both broken ends organically instead of flat cylinder caps
      const endPinch = (t < 0.04 ? t / 0.04 : 1) * (t > 0.94 ? Math.max(0.06, (1 - t) / 0.06) : 1);
      for (let r = 0; r < ringSize; r++) {
        const vi = s * ringSize + r;
        const ang = (r / radSegs) * Math.PI * 2;
        const grain = 1 + 0.14 * Math.sin(ang * 3 + t * 5.2) + 0.07 * Math.cos(ang * 5 - t * 8.1);
        const rad = radius * endPinch * grain;
        const vx = pos.getX(vi) - center.x;
        const vy = pos.getY(vi) - center.y;
        const vz = pos.getZ(vi) - center.z;
        const curLen = Math.hypot(vx, vy, vz) || 1;
        const px = center.x + (vx / curLen) * rad;
        const py = center.y + (vy / curLen) * rad;
        const pz = center.z + (vz / curLen) * rad;
        pos.setXYZ(vi, px, py, pz);
        // Sun-bleached taupe crest + damp dark soaked underside
        const soak = THREE.MathUtils.clamp((py + 0.14) / 0.34, 0, 1);
        const cr = THREE.MathUtils.lerp(0.32, 0.88, soak);
        const cg = THREE.MathUtils.lerp(0.29, 0.84, soak);
        const cb = THREE.MathUtils.lerp(0.25, 0.78, soak);
        colArr[vi * 3] = cr;
        colArr[vi * 3 + 1] = cg;
        colArr[vi * 3 + 2] = cb;
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    geo.computeVertexNormals();
    return toNonIndexed(geo);
  };
  const driftwoodMain = makeDriftSplineGeo(
    [[-1.38, -0.05, 0.08], [-0.45, 0.03, -0.08], [0.48, 0.07, 0.06], [1.42, 0.18, -0.04]],
    0.155,
    0.055,
    14,
    10,
  );
  const driftwoodForkA = makeDriftSplineGeo(
    [[-0.48, 0.02, -0.04], [-0.18, 0.24, 0.14], [0.16, 0.42, 0.22]],
    0.078,
    0.016,
    8,
    7,
  );
  const driftwoodForkB = makeDriftSplineGeo(
    [[0.36, 0.06, 0.04], [0.68, 0.22, -0.18], [0.95, 0.36, -0.26]],
    0.062,
    0.014,
    8,
    7,
  );
  const logGeo =
    mergeGeometries([driftwoodMain, driftwoodForkA, driftwoodForkB], false) ??
    driftwoodMain;
  const logMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0x867462,
    vertexColors: true,
    roughness: 0.76,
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
  for (const dynInst of [splinterInst, dripRings, mistInst, vaporInst, floatingLeaves]) {
    dynInst.userData.isDynamic = true;
    dynInst.userData.noChunk = true;
    dynInst.computeBoundingSphere();
  }

  return {
    group,
    update: applyDynamicTransforms,
  };
}
