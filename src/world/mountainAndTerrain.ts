import * as THREE from 'three';
import { LANDMARKS } from '../data/portfolioData';
import { createRectangularHipRoofGeometry } from './janakiMandirCraft';
import { ProceduralTextureSet } from './proceduralTextures';
import {
  RoadCrosswalkPlacement,
  RoadHardwareSample,
  applyModernAsphaltShader,
  applyModernCurbShader,
  buildModernRoadHardware,
  createModernAsphaltTextures,
} from './modernAsphaltRoadCraft';
import {
  BRIDGE_BOUNDS,
  GLACIAL_SHARD_SOURCE_BOUNDS,
  GraphicsQualityPreset,
  LUMBINI_FENCE_BOUNDS,
  LUMBINI_PEACE_CANAL,
  LUMBINI_SACRED_POND,
  OUTER_TEMPLE_ARTIFACT_SPOTS,
  RIVER_EXTENT,
  RIVER_FOOTBRIDGES,
  ROAD_PATHS,
  SPAWN_POSITION,
  TreeSpecies,
  TreeSpot,
  WeatherKind,
  evaluateGlacialMeltwaterField,
  getRiverCenterX,
  getRiverHalfWidthAt,
  getSculptedRiverBedY,
  getWorldBoulderSpots,
  getWorldTreeSpots,
  groundHeightAt,
  isInLumbiniSurroundingPond,
  isOnBridgeDeck,
  isOnLumbiniBridgeAbutmentPier,
  isOnLumbiniCanalBridge,
  isOnLumbiniSacredBridge,
  isPointBlockedByGlacialObstacle,
} from './worldLogic';
import {
  BOUDHA_COMPLEX,
  isInBoudhaHardSurface,
  isInBoudhaPrecinct,
} from './boudhanathData';
import {
  PASHUPATI_COMPLEX,
  carvePashupatinathGround,
} from './pashupatinathData';
import {
  PUMDIKOT_COMPLEX,
  isInPumdikotHardSurface,
  isInPumdikotPrecinct,
} from './pumdikotData';
import {
  isInEastPortfolioHardSurface,
  isInEastPortfolioPrecinct,
} from './portfolioCampusData';
import {
  REFLECTIVE_WATER_ENV_UNIFORMS,
  applyRealisticWaterShader,
  applyUnderwaterBedCaustics,
  createReflectivePondSurface,
} from './waterShader';
import { buildMuseumCausewayBridge } from './lumbiniBridgeAndToranaCraft';
import { getCachedMaterial, getCachedTexture, mergeStaticMeshesByMaterial } from './meshOptimization';
import { createHimalayanAmphitheater } from './himalayaAmphitheater';
import { EVEREST_MASSIF_ANCHORS } from './himalayaEverestMassif';
import { createDetailedRiverEcosystem } from './riverCraft';
import { buildDetailedPalmAssetBundle } from './botanicalCraft';

export const WORLD_HAZE_UNIFORMS = {
  uHazeColor: { value: new THREE.Color('#c9dfef') },
  uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() },
  uSunColor: { value: new THREE.Color('#fff1db') },
  uHazeDensity: { value: 0.0028 },
  uHeightFalloff: { value: 0.055 },
  uMaxHaze: { value: 0.84 },
};

/**
 * Injects height-attenuated volumetric distance haze & aerial sun-scattering perspective
 * onto large landscape/mountain PBR materials so distant Himalayan ridges gain scale and depth.
 */
export function applyVolumetricHazeShader(mat: THREE.MeshStandardMaterial): void {
  mat.customProgramCacheKey = () => 'volumetric-haze-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHazeColor = WORLD_HAZE_UNIFORMS.uHazeColor;
    shader.uniforms.uSunDir = WORLD_HAZE_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = WORLD_HAZE_UNIFORMS.uSunColor;
    shader.uniforms.uHazeDensity = WORLD_HAZE_UNIFORMS.uHazeDensity;
    shader.uniforms.uHeightFalloff = WORLD_HAZE_UNIFORMS.uHeightFalloff;
    shader.uniforms.uMaxHaze = WORLD_HAZE_UNIFORMS.uMaxHaze;

    shader.vertexShader = `varying vec3 vHazeWorldPos;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      `#ifdef USE_INSTANCING
         vHazeWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
       #else
         vHazeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       #endif
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      uniform vec3 uHazeColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uHazeDensity;
      uniform float uHeightFalloff;
      uniform float uMaxHaze;
      varying vec3 vHazeWorldPos;
      ${shader.fragmentShader}
    `.replace(
      '#include <fog_fragment>',
      `#include <fog_fragment>
      {
        vec3 toFrag = vHazeWorldPos - cameraPosition;
        float fragDist = length(toFrag);
        vec3 rayDir = toFrag / max(fragDist, 0.0001);
        float camH = max(cameraPosition.y, -2.0);
        float fragH = max(vHazeWorldPos.y, -2.0);
        float avgH = mix(camH, fragH, 0.48);
        float heightAtten = exp(-max(0.0, avgH + 1.5) * uHeightFalloff);
        float opticalDepth = max(0.0, fragDist - 18.0) * uHazeDensity * (0.34 + 0.66 * heightAtten);
        float hazeFactor = clamp(1.0 - exp(-opticalDepth), 0.0, uMaxHaze);
        float sunScatter = pow(max(dot(rayDir, normalize(uSunDir)), 0.0001), 5.0);
        vec3 aerialTint = mix(uHazeColor, mix(uHazeColor, uSunColor, 0.42), sunScatter * 0.65);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialTint, hazeFactor);
      }`,
    );
  };
}

/**
 * Multi-layered procedural PBR ground shader blending Grass Turf, River/Verge Pebbles,
 * and Weathered Alpine Rock (albedo, tangent-space normal maps, roughness maps, and AO maps)
 * with world-space anti-tiling and organic noise breakup, plus volumetric aerial haze.
 */
export function applyTerrainMultiLayerShader(
  mat: THREE.MeshStandardMaterial,
  textures: ProceduralTextureSet,
  opts: { isHimalayas?: boolean } = {},
): void {
  const isHimalayas = Boolean(opts.isHimalayas);
  mat.customProgramCacheKey = () =>
    isHimalayas ? 'himalaya-multilayer-v1' : 'terrain-multilayer-v2';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHazeColor = WORLD_HAZE_UNIFORMS.uHazeColor;
    shader.uniforms.uSunDir = WORLD_HAZE_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = WORLD_HAZE_UNIFORMS.uSunColor;
    shader.uniforms.uHazeDensity = WORLD_HAZE_UNIFORMS.uHazeDensity;
    shader.uniforms.uHeightFalloff = WORLD_HAZE_UNIFORMS.uHeightFalloff;
    shader.uniforms.uMaxHaze = WORLD_HAZE_UNIFORMS.uMaxHaze;
    shader.uniforms.uTerrainWaterTime = REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime;

    shader.uniforms.uGrassMap = { value: textures.meadowMap };
    shader.uniforms.uGrassNormal = { value: textures.meadowNormal };
    shader.uniforms.uGrassRough = { value: textures.meadowRough };
    shader.uniforms.uGrassAo = { value: textures.meadowAo ?? textures.meadowRough };

    shader.uniforms.uPebbleMap = { value: textures.pebbleMap ?? textures.meadowMap };
    shader.uniforms.uPebbleNormal = { value: textures.pebbleNormal ?? textures.rockNormal };
    shader.uniforms.uPebbleRough = { value: textures.pebbleRough ?? textures.meadowRough };
    shader.uniforms.uPebbleAo = { value: textures.pebbleAo ?? textures.rockAo };

    shader.uniforms.uRockMap = { value: textures.rockMap ?? textures.meadowMap };
    shader.uniforms.uRockNormal = { value: textures.rockNormal };
    shader.uniforms.uRockRough = { value: textures.rockRough ?? textures.meadowRough };
    shader.uniforms.uRockAo = { value: textures.rockAo };
    shader.uniforms.uIsHimalayas = { value: isHimalayas ? 1.0 : 0.0 };

    shader.vertexShader = `
      attribute vec3 aTerrainMix;
      attribute float aSnowMask;
      varying vec3 vHazeWorldPos;
      varying vec3 vTerrainWorldPos;
      varying vec3 vTerrainMix;
      varying float vTerrainSnow;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vTerrainMix = aTerrainMix;
       vTerrainSnow = aSnowMask;
       #ifdef USE_INSTANCING
         vHazeWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
       #else
         vHazeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       #endif
       vTerrainWorldPos = vHazeWorldPos;
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      uniform vec3 uHazeColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uHazeDensity;
      uniform float uHeightFalloff;
      uniform float uMaxHaze;

      uniform sampler2D uGrassMap;
      uniform sampler2D uGrassNormal;
      uniform sampler2D uGrassRough;
      uniform sampler2D uGrassAo;

      uniform sampler2D uPebbleMap;
      uniform sampler2D uPebbleNormal;
      uniform sampler2D uPebbleRough;
      uniform sampler2D uPebbleAo;

      uniform sampler2D uRockMap;
      uniform sampler2D uRockNormal;
      uniform sampler2D uRockRough;
      uniform sampler2D uRockAo;
      uniform float uIsHimalayas;
      uniform float uTerrainWaterTime;

      varying vec3 vHazeWorldPos;
      varying vec3 vTerrainWorldPos;
      varying vec3 vTerrainMix;
      varying float vTerrainSnow;

      float terrainHash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float terrainVNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = terrainHash21(i);
        float b = terrainHash21(i + vec2(1.0, 0.0));
        float c = terrainHash21(i + vec2(0.0, 1.0));
        float d = terrainHash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float terrainFbm2(vec2 p) {
        float v = terrainVNoise(p) * 0.65;
        v += terrainVNoise(p * 2.13 + vec2(7.4, 3.1)) * 0.35;
        return v;
      }

      vec2 terrainRot2(vec2 p, float a) {
        float c = cos(a);
        float s = sin(a);
        return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <map_fragment>',
        `float terrainBlendRough = 0.9;
         vec3 terrainBlendMapN = vec3(0.0, 0.0, 1.0);
         float terrainBlendAo = 1.0;
         {
           vec2 tPos = vec2(vTerrainWorldPos.x, -vTerrainWorldPos.z);
           float macroVar = terrainFbm2(tPos * 0.085);
           float sunDapple = terrainFbm2(tPos * 0.031 + vec2(3.1, 7.7));
           float cloverVar = terrainFbm2(tPos * 0.23 + vec2(11.2, 5.4));
           float detailBreak = terrainFbm2(tPos * 0.44 + vec2(17.3, 9.1));

           vec2 uvGrassA = tPos * 0.175;
           vec2 uvGrassB = terrainRot2(tPos * 0.068, 0.58) + vec2(0.37, 0.71);
           vec2 uvPebA = tPos * 0.92 + vec2(detailBreak - 0.5, macroVar - 0.5) * 0.14;
           vec2 uvPebB = terrainRot2(tPos * 0.54, 0.72) + vec2(0.41, 0.27);
           vec2 uvRockA = tPos * 0.092;
           vec2 uvRockB = terrainRot2(tPos * 0.041, -0.48) + vec2(0.19, 0.63);

           vec3 gAlb = mix(texture2D(uGrassMap, uvGrassA).rgb, texture2D(uGrassMap, uvGrassB).rgb, 0.36);
           gAlb *= mix(0.86, 1.18, sunDapple) * mix(0.91, 1.09, cloverVar) * mix(0.92, 1.08, macroVar);
           vec3 gNorm = normalize(mix(texture2D(uGrassNormal, uvGrassA).xyz * 2.0 - 1.0, texture2D(uGrassNormal, uvGrassB).xyz * 2.0 - 1.0, 0.34));
           float gRough = mix(texture2D(uGrassRough, uvGrassA).g, texture2D(uGrassRough, uvGrassB).g, 0.34);
           float gAo = mix(texture2D(uGrassAo, uvGrassA).r, texture2D(uGrassAo, uvGrassB).r, 0.34);

           vec3 pAlb = mix(texture2D(uPebbleMap, uvPebA).rgb, texture2D(uPebbleMap, uvPebB).rgb, 0.42);
           pAlb *= mix(0.85, 1.15, macroVar);
           vec3 pNorm = normalize(mix(texture2D(uPebbleNormal, uvPebA).xyz * 2.0 - 1.0, texture2D(uPebbleNormal, uvPebB).xyz * 2.0 - 1.0, 0.42));
           float pRough = mix(texture2D(uPebbleRough, uvPebA).g, texture2D(uPebbleRough, uvPebB).g, 0.42);
           float pAo = mix(texture2D(uPebbleAo, uvPebA).r, texture2D(uPebbleAo, uvPebB).r, 0.42);

           vec3 rAlb = mix(texture2D(uRockMap, uvRockA).rgb, texture2D(uRockMap, uvRockB).rgb, 0.38);
           vec3 rNorm = normalize(mix(texture2D(uRockNormal, uvRockA).xyz * 2.0 - 1.0, texture2D(uRockNormal, uvRockB).xyz * 2.0 - 1.0, 0.38));
           float rRough = mix(texture2D(uRockRough, uvRockA).g, texture2D(uRockRough, uvRockB).g, 0.38);
           float rAo = mix(texture2D(uRockAo, uvRockA).r, texture2D(uRockAo, uvRockB).r, 0.38);

           float pebHeight = pAo * 0.65 + pAlb.g * 0.35;
           float rockHeight = rAo * 0.55 + (1.0 - rRough) * 0.45;
           float grassHeight = gAo * 0.5 + 0.22;

           vec3 rawW = max(vTerrainMix, vec3(0.0));
           rawW /= max(rawW.x + rawW.y + rawW.z, 0.0001);

           float b0 = rawW.x + (grassHeight - 0.5) * 0.14 + (detailBreak - 0.5) * 0.16;
           float b1 = rawW.y + (pebHeight - 0.5) * 0.22 + (detailBreak - 0.5) * 0.18;
           float b2 = rawW.z + (rockHeight - 0.5) * 0.22 + (macroVar - 0.5) * 0.18;

           float maxB = max(b0, max(b1, b2)) - 0.26;
           vec3 wSharp = max(vec3(b0, b1, b2) - vec3(maxB), vec3(0.0));
           wSharp *= step(vec3(0.005), rawW);
           float wSum = wSharp.x + wSharp.y + wSharp.z;
           vec3 wLayer = wSum > 0.0001 ? (wSharp / wSum) : rawW;

           vec3 layerAlbedo = gAlb * wLayer.x + pAlb * wLayer.y + rAlb * wLayer.z;
           terrainBlendRough = clamp(gRough * wLayer.x + pRough * wLayer.y + rRough * wLayer.z, 0.16, 0.99);
           terrainBlendMapN = normalize(gNorm * wLayer.x + pNorm * wLayer.y + rNorm * wLayer.z);
           terrainBlendAo = clamp(gAo * wLayer.x + pAo * wLayer.y + rAo * wLayer.z, 0.25, 1.0);

           if (uIsHimalayas > 0.5) {
             float snowMask = smoothstep(0.24, 0.74, vTerrainSnow + (detailBreak - 0.5) * 0.22);
             vec3 snowDriftN = normalize(vec3((detailBreak - 0.5) * 0.2, (macroVar - 0.5) * 0.14, 1.0));
             layerAlbedo = mix(layerAlbedo, vec3(0.84, 0.87, 0.92), snowMask);
             terrainBlendRough = mix(terrainBlendRough, 0.74, snowMask);
             terrainBlendMapN = normalize(mix(terrainBlendMapN, snowDriftN, snowMask * 0.85));
             terrainBlendAo = mix(terrainBlendAo, 0.96, snowMask * 0.72);
           } else {
             // Wet shoreline darkening + glossy water-film roughness & underwater riverbed caustics
             // Supports both flat valley river (-0.34m) and sloping northern glacial meltwater streams
             float localStreamS = clamp((vTerrainWorldPos.z + 570.0) / 158.0, 0.0, 1.0);
             float streamRefY = 2.05 + (-0.34 - 2.05) * pow(localStreamS, 0.88);
             float northZone = smoothstep(-402.0, -412.0, vTerrainWorldPos.z);
             float localWaterRefY = mix(-0.34, streamRefY, northZone);
             float waterZone = smoothstep(0.32, 0.72, wLayer.y + wLayer.z * 0.45);
             float dampMask = (1.0 - smoothstep(localWaterRefY - 0.02, localWaterRefY + 0.24, vTerrainWorldPos.y)) * waterZone;
             float submergeMask = (1.0 - smoothstep(localWaterRefY - 0.22, localWaterRefY - 0.03, vTerrainWorldPos.y)) * waterZone;
             layerAlbedo *= mix(1.0, 0.62, dampMask);
             layerAlbedo = mix(layerAlbedo, layerAlbedo * vec3(0.74, 0.95, 0.97), submergeMask * 0.45);
             terrainBlendRough = mix(terrainBlendRough, 0.38, dampMask * 0.76);
             if (submergeMask > 0.01) {
               float ct = uTerrainWaterTime * 1.9;
               float ca = 1.0 - smoothstep(0.0, 0.34, abs(sin(tPos.x * 2.1 + cos(tPos.y * 1.8 + ct)) + cos(tPos.y * 2.2 - sin(tPos.x * 1.7 - ct * 0.8))));
               float cb = 1.0 - smoothstep(0.0, 0.36, abs(cos(tPos.x * 2.9 - sin(tPos.y * 2.5 - ct * 0.9)) - sin(tPos.y * 2.6 + cos(tPos.x * 2.3 + ct * 0.7))));
               float bedCaustics = clamp(ca * 0.55 + cb * 0.48, 0.0, 1.0) * submergeMask;
               layerAlbedo += vec3(0.05, 0.13, 0.13) * bedCaustics;
             }
           }

           diffuseColor.rgb *= layerAlbedo;
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness * terrainBlendRough;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#if defined( USE_NORMALMAP_TANGENTSPACE )
           vec3 mapN = terrainBlendMapN;
           mapN.xy *= normalScale;
           normal = normalize( tbn * mapN );
         #endif`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#ifdef USE_AOMAP
           float ambientOcclusion = ( terrainBlendAo - 1.0 ) * aoMapIntensity + 1.0;
           reflectedLight.indirectDiffuse *= ambientOcclusion;
           #if defined( USE_ENVMAP ) && defined( STANDARD )
             float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
             reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
           #endif
         #endif`,
      )
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        {
          vec3 toFrag = vHazeWorldPos - cameraPosition;
          float fragDist = length(toFrag);
          vec3 rayDir = toFrag / max(fragDist, 0.0001);
          float camH = max(cameraPosition.y, -2.0);
          float fragH = max(vHazeWorldPos.y, -2.0);
          float avgH = mix(camH, fragH, 0.48);
          float heightAtten = exp(-max(0.0, avgH + 1.5) * uHeightFalloff);
          float opticalDepth = max(0.0, fragDist - 18.0) * uHazeDensity * (0.34 + 0.66 * heightAtten);
          float hazeFactor = clamp(1.0 - exp(-opticalDepth), 0.0, uMaxHaze);
          float sunScatter = pow(max(dot(rayDir, normalize(uSunDir)), 0.0001), 5.0);
          vec3 aerialTint = mix(uHazeColor, mix(uHazeColor, uSunColor, 0.42), sunScatter * 0.65);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialTint, hazeFactor);
        }`,
      );
  };
}

export interface AnimatedWaterController {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

export interface GrassInteractor {
  x: number;
  y: number;
  z: number;
  r: number;
}

export interface AnimatedGrassController {
  group: THREE.Group;
  update: (
    elapsed: number,
    playerPos?: THREE.Vector3,
    interactors?: GrassInteractor[],
    playerMove?: THREE.Vector3,
    meadowActivity?: number,
  ) => void;
  setQuality?: (preset: GraphicsQualityPreset) => void;
  getShaderUniforms?: () => {
    uTime: { value: number };
    uPlayerPos: { value: THREE.Vector3 };
    uPlayerMove: { value: THREE.Vector3 };
    uMeadowActivity: { value: number };
  };
}

export interface AnimatedFoliageController {
  group: THREE.Group;
  update: (elapsed: number, bumpPos?: THREE.Vector3, bumpStrength?: number, windSpeed?: number) => void;
}

export interface MountainCloudController {
  group: THREE.Group;
  update: (elapsed: number, weather?: WeatherKind, alpenglowColor?: THREE.Color) => void;
}

export interface RoadAndLanternsResult {
  group: THREE.Group;
  lanternGroup: THREE.Group;
  lanternLights: THREE.PointLight[];
}

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

function ridgedNoise(x: number, z: number): number {
  const n1 = 1 - Math.abs(Math.sin(x * 0.022 + Math.cos(z * 0.018) * 1.65));
  const n2 = 1 - Math.abs(Math.sin(x * 0.048 - z * 0.036 + 0.7));
  const n3 = 1 - Math.abs(Math.cos(x * 0.095 - z * 0.078 + 1.3));
  const n4 = Math.sin(x * 0.21 + z * 0.17) * 0.5 + 0.5;
  return (
    Math.pow(n1, 1.4) * 0.48 +
    Math.pow(n2, 1.25) * 0.27 +
    n3 * 0.16 +
    n4 * 0.09
  );
}

function buildRoadCurves(): THREE.CatmullRomCurve3[] {
  return ROAD_PATHS.map(
    (pts) =>
      new THREE.CatmullRomCurve3(
        pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      ),
  );
}

interface RoadSampleGrid {
  cellSize: number;
  buckets: Map<number, number[]>;
  samples: Array<{ x: number; z: number; y: number }>;
}

function buildRoadSampleGrid(
  samples: Array<{ x: number; z: number; y: number }>,
  cellSize = 10,
): RoadSampleGrid {
  const buckets = new Map<number, number[]>();
  for (let i = 0; i < samples.length; i++) {
    const gx = Math.floor(samples[i].x / cellSize);
    const gz = Math.floor(samples[i].z / cellSize);
    const key = (gx + 2048) * 4096 + (gz + 2048);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = [];
      buckets.set(key, bucket);
    }
    bucket.push(i);
  }
  return { cellSize, buckets, samples };
}

function nearestRoadInfoFast(
  x: number,
  z: number,
  grid: RoadSampleGrid,
): { dist: number; roadY: number } {
  const gx = Math.floor(x / grid.cellSize);
  const gz = Math.floor(z / grid.cellSize);
  let minD2 = Infinity;
  let roadY = 0;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const key = (gx + dx + 2048) * 4096 + (gz + dz + 2048);
      const bucket = grid.buckets.get(key);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const s = grid.samples[bucket[i]];
        const rx = x - s.x;
        const rz = z - s.z;
        const d2 = rx * rx + rz * rz;
        if (d2 < minD2) {
          minD2 = d2;
          roadY = s.y;
        }
      }
    }
  }
  return minD2 === Infinity ? { dist: 99, roadY: 0 } : { dist: Math.sqrt(minD2), roadY };
}

function minDistanceToRoadsFast(
  x: number,
  z: number,
  grid: RoadSampleGrid,
): number {
  return nearestRoadInfoFast(x, z, grid).dist;
}

function sampleRoadPoints(): Array<{ x: number; z: number; y: number }> {
  const pts: Array<{ x: number; z: number; y: number }> = [];
  const spawnApronTargetY = groundHeightAt(SPAWN_POSITION.x, SPAWN_POSITION.z, { includeBridges: false }) + 0.085;
  for (const curve of buildRoadCurves()) {
    const count = Math.ceil(curve.getLength() * 1.8);
    const chainPts: Array<{ x: number; z: number; y: number; pinned: boolean }> = [];
    for (let i = 0; i <= count; i++) {
      const p = curve.getPointAt(i / count);
      let y = groundHeightAt(p.x, p.z, { includeBridges: false });
      let pinned = i === 0 || i === count;
      const distSpawn = Math.hypot(p.x - SPAWN_POSITION.x, p.z - SPAWN_POSITION.z);
      if (distSpawn < 12.4) {
        const sBlend = THREE.MathUtils.smoothstep(distSpawn, 7.2, 12.4);
        y = THREE.MathUtils.lerp(spawnApronTargetY, y, sBlend);
        if (sBlend < 0.05) pinned = true;
      }
      chainPts.push({ x: p.x, z: p.z, y, pinned });
    }
    for (let pass = 0; pass < 3; pass++) {
      const prevY = chainPts.map((pt) => pt.y);
      for (let i = 1; i < chainPts.length - 1; i++) {
        if (chainPts[i].pinned) continue;
        chainPts[i].y = prevY[i - 1] * 0.24 + prevY[i] * 0.52 + prevY[i + 1] * 0.24;
      }
    }
    for (const pt of chainPts) {
      pts.push({ x: pt.x, z: pt.z, y: pt.y });
    }
  }
  return pts;
}

/**
 * Authentic 360-degree three-tier Nepali Himalayan Mountain Amphitheater:
 * foreground Mahabharat terraced foothills & river gorges, mid-altitude granite massifs,
 * and towering Ama Dablam / Machapuchare / Lhotse / Sagarmatha snow peaks.
 */
export function createSculptedHimalayas(textures: ProceduralTextureSet): THREE.Mesh {
  return createHimalayanAmphitheater(textures);
}

/**
 * Volumetric Himalayan ridge cloud bands weaving 360 degrees through mountain gorges,
 * paired with wind-blown snow spindrift plumes streaming off the high summit arêtes.
 */
export function createMountainClouds(): MountainCloudController {
  const group = new THREE.Group();
  group.userData.nonCollidable = true;

  const mistTex = getCachedTexture('mountain-mist-tex', () => {
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 256;
    cCanvas.height = 128;
    const ctx = cCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 128);
    ctx.save();
    ctx.translate(128, 64);
    ctx.scale(2, 1);
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 60);
    g.addColorStop(0, 'rgba(232, 238, 246, 0.72)');
    g.addColorStop(0.45, 'rgba(216, 224, 236, 0.34)');
    g.addColorStop(1, 'rgba(196, 208, 224, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const tex = new THREE.CanvasTexture(cCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });

  const spindriftTex = getCachedTexture('mountain-spindrift-tex', () => {
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 256;
    cCanvas.height = 128;
    const ctx = cCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 128);
    // Multi-lobed wispy jet-stream spindrift streamer tapering eastward
    const puffs: Array<[number, number, number, number, number]> = [
      [48, 66, 36, 18, 0.72],
      [78, 60, 48, 22, 0.58],
      [112, 54, 58, 24, 0.44],
      [150, 48, 64, 22, 0.30],
      [192, 43, 56, 18, 0.18],
      [96, 72, 44, 15, 0.36],
      [142, 66, 52, 16, 0.22],
    ];
    for (const [px, py, rx, ry, alpha] of puffs) {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(rx / 50, ry / 50);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 50);
      g.addColorStop(0, `rgba(246, 250, 255, ${alpha})`);
      g.addColorStop(0.5, `rgba(232, 242, 255, ${(alpha * 0.45).toFixed(2)})`);
      g.addColorStop(1, 'rgba(220, 234, 252, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(cCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });

  const cloudMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mistMat = cloudMat.clone();
  mistMat.opacity = 0.24;

  const spindriftMat = new THREE.MeshBasicMaterial({
    map: spindriftTex,
    color: 0xf7fbff,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const ribbonGeo = new THREE.PlaneGeometry(140, 26);
  const banks: Array<{
    obj: THREE.Group;
    angle: number;
    radius: number;
    baseY: number;
    angSpeed: number;
    phase: number;
    isLow: boolean;
  }> = [];

  // 360-degree gorge & lower-foothill mist bands (keep upper northern Everest sky crystal clear)
  for (let i = 0; i < 18; i++) {
    const isLow = i >= 10;
    const angle = (i / (isLow ? 8 : 10)) * Math.PI * 2 + (isLow ? 0.35 : 0.12);
    const radius = isLow ? 760 + (i % 3) * 85 : 1080 + (i % 4) * 95;
    const zCheck = Math.sin(angle) * radius;
    const xCheck = Math.cos(angle) * radius;
    // Skip high mid-sky ribbons directly in the northern Everest vista corridor
    if (!isLow && zCheck < -350 && Math.abs(xCheck) < 760) {
      continue;
    }
    const baseY = isLow ? 42 + (i % 3) * 14 : 104 + (i % 4) * 24;
    const scale = isLow ? 1.35 + (i % 2) * 0.35 : 1.75 + (i % 3) * 0.42;
    const mat = isLow ? mistMat : cloudMat;

    const cluster = new THREE.Group();
    cluster.position.set(xCheck, baseY, zCheck);
    cluster.lookAt(0, baseY, 0);

    const p1 = new THREE.Mesh(ribbonGeo, mat);
    p1.scale.set(scale, scale * 0.85, 1);
    const p2 = new THREE.Mesh(ribbonGeo, mat);
    p2.position.set(24 * scale, isLow ? 2.5 : 4.5, -12);
    p2.scale.set(scale * 0.74, scale * 0.68, 1);
    cluster.add(p1, p2);
    group.add(cluster);

    banks.push({
      obj: cluster,
      angle,
      radius,
      baseY,
      angSpeed: (isLow ? 0.0042 : 0.0028) + (i % 3) * 0.0008,
      phase: i * 1.15,
      isLow,
    });
  }

  // Summit snow spindrift plumes streaming off Everest apex & high ridges + right-saddle volumetric mist
  const spindriftGeo = new THREE.PlaneGeometry(76, 22);
  const spindriftPlumes: Array<{
    mesh: THREE.Mesh;
    anchorX: number;
    anchorY: number;
    anchorZ: number;
    phase: number;
    span: number;
  }> = [];
  const summitPlumeAnchors: Array<[number, number, number, number]> = [
    [EVEREST_MASSIF_ANCHORS.everestApex.x + 28, EVEREST_MASSIF_ANCHORS.everestApex.y - 4, EVEREST_MASSIF_ANCHORS.everestApex.z - 8, 1.85],
    [EVEREST_MASSIF_ANCHORS.everestApex.x + 56, EVEREST_MASSIF_ANCHORS.everestApex.y - 16, EVEREST_MASSIF_ANCHORS.everestApex.z - 14, 1.55],
    [EVEREST_MASSIF_ANCHORS.lhotseShoulder.x + 22, EVEREST_MASSIF_ANCHORS.lhotseShoulder.y - 5, EVEREST_MASSIF_ANCHORS.lhotseShoulder.z - 6, 1.45],
    [-820, 342, -1240, 1.8], // Machapuchare twin spire
    [-560, 338, -1480, 1.8], // Ama Dablam spire
    [860, 340, -1270, 1.8],  // Makalu massif
  ];
  summitPlumeAnchors.forEach(([ax, ay, az, sc], idx) => {
    const plume = new THREE.Mesh(spindriftGeo, spindriftMat);
    plume.position.set(ax, ay, az);
    plume.scale.set(sc, sc * 0.75, 1);
    plume.rotation.y = 0.14 + idx * 0.04;
    plume.rotation.z = -0.34 + (idx % 2) * 0.06;
    group.add(plume);
    spindriftPlumes.push({
      mesh: plume,
      anchorX: ax,
      anchorY: ay,
      anchorZ: az,
      phase: idx * 1.37,
      span: 14 * sc,
    });
  });

  // Volumetric cloud/mist layers drifting gently across the right saddle between Nuptse Ridge & Everest Pyramid
  const saddleBillowMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    color: 0xf4f8ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const saddleGeo = new THREE.PlaneGeometry(118, 44);
  const saddlePuffs: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    driftAmp: number;
    speed: number;
    phase: number;
  }> = [];
  const saddleCenter = EVEREST_MASSIF_ANCHORS.rightSaddleMistCenter;
  const saddleOffsets: Array<[number, number, number, number, number]> = [
    [-72, -18, 35, 1.35, 0.0],
    [-24, -4, 14, 1.55, 0.9],
    [28, 12, -12, 1.85, 1.8],
    [86, 26, -34, 2.1, 2.6],
    [138, 18, -58, 1.95, 3.5],
    [48, -14, 28, 1.65, 4.3],
    [108, -2, -6, 1.8, 5.1],
    [-10, 22, -48, 1.45, 5.8],
  ];
  saddleOffsets.forEach(([ox, oy, oz, sc, phase], idx) => {
    const puff = new THREE.Mesh(saddleGeo, saddleBillowMat);
    const bx = saddleCenter.x + ox;
    const by = saddleCenter.y + oy;
    const bz = saddleCenter.z + oz;
    puff.position.set(bx, by, bz);
    puff.scale.set(sc, sc * 0.96, 1);
    puff.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.14;
    puff.rotation.z = Math.sin(idx) * 0.08;
    group.add(puff);
    saddlePuffs.push({
      mesh: puff,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      driftAmp: 22 + (idx % 3) * 8,
      speed: 0.11 + (idx % 4) * 0.025,
      phase,
    });
  });

  const baseTint = new THREE.Color(0xffffff);

  return {
    group,
    update: (elapsed: number, weather: WeatherKind = 'clear', alpenglowColor?: THREE.Color) => {
      const isFoggy = weather === 'foggy';
      const isMist = weather === 'mist';
      const isSnow = weather === 'snow';
      const dayLightScale = Math.min(1.0, Math.max(0.24, WORLD_HAZE_UNIFORMS.uSunColor.value.r * 0.5 + WORLD_HAZE_UNIFORMS.uSunColor.value.b * 0.5 + 0.18));
      cloudMat.opacity = (isFoggy ? 0.62 : isMist ? 0.50 : isSnow ? 0.44 : 0.30) * dayLightScale;
      mistMat.opacity = (isFoggy ? 0.54 : isMist ? 0.42 : isSnow ? 0.34 : 0.20) * dayLightScale;
      spindriftMat.opacity = (isSnow ? 0.62 : isFoggy ? 0.40 : 0.26) * dayLightScale;
      saddleBillowMat.opacity = (isFoggy ? 0.64 : isMist ? 0.54 : isSnow ? 0.46 : 0.38) * dayLightScale;

      if (alpenglowColor) {
        baseTint.setHex(0xffffff).lerp(alpenglowColor, 0.42);
        cloudMat.color.copy(baseTint);
        mistMat.color.copy(baseTint);
        spindriftMat.color.setHex(0xf6f9ff).lerp(alpenglowColor, 0.35);
        saddleBillowMat.color.setHex(0xf6f9ff).lerp(alpenglowColor, 0.28);
      } else {
        baseTint.setHex(0xf4f8ff).lerp(WORLD_HAZE_UNIFORMS.uHazeColor.value, 0.35);
        cloudMat.color.copy(baseTint);
        mistMat.color.copy(baseTint);
        spindriftMat.color.copy(baseTint);
        saddleBillowMat.color.copy(baseTint);
      }

      for (const b of banks) {
        const a = b.angle + elapsed * b.angSpeed;
        const y = b.baseY + Math.sin(elapsed * 0.32 + b.phase) * 3.2;
        b.obj.position.set(Math.cos(a) * b.radius, y, Math.sin(a) * b.radius);
        b.obj.lookAt(0, y, 0);
      }

      const windMul = isSnow ? 2.4 : 1.0;
      for (const p of spindriftPlumes) {
        const cycle = ((elapsed * 0.35 * windMul + p.phase) % 1);
        p.mesh.position.set(
          p.anchorX + 6 + cycle * p.span,
          p.anchorY + Math.sin(elapsed * 1.6 + p.phase) * 1.4 - cycle * 1.5,
          p.anchorZ - cycle * 3.5,
        );
      }

      for (const sp of saddlePuffs) {
        const driftX = Math.sin(elapsed * sp.speed + sp.phase) * sp.driftAmp;
        const liftY = Math.cos(elapsed * sp.speed * 0.8 + sp.phase) * 4.5;
        sp.mesh.position.set(sp.baseX + driftX, sp.baseY + liftY, sp.baseZ);
      }
    },
  };
}

export function sampleTerrainMeshHeight(
  terrainMesh: THREE.Mesh | undefined,
  x: number,
  z: number,
): number {
  const grid = terrainMesh?.userData?.terrainGrid as { size: number; segs: number } | undefined;
  const pos = terrainMesh?.geometry?.getAttribute('position');
  if (!grid || !pos) return groundHeightAt(x, z);

  const { size, segs } = grid;
  const half = size * 0.5;
  if (x < -half || x > half || z < -half || z > half) {
    return groundHeightAt(x, z);
  }

  const fx = THREE.MathUtils.clamp(((x + half) / size) * segs, 0, segs - 1e-6);
  const fz = THREE.MathUtils.clamp(((z + half) / size) * segs, 0, segs - 1e-6);
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const u = fx - ix;
  const v = fz - iz;
  const stride = segs + 1;

  const ya = pos.getY(ix + stride * iz);
  const yb = pos.getY(ix + stride * (iz + 1));
  const yc = pos.getY(ix + 1 + stride * (iz + 1));
  const yd = pos.getY(ix + 1 + stride * iz);

  if (u + v <= 1) {
    return ya * (1 - u - v) + yd * u + yb * v;
  }
  return yb * (1 - u) + yd * (1 - v) + yc * (u + v - 1);
}

/**
 * Natural multi-biome valley ground transitioning from moist Himalayan turf & moss (West)
 * across exposed river shingle/silt to sun-baked Tamil Nadu laterite loam (East).
 */
export function createDioramaTerrain(textures: ProceduralTextureSet): THREE.Mesh {
  textures.meadowMap.repeat.set(248, 248);
  textures.meadowNormal.repeat.set(248, 248);
  textures.meadowRough.repeat.set(248, 248);

  const size = 1880;
  const segs = 560;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  if (geo.attributes.uv) {
    geo.setAttribute('uv1', geo.attributes.uv.clone());
  }

  const roadSamples = sampleRoadPoints();
  const roadGrid = buildRoadSampleGrid(roadSamples, 10);
  const landmarkClearZones = [
    { x: SPAWN_POSITION.x, z: SPAWN_POSITION.z, r: 12 },
    ...LANDMARKS.map((lm) => ({
      x: lm.position.x,
      z: lm.position.z,
      r:
        lm.id === 'janaki-mandir'
          ? 58
          : lm.id === 'lumbini-buddha'
            ? 92
            : lm.id === 'kathmandu-stupa'
              ? 88
              : lm.id === 'boudhanath-stupa'
                ? 68
                : lm.id === 'aniflow-studio'
                  ? 50
                  : lm.id === 'agent-infra-monolith'
                    ? 130
                    : lm.id === 'vit-vellore-tower'
                      ? 42
                        : lm.id === 'nova-experience-campus'
                          ? 40
                          : lm.id === 'recruiter-beacon'
                            ? 38
                            : 20,
    })),
  ];

  const pos = geo.attributes.position;
  const roadDistCache = new Float32Array(pos.count);
  const pondMaskCache = new Uint8Array(pos.count);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = groundHeightAt(x, z, { includeBridges: false });
    const jx = x + 92;
    const jz = z - 92;
    const underChowk = jx >= -56.5 && jx <= 38.2 && jz >= 15.5 && jz <= 57.6;
    const underPlinth = Math.abs(jx) <= 25.2 && jz >= -22.0 && jz <= 19.0;
    const underCompoundWalk =
      (jx >= -56.8 && jx <= 38.4 && jz >= -34.8 && jz <= -29.8) ||
      (jx >= -56.8 && jx <= -52.2 && jz >= -30.5 && jz <= 25.6) ||
      (jx >= 34.0 && jx <= 38.4 && jz >= -30.5 && jz <= 16.0);
    const underBridgeWalk =
      (jx >= -28.6 && jx <= -25.0 && jz >= -25.7 && jz <= 15.6) ||
      (jx >= 25.0 && jx <= 28.6 && jz >= -25.7 && jz <= 15.6) ||
      (jx >= -53.0 && jx <= 34.6 && jz >= -25.7 && jz <= -21.9) ||
      (jx >= -2.2 && jx <= 2.2 && jz >= -30.2 && jz <= -25.5) ||
      (jx >= 28.4 && jx <= 34.4 && jz >= -6.2 && jz <= -0.8) ||
      (jx >= -52.8 && jx <= -34.0 && jz >= 2.8 && jz <= 25.5) ||
      (jx >= -34.2 && jx <= -28.4 && jz >= 14.1 && jz <= 17.9);
    const underGangaSagarBasin = jx >= -51.6 && jx <= -37.4 && jz >= 7.2 && jz <= 24.8;
    const lx = x - LUMBINI_SACRED_POND.centerX;
    const lz = z - LUMBINI_SACRED_POND.centerZ;
    const underPushkariniBasin = lx >= -3.2 && lx <= 23.2 && lz >= 7.5 && lz <= 25.5;
    const underMayaPit = Math.abs(lx) <= 17.5 && lz >= -33.5 && lz <= -10.5;
    const underMayaRamp = Math.abs(lx) <= 2.35 && lz > -10.5 && lz <= -1.8;
    const underLumbiniPlaza = lx >= -44.2 && lx <= 44.2 && lz >= -44.2 && lz <= 52.2;
    const inInnerPondIsland =
      x > LUMBINI_SACRED_POND.innerMinX - 0.35 &&
      x < LUMBINI_SACRED_POND.innerMaxX + 0.35 &&
      z > LUMBINI_SACRED_POND.innerMinZ - 0.35 &&
      z < LUMBINI_SACRED_POND.innerMaxZ + 0.35;
    const inSurroundingPond =
      !inInnerPondIsland &&
      x >= LUMBINI_SACRED_POND.outerMinX - 0.15 &&
      x <= LUMBINI_SACRED_POND.outerMaxX + 0.15 &&
      z >= LUMBINI_SACRED_POND.outerMinZ - 0.45 &&
      z <= LUMBINI_SACRED_POND.outerMaxZ + 0.15;
    const onSacredBridge =
      isOnLumbiniSacredBridge(x, z) &&
      x >= LUMBINI_SACRED_POND.outerMinX + 0.85 &&
      x <= LUMBINI_SACRED_POND.outerMaxX - 0.85 &&
      z >= LUMBINI_SACRED_POND.outerMinZ + 0.85 &&
      z <= LUMBINI_SACRED_POND.outerMaxZ - 0.85;
    const onBridgePier = isOnLumbiniBridgeAbutmentPier(x, z);
    const underLumbiniOuterPromenade =
      !inSurroundingPond &&
      !onSacredBridge &&
      !onBridgePier &&
      ((Math.abs(lx) <= 4.0 && lz >= 60.2 && lz <= LUMBINI_FENCE_BOUNDS.localMaxZ + 2.2) ||
        (Math.abs(lx) <= 4.0 && lz >= LUMBINI_FENCE_BOUNDS.localMinZ - 2.2 && lz <= -52.2) ||
        (Math.abs(lz - 4.0) <= 3.0 && lx >= 50.2 && lx <= LUMBINI_FENCE_BOUNDS.localMaxX + 2.2));
    // Carve Peace Canal strictly inside/under stone coping walls underneath Maitri Peace Bridge
    const underPeaceCanal =
      x >= LUMBINI_PEACE_CANAL.minX - 0.10 &&
      x <= LUMBINI_PEACE_CANAL.maxX + 0.10 &&
      z >= LUMBINI_PEACE_CANAL.minZ - 0.45 &&
      z <= LUMBINI_PEACE_CANAL.maxZ + 0.15;
    const underWestPeaceWalk =
      x >= LUMBINI_FENCE_BOUNDS.minX - 2.2 &&
      x <= LUMBINI_SACRED_POND.outerMinX - 0.4 &&
      Math.abs(z - LUMBINI_PEACE_CANAL.bridgeCenterZ) <= 3.1;

    const roadInfo =
      x > -470 && x < 640 && z > -340 && z < 465 ? nearestRoadInfoFast(x, z, roadGrid) : { dist: 99, roadY: 0 };
    const roadDist = roadInfo.dist;
    roadDistCache[i] = roadDist;

    const underPashupatiAryaghat =
      x > 26.0 && x < 41.5 && z >= 224.0 && z <= 376.0;
    const underPashupatiDeck =
      (x >= -100.5 && x <= 26.0 && z >= 236.0 && z <= 364.0) ||
      (Math.abs(x + 28.0) <= 4.8 &&
        ((z >= 232.0 && z < 236.0) || (z > 364.0 && z <= 368.0))) ||
      (x >= 41.5 && x <= 62.5 && z >= 236.0 && z <= 364.0);
    const inBoudhaClear = isInBoudhaPrecinct(x, z, 2.5);
    const inPumdikotClear = isInPumdikotPrecinct(x, z, 2.5);
    const inEastPortfolioClear =
      isInEastPortfolioPrecinct(x, z, 2.5) ||
      isInEastPortfolioHardSurface(x, z);
    const underPumdikotShivakunda =
      Math.abs(x - (PUMDIKOT_COMPLEX.centerX + PUMDIKOT_COMPLEX.pondLocalX)) <= PUMDIKOT_COMPLEX.pondWaterHalf - 0.15 &&
      Math.abs(z - (PUMDIKOT_COMPLEX.centerZ + PUMDIKOT_COMPLEX.pondLocalZ)) <= PUMDIKOT_COMPLEX.pondWaterHalf - 0.15;

    const inWaterBasin =
      underPeaceCanal ||
      inSurroundingPond ||
      underPushkariniBasin ||
      underGangaSagarBasin ||
      underPumdikotShivakunda;
    const isStructuralClear =
      inWaterBasin ||
      onBridgePier ||
      onSacredBridge ||
      underMayaPit ||
      underMayaRamp ||
      underPlinth ||
      underChowk ||
      underCompoundWalk ||
      underBridgeWalk ||
      underLumbiniPlaza ||
      underLumbiniOuterPromenade ||
      underWestPeaceWalk ||
      underPashupatiAryaghat ||
      underPashupatiDeck ||
      inBoudhaClear ||
      inPumdikotClear ||
      inEastPortfolioClear;
    if (isStructuralClear) {
      pondMaskCache[i] = inWaterBasin ? 2 : 1;
    }

    if (underPumdikotShivakunda) {
      y = -1.15;
    } else if (inBoudhaClear || inPumdikotClear || inEastPortfolioClear) {
      // Preserve carved flat Boudhanath Kora, Pumdikot View & East Portfolio Precinct Plazas
    } else if (underPashupatiAryaghat) {
      // Preserve smooth carved Bagmati river channel & 14m transitions from carvePashupatinathGround
      y = Math.min(y, 0.25);
    } else if (underPashupatiDeck) {
      y = 0.18;
    } else if (underPeaceCanal) {
      y = -1.15;
    } else if (inSurroundingPond || onSacredBridge) {
      y = -0.9;
    } else if (onBridgePier) {
      y = 0.34;
    } else if (underPushkariniBasin) {
      y = -0.82;
    } else if (underGangaSagarBasin) {
      y = -0.48;
    } else if (underMayaPit) {
      y = -0.95;
    } else if (underPlinth || underMayaRamp) {
      y = 0.08;
    } else if (
      underChowk ||
      underCompoundWalk ||
      underBridgeWalk ||
      underLumbiniPlaza ||
      underLumbiniOuterPromenade ||
      underWestPeaceWalk
    ) {
      y = 0.14;
    } else if (isOnBridgeDeck(x, z)) {
      // Keep natural carved river channel completely open beneath the suspension bridge
      const distBridgeRiver = Math.abs(x - getRiverCenterX(z));
      if (distBridgeRiver < 5.6) {
        y = Math.min(y, -0.58);
      }
    } else if (
      roadDist < 8.5 &&
      Math.abs(x - getRiverCenterX(z)) > 11.2 &&
      !(x >= BRIDGE_BOUNDS.minX - 6.5 && x <= BRIDGE_BOUNDS.maxX + 6.5 && Math.abs(z - BRIDGE_BOUNDS.centerZ) < 6.0)
    ) {
      // Grade terrain smoothly along the road corridor & verge shoulders so roads sit flush with rolling meadow terrain
      if (roadDist <= 2.78) {
        y = roadInfo.roadY - 0.036;
      } else {
        const shoulderT = THREE.MathUtils.smoothstep(roadDist, 2.78, 8.5);
        y = THREE.MathUtils.lerp(roadInfo.roadY - 0.008, y, shoulderT);
      }
    } else {
      // High-density subtle micro-relief across natural valley turf, riverbanks & rocky foothills
      const distRiver = Math.abs(x - getRiverCenterX(z));
      const inPark = x >= -392 && x <= -196 && z >= 12 && z <= 188;
      let landmarkClear = 1.0;
      for (let li = 0; li < landmarkClearZones.length; li++) {
        const lzZone = landmarkClearZones[li];
        const ld = Math.hypot(x - lzZone.x, z - lzZone.z);
        if (ld < lzZone.r + 7) {
          landmarkClear = Math.min(
            landmarkClear,
            THREE.MathUtils.smoothstep(ld, lzZone.r, lzZone.r + 7),
          );
          if (landmarkClear <= 0.001) break;
        }
      }
      let riverBridgeClear =
        (x > BRIDGE_BOUNDS.minX - 6 &&
          x < BRIDGE_BOUNDS.maxX + 6 &&
          Math.abs(z - BRIDGE_BOUNDS.centerZ) < 6.5) ||
        (x > 25.0 && x < 44.0 && Math.abs(z - 300.0) < 7.5)
          ? 0
          : 1;
      for (let fi = 0; fi < RIVER_FOOTBRIDGES.length && riverBridgeClear > 0; fi++) {
        const fb = RIVER_FOOTBRIDGES[fi];
        if (Math.abs(z - fb.centerZ) < 6.0 && distRiver < fb.spanHalfX + 4.5) {
          riverBridgeClear = 0;
        }
      }
      const roadFade = THREE.MathUtils.smoothstep(roadDist, 3.6, 7.2);
      const riverFade = THREE.MathUtils.smoothstep(distRiver, 7.5, 13.5);
      const meltCheck = evaluateGlacialMeltwaterField(x, z);
      const meltFade = meltCheck ? THREE.MathUtils.smoothstep(meltCheck.distFromWaterEdge, 2.2, 5.4) : 1.0;
      const parkScale = inPark ? 0.0 : 1.0;
      const reliefMask = landmarkClear * roadFade * riverFade * meltFade * riverBridgeClear * parkScale;

      if (reliefMask > 0.005) {
        const foothillBoost = 1 + THREE.MathUtils.smoothstep(Math.hypot(x, z), 475, 585) * 1.65;
        const undulation =
          Math.sin(x * 0.23 + z * 0.16) * 0.105 +
          Math.cos(x * 0.51 - z * 0.41) * 0.068 +
          Math.sin(x * 0.94 + z * 0.87) * 0.042;
        y += undulation * reliefMask * foothillBoost;
      }
    }
    if (z >= RIVER_EXTENT.minZ - 2 && z <= RIVER_EXTENT.maxZ + 2 && (z < 234 || z > 366)) {
      const riverCenterX = getRiverCenterX(z);
      const dxR = x - riverCenterX;
      const distR = Math.abs(dxR);
      const sideR: -1 | 1 = dxR < 0 ? -1 : 1;
      const hwR = getRiverHalfWidthAt(z, sideR);
      const pashFade =
        z >= 220 && z < 234
          ? 1 - THREE.MathUtils.smoothstep(z, 220, 234)
          : z > 366 && z <= 380
            ? THREE.MathUtils.smoothstep(z, 366, 380)
            : 1.0;
      if (distR < hwR + 4.4 && pashFade > 0.001) {
        const subBed = Math.min(getSculptedRiverBedY(x, z) - 0.18, distR <= hwR + 2.05 ? -0.46 : 99);
        const innerKeep = (distR <= hwR + 2.35 ? 1.0 : 1.0 - THREE.MathUtils.smoothstep(distR, hwR + 2.35, hwR + 4.4)) * pashFade;
        y = Math.min(y, THREE.MathUtils.lerp(y, subBed, innerKeep));
      }
    }
    pos.setY(i, y);
  }

  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const terrainMix = new Float32Array(pos.count * 3);
  const snowMaskAttr = new Float32Array(pos.count);

  const parkTint = new THREE.Color(0x6e984c);
  const vergeTint = new THREE.Color(0x4f6137);
  const rockSlopeTint = new THREE.Color(0x95948f);
  const riverWetTint = new THREE.Color(0x94988e);
  const riverBankTint = new THREE.Color(0xada99e);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const roadDist = roadDistCache[i];
    const clearFlag = pondMaskCache[i];
    const slope = 1 - THREE.MathUtils.clamp(norm.getY(i), 0, 1);

    const riverCenterX = getRiverCenterX(z);
    const distRiver = Math.abs(x - riverCenterX);
    const eastBankBlend = THREE.MathUtils.smoothstep(x - riverCenterX, 4.5, 22.0);
    const outerFoothillBlend = THREE.MathUtils.smoothstep(Math.hypot(x, z), 515, 625);
    const northSlopeBlend = THREE.MathUtils.smoothstep(-z, 310, 420);

    // Compute per-vertex surface mix: [grass, pebble, rock]
    let wPebble = 0;
    let wRock = 0;

    if (clearFlag === 2) {
      wPebble = 0.86;
      wRock = 0.14;
    } else if (clearFlag === 3) {
      wPebble = 0.08;
      wRock = THREE.MathUtils.smoothstep(slope, 0.14, 0.42) * 0.52;
    } else if (distRiver < 9.6 && z >= RIVER_EXTENT.minZ - 6 && z <= RIVER_EXTENT.maxZ + 8) {
      wPebble = 1 - THREE.MathUtils.smoothstep(distRiver, 5.4, 9.6);
      wRock =
        distRiver < 5.6
          ? 0
          : THREE.MathUtils.smoothstep(slope, 0.045, 0.18) * 0.58;
    } else {
      const dryGravelPocket =
        Math.max(0, Math.sin(x * 0.045 + z * 0.038) * Math.cos(x * 0.029 - z * 0.052)) *
        eastBankBlend *
        (clearFlag === 0 && roadDist > 5.0 ? 0.42 : 0);
      wPebble = Math.max(wPebble, dryGravelPocket);

      const slopeRock = THREE.MathUtils.smoothstep(slope, 0.045, 0.19);
      const foothillRock = outerFoothillBlend * 0.68 + northSlopeBlend * 0.56;
      const roadVergeRockSuppress = THREE.MathUtils.smoothstep(roadDist, 3.0, 6.2);
      wRock = Math.min(1, slopeRock * 0.92 + foothillRock * (0.45 + 0.55 * slopeRock)) * roadVergeRockSuppress;

      // Keep manicured Lumbini Sacred Garden outer lawns 100% pure turf right up to pool coping walls
      if (
        x >= LUMBINI_FENCE_BOUNDS.minX - 1.5 &&
        x <= LUMBINI_FENCE_BOUNDS.maxX + 1.5 &&
        z >= LUMBINI_FENCE_BOUNDS.minZ - 1.5 &&
        z <= LUMBINI_FENCE_BOUNDS.maxZ + 1.5
      ) {
        wPebble = 0;
        wRock = 0;
      }
    }

    const meltCheck = evaluateGlacialMeltwaterField(x, z);
    if (meltCheck && meltCheck.distFromWaterEdge < 4.2) {
      const bankWobble = Math.sin(x * 0.27 + z * 0.21) * 0.55 + Math.cos(x * 0.51 - z * 0.44) * 0.30;
      const bankSpan = Math.max(1.3, 2.35 + bankWobble);
      const streamPeb = 1 - THREE.MathUtils.smoothstep(meltCheck.distFromWaterEdge, 0.45, bankSpan);
      const moraineRock = THREE.MathUtils.smoothstep(meltCheck.distFromWaterEdge, 1.0, 3.85) * 0.48;
      wPebble = Math.max(wPebble, streamPeb * 0.94);
      wRock = Math.max(wRock, moraineRock);
    }

    const totalPR = wPebble + wRock;
    if (totalPR > 1.0) {
      wPebble /= totalPR;
      wRock /= totalPR;
    }
    const wGrass = Math.max(0, 1.0 - wPebble - wRock);
    const sumW = wGrass + wPebble + wRock || 1;
    const ng = wGrass / sumW;
    const np = wPebble / sumW;
    const nr = wRock / sumW;
    terrainMix[i * 3] = ng;
    terrainMix[i * 3 + 1] = np;
    terrainMix[i * 3 + 2] = nr;
    snowMaskAttr[i] = 0;

    // Color tint per layer so grass has valley biome warmth while pebble & rock keep clean mineral hues
    if (clearFlag === 2) {
      _color.setRGB(0.56, 0.64, 0.64);
    } else if (clearFlag === 3) {
      _color.setRGB(0.76, 0.90, 0.68).lerp(parkTint, 0.34);
      if (nr > 0.05) {
        _color.lerp(rockSlopeTint, nr * 0.68);
      }
    } else if (distRiver < 8.4 && z >= RIVER_EXTENT.minZ - 6 && z <= RIVER_EXTENT.maxZ + 8) {
      const shoreT = THREE.MathUtils.smoothstep(distRiver, 3.2, 8.4);
      _color.copy(riverWetTint).lerp(riverBankTint, shoreT);
    } else {
      _color.setRGB(
        THREE.MathUtils.lerp(0.84, 1.08, eastBankBlend),
        THREE.MathUtils.lerp(0.92, 0.92, eastBankBlend),
        THREE.MathUtils.lerp(0.75, 0.68, eastBankBlend),
      );
      if (
        x >= LUMBINI_FENCE_BOUNDS.minX - 6 &&
        x <= LUMBINI_FENCE_BOUNDS.maxX + 6 &&
        z >= LUMBINI_FENCE_BOUNDS.minZ - 6 &&
        z <= LUMBINI_FENCE_BOUNDS.maxZ + 6 &&
        (clearFlag === 0 || clearFlag === 1)
      ) {
        const parkDx =
          x < LUMBINI_FENCE_BOUNDS.minX
            ? LUMBINI_FENCE_BOUNDS.minX - x
            : x > LUMBINI_FENCE_BOUNDS.maxX
              ? x - LUMBINI_FENCE_BOUNDS.maxX
              : 0;
        const parkDz =
          z < LUMBINI_FENCE_BOUNDS.minZ
            ? LUMBINI_FENCE_BOUNDS.minZ - z
            : z > LUMBINI_FENCE_BOUNDS.maxZ
              ? z - LUMBINI_FENCE_BOUNDS.maxZ
              : 0;
        const parkLawnBlend = 1 - THREE.MathUtils.smoothstep(Math.hypot(parkDx, parkDz), 0, 10);
        _color.lerp(parkTint, parkLawnBlend * 0.34);
      }
      if (roadDist < 4.0) {
        const vergeBlend = 1 - THREE.MathUtils.smoothstep(roadDist, 2.2, 4.0);
        _color.lerp(vergeTint, vergeBlend * 0.18);
      }
      if (nr > 0.05) {
        _color.lerp(rockSlopeTint, nr * 0.8);
      }
      if (meltCheck && meltCheck.distFromWaterEdge < 4.8) {
        const meltFade = 1 - THREE.MathUtils.smoothstep(meltCheck.distFromWaterEdge, 0.8, 4.8);
        const shoreTint = THREE.MathUtils.smoothstep(meltCheck.distFromWaterEdge, -0.2, 2.2);
        const mR = THREE.MathUtils.lerp(riverWetTint.r, riverBankTint.r, shoreTint);
        const mG = THREE.MathUtils.lerp(riverWetTint.g, riverBankTint.g, shoreTint);
        const mB = THREE.MathUtils.lerp(riverWetTint.b, riverBankTint.b, shoreTint);
        _color.setRGB(
          THREE.MathUtils.lerp(_color.r, mR, meltFade),
          THREE.MathUtils.lerp(_color.g, mG, meltFade),
          THREE.MathUtils.lerp(_color.b, mB, meltFade),
        );
      }
    }

    colors[i * 3] = _color.r;
    colors[i * 3 + 1] = _color.g;
    colors[i * 3 + 2] = _color.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aTerrainMix', new THREE.BufferAttribute(terrainMix, 3));
  geo.setAttribute('aSnowMask', new THREE.BufferAttribute(snowMaskAttr, 1));

  const mat = new THREE.MeshStandardMaterial({
    map: textures.meadowMap,
    normalMap: textures.meadowNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.meadowRough,
    aoMap: textures.meadowAo ?? textures.meadowRough,
    aoMapIntensity: 0.76,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.02,
  });
  applyTerrainMultiLayerShader(mat, textures, { isHimalayas: false });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.terrainGrid = { size, segs };

  const fullIndex = geo.getIndex();
  if (fullIndex) {
    const tilesPerSide = 8;
    const tileSegs = segs / tilesPerSide;
    const stride = segs + 1;
    const posArr = pos.array as Float32Array;
    for (let tz = 0; tz < tilesPerSide; tz++) {
      for (let tx = 0; tx < tilesPerSide; tx++) {
        const zStart = tz * tileSegs;
        const xStart = tx * tileSegs;
        const tileIndices = new Uint32Array(tileSegs * tileSegs * 6);
        let ptr = 0;
        let minX = Infinity;
        let minY = Infinity;
        let minZ = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        let maxZ = -Infinity;
        for (let iz = zStart; iz <= zStart + tileSegs; iz++) {
          for (let ix = xStart; ix <= xStart + tileSegs; ix++) {
            const vIdx = (ix + stride * iz) * 3;
            const vx = posArr[vIdx];
            const vy = posArr[vIdx + 1];
            const vz = posArr[vIdx + 2];
            if (vx < minX) minX = vx;
            if (vy < minY) minY = vy;
            if (vz < minZ) minZ = vz;
            if (vx > maxX) maxX = vx;
            if (vy > maxY) maxY = vy;
            if (vz > maxZ) maxZ = vz;
          }
          if (iz < zStart + tileSegs) {
            const rowSrcStart = (iz * segs + xStart) * 6;
            const rowSrcEnd = rowSrcStart + tileSegs * 6;
            for (let k = rowSrcStart; k < rowSrcEnd; k++) {
              tileIndices[ptr++] = fullIndex.getX(k);
            }
          }
        }
        const tileGeo = new THREE.BufferGeometry();
        tileGeo.setAttribute('position', geo.getAttribute('position'));
        tileGeo.setAttribute('normal', geo.getAttribute('normal'));
        tileGeo.setAttribute('uv', geo.getAttribute('uv'));
        const uv1Attr = geo.getAttribute('uv1');
        if (uv1Attr) tileGeo.setAttribute('uv1', uv1Attr);
        tileGeo.setAttribute('color', geo.getAttribute('color'));
        tileGeo.setAttribute('aTerrainMix', geo.getAttribute('aTerrainMix'));
        tileGeo.setAttribute('aSnowMask', geo.getAttribute('aSnowMask'));
        tileGeo.setIndex(new THREE.BufferAttribute(tileIndices, 1));
        tileGeo.boundingBox = new THREE.Box3(
          new THREE.Vector3(minX, minY, minZ),
          new THREE.Vector3(maxX, maxY, maxZ),
        );
        tileGeo.boundingSphere = tileGeo.boundingBox.getBoundingSphere(new THREE.Sphere());
        const tileMesh = new THREE.Mesh(tileGeo, mat);
        tileMesh.receiveShadow = true;
        tileMesh.userData.isTerrainTile = true;
        tileMesh.userData.nonCollidable = true;
        mesh.add(tileMesh);
      }
    }
    geo.setDrawRange(0, 0);
  }
  return mesh;
}

/**
 * Lush, dense Bruno-Simon-inspired reactive meadow grass tufts, swaying riverbank reeds,
 * and meadow wildflowers with root-to-tip gradients, rolling wind waves, and player/prop bending.
 */
export function createInstancedGrassField(terrainMesh?: THREE.Mesh): AnimatedGrassController {
  const group = new THREE.Group();
  group.userData.nonCollidable = true;
  const roadSamples = sampleRoadPoints();
  const roadGrid = buildRoadSampleGrid(roadSamples, 10);
  const plazas = [
    { x: SPAWN_POSITION.x, z: SPAWN_POSITION.z, r: 8.8 },
    ...LANDMARKS.filter(
      (lm) => lm.id === 'janaki-mandir' || lm.id === 'lumbini-buddha',
    ).map((lm) => ({
      x: lm.position.x,
      z: lm.position.z,
      r: lm.id === 'janaki-mandir' ? 32 : 60,
    })),
  ];

  const GRASS_INTERACTOR_SLOTS = 6;
  const uTime = { value: 0 };
  const uPlayerPos = { value: new THREE.Vector3(0, -999, 0) };
  const uPlayerMove = { value: new THREE.Vector3(0, 0, 0) }; // (vx, vz, speed)
  const uMeadowActivity = { value: 0 };
  const uInteractors = {
    value: Array.from({ length: GRASS_INTERACTOR_SLOTS }, () => new THREE.Vector4(0, -999, 0, 0)),
  };

  const pebbleSpots: Array<{ x: number; z: number; scale: number; rot: number }> = [];

  const isExcludedFloraPoint = (px: number, pz: number, roadClearDist: number): { excluded: boolean; roadD: number; distRiver: number } => {
    const riverCenterX = getRiverCenterX(pz);
    const distRiver = Math.abs(px - riverCenterX);
    if (pz >= RIVER_EXTENT.minZ - 4 && pz <= RIVER_EXTENT.maxZ + 4 && distRiver < 8.1) {
      return { excluded: true, roadD: 99, distRiver };
    }
    const meltFlora = evaluateGlacialMeltwaterField(px, pz);
    if (meltFlora && meltFlora.distFromWaterEdge < 2.15) {
      return { excluded: true, roadD: 99, distRiver };
    }
    if (
      pz >= GLACIAL_SHARD_SOURCE_BOUNDS.minZ - 4 &&
      pz <= GLACIAL_SHARD_SOURCE_BOUNDS.maxZ + 2 &&
      px >= GLACIAL_SHARD_SOURCE_BOUNDS.minX - 4 &&
      px <= GLACIAL_SHARD_SOURCE_BOUNDS.maxX + 4
    ) {
      if (pz < -514) return { excluded: true, roadD: 99, distRiver };
      if (isPointBlockedByGlacialObstacle(px, pz, 0.85)) {
        return { excluded: true, roadD: 99, distRiver };
      }
    }
    if (
      px > BRIDGE_BOUNDS.minX - 4.5 &&
      px < BRIDGE_BOUNDS.maxX + 4.5 &&
      Math.abs(pz - BRIDGE_BOUNDS.centerZ) < 7.6
    ) {
      return { excluded: true, roadD: 99, distRiver };
    }
    for (let fi = 0; fi < RIVER_FOOTBRIDGES.length; fi++) {
      const fb = RIVER_FOOTBRIDGES[fi];
      if (
        Math.abs(pz - fb.centerZ) < 4.4 &&
        Math.abs(px - getRiverCenterX(fb.centerZ)) < fb.spanHalfX + 3.6
      ) {
        return { excluded: true, roadD: 99, distRiver };
      }
    }
    if (px > -152 && px < -50 && pz > 54.5 && pz < 153) {
      return { excluded: true, roadD: 99, distRiver };
    }
    if (
      px >= LUMBINI_FENCE_BOUNDS.minX - 2.5 &&
      px <= LUMBINI_FENCE_BOUNDS.maxX + 2.5 &&
      pz >= LUMBINI_FENCE_BOUNDS.minZ - 2.5 &&
      pz <= LUMBINI_FENCE_BOUNDS.maxZ + 2.5
    ) {
      return { excluded: true, roadD: 99, distRiver };
    }
    if (px >= -102.5 && px <= PASHUPATI_COMPLEX.eastBankMaxX + 1.5 && pz >= 230 && pz <= 370) {
      return { excluded: true, roadD: 99, distRiver };
    }
    const bLx = px - BOUDHA_COMPLEX.centerX;
    const bLz = pz - BOUDHA_COMPLEX.centerZ;
    const inBoudhaGateApron =
      (Math.abs(bLx) <= 5.8 && bLz >= BOUDHA_COMPLEX.halfSize && bLz <= BOUDHA_COMPLEX.halfSize + 7.6) ||
      (Math.abs(bLz) <= 5.4 && bLx >= BOUDHA_COMPLEX.halfSize && bLx <= BOUDHA_COMPLEX.halfSize + 7.6) ||
      (Math.abs(bLx) <= 5.4 && bLz <= -BOUDHA_COMPLEX.halfSize && bLz >= -BOUDHA_COMPLEX.halfSize - 7.6);
    const inPumdikotGateApron =
      Math.abs(px - PUMDIKOT_COMPLEX.centerX) <= 4.8 &&
      pz >= PUMDIKOT_COMPLEX.centerZ &&
      pz <= PUMDIKOT_COMPLEX.centerZ + PUMDIKOT_COMPLEX.halfZ + 7.2;
    if (
      isInBoudhaPrecinct(px, pz, 1.4) ||
      inBoudhaGateApron ||
      isInBoudhaHardSurface(px, pz) ||
      isInPumdikotPrecinct(px, pz, 1.4) ||
      inPumdikotGateApron ||
      isInPumdikotHardSurface(px, pz) ||
      isInEastPortfolioPrecinct(px, pz, 2.0) ||
      isInEastPortfolioHardSurface(px, pz)
    ) {
      return { excluded: true, roadD: 99, distRiver };
    }
    for (const art of OUTER_TEMPLE_ARTIFACT_SPOTS) {
      if (Math.hypot(px - art.x, pz - art.z) <= 1.95 * art.scale) {
        return { excluded: true, roadD: 99, distRiver };
      }
    }
    for (const pl of plazas) {
      if (Math.hypot(px - pl.x, pz - pl.z) < pl.r) {
        return { excluded: true, roadD: 99, distRiver };
      }
    }
    const ndx = px + 1.55;
    const ndz = pz + 2.65;
    const nlx = ndx * Math.cos(0.14) - ndz * Math.sin(0.14);
    const nlz = ndx * Math.sin(0.14) + ndz * Math.cos(0.14);
    if (Math.abs(nlx) <= 3.35 && Math.abs(nlz) <= 1.05) {
      return { excluded: true, roadD: 99, distRiver };
    }
    const roadD = minDistanceToRoadsFast(px, pz, roadGrid);
    if (roadD < roadClearDist) return { excluded: true, roadD, distRiver };
    return { excluded: false, roadD, distRiver };
  };

  const roadClearance = 2.92;
  const tryPushPebble = (x: number, z: number, seedIdx: number) => {
    if (pebbleSpots.length >= 480 || seedIdx % 16 !== 0) return;
    const check = isExcludedFloraPoint(x, z, roadClearance);
    if (check.excluded) return;
    const nearVerge = check.roadD < 7.8;
    const nearRiver = check.distRiver < 12.2;
    if (!nearVerge && !nearRiver) return;
    const px = x - 0.15;
    const pz = z + 0.15;
    if (!isExcludedFloraPoint(px, pz, roadClearance).excluded) {
      pebbleSpots.push({
        x: px,
        z: pz,
        scale: 0.8 + ((seedIdx * 11) % 48) / 100,
        rot: (seedIdx * 0.8) % (Math.PI * 2),
      });
    }
  };

  for (let ri = 0; ri < roadSamples.length && pebbleSpots.length < 480; ri += 2) {
    const rs = roadSamples[ri];
    const next = roadSamples[Math.min(roadSamples.length - 1, ri + 1)];
    const tx = next.x - rs.x;
    const tz = next.z - rs.z;
    const tLen = Math.hypot(tx, tz) || 1;
    const nx = -tz / tLen;
    const nz = tx / tLen;
    for (const side of [-1, 1]) {
      for (let tier = 0; tier < 3; tier++) {
        const idx = ri * 6 + (side > 0 ? 3 : 0) + tier;
        const lat = (2.98 + tier * 1.25 + ((idx * 37) % 100) * 0.011) * side;
        const along = (((idx * 53) % 100) / 100 - 0.5) * 1.4;
        const gx = rs.x + nx * lat + (tx / tLen) * along;
        const gz = rs.z + nz * lat + (tz / tLen) * along;
        tryPushPebble(gx, gz, idx);
      }
    }
  }

  const goldenAngle = 2.39996323;
  const heroAttempts = 12000;
  for (let i = 0; i < heroAttempts && pebbleSpots.length < 480; i++) {
    const angle = i * goldenAngle + 0.31;
    const t = (i + 0.5) / heroAttempts;
    const radius = 7.8 + Math.sqrt(t) * 76.0;
    const jx = Math.sin(i * 19.31) * 0.65;
    const jz = Math.cos(i * 41.73) * 0.65;
    tryPushPebble(Math.cos(angle) * radius + jx, Math.sin(angle) * radius + jz, i + 7000);
  }

  const valleyAttempts = 36000;
  for (let i = 0; i < valleyAttempts && pebbleSpots.length < 480; i++) {
    const angle = i * goldenAngle;
    const t = (i + 0.5) / valleyAttempts;
    const radius = 14.0 + Math.sqrt(t) * 475.0;
    const jx = Math.sin(i * 12.9898) * 1.45;
    const jz = Math.cos(i * 78.233) * 1.45;
    const x = Math.cos(angle) * radius + jx;
    const z = Math.sin(angle) * radius + jz;
    tryPushPebble(x, z, i + 25000);
  }

  if (pebbleSpots.length > 0) {
    const pebGeo = new THREE.IcosahedronGeometry(0.14, 1);
    const pebMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
    });
    const pebMesh = new THREE.InstancedMesh(pebGeo, pebMat, pebbleSpots.length);
    pebbleSpots.forEach((pb, idx) => {
      const y = sampleTerrainMeshHeight(terrainMesh, pb.x, pb.z);
      _vec3.set(pb.x, y - 0.008, pb.z);
      _quat.setFromEuler(_euler.set(idx * 0.3, pb.rot, idx * 0.2));
      _scale.set(pb.scale * 1.25, pb.scale * 0.45, pb.scale * 0.95);
      _mat4.compose(_vec3, _quat, _scale);
      pebMesh.setMatrixAt(idx, _mat4);
      _color.setHex(idx % 2 === 0 ? 0x7a7e82 : 0x8a8175);
      pebMesh.setColorAt(idx, _color);
    });
    pebMesh.instanceMatrix.needsUpdate = true;
    if (pebMesh.instanceColor) pebMesh.instanceColor.needsUpdate = true;
    pebMesh.computeBoundingSphere();
    group.add(pebMesh);
  }

  return {
    group,
    getShaderUniforms: () => ({
      uTime,
      uPlayerPos,
      uPlayerMove,
      uMeadowActivity,
    }),
    setQuality: (_preset: GraphicsQualityPreset) => {
      // Grass tufts and wildflowers intentionally removed across the world.
    },
    update: (
      elapsed: number,
      playerPos?: THREE.Vector3,
      interactors?: GrassInteractor[],
      playerMove?: THREE.Vector3,
      meadowActivity = 0,
    ) => {
      uTime.value = elapsed;
      if (playerPos) {
        uPlayerPos.value.copy(playerPos);
      }
      if (playerMove) {
        uPlayerMove.value.copy(playerMove);
      }
      uMeadowActivity.value = meadowActivity;
      for (let i = 0; i < GRASS_INTERACTOR_SLOTS; i++) {
        const item = interactors?.[i];
        if (item) {
          uInteractors.value[i].set(item.x, item.y, item.z, item.r);
        } else {
          uInteractors.value[i].set(0, -999, 0, 0);
        }
      }
    },
  };
}

/**
 * Natural Himalayan Glacial Meltwater River with Fresnel reflection tinting,
 * stony shallows, submerged riverbed boulders breaking the current, and whitewater ripples.
 */
export function createAnimatedRiver(
  textures: ProceduralTextureSet,
  terrainMesh?: THREE.Mesh,
): AnimatedWaterController {
  const group = new THREE.Group();

  const riverLen = RIVER_EXTENT.maxZ - RIVER_EXTENT.minZ;
  const riverMidZ = (RIVER_EXTENT.minZ + RIVER_EXTENT.maxZ) * 0.5;
  const segsX = 64;
  const slices = 8;
  const segsZ = Math.max(slices, Math.round((riverLen * 2) / slices) * slices);
  const geo = new THREE.PlaneGeometry(24.0, riverLen, segsX, segsZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, riverMidZ);
  const pos = geo.attributes.position;
  const bedDepthAttr = new Float32Array(pos.count);
  const channelFlowAttr = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const rx = pos.getX(i);
    const rz = pos.getZ(i);
    const wx = rx + getRiverCenterX(rz);
    pos.setX(i, wx);

    let bedY: number;
    if (rz >= 234 && rz <= 366) {
      bedY = carvePashupatinathGround(wx, rz, 0.25);
    } else {
      bedY = getSculptedRiverBedY(wx, rz);
      if (rz > 220 && rz < 234) {
        const pt = THREE.MathUtils.smoothstep(rz, 220, 234);
        bedY = THREE.MathUtils.lerp(bedY, carvePashupatinathGround(wx, rz, 0.25), pt);
      } else if (rz > 366 && rz < 380) {
        const pt = 1 - THREE.MathUtils.smoothstep(rz, 366, 380);
        bedY = THREE.MathUtils.lerp(bedY, carvePashupatinathGround(wx, rz, 0.25), pt);
      }
    }
    const depth = RIVER_EXTENT.waterY - bedY;
    bedDepthAttr[i] = depth;
    const hwSide = getRiverHalfWidthAt(rz, wx - getRiverCenterX(rz) < 0 ? -1 : 1);
    const lateralNorm = Math.abs(rx) / Math.max(1.0, hwSide);
    channelFlowAttr[i] = THREE.MathUtils.clamp(
      (1 - THREE.MathUtils.smoothstep(lateralNorm, 0.25, 0.98)) * THREE.MathUtils.smoothstep(depth, 0.02, 0.28),
      0,
      1,
    );
  }
  geo.setAttribute('aBedDepth', new THREE.BufferAttribute(bedDepthAttr, 1));
  geo.setAttribute('aChannelFlow', new THREE.BufferAttribute(channelFlowAttr, 1));
  geo.computeVertexNormals();

  const uTime = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  applyRealisticWaterShader(mat, uTime, {
    mode: 'river',
    maxRadius: 12.0,
    flowSpeed: 2.35,
    deepTint: 0x065386,
    shallowTint: 0x1fc4dd,
    causticScale: 0.95,
  });

  const waterMesh = new THREE.Mesh(geo, mat);
  waterMesh.position.y = RIVER_EXTENT.waterY;
  waterMesh.receiveShadow = true;
  waterMesh.userData.nonCollidable = true;
  group.add(waterMesh);

  const riverFullIndex = geo.getIndex();
  if (riverFullIndex) {
    const sliceSegsZ = segsZ / slices;
    const strideX = segsX + 1;
    const rPosArr = pos.array as Float32Array;
    for (let s = 0; s < slices; s++) {
      const zStart = s * sliceSegsZ;
      const sliceIndices = new Uint32Array(segsX * sliceSegsZ * 6);
      let ptr = 0;
      let minX = Infinity;
      let minY = Infinity;
      let minZ = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let maxZ = -Infinity;
      for (let iz = zStart; iz <= zStart + sliceSegsZ; iz++) {
        for (let ix = 0; ix <= segsX; ix++) {
          const vIdx = (ix + strideX * iz) * 3;
          const vx = rPosArr[vIdx];
          const vy = rPosArr[vIdx + 1];
          const vz = rPosArr[vIdx + 2];
          if (vx < minX) minX = vx;
          if (vy < minY) minY = vy;
          if (vz < minZ) minZ = vz;
          if (vx > maxX) maxX = vx;
          if (vy > maxY) maxY = vy;
          if (vz > maxZ) maxZ = vz;
        }
        if (iz < zStart + sliceSegsZ) {
          const rowSrcStart = iz * segsX * 6;
          const rowSrcEnd = rowSrcStart + segsX * 6;
          for (let k = rowSrcStart; k < rowSrcEnd; k++) {
            sliceIndices[ptr++] = riverFullIndex.getX(k);
          }
        }
      }
      const sliceGeo = new THREE.BufferGeometry();
      sliceGeo.setAttribute('position', geo.getAttribute('position'));
      sliceGeo.setAttribute('normal', geo.getAttribute('normal'));
      sliceGeo.setAttribute('uv', geo.getAttribute('uv'));
      sliceGeo.setAttribute('aBedDepth', geo.getAttribute('aBedDepth'));
      sliceGeo.setAttribute('aChannelFlow', geo.getAttribute('aChannelFlow'));
      sliceGeo.setIndex(new THREE.BufferAttribute(sliceIndices, 1));
      sliceGeo.boundingBox = new THREE.Box3(
        new THREE.Vector3(minX, minY, minZ),
        new THREE.Vector3(maxX, maxY, maxZ),
      );
      sliceGeo.boundingSphere = sliceGeo.boundingBox.getBoundingSphere(new THREE.Sphere());
      const sliceMesh = new THREE.Mesh(sliceGeo, mat);
      sliceMesh.receiveShadow = true;
      sliceMesh.userData.nonCollidable = true;
      waterMesh.add(sliceMesh);
    }
    geo.setDrawRange(0, 0);
  }

  const ecosystem = createDetailedRiverEcosystem(textures, uTime, terrainMesh);
  group.add(ecosystem.group);

  return {
    group,
    update: (elapsed: number) => {
      uTime.value = elapsed;
      ecosystem.update(elapsed);
    },
  };
}

function trimPathBetweenPlazas(
  points: Array<[number, number]>,
  plazas: Array<{ x: number; z: number; r: number }>,
): Array<[number, number]> {
  if (points.length < 2) return points;
  const res = points.map((p) => [p[0], p[1]] as [number, number]);

  const trimEnd = (idx: number, dirIdx: number) => {
    const [px, pz] = res[idx];
    const [nx, nz] = res[dirIdx];
    for (const pl of plazas) {
      const dist = Math.hypot(px - pl.x, pz - pl.z);
      if (dist < pl.r - 0.48) {
        const dx = nx - px;
        const dz = nz - pz;
        const len = Math.hypot(dx, dz) || 1;
        const push = Math.max(0, pl.r - 0.48 - dist);
        res[idx][0] = px + (dx / len) * push;
        res[idx][1] = pz + (dz / len) * push;
        break;
      }
    }
  };

  trimEnd(0, 1);
  trimEnd(res.length - 1, res.length - 2);
  return res;
}

export function createCurbedRoads(
  textures: ProceduralTextureSet,
  terrainMesh?: THREE.Mesh,
): RoadAndLanternsResult {
  const group = new THREE.Group();
  const lanternLights: THREE.PointLight[] = [];

  const modernAsphalt = createModernAsphaltTextures();

  // Honed dark basalt-asphalt courtyard apron around the Spawn mandala hub
  const roadMat = new THREE.MeshStandardMaterial({
    map: modernAsphalt.asphaltMap,
    normalMap: modernAsphalt.asphaltNormal,
    normalScale: new THREE.Vector2(0.50, 0.50),
    roughnessMap: modernAsphalt.asphaltRough,
    aoMap: modernAsphalt.asphaltAo,
    aoMapIntensity: 0.85,
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  applyModernAsphaltShader(roadMat, 'apron');

  // High-detail modern black asphalt road ribbon with anti-aliased thermoplastic markings & tire sheen
  const roadRibbonMat = new THREE.MeshStandardMaterial({
    map: modernAsphalt.asphaltMap,
    normalMap: modernAsphalt.asphaltNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: modernAsphalt.asphaltRough,
    aoMap: modernAsphalt.asphaltAo,
    aoMapIntensity: 0.88,
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  applyModernAsphaltShader(roadRibbonMat, 'ribbon');

  // Modern precast grey concrete curbing with expansion joints & road-splash grime
  const curbMat = new THREE.MeshStandardMaterial({
    map: modernAsphalt.curbMap,
    normalMap: modernAsphalt.curbNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: modernAsphalt.curbRough,
    aoMap: modernAsphalt.curbAo,
    aoMapIntensity: 0.86,
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.02,
  });
  applyModernCurbShader(curbMat);

  const sandstonePlazaMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.86,
    color: 0xf4efe4,
    roughness: 1.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const aprons = [
    {
      x: SPAWN_POSITION.x,
      z: SPAWN_POSITION.z,
      r: 7.4,
      mat: roadMat,
      y: sampleTerrainMeshHeight(terrainMesh, SPAWN_POSITION.x, SPAWN_POSITION.z),
    },
  ];

  // Trim road chain ends cleanly outside the Suspension Bridge granite steps/threshold aprons
  const trimPathOutsideBridge = (raw: Array<[number, number]>): Array<[number, number]> => {
    const westEdge = BRIDGE_BOUNDS.minX - 3.16;
    const eastEdge = BRIDGE_BOUNDS.maxX + 1.88;
    const bridgeHalfZ = 4.6;
    const inBridge = (x: number, z: number) =>
      x > westEdge && x < eastEdge && Math.abs(z - BRIDGE_BOUNDS.centerZ) <= bridgeHalfZ;
    const out = raw.map(([x, z]): [number, number] => [x, z]);
    if (out.length >= 2) {
      const last = out[out.length - 1];
      if (inBridge(last[0], last[1]) && out[out.length - 2][0] <= westEdge) {
        const prev = out[out.length - 2];
        const t = (westEdge - prev[0]) / Math.max(1e-4, last[0] - prev[0]);
        out[out.length - 1] = [westEdge, prev[1] + (last[1] - prev[1]) * t];
      }
      const first = out[0];
      if (inBridge(first[0], first[1]) && out[1][0] >= eastEdge) {
        const nxt = out[1];
        const t = (eastEdge - first[0]) / Math.max(1e-4, nxt[0] - first[0]);
        out[0] = [eastEdge, first[1] + (nxt[1] - first[1]) * t];
      }
    }
    return out;
  };

  // Pre-sample every road chain with dense spatial & elevation data for seamless T/Y intersections
  const trimPlazas = [...aprons];
  const preparedChains = ROAD_PATHS.map((rawPts) => {
    const pts = trimPathOutsideBridge(trimPathBetweenPlazas(rawPts, trimPlazas));
    const curve = new THREE.CatmullRomCurve3(
      pts.map(([x, z]) => new THREE.Vector3(x, sampleTerrainMeshHeight(terrainMesh, x, z), z)),
    );
    const len = curve.getLength();
    const samples: Array<{ x: number; z: number; dist: number; tanX: number; tanZ: number }> = [];
    if (len >= 1.5) {
      const sampleSteps = Math.max(24, Math.ceil(len * 2.0));
      for (let i = 0; i <= sampleSteps; i++) {
        const u = i / sampleSteps;
        const pt = curve.getPointAt(u);
        const tn = curve.getTangentAt(u);
        const tLen = Math.hypot(tn.x, tn.z) || 1;
        samples.push({ x: pt.x, z: pt.z, dist: u * len, tanX: tn.x / tLen, tanZ: tn.z / tLen });
      }
    }
    return { curve, len, samples };
  });

  const minDistToOtherRoad = (skipChainIdx: number, px: number, pz: number): number => {
    let minD2 = Infinity;
    for (let ci = 0; ci < preparedChains.length; ci++) {
      if (ci === skipChainIdx) continue;
      const samples = preparedChains[ci].samples;
      for (let si = 0; si < samples.length; si++) {
        const dx = px - samples[si].x;
        const dz = pz - samples[si].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD2) minD2 = d2;
      }
    }
    return Math.sqrt(minD2);
  };

  const nearestOtherChainInfo = (skipChainIdx: number, px: number, pz: number) => {
    let minD2 = Infinity;
    let otherIdx = -1;
    let nearestSampleIdx = 0;
    for (let ci = 0; ci < preparedChains.length; ci++) {
      if (ci === skipChainIdx) continue;
      const samples = preparedChains[ci].samples;
      for (let si = 0; si < samples.length; si++) {
        const dx = px - samples[si].x;
        const dz = pz - samples[si].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD2) {
          minD2 = d2;
          otherIdx = ci;
          nearestSampleIdx = si;
        }
      }
    }
    return { dist: Math.sqrt(minD2), otherIdx, sampleIdx: nearestSampleIdx };
  };

  // Direction-aware check: only open a curb on `side` when the crossing/branching road actually enters or exits on that side!
  // Keeps the opposite curb 100% continuous at T-junctions (e.g. south side of Pumdikot junction).
  const shouldOpenCurbForOtherRoad = (
    chainIdx: number,
    cx: number,
    cz: number,
    bx: number,
    bz: number,
    outX: number,
    outZ: number,
  ): { open: boolean; otherIdx: number } => {
    let nearestOther = -1;
    let nearestD = Infinity;
    for (let ci = 0; ci < preparedChains.length; ci++) {
      if (ci === chainIdx) continue;
      const samples = preparedChains[ci].samples;
      let minBaseD2 = Infinity;
      for (let si = 0; si < samples.length; si++) {
        const dx = bx - samples[si].x;
        const dz = bz - samples[si].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minBaseD2) minBaseD2 = d2;
      }
      const minBaseD = Math.sqrt(minBaseD2);
      if (minBaseD >= 3.05) continue;

      // Verify other road physically extends onto this `side` of our centerline (dot > 0.45m)
      let entersThisSide = false;
      for (let si = 0; si < samples.length; si++) {
        const sx = samples[si].x;
        const sz = samples[si].z;
        if (Math.hypot(sx - cx, sz - cz) < 5.6) {
          const proj = (sx - cx) * outX + (sz - cz) * outZ;
          if (proj > 0.45) {
            entersThisSide = true;
            break;
          }
        }
      }
      if (entersThisSide && minBaseD < nearestD) {
        nearestD = minBaseD;
        nearestOther = ci;
      }
    }
    return { open: nearestOther !== -1, otherIdx: nearestOther };
  };

  const curbPositions: number[] = [];
  const curbUvs: number[] = [];
  const curbIndices: number[] = [];
  let curbVertCount = 0;

  // Compacted meadow-turf abutment slope shoulder ONLY where ramps rise high above riverbanks (e.g. bridge approaches)
  const embPositions: number[] = [];
  const embUvs: number[] = [];
  const embColors: number[] = [];
  const embIndices: number[] = [];
  let embVertCount = 0;

  // Single-surface paved asphalt corner fillet apron triangles at T/Y junctions
  const juncPositions: number[] = [];
  const juncUvs: number[] = [];
  const juncCrossAttr: number[] = [];
  const juncDistAttr: number[] = [];
  const juncMarkAttr: number[] = [];
  const juncIndices: number[] = [];
  let juncVertCount = 0;

  // Watertight 5-vertex chamfered concrete curb ribbon grounded below actual terrain triangles + embankment verge skirt
  const appendCurbRibbon = (
    points: Array<{
      ix: number;
      iz: number;
      ox: number;
      oz: number;
      innerBaseY: number;
      topY: number;
      botY: number;
      v: number;
    }>,
    flipWinding: boolean,
    withEndCaps: boolean | { start: boolean; end: boolean } = true,
    withEmbankment = true,
  ) => {
    if (points.length < 2) return;
    const ringStarts: number[] = [];
    const groundedPts = points.map((pt) => {
      const tyIn = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, pt.ix, pt.iz) : groundHeightAt(pt.ix, pt.iz);
      const tyOut = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, pt.ox, pt.oz) : groundHeightAt(pt.ox, pt.oz);
      const safeBotY = Math.min(pt.botY, tyOut - 0.28);
      const safeInnerBaseY = Math.min(pt.innerBaseY, tyIn - 0.14);
      const safeTopY = Math.max(pt.topY, tyOut + 0.028);
      return { ...pt, innerBaseY: safeInnerBaseY, botY: safeBotY, topY: safeTopY, tyOut };
    });

    for (let i = 0; i < groundedPts.length; i++) {
      const pt = groundedPts[i];
      const outX = pt.ox - pt.ix;
      const outZ = pt.oz - pt.iz;
      const outLen = Math.hypot(outX, outZ) || 1;
      const ux = outX / outLen;
      const uz = outZ / outLen;
      const ringStart = curbVertCount;
      // 4-point solid chamfered precast concrete cross-section
      curbPositions.push(
        pt.ix, pt.innerBaseY, pt.iz,
        pt.ix + ux * 0.036, pt.topY, pt.iz + uz * 0.036,
        pt.ox - ux * 0.038, pt.topY, pt.oz - uz * 0.038,
        pt.ox, pt.botY, pt.oz,
      );
      curbUvs.push(0, pt.v, 0.28, pt.v, 0.72, pt.v, 1, pt.v);
      curbVertCount += 4;
      ringStarts.push(ringStart);

      if (i > 0) {
        const prevRingStart = ringStarts[i - 1];
        for (let s = 0; s < 3; s++) {
          const a = prevRingStart + s;
          const b = prevRingStart + s + 1;
          const c = ringStart + s;
          const d = ringStart + s + 1;
          if (flipWinding) {
            curbIndices.push(a, b, c, b, d, c);
          } else {
            curbIndices.push(a, c, b, b, c, d);
          }
        }
      }
    }

    // Close open cross-section ends so curbs never appear hollow from side/junction angles
    const capStart = typeof withEndCaps === 'boolean' ? withEndCaps : withEndCaps.start;
    const capEnd = typeof withEndCaps === 'boolean' ? withEndCaps : withEndCaps.end;
    if ((capStart || capEnd) && ringStarts.length >= 2) {
      const pushCap = (rs: number, invert: boolean) => {
        const base = curbVertCount;
        for (let k = 0; k < 4; k++) {
          const idx3 = (rs + k) * 3;
          curbPositions.push(
            curbPositions[idx3],
            curbPositions[idx3 + 1],
            curbPositions[idx3 + 2],
          );
        }
        curbUvs.push(0, 0, 0.28, 0.2, 0.72, 0.2, 1, 0);
        curbVertCount += 4;
        if (invert) {
          curbIndices.push(base, base + 2, base + 1, base, base + 3, base + 2);
        } else {
          curbIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      };
      if (capStart) pushCap(ringStarts[0], !flipWinding);
      if (capEnd) pushCap(ringStarts[ringStarts.length - 1], flipWinding);
    }

    // Meadow-textured turf abutment slope ONLY where bridges/ramps rise well above meadow grade (> 0.24m)
    if (withEmbankment && groundedPts.length >= 2) {
      let maxDrop = 0;
      for (let i = 0; i < groundedPts.length; i++) {
        maxDrop = Math.max(maxDrop, groundedPts[i].topY - 0.08 - groundedPts[i].tyOut);
      }
      if (maxDrop > 0.24) {
        const embStarts: number[] = [];
        for (let i = 0; i < groundedPts.length; i++) {
          const pt = groundedPts[i];
          const outX = pt.ox - pt.ix;
          const outZ = pt.oz - pt.iz;
          const outLen = Math.hypot(outX, outZ) || 1;
          const ux = outX / outLen;
          const uz = outZ / outLen;
          const drop = Math.max(0, pt.topY - 0.08 - pt.tyOut);
          const bermW = Math.min(1.65, 0.45 + drop * 1.65);
          const topBermY = Math.max(pt.tyOut + 0.015, pt.topY - 0.075);
          const toeX = pt.ox + ux * bermW;
          const toeZ = pt.oz + uz * bermW;
          const tyToe = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, toeX, toeZ) : groundHeightAt(toeX, toeZ);
          const toeY = tyToe - 0.14;
          const es = embVertCount;
          const ox0 = pt.ox - ux * 0.04;
          const oz0 = pt.oz - uz * 0.04;
          embPositions.push(ox0, topBermY, oz0, toeX, toeY, toeZ);
          embUvs.push(ox0 / 7.58, oz0 / 7.58, toeX / 7.58, toeZ / 7.58);
          embColors.push(0.84, 0.92, 0.78, 0.84, 0.92, 0.78);
          embVertCount += 2;
          embStarts.push(es);
          if (i > 0) {
            const pe = embStarts[i - 1];
            const a = pe, b = pe + 1, c = es, d = es + 1;
            if (flipWinding) embIndices.push(a, b, c, b, d, c);
            else embIndices.push(a, c, b, b, c, d);
          }
        }
      }
    }
  };

  for (const ap of aprons) {
    const y = ap.y;
    const padGeo = new THREE.CylinderGeometry(ap.r, ap.r + 0.35, 0.26, 56);
    const padPos = padGeo.attributes.position;
    const padCross = new Float32Array(padPos.count);
    for (let vi = 0; vi < padPos.count; vi++) {
      padCross[vi] = Math.min(1, Math.hypot(padPos.getX(vi), padPos.getZ(vi)) / Math.max(ap.r, 1));
    }
    padGeo.setAttribute('aRoadCross', new THREE.BufferAttribute(padCross, 1));
    const pad = new THREE.Mesh(padGeo, ap.mat);
    pad.position.set(ap.x, y - 0.03, ap.z);
    pad.receiveShadow = true;
    group.add(pad);

    // Dressed stone perimeter inlay collar + dark basalt fillet & lotus compass medallion for Spawn courtyard
    const basaltFilletMat = new THREE.MeshStandardMaterial({
      map: textures.basaltCarvedMap ?? textures.cobbleMap,
      normalMap: textures.basaltCarvedNormal ?? textures.cobbleNormal,
      roughnessMap: textures.basaltCarvedRough ?? textures.cobbleRough,
      color: 0x4b4e54,
      roughness: 0.84,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const outerInlayGeo = new THREE.RingGeometry(ap.r - 0.56, ap.r - 0.12, 64);
    outerInlayGeo.rotateX(-Math.PI / 2);
    const outerInlay = new THREE.Mesh(outerInlayGeo, sandstonePlazaMat);
    outerInlay.position.set(ap.x, y + 0.106, ap.z);
    outerInlay.receiveShadow = true;
    group.add(outerInlay);

    const outerFilletGeo = new THREE.RingGeometry(ap.r - 0.63, ap.r - 0.56, 64);
    outerFilletGeo.rotateX(-Math.PI / 2);
    const outerFillet = new THREE.Mesh(outerFilletGeo, basaltFilletMat);
    outerFillet.position.set(ap.x, y + 0.107, ap.z);
    outerFillet.receiveShadow = true;
    group.add(outerFillet);

    const isSpawnPlaza = Math.hypot(ap.x - SPAWN_POSITION.x, ap.z - SPAWN_POSITION.z) < 2;
    if (isSpawnPlaza) {
      // Sculpted lotus & compass rose stone inlay medallion in the heart of the trailhead plaza
      const mandalaTex = textures.courtyardMandalaMap ?? textures.sandstoneMap;
      const mandalaNormal = textures.courtyardMandalaNormal ?? textures.sandstoneNormal;
      const mandalaMat = new THREE.MeshStandardMaterial({
        map: mandalaTex,
        normalMap: mandalaNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.76,
        metalness: 0.10,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const mandalaMesh = new THREE.Mesh(new THREE.CircleGeometry(2.30, 56), mandalaMat);
      mandalaMesh.rotation.x = -Math.PI / 2;
      mandalaMesh.position.set(ap.x, y + 0.106, ap.z);
      mandalaMesh.receiveShadow = true;
      group.add(mandalaMesh);

      // Chamfered carved sandstone border ring framing the medallion
      const collarPts = [
        new THREE.Vector2(2.24, 0.0),
        new THREE.Vector2(2.24, 0.020),
        new THREE.Vector2(2.29, 0.032),
        new THREE.Vector2(2.43, 0.032),
        new THREE.Vector2(2.48, 0.016),
        new THREE.Vector2(2.48, 0.0),
      ];
      const collarMesh = new THREE.Mesh(new THREE.LatheGeometry(collarPts, 56), sandstonePlazaMat);
      collarMesh.position.set(ap.x, y + 0.102, ap.z);
      collarMesh.receiveShadow = true;
      collarMesh.castShadow = true;
      group.add(collarMesh);
    }

    // Open-gateway segmented granite perimeter curbing around circular plazas (meets road curbs flush with zero gap)
    const ringSegs = 360;
    const apronTopY = y + 0.10;
    const curbInnerR = ap.r - 0.06;
    const curbOuterR = ap.r + 0.24;
    const roadOpenHalfDist = 2.40;
    const makeCircularCurbPt = (ang: number) => {
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      return {
        ix: ap.x + cosA * curbInnerR,
        iz: ap.z + sinA * curbInnerR,
        ox: ap.x + cosA * curbOuterR,
        oz: ap.z + sinA * curbOuterR,
        innerBaseY: apronTopY - 0.04,
        topY: apronTopY + 0.068,
        botY: apronTopY - 0.22,
        v: ang * ap.r * 0.28,
      };
    };
    const roadDistAtAngle = (ang: number) => {
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      return Math.min(
        minDistToOtherRoad(-1, ap.x + cosA * curbInnerR, ap.z + sinA * curbInnerR),
        minDistToOtherRoad(-1, ap.x + cosA * curbOuterR, ap.z + sinA * curbOuterR),
      );
    };
    const bisectCurbRoadBoundary = (angClosed: number, angOpen: number) => {
      let lo = angClosed;
      let hi = angOpen;
      for (let bi = 0; bi < 8; bi++) {
        const mid = (lo + hi) * 0.5;
        if (roadDistAtAngle(mid) < roadOpenHalfDist) hi = mid;
        else lo = mid;
      }
      return lo;
    };

    const curbBlockTransforms: THREE.Matrix4[] = [];
    let arcPts: Array<ReturnType<typeof makeCircularCurbPt>> = [];
    let prevAng = 0;
    let prevOpen = roadDistAtAngle(0) < roadOpenHalfDist;
    for (let si = 0; si <= ringSegs; si++) {
      const ang = (si / ringSegs) * Math.PI * 2;
      const nearIncomingRoad = roadDistAtAngle(ang) < roadOpenHalfDist;
      if (si > 0 && nearIncomingRoad !== prevOpen) {
        const boundaryAng = nearIncomingRoad
          ? bisectCurbRoadBoundary(prevAng, ang)
          : bisectCurbRoadBoundary(ang, prevAng);
        if (nearIncomingRoad) {
          arcPts.push(makeCircularCurbPt(boundaryAng));
          if (arcPts.length >= 2) {
            appendCurbRibbon(arcPts, false, false, false);
          }
          arcPts = [];
        } else {
          arcPts.push(makeCircularCurbPt(boundaryAng));
        }
      }
      prevAng = ang;
      prevOpen = nearIncomingRoad;
      if (nearIncomingRoad) continue;
      arcPts.push(makeCircularCurbPt(ang));
    }
    if (arcPts.length >= 2) {
      appendCurbRibbon(arcPts, false, false, false);
    }
    if (isSpawnPlaza) {
      const blockCount = 96;
      for (let si = 0; si < blockCount; si++) {
        const blkAng = ((si + 0.5) / blockCount) * Math.PI * 2;
        const cosB = Math.cos(blkAng);
        const sinB = Math.sin(blkAng);
        const tanX = -sinB;
        const tanZ = cosB;
        const bx = ap.x + cosB * (ap.r + 0.09);
        const bz = ap.z + sinB * (ap.r + 0.09);
        // Keep full coping stone ends (half-width 0.30m) behind curb corner so square stones never overhang asphalt lanes
        if (
          minDistToOtherRoad(-1, bx, bz) >= 2.46 &&
          minDistToOtherRoad(-1, bx - tanX * 0.30, bz - tanZ * 0.30) >= 2.44 &&
          minDistToOtherRoad(-1, bx + tanX * 0.30, bz + tanZ * 0.30) >= 2.44
        ) {
          const m = new THREE.Matrix4();
          const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -blkAng + Math.PI / 2);
          m.compose(
            new THREE.Vector3(bx, apronTopY + 0.045, bz),
            q,
            new THREE.Vector3(1, 0.96 + ((si % 3) - 1) * 0.04, 1),
          );
          curbBlockTransforms.push(m);
        }
      }
    }
    if (isSpawnPlaza && curbBlockTransforms.length > 0) {
      // Individual chamfered hand-cut granite coping stones along the plaza edge
      const blkShape = new THREE.Shape();
      blkShape.moveTo(-0.31, -0.14);
      blkShape.lineTo(0.31, -0.14);
      blkShape.lineTo(0.31, 0.14);
      blkShape.lineTo(-0.31, 0.14);
      blkShape.closePath();
      const blkGeo = new THREE.ExtrudeGeometry(blkShape, {
        depth: 0.068,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.014,
        bevelSegments: 2,
      });
      blkGeo.rotateX(-Math.PI / 2);
      blkGeo.center();
      const blkIm = new THREE.InstancedMesh(blkGeo, curbMat, curbBlockTransforms.length);
      curbBlockTransforms.forEach((m, bi) => blkIm.setMatrixAt(bi, m));
      blkIm.instanceMatrix.needsUpdate = true;
      blkIm.castShadow = true;
      blkIm.receiveShadow = true;
      blkIm.userData.nonCollidable = true;
      group.add(blkIm);
    }
  }

  // Pass 1: Precompute every chain's elevation profile so intersecting chains align smoothly with zero Z-fighting
  interface ChainRingBase {
    t: number;
    dist: number;
    centerX: number;
    centerZ: number;
    tanX: number;
    tanZ: number;
    dirX: number;
    dirZ: number;
    halfW: number;
    lx: number;
    lz: number;
    lmx: number;
    lmz: number;
    rmx: number;
    rmz: number;
    rxp: number;
    rzp: number;
    deckY: number;
    crownLift: number;
    inPond: boolean;
    plazaEdgeFade: number;
    plazaCenterFade: number;
    nearPlazaEdge: boolean;
    pinnedY: boolean;
  }

  const allChainRings: ChainRingBase[][] = preparedChains.map(({ curve, len }, chainIdx) => {
    if (len < 1.5) return [];
    const steps = Math.max(24, Math.min(680, Math.floor(len * 1.75)));
    const isPumdikotSpur = chainIdx === 1;
    const rings: ChainRingBase[] = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const dist = t * len;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const tHorizLen = Math.hypot(tan.x, tan.z) || 1;
      const tanX = tan.x / tHorizLen;
      const tanZ = tan.z / tHorizLen;
      const dirX = -tanZ;
      const dirZ = tanX;

      // Pumdikot gate spur widens seamlessly from 4.8m carriageway to 6.44m gate stone apron
      const halfW = isPumdikotSpur
        ? THREE.MathUtils.lerp(2.4, 3.22, THREE.MathUtils.smoothstep(t, 0.38, 1.0))
        : 2.4;
      const midW = halfW * 0.5;

      const lx = p.x - dirX * halfW;
      const lz = p.z - dirZ * halfW;
      const lmx = p.x - dirX * midW;
      const lmz = p.z - dirZ * midW;
      const rmx = p.x + dirX * midW;
      const rmz = p.z + dirZ * midW;
      const rxp = p.x + dirX * halfW;
      const rzp = p.z + dirZ * halfW;

      // Hug graded roadbed terrain flush (~3.5cm above sub-grade) so roads ride naturally along the ground
      const terrCenterY = terrainMesh
        ? Math.max(
            sampleTerrainMeshHeight(terrainMesh, p.x, p.z),
            sampleTerrainMeshHeight(terrainMesh, lmx, lmz),
            sampleTerrainMeshHeight(terrainMesh, rmx, rmz),
          )
        : groundHeightAt(p.x, p.z);
      const terrEdgeY = terrainMesh
        ? Math.max(
            sampleTerrainMeshHeight(terrainMesh, lx, lz),
            sampleTerrainMeshHeight(terrainMesh, rxp, rzp),
          )
        : terrCenterY;
      let deckY = Math.max(terrCenterY + 0.038, terrEdgeY + 0.026);

      let crownLift = isPumdikotSpur ? 0.0 : 0.026;
      let plazaEdgeFade = isPumdikotSpur ? 0.0 : 1.0;
      let plazaCenterFade = isPumdikotSpur ? 0.0 : 1.0;
      let nearPlazaEdge = false;
      let pinnedY = false;

      for (let ai = 0; ai < aprons.length; ai++) {
        const ap = aprons[ai];
        const distAp = Math.hypot(p.x - ap.x, p.z - ap.z);
        if (distAp < ap.r + 5.0) {
          const rampBlend = THREE.MathUtils.smoothstep(distAp, ap.r - 0.20, ap.r + 5.0);
          deckY = THREE.MathUtils.lerp(ap.y + 0.1005, deckY, rampBlend);
          crownLift *= rampBlend;
          if (rampBlend < 0.05) pinnedY = true;
        }
        if (distAp < ap.r + 0.45) {
          plazaEdgeFade = Math.min(plazaEdgeFade, THREE.MathUtils.smoothstep(distAp, ap.r - 0.15, ap.r + 0.45));
        }
        if (distAp < ap.r + 3.45) {
          plazaCenterFade = Math.min(plazaCenterFade, THREE.MathUtils.smoothstep(distAp, ap.r + 2.85, ap.r + 3.45));
        }
        if (distAp >= ap.r + 1.5 && distAp <= ap.r + 2.8) {
          nearPlazaEdge = true;
        }
      }

      const inPond = isInLumbiniSurroundingPond(p.x, p.z) || isOnLumbiniSacredBridge(p.x, p.z);
      if (inPond) {
        deckY = -0.55;
        pinnedY = true;
      }

      // Smoothly match Pumdikot gate approach apron (y = 0.032 at z = -22.55)
      if (isPumdikotSpur) {
        const gateBlend = THREE.MathUtils.smoothstep(t, 0.25, 1.0);
        deckY = THREE.MathUtils.lerp(deckY, 0.032, gateBlend);
        pinnedY = true;
      } else if (
        Math.abs(p.x - PUMDIKOT_COMPLEX.centerX) <= 3.6 &&
        p.z >= PUMDIKOT_COMPLEX.centerZ + PUMDIKOT_COMPLEX.southGateLocalZ - 0.5 &&
        p.z < PUMDIKOT_COMPLEX.centerZ + PUMDIKOT_COMPLEX.southGateLocalZ + 5.48
      ) {
        deckY = Math.min(deckY, 0.025);
      }

      // Smoothly ramp road deck flush against Suspension Bridge stone approach steps/apron
      if (
        p.x >= BRIDGE_BOUNDS.minX - 6.8 &&
        p.x <= BRIDGE_BOUNDS.minX - 3.0 &&
        Math.abs(p.z - BRIDGE_BOUNDS.centerZ) <= 4.5
      ) {
        const ramp = THREE.MathUtils.smoothstep(p.x, BRIDGE_BOUNDS.minX - 6.8, BRIDGE_BOUNDS.minX - 3.16);
        deckY = THREE.MathUtils.lerp(deckY, BRIDGE_BOUNDS.deckY - 0.165, ramp);
        crownLift *= 1 - ramp;
        if (ramp > 0.92) pinnedY = true;
      } else if (
        p.x >= BRIDGE_BOUNDS.maxX + 1.75 &&
        p.x <= BRIDGE_BOUNDS.maxX + 5.4 &&
        Math.abs(p.z - BRIDGE_BOUNDS.centerZ) <= 4.5
      ) {
        const ramp = 1 - THREE.MathUtils.smoothstep(p.x, BRIDGE_BOUNDS.maxX + 1.88, BRIDGE_BOUNDS.maxX + 5.4);
        deckY = THREE.MathUtils.lerp(deckY, BRIDGE_BOUNDS.deckY + 0.010, ramp);
        crownLift *= 1 - ramp;
        if (ramp > 0.92) pinnedY = true;
      }

      rings.push({
        t,
        dist,
        centerX: p.x,
        centerZ: p.z,
        tanX,
        tanZ,
        dirX,
        dirZ,
        halfW,
        lx,
        lz,
        lmx,
        lmz,
        rmx,
        rmz,
        rxp,
        rzp,
        deckY,
        crownLift,
        inPond,
        plazaEdgeFade,
        plazaCenterFade,
        nearPlazaEdge,
        pinnedY,
      });
    }

    // Light smoothing pass over terrain grid steps so road profiles flow smoothly over hills
    for (let pass = 0; pass < 2; pass++) {
      const copy = rings.map((r) => r.deckY);
      for (let i = 1; i < rings.length - 1; i++) {
        if (rings[i].pinnedY) continue;
        rings[i].deckY = copy[i - 1] * 0.22 + copy[i] * 0.56 + copy[i + 1] * 0.22;
      }
    }
    if (terrainMesh) {
      for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        if (r.inPond || r.pinnedY) continue;
        const tMax = Math.max(
          sampleTerrainMeshHeight(terrainMesh, r.lx, r.lz),
          sampleTerrainMeshHeight(terrainMesh, r.centerX, r.centerZ),
          sampleTerrainMeshHeight(terrainMesh, r.rxp, r.rzp),
        );
        if (r.deckY < tMax + 0.018) {
          r.deckY = tMax + 0.018;
        }
      }
    }
    return rings;
  });

  // Helper to query exact deckY on another chain
  const otherChainDeckYAt = (otherIdx: number, px: number, pz: number): number => {
    const oRings = allChainRings[otherIdx];
    if (!oRings || oRings.length === 0) return 0;
    let bestD2 = Infinity;
    let bestY = oRings[0].deckY;
    for (let k = 0; k < oRings.length; k++) {
      const dx = px - oRings[k].centerX;
      const dz = pz - oRings[k].centerZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestY = oRings[k].deckY;
      }
    }
    return bestY;
  };

  interface CurbJunctionStub {
    chainIdx: number;
    otherChainIdx: number;
    side: -1 | 1;
    isEndOfRun: boolean;
    ix: number;
    iz: number;
    ox: number;
    oz: number;
    edgeX: number;
    edgeZ: number;
    awayTanX: number; // tangent pointing OUT of the curb run toward the intersection corner
    awayTanZ: number;
    deckY: number;
    topY: number;
    distAlong: number;
    used?: boolean;
  }
  const junctionStubs: CurbJunctionStub[] = [];

  const hardwareSamples: RoadHardwareSample[] = [];
  const crosswalkPlacements: RoadCrosswalkPlacement[] = [];
  const addCrosswalkUnique = (cw: RoadCrosswalkPlacement) => {
    for (let k = 0; k < crosswalkPlacements.length; k++) {
      const existing = crosswalkPlacements[k];
      if (Math.hypot(existing.x - cw.x, existing.z - cw.z) < 8.5) return;
    }
    crosswalkPlacements.push(cw);
  };

  for (let chainIdx = 0; chainIdx < preparedChains.length; chainIdx++) {
    const { curve, len } = preparedChains[chainIdx];
    const baseRings = allChainRings[chainIdx];
    if (len < 1.5 || baseRings.length < 2) continue;
    const steps = baseRings.length - 1;
    const uvScale = 0.25; // exact 1.0 UV tile per 4.0m standard road width

    const positions: number[] = [];
    const uvs: number[] = [];
    const crossAttr: number[] = [];
    const distAttr: number[] = [];
    const markMaskAttr: number[] = [];
    const indices: number[] = [];

    const ringMeta: Array<{
      lx: number;
      lz: number;
      rxp: number;
      rzp: number;
      halfW: number;
      dirX: number;
      dirZ: number;
      tanX: number;
      tanZ: number;
      deckY: number;
      renderDeckY: number;
      crownLift: number;
      dist: number;
      v: number;
      inPond: boolean;
      centerInPrecinct: boolean;
      centerMark: number;
      leftMark: number;
      rightMark: number;
      centerX: number;
      centerZ: number;
      otherRoadDist: number;
      isNearEndpointOverlap: boolean;
      hasLeftCurb: boolean;
      hasRightCurb: boolean;
      skipLeftReason: string;
      skipRightReason: string;
      nearPlazaEdge: boolean;
    }> = [];

    for (let i = 0; i <= steps; i++) {
      const br = baseRings[i];
      const otherInfo = nearestOtherChainInfo(chainIdx, br.centerX, br.centerZ);
      const otherRoadDist = otherInfo.dist;

      let deckY = br.deckY;
      let crownLift = br.crownLift;
      if (otherRoadDist < 5.5 && otherInfo.otherIdx !== -1) {
        const flatten = THREE.MathUtils.smoothstep(otherRoadDist, 1.8, 5.5);
        crownLift *= flatten;
        // Blend branch endpoint elevations smoothly to the through-road elevation (eliminates junction steps/Z-fighting)
        const distToChainEnd = Math.min(br.dist, len - br.dist);
        if (distToChainEnd < 5.0 && chainIdx > 0) {
          const targetY = otherChainDeckYAt(otherInfo.otherIdx, br.centerX, br.centerZ);
          const yBlend = 1 - THREE.MathUtils.smoothstep(otherRoadDist, 2.2, 5.0);
          deckY = THREE.MathUtils.lerp(deckY, targetY, yBlend * 0.92);
        }
      }

      // Depress penetrating branch overlap -5mm cleanly underneath through-road to guarantee zero Z-fighting
      const distToChainEnd = Math.min(br.dist, len - br.dist);
      const isNearEndpointOverlap =
        distToChainEnd < 3.6 && otherRoadDist < 2.28 && chainIdx !== 0 && chainIdx !== 8 && chainIdx !== 10;
      if (!br.inPond && !br.pinnedY && !isNearEndpointOverlap && terrainMesh) {
        const ringGroundMax = Math.max(
          sampleTerrainMeshHeight(terrainMesh, br.lx, br.lz),
          sampleTerrainMeshHeight(terrainMesh, br.centerX, br.centerZ),
          sampleTerrainMeshHeight(terrainMesh, br.rxp, br.rzp),
        );
        if (deckY < ringGroundMax + 0.015) {
          deckY = ringGroundMax + 0.015;
        }
      }
      const zFightDepression =
        distToChainEnd < 3.9 && otherRoadDist < 2.42 && chainIdx !== 0 && chainIdx !== 8 && chainIdx !== 10
          ? -0.005 * (1 - THREE.MathUtils.smoothstep(otherRoadDist, 2.08, 2.42))
          : 0;
      const renderDeckY = deckY + zFightDepression;

      const junctionCenterFade = THREE.MathUtils.smoothstep(otherRoadDist, 2.45, 3.15);
      const centerInPrecinct =
        (br.centerX > -131.5 && br.centerX < -53.0 && br.centerZ > 70 && br.centerZ < 150.4) ||
        (br.centerX > LUMBINI_FENCE_BOUNDS.minX - 0.5 &&
          br.centerX < LUMBINI_FENCE_BOUNDS.maxX + 0.5 &&
          br.centerZ > LUMBINI_FENCE_BOUNDS.minZ - 0.5 &&
          br.centerZ < LUMBINI_FENCE_BOUNDS.maxZ + 0.5) ||
        isInBoudhaPrecinct(br.centerX, br.centerZ, 4.5) ||
        isInPumdikotPrecinct(br.centerX, br.centerZ, 3.0) ||
        isInEastPortfolioPrecinct(br.centerX, br.centerZ, 4.2) ||
        (br.centerX >= -100.5 && br.centerX <= -79.0 && br.centerZ >= 281.5 && br.centerZ <= 318.5) ||
        (br.centerX >= BRIDGE_BOUNDS.minX - 3.6 &&
          br.centerX <= BRIDGE_BOUNDS.maxX + 2.6 &&
          Math.abs(br.centerZ - BRIDGE_BOUNDS.centerZ) <= 4.5);
      const centerMark = br.inPond || centerInPrecinct ? 0.0 : junctionCenterFade * br.plazaCenterFade;

      const v = br.dist * uvScale;
      ringMeta.push({
        lx: br.lx,
        lz: br.lz,
        rxp: br.rxp,
        rzp: br.rzp,
        halfW: br.halfW,
        dirX: br.dirX,
        dirZ: br.dirZ,
        tanX: br.tanX,
        tanZ: br.tanZ,
        deckY,
        renderDeckY,
        crownLift,
        dist: br.dist,
        v,
        inPond: br.inPond,
        centerInPrecinct,
        centerMark,
        leftMark: br.inPond || centerInPrecinct ? 0.0 : br.plazaEdgeFade,
        rightMark: br.inPond || centerInPrecinct ? 0.0 : br.plazaEdgeFade,
        centerX: br.centerX,
        centerZ: br.centerZ,
        otherRoadDist,
        isNearEndpointOverlap,
        hasLeftCurb: false,
        hasRightCurb: false,
        skipLeftReason: '',
        skipRightReason: '',
        nearPlazaEdge: br.nearPlazaEdge,
      });
    }

    // Solid terrain-anchored precast concrete curb ribbons with curved junction fillet stubs
    const curbW = 0.28;
    const curbTop = 0.072;
    const curbBot = -0.38;
    const curbInnerBase = -0.09;
    type CurbRunPt = {
      ringIdx: number;
      ix: number;
      iz: number;
      ox: number;
      oz: number;
      edgeX: number;
      edgeZ: number;
      deckY: number;
      v: number;
      dist: number;
    };
    const flushCurbRun = (
      run: CurbRunPt[],
      side: -1 | 1,
      startReason: string,
      endReason: string,
      startOtherIdx: number,
      endOtherIdx: number,
    ) => {
      if (run.length < 4) return;
      const runLen = run[run.length - 1].dist - run[0].dist;
      if (runLen < 1.8) return;
      const taperStart = startReason === 'otherRoad' || startReason === 'plaza' ? 0 : Math.min(0.85, runLen * 0.22);
      const taperEnd = endReason === 'otherRoad' || endReason === 'plaza' ? 0 : Math.min(0.85, runLen * 0.22);
      const pts = run.map((pt, idx) => {
        const dStart = pt.dist - run[0].dist;
        const dEnd = run[run.length - 1].dist - pt.dist;
        let taper = 1.0;
        if (taperStart > 0 && dStart < taperStart) taper = Math.min(taper, THREE.MathUtils.smoothstep(dStart, 0.0, taperStart));
        if (taperEnd > 0 && dEnd < taperEnd) taper = Math.min(taper, THREE.MathUtils.smoothstep(dEnd, 0.0, taperEnd));
        let localTop = THREE.MathUtils.lerp(0.016, curbTop, taper);
        if (startReason === 'plaza' && idx === 0) localTop = 0.068;
        if (endReason === 'plaza' && idx === run.length - 1) localTop = 0.068;
        return {
          ix: pt.ix,
          iz: pt.iz,
          ox: pt.ox,
          oz: pt.oz,
          innerBaseY: pt.deckY + curbInnerBase,
          topY: pt.deckY + localTop,
          botY: pt.deckY + curbBot,
          v: pt.v,
        };
      });
      appendCurbRibbon(
        pts,
        side === 1,
        { start: startReason !== 'plaza', end: endReason !== 'plaza' },
        true,
      );
      for (let k = 0; k < run.length; k++) {
        if (side === -1) ringMeta[run[k].ringIdx].hasLeftCurb = true;
        else ringMeta[run[k].ringIdx].hasRightCurb = true;
      }

      if (startReason === 'otherRoad' && startOtherIdx !== -1) {
        const r0 = run[0];
        const rm0 = ringMeta[r0.ringIdx];
        junctionStubs.push({
          chainIdx,
          otherChainIdx: startOtherIdx,
          side,
          isEndOfRun: false,
          ix: r0.ix,
          iz: r0.iz,
          ox: r0.ox,
          oz: r0.oz,
          edgeX: r0.edgeX,
          edgeZ: r0.edgeZ,
          awayTanX: -rm0.tanX,
          awayTanZ: -rm0.tanZ,
          deckY: r0.deckY,
          topY: r0.deckY + curbTop,
          distAlong: r0.dist,
        });
      }
      if (endReason === 'otherRoad' && endOtherIdx !== -1) {
        const r1 = run[run.length - 1];
        const rm1 = ringMeta[r1.ringIdx];
        junctionStubs.push({
          chainIdx,
          otherChainIdx: endOtherIdx,
          side,
          isEndOfRun: true,
          ix: r1.ix,
          iz: r1.iz,
          ox: r1.ox,
          oz: r1.oz,
          edgeX: r1.edgeX,
          edgeZ: r1.edgeZ,
          awayTanX: rm1.tanX,
          awayTanZ: rm1.tanZ,
          deckY: r1.deckY,
          topY: r1.deckY + curbTop,
          distAlong: r1.dist,
        });
      }
    };

    const makeInterpolatedPlazaCurbPt = (
      side: -1 | 1,
      iInside: number,
      iOutside: number,
      ap: (typeof aprons)[number],
    ): CurbRunPt => {
      const rIn = ringMeta[iInside];
      const rOut = ringMeta[iOutside];
      const bxIn = side === -1 ? rIn.lx : rIn.rxp;
      const bzIn = side === -1 ? rIn.lz : rIn.rzp;
      const bxOut = side === -1 ? rOut.lx : rOut.rxp;
      const bzOut = side === -1 ? rOut.lz : rOut.rzp;
      const targetR = ap.r - 0.04;
      let lo = 0;
      let hi = 1;
      for (let bi = 0; bi < 10; bi++) {
        const u = (lo + hi) * 0.5;
        const px = bxIn + (bxOut - bxIn) * u;
        const pz = bzIn + (bzOut - bzIn) * u;
        if (Math.hypot(px - ap.x, pz - ap.z) < targetR) lo = u;
        else hi = u;
      }
      const u = (lo + hi) * 0.5;
      const edgeX = bxIn + (bxOut - bxIn) * u;
      const edgeZ = bzIn + (bzOut - bzIn) * u;
      const dirX = rIn.dirX + (rOut.dirX - rIn.dirX) * u;
      const dirZ = rIn.dirZ + (rOut.dirZ - rIn.dirZ) * u;
      const dLen = Math.hypot(dirX, dirZ) || 1;
      const outX = (dirX / dLen) * side;
      const outZ = (dirZ / dLen) * side;
      return {
        ringIdx: iOutside,
        ix: edgeX - outX * 0.02,
        iz: edgeZ - outZ * 0.02,
        ox: edgeX + outX * curbW,
        oz: edgeZ + outZ * curbW,
        edgeX,
        edgeZ,
        deckY: ap.y + 0.10,
        v: rIn.v + (rOut.v - rIn.v) * u,
        dist: rIn.dist + (rOut.dist - rIn.dist) * u,
      };
    };

    for (const side of [-1, 1] as const) {
      let currentRun: CurbRunPt[] = [];
      let startReason = 'start';
      let startOtherIdx = -1;
      let startPlazaApron: (typeof aprons)[number] | null = null;
      for (let i = 0; i <= steps; i++) {
        const rm = ringMeta[i];
        const baseX = side === -1 ? rm.lx : rm.rxp;
        const baseZ = side === -1 ? rm.lz : rm.rzp;
        const outX = rm.dirX * side;
        const outZ = rm.dirZ * side;

        const inChowk =
          baseX > -131.5 && baseX < -53.0 && baseZ > 70 && baseZ < 150.4;
        const inLumbini =
          baseX > LUMBINI_FENCE_BOUNDS.minX - 0.5 &&
          baseX < LUMBINI_FENCE_BOUNDS.maxX + 0.5 &&
          baseZ > LUMBINI_FENCE_BOUNDS.minZ - 0.5 &&
          baseZ < LUMBINI_FENCE_BOUNDS.maxZ + 0.5;
        const inBoudhaGate = isInBoudhaPrecinct(baseX, baseZ, 4.5);
        // For Pumdikot spur (chainIdx === 1), curbs stop cleanly right at the gate cheek curbs (z = -22.55)
        const inPumdikotGate = chainIdx === 1 ? baseZ <= -22.48 : isInPumdikotPrecinct(baseX, baseZ, 3.0);
        const inEastPortfolioGate = isInEastPortfolioPrecinct(baseX, baseZ, 4.2);
        const inPashupatiWestPlaza =
          baseX >= -100.5 && baseX <= -79.0 && baseZ >= 281.5 && baseZ <= 318.5;
        const nearSuspensionBridge =
          baseX >= BRIDGE_BOUNDS.minX - 3.3 &&
          baseX <= BRIDGE_BOUNDS.maxX + 2.4 &&
          Math.abs(baseZ - BRIDGE_BOUNDS.centerZ) <= 4.6;
        const otherCheck = shouldOpenCurbForOtherRoad(chainIdx, rm.centerX, rm.centerZ, baseX, baseZ, outX, outZ);
        let hitPlazaApron: (typeof aprons)[number] | null = null;
        for (let ai = 0; ai < aprons.length; ai++) {
          const ap = aprons[ai];
          if (Math.hypot(baseX - ap.x, baseZ - ap.z) < ap.r - 0.02) {
            hitPlazaApron = ap;
            break;
          }
        }
        let skipReason = '';
        if (inChowk) skipReason = 'chowk';
        else if (inLumbini) skipReason = 'lumbini';
        else if (inBoudhaGate) skipReason = 'boudha';
        else if (inPumdikotGate) skipReason = 'pumdikot';
        else if (inEastPortfolioGate) skipReason = 'eastPort';
        else if (inPashupatiWestPlaza) skipReason = 'pashupati';
        else if (nearSuspensionBridge) skipReason = 'bridge';
        else if (otherCheck.open) skipReason = 'otherRoad';
        else if (hitPlazaApron) skipReason = 'plaza';
        else if (rm.inPond) skipReason = 'pond';

        if (side === -1) rm.skipLeftReason = skipReason;
        else rm.skipRightReason = skipReason;

        if (skipReason) {
          if (currentRun.length > 0) {
            if (skipReason === 'plaza' && hitPlazaApron && i > 0) {
              currentRun.push(makeInterpolatedPlazaCurbPt(side, i, i - 1, hitPlazaApron));
            }
            flushCurbRun(currentRun, side, startReason, skipReason, startOtherIdx, otherCheck.otherIdx);
            currentRun = [];
          }
          startReason = skipReason;
          startOtherIdx = otherCheck.otherIdx;
          startPlazaApron = hitPlazaApron;
          continue;
        }
        if (currentRun.length === 0 && startReason === 'plaza' && startPlazaApron && i > 0) {
          currentRun.push(makeInterpolatedPlazaCurbPt(side, i - 1, i, startPlazaApron));
        }
        currentRun.push({
          ringIdx: i,
          ix: baseX - outX * 0.02,
          iz: baseZ - outZ * 0.02,
          ox: baseX + outX * curbW,
          oz: baseZ + outZ * curbW,
          edgeX: baseX,
          edgeZ: baseZ,
          deckY: rm.deckY,
          v: rm.v,
          dist: rm.dist,
        });
      }
      if (currentRun.length > 0) {
        flushCurbRun(currentRun, side, startReason, 'end', startOtherIdx, -1);
      }
    }

    // Build road surface geometry AFTER curb continuity is resolved so left/right gutters & shoulder stripes
    // run 100% uninterrupted on through-sides at T-junctions and drop cleanly at open branch throats where curved fillets take over.
    for (let i = 0; i <= steps; i++) {
      const br = baseRings[i];
      const rm = ringMeta[i];
      if (!rm.hasLeftCurb && rm.skipLeftReason !== '') {
        rm.leftMark = 0.0;
      }
      if (!rm.hasRightCurb && rm.skipRightReason !== '') {
        rm.rightMark = 0.0;
      }

      const centerY = rm.renderDeckY + rm.crownLift;
      const midY = rm.renderDeckY + rm.crownLift * 0.72;
      const dist = rm.dist;

      positions.push(
        br.lx, rm.renderDeckY, br.lz,
        br.lmx, midY, br.lmz,
        br.centerX, centerY, br.centerZ,
        br.rmx, midY, br.rmz,
        br.rxp, rm.renderDeckY, br.rzp,
      );
      crossAttr.push(-1.0, -0.5, 0.0, 0.5, 1.0);
      distAttr.push(dist, dist, dist, dist, dist);
      for (let vIdx = 0; vIdx < 5; vIdx++) {
        markMaskAttr.push(rm.leftMark, rm.centerMark, rm.rightMark);
      }

      const v = rm.v;
      uvs.push(
        0, v,
        br.halfW * 0.5 * uvScale, v,
        br.halfW * uvScale, v,
        br.halfW * 1.5 * uvScale, v,
        br.halfW * 2.0 * uvScale, v,
      );

      const insideBridgeSpan =
        br.centerX > BRIDGE_BOUNDS.minX - 3.12 &&
        br.centerX < BRIDGE_BOUNDS.maxX + 1.84 &&
        Math.abs(br.centerZ - BRIDGE_BOUNDS.centerZ) <= 4.5;
      const nextRing = i < steps ? baseRings[i + 1] : null;
      const nextInsideBridgeSpan = nextRing
        ? nextRing.centerX > BRIDGE_BOUNDS.minX - 3.12 &&
          nextRing.centerX < BRIDGE_BOUNDS.maxX + 1.84 &&
          Math.abs(nextRing.centerZ - BRIDGE_BOUNDS.centerZ) <= 4.5
        : false;
      const skipOverlapQuad = rm.isNearEndpointOverlap && i > 0 && ringMeta[i - 1]?.isNearEndpointOverlap;

      if (i < steps && !insideBridgeSpan && !nextInsideBridgeSpan && !skipOverlapQuad) {
        const base = i * 5;
        const next = base + 5;
        for (let seg = 0; seg < 4; seg++) {
          indices.push(base + seg, base + seg + 1, next + seg);
          indices.push(base + seg + 1, next + seg + 1, next + seg);
        }
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roadGeo.setAttribute('aRoadCross', new THREE.Float32BufferAttribute(crossAttr, 1));
    roadGeo.setAttribute('aRoadDist', new THREE.Float32BufferAttribute(distAttr, 1));
    roadGeo.setAttribute('aRoadMarkMask', new THREE.Float32BufferAttribute(markMaskAttr, 3));
    roadGeo.setIndex(indices);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(roadGeo, roadRibbonMat);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // Populate slope-aligned hardware samples & zebra crosswalk placements with exact spline evaluation
    let chainPlazaCrosswalkAdded = false;
    const evalCenterAtDist = (d: number) => {
      const u = THREE.MathUtils.clamp(d / len, 0, 1);
      const pt = curve.getPointAt(u);
      const tn = curve.getTangentAt(u);
      const tLen = Math.hypot(tn.x, tn.z) || 1;
      const tX = tn.x / tLen;
      const tZ = tn.z / tLen;
      return {
        x: pt.x,
        z: pt.z,
        dirX: -tZ,
        dirZ: tX,
        tanX: tX,
        tanZ: tZ,
      };
    };

    for (let i = 0; i < ringMeta.length; i++) {
      const rm = ringMeta[i];
      const prev = ringMeta[Math.max(0, i - 1)];
      const next = ringMeta[Math.min(ringMeta.length - 1, i + 1)];
      const dDist = Math.max(0.05, next.dist - prev.dist);
      const tanY = (next.deckY - prev.deckY) / dDist;
      const roadW = rm.halfW * 2;
      hardwareSamples.push({
        centerX: rm.centerX,
        centerZ: rm.centerZ,
        dirX: rm.dirX,
        dirZ: rm.dirZ,
        tanX: rm.tanX,
        tanY,
        tanZ: rm.tanZ,
        deckY: rm.deckY,
        crownLift: rm.crownLift,
        dist: rm.dist,
        width: roadW,
        hasLeftCurb: rm.hasLeftCurb,
        hasRightCurb: rm.hasRightCurb,
        markMask: rm.centerMark,
        nearPlazaEdge: rm.nearPlazaEdge,
        inPond: rm.inPond,
        evalCenterAtDist,
      });

      if (!chainPlazaCrosswalkAdded && rm.nearPlazaEdge && !rm.inPond) {
        addCrosswalkUnique({
          x: rm.centerX,
          z: rm.centerZ,
          y: rm.deckY,
          tanX: rm.tanX,
          tanY,
          tanZ: rm.tanZ,
          dirX: rm.dirX,
          dirZ: rm.dirZ,
          width: roadW,
          crownLift: rm.crownLift,
          withStopBar: false,
        });
        chainPlazaCrosswalkAdded = true;
      }

      // Crosswalks at major precinct/junction mouths where markings transition from open road to courtyard/junction
      if (i > 4 && i < ringMeta.length - 4 && !rm.inPond && prev.centerMark >= 0.72 && rm.centerMark < 0.45) {
        addCrosswalkUnique({
          x: prev.centerX,
          z: prev.centerZ,
          y: prev.deckY,
          tanX: prev.tanX,
          tanY,
          tanZ: prev.tanZ,
          dirX: prev.dirX,
          dirZ: prev.dirZ,
          width: roadW,
          crownLift: prev.crownLift,
          withStopBar: true,
        });
      }
    }
  }

  // Synthesize virtual destination stubs for Pumdikot Gate cheek curbs so road[0] north curbs curve seamlessly right into the stone gate!
  const pumdikotSouthGateZ = PUMDIKOT_COMPLEX.centerZ + PUMDIKOT_COMPLEX.southGateLocalZ + 5.50; // -22.50
  const virtualPumdikotStubs: CurbJunctionStub[] = [
    {
      chainIdx: 1,
      otherChainIdx: 0,
      side: -1,
      isEndOfRun: false,
      ix: -53.20,
      iz: pumdikotSouthGateZ,
      ox: -53.46,
      oz: pumdikotSouthGateZ,
      edgeX: -53.22,
      edgeZ: pumdikotSouthGateZ,
      awayTanX: 0,
      awayTanZ: 1,
      deckY: 0.032,
      topY: 0.11,
      distAlong: 5.05,
    },
    {
      chainIdx: 1,
      otherChainIdx: 0,
      side: 1,
      isEndOfRun: false,
      ix: -46.80,
      iz: pumdikotSouthGateZ,
      ox: -46.54,
      oz: pumdikotSouthGateZ,
      edgeX: -46.78,
      edgeZ: pumdikotSouthGateZ,
      awayTanX: 0,
      awayTanZ: 1,
      deckY: 0.032,
      topY: 0.11,
      distAlong: 5.05,
    },
  ];
  const allFilletCandidates = [...junctionStubs, ...virtualPumdikotStubs];

  const pushUpJuncTri = (i0: number, i1: number, i2: number) => {
    const x0 = juncPositions[i0 * 3], z0 = juncPositions[i0 * 3 + 2];
    const x1 = juncPositions[i1 * 3], z1 = juncPositions[i1 * 3 + 2];
    const x2 = juncPositions[i2 * 3], z2 = juncPositions[i2 * 3 + 2];
    const e1x = x1 - x0, e1z = z1 - z0;
    const e2x = x2 - x0, e2z = z2 - z0;
    if (e1z * e2x - e1x * e2z > 0) juncIndices.push(i0, i1, i2);
    else juncIndices.push(i0, i2, i1);
  };

  // Build smooth curved corner curb fillets & flush paved asphalt corner strips + fans at every T/Y junction
  for (let i = 0; i < junctionStubs.length; i++) {
    const a = junctionStubs[i];
    if (a.used) continue;
    let bestJ = -1;
    let bestScore = Infinity;
    for (let j = 0; j < allFilletCandidates.length; j++) {
      if (i === j) continue;
      const b = allFilletCandidates[j];
      if (b.used || a.chainIdx === b.chainIdx) continue;
      if (a.otherChainIdx !== b.chainIdx && b.otherChainIdx !== a.chainIdx) continue;
      const d = Math.hypot(a.ix - b.ix, a.iz - b.iz);
      if (d < 0.7 || d > 8.5) continue;
      if (d < bestScore) {
        bestScore = d;
        bestJ = j;
      }
    }
    if (bestJ === -1) continue;
    const b = allFilletCandidates[bestJ];
    a.used = true;
    b.used = true;

    // Intersect lines P_a + t * T_a and P_b + s * T_b to place smooth Bezier apex
    const det = a.awayTanX * -b.awayTanZ - a.awayTanZ * -b.awayTanX;
    let ctrlIx = (a.ix + b.ix) * 0.5;
    let ctrlIz = (a.iz + b.iz) * 0.5;
    let ctrlOx = (a.ox + b.ox) * 0.5;
    let ctrlOz = (a.oz + b.oz) * 0.5;
    if (Math.abs(det) > 0.12) {
      const dxI = b.ix - a.ix;
      const dzI = b.iz - a.iz;
      const tParam = (dxI * -b.awayTanZ - dzI * -b.awayTanX) / det;
      const sParam = (a.awayTanX * dzI - a.awayTanZ * dxI) / det;
      if (tParam > 0.2 && tParam < 6.5 && sParam > 0.2 && sParam < 6.5) {
        ctrlIx = a.ix + a.awayTanX * tParam;
        ctrlIz = a.iz + a.awayTanZ * tParam;
        ctrlOx = a.ox + a.awayTanX * tParam;
        ctrlOz = a.oz + a.awayTanZ * tParam;
      }
    }

    const filletSegs = 12;
    const arcPts: Array<{
      ix: number;
      iz: number;
      ox: number;
      oz: number;
      innerBaseY: number;
      topY: number;
      botY: number;
      v: number;
    }> = [];
    for (let s = 0; s <= filletSegs; s++) {
      const u = s / filletSegs;
      const omt = 1 - u;
      const ix = omt * omt * a.ix + 2 * omt * u * ctrlIx + u * u * b.ix;
      const iz = omt * omt * a.iz + 2 * omt * u * ctrlIz + u * u * b.iz;
      const ox = omt * omt * a.ox + 2 * omt * u * ctrlOx + u * u * b.ox;
      const oz = omt * omt * a.oz + 2 * omt * u * ctrlOz + u * u * b.oz;
      const yDeck = THREE.MathUtils.lerp(a.deckY, b.deckY, u);
      const yTop = THREE.MathUtils.lerp(a.topY, b.topY, u);
      arcPts.push({
        ix,
        iz,
        ox,
        oz,
        innerBaseY: yDeck - 0.10,
        topY: yTop,
        botY: yDeck - 0.40,
        v: u * 2.2,
      });
    }

    // Ensure curb polygon winding matches outward normal of arcPts[0]
    const p0 = arcPts[0];
    const p1 = arcPts[1];
    const tangX = p1.ix - p0.ix;
    const tangZ = p1.iz - p0.iz;
    const outAx = p0.ox - p0.ix;
    const outAz = p0.oz - p0.iz;
    const crossSide = tangZ * outAx - tangX * outAz;
    appendCurbRibbon(arcPts, crossSide < 0, false, true);

    // Emit seamless 3-ring curved corner strip carrying continuous concrete gutter (0.905..1.0)
    // and continuous solid white shoulder line (0.790..0.838) connecting main road <-> branch road,
    // plus an underlying triangle fan covering any exterior bare grass corner wedge.
    const cornerPivotX = (a.edgeX + b.edgeX) * 0.5 - (ctrlOx - (a.edgeX + b.edgeX) * 0.5) * 0.85;
    const cornerPivotZ = (a.edgeZ + b.edgeZ) * 0.5 - (ctrlOz - (a.edgeZ + b.edgeZ) * 0.5) * 0.85;
    const pivotY = Math.min(a.deckY, b.deckY) - 0.004;
    const pvtIdx = juncVertCount;
    juncPositions.push(cornerPivotX, pivotY, cornerPivotZ);
    juncUvs.push(cornerPivotX * 0.25, cornerPivotZ * 0.25);
    juncCrossAttr.push(0.45);
    juncDistAttr.push(a.distAlong);
    juncMarkAttr.push(0, 0, 0);
    juncVertCount++;

    const ringVerts: number[] = [];
    let arcDistAccum = a.distAlong;
    for (let s = 0; s <= filletSegs; s++) {
      const ap = arcPts[s];
      if (s > 0) {
        arcDistAccum += Math.hypot(ap.ix - arcPts[s - 1].ix, ap.iz - arcPts[s - 1].iz);
      }
      const yDeck = THREE.MathUtils.lerp(a.deckY, b.deckY, s / filletSegs);
      const outLen = Math.hypot(ap.ox - ap.ix, ap.oz - ap.iz) || 1;
      const inX = -(ap.ox - ap.ix) / outLen;
      const inZ = -(ap.oz - ap.iz) / outLen;
      const maxPivotDist = Math.hypot(cornerPivotX - ap.ix, cornerPivotZ - ap.iz);
      const topOff = Math.min(0.56, maxPivotDist * 0.62); // covers white line (0.39..0.50m) + gutter (0..0.23m)
      const botOff = Math.min(0.68, maxPivotDist * 0.78); // tucks 2mm underneath main/branch asphalt cleanly

      const mTopX = ap.ix + inX * topOff;
      const mTopZ = ap.iz + inZ * topOff;
      const mBotX = ap.ix + inX * botOff;
      const mBotZ = ap.iz + inZ * botOff;

      const crossTop = 1.0 - topOff / 2.4;
      const crossBot = 1.0 - botOff / 2.4;

      const base = juncVertCount;
      // 0: inner tucked lip (yDeck - 0.002)
      juncPositions.push(mBotX, yDeck - 0.002, mBotZ);
      juncUvs.push(mBotX * 0.25, mBotZ * 0.25);
      juncCrossAttr.push(crossBot);
      juncDistAttr.push(arcDistAccum);
      juncMarkAttr.push(1, 0, 1);

      // 1: raised corner shoulder edge carrying white stripe (yDeck + 0.002)
      juncPositions.push(mTopX, yDeck + 0.002, mTopZ);
      juncUvs.push(mTopX * 0.25, mTopZ * 0.25);
      juncCrossAttr.push(crossTop);
      juncDistAttr.push(arcDistAccum);
      juncMarkAttr.push(1, 0, 1);

      // 2: outer curb-toe edge carrying concrete gutter (yDeck + 0.002)
      juncPositions.push(ap.ix, yDeck + 0.002, ap.iz);
      juncUvs.push(ap.ix * 0.25, ap.iz * 0.25);
      juncCrossAttr.push(1.0);
      juncDistAttr.push(arcDistAccum);
      juncMarkAttr.push(1, 0, 1);

      juncVertCount += 3;
      ringVerts.push(base);
    }

    for (let s = 0; s < filletSegs; s++) {
      const r0 = ringVerts[s];
      const r1 = ringVerts[s + 1];
      // Outer gutter & white-stripe strip quad (r+1 <-> r+2)
      pushUpJuncTri(r0 + 1, r0 + 2, r1 + 1);
      pushUpJuncTri(r0 + 2, r1 + 2, r1 + 1);
      // Inner transition lip quad (r+0 <-> r+1)
      pushUpJuncTri(r0, r0 + 1, r1);
      pushUpJuncTri(r0 + 1, r1 + 1, r1);
      // Interior corner grass-seal triangle fan
      pushUpJuncTri(pvtIdx, r0, r1);
    }
  }

  if (juncPositions.length > 0) {
    const juncGeo = new THREE.BufferGeometry();
    juncGeo.setAttribute('position', new THREE.Float32BufferAttribute(juncPositions, 3));
    juncGeo.setAttribute('uv', new THREE.Float32BufferAttribute(juncUvs, 2));
    juncGeo.setAttribute('aRoadCross', new THREE.Float32BufferAttribute(juncCrossAttr, 1));
    juncGeo.setAttribute('aRoadDist', new THREE.Float32BufferAttribute(juncDistAttr, 1));
    juncGeo.setAttribute('aRoadMarkMask', new THREE.Float32BufferAttribute(juncMarkAttr, 3));
    juncGeo.setIndex(juncIndices);
    juncGeo.computeVertexNormals();
    const juncMesh = new THREE.Mesh(juncGeo, roadRibbonMat);
    juncMesh.receiveShadow = true;
    group.add(juncMesh);
  }

  if (embPositions.length > 0) {
    const embGeo = new THREE.BufferGeometry();
    embGeo.setAttribute('position', new THREE.Float32BufferAttribute(embPositions, 3));
    embGeo.setAttribute('uv', new THREE.Float32BufferAttribute(embUvs, 2));
    embGeo.setAttribute('color', new THREE.Float32BufferAttribute(embColors, 3));
    embGeo.setIndex(embIndices);
    embGeo.computeVertexNormals();
    const embMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: textures.meadowMap,
      normalMap: textures.meadowNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.96,
      metalness: 0.0,
    });
    const embMesh = new THREE.Mesh(embGeo, embMat);
    embMesh.receiveShadow = true;
    embMesh.userData.nonCollidable = true;
    group.add(embMesh);
  }

  if (curbPositions.length > 0) {
    const continuousCurbGeo = new THREE.BufferGeometry();
    continuousCurbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
    continuousCurbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
    continuousCurbGeo.setIndex(curbIndices);
    continuousCurbGeo.computeVertexNormals();
    const continuousCurbMesh = new THREE.Mesh(continuousCurbGeo, curbMat);
    continuousCurbMesh.castShadow = true;
    continuousCurbMesh.receiveShadow = true;
    group.add(continuousCurbMesh);
  }

  buildModernRoadHardware(group, modernAsphalt, hardwareSamples, crosswalkPlacements);

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  const lanternGroup = new THREE.Group();
  lanternGroup.userData.snapCategory = 'lantern-root';
  group.add(lanternGroup);

  const lanternStoneMat = getCachedMaterial(textures, 'road-lantern-stone', () =>
    new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      normalMap: textures.cobbleNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: textures.cobbleRough,
      aoMap: textures.cobbleAo,
      aoMapIntensity: 0.86,
      color: 0xa29c91,
      roughness: 1.0,
    }),
  );
  const mileRoofMat = getCachedMaterial(textures, 'milepost-clay-roof', () =>
    new THREE.MeshStandardMaterial({
      map: textures.roofTileMap,
      normalMap: textures.roofTileNormal,
      color: 0x9b543a,
      roughness: 0.78,
    }),
  );
  const mileTimberMat = getCachedMaterial(textures, 'milepost-timber', () =>
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormal,
      color: 0x705136,
      roughness: 0.82,
    }),
  );
  const mileBrassMat = getCachedMaterial(textures, 'milepost-brass', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  // Handcrafted Newari Stone & Carved Timber Directional Steles along Southern Perimeter Boulevard & Pashupati West Avenue
  const milepostSpecs: Array<{ x: number; z: number; rotY: number; lines: string[] }> = [
    {
      x: -96.5,
      z: 166.0,
      rotY: 0.15,
      lines: ['<- LUMBINI', 'JANAKI ^', 'v PASHUPATI'],
    },
    {
      x: -33.5,
      z: 228.0,
      rotY: 0.0,
      lines: ['PASHUPATINATH', 'NORTH GATE v', '<- PASCHIM DWAR'],
    },
    {
      x: -97.0,
      z: 276.0,
      rotY: 1.57,
      lines: ['PASCHIM DWAR ->', 'PASHUPATINATH', '<- BOUDHANATH'],
    },
    {
      x: -168.0,
      z: 293.0,
      rotY: 1.57,
      lines: ['<- BOUDHANATH', 'KORA PLAZA', 'PASHUPATI ->'],
    },
    {
      x: -43.5,
      z: -24.5,
      rotY: -0.3,
      lines: ['PUMDIKOT ^', '108-FT SHIVA', 'RIVER BRIDGE ->'],
    },
    {
      x: 56.0,
      z: -19.5,
      rotY: 0.25,
      lines: ['EDUCATION QUAD ->', 'PROJECTS FOUNDRY ^', 'RESEARCH · OSS'],
    },
    {
      x: 182.0,
      z: -39.0,
      rotY: -0.22,
      lines: ['<- VIT · KMSS', 'PROJECTS FOUNDRY ->', 'RESEARCH ^'],
    },
    {
      x: 78.0,
      z: 120.5,
      rotY: 0.35,
      lines: ['EXPERIENCE HALL ->', 'OPEN SOURCE ->', 'v CONTACT HUB'],
    },
    {
      x: 356.0,
      z: 120.5,
      rotY: 0.55,
      lines: ['<- EXPERIENCE HALL', 'OPEN SOURCE ->', 'SANCTUARY PARK'],
    },
  ];
  for (const mp of milepostSpecs) {
    const my = sampleTerrainMeshHeight(terrainMesh, mp.x, mp.z);
    const mpGroup = new THREE.Group();
    mpGroup.position.set(mp.x, my, mp.z);
    mpGroup.rotation.y = mp.rotY;
    mpGroup.userData.snapCategory = 'milepost';
    mpGroup.userData.lockXZ = true;

    const footing = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 0.78), lanternStoneMat);
    footing.position.y = -0.04;
    footing.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.62), curbMat);
    plinth.position.y = 0.23;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.46, 0.34), curbMat);
    pillar.position.y = 1.08;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.10, 0.48), mileTimberMat);
    collar.position.y = 1.82;
    collar.castShadow = true;
    // Bracketed timber corbels supporting traditional sloped Newari roof canopy
    for (const bx of [-0.28, 0.28]) {
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.56), mileTimberMat);
      corbel.position.set(bx, 1.91, 0);
      mpGroup.add(corbel);
    }
    const roofCap = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.36, 4), mileRoofMat);
    roofCap.rotation.y = Math.PI * 0.25;
    roofCap.scale.set(1.18, 1.0, 0.82);
    roofCap.position.y = 2.13;
    roofCap.castShadow = true;
    const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 10), mileBrassMat);
    finialBase.position.y = 2.33;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 10), mileBrassMat);
    finial.position.y = 2.43;
    mpGroup.add(footing, plinth, pillar, collar, roofCap, finialBase, finial);

    if (typeof document !== 'undefined') {
      const mc = document.createElement('canvas');
      mc.width = 256;
      mc.height = 192;
      const mctx = mc.getContext('2d');
      if (mctx) {
        mctx.fillStyle = '#25211d';
        mctx.fillRect(0, 0, 256, 192);
        mctx.strokeStyle = '#d4a244';
        mctx.lineWidth = 6;
        mctx.strokeRect(8, 8, 240, 176);
        mctx.fillStyle = '#f7e4b8';
        mctx.font = 'bold 22px Georgia, serif';
        mctx.textAlign = 'center';
        mp.lines.forEach((ln, idx) => mctx.fillText(ln, 128, 56 + idx * 44));
      }
      const mTex = new THREE.CanvasTexture(mc);
      mTex.colorSpace = THREE.SRGBColorSpace;
      const plaqueMat = new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.6 });
      const frontP = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.74), plaqueMat);
      frontP.position.set(0, 1.16, 0.175);
      const backP = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.74), plaqueMat);
      backP.rotation.y = Math.PI;
      backP.position.set(0, 1.16, -0.175);
      mpGroup.add(frontP, backP);
    }
    group.add(mpGroup);
  }

  return { group, lanternGroup, lanternLights };
}

function mergeStaticGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let totalVerts = 0;
  let hasOcc = true;
  let hasTwigWeight = true;
  for (const g of nonIndexed) {
    totalVerts += g.attributes.position.count;
    if (!g.attributes.aCrownOcc) hasOcc = false;
    if (!g.attributes.aTwigWeight) hasTwigWeight = false;
  }
  const posArr = new Float32Array(totalVerts * 3);
  const normArr = new Float32Array(totalVerts * 3);
  const uvArr = new Float32Array(totalVerts * 2);
  const occArr = hasOcc ? new Float32Array(totalVerts) : null;
  const twigArr = hasTwigWeight ? new Float32Array(totalVerts) : null;

  let vOffset = 0;
  for (const g of nonIndexed) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const occ = g.attributes.aCrownOcc;
    const tw = g.attributes.aTwigWeight;
    for (let i = 0; i < pos.count; i++) {
      const dst3 = (vOffset + i) * 3;
      const dst2 = (vOffset + i) * 2;
      posArr[dst3] = pos.getX(i);
      posArr[dst3 + 1] = pos.getY(i);
      posArr[dst3 + 2] = pos.getZ(i);
      normArr[dst3] = norm.getX(i);
      normArr[dst3 + 1] = norm.getY(i);
      normArr[dst3 + 2] = norm.getZ(i);
      uvArr[dst2] = uv ? uv.getX(i) : 0;
      uvArr[dst2 + 1] = uv ? uv.getY(i) : 0;
      if (occArr && occ) occArr[vOffset + i] = occ.getX(i);
      if (twigArr && tw) twigArr[vOffset + i] = tw.getX(i);
    }
    vOffset += pos.count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  const uvAttr = new THREE.BufferAttribute(uvArr, 2);
  out.setAttribute('uv', uvAttr);
  out.setAttribute('uv1', uvAttr.clone());
  if (occArr) out.setAttribute('aCrownOcc', new THREE.BufferAttribute(occArr, 1));
  if (twigArr) out.setAttribute('aTwigWeight', new THREE.BufferAttribute(twigArr, 1));
  return out;
}

function stitchTreeSeamNormals(
  geo: THREE.BufferGeometry,
  tubularSegs: number,
  radialSegs: number,
): void {
  const norm = geo.attributes.normal;
  if (!norm) return;
  const stride = radialSegs + 1;
  for (let i = 0; i <= tubularSegs; i++) {
    const a = i * stride;
    const b = a + radialSegs;
    const nx = norm.getX(a) + norm.getX(b);
    const ny = norm.getY(a) + norm.getY(b);
    const nz = norm.getZ(a) + norm.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(a, nx / len, ny / len, nz / len);
    norm.setXYZ(b, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
}

function buildFlaredRootTrunkGeo(
  pts: Array<[number, number, number]>,
  rootAngles: ReadonlyArray<number>,
  rBase: number,
  rTop: number,
  tubularSegs = 20,
  radialSegs = 16,
  rootFlareStrength = 1.0,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const rx = new THREE.Vector3();
  const rz = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, tan).normalize();
    rx.set(1, 0, 0).addScaledVector(tan, -tan.x);
    if (rx.lengthSq() < 1e-4) rx.set(0, 0, 1).addScaledVector(tan, -tan.z);
    rx.normalize();
    rz.crossVectors(rx, tan).normalize();

    const coreR = THREE.MathUtils.lerp(rBase, rTop, Math.pow(t, 0.72));
    const rootCollarW = Math.pow(Math.max(0, 1 - t / 0.44), 2.1) * rootFlareStrength;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      let buttress = 0;
      for (let r = 0; r < rootAngles.length; r++) {
        const ra = rootAngles[r] + (1 - Math.min(1, t * 2.2)) * 0.05;
        const dAng = Math.atan2(Math.sin(ang - ra), Math.cos(ang - ra));
        buttress = Math.max(buttress, Math.exp(-dAng * dAng * 6.8));
      }
      const barkFlute = 1.0 + 0.042 * Math.sin(ang * 4 + t * 5.0) + 0.025 * Math.cos(ang * 7 - t * 9.0);
      const finalR = coreR * barkFlute + rootCollarW * (0.045 + 0.135 * buttress);

      N.set(cos * rx.x + sin * rz.x, cos * rx.y + sin * rz.y, cos * rx.z + sin * rz.z).normalize();
      v.copy(P).addScaledVector(N, finalR);
      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegs, t * 2.6);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = (radialSegs + 1) * i + j;
      const b = (radialSegs + 1) * (i + 1) + j;
      const c = (radialSegs + 1) * (i + 1) + (j + 1);
      const d = (radialSegs + 1) * i + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  // Smooth rounded apex dome cap (zero open pipe rims)
  const endTan = curve.getTangentAt(1).normalize();
  const apex = curve.getPointAt(1).addScaledVector(endTan, Math.max(0.015, rTop * 0.65));
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  normals.push(endTan.x, endTan.y, endTan.z);
  uvs.push(0.5, 2.75);
  const lastRing = (radialSegs + 1) * tubularSegs;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRing + j, apexIdx, lastRing + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  stitchTreeSeamNormals(geo, tubularSegs, radialSegs);
  return geo;
}

function buildTaperedCurvedBranchGeo(
  pts: Array<[number, number, number]>,
  rStart: number,
  rEnd: number,
  tubularSegs = 10,
  radialSegs = 8,
  collarSwell = true,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();
  const prevTan = curve.getTangentAt(0).normalize();
  const refAxis = Math.abs(prevTan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const nVec = new THREE.Vector3().crossVectors(prevTan, refAxis).normalize();
  const bVec = new THREE.Vector3().crossVectors(prevTan, nVec).normalize();
  const tan = new THREE.Vector3();
  const stepQuat = new THREE.Quaternion();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    if (i > 0) {
      curve.getTangentAt(t, tan).normalize();
      stepQuat.setFromUnitVectors(prevTan, tan);
      nVec.applyQuaternion(stepQuat).normalize();
      bVec.crossVectors(tan, nVec).normalize();
      prevTan.copy(tan);
    }
    const baseR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.84));
    const swell = collarSwell && t < 0.18 ? 1.0 + 0.22 * Math.pow(1 - t / 0.18, 2) : 1.0;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const burl = 1.0 + 0.055 * Math.sin(ang * 3 + t * 7.5) * (1 - t * 0.5);
      N.set(cos * nVec.x + sin * bVec.x, cos * nVec.y + sin * bVec.y, cos * nVec.z + sin * bVec.z).normalize();
      v.copy(P).addScaledVector(N, baseR * swell * burl);
      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegs, t * 2.2);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = (radialSegs + 1) * i + j;
      const b = (radialSegs + 1) * (i + 1) + j;
      const c = (radialSegs + 1) * (i + 1) + (j + 1);
      const d = (radialSegs + 1) * i + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  // Tapered closed bud tip so zero branch ends look like chopped tubes
  const endTan = curve.getTangentAt(1).normalize();
  const apex = curve.getPointAt(1).addScaledVector(endTan, Math.max(0.012, rEnd * 1.4));
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  normals.push(endTan.x, endTan.y, endTan.z);
  uvs.push(0.5, 2.3);
  const lastRing = (radialSegs + 1) * tubularSegs;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRing + j, lastRing + j + 1, apexIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  stitchTreeSeamNormals(geo, tubularSegs, radialSegs);
  return geo;
}

interface BotanicalSprigAnchor {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  size: number;
  occ: number;
  twigWeight: number;
  roll: number;
}

interface TreeSkeletonBundle {
  trunkGeo: THREE.BufferGeometry;
  anchors: BotanicalSprigAnchor[];
  crownCenterY: number;
}

function buildVolumetricSprigCanopyGeo(
  anchors: BotanicalSprigAnchor[],
  crownCenterY: number,
  options?: { cupArch?: number; cardAspect?: number; embedOffset?: number },
): THREE.BufferGeometry {
  const cupArch = options?.cupArch ?? 0.14;
  const aspect = options?.cardAspect ?? 1.04;
  const embedOffset = options?.embedOffset ?? -0.042;
  const cards: THREE.BufferGeometry[] = [];
  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const qAlign = new THREE.Quaternion();
  const qRoll = new THREE.Quaternion();
  const mat4 = new THREE.Matrix4();
  const posVec = new THREE.Vector3();
  const scaleVec = new THREE.Vector3(1, 1, 1);

  const fanSpecs: ReadonlyArray<{ yaw: number; pitch: number; wScale: number; hScale: number }> = [
    { yaw: 0.0, pitch: 0.14, wScale: 1.0, hScale: 1.0 },
    { yaw: 0.94, pitch: -0.18, wScale: 0.92, hScale: 0.95 },
    { yaw: -0.94, pitch: -0.14, wScale: 0.90, hScale: 0.94 },
  ];

  for (let ai = 0; ai < anchors.length; ai++) {
    const a = anchors[ai];
    dirVec.set(a.dx, a.dy, a.dz);
    if (dirVec.lengthSq() < 1e-5) dirVec.set(0, 1, 0);
    else dirVec.normalize();
    qAlign.setFromUnitVectors(upVec, dirVec);

    // 3-plane whorled botanical shoot fan sharing the exact same (0, 0, 0) socket embedded inside the 3D twig tip
    for (let fi = 0; fi < fanSpecs.length; fi++) {
      const fs = fanSpecs[fi];
      const w = a.size * fs.wScale;
      const h = a.size * aspect * fs.hScale;
      const g = new THREE.PlaneGeometry(w, h, 3, 4);
      g.translate(0, h * 0.5, 0);
      const pos = g.attributes.position;
      const count = pos.count;
      const occArr = new Float32Array(count);
      const twArr = new Float32Array(count);

      for (let vi = 0; vi < count; vi++) {
        const px = pos.getX(vi);
        const py = pos.getY(vi);
        const normY = THREE.MathUtils.clamp(py / h, 0, 1);
        const normX = px / (w * 0.5);
        const archZ =
          -0.12 * h * Math.pow(normY, 1.55) + (1.0 - normX * normX) * w * (cupArch * 0.54);
        pos.setZ(vi, archZ);
        occArr[vi] = THREE.MathUtils.clamp(a.occ + normY * 0.14 - normX * normX * 0.04, 0.36, 1.15);
        // Zero flutter strictly at uv.y <= 0.08 so painted woody stem stays 100% locked onto the 3D twig!
        twArr[vi] = a.twigWeight * THREE.MathUtils.smoothstep(normY, 0.08, 0.94);
      }
      g.setAttribute('aCrownOcc', new THREE.BufferAttribute(occArr, 1));
      g.setAttribute('aTwigWeight', new THREE.BufferAttribute(twArr, 1));
      g.computeVertexNormals();

      g.rotateY(fs.yaw);
      g.rotateX(fs.pitch);
      qRoll.setFromAxisAngle(dirVec, a.roll);
      const qFinal = qAlign.clone().premultiply(qRoll);
      posVec.set(a.x, a.y, a.z).addScaledVector(dirVec, embedOffset);
      mat4.compose(posVec, qFinal, scaleVec);
      g.applyMatrix4(mat4);
      cards.push(g);
    }
  }

  const merged = mergeStaticGeometries(cards);
  // Blend volumetric radial crown normals (62%) with curved sprig surface normals (38%) for crisp sunlit leaf relief
  const mPos = merged.attributes.position;
  const mNorm = merged.attributes.normal;
  for (let i = 0; i < mPos.count; i++) {
    const rx = mPos.getX(i) * 0.72;
    const ry = (mPos.getY(i) - crownCenterY) * 0.78 + 0.68;
    const rz = mPos.getZ(i) * 0.72;
    const rLen = Math.hypot(rx, ry, rz) || 1;
    const nx = mNorm.getX(i) * 0.38 + (rx / rLen) * 0.62;
    const ny = mNorm.getY(i) * 0.38 + (ry / rLen) * 0.62;
    const nz = mNorm.getZ(i) * 0.38 + (rz / rLen) * 0.62;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    mNorm.setXYZ(i, nx / nLen, ny / nLen, nz / nLen);
  }
  mNorm.needsUpdate = true;
  return merged;
}

export function createInstancedFoliage(
  textures: ProceduralTextureSet,
  terrainMesh?: THREE.Mesh,
): AnimatedFoliageController {
  const group = new THREE.Group();
  const treeSpots = getWorldTreeSpots();

  const bySpecies = new Map<TreeSpecies, TreeSpot[]>();
  for (const spot of treeSpots) {
    const arr = bySpecies.get(spot.type);
    if (arr) arr.push(spot);
    else bySpecies.set(spot.type, [spot]);
  }

  const uTreeTime = { value: 0 };
  const uBumpPos = { value: new THREE.Vector3(0, -999, 0) };
  const uBumpStrength = { value: 0 };
  const uWindPower = { value: 1.0 };

  const applyBarkGroundAndSwayShader = (
    mat: THREE.MeshStandardMaterial,
    darkenBottom: boolean,
  ) => {
    mat.customProgramCacheKey = () => (darkenBottom ? 'tree-bark-sway-birch-v4' : 'tree-bark-sway-v4');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTreeTime = uTreeTime;
      shader.uniforms.uBumpPos = uBumpPos;
      shader.uniforms.uBumpStrength = uBumpStrength;
      shader.uniforms.uWindPower = uWindPower;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTreeTime;
           uniform vec3 uBumpPos;
           uniform float uBumpStrength;
           uniform float uWindPower;
           varying float vBarkLocalY;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vBarkLocalY = position.y;
           vec4 instBase = vec4(0.0, 0.0, 0.0, 1.0);
           #ifdef USE_INSTANCING
             instBase = instanceMatrix * instBase;
           #endif
           float limbWeight = smoothstep(0.95, 5.05, position.y);
           float gustWave = (1.0 + 0.36 * sin(uTreeTime * 0.45 + instBase.x * 0.045 + instBase.z * 0.035)) * uWindPower;
           float macroPhaseX = instBase.x * 0.17 + instBase.z * 0.13 + position.y * 0.42;
           float macroPhaseZ = instBase.z * 0.15 + instBase.x * 0.11 + position.y * 0.36;
           float limbSwayX = (sin(uTreeTime * 1.35 + macroPhaseX) * 0.088 + sin(uTreeTime * 0.72 + macroPhaseX * 0.5) * 0.028) * gustWave;
           float limbSwayZ = (cos(uTreeTime * 1.12 + macroPhaseZ) * 0.064 + cos(uTreeTime * 0.64 + macroPhaseZ * 0.5) * 0.022) * gustWave;
           transformed.x += limbSwayX * limbWeight;
           transformed.z += limbSwayZ * limbWeight;
           if (uBumpStrength > 0.001) {
             float bDist = length(instBase.xz - uBumpPos.xz);
             float bMask = 1.0 - smoothstep(0.5, 4.2, bDist);
             transformed.x += sin(uTreeTime * 26.0) * uBumpStrength * bMask * limbWeight * 0.25;
             transformed.z += cos(uTreeTime * 23.0) * uBumpStrength * bMask * limbWeight * 0.20;
           }`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           varying float vBarkLocalY;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float rootCollarAO = mix(0.66, 1.0, smoothstep(-0.15, 0.48, vBarkLocalY));
           diffuseColor.rgb *= rootCollarAO;
           ${
             darkenBottom
               ? `float birchBaseCork = 1.0 - smoothstep(0.10, 0.72, vBarkLocalY);
                  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.12, 0.10), birchBaseCork * 0.85);`
               : ''
           }`,
        );
    };
  };

  const applyTreeSwayShader = (
    mat: THREE.MeshStandardMaterial | THREE.MeshDepthMaterial,
    isDepth: boolean,
  ) => {
    mat.customProgramCacheKey = () => (isDepth ? 'tree-sway-depth-v4' : 'tree-sway-v4');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTreeTime = uTreeTime;
      shader.uniforms.uBumpPos = uBumpPos;
      shader.uniforms.uBumpStrength = uBumpStrength;
      shader.uniforms.uWindPower = uWindPower;
      shader.uniforms.uSunDir = WORLD_HAZE_UNIFORMS.uSunDir;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           attribute float aCrownOcc;
           attribute float aTwigWeight;
           uniform float uTreeTime;
           uniform vec3 uBumpPos;
           uniform float uBumpStrength;
           uniform float uWindPower;
           varying float vCanopyHeight;
           varying float vCrownOcc;
           varying vec3 vFoliageWorldPos;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec4 instBase = vec4(0.0, 0.0, 0.0, 1.0);
           #ifdef USE_INSTANCING
             instBase = instanceMatrix * instBase;
           #endif
           float limbWeight = smoothstep(0.95, 5.05, position.y);
           float tw = clamp(aTwigWeight, 0.0, 1.2);
           vCanopyHeight = limbWeight;
           vCrownOcc = aCrownOcc > 0.01 ? aCrownOcc : 0.88;
           float gustWave = (1.0 + 0.36 * sin(uTreeTime * 0.45 + instBase.x * 0.045 + instBase.z * 0.035)) * uWindPower;
           float macroPhaseX = instBase.x * 0.17 + instBase.z * 0.13 + position.y * 0.42;
           float macroPhaseZ = instBase.z * 0.15 + instBase.x * 0.11 + position.y * 0.36;
           float limbSwayX = (sin(uTreeTime * 1.35 + macroPhaseX) * 0.088 + sin(uTreeTime * 0.72 + macroPhaseX * 0.5) * 0.028) * gustWave;
           float limbSwayZ = (cos(uTreeTime * 1.12 + macroPhaseZ) * 0.064 + cos(uTreeTime * 0.64 + macroPhaseZ * 0.5) * 0.022) * gustWave;
           // High-frequency tip flutter scales strictly with aTwigWeight (0.0 at every branch attachment socket!)
           float tipFlutterX = sin(uTreeTime * 3.6 + position.x * 2.5 + position.z * 2.1 + instBase.x) * 0.038 * tw * gustWave;
           float tipFlutterZ = cos(uTreeTime * 3.1 + position.z * 2.4 + position.x * 1.9 + instBase.z) * 0.030 * tw * gustWave;
           transformed.x += limbSwayX * limbWeight + tipFlutterX;
           transformed.z += limbSwayZ * limbWeight + tipFlutterZ;
           transformed.y += sin(uTreeTime * 2.8 + position.x * 3.0 + position.z * 2.3) * 0.019 * tw * gustWave;

           if (uBumpStrength > 0.001) {
             float bDist = length(instBase.xz - uBumpPos.xz);
             float bMask = 1.0 - smoothstep(0.5, 4.2, bDist);
             transformed.x += sin(uTreeTime * 26.0) * uBumpStrength * bMask * limbWeight * 0.25 + sin(uTreeTime * 34.0) * uBumpStrength * bMask * tw * 0.06;
             transformed.z += cos(uTreeTime * 23.0) * uBumpStrength * bMask * limbWeight * 0.20 + cos(uTreeTime * 31.0) * uBumpStrength * bMask * tw * 0.05;
           }
           vec4 fwPos = vec4(transformed, 1.0);
           #ifdef USE_INSTANCING
             fwPos = instanceMatrix * fwPos;
           #endif
           vFoliageWorldPos = (modelMatrix * fwPos).xyz;`,
        );

      if (!isDepth) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
             uniform vec3 uSunDir;
             varying float vCanopyHeight;
             varying float vCrownOcc;
             varying vec3 vFoliageWorldPos;`,
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float crownGrad = mix(0.88, 1.18, smoothstep(0.0, 1.0, vCanopyHeight));
             float occShade = mix(0.64, 1.14, clamp(vCrownOcc, 0.0, 1.15));
             diffuseColor.rgb *= crownGrad * occShade;
             vec3 fViewDir = normalize(cameraPosition - vFoliageWorldPos);
             vec3 sDir = normalize(uSunDir);
             float sssGlow = pow(clamp(dot(fViewDir, -sDir), 0.0, 1.0), 2.8) * clamp(vCrownOcc, 0.25, 1.0);
             diffuseColor.rgb += diffuseColor.rgb * vec3(0.28, 0.24, 0.14) * sssGlow * 0.65;`,
          );
      }
    };
  };

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    color: 0xffffff,
    roughness: 0.92,
  });
  applyBarkGroundAndSwayShader(barkMat, false);

  const cherryBarkMat = new THREE.MeshStandardMaterial({
    map: textures.barkCherryMap ?? textures.barkMap,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: 0xffffff,
    roughness: 0.78,
  });
  applyBarkGroundAndSwayShader(cherryBarkMat, false);

  const silverBirchBarkMat = new THREE.MeshStandardMaterial({
    map: textures.barkSilverBirchMap,
    normalMap: textures.barkSilverBirchNormal ?? textures.barkNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    color: 0xffffff,
    roughness: 0.78,
  });
  applyBarkGroundAndSwayShader(silverBirchBarkMat, true);

  const makeFoliageMat = (map: THREE.Texture, roughness = 0.72) => {
    const m = new THREE.MeshStandardMaterial({
      map,
      alphaTest: 0.36,
      color: 0xffffff,
      roughness,
      metalness: 0.01,
      side: THREE.DoubleSide,
    });
    applyTreeSwayShader(m, false);
    return m;
  };

  const makeFoliageDepthMat = (map: THREE.Texture) => {
    const dm = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map,
      alphaTest: 0.36,
    });
    applyTreeSwayShader(dm, true);
    return dm;
  };

  // ===========================================================================
  // 5 High-Resolution Botanical Branching Skeletons + Anchored Sprig Crowns
  // ===========================================================================

  // 1) Broad-Spreading 4-Tier Hierarchical Canopy Tree (Sakura, Maple, Peepal, Jacaranda, Gulmohar, Rhodo)
  const buildWideCanopySkeleton = (): TreeSkeletonBundle => {
    const parts: THREE.BufferGeometry[] = [];
    const anchors: BotanicalSprigAnchor[] = [];
    const rootAngles = [0.1, 1.4, 2.7, 4.1, 5.4];
    parts.push(
      buildFlaredRootTrunkGeo(
        [[0, -0.82, 0], [0.02, 0.1, 0.01], [0.07, 1.02, 0.04], [-0.03, 1.98, -0.02]],
        rootAngles,
        0.25,
        0.135,
        20,
        14,
        1.0,
      ),
    );
    for (let r = 0; r < rootAngles.length; r++) {
      const ra = rootAngles[r];
      parts.push(
        buildTaperedCurvedBranchGeo(
          [
            [Math.cos(ra) * 0.16, 0.08, Math.sin(ra) * 0.16],
            [Math.cos(ra) * 0.36, -0.04, Math.sin(ra) * 0.36],
            [Math.cos(ra) * 0.52, -0.18, Math.sin(ra) * 0.52],
          ],
          0.085,
          0.022,
          5,
          5,
          false,
        ),
      );
    }

    // Central ascending leader splitting into 2 forked crown leaders + twiglets
    const leaderOrigins: Array<{ pts: Array<[number, number, number]>; az: number }> = [
      {
        pts: [
          [-0.02, 1.85, -0.01],
          [0.10, 2.68, 0.08],
          [0.24, 3.48, 0.18],
        ],
        az: 0.64,
      },
      {
        pts: [
          [-0.01, 1.92, -0.01],
          [-0.14, 2.74, -0.09],
          [-0.28, 3.55, -0.18],
        ],
        az: -2.55,
      },
    ];
    for (const ld of leaderOrigins) {
      parts.push(buildTaperedCurvedBranchGeo(ld.pts, 0.092, 0.022, 8, 7));
      const tip = ld.pts[2];
      for (const side of [-1, 1]) {
        const ta = ld.az + side * 0.85;
        const tx = tip[0] + Math.cos(ta) * 0.44;
        const ty = tip[1] + 0.36;
        const tz = tip[2] + Math.sin(ta) * 0.44;
        parts.push(buildTaperedCurvedBranchGeo([tip, [tx, ty, tz]], 0.022, 0.005, 5, 5));
        anchors.push({
          x: tx,
          y: ty,
          z: tz,
          dx: Math.cos(ta) * 0.55,
          dy: 0.84,
          dz: Math.sin(ta) * 0.55,
          size: 0.52,
          occ: 1.05,
          twigWeight: 0.96,
          roll: ta,
        });
      }
      anchors.push({
        x: tip[0],
        y: tip[1],
        z: tip[2],
        dx: Math.cos(ld.az) * 0.25,
        dy: 0.97,
        dz: Math.sin(ld.az) * 0.25,
        size: 0.54,
        occ: 0.96,
        twigWeight: 0.9,
        roll: ld.az,
      });
    }

    // 5 Primary Sinuous Boughs -> 15 Secondary Limbs -> 30 Tertiary Shoots -> 90 Fine Terminal Twiglets
    const boughAngles = [0.22, 1.48, 2.75, 4.02, 5.28];
    for (let b = 0; b < boughAngles.length; b++) {
      const a = boughAngles[b];
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const reach = 1.24 + (b % 2) * 0.22;
      const startY = 1.62 + (b % 3) * 0.14;
      const midX = cosA * reach * 0.52 + Math.sin(a) * 0.08;
      const midY = startY + 0.56;
      const midZ = sinA * reach * 0.52 - Math.cos(a) * 0.08;
      const tipX = cosA * reach;
      const tipY = startY + 1.02 + (b % 2) * 0.16;
      const tipZ = sinA * reach;

      parts.push(
        buildTaperedCurvedBranchGeo(
          [
            [-0.01, startY, 0.01],
            [midX, midY, midZ],
            [tipX, tipY, tipZ],
          ],
          0.108,
          0.032,
          9,
          7,
        ),
      );

      // Inner shaded shootlet anchored directly on primary bough collar
      const innerA = a + (b % 2 === 0 ? 0.52 : -0.52);
      const ix = midX * 0.88 + Math.cos(innerA) * 0.24;
      const iy = midY + 0.22;
      const iz = midZ * 0.88 + Math.sin(innerA) * 0.24;
      parts.push(
        buildTaperedCurvedBranchGeo(
          [
            [midX * 0.88, midY - 0.04, midZ * 0.88],
            [ix, iy, iz],
          ],
          0.026,
          0.006,
          4,
          4,
        ),
      );
      anchors.push({
        x: ix,
        y: iy,
        z: iz,
        dx: Math.cos(innerA) * 0.55,
        dy: 0.83,
        dz: Math.sin(innerA) * 0.55,
        size: 0.48,
        occ: 0.54,
        twigWeight: 0.45,
        roll: innerA,
      });

      const secSpecs: Array<{
        ox: number;
        oy: number;
        oz: number;
        sa: number;
        sReach: number;
        sRise: number;
      }> = [
        { ox: midX, oy: midY, oz: midZ, sa: a - 0.54, sReach: 0.78, sRise: 0.56 },
        { ox: midX * 0.45 + tipX * 0.55, oy: (midY + tipY) * 0.5, oz: midZ * 0.45 + tipZ * 0.55, sa: a + 0.52, sReach: 0.74, sRise: 0.58 },
        { ox: tipX, oy: tipY, oz: tipZ, sa: a + ((b % 2 === 0 ? 1 : -1) * 0.14), sReach: 0.68, sRise: 0.46 },
      ];

      for (let si = 0; si < secSpecs.length; si++) {
        const sp = secSpecs[si];
        const sCos = Math.cos(sp.sa);
        const sSin = Math.sin(sp.sa);
        const smx = sp.ox + sCos * sp.sReach * 0.52;
        const smy = sp.oy + sp.sRise * 0.56;
        const smz = sp.oz + sSin * sp.sReach * 0.52;
        const stx = sp.ox + sCos * sp.sReach;
        const sty = sp.oy + sp.sRise;
        const stz = sp.oz + sSin * sp.sReach;

        parts.push(
          buildTaperedCurvedBranchGeo(
            [
              [sp.ox, sp.oy, sp.oz],
              [smx, smy, smz],
              [stx, sty, stz],
            ],
            0.052,
            0.015,
            7,
            5,
          ),
        );

        // Secondary midpoint shootlet anchored via short woody spur
        const spx = smx + sCos * 0.14;
        const spy = smy + 0.16;
        const spz = smz + sSin * 0.14;
        parts.push(
          buildTaperedCurvedBranchGeo(
            [
              [smx, smy, smz],
              [spx, spy, spz],
            ],
            0.016,
            0.005,
            4,
            4,
          ),
        );
        anchors.push({
          x: spx,
          y: spy,
          z: spz,
          dx: sCos * 0.56,
          dy: 0.82,
          dz: sSin * 0.56,
          size: 0.48,
          occ: 0.72,
          twigWeight: 0.7,
          roll: sp.sa + 0.35,
        });

        // 2 Curved Tertiary Shoots per secondary limb -> each forks into 3 fine Terminal Twiglets
        for (const tSide of [-1, 1]) {
          const ta = sp.sa + tSide * 0.46;
          const tCos = Math.cos(ta);
          const tSin = Math.sin(ta);
          const tox = tSide < 0 ? smx * 0.3 + stx * 0.7 : stx;
          const toy = tSide < 0 ? smy * 0.3 + sty * 0.7 : sty;
          const toz = tSide < 0 ? smz * 0.3 + stz * 0.7 : stz;
          const tReach = 0.44 + (si === 2 ? 0.05 : 0);
          const tmx = tox + tCos * tReach * 0.55;
          const tmy = toy + 0.22;
          const tmz = toz + tSin * tReach * 0.55;
          const ttx = tox + tCos * tReach;
          const tty = toy + 0.32 + (tSide > 0 ? 0.08 : -0.02);
          const ttz = toz + tSin * tReach;

          parts.push(
            buildTaperedCurvedBranchGeo(
              [
                [tox, toy, toz],
                [tmx, tmy, tmz],
                [ttx, tty, ttz],
              ],
              0.022,
              0.0065,
              5,
              4,
            ),
          );
          anchors.push({
            x: tmx,
            y: tmy,
            z: tmz,
            dx: tCos * 0.72,
            dy: 0.69,
            dz: tSin * 0.72,
            size: 0.48,
            occ: 0.88,
            twigWeight: 0.86,
            roll: ta + 0.7,
          });

          // 3 Fine Terminal Twiglets whose tips seat compact branch-anchored blossom/leaf bouquets
          for (const fSide of [-1, 0, 1]) {
            const fa = ta + fSide * 0.44;
            const fCos = Math.cos(fa);
            const fSin = Math.sin(fa);
            const tOrigFrac = fSide === -1 ? 0.45 : fSide === 0 ? 0.78 : 1.0;
            const fOriginX = tmx * (1 - tOrigFrac) + ttx * tOrigFrac;
            const fOriginY = tmy * (1 - tOrigFrac) + tty * tOrigFrac;
            const fOriginZ = tmz * (1 - tOrigFrac) + ttz * tOrigFrac;
            const fLen = fSide === 0 ? 0.24 : 0.28;
            const fMidX = fOriginX + fCos * fLen * 0.52;
            const fMidY = fOriginY + 0.09;
            const fMidZ = fOriginZ + fSin * fLen * 0.52;
            const ftx = fOriginX + fCos * fLen;
            const fty = fOriginY + 0.16 + (fSide > 0 ? 0.05 : fSide === 0 ? 0.08 : -0.02);
            const ftz = fOriginZ + fSin * fLen;
            parts.push(
              buildTaperedCurvedBranchGeo(
                [
                  [fOriginX, fOriginY, fOriginZ],
                  [fMidX, fMidY, fMidZ],
                  [ftx, fty, ftz],
                ],
                0.011,
                0.0032,
                4,
                4,
              ),
            );
            anchors.push({
              x: ftx,
              y: fty,
              z: ftz,
              dx: fCos * 0.78,
              dy: 0.62,
              dz: fSin * 0.78,
              size: 0.49,
              occ: 1.06,
              twigWeight: 1.0,
              roll: fa * 1.3,
            });
          }
        }
      }
    }

    return {
      trunkGeo: mergeStaticGeometries(parts),
      anchors,
      crownCenterY: 3.15,
    };
  };

  // 2) Himalayan Silver Birch (3 gracefully curved sinuous stems -> forked ascending twigs -> branch-rooted bouquets)
  const buildBirchSkeleton = (): TreeSkeletonBundle => {
    const parts: THREE.BufferGeometry[] = [];
    const anchors: BotanicalSprigAnchor[] = [];
    const stems: Array<{ pts: Array<[number, number, number]>; rBase: number; rTop: number; az: number }> = [
      {
        pts: [
          [-0.14, -0.82, 0.05],
          [-0.16, 0.12, 0.06],
          [-0.32, 1.55, 0.18],
          [-0.48, 3.05, 0.26],
          [-0.42, 4.35, 0.22],
        ],
        rBase: 0.135,
        rTop: 0.018,
        az: 2.55,
      },
      {
        pts: [
          [0.15, -0.82, -0.06],
          [0.17, 0.12, -0.07],
          [0.36, 1.72, -0.18],
          [0.52, 3.22, -0.26],
          [0.44, 4.55, -0.20],
        ],
        rBase: 0.135,
        rTop: 0.018,
        az: -0.48,
      },
      {
        pts: [
          [0.01, -0.82, 0.0],
          [0.02, 0.14, 0.01],
          [0.06, 1.88, 0.05],
          [-0.06, 3.48, -0.04],
          [0.03, 4.92, 0.02],
        ],
        rBase: 0.15,
        rTop: 0.016,
        az: 0.92,
      },
    ];

    for (let si = 0; si < stems.length; si++) {
      const st = stems[si];
      const stemCurve = new THREE.CatmullRomCurve3(st.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      parts.push(
        buildFlaredRootTrunkGeo(st.pts, [0.3, 2.2, 4.1], st.rBase, st.rTop, 22, 12, 0.72),
      );

      for (let bi = 0; bi < 5; bi++) {
        const tOrig = 0.46 + bi * 0.105;
        const orig = stemCurve.getPointAt(tOrig);
        const brAng = st.az + (bi % 2 === 0 ? 1 : -1) * (0.75 + bi * 0.42) + si * 0.85;
        const reach = 0.76 - bi * 0.07;
        const bCos = Math.cos(brAng);
        const bSin = Math.sin(brAng);
        const midX = orig.x + bCos * reach * 0.56;
        const midY = orig.y + 0.46;
        const midZ = orig.z + bSin * reach * 0.56;
        const tipX = orig.x + bCos * reach;
        const tipY = orig.y + 0.74 - bi * 0.04;
        const tipZ = orig.z + bSin * reach;

        parts.push(
          buildTaperedCurvedBranchGeo(
            [
              [orig.x, orig.y, orig.z],
              [midX, midY, midZ],
              [tipX, tipY, tipZ],
            ],
            0.038 * (1 - bi * 0.1),
            0.008,
            7,
            5,
          ),
        );

        anchors.push({
          x: midX,
          y: midY,
          z: midZ,
          dx: bCos * 0.58,
          dy: 0.81,
          dz: bSin * 0.58,
          size: 0.48,
          occ: 0.64,
          twigWeight: 0.72,
          roll: brAng,
        });
        anchors.push({
          x: tipX,
          y: tipY,
          z: tipZ,
          dx: bCos * 0.76,
          dy: 0.65,
          dz: bSin * 0.76,
          size: 0.52,
          occ: 1.0,
          twigWeight: 0.95,
          roll: brAng + 0.7,
        });

        for (const tSide of [-1, 1]) {
          if (bi >= 4 && tSide < 0) continue;
          const subAng = brAng + tSide * 0.52;
          const ox = tSide < 0 ? midX : tipX * 0.25 + midX * 0.75;
          const oy = tSide < 0 ? midY : tipY * 0.25 + midY * 0.75;
          const oz = tSide < 0 ? midZ : tipZ * 0.25 + midZ * 0.75;
          const sx = ox + Math.cos(subAng) * 0.42;
          const sy = oy + 0.28;
          const sz = oz + Math.sin(subAng) * 0.42;
          parts.push(
            buildTaperedCurvedBranchGeo(
              [
                [ox, oy, oz],
                [sx, sy, sz],
              ],
              0.018,
              0.005,
              5,
              4,
            ),
          );
          anchors.push({
            x: sx,
            y: sy,
            z: sz,
            dx: Math.cos(subAng) * 0.7,
            dy: 0.71,
            dz: Math.sin(subAng) * 0.7,
            size: 0.48,
            occ: 0.98,
            twigWeight: 0.98,
            roll: subAng,
          });
          // Fine forked terminal birch twiglets
          for (const fSide of [-1, 1]) {
            const fa = subAng + fSide * 0.46;
            const fx = sx + Math.cos(fa) * 0.22;
            const fy = sy + 0.14;
            const fz = sz + Math.sin(fa) * 0.22;
            parts.push(buildTaperedCurvedBranchGeo([[sx, sy, sz], [fx, fy, fz]], 0.0085, 0.0028, 4, 4));
            anchors.push({
              x: fx,
              y: fy,
              z: fz,
              dx: Math.cos(fa) * 0.72,
              dy: 0.69,
              dz: Math.sin(fa) * 0.72,
              size: 0.46,
              occ: 1.04,
              twigWeight: 1.0,
              roll: fa + 0.5,
            });
          }
        }
      }
      const apex = stemCurve.getPointAt(0.97);
      anchors.push({
        x: apex.x,
        y: apex.y,
        z: apex.z,
        dx: 0.05,
        dy: 0.99,
        dz: 0.05,
        size: 0.54,
        occ: 1.06,
        twigWeight: 1.0,
        roll: si * 1.1,
      });
    }

    return {
      trunkGeo: mergeStaticGeometries(parts),
      anchors,
      crownCenterY: 3.65,
    };
  };

  // 3) Himalayan Deodar Cedar (Sweeping tiered horizontal-drooping cedar boughs + lateral forked twigs + apical spire)
  const buildDeodarSkeleton = (): TreeSkeletonBundle => {
    const parts: THREE.BufferGeometry[] = [];
    const anchors: BotanicalSprigAnchor[] = [];
    parts.push(
      buildFlaredRootTrunkGeo(
        [[0, -0.82, 0], [0.01, 0.15, 0], [0.03, 2.2, -0.02], [-0.02, 4.3, 0.02], [0, 5.85, 0]],
        [0.0, 1.25, 2.5, 3.75, 5.0],
        0.25,
        0.018,
        24,
        12,
        1.0,
      ),
    );

    const tiers = [
      { y: 1.68, count: 5, reach: 1.48, size: 0.94 },
      { y: 2.52, count: 5, reach: 1.24, size: 0.86 },
      { y: 3.36, count: 4, reach: 0.96, size: 0.76 },
      { y: 4.18, count: 4, reach: 0.68, size: 0.66 },
      { y: 4.92, count: 3, reach: 0.42, size: 0.54 },
    ];

    for (let ti = 0; ti < tiers.length; ti++) {
      const tr = tiers[ti];
      for (let b = 0; b < tr.count; b++) {
        const a = (b / tr.count) * Math.PI * 2 + ti * 0.58;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const midR = tr.reach * 0.55;
        const bx = cosA * tr.reach;
        const bz = sinA * tr.reach;
        const midX = cosA * midR;
        const midY = tr.y - 0.18;
        const midZ = sinA * midR;
        const tipY = tr.y - 0.08;

        parts.push(
          buildTaperedCurvedBranchGeo(
            [
              [0, tr.y, 0],
              [midX, midY, midZ],
              [bx, tipY, bz],
            ],
            0.056 * (1 - ti * 0.13),
            0.012,
            7,
            5,
          ),
        );
        anchors.push({
          x: midX,
          y: midY,
          z: midZ,
          dx: cosA * 0.92,
          dy: 0.38,
          dz: sinA * 0.92,
          size: tr.size * 0.82,
          occ: 0.56,
          twigWeight: 0.48,
          roll: a,
        });
        anchors.push({
          x: bx,
          y: tipY,
          z: bz,
          dx: cosA * 0.96,
          dy: 0.28,
          dz: sinA * 0.96,
          size: tr.size,
          occ: 0.98,
          twigWeight: 0.88,
          roll: a + 0.5,
        });

        // Lateral forked cedar needle twiglets fanning off EVERY tier's primary shelf bough
        for (const side of [-1, 1]) {
          const sa = a + side * 0.52;
          const sLen = tr.reach * 0.44;
          const sx = midX + Math.cos(sa) * sLen;
          const sy = midY + 0.02;
          const sz = midZ + Math.sin(sa) * sLen;
          parts.push(
            buildTaperedCurvedBranchGeo(
              [
                [midX, midY, midZ],
                [sx, sy, sz],
              ],
              0.022 * (1 - ti * 0.14),
              0.006,
              4,
              4,
            ),
          );
          anchors.push({
            x: sx,
            y: sy,
            z: sz,
            dx: Math.cos(sa) * 0.94,
            dy: 0.32,
            dz: Math.sin(sa) * 0.94,
            size: tr.size * 0.76,
            occ: 0.92,
            twigWeight: 0.92,
            roll: sa,
          });
        }
      }
    }
    anchors.push(
      { x: 0, y: 5.25, z: 0, dx: 0.04, dy: 0.99, dz: 0, size: 0.58, occ: 1.0, twigWeight: 0.95, roll: 0.3 },
      { x: 0, y: 5.65, z: 0, dx: -0.04, dy: 0.99, dz: 0.04, size: 0.46, occ: 1.08, twigWeight: 1.0, roll: 1.2 },
    );

    return {
      trunkGeo: mergeStaticGeometries(parts),
      anchors,
      crownCenterY: 3.35,
    };
  };

  // 5) Columnar Cypress (Root spurs + sinuous trunk -> 20 ascending boughs -> 40 secondary forks -> terminal twigs & cones)
  const buildCypressSkeleton = (): TreeSkeletonBundle => {
    const parts: THREE.BufferGeometry[] = [];
    const anchors: BotanicalSprigAnchor[] = [];
    const rootAngles = [0.2, 1.45, 2.75, 4.05, 5.3];
    parts.push(
      buildFlaredRootTrunkGeo(
        [[0, -0.82, 0], [0.015, 0.14, 0.01], [0.04, 2.1, -0.02], [-0.03, 4.2, 0.02], [0, 5.92, 0]],
        rootAngles,
        0.22,
        0.014,
        24,
        14,
        0.95,
      ),
    );
    for (let r = 0; r < rootAngles.length; r++) {
      const ra = rootAngles[r];
      parts.push(
        buildTaperedCurvedBranchGeo(
          [
            [Math.cos(ra) * 0.13, 0.06, Math.sin(ra) * 0.13],
            [Math.cos(ra) * 0.30, -0.04, Math.sin(ra) * 0.30],
            [Math.cos(ra) * 0.44, -0.16, Math.sin(ra) * 0.44],
          ],
          0.068,
          0.018,
          5,
          5,
          false,
        ),
      );
    }

    // 20 Ascending fastigiate primary boughs -> 40 secondary ascending forks -> terminal woody twigs
    const boughCount = 20;
    for (let i = 0; i < boughCount; i++) {
      const t = i / (boughCount - 1);
      const baseY = 0.92 + t * 4.28;
      const a = i * 2.39996;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const env = Math.sin(Math.pow(t, 0.62) * Math.PI * 0.88 + 0.18);
      const rSpan = 0.16 + 0.46 * env * (1 - t * 0.35);
      const hSpan = THREE.MathUtils.lerp(0.95, 0.44, t);

      const midX = cosA * rSpan * 0.68;
      const midY = baseY + hSpan * 0.44;
      const midZ = sinA * rSpan * 0.68;
      const tipX = cosA * rSpan;
      const tipY = baseY + hSpan;
      const tipZ = sinA * rSpan;

      parts.push(
        buildTaperedCurvedBranchGeo(
          [
            [0, baseY, 0],
            [midX, midY, midZ],
            [tipX, tipY, tipZ],
          ],
          0.042 * (1 - t * 0.48),
          0.009,
          7,
          5,
        ),
      );

      const plumeSize = THREE.MathUtils.lerp(0.46, 0.25, Math.pow(t, 1.15));
      // Primary bough tip plume
      anchors.push({
        x: tipX,
        y: tipY,
        z: tipZ,
        dx: cosA * 0.32,
        dy: 0.95,
        dz: sinA * 0.32,
        size: plumeSize,
        occ: 0.90 + t * 0.22,
        twigWeight: 0.45 + t * 0.55,
        roll: a + 0.4,
      });

      // Mid-bough ascending collar twiglet so lower/mid crown stays lush with zero bare bark gaps
      if (i < 15) {
        const ca = a + (i % 2 === 0 ? 0.22 : -0.22);
        const cx = midX * 0.82 + Math.cos(ca) * 0.10;
        const cy = midY + 0.20;
        const cz = midZ * 0.82 + Math.sin(ca) * 0.10;
        parts.push(
          buildTaperedCurvedBranchGeo(
            [
              [midX * 0.82, midY - 0.03, midZ * 0.82],
              [cx, cy, cz],
            ],
            0.014,
            0.004,
            4,
            4,
          ),
        );
        anchors.push({
          x: cx,
          y: cy,
          z: cz,
          dx: Math.cos(ca) * 0.34,
          dy: 0.94,
          dz: Math.sin(ca) * 0.34,
          size: plumeSize * 0.90,
          occ: 0.78 + t * 0.22,
          twigWeight: 0.42 + t * 0.50,
          roll: ca + 0.9,
        });
      }

      // 2 Forked ascending secondary limbs per primary bough -> terminal twiglets
      for (const side of [-1, 1]) {
        const sa = a + side * 0.46;
        const sCos = Math.cos(sa);
        const sSin = Math.sin(sa);
        const origX = side < 0 ? midX * 0.85 : midX;
        const origY = side < 0 ? midY - 0.04 : midY;
        const origZ = side < 0 ? midZ * 0.85 : midZ;
        const sReach = rSpan * 0.48;
        const sRise = hSpan * 0.46;
        const sx = origX + sCos * sReach;
        const sy = origY + sRise;
        const sz = origZ + sSin * sReach;

        parts.push(
          buildTaperedCurvedBranchGeo(
            [
              [origX, origY, origZ],
              [origX + sCos * sReach * 0.56, origY + sRise * 0.38, origZ + sSin * sReach * 0.56],
              [sx, sy, sz],
            ],
            0.020 * (1 - t * 0.4),
            0.0055,
            5,
            4,
          ),
        );
        anchors.push({
          x: sx,
          y: sy,
          z: sz,
          dx: sCos * 0.38,
          dy: 0.92,
          dz: sSin * 0.38,
          size: plumeSize * 0.90,
          occ: 0.84 + t * 0.24,
          twigWeight: 0.52 + t * 0.48,
          roll: sa,
        });

        // Lower/mid boughs fork once more into fine outer terminal twiglets
        if (i < 13) {
          const fa = sa + side * 0.34;
          const fCos = Math.cos(fa);
          const fSin = Math.sin(fa);
          const fx = sx + fCos * 0.16;
          const fy = sy + 0.26;
          const fz = sz + fSin * 0.16;
          parts.push(
            buildTaperedCurvedBranchGeo(
              [
                [sx, sy, sz],
                [fx, fy, fz],
              ],
              0.0095,
              0.0032,
              4,
              4,
            ),
          );
          anchors.push({
            x: fx,
            y: fy,
            z: fz,
            dx: fCos * 0.36,
            dy: 0.93,
            dz: fSin * 0.36,
            size: plumeSize * 0.82,
            occ: 0.94 + t * 0.18,
            twigWeight: 0.65 + t * 0.35,
            roll: fa + 0.7,
          });
        }
      }
    }

    // Apical flame-spire leader twigs + terminal crown plumes
    for (let s = 0; s < 3; s++) {
      const sa = s * ((Math.PI * 2) / 3) + 0.5;
      const sx = Math.cos(sa) * 0.08;
      const sy = 5.64 + s * 0.08;
      const sz = Math.sin(sa) * 0.08;
      parts.push(
        buildTaperedCurvedBranchGeo(
          [
            [0, 5.36, 0],
            [sx, sy, sz],
          ],
          0.011,
          0.0035,
          4,
          4,
        ),
      );
      anchors.push({
        x: sx,
        y: sy,
        z: sz,
        dx: Math.cos(sa) * 0.14,
        dy: 0.99,
        dz: Math.sin(sa) * 0.14,
        size: 0.26,
        occ: 1.06,
        twigWeight: 1.0,
        roll: sa,
      });
    }
    anchors.push({
      x: 0,
      y: 5.88,
      z: 0,
      dx: 0.02,
      dy: 1.0,
      dz: -0.02,
      size: 0.24,
      occ: 1.10,
      twigWeight: 1.0,
      roll: 0.3,
    });

    return {
      trunkGeo: mergeStaticGeometries(parts),
      anchors,
      crownCenterY: 3.45,
    };
  };

  const wideBundle = buildWideCanopySkeleton();
  const wideCrownCanopyGeo = buildVolumetricSprigCanopyGeo(wideBundle.anchors, wideBundle.crownCenterY, {
    cupArch: 0.16,
    cardAspect: 1.06,
  });

  const birchBundle = buildBirchSkeleton();
  const birchCrownCanopyGeo = buildVolumetricSprigCanopyGeo(birchBundle.anchors, birchBundle.crownCenterY, {
    cupArch: 0.14,
    cardAspect: 1.04,
  });

  const deodarBundle = buildDeodarSkeleton();
  const deodarCrownCanopyGeo = buildVolumetricSprigCanopyGeo(deodarBundle.anchors, deodarBundle.crownCenterY, {
    cupArch: 0.12,
    cardAspect: 0.96,
  });

  const cypressBundle = buildCypressSkeleton();
  const cypressCrownCanopyGeo = buildVolumetricSprigCanopyGeo(cypressBundle.anchors, cypressBundle.crownCenterY, {
    cupArch: 0.11,
    cardAspect: 1.48,
    embedOffset: -0.022,
  });

  interface SpeciesBuildConfig {
    trunkGeo: THREE.BufferGeometry;
    trunkMat: THREE.Material;
    canopyGeo: THREE.BufferGeometry;
    canopyTex: THREE.Texture;
    palette: number[];
    roughness?: number;
  }

  const speciesConfigs: Record<Exclude<TreeSpecies, 'palm'>, SpeciesBuildConfig> = {
    sakura: {
      trunkGeo: wideBundle.trunkGeo,
      trunkMat: cherryBarkMat,
      canopyGeo: wideCrownCanopyGeo,
      canopyTex: textures.sakuraBlossomMap,
      palette: [0xfff6f9, 0xfcf0f4, 0xffffff, 0xf6eaf0],
      roughness: 0.64,
    },
    maple: {
      trunkGeo: wideBundle.trunkGeo,
      trunkMat: cherryBarkMat,
      canopyGeo: wideCrownCanopyGeo,
      canopyTex: textures.mapleFoliageMap,
      palette: [0xfef3ee, 0xfbf0ea, 0xffffff, 0xf6ece4],
      roughness: 0.7,
    },
    jacaranda: {
      trunkGeo: wideBundle.trunkGeo,
      trunkMat: barkMat,
      canopyGeo: wideCrownCanopyGeo,
      canopyTex: textures.jacarandaBloomMap,
      palette: [0xf7f5fe, 0xf1effb, 0xffffff, 0xedeaf8],
      roughness: 0.66,
    },
    gulmohar: {
      trunkGeo: wideBundle.trunkGeo,
      trunkMat: barkMat,
      canopyGeo: wideCrownCanopyGeo,
      canopyTex: textures.gulmoharBloomMap,
      palette: [0xfff6f0, 0xfdf1e8, 0xffffff, 0xf8ece2],
      roughness: 0.66,
    },
    birch: {
      trunkGeo: birchBundle.trunkGeo,
      trunkMat: silverBirchBarkMat,
      canopyGeo: birchCrownCanopyGeo,
      canopyTex: textures.birchLeafMap,
      palette: [0xf9fae8, 0xf3f6df, 0xffffff, 0xedf2d6],
      roughness: 0.7,
    },
    peepal: {
      trunkGeo: wideBundle.trunkGeo,
      trunkMat: barkMat,
      canopyGeo: wideCrownCanopyGeo,
      canopyTex: textures.broadleafFoliageMap,
      palette: [0xf5faee, 0xeef6e4, 0xffffff, 0xe6f0db],
      roughness: 0.72,
    },
    rhodo: {
      trunkGeo: wideBundle.trunkGeo,
      trunkMat: barkMat,
      canopyGeo: wideCrownCanopyGeo,
      canopyTex: textures.rhodoBloomMap ?? textures.gulmoharBloomMap,
      palette: [0xfdf3f5, 0xf7eaee, 0xffffff, 0xf2e4e8],
      roughness: 0.68,
    },
    deodar: {
      trunkGeo: deodarBundle.trunkGeo,
      trunkMat: barkMat,
      canopyGeo: deodarCrownCanopyGeo,
      canopyTex: textures.pineNeedlesMap,
      palette: [0xe6f3db, 0xdcecd0, 0xf0f8e8, 0xd2e4c6],
      roughness: 0.76,
    },
    cypress: {
      trunkGeo: cypressBundle.trunkGeo,
      trunkMat: barkMat,
      canopyGeo: cypressCrownCanopyGeo,
      canopyTex: textures.cypressFoliageMap ?? textures.pineNeedlesMap,
      palette: [0xe8f4de, 0xdeedd2, 0xf1f8e9, 0xd4e5c8],
      roughness: 0.74,
    },
  };

  (Object.keys(speciesConfigs) as Array<Exclude<TreeSpecies, 'palm'>>).forEach((sp, spIdx) => {
    const spots = bySpecies.get(sp);
    if (!spots || spots.length === 0) return;
    const cfg = speciesConfigs[sp];
    const canopyMat = makeFoliageMat(cfg.canopyTex, cfg.roughness ?? 0.74);
    const depthMat = makeFoliageDepthMat(cfg.canopyTex);

    const mTrunks = new THREE.InstancedMesh(cfg.trunkGeo, cfg.trunkMat, spots.length);
    const mCanopy = new THREE.InstancedMesh(cfg.canopyGeo, canopyMat, spots.length);
    mCanopy.userData.nonCollidable = true;
    mCanopy.customDepthMaterial = depthMat;

    spots.forEach((p, idx) => {
      const rRim = 0.48 * p.scale;
      const y = Math.min(
        sampleTerrainMeshHeight(terrainMesh, p.x, p.z),
        groundHeightAt(p.x, p.z),
        sampleTerrainMeshHeight(terrainMesh, p.x + rRim, p.z),
        sampleTerrainMeshHeight(terrainMesh, p.x - rRim, p.z),
        sampleTerrainMeshHeight(terrainMesh, p.x, p.z + rRim),
        sampleTerrainMeshHeight(terrainMesh, p.x, p.z - rRim),
      );
      _vec3.set(p.x, y - 0.12, p.z);
      _quat.setFromEuler(_euler.set(0, idx * 1.47 + spIdx * 0.7, 0));
      _scale.setScalar(p.scale);
      _mat4.compose(_vec3, _quat, _scale);
      mTrunks.setMatrixAt(idx, _mat4);
      mCanopy.setMatrixAt(idx, _mat4);
      _color.setHex(cfg.palette[idx % cfg.palette.length]);
      mCanopy.setColorAt(idx, _color);
    });

    [mTrunks, mCanopy].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      group.add(m);
    });
  });

  // Instanced Tropical Coconut Palms: Stepped Ringed Trunk + Rootlets + Woven Crownshaft + 3D Rachises + 18 V-Folded Fronds + Stalked Calyx Coconuts
  const palms = bySpecies.get('palm') ?? [];
  if (palms.length > 0) {
    const palmBundle = buildDetailedPalmAssetBundle({
      height: 4.72,
      leanX: 0.40,
      leanZ: 0.20,
      rBase: 0.185,
      rTop: 0.095,
      baseY: -0.82,
      frondCount: 18,
      bunchCount: 4,
      seed: 7409,
    });

    const applyPalmInstancedWindShader = (
      mat: THREE.MeshStandardMaterial | THREE.MeshDepthMaterial,
      mode: 'trunk' | 'crownWood' | 'frond' | 'coconut',
      isDepth: boolean,
    ) => {
      mat.customProgramCacheKey = () => `palm-inst-${mode}-${isDepth ? 'd' : 'c'}-v1`;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTreeTime = uTreeTime;
        shader.uniforms.uBumpPos = uBumpPos;
        shader.uniforms.uBumpStrength = uBumpStrength;
        shader.uniforms.uWindPower = uWindPower;
        shader.uniforms.uSunDir = WORLD_HAZE_UNIFORMS.uSunDir;

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
             uniform float uTreeTime;
             uniform vec3 uBumpPos;
             uniform float uBumpStrength;
             uniform float uWindPower;
             ${mode === 'frond' || mode === 'crownWood' ? 'attribute float aFrondArc;\nattribute float aFrondPhase;' : ''}
             ${mode === 'frond' ? 'attribute float aLeafletEdge;\nattribute float aCrownOcc;\nvarying float vPalmOcc;\nvarying vec3 vPalmWorldPos;' : ''}
             ${mode === 'coconut' ? 'attribute float aCoconutSwing;' : ''}`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             vec4 instBase = vec4(0.0, 0.0, 0.0, 1.0);
             #ifdef USE_INSTANCING
               instBase = instanceMatrix * instBase;
             #endif
             float gustWave = (0.95 + 0.34 * sin(uTreeTime * 0.48 + instBase.x * 0.05 + instBase.z * 0.04)) * uWindPower;
             float trunkH = clamp(position.y / 4.72, 0.0, 1.15);
             float trunkBend = trunkH * trunkH;
             float macroX = instBase.x * 0.16 + instBase.z * 0.12;
             float macroZ = instBase.z * 0.14 + instBase.x * 0.11;
             float tSwayX = sin(uTreeTime * 1.12 + macroX) * 0.088 * gustWave * trunkBend;
             float tSwayZ = cos(uTreeTime * 0.92 + macroZ) * 0.064 * gustWave * trunkBend;
             transformed.x += tSwayX;
             transformed.z += tSwayZ;
             ${
               mode === 'crownWood' || mode === 'frond'
                 ? `float arcMask = smoothstep(0.03, 0.98, aFrondArc);
                    float fPh = aFrondPhase + macroX * 1.4;
                    transformed.y += sin(uTreeTime * 1.62 + fPh - aFrondArc * 2.15) * 0.155 * gustWave * pow(arcMask, 1.35);
                    transformed.x += cos(uTreeTime * 1.28 + fPh * 1.15 - aFrondArc * 1.65) * 0.092 * gustWave * pow(arcMask, 1.25);
                    transformed.z += sin(uTreeTime * 1.14 + fPh * 0.85 - aFrondArc * 1.55) * 0.082 * gustWave * pow(arcMask, 1.25);`
                 : ''
             }
             ${
               mode === 'frond'
                 ? `vPalmOcc = aCrownOcc > 0.01 ? aCrownOcc : 0.92;
                    float edgeMask = smoothstep(0.06, 0.96, aLeafletEdge) * smoothstep(0.08, 0.95, aFrondArc);
                    transformed.y += sin(uTreeTime * 4.9 + aFrondPhase * 2.3 + position.x * 6.5 + position.z * 6.5) * 0.028 * gustWave * edgeMask;`
                 : ''
             }
             ${
               mode === 'coconut'
                 ? `float cSw = clamp(aCoconutSwing, 0.0, 1.2);
                    float cPh = position.x * 2.2 + position.z * 2.5 + macroX;
                    transformed.x += sin(uTreeTime * 1.85 + cPh) * 0.024 * gustWave * cSw;
                    transformed.z += cos(uTreeTime * 1.62 + cPh * 1.1) * 0.022 * gustWave * cSw;`
                 : ''
             }
             if (uBumpStrength > 0.001) {
               float bDist = length(instBase.xz - uBumpPos.xz);
               float bMask = 1.0 - smoothstep(0.5, 4.2, bDist);
               transformed.x += sin(uTreeTime * 26.0) * uBumpStrength * bMask * trunkBend * 0.24;
               transformed.z += cos(uTreeTime * 23.0) * uBumpStrength * bMask * trunkBend * 0.20;
             }
             ${
               mode === 'frond' && !isDepth
                 ? `vec4 pwPos = vec4(transformed, 1.0);
                    #ifdef USE_INSTANCING
                      pwPos = instanceMatrix * pwPos;
                    #endif
                    vPalmWorldPos = (modelMatrix * pwPos).xyz;`
                 : ''
             }`,
          );

        if (mode === 'frond' && !isDepth) {
          shader.fragmentShader = shader.fragmentShader
            .replace(
              '#include <common>',
              `#include <common>
               uniform vec3 uSunDir;
               varying float vPalmOcc;
               varying vec3 vPalmWorldPos;`,
            )
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
               diffuseColor.rgb *= mix(0.68, 1.14, clamp(vPalmOcc, 0.0, 1.15));
               vec3 pViewDir = normalize(cameraPosition - vPalmWorldPos);
               vec3 pSunDir = normalize(uSunDir);
               float pSss = pow(clamp(dot(pViewDir, -pSunDir), 0.0, 1.0), 2.6) * clamp(vPalmOcc, 0.3, 1.0);
               diffuseColor.rgb += diffuseColor.rgb * vec3(0.30, 0.28, 0.12) * pSss * 0.62;`,
            );
        }
      };
    };

    const palmBarkMat = new THREE.MeshStandardMaterial({
      map: textures.palmBarkMap ?? textures.barkMap,
      normalMap: textures.palmBarkNormal ?? textures.barkNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      color: 0xe8dfd2,
      roughness: 0.88,
    });
    applyPalmInstancedWindShader(palmBarkMat, 'trunk', false);

    const palmCrownWoodMat = new THREE.MeshStandardMaterial({
      map: textures.palmCrownFiberMap,
      color: 0x9aa864,
      roughness: 0.74,
    });
    applyPalmInstancedWindShader(palmCrownWoodMat, 'crownWood', false);

    const palmMat = new THREE.MeshStandardMaterial({
      map: textures.palmFrondMap,
      alphaTest: 0.34,
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.01,
      side: THREE.DoubleSide,
    });
    applyPalmInstancedWindShader(palmMat, 'frond', false);

    const palmDepthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: textures.palmFrondMap,
      alphaTest: 0.34,
    });
    applyPalmInstancedWindShader(palmDepthMat, 'frond', true);

    const coconutMat = new THREE.MeshStandardMaterial({
      map: textures.coconutHuskMap,
      normalMap: textures.coconutHuskNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      vertexColors: true,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.02,
    });
    applyPalmInstancedWindShader(coconutMat, 'coconut', false);

    const mPalmTrunks = new THREE.InstancedMesh(palmBundle.trunkGeo, palmBarkMat, palms.length);
    const mPalmCrownWood = new THREE.InstancedMesh(palmBundle.crownWoodGeo, palmCrownWoodMat, palms.length);
    const mPalmCrowns = new THREE.InstancedMesh(palmBundle.frondsGeo, palmMat, palms.length);
    const mPalmNuts = new THREE.InstancedMesh(palmBundle.coconutsGeo, coconutMat, palms.length);
    mPalmCrownWood.userData.nonCollidable = true;
    mPalmCrowns.userData.nonCollidable = true;
    mPalmNuts.userData.nonCollidable = true;
    mPalmCrowns.customDepthMaterial = palmDepthMat;

    palms.forEach((p, idx) => {
      const rRim = 0.45 * p.scale;
      const y = Math.min(
        sampleTerrainMeshHeight(terrainMesh, p.x, p.z),
        groundHeightAt(p.x, p.z),
        sampleTerrainMeshHeight(terrainMesh, p.x + rRim, p.z),
        sampleTerrainMeshHeight(terrainMesh, p.x - rRim, p.z),
        sampleTerrainMeshHeight(terrainMesh, p.x, p.z + rRim),
        sampleTerrainMeshHeight(terrainMesh, p.x, p.z - rRim),
      );
      _vec3.set(p.x, y - 0.12, p.z);
      _quat.setFromEuler(_euler.set(0, idx * 1.1, 0));
      _scale.setScalar(p.scale);
      _mat4.compose(_vec3, _quat, _scale);
      mPalmTrunks.setMatrixAt(idx, _mat4);
      mPalmCrownWood.setMatrixAt(idx, _mat4);
      mPalmCrowns.setMatrixAt(idx, _mat4);
      mPalmNuts.setMatrixAt(idx, _mat4);
      _color.setHex(idx % 3 === 0 ? 0xf5faee : idx % 3 === 1 ? 0xecf5e2 : 0xfcfbf0);
      mPalmCrowns.setColorAt(idx, _color);
    });

    [mPalmTrunks, mPalmCrownWood, mPalmCrowns, mPalmNuts].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      group.add(m);
    });
  }

  // Lush Botanical Understory Ferns & Flowering Roadside/Woodland Shrubs (non-collidable, placed strictly BEFORE rocks)
  {
    const understoryRoadSamples = sampleRoadPoints();
    const understoryRoadGrid = buildRoadSampleGrid(understoryRoadSamples, 10);
    const isUnderstoryExcluded = (ux: number, uz: number, roadClear: number): boolean => {
      if (Math.hypot(ux - SPAWN_POSITION.x, uz - SPAWN_POSITION.z) < 8.6) return true;
      const riverCenterX = getRiverCenterX(uz);
      if (uz >= RIVER_EXTENT.minZ - 4 && uz <= RIVER_EXTENT.maxZ + 4 && Math.abs(ux - riverCenterX) < 8.2) {
        return true;
      }
      const meltCheck = evaluateGlacialMeltwaterField(ux, uz);
      if (meltCheck && meltCheck.distFromWaterEdge < 2.2) return true;
      if (
        uz <= GLACIAL_SHARD_SOURCE_BOUNDS.maxZ + 4 &&
        ux >= GLACIAL_SHARD_SOURCE_BOUNDS.minX - 6 &&
        ux <= GLACIAL_SHARD_SOURCE_BOUNDS.maxX + 6
      ) {
        return true;
      }
      if (ux > -152 && ux < -50 && uz > 54.5 && uz < 153) return true;
      if (
        ux >= LUMBINI_FENCE_BOUNDS.minX - 2.6 &&
        ux <= LUMBINI_FENCE_BOUNDS.maxX + 2.6 &&
        uz >= LUMBINI_FENCE_BOUNDS.minZ - 2.6 &&
        uz <= LUMBINI_FENCE_BOUNDS.maxZ + 2.6
      ) {
        return true;
      }
      if (ux >= -102.5 && ux <= PASHUPATI_COMPLEX.eastBankMaxX + 1.5 && uz >= 230 && uz <= 370) return true;
      if (
        isInBoudhaPrecinct(ux, uz, 4.5) ||
        isInPumdikotPrecinct(ux, uz, 4.5) ||
        isInEastPortfolioPrecinct(ux, uz, 3.8) ||
        isInEastPortfolioHardSurface(ux, uz)
      ) {
        return true;
      }
      for (const art of OUTER_TEMPLE_ARTIFACT_SPOTS) {
        if (Math.hypot(ux - art.x, uz - art.z) < 2.1) return true;
      }
      const nDx = ux + 1.55;
      const nDz = uz + 2.65;
      const nLx = nDx * Math.cos(0.14) - nDz * Math.sin(0.14);
      const nLz = nDx * Math.sin(0.14) + nDz * Math.cos(0.14);
      if (Math.abs(nLx) <= 3.35 && Math.abs(nLz) <= 1.05) return true;
      if (minDistanceToRoadsFast(ux, uz, understoryRoadGrid) < roadClear) return true;
      return false;
    };

    // 1) Sculpted 6-frond arching woodland fern rosette geometry
    const fernCardGeo = new THREE.PlaneGeometry(0.62, 0.72, 2, 4);
    const fcPos = fernCardGeo.attributes.position;
    const fcOcc = new Float32Array(fcPos.count);
    const fcTw = new Float32Array(fcPos.count);
    for (let vi = 0; vi < fcPos.count; vi++) {
      const fx = fcPos.getX(vi);
      const fy = fcPos.getY(vi) + 0.36;
      const t = THREE.MathUtils.clamp(fy / 0.72, 0, 1);
      const archY = Math.sin(t * Math.PI * 0.74) * 0.44 - t * t * 0.14 - 0.04;
      const outZ = t * 0.42;
      fcPos.setXYZ(vi, fx, archY - Math.abs(fx) * 0.08, outZ);
      fcOcc[vi] = 0.58 + t * 0.46;
      fcTw[vi] = Math.pow(t, 1.15);
    }
    fernCardGeo.setAttribute('aCrownOcc', new THREE.BufferAttribute(fcOcc, 1));
    fernCardGeo.setAttribute('aTwigWeight', new THREE.BufferAttribute(fcTw, 1));
    fernCardGeo.computeVertexNormals();

    const fernParts: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 6; f++) {
      const fg = fernCardGeo.clone();
      fg.rotateX(f % 2 === 0 ? 0.12 : -0.14);
      fg.rotateY((f / 6) * Math.PI * 2 + (f % 2) * 0.18);
      fernParts.push(fg);
    }
    const fernRosetteGeo = mergeStaticGeometries(fernParts);
    const fernMat = makeFoliageMat(textures.fernFrondMap ?? textures.broadleafFoliageMap, 0.76);

    const fernPlacements: Array<{ x: number; z: number; s: number; r: number; c: number }> = [];
    // Tuck ferns naturally around tree bases & riverbanks + scenic road verges
    for (let i = 0; i < treeSpots.length && fernPlacements.length < 1100; i++) {
      const tr = treeSpots[i];
      for (let k = 0; k < 2; k++) {
        const ang = i * 2.17 + k * 2.4;
        const dist = 0.68 + ((i + k) % 3) * 0.42;
        const fx = tr.x + Math.cos(ang) * dist;
        const fz = tr.z + Math.sin(ang) * dist;
        if (!isUnderstoryExcluded(fx, fz, 2.95)) {
          fernPlacements.push({
            x: fx,
            z: fz,
            s: 0.72 + ((i * 13 + k * 7) % 44) / 100,
            r: (i + k * 1.9) % (Math.PI * 2),
            c: (i + k) % 3,
          });
        }
      }
    }
    for (let i = 0; i < understoryRoadSamples.length && fernPlacements.length < 1750; i += 6) {
      const rs = understoryRoadSamples[i];
      const side = i % 2 === 0 ? 1 : -1;
      const fx = rs.x + Math.cos(i * 0.7) * 3.25 * side;
      const fz = rs.z + Math.sin(i * 0.9) * 3.25 * side;
      if (!isUnderstoryExcluded(fx, fz, 2.95)) {
        fernPlacements.push({
          x: fx,
          z: fz,
          s: 0.65 + ((i * 17) % 38) / 100,
          r: (i * 1.3) % (Math.PI * 2),
          c: i % 3,
        });
      }
    }

    if (fernPlacements.length > 0) {
      const fernMesh = new THREE.InstancedMesh(fernRosetteGeo, fernMat, fernPlacements.length);
      fernMesh.userData.nonCollidable = true;
      fernMesh.castShadow = false;
      fernMesh.receiveShadow = true;
      const fernCols = [0xeef7e4, 0xe2efd6, 0xf6faef];
      fernPlacements.forEach((fp, idx) => {
        const fy = sampleTerrainMeshHeight(terrainMesh, fp.x, fp.z) - 0.04;
        _vec3.set(fp.x, fy, fp.z);
        _quat.setFromEuler(_euler.set(0.05 * Math.sin(idx), fp.r, 0.05 * Math.cos(idx)));
        _scale.setScalar(fp.s);
        _mat4.compose(_vec3, _quat, _scale);
        fernMesh.setMatrixAt(idx, _mat4);
        _color.setHex(fernCols[fp.c % fernCols.length]);
        fernMesh.setColorAt(idx, _color);
      });
      fernMesh.instanceMatrix.needsUpdate = true;
      if (fernMesh.instanceColor) fernMesh.instanceColor.needsUpdate = true;
      fernMesh.computeBoundingSphere();
      group.add(fernMesh);
    }

    // 2) Sculpted Multi-Card Flowering Roadside & Woodland Shrub Bushes (base-pivoted at y=0 so stems root in terrain)
    const shrubCard = new THREE.PlaneGeometry(0.95, 0.88, 2, 3);
    shrubCard.translate(0, 0.44, 0);
    const scPos = shrubCard.attributes.position;
    const scOcc = new Float32Array(scPos.count);
    const scTw = new Float32Array(scPos.count);
    for (let vi = 0; vi < scPos.count; vi++) {
      const sx = scPos.getX(vi);
      const sy = scPos.getY(vi);
      const t = THREE.MathUtils.clamp(sy / 0.88, 0, 1);
      scPos.setXYZ(vi, sx, sy, -0.09 * Math.pow(t, 1.5) + (1 - (sx / 0.475) * (sx / 0.475)) * 0.08);
      scOcc[vi] = 0.56 + t * 0.48;
      scTw[vi] = THREE.MathUtils.smoothstep(t, 0.06, 0.94);
    }
    shrubCard.setAttribute('aCrownOcc', new THREE.BufferAttribute(scOcc, 1));
    shrubCard.setAttribute('aTwigWeight', new THREE.BufferAttribute(scTw, 1));
    shrubCard.computeVertexNormals();

    const shrubParts: THREE.BufferGeometry[] = [];
    for (let c = 0; c < 5; c++) {
      const cg = shrubCard.clone();
      cg.rotateX(0.28 + (c % 2) * 0.12);
      cg.rotateY((c / 5) * Math.PI * 2);
      cg.translate(Math.cos((c / 5) * Math.PI * 2) * 0.06, 0, Math.sin((c / 5) * Math.PI * 2) * 0.06);
      shrubParts.push(cg);
    }
    const shrubTop = shrubCard.clone();
    shrubTop.rotateX(0.12);
    shrubTop.translate(0, 0.05, 0);
    shrubParts.push(shrubTop);
    const shrubBushGeo = mergeStaticGeometries(shrubParts);
    const greenShrubMat = makeFoliageMat(textures.broadleafFoliageMap, 0.78);
    const bloomShrubMat = makeFoliageMat(textures.gulmoharBloomMap ?? textures.sakuraBlossomMap, 0.72);

    const greenShrubSpots: Array<{ x: number; z: number; s: number; r: number }> = [];
    const bloomShrubSpots: Array<{ x: number; z: number; s: number; r: number }> = [];
    for (let i = 0; i < understoryRoadSamples.length && greenShrubSpots.length + bloomShrubSpots.length < 780; i += 9) {
      const rs = understoryRoadSamples[i];
      const next = understoryRoadSamples[Math.min(understoryRoadSamples.length - 1, i + 1)];
      const tx = next.x - rs.x;
      const tz = next.z - rs.z;
      const tLen = Math.hypot(tx, tz) || 1;
      const nx = -tz / tLen;
      const nz = tx / tLen;
      const side = i % 2 === 0 ? 1 : -1;
      const lat = (3.35 + ((i * 19) % 24) * 0.08) * side;
      const sx = rs.x + nx * lat;
      const sz = rs.z + nz * lat;
      if (isUnderstoryExcluded(sx, sz, 3.2)) continue;
      const spot = { x: sx, z: sz, s: 0.72 + ((i * 23) % 45) / 100, r: (i * 1.7) % (Math.PI * 2) };
      if (i % 4 === 0 && bloomShrubSpots.length < 220) {
        bloomShrubSpots.push(spot);
      } else {
        greenShrubSpots.push(spot);
      }
    }
    // Also add woodland shrub clusters near boulder spots
    for (let i = 0; i < treeSpots.length && greenShrubSpots.length < 720; i += 3) {
      const tr = treeSpots[i];
      const sx = tr.x + Math.cos(i * 1.3) * 1.5;
      const sz = tr.z + Math.sin(i * 1.3) * 1.5;
      if (!isUnderstoryExcluded(sx, sz, 3.2)) {
        greenShrubSpots.push({ x: sx, z: sz, s: 0.78 + ((i * 11) % 45) / 100, r: (i * 0.9) % (Math.PI * 2) });
      }
    }

    if (greenShrubSpots.length > 0) {
      const greenShrubMesh = new THREE.InstancedMesh(shrubBushGeo, greenShrubMat, greenShrubSpots.length);
      greenShrubMesh.userData.nonCollidable = true;
      greenShrubMesh.castShadow = true;
      greenShrubMesh.receiveShadow = true;
      const sCols = [0xf2f8ec, 0xe8f2df, 0xffffff];
      greenShrubSpots.forEach((sp, idx) => {
        const sy = sampleTerrainMeshHeight(terrainMesh, sp.x, sp.z) - 0.06;
        _vec3.set(sp.x, sy, sp.z);
        _quat.setFromEuler(_euler.set(0.04 * Math.sin(idx), sp.r, 0.04 * Math.cos(idx)));
        _scale.set(sp.s * 1.15, sp.s * 0.92, sp.s * 1.15);
        _mat4.compose(_vec3, _quat, _scale);
        greenShrubMesh.setMatrixAt(idx, _mat4);
        _color.setHex(sCols[idx % sCols.length]);
        greenShrubMesh.setColorAt(idx, _color);
      });
      greenShrubMesh.instanceMatrix.needsUpdate = true;
      if (greenShrubMesh.instanceColor) greenShrubMesh.instanceColor.needsUpdate = true;
      greenShrubMesh.computeBoundingSphere();
      group.add(greenShrubMesh);
    }

    if (bloomShrubSpots.length > 0) {
      const bloomShrubMesh = new THREE.InstancedMesh(shrubBushGeo, bloomShrubMat, bloomShrubSpots.length);
      bloomShrubMesh.userData.nonCollidable = true;
      bloomShrubMesh.castShadow = true;
      bloomShrubMesh.receiveShadow = true;
      const bCols = [0xfff4f6, 0xfcf0ea, 0xf7f2fc, 0xffffff];
      bloomShrubSpots.forEach((sp, idx) => {
        const sy = sampleTerrainMeshHeight(terrainMesh, sp.x, sp.z) - 0.06;
        _vec3.set(sp.x, sy, sp.z);
        _quat.setFromEuler(_euler.set(0.04 * Math.cos(idx), sp.r, 0.04 * Math.sin(idx)));
        _scale.set(sp.s * 1.05, sp.s * 0.88, sp.s * 1.05);
        _mat4.compose(_vec3, _quat, _scale);
        bloomShrubMesh.setMatrixAt(idx, _mat4);
        _color.setHex(bCols[idx % bCols.length]);
        bloomShrubMesh.setColorAt(idx, _color);
      });
      bloomShrubMesh.instanceMatrix.needsUpdate = true;
      if (bloomShrubMesh.instanceColor) bloomShrubMesh.instanceColor.needsUpdate = true;
      bloomShrubMesh.computeBoundingSphere();
      group.add(bloomShrubMesh);
    }
  }

  // Real Subdivided Displaced Granite Field Boulders across the 200m valley (MUST remain last InstancedMesh in foliage.group!)
  const rockSpots = getWorldBoulderSpots();

  const rockGeo = new THREE.IcosahedronGeometry(0.75, 4);
  if (rockGeo.attributes.uv) {
    rockGeo.setAttribute('uv1', rockGeo.attributes.uv.clone());
  }
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const r1 = 1 - Math.abs(Math.sin(vx * 3.1 + vz * 2.2) * Math.cos(vy * 3.7 - vx * 1.5));
    const r2 = 1 - Math.abs(Math.sin(vx * 6.9 - vy * 5.4 + vz * 4.7));
    const crag = 0.74 + r1 * 0.24 + r2 * 0.11 + 0.045 * Math.sin(vx * 14.2 + vy * 11.8 - vz * 13.1);
    rPos.setXYZ(i, vx * crag, vy * crag * (vy < -0.25 ? 0.78 : 1.04), vz * crag);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.88,
    color: 0xd2d0ca,
    roughness: 0.90,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockSpots.length);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  rocks.userData.skipNavMesh = true;

  rockSpots.forEach((rp, i) => {
    const meshY = sampleTerrainMeshHeight(terrainMesh, rp.x, rp.z);
    const minRimY = Math.min(
      sampleTerrainMeshHeight(terrainMesh, rp.x + 0.55, rp.z),
      sampleTerrainMeshHeight(terrainMesh, rp.x - 0.55, rp.z),
      sampleTerrainMeshHeight(terrainMesh, rp.x, rp.z + 0.55),
      sampleTerrainMeshHeight(terrainMesh, rp.x, rp.z - 0.55),
    );
    const ry = Math.min(meshY, minRimY) - 0.14;
    _vec3.set(rp.x, ry, rp.z);
    _quat.setFromEuler(_euler.set(rp.idx * 0.5, rp.idx * 1.2, 0));
    _scale.set(0.7 + (rp.idx % 4) * 0.22, 0.45 + (rp.idx % 3) * 0.16, 0.7 + ((rp.idx + 1) % 4) * 0.2);
    _mat4.compose(_vec3, _quat, _scale);
    rocks.setMatrixAt(i, _mat4);
    const s = 0.42 + (rp.idx % 5) * 0.04;
    _color.setRGB(s + 0.03, s + 0.02, s);
    rocks.setColorAt(i, _color);
  });
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  group.add(rocks);

  return {
    group,
    update: (elapsed: number, bumpPos?: THREE.Vector3, bumpStrength = 0, windSpeed = 0.5) => {
      uTreeTime.value = elapsed;
      if (bumpPos) uBumpPos.value.copy(bumpPos);
      uBumpStrength.value = bumpStrength;
      uWindPower.value = THREE.MathUtils.clamp(0.72 + windSpeed * 0.58, 0.65, 1.85);
    },
  };
}

export interface MountainFoliagePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  kind: 'deodar' | 'rhodo' | 'pipal';
}

/**
 * Builds crisp, organic multi-sprig botanical Himalayan pines, blooming Lali Gurans rhododendrons,
 * and Pipal trees anchored flush into mountain slopes (zero primitive cone/sphere lollipops).
 */
export function createMountainBotanicalFoliageGroup(
  textures: ProceduralTextureSet,
  placements: MountainFoliagePlacement[],
): THREE.Group {
  const group = new THREE.Group();

  const barkMat = getCachedMaterial(textures, 'trek-botanical-bark-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      normalMap: textures.barkNormal,
      normalScale: new THREE.Vector2(1.0, 1.0),
      color: 0xffffff,
      roughness: 0.92,
    }),
  );

  const buildMtnDeodar = () => {
    const parts: THREE.BufferGeometry[] = [];
    const anchors: BotanicalSprigAnchor[] = [];
    parts.push(
      buildFlaredRootTrunkGeo(
        [[0, -0.85, 0], [0.01, 0.15, 0], [0.02, 2.2, -0.02], [-0.01, 4.3, 0.02], [0, 5.72, 0]],
        [0.0, 1.5, 3.1, 4.6],
        0.24,
        0.018,
        22,
        12,
        0.95,
      ),
    );
    const tiers = [
      { y: 1.65, count: 5, reach: 1.44, size: 0.92 },
      { y: 2.55, count: 4, reach: 1.15, size: 0.84 },
      { y: 3.45, count: 4, reach: 0.85, size: 0.74 },
      { y: 4.35, count: 3, reach: 0.56, size: 0.62 },
    ];
    for (let ti = 0; ti < tiers.length; ti++) {
      const tr = tiers[ti];
      for (let b = 0; b < tr.count; b++) {
        const a = (b / tr.count) * Math.PI * 2 + ti * 0.6;
        const c = Math.cos(a), s = Math.sin(a);
        const mx = c * tr.reach * 0.55, my = tr.y - 0.16, mz = s * tr.reach * 0.55;
        const bx = c * tr.reach, by = tr.y - 0.06, bz = s * tr.reach;
        parts.push(
          buildTaperedCurvedBranchGeo(
            [[0, tr.y, 0], [mx, my, mz], [bx, by, bz]],
            0.052 * (1 - ti * 0.15),
            0.012,
            7,
            6,
          ),
        );
        anchors.push(
          { x: mx, y: my, z: mz, dx: c * 0.92, dy: 0.38, dz: s * 0.92, size: tr.size * 0.82, occ: 0.56, twigWeight: 0.45, roll: a },
          { x: bx, y: by, z: bz, dx: c * 0.95, dy: 0.30, dz: s * 0.95, size: tr.size, occ: 0.98, twigWeight: 0.85, roll: a + 0.5 },
        );
        if (ti < 2) {
          for (const side of [-1, 1]) {
            const sa = a + side * 0.52;
            const sx = mx + Math.cos(sa) * tr.reach * 0.42;
            const sy = my + 0.02;
            const sz = mz + Math.sin(sa) * tr.reach * 0.42;
            parts.push(buildTaperedCurvedBranchGeo([[mx, my, mz], [sx, sy, sz]], 0.020, 0.006, 4, 4));
            anchors.push({ x: sx, y: sy, z: sz, dx: Math.cos(sa) * 0.94, dy: 0.34, dz: Math.sin(sa) * 0.94, size: tr.size * 0.82, occ: 0.9, twigWeight: 0.9, roll: sa });
          }
        }
      }
    }
    anchors.push({ x: 0, y: 5.35, z: 0, dx: 0, dy: 1, dz: 0, size: 0.56, occ: 1.04, twigWeight: 1.0, roll: 0.3 });
    return {
      trunkGeo: mergeStaticGeometries(parts),
      canopyGeo: buildVolumetricSprigCanopyGeo(anchors, 3.35, { cupArch: 0.12, cardAspect: 0.96 }),
    };
  };

  const buildMtnWide = () => {
    const parts: THREE.BufferGeometry[] = [];
    const anchors: BotanicalSprigAnchor[] = [];
    parts.push(
      buildFlaredRootTrunkGeo(
        [[0, -0.85, 0], [0.02, 0.12, 0.01], [0.06, 1.05, 0.03], [-0.04, 2.02, -0.02]],
        [0.1, 1.6, 3.2, 4.8],
        0.25,
        0.13,
        18,
        12,
        0.95,
      ),
    );
    parts.push(buildTaperedCurvedBranchGeo([[0, 1.9, 0], [0.04, 2.75, -0.04], [0, 3.45, 0]], 0.088, 0.020, 7, 6));
    anchors.push({ x: 0, y: 3.42, z: 0, dx: 0, dy: 1, dz: 0, size: 0.76, occ: 1.0, twigWeight: 0.9, roll: 0.5 });

    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2 + 0.2;
      const c = Math.cos(a), s = Math.sin(a);
      const reach = 1.24 + (b % 2) * 0.2;
      const mx = c * reach * 0.52, my = 2.25, mz = s * reach * 0.52;
      const tx = c * reach, ty = 2.75 + (b % 2) * 0.16, tz = s * reach;
      parts.push(buildTaperedCurvedBranchGeo([[0, 1.65 + (b % 2) * 0.15, 0], [mx, my, mz], [tx, ty, tz]], 0.105, 0.030, 8, 6));
      anchors.push(
        { x: mx, y: my, z: mz, dx: c * 0.55, dy: 0.83, dz: s * 0.55, size: 0.68, occ: 0.56, twigWeight: 0.5, roll: a },
        { x: tx, y: ty, z: tz, dx: c * 0.72, dy: 0.69, dz: s * 0.72, size: 0.70, occ: 0.92, twigWeight: 0.85, roll: a + 0.8 },
      );
      for (const side of [-1, 1]) {
        const sa = a + side * 0.48;
        const sc = Math.cos(sa), ss = Math.sin(sa);
        const stx = mx + sc * 0.78, sty = my + 0.56, stz = mz + ss * 0.78;
        parts.push(buildTaperedCurvedBranchGeo([[mx, my, mz], [stx, sty, stz]], 0.048, 0.014, 6, 5));
        anchors.push({ x: stx, y: sty, z: stz, dx: sc * 0.76, dy: 0.65, dz: ss * 0.76, size: 0.66, occ: 1.0, twigWeight: 0.94, roll: sa });
        for (const fSide of [-1, 1]) {
          const fa = sa + fSide * 0.42;
          const ftx = stx + Math.cos(fa) * 0.34, fty = sty + 0.22, ftz = stz + Math.sin(fa) * 0.34;
          parts.push(buildTaperedCurvedBranchGeo([[stx, sty, stz], [ftx, fty, ftz]], 0.016, 0.004, 4, 4));
          anchors.push({ x: ftx, y: fty, z: ftz, dx: Math.cos(fa) * 0.78, dy: 0.62, dz: Math.sin(fa) * 0.78, size: 0.62, occ: 1.05, twigWeight: 1.0, roll: fa });
        }
      }
    }
    return {
      trunkGeo: mergeStaticGeometries(parts),
      canopyGeo: buildVolumetricSprigCanopyGeo(anchors, 2.95, { cupArch: 0.16, cardAspect: 1.04 }),
    };
  };

  const mtnDeodar = buildMtnDeodar();
  const mtnWide = buildMtnWide();

  const specs = {
    deodar: {
      trunkGeo: mtnDeodar.trunkGeo,
      canopyGeo: mtnDeodar.canopyGeo,
      tex: textures.pineNeedlesMap,
      palette: [0xe6f3db, 0xdcecd0, 0xf0f8e8, 0xd2e4c6],
    },
    rhodo: {
      trunkGeo: mtnWide.trunkGeo,
      canopyGeo: mtnWide.canopyGeo,
      tex: textures.rhodoBloomMap ?? textures.gulmoharBloomMap,
      palette: [0xfdf3f5, 0xf7eaee, 0xffffff, 0xf2e4e8],
    },
    pipal: {
      trunkGeo: mtnWide.trunkGeo,
      canopyGeo: mtnWide.canopyGeo,
      tex: textures.broadleafFoliageMap,
      palette: [0xf5faee, 0xeef6e4, 0xffffff, 0xe6f0db],
    },
  } as const;

  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const eul = new THREE.Euler();
  const col = new THREE.Color();

  (['deodar', 'rhodo', 'pipal'] as const).forEach((kind) => {
    const items = placements.filter((p) => p.kind === kind);
    if (items.length === 0) return;
    const cfg = specs[kind];
    const canopyMat = getCachedMaterial(textures, `trek-botanical-${kind}-mat-v2`, () =>
      new THREE.MeshStandardMaterial({
        map: cfg.tex,
        alphaTest: 0.36,
        color: 0xffffff,
        roughness: 0.76,
        metalness: 0.01,
        side: THREE.DoubleSide,
      }),
    );
    const mTrunks = new THREE.InstancedMesh(cfg.trunkGeo, barkMat, items.length);
    const mCanopy = new THREE.InstancedMesh(cfg.canopyGeo, canopyMat, items.length);
    mTrunks.userData.nonCollidable = true;
    mCanopy.userData.nonCollidable = true;

    items.forEach((p, idx) => {
      pos.set(p.x, p.y - 0.18, p.z);
      quat.setFromEuler(eul.set(0, p.rotY, 0));
      sc.setScalar(p.scale);
      mat4.compose(pos, quat, sc);
      mTrunks.setMatrixAt(idx, mat4);
      mCanopy.setMatrixAt(idx, mat4);
      col.setHex(cfg.palette[idx % cfg.palette.length]);
      mCanopy.setColorAt(idx, col);
    });

    [mTrunks, mCanopy].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      group.add(m);
    });
  });

  return group;
}


export interface LumbiniPeaceParklandResult extends AnimatedWaterController {
  beaconLights: THREE.PointLight[];
}

/**
 * Kenzo Tange Master Plan Western Sacred Peace Parkland (west of Lumbini Maya Devi Gate):
 * - 12m x 128m Lumbini Central Reflection Peace Canal with stepped terracotta/sandstone ghats & red-brick promenades
 * - Arched Maitri Peace Bridge connecting Maya Devi West Gate directly to the Western White Peace Stupa Overlook
 * - White Shanti Peace Stupa Overlook plaza with golden Gajur spire, warm butter-lamp lights, stone benches,
 *   and waving 5-color Buddhist Lungta prayer flags
 */
export function createLumbiniPeaceParkland(
  textures: ProceduralTextureSet,
  isSoftwareGl = false,
): LumbiniPeaceParklandResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];

  const canalSpanZ = LUMBINI_PEACE_CANAL.maxZ - LUMBINI_PEACE_CANAL.minZ;
  const canalMidZ = (LUMBINI_PEACE_CANAL.minZ + LUMBINI_PEACE_CANAL.maxZ) * 0.5;
  const canalWidthX = LUMBINI_PEACE_CANAL.maxX - LUMBINI_PEACE_CANAL.minX;

  const brickPaverMat = new THREE.MeshStandardMaterial({
    map: textures.brickMap,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xc96f52,
    roughness: 0.86,
    metalness: 0.02,
  });
  const chunarStoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.82,
    color: 0xe6dccb,
    roughness: 0.9,
    metalness: 0.02,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    map: textures.agedBronzeMap,
    normalMap: textures.agedBronzeNormal,
    color: 0x8f6632,
    roughness: 0.36,
    metalness: 0.84,
  });

  // 1. Real-Time Reflective Peace Canal Water Surface matching Surrounding Sacred Pond & Pushkarini Pond
  const canalGeoW = canalWidthX + 0.4;
  const canalGeoH = canalSpanZ + 0.4;
  const canalGeo = new THREE.PlaneGeometry(canalGeoW, canalGeoH, 20, 64);
  const canalPos = canalGeo.getAttribute('position');
  const canalUv = canalGeo.getAttribute('uv');
  if (canalPos && canalUv) {
    const halfW = canalGeoW * 0.5;
    const halfH = canalGeoH * 0.5;
    for (let i = 0; i < canalPos.count; i++) {
      const vx = canalPos.getX(i);
      const vy = canalPos.getY(i);
      const dEdge = Math.max(0, Math.min(halfW - Math.abs(vx), halfH - Math.abs(vy)));
      const edgeParam = THREE.MathUtils.clamp(dEdge / 5.4, 0, 0.5);
      canalUv.setXY(i, 0.5, edgeParam);
    }
    canalUv.needsUpdate = true;
  }
  const uTime = { value: 0 };
  const canalWater = createReflectivePondSurface(canalGeo, {
    isSoftwareGl,
    textureSize: isSoftwareGl ? 128 : 512,
    deepTint: 0x054b7a,
    shallowTint: 0x19bed9,
    reflectivity: 0.84,
    rippleStrength: 0.020,
    causticScale: 1.0,
    anchorWorldPos: new THREE.Vector3(
      LUMBINI_PEACE_CANAL.centerX,
      LUMBINI_PEACE_CANAL.waterLevel,
      canalMidZ,
    ),
  });
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(LUMBINI_PEACE_CANAL.centerX, LUMBINI_PEACE_CANAL.waterLevel, canalMidZ);
  canalWater.userData.nonCollidable = true;
  canalWater.userData.noMerge = true;
  group.add(canalWater);

  // Carved stone canal bed below water level with luminous sunlit Voronoi caustics
  const canalBedMat = new THREE.MeshStandardMaterial({ color: 0x345b66, roughness: 0.88 });
  applyUnderwaterBedCaustics(canalBedMat, {
    waterY: LUMBINI_PEACE_CANAL.waterLevel,
    causticScale: 1.0,
    strength: 0.95,
  });
  const canalBed = new THREE.Mesh(
    new THREE.BoxGeometry(canalWidthX + 1.2, 0.28, canalSpanZ + 1.2),
    canalBedMat,
  );
  canalBed.position.set(LUMBINI_PEACE_CANAL.centerX, -1.18, canalMidZ);
  canalBed.receiveShadow = true;
  group.add(canalBed);

  const applyCanalBoxUvs = (
    geo: THREE.BoxGeometry,
    sx: number,
    sy: number,
    sz: number,
    tileH = 2.2,
    tileV = 1.2,
  ) => {
    const uvAttr = geo.getAttribute('uv');
    const normAttr = geo.getAttribute('normal');
    if (!uvAttr || !normAttr) return geo;
    for (let i = 0; i < uvAttr.count; i++) {
      const nx = Math.abs(normAttr.getX(i));
      const ny = Math.abs(normAttr.getY(i));
      const u = uvAttr.getX(i);
      const v = uvAttr.getY(i);
      if (ny > 0.5) {
        uvAttr.setXY(i, (u * sx) / tileH, (v * sz) / tileH);
      } else if (nx > 0.5) {
        uvAttr.setXY(i, (u * sz) / tileH, (v * sy) / tileV);
      } else {
        uvAttr.setXY(i, (u * sx) / tileH, (v * sy) / tileV);
      }
    }
    uvAttr.needsUpdate = true;
    return geo;
  };

  // 2. Deep-Footed Canal Coping Walls (mitered flush corners, world-scaled ashlar UVs, 4-sided submerged ghat steps)
  const stepWallMat = brickPaverMat;
  const bZ = LUMBINI_PEACE_CANAL.bridgeCenterZ;
  const canalWallMinZ = LUMBINI_PEACE_CANAL.minZ + 0.08; // abuts inner face of North endWall (44.08)
  const canalWallMaxZ = LUMBINI_PEACE_CANAL.maxZ - 0.08; // abuts inner face of South endWall (155.92)
  const bridgeOpeningHalfZ = 2.75;
  const bankRuns: Array<[number, number]> = [
    [canalWallMinZ, bZ - bridgeOpeningHalfZ],
    [bZ + bridgeOpeningHalfZ, canalWallMaxZ],
  ];
  const stepRuns: Array<[number, number]> = [
    [canalWallMinZ + 0.56, bZ - bridgeOpeningHalfZ],
    [bZ + bridgeOpeningHalfZ, canalWallMaxZ - 0.56],
  ];
  for (const side of [-1, 1]) {
    const wallCenterX = LUMBINI_PEACE_CANAL.centerX + side * (canalWidthX * 0.5 + 0.35);
    const waterStepX = LUMBINI_PEACE_CANAL.centerX + side * (canalWidthX * 0.5 - 0.12);
    for (const [rz0, rz1] of bankRuns) {
      const rLen = rz1 - rz0;
      const rMid = (rz0 + rz1) * 0.5;
      // Deep-seated Chunar sandstone coping wall (top +0.35m world, bottom -1.29m below bed)
      const copingGeo = applyCanalBoxUvs(new THREE.BoxGeometry(0.76, 1.64, rLen), 0.76, 1.64, rLen, 2.2, 1.2);
      const copingWall = new THREE.Mesh(copingGeo, chunarStoneMat);
      copingWall.position.set(wallCenterX, -0.47, rMid);
      copingWall.castShadow = true;
      copingWall.receiveShadow = true;
      group.add(copingWall);
    }
    for (const [sz0, sz1] of stepRuns) {
      const sLen = sz1 - sz0;
      const sMid = (sz0 + sz1) * 0.5;
      // Submerged brick ghat step strictly on the interior water side (never poking onto the lawn!)
      const stepGeo = applyCanalBoxUvs(new THREE.BoxGeometry(0.56, 0.92, sLen), 0.56, 0.92, sLen, 2.0, 1.1);
      const lowerStep = new THREE.Mesh(stepGeo, stepWallMat);
      lowerStep.position.set(waterStepX, -0.71, sMid);
      lowerStep.receiveShadow = true;
      group.add(lowerStep);
    }
  }
  for (const [endZ, stepEndZ] of [
    [LUMBINI_PEACE_CANAL.minZ - 0.35, LUMBINI_PEACE_CANAL.minZ + 0.36],
    [LUMBINI_PEACE_CANAL.maxZ + 0.35, LUMBINI_PEACE_CANAL.maxZ - 0.36],
  ] as Array<[number, number]>) {
    const endW = canalWidthX + 1.46;
    const endGeo = applyCanalBoxUvs(new THREE.BoxGeometry(endW, 1.64, 0.86), endW, 1.64, 0.86, 2.2, 1.2);
    const endWall = new THREE.Mesh(endGeo, chunarStoneMat);
    endWall.position.set(LUMBINI_PEACE_CANAL.centerX, -0.47, endZ);
    endWall.castShadow = true;
    endWall.receiveShadow = true;
    const endStepGeo = applyCanalBoxUvs(new THREE.BoxGeometry(canalWidthX, 0.92, 0.56), canalWidthX, 0.92, 0.56, 2.0, 1.1);
    const endStep = new THREE.Mesh(endStepGeo, stepWallMat);
    endStep.position.set(LUMBINI_PEACE_CANAL.centerX, -0.71, stepEndZ);
    endStep.receiveShadow = true;
    group.add(endWall, endStep);
  }

  // 2b. Continuous Seamless Fence-to-Fence Turf Carpet across the entire Lumbini Outer Parkland
  // Covers every square meter between the outer coping walls, axial avenues, and perimeter fence plinths
  // as strictly non-overlapping coplanar PlaneGeometry panels with zero exposed grass-to-grass cracks or steps.
  const lawnCollarMat = new THREE.MeshStandardMaterial({
    map: textures.meadowMap,
    normalMap: textures.meadowNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.meadowRough,
    aoMap: textures.meadowAo ?? textures.meadowRough,
    aoMapIntensity: 0.76,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.02,
  });
  applyTerrainMultiLayerShader(lawnCollarMat, textures, { isHimalayas: false });

  const addSeamlessParkTurf = (x0: number, x1: number, z0: number, z1: number) => {
    const sx = x1 - x0;
    const sz = z1 - z0;
    if (sx <= 0.1 || sz <= 0.1) return;
    const segX = Math.max(1, Math.round(sx / 8));
    const segZ = Math.max(1, Math.round(sz / 8));
    const geo = new THREE.PlaneGeometry(sx, sz, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.getAttribute('position');
    const colArr = new Float32Array(posAttr.count * 3);
    const mixArr = new Float32Array(posAttr.count * 3);
    const snowArr = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      colArr[i * 3] = 0.698;
      colArr[i * 3 + 1] = 0.804;
      colArr[i * 3 + 2] = 0.598;
      mixArr[i * 3] = 1.0;
      mixArr[i * 3 + 1] = 0.0;
      mixArr[i * 3 + 2] = 0.0;
      snowArr[i] = 0.0;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    geo.setAttribute('aTerrainMix', new THREE.BufferAttribute(mixArr, 3));
    geo.setAttribute('aSnowMask', new THREE.BufferAttribute(snowArr, 1));
    const mesh = new THREE.Mesh(geo, lawnCollarMat);
    mesh.position.set((x0 + x1) * 0.5, 0.256, (z0 + z1) * 0.5);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.nonCollidable = true;
    mesh.userData.noMerge = true;
    group.add(mesh);
  };

  // Exact disjoint partition spanning fence-to-fence (tucked cleanly under masonry curbs/coping/fence plinths)
  const fenceMinX = LUMBINI_FENCE_BOUNDS.minX - 0.15; // -368.15
  const fenceMaxX = LUMBINI_FENCE_BOUNDS.maxX + 0.15; // -215.85
  const fenceMinZ = LUMBINI_FENCE_BOUNDS.minZ - 0.15; // 29.85
  const fenceMaxZ = LUMBINI_FENCE_BOUNDS.maxZ + 0.15; // 170.15
  const cWallOutMinX = LUMBINI_PEACE_CANAL.minX - 0.60; // -354.60 (under canal west coping)
  const cWallOutMaxX = LUMBINI_PEACE_CANAL.maxX + 0.60; // -341.40 (under canal east coping)
  const cWallOutMinZ = LUMBINI_PEACE_CANAL.minZ - 0.65; // 43.35 (under canal north end wall)
  const cWallOutMaxZ = LUMBINI_PEACE_CANAL.maxZ + 0.65; // 156.65 (under canal south end wall)
  const spOutMinX = LUMBINI_SACRED_POND.outerMinX - 0.42; // -330.42 (under pond west coping)
  const spOutMaxX = LUMBINI_SACRED_POND.outerMaxX + 0.42; // -229.58 (under pond east coping)
  const spOutMinZ = LUMBINI_SACRED_POND.outerMinZ - 0.42; // 43.58 (under pond north coping)
  const spOutMaxZ = LUMBINI_SACRED_POND.outerMaxZ + 0.42; // 156.42 (under pond south coping)
  const spMidX = LUMBINI_SACRED_POND.centerX; // -280.0

  // Far West of Peace Canal (split at West Axial Walk curbs z=97.32..102.68)
  addSeamlessParkTurf(fenceMinX, cWallOutMinX, fenceMinZ, bZ - 2.65);
  addSeamlessParkTurf(fenceMinX, cWallOutMinX, bZ + 2.65, fenceMaxZ);
  // North & South of Peace Canal (between west/east canal bands)
  addSeamlessParkTurf(cWallOutMinX, cWallOutMaxX, fenceMinZ, cWallOutMinZ);
  addSeamlessParkTurf(cWallOutMinX, cWallOutMaxX, cWallOutMaxZ, fenceMaxZ);
  // Central West Park Corridor between Peace Canal & Surrounding Pond (split at West Axial Walk)
  addSeamlessParkTurf(cWallOutMaxX, spOutMinX, fenceMinZ, bZ - 2.65);
  addSeamlessParkTurf(cWallOutMaxX, spOutMinX, bZ + 2.65, fenceMaxZ);
  // North & South of Surrounding Pond (split cleanly at North/South Axial Gate Avenues x=-280 ± 3.55)
  addSeamlessParkTurf(spOutMinX, spMidX - 3.55, fenceMinZ, spOutMinZ);
  addSeamlessParkTurf(spMidX + 3.55, spOutMaxX, fenceMinZ, spOutMinZ);
  addSeamlessParkTurf(spOutMinX, spMidX - 3.55, spOutMaxZ, fenceMaxZ);
  addSeamlessParkTurf(spMidX + 3.55, spOutMaxX, spOutMaxZ, fenceMaxZ);
  // East of Surrounding Pond (split at East Axial Gate Avenue z=100 ± 2.75)
  addSeamlessParkTurf(spOutMaxX, fenceMaxX, fenceMinZ, bZ - 2.75);
  addSeamlessParkTurf(spOutMaxX, fenceMaxX, bZ + 2.75, fenceMaxZ);

  // Axial brick approach walk linking West Sacred Bridge across Maitri Peace Bridge cleanly to West Perimeter Gate
  for (const [segX, segW] of [
    [-335.2, 9.6],
    [-362.0, 12.0],
  ] as Array<[number, number]>) {
    const walkGeo = applyCanalBoxUvs(new THREE.BoxGeometry(segW, 0.24, 5.2), segW, 0.24, 5.2, 2.2, 1.2);
    const axisWalk = new THREE.Mesh(walkGeo, brickPaverMat);
    axisWalk.position.set(segX, 0.23, bZ);
    axisWalk.receiveShadow = true;
    group.add(axisWalk);
    for (const sz of [-2.68, 2.68]) {
      const curbGeo = applyCanalBoxUvs(new THREE.BoxGeometry(segW, 0.28, 0.24), segW, 0.28, 0.24, 2.2, 1.2);
      const curb = new THREE.Mesh(curbGeo, chunarStoneMat);
      curb.position.set(segX, 0.24, bZ + sz);
      curb.receiveShadow = true;
      group.add(curb);
    }
  }

  // 3. Heritage Stone & Terracotta Arched Maitri Peace Bridge (matching Sacred Pond causeway bridges)
  const bMin = LUMBINI_PEACE_CANAL.bridgeMinX;
  const bMax = LUMBINI_PEACE_CANAL.bridgeMaxX;
  const bLen = bMax - bMin;
  const maitriBridge = buildMuseumCausewayBridge(
    'x',
    LUMBINI_PEACE_CANAL.centerX,
    bZ,
    bLen,
    5.5,
    {
      terracottaMat: brickPaverMat,
      brickMat: brickPaverMat,
      chunarMat: chunarStoneMat,
      bronzeMat,
    },
    {
      baseDeckY: 0.36,
      archLift: 0.62,
      vaultBotY: -0.36,
      vaultTopY: 0.44,
      pierBotY: -1.16,
      pierCapY: -0.18,
      pierSpanFrac: 4.0 / bLen,
      postCount: 7,
      balusterCount: 24,
      includeApproachPillars: true,
    },
  );
  // Flush bridge stone abutments (top 0.34m < 0.36m deck)
  for (const bxEnd of [bMin + 0.45, bMax - 0.45]) {
    const abGeo = applyCanalBoxUvs(new THREE.BoxGeometry(1.4, 1.50, 5.5), 1.4, 1.50, 5.5, 2.2, 1.2);
    const abutment = new THREE.Mesh(abGeo, chunarStoneMat);
    abutment.position.set(bxEnd, -0.41, bZ);
    abutment.castShadow = true;
    abutment.receiveShadow = true;
    group.add(abutment);
  }
  group.add(maitriBridge);
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return {
    group,
    beaconLights,
    update: (elapsed: number) => {
      uTime.value = elapsed;
    },
  };
}


