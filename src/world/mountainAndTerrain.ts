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
  EAST_PORTFOLIO_PRECINCT_LIST,
  OPEN_SOURCE_SANCTUARY_GATE_POS,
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

/**
 * Dedicated world-space multi-layer PBR shader for road embankments and gravel shoulders.
 * Matches the main valley terrain's exact world-space grass UVs, noise breakup, roughness, AO,
 * and aerial haze so the embankment blends seamlessly with zero mipmap flattening or hard edges.
 */
function applyRoadEmbankmentShader(
  mat: THREE.MeshStandardMaterial,
  textures: ProceduralTextureSet,
): void {
  mat.customProgramCacheKey = () => 'road-embankment-multilayer-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHazeColor = WORLD_HAZE_UNIFORMS.uHazeColor;
    shader.uniforms.uSunDir = WORLD_HAZE_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = WORLD_HAZE_UNIFORMS.uSunColor;
    shader.uniforms.uHazeDensity = WORLD_HAZE_UNIFORMS.uHazeDensity;
    shader.uniforms.uHeightFalloff = WORLD_HAZE_UNIFORMS.uHeightFalloff;
    shader.uniforms.uMaxHaze = WORLD_HAZE_UNIFORMS.uMaxHaze;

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

    shader.vertexShader = `
      attribute float aEmbCross;
      attribute float aEmbDrop;
      varying vec3 vHazeWorldPos;
      varying vec3 vEmbWorldPos;
      varying float vEmbCross;
      varying float vEmbDrop;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vEmbCross = aEmbCross;
       vEmbDrop = aEmbDrop;
       vHazeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       vEmbWorldPos = vHazeWorldPos;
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

      varying vec3 vHazeWorldPos;
      varying vec3 vEmbWorldPos;
      varying float vEmbCross;
      varying float vEmbDrop;

      float embHash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float embVNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = embHash21(i);
        float b = embHash21(i + vec2(1.0, 0.0));
        float c = embHash21(i + vec2(0.0, 1.0));
        float d = embHash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float embFbm2(vec2 p) {
        float v = embVNoise(p) * 0.62;
        v += embVNoise(p * 2.13 + vec2(7.4, 3.1)) * 0.28;
        v += embVNoise(p * 4.57 + vec2(1.9, 13.7)) * 0.10;
        return v;
      }

      vec2 embRot2(vec2 p, float a) {
        float c = cos(a);
        float s = sin(a);
        return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <map_fragment>',
        `float embBlendRough = 0.92;
         vec3 embBlendMapN = vec3(0.0, 0.0, 1.0);
         float embBlendAo = 1.0;
         {
           vec2 tPos = vec2(vEmbWorldPos.x, -vEmbWorldPos.z);
           float macroVar = embFbm2(tPos * 0.085);
           float sunDapple = embFbm2(tPos * 0.031 + vec2(3.1, 7.7));
           float cloverVar = embFbm2(tPos * 0.23 + vec2(11.2, 5.4));
           float detailBreak = embFbm2(tPos * 0.44 + vec2(17.3, 9.1));
           float gravelBreak = embFbm2(tPos * 1.95 + vec2(5.7, 23.4));
           float fineGrit = embVNoise(tPos * 6.8);

           // Exact world-space grass sampling matching main terrain shader
           vec2 uvGrassA = tPos * 0.175;
           vec2 uvGrassB = embRot2(tPos * 0.068, 0.58) + vec2(0.37, 0.71);
           vec3 gAlb = mix(texture2D(uGrassMap, uvGrassA).rgb, texture2D(uGrassMap, uvGrassB).rgb, 0.36);
           gAlb *= mix(0.86, 1.18, sunDapple) * mix(0.91, 1.09, cloverVar) * mix(0.92, 1.08, macroVar);
           vec3 gNorm = normalize(mix(texture2D(uGrassNormal, uvGrassA).xyz * 2.0 - 1.0, texture2D(uGrassNormal, uvGrassB).xyz * 2.0 - 1.0, 0.34));
           float gRough = mix(texture2D(uGrassRough, uvGrassA).g, texture2D(uGrassRough, uvGrassB).g, 0.34);
           float gAo = mix(texture2D(uGrassAo, uvGrassA).r, texture2D(uGrassAo, uvGrassB).r, 0.34);

           // High-detail crushed Himalayan granite-shingle drainage shoulder
           vec2 uvPebA = tPos * 1.15 + vec2(detailBreak - 0.5, macroVar - 0.5) * 0.10;
           vec2 uvPebB = embRot2(tPos * 0.68, 0.72) + vec2(0.41, 0.27);
           vec3 pAlb = mix(texture2D(uPebbleMap, uvPebA).rgb, texture2D(uPebbleMap, uvPebB).rgb, 0.44);
           pAlb *= mix(vec3(0.92, 0.90, 0.86), vec3(1.14, 1.11, 1.06), fineGrit);
           vec3 pNorm = normalize(mix(texture2D(uPebbleNormal, uvPebA).xyz * 2.0 - 1.0, texture2D(uPebbleNormal, uvPebB).xyz * 2.0 - 1.0, 0.44));
           float pRough = mix(texture2D(uPebbleRough, uvPebA).g, texture2D(uPebbleRough, uvPebB).g, 0.44);
           float pAo = mix(texture2D(uPebbleAo, uvPebA).r, texture2D(uPebbleAo, uvPebB).r, 0.44);

           // Exposed weathered limestone & alpine bank subsoil for steeper road ramps
           vec2 uvRockA = tPos * 0.22;
           vec2 uvRockB = embRot2(tPos * 0.11, -0.48) + vec2(0.19, 0.63);
           vec3 rAlb = mix(texture2D(uRockMap, uvRockA).rgb, texture2D(uRockMap, uvRockB).rgb, 0.42);
           rAlb *= vec3(0.96, 0.93, 0.86);
           vec3 rNorm = normalize(mix(texture2D(uRockNormal, uvRockA).xyz * 2.0 - 1.0, texture2D(uRockNormal, uvRockB).xyz * 2.0 - 1.0, 0.42));
           float rRough = mix(texture2D(uRockRough, uvRockA).g, texture2D(uRockRough, uvRockB).g, 0.42);
           float rAo = mix(texture2D(uRockAo, uvRockA).r, texture2D(uRockAo, uvRockB).r, 0.42);

           // Ragged organic shoulder edge breakup so gravel naturally spills into grass
           float raggedCross = vEmbCross + (gravelBreak - 0.5) * 0.18 + (detailBreak - 0.5) * 0.10;
           float shoulderMask = 1.0 - smoothstep(0.17, 0.36, raggedCross);
           // Subsoil & alpine rock strata peek through on taller, steeper embankment cuts
           float steepFactor = smoothstep(0.32, 0.88, vEmbDrop);
           float screeBand =
             smoothstep(0.24, 0.44, raggedCross) *
             (1.0 - smoothstep(0.56, 0.82, raggedCross)) *
             steepFactor *
             smoothstep(0.32, 0.72, detailBreak + (gravelBreak - 0.5) * 0.35);

           // Blend gravel -> scree -> exact world-matched valley meadow turf
           vec3 col = mix(gAlb, rAlb, screeBand * 0.72);
           vec3 nrm = mix(gNorm, rNorm, screeBand * 0.72);
           float rgh = mix(gRough, rRough, screeBand * 0.72);
           float ao = mix(gAo, rAo, screeBand * 0.72);

           col = mix(col, pAlb, shoulderMask * 0.92);
           nrm = mix(nrm, pNorm, shoulderMask * 0.92);
           rgh = mix(rgh, pRough, shoulderMask * 0.92);
           ao = mix(ao, pAo, shoulderMask * 0.92);

           // Subtle damp moss & concrete curb-heel contact shadow right behind curb wall
           float curbHeel = 1.0 - smoothstep(0.0, 0.14, vEmbCross);
           float mossPocket = smoothstep(0.42, 0.78, gravelBreak) * (1.0 - smoothstep(0.05, 0.28, vEmbCross));
           col = mix(col, col * vec3(0.54, 0.62, 0.44), mossPocket * 0.55);
           col *= mix(1.0, 0.66, curbHeel * 0.65);
           ao *= mix(1.0, 0.58, curbHeel * 0.78);

           // Subtle grass edge lip shading only near curb transition; outer toe matches terrain 1:1
           float toeBlend = smoothstep(0.76, 1.0, vEmbCross);
           embBlendRough = clamp(mix(rgh, gRough, toeBlend), 0.25, 0.99);
           embBlendMapN = normalize(mix(nrm, gNorm, toeBlend));
           embBlendAo = clamp(mix(ao, gAo, toeBlend), 0.28, 1.0);
           diffuseColor.rgb *= mix(col, gAlb, toeBlend * 0.85);
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness * embBlendRough;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#if defined( USE_NORMALMAP_TANGENTSPACE )
           vec3 mapN = embBlendMapN;
           mapN.xy *= normalScale;
           normal = normalize( tbn * mapN );
         #endif`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#ifdef USE_AOMAP
           float ambientOcclusion = ( embBlendAo - 1.0 ) * aoMapIntensity + 1.0;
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

// Final road centrelines actually rendered by createCurbedRoads (spliced / smoothed / plaza-trimmed).
// Flora & pebble placement must use these instead of the raw ROAD_PATHS curves, otherwise bushes
// land on rerouted road sections (e.g. Boudhanath South Gate avenue, AniFlow south gate).
let finalizedRoadCurves: THREE.CatmullRomCurve3[] | null = null;

function getPlacementRoadCurves(): THREE.CatmullRomCurve3[] {
  return finalizedRoadCurves ?? buildRoadCurves();
}

// West and East heads of the suspension bridge:
// - West flush granite road-header apron & trench drain sit at x = BRIDGE_BOUNDS.minX - 3.60 (18.90), top 0.77m.
// - East flush granite threshold apron sits at x = BRIDGE_BOUNDS.maxX + 1.88, top deckY + 0.010m.
// Asphalt & curbing terminate square against both granite header bands with zero gaps or degenerate folds.
const BRIDGE_WEST_STEP_FRONT_X = BRIDGE_BOUNDS.minX - 3.60; // 18.90
const BRIDGE_EAST_HEAD_X = BRIDGE_BOUNDS.maxX + 1.88;
const BRIDGE_WEST_LANDING_Y = BRIDGE_BOUNDS.deckY - 0.28; // 0.77
function clampBridgeWestHeadX(x: number, z: number): number {
  if (Math.abs(z - BRIDGE_BOUNDS.centerZ) > 4.0) return x;
  if (x > BRIDGE_WEST_STEP_FRONT_X && x < (BRIDGE_BOUNDS.minX + BRIDGE_BOUNDS.maxX) * 0.5) {
    return BRIDGE_WEST_STEP_FRONT_X;
  }
  if (x >= (BRIDGE_BOUNDS.minX + BRIDGE_BOUNDS.maxX) * 0.5 && x < BRIDGE_EAST_HEAD_X) {
    return BRIDGE_EAST_HEAD_X;
  }
  return x;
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
  for (const curve of getPlacementRoadCurves()) {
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
    const pebGeo = new THREE.IcosahedronGeometry(0.145, 2);
    const pPos = pebGeo.attributes.position;
    for (let vi = 0; vi < pPos.count; vi++) {
      const vx = pPos.getX(vi);
      const vy = pPos.getY(vi);
      const vz = pPos.getZ(vi);
      const facet =
        0.84 +
        0.18 * Math.sin(vx * 24.0 + vy * 19.0) * Math.cos(vz * 21.0 - vx * 11.0) +
        0.09 * Math.cos(vy * 33.0 + vz * 27.0);
      const baseFlatten = vy < 0 ? 0.56 : 0.92;
      pPos.setXYZ(vi, vx * facet, vy * facet * baseFlatten, vz * facet);
    }
    pebGeo.computeVertexNormals();
    const pebMat = new THREE.MeshStandardMaterial({
      color: 0xc2beb6,
      roughness: 0.91,
      metalness: 0.04,
      flatShading: true,
    });
    const pebMesh = new THREE.InstancedMesh(pebGeo, pebMat, pebbleSpots.length);
    pebbleSpots.forEach((pb, idx) => {
      const y = sampleTerrainMeshHeight(terrainMesh, pb.x, pb.z);
      _vec3.set(pb.x, y - 0.012, pb.z);
      _quat.setFromEuler(_euler.set((idx % 5 - 2) * 0.08, pb.rot, ((idx * 3) % 5 - 2) * 0.08));
      _scale.set(pb.scale * 1.18, pb.scale * 0.52, pb.scale * 0.92);
      _mat4.compose(_vec3, _quat, _scale);
      pebMesh.setMatrixAt(idx, _mat4);
      const tone = idx % 4;
      _color.setHex(
        tone === 0 ? 0x8f949a : tone === 1 ? 0x9b9284 : tone === 2 ? 0x838a7c : 0xa39b8e,
      );
      pebMesh.setColorAt(idx, _color);
    });
    pebMesh.instanceMatrix.needsUpdate = true;
    if (pebMesh.instanceColor) pebMesh.instanceColor.needsUpdate = true;
    pebMesh.castShadow = true;
    pebMesh.receiveShadow = true;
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
      if (dist < pl.r - 0.15) {
        const dx = nx - px;
        const dz = nz - pz;
        const len = Math.hypot(dx, dz) || 1;
        const push = Math.max(0, pl.r - dist);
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

  // Modern dressed granite-concrete curbing with 1.10m expansion joints & road-splash grime
  const curbMat = new THREE.MeshStandardMaterial({
    map: modernAsphalt.curbMap,
    normalMap: modernAsphalt.curbNormal,
    normalScale: new THREE.Vector2(0.78, 0.78),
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

  // Build exact gate threshold registry so roads dock perpendicularly & flush against every stone stair/apron
  interface GateThresholdSpec {
    x: number;
    z: number;
    deckY: number;
    withHeaderSlab: boolean;
  }
  const gateThresholds: GateThresholdSpec[] = [];

  for (const p of EAST_PORTFOLIO_PRECINCT_LIST) {
    const outerDeckY = p.plazaY - 0.079; // flush with top of 3rd outer sandstone step (0.221m)
    for (const side of p.connectedSides) {
      const span =
        p.id === 'agent-infra-monolith'
          ? OPEN_SOURCE_SANCTUARY_GATE_POS[side]
          : side === 'west' || side === 'east'
            ? p.halfX
            : p.halfZ;
      const outerFaceDist = span + 6.37;
      if (side === 'west') {
        gateThresholds.push({ x: p.centerX - outerFaceDist, z: p.centerZ, deckY: outerDeckY, withHeaderSlab: true });
      } else if (side === 'east') {
        gateThresholds.push({ x: p.centerX + outerFaceDist, z: p.centerZ, deckY: outerDeckY, withHeaderSlab: true });
      } else if (side === 'north') {
        gateThresholds.push({ x: p.centerX, z: p.centerZ - outerFaceDist, deckY: outerDeckY, withHeaderSlab: true });
      } else {
        gateThresholds.push({ x: p.centerX, z: p.centerZ + outerFaceDist, deckY: outerDeckY, withHeaderSlab: true });
      }
    }
  }

  // Boudhanath North, East, South 3-step entrance aprons (halfSize + 8.21 = 74.21m)
  const bOuterR = BOUDHA_COMPLEX.halfSize + 8.21;
  gateThresholds.push(
    { x: BOUDHA_COMPLEX.centerX, z: BOUDHA_COMPLEX.centerZ - bOuterR, deckY: 0.255, withHeaderSlab: true },
    { x: BOUDHA_COMPLEX.centerX + bOuterR, z: BOUDHA_COMPLEX.centerZ, deckY: 0.255, withHeaderSlab: true },
    { x: BOUDHA_COMPLEX.centerX, z: BOUDHA_COMPLEX.centerZ + bOuterR, deckY: 0.255, withHeaderSlab: true },
  );

  // Pashupatinath West Plaza edges, North Gate, East Bank Pandra Shivalaya
  gateThresholds.push(
    { x: -92.0, z: 282.0, deckY: PASHUPATI_COMPLEX.courtyardY, withHeaderSlab: true },
    { x: -100.25, z: 299.1, deckY: PASHUPATI_COMPLEX.courtyardY, withHeaderSlab: true },
    { x: -28.0, z: 232.4, deckY: PASHUPATI_COMPLEX.courtyardY, withHeaderSlab: true },
    { x: 64.5, z: 300.0, deckY: PASHUPATI_COMPLEX.eastBankY, withHeaderSlab: true },
  );

  // Janaki Chowk East & South gates, Pumdikot South Gate, River Footbridges
  // (Note: (-205, 23) is the north T-junction of East Scenic Park Corridor onto Perimeter Boulevard, not a gate.)
  gateThresholds.push(
    { x: -53.9, z: 128.5, deckY: 0.255, withHeaderSlab: true },
    { x: -92.0, z: 149.5, deckY: 0.255, withHeaderSlab: true },
    { x: -50.0, z: -22.5, deckY: 0.031, withHeaderSlab: false },
    { x: 43.5, z: 115.0, deckY: 0.25, withHeaderSlab: false },
    { x: 43.5, z: 435.0, deckY: 0.25, withHeaderSlab: false },
  );

  const findMatchingGate = (px: number, pz: number): GateThresholdSpec | null => {
    let best: GateThresholdSpec | null = null;
    let bestD = 3.2;
    for (let i = 0; i < gateThresholds.length; i++) {
      const g = gateThresholds[i];
      const d = Math.hypot(px - g.x, pz - g.z);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    return best;
  };

  // Trim road chain ends cleanly outside the Suspension Bridge granite steps/threshold aprons
  const trimPathOutsideBridge = (raw: Array<[number, number]>): Array<[number, number]> => {
    const westEdge = BRIDGE_WEST_STEP_FRONT_X + 0.02;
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

  // Splice ROAD_PATHS[0] and reversed ROAD_PATHS[8] across (-108, 4) into ONE continuous trunk chain,
  // soften sharp bends (Chain 7 Janaki approach), square angled gate approaches (Chain 14, Chain 16),
  // and dock every chain terminus flush to Spawn Plaza or Gate Thresholds.
  interface WorkingChainInput {
    id: number; // original ROAD_PATHS index
    pts: Array<[number, number]>;
    startGate: GateThresholdSpec | null;
    endGate: GateThresholdSpec | null;
    startSpawnPlaza: boolean;
    endSpawnPlaza: boolean;
  }

  const workingInputs: WorkingChainInput[] = [];
  const trimPlazas = [...aprons];

  for (let origIdx = 0; origIdx < ROAD_PATHS.length; origIdx++) {
    if (origIdx === 8) continue; // merged into origIdx === 0

    let pts: Array<[number, number]> =
      origIdx === 0
        ? [
            ...ROAD_PATHS[0].map((p): [number, number] => [p[0], p[1]]),
            ...ROAD_PATHS[8].slice(0, -1).reverse().map((p): [number, number] => [p[0], p[1]]),
          ]
        : ROAD_PATHS[origIdx].map((p): [number, number] => [p[0], p[1]]);

    // Soften tight elbow at Janaki East Approach [-42, 122] -> [-46.5, 128.5] so curbs sweep with R > 4.2m
    if (origIdx === 7 && pts.length >= 9) {
      pts = [
        [0, 6],
        [-14, 24],
        [-23.5, 42.0],
        [-32, 62],
        [-38, 94],
        [-41.5, 118.0],
        [-43.5, 125.0],
        [-46.5, 128.5],
        [-50.5, 128.5],
        [-53.9, 128.5],
      ];
    }

    // Square the curved road approach into the Jhulunge Pul west granite header (dead-straight east along z=-24.0 for >1.6m)
    if (origIdx === 3 && pts.length >= 4) {
      pts = [
        [0, 6],
        [9.4, -7.6],
        [12.8, -16.8],
        [14.6, -21.8],
        [16.0, -23.7],
        [17.2, -24.0],
        [18.0, -24.0],
        [BRIDGE_WEST_STEP_FRONT_X, -24.0],
        [BRIDGE_WEST_STEP_FRONT_X + 0.15, -24.0],
        [BRIDGE_BOUNDS.minX, -24.0],
      ];
    }

    // Smooth broad curve & square approach into Boudhanath South Gate (-308, 376.21).
    // The bend waypoint is swung out to (-243, 378) so the avenue clears the Kora Plaza SE corner
    // fence pillar at (-242, 368) with a grass verge instead of running through it (previous
    // waypoint (-244, 372) put the centreline 1.0m from the corner, i.e. inside the carriageway).
    if (origIdx === 14 && pts.length >= 6) {
      pts = [
        pts[0],
        pts[1],
        [-243.0, 378.0],
        [-276.0, 386.0],
        [-299.0, 387.5],
        [-306.2, 384.5],
        [-308.0, 380.5],
        [-308.0, BOUDHA_COMPLEX.centerZ + bOuterR],
      ];
    }

    // Smooth broad curve & square approach into AniFlow Studio South Gate (268, -33.63)
    if (origIdx === 16 && pts.length >= 7) {
      pts = [
        pts[0],
        pts[1],
        pts[2],
        pts[3],
        [352.0, -26.0],
        [286.0, -25.5],
        [274.5, -26.8],
        [269.5, -29.2],
        [268.0, -31.2],
        [268.0, -33.63],
      ];
    }

    // Extend East Scenic Park Corridor north end cleanly onto Perimeter Boulevard centerline for a watertight T-junction
    if (origIdx === 9 && pts.length >= 2) {
      pts[pts.length - 1] = [-205.0, 20.43];
    }

    // Clip Pashupati Western Ave & Boudhanath East Ave cleanly outside Pashupati West Plaza stone pavers
    if (origIdx === 10 && pts.length >= 5) {
      pts = pts.slice(0, -1);
      pts[pts.length - 1] = [-92.0, 282.0];
    }
    if (origIdx === 12 && pts.length >= 2) {
      pts[0] = [-100.25, 299.1];
    }

    pts = trimPathOutsideBridge(trimPathBetweenPlazas(pts, trimPlazas));

    const first = pts[0];
    const last = pts[pts.length - 1];
    const startSpawnPlaza = Math.hypot(first[0] - aprons[0].x, first[1] - aprons[0].z) <= aprons[0].r + 0.6;
    const endSpawnPlaza = Math.hypot(last[0] - aprons[0].x, last[1] - aprons[0].z) <= aprons[0].r + 0.6;

    const startGate = startSpawnPlaza ? null : findMatchingGate(first[0], first[1]);
    const endGate = endSpawnPlaza ? null : findMatchingGate(last[0], last[1]);

    if (startGate) pts[0] = [startGate.x, startGate.z];
    if (endGate) pts[pts.length - 1] = [endGate.x, endGate.z];

    workingInputs.push({
      id: origIdx,
      pts,
      startGate,
      endGate,
      startSpawnPlaza,
      endSpawnPlaza,
    });
  }

  const indexByOrigId = new Map<number, number>();
  workingInputs.forEach((wi, idx) => indexByOrigId.set(wi.id, idx));

  const preparedChains = workingInputs.map((wi) => {
    const curve = new THREE.CatmullRomCurve3(
      wi.pts.map(([x, z]) => new THREE.Vector3(x, sampleTerrainMeshHeight(terrainMesh, x, z), z)),
      false,
      'centripetal',
      0.5,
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
    return { wi, curve, len, samples };
  });
  // Publish the rendered centrelines so later flora/pebble placement clears the real road layout.
  finalizedRoadCurves = preparedChains.map((c) => c.curve);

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

  const curbPositions: number[] = [];
  const curbUvs: number[] = [];
  const curbIndices: number[] = [];
  let curbVertCount = 0;

  const embPositions: number[] = [];
  const embUvs: number[] = [];
  const embCrossAttr: number[] = [];
  const embDropAttr: number[] = [];
  const embIndices: number[] = [];
  let embVertCount = 0;

  const embShoulderStones: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; yaw: number; tone: number }> = [];
  const embGrassTufts: Array<{ x: number; y: number; z: number; s: number; yaw: number; tilt: number; tint: number }> = [];
  const embWildflowers: Array<{ x: number; y: number; z: number; s: number; yaw: number; isGold: boolean }> = [];

  // Junction throat & curved corner-return asphalt geometry (requires identical attrs to roadGeo!)
  const juncPositions: number[] = [];
  const juncUvs: number[] = [];
  const juncCrossAttr: number[] = [];
  const juncDistAttr: number[] = [];
  const juncHalfWAttr: number[] = [];
  const juncMarkAttr: number[] = [];
  const juncIndices: number[] = [];
  let juncVertCount = 0;

  // Watertight 6-point bullnose chamfered concrete curb ribbon grounded below terrain triangles
  const appendCurbRibbon = (
    points: Array<{
      ix: number;
      iz: number;
      ox: number;
      oz: number;
      innerBaseY: number;
      deckY: number;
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
      const safeTopY = Math.max(pt.topY, pt.deckY + 0.068, tyOut + 0.024);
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
      const batterTopY = pt.topY - 0.014;
      // 6-point bullnose precast curb cross-section: gutter base -> vertical face -> chamfer -> crown -> outer arris -> buried toe
      curbPositions.push(
        pt.ix, pt.innerBaseY, pt.iz,
        pt.ix + ux * 0.014, pt.deckY + 0.018, pt.iz + uz * 0.014,
        pt.ix + ux * 0.042, pt.topY, pt.iz + uz * 0.042,
        pt.ox - ux * 0.048, pt.topY, pt.oz - uz * 0.048,
        pt.ox - ux * 0.016, batterTopY, pt.oz - uz * 0.016,
        pt.ox, pt.botY, pt.oz,
      );
      curbUvs.push(0, pt.v, 0.12, pt.v, 0.28, pt.v, 0.72, pt.v, 0.88, pt.v, 1.0, pt.v);
      curbVertCount += 6;
      ringStarts.push(ringStart);

      if (i > 0) {
        const prevRingStart = ringStarts[i - 1];
        for (let s = 0; s < 5; s++) {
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

    const capStart = typeof withEndCaps === 'boolean' ? withEndCaps : withEndCaps.start;
    const capEnd = typeof withEndCaps === 'boolean' ? withEndCaps : withEndCaps.end;
    if ((capStart || capEnd) && ringStarts.length >= 2) {
      const pushCap = (rs: number, invert: boolean) => {
        const base = curbVertCount;
        for (let k = 0; k < 6; k++) {
          const idx3 = (rs + k) * 3;
          curbPositions.push(curbPositions[idx3], curbPositions[idx3 + 1], curbPositions[idx3 + 2]);
        }
        curbUvs.push(0, 0, 0.12, 0.05, 0.28, 0.2, 0.72, 0.2, 0.88, 0.05, 1, 0);
        curbVertCount += 6;
        if (invert) {
          curbIndices.push(
            base, base + 2, base + 1,
            base, base + 3, base + 2,
            base, base + 4, base + 3,
            base, base + 5, base + 4,
          );
        } else {
          curbIndices.push(
            base, base + 1, base + 2,
            base, base + 2, base + 3,
            base, base + 3, base + 4,
            base, base + 4, base + 5,
          );
        }
      };
      if (capStart) pushCap(ringStarts[0], !flipWinding);
      if (capEnd) pushCap(ringStarts[ringStarts.length - 1], flipWinding);
    }

    if (withEmbankment && groundedPts.length >= 2) {
      let maxDrop = 0;
      for (let i = 0; i < groundedPts.length; i++) {
        maxDrop = Math.max(maxDrop, groundedPts[i].topY - 0.08 - groundedPts[i].tyOut);
      }
      if (maxDrop > 0.14) {
        const embStarts: number[] = [];
        let lastDetailDist = -999;
        let runDist = 0;
        for (let i = 0; i < groundedPts.length; i++) {
          const pt = groundedPts[i];
          if (i > 0) {
            runDist += Math.hypot(pt.ox - groundedPts[i - 1].ox, pt.oz - groundedPts[i - 1].oz);
          }
          const outX = pt.ox - pt.ix;
          const outZ = pt.oz - pt.iz;
          const outLen = Math.hypot(outX, outZ) || 1;
          const ux = outX / outLen;
          const uz = outZ / outLen;

          const drop = Math.max(0, pt.topY - 0.08 - pt.tyOut);
          // Organic waviness along the outer meadow seam so the verge never cuts a ruler-straight line
          const edgeWave =
            Math.sin(pt.ox * 0.62 + pt.oz * 0.49) * 0.22 +
            Math.cos(pt.ox * 1.18 - pt.oz * 0.91) * 0.11;
          const shoulderW = THREE.MathUtils.clamp(0.32 + edgeWave * 0.18, 0.24, 0.46);
          const bermW = THREE.MathUtils.clamp(0.95 + drop * 2.05 + edgeWave, 0.82, 2.55);
          const midW = THREE.MathUtils.lerp(shoulderW, bermW, 0.48);

          const ox0 = pt.ox - ux * 0.04;
          const oz0 = pt.oz - uz * 0.04;
          const shX = pt.ox + ux * shoulderW;
          const shZ = pt.oz + uz * shoulderW;
          const mdX = pt.ox + ux * midW;
          const mdZ = pt.oz + uz * midW;
          const toeX = pt.ox + ux * bermW;
          const toeZ = pt.oz + uz * bermW;

          const tySh = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, shX, shZ) : groundHeightAt(shX, shZ);
          const tyMid = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, mdX, mdZ) : groundHeightAt(mdX, mdZ);
          const tyToe = terrainMesh ? sampleTerrainMeshHeight(terrainMesh, toeX, toeZ) : groundHeightAt(toeX, toeZ);

          // 4-row concave civil-engineering bank profile:
          // curb heel -> slight-slope crushed gravel shoulder -> organic S-curved turf slope -> flush feathered meadow toe
          const topBermY = Math.max(pt.tyOut + 0.012, pt.topY - 0.068);
          const shY = Math.max(tySh + 0.008, THREE.MathUtils.lerp(topBermY - 0.022, tySh + 0.012, 0.16));
          const midBlend = 0.56;

          // Guard junction embankment skirts from poking into neighboring road decks
          const toeClearD = minDistToOtherRoad(-1, toeX, toeZ);
          const nearAdjacentRoad = toeClearD < 2.25;
          const safeBermW = nearAdjacentRoad
            ? Math.max(0.28, bermW - (2.25 - toeClearD) * 0.95)
            : bermW;
          const safeMidW = THREE.MathUtils.lerp(shoulderW, safeBermW, 0.48);
          const sMdX = pt.ox + ux * safeMidW;
          const sMdZ = pt.oz + uz * safeMidW;
          const sToeX = pt.ox + ux * safeBermW;
          const sToeZ = pt.oz + uz * safeBermW;
          const sTyMid = nearAdjacentRoad
            ? terrainMesh ? sampleTerrainMeshHeight(terrainMesh, sMdX, sMdZ) : groundHeightAt(sMdX, sMdZ)
            : tyMid;
          const sTyToe = nearAdjacentRoad
            ? terrainMesh ? sampleTerrainMeshHeight(terrainMesh, sToeX, sToeZ) : groundHeightAt(sToeX, sToeZ)
            : tyToe;
          const sMidY = Math.max(
            sTyMid + 0.004,
            THREE.MathUtils.lerp(shY, sTyToe, midBlend) + Math.min(0.06, drop * 0.08),
          );
          const sToeY = sTyToe - 0.032;

          const es = embVertCount;
          embPositions.push(
            ox0, topBermY, oz0,
            shX, shY, shZ,
            sMdX, sMidY, sMdZ,
            sToeX, sToeY, sToeZ,
          );
          // Exact 1/5.714 world-scale UVs matching terrain uGrassMap frequency (0.175)
          embUvs.push(
            ox0 * 0.175, -oz0 * 0.175,
            shX * 0.175, -shZ * 0.175,
            sMdX * 0.175, -sMdZ * 0.175,
            sToeX * 0.175, -sToeZ * 0.175,
          );
          embCrossAttr.push(0.0, 0.26, 0.64, 1.0);
          embDropAttr.push(drop, drop, drop, drop);
          embVertCount += 4;
          embStarts.push(es);

          if (i > 0) {
            const pe = embStarts[i - 1];
            for (let s = 0; s < 3; s++) {
              const a = pe + s;
              const b = pe + s + 1;
              const c = es + s;
              const d = es + s + 1;
              if (flipWinding) embIndices.push(a, b, c, b, d, c);
              else embIndices.push(a, c, b, b, c, d);
            }
          }

          // Scatter grounded roadside micro-detail (granite shoulder cobbles, curved grass tufts & wildflowers)
          const nearBridgeAbutment =
            pt.ox > BRIDGE_WEST_STEP_FRONT_X - 0.55 &&
            pt.ox < BRIDGE_EAST_HEAD_X + 0.55 &&
            Math.abs(pt.oz - BRIDGE_BOUNDS.centerZ) <= 5.4;
          if (!nearBridgeAbutment && !nearAdjacentRoad && runDist - lastDetailDist >= 0.62) {
            lastDetailDist = runDist;
            const h0 = Math.abs(Math.sin(pt.ox * 12.9898 + pt.oz * 78.233) * 43758.5453) % 1;
            const h1 = Math.abs(Math.sin(pt.ox * 39.3468 - pt.oz * 11.135) * 28471.331) % 1;
            const h2 = Math.abs(Math.sin(pt.ox * 73.156 + pt.oz * 52.235) * 19283.719) % 1;

            // 1. Crushed granite shoulder cobble tucked along gravel verge (0.09..0.38m outside curb)
            if (embShoulderStones.length < 3200 && h0 > 0.24) {
              const stoneF = 0.08 + h1 * 0.30;
              const sx = pt.ox + ux * stoneF;
              const sz = pt.oz + uz * stoneF;
              const stT = stoneF / Math.max(shoulderW, 0.05);
              const sy =
                stT <= 1.0
                  ? THREE.MathUtils.lerp(topBermY, shY, stT)
                  : THREE.MathUtils.lerp(shY, sMidY, Math.min(1, (stoneF - shoulderW) / Math.max(midW - shoulderW, 0.1)));
              const baseS = 0.055 + h2 * 0.095;
              embShoulderStones.push({
                x: sx,
                y: sy - baseS * 0.22,
                z: sz,
                sx: baseS * (1.0 + h0 * 0.55),
                sy: baseS * (0.48 + h1 * 0.28),
                sz: baseS * (0.85 + h2 * 0.45),
                yaw: h0 * Math.PI * 2,
                tone: Math.floor(h1 * 4),
              });
            }

            // 2. Curved multi-blade 3D meadow grass tufts hugging gravel-to-turf seam & bank slope
            if (embGrassTufts.length < 4800) {
              const tuftCount = h1 > 0.42 ? 2 : 1;
              for (let tk = 0; tk < tuftCount; tk++) {
                const ht = (h0 + h2 * 0.7 + tk * 0.37) % 1;
                const gFrac = tk === 0 ? 0.24 + ht * 0.32 : 0.48 + ht * 0.44;
                const gx = pt.ox + ux * (bermW * gFrac) + uz * ((ht - 0.5) * 0.34);
                const gz = pt.oz + uz * (bermW * gFrac) - ux * ((ht - 0.5) * 0.34);
                const gy =
                  gFrac < 0.30
                    ? THREE.MathUtils.lerp(topBermY, shY, gFrac / 0.30)
                    : gFrac < 0.64
                      ? THREE.MathUtils.lerp(shY, sMidY, (gFrac - 0.30) / 0.34)
                      : THREE.MathUtils.lerp(sMidY, sToeY + 0.032, (gFrac - 0.64) / 0.36);
                embGrassTufts.push({
                  x: gx,
                  y: gy - 0.015,
                  z: gz,
                  s: 0.72 + ((ht * 1.9 + h1) % 0.65),
                  yaw: ht * Math.PI * 2,
                  tilt: (h2 - 0.5) * 0.22,
                  tint: Math.floor(((ht + h0) % 1) * 4),
                });
              }
            }

            // 3. Occasional tiny roadside daisy / buttercup clover blossoms on lower meadow slope
            if (embWildflowers.length < 700 && h2 > 0.76) {
              const fFrac = 0.50 + h0 * 0.40;
              const fx = pt.ox + ux * (bermW * fFrac);
              const fz = pt.oz + uz * (bermW * fFrac);
              const fy =
                fFrac < 0.64
                  ? THREE.MathUtils.lerp(shY, sMidY, (fFrac - 0.30) / 0.34)
                  : THREE.MathUtils.lerp(sMidY, sToeY + 0.032, (fFrac - 0.64) / 0.36);
              embWildflowers.push({
                x: fx,
                y: fy + 0.055,
                z: fz,
                s: 0.8 + h1 * 0.55,
                yaw: h0 * Math.PI * 2,
                isGold: h1 > 0.55,
              });
            }
          }
        }
      }
    }
  };

  const pushUpJuncTri = (i0: number, i1: number, i2: number) => {
    const x0 = juncPositions[i0 * 3], z0 = juncPositions[i0 * 3 + 2];
    const x1 = juncPositions[i1 * 3], z1 = juncPositions[i1 * 3 + 2];
    const x2 = juncPositions[i2 * 3], z2 = juncPositions[i2 * 3 + 2];
    const e1x = x1 - x0, e1z = z1 - z0;
    const e2x = x2 - x0, e2z = z2 - z0;
    const area2 = e1z * e2x - e1x * e2z;
    if (Math.abs(area2) < 1e-7) return;
    if (area2 > 0) juncIndices.push(i0, i1, i2);
    else juncIndices.push(i0, i2, i1);
  };

  const SPAWN_PLAZA_CURB_OPEN_HALF_DIST = 3.55; // opens wide enough for 1.15m smooth circular corner return fillets

  // ---- Pass 1: Build Spawn Plaza Hub + Continuous Perimeter Curbing ----
  for (const ap of aprons) {
    const y = ap.y;
    const padGeo = new THREE.CylinderGeometry(ap.r, ap.r + 0.35, 0.26, 72);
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

    // Flush flat rim flange from the pad's top edge out to the curb's outer radius (no skirt here):
    // road mouths are clipped along a chord across the rim, so the wedge between that chord and the
    // pad circle would otherwise expose the pad's sloped skirt / ground grass as a green sliver.
    const rimFlangeGeo = new THREE.RingGeometry(ap.r - 0.02, ap.r + 0.24, 72, 1);
    rimFlangeGeo.rotateX(-Math.PI / 2);
    const flangeCross = new Float32Array(rimFlangeGeo.attributes.position.count);
    flangeCross.fill(1);
    rimFlangeGeo.setAttribute('aRoadCross', new THREE.BufferAttribute(flangeCross, 1));
    const rimFlange = new THREE.Mesh(rimFlangeGeo, ap.mat);
    rimFlange.position.set(ap.x, y + 0.099, ap.z);
    rimFlange.receiveShadow = true;
    group.add(rimFlange);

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
    const isSpawnPlaza = Math.hypot(ap.x - SPAWN_POSITION.x, ap.z - SPAWN_POSITION.z) < 2;
    if (isSpawnPlaza) {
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

    const ringSegs = 360;
    const apronTopY = y + 0.10;
    const curbInnerR = ap.r - 0.06;
    const curbOuterR = ap.r + 0.24;
    const makeCircularCurbPt = (ang: number) => {
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      return {
        ix: ap.x + cosA * curbInnerR,
        iz: ap.z + sinA * curbInnerR,
        ox: ap.x + cosA * curbOuterR,
        oz: ap.z + sinA * curbOuterR,
        innerBaseY: apronTopY - 0.04,
        deckY: apronTopY,
        topY: apronTopY + 0.072,
        botY: apronTopY - 0.22,
        v: ang * ap.r * 0.25,
      };
    };
    const roadDistAtAngle = (ang: number) => {
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      return minDistToOtherRoad(-1, ap.x + cosA * ap.r, ap.z + sinA * ap.r);
    };
    const bisectCurbRoadBoundary = (angClosed: number, angOpen: number) => {
      let lo = angClosed;
      let hi = angOpen;
      for (let bi = 0; bi < 10; bi++) {
        const mid = (lo + hi) * 0.5;
        if (roadDistAtAngle(mid) < SPAWN_PLAZA_CURB_OPEN_HALF_DIST) hi = mid;
        else lo = mid;
      }
      return lo;
    };

    const curbBlockTransforms: THREE.Matrix4[] = [];
    let arcPts: Array<ReturnType<typeof makeCircularCurbPt>> = [];
    let prevAng = 0;
    let prevOpen = roadDistAtAngle(0) < SPAWN_PLAZA_CURB_OPEN_HALF_DIST;
    // Closed angular spans of the rim curb (everything except the road mouths); the outer
    // sandstone inlay & basalt fillet rings are built only over these so they never bridge across
    // a mouth (where the road ramps below the ring plane and would be sliced by tan z-fight wedges).
    const closedRimSpans: Array<[number, number]> = [];
    let closedSpanStart: number | null = prevOpen ? null : 0;
    for (let si = 0; si <= ringSegs; si++) {
      const ang = (si / ringSegs) * Math.PI * 2;
      const nearIncomingRoad = roadDistAtAngle(ang) < SPAWN_PLAZA_CURB_OPEN_HALF_DIST;
      if (si > 0 && nearIncomingRoad !== prevOpen) {
        const boundaryAng = nearIncomingRoad
          ? bisectCurbRoadBoundary(prevAng, ang)
          : bisectCurbRoadBoundary(ang, prevAng);
        if (nearIncomingRoad) {
          if (closedSpanStart !== null) closedRimSpans.push([closedSpanStart, boundaryAng]);
          closedSpanStart = null;
          arcPts.push(makeCircularCurbPt(boundaryAng));
          if (arcPts.length >= 2) {
            appendCurbRibbon(arcPts, false, false, false);
          }
          arcPts = [];
        } else {
          closedSpanStart = boundaryAng;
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
    if (closedSpanStart !== null) closedRimSpans.push([closedSpanStart, Math.PI * 2]);

    const buildRimRingBand = (rIn: number, rOut: number) => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      const step = (Math.PI * 2) / 120;
      for (const [a0, a1] of closedRimSpans) {
        const span = a1 - a0;
        if (span < 0.012) continue;
        const n = Math.max(1, Math.ceil(span / step));
        const base = pos.length / 3;
        for (let i = 0; i <= n; i++) {
          const a = a0 + (span * i) / n;
          const c = Math.cos(a);
          const s = Math.sin(a);
          pos.push(c * rIn, 0, s * rIn, c * rOut, 0, s * rOut);
          uv.push(0.5 + (c * rIn) / (rOut * 2), 0.5 - (s * rIn) / (rOut * 2));
          uv.push(0.5 + (c * rOut) / (rOut * 2), 0.5 - (s * rOut) / (rOut * 2));
        }
        for (let i = 0; i < n; i++) {
          const a = base + i * 2;
          const b = a + 2;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };

    // Extend outer sandstone inlay right to ap.r - 0.04 so zero dark gap appears beside the circular curb
    const outerInlay = new THREE.Mesh(buildRimRingBand(ap.r - 0.56, ap.r - 0.04), sandstonePlazaMat);
    outerInlay.position.set(ap.x, y + 0.106, ap.z);
    outerInlay.receiveShadow = true;
    group.add(outerInlay);

    const outerFillet = new THREE.Mesh(buildRimRingBand(ap.r - 0.63, ap.r - 0.56), basaltFilletMat);
    outerFillet.position.set(ap.x, y + 0.107, ap.z);
    outerFillet.receiveShadow = true;
    group.add(outerFillet);

    // Hand-cut granite coping stones strictly behind the curved corner returns (zero mouth overhang)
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
        if (
          minDistToOtherRoad(-1, bx, bz) >= 3.95 &&
          minDistToOtherRoad(-1, bx - tanX * 0.32, bz - tanZ * 0.32) >= 3.85 &&
          minDistToOtherRoad(-1, bx + tanX * 0.32, bz + tanZ * 0.32) >= 3.85
        ) {
          const m = new THREE.Matrix4();
          const q = new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(0, 1, 0),
            -blkAng + Math.PI / 2,
          );
          m.compose(
            new THREE.Vector3(bx, apronTopY + 0.044, bz),
            q,
            new THREE.Vector3(1, 0.96 + ((si % 3) - 1) * 0.04, 1),
          );
          curbBlockTransforms.push(m);
        }
      }
    }
    if (isSpawnPlaza && curbBlockTransforms.length > 0) {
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

  // ---- Pass 2: Precompute Dense Centerlines & Elevations for Every Chain ----
  interface ChainSample {
    dist: number;
    t: number;
    centerX: number;
    centerZ: number;
    tanX: number;
    tanZ: number;
    dirX: number;
    dirZ: number;
    halfW: number;
    lx: number;
    lz: number;
    rxp: number;
    rzp: number;
    deckY: number;
    crownLift: number;
    inPond: boolean;
    pinnedY: boolean;
  }

  const evalChainAt = (chainIdx: number, dist: number): ChainSample => {
    const { wi, curve, len } = preparedChains[chainIdx];
    const t = THREE.MathUtils.clamp(dist / Math.max(1e-4, len), 0, 1);
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const tLen = Math.hypot(tan.x, tan.z) || 1;
    const tanX = tan.x / tLen;
    const tanZ = tan.z / tLen;
    const dirX = -tanZ;
    const dirZ = tanX;
    const isPumdikotSpur = wi.id === 1;
    const halfW = isPumdikotSpur
      ? THREE.MathUtils.lerp(2.4, 3.22, THREE.MathUtils.smoothstep(t, 0.35, 1.0))
      : 2.4;
    const lx = p.x - dirX * halfW;
    const lz = p.z - dirZ * halfW;
    const rxp = p.x + dirX * halfW;
    const rzp = p.z + dirZ * halfW;

    const midW = halfW * 0.5;
    const lmx = p.x - dirX * midW;
    const lmz = p.z - dirZ * midW;
    const rmx = p.x + dirX * midW;
    const rmz = p.z + dirZ * midW;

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
    let crownLift = isPumdikotSpur ? 0.0 : 0.028;
    let pinnedY = false;

    for (let ai = 0; ai < aprons.length; ai++) {
      const ap = aprons[ai];
      const distAp = Math.hypot(p.x - ap.x, p.z - ap.z);
      if (distAp < ap.r + 5.2) {
        const rampBlend = THREE.MathUtils.smoothstep(distAp, ap.r - 0.04, ap.r + 5.2);
        deckY = THREE.MathUtils.lerp(ap.y + 0.1005, deckY, rampBlend);
        crownLift *= rampBlend;
        if (rampBlend < 0.08) pinnedY = true;
      }
    }

    const inPond = isInLumbiniSurroundingPond(p.x, p.z) || isOnLumbiniSacredBridge(p.x, p.z);
    if (inPond) {
      deckY = -0.55;
      pinnedY = true;
    }

    if (isPumdikotSpur) {
      const gateBlend = THREE.MathUtils.smoothstep(t, 0.25, 1.0);
      deckY = THREE.MathUtils.lerp(deckY, 0.031, gateBlend);
      pinnedY = true;
    }

    if (wi.startGate && dist < 5.5) {
      const b = 1 - THREE.MathUtils.smoothstep(dist, 0.0, 5.5);
      deckY = THREE.MathUtils.lerp(deckY, wi.startGate.deckY, b);
      crownLift *= 1 - b;
      if (b > 0.85) pinnedY = true;
    }
    if (wi.endGate && len - dist < 5.5) {
      const b = 1 - THREE.MathUtils.smoothstep(len - dist, 0.0, 5.5);
      deckY = THREE.MathUtils.lerp(deckY, wi.endGate.deckY, b);
      crownLift *= 1 - b;
      if (b > 0.85) pinnedY = true;
    }

    if (
      p.x >= BRIDGE_BOUNDS.minX - 8.2 &&
      p.x <= BRIDGE_BOUNDS.minX - 3.0 &&
      Math.abs(p.z - BRIDGE_BOUNDS.centerZ) <= 4.5
    ) {
      const ramp = THREE.MathUtils.smoothstep(
        p.x,
        BRIDGE_BOUNDS.minX - 8.2,
        BRIDGE_WEST_STEP_FRONT_X - 0.55,
      );
      deckY = THREE.MathUtils.lerp(deckY, BRIDGE_WEST_LANDING_Y, ramp);
      crownLift *= 1 - ramp;
      if (ramp > 0.85) pinnedY = true;
    } else if (
      p.x >= BRIDGE_BOUNDS.maxX + 1.75 &&
      p.x <= BRIDGE_BOUNDS.maxX + 5.4 &&
      Math.abs(p.z - BRIDGE_BOUNDS.centerZ) <= 4.5
    ) {
      const ramp = 1 - THREE.MathUtils.smoothstep(p.x, BRIDGE_BOUNDS.maxX + 1.88, BRIDGE_BOUNDS.maxX + 5.4);
      deckY = THREE.MathUtils.lerp(deckY, BRIDGE_BOUNDS.deckY + 0.010, ramp);
      crownLift *= 1 - ramp;
      if (ramp > 0.90) pinnedY = true;
    }

    return {
      dist,
      t,
      centerX: p.x,
      centerZ: p.z,
      tanX,
      tanZ,
      dirX,
      dirZ,
      halfW,
      lx,
      lz,
      rxp,
      rzp,
      deckY,
      crownLift,
      inPond,
      pinnedY,
    };
  };

  const denseChains: ChainSample[][] = preparedChains.map(({ len }, chainIdx) => {
    if (len < 1.5) return [];
    const steps = Math.max(32, Math.min(1200, Math.ceil(len * 2.0)));
    const arr: ChainSample[] = [];
    for (let i = 0; i <= steps; i++) {
      arr.push(evalChainAt(chainIdx, (i / steps) * len));
    }
    for (let pass = 0; pass < 2; pass++) {
      const copy = arr.map((r) => r.deckY);
      for (let i = 1; i < arr.length - 1; i++) {
        if (arr[i].pinnedY) continue;
        arr[i].deckY = copy[i - 1] * 0.22 + copy[i] * 0.56 + copy[i + 1] * 0.22;
      }
    }
    if (terrainMesh) {
      for (let i = 0; i < arr.length; i++) {
        const r = arr[i];
        if (r.inPond || r.pinnedY) continue;
        const tMax = Math.max(
          sampleTerrainMeshHeight(terrainMesh, r.lx, r.lz),
          sampleTerrainMeshHeight(terrainMesh, r.centerX, r.centerZ),
          sampleTerrainMeshHeight(terrainMesh, r.rxp, r.rzp),
        );
        if (r.deckY < tMax + 0.018) r.deckY = tMax + 0.018;
      }
    }
    return arr;
  });

  const sampleSmoothAtDist = (chainIdx: number, dist: number): ChainSample => {
    const arr = denseChains[chainIdx];
    const len = preparedChains[chainIdx].len;
    const clampedD = THREE.MathUtils.clamp(dist, 0, len);
    const exact = evalChainAt(chainIdx, clampedD);
    if (arr.length >= 2 && len > 1e-4) {
      const fIdx = (clampedD / len) * (arr.length - 1);
      const i0 = Math.max(0, Math.min(arr.length - 2, Math.floor(fIdx)));
      const frac = fIdx - i0;
      exact.deckY = THREE.MathUtils.lerp(arr[i0].deckY, arr[i0 + 1].deckY, frac);
    }
    return exact;
  };

  // ---- Pass 3: Exact Geometric Resolution of All T/Y Junctions (Trunk <-> Branch) ----
  interface JunctionCornerPlan {
    sideOnTrunk: -1 | 1;
    sideOnBranch: -1 | 1;
    sTrunkStop: number;
    uBranchStart: number;
    trunkPt: ChainSample;
    branchPt: ChainSample;
    ctrlIx: number;
    ctrlIz: number;
  }

  interface JunctionPlan {
    trunkIdx: number;
    branchIdx: number;
    branchAtStart: boolean;
    sTrunkCenter: number;
    faceSideOnTrunk: -1 | 1;
    trunkThroatStart: number;
    trunkThroatEnd: number;
    uBranchMouth: number;
    backCorner: JunctionCornerPlan;
    fwdCorner: JunctionCornerPlan;
  }

  const junctionSpecs: Array<{ trunkOrigId: number; branchOrigId: number; branchAtStart: boolean }> = [
    { trunkOrigId: 0, branchOrigId: 1, branchAtStart: true }, // Pumdikot Gate (-50, -17.5)
    { trunkOrigId: 2, branchOrigId: 6, branchAtStart: false }, // Mid-Valley Y-Junction (58, 115)
    { trunkOrigId: 7, branchOrigId: 11, branchAtStart: true }, // Janaki East Junction (-46.5, 128.5)
    { trunkOrigId: 0, branchOrigId: 9, branchAtStart: true }, // Lumbini SE Park Corridor (-205, 178.5)
    { trunkOrigId: 0, branchOrigId: 9, branchAtStart: false }, // Lumbini NE Park Corridor (-205, 20.43)
    { trunkOrigId: 0, branchOrigId: 10, branchAtStart: true }, // Janaki South / Pashupati Y-Junction (-92, 168)
    { trunkOrigId: 0, branchOrigId: 13, branchAtStart: true }, // Boudha North Junction (-308, 178.5)
    { trunkOrigId: 12, branchOrigId: 14, branchAtStart: true }, // Boudha E/S Y-Junction (-212, 301)
  ];

  const intersect2DEdges = (
    ptsA: Array<{ x: number; z: number; d: number }>,
    ptsB: Array<{ x: number; z: number; d: number }>,
  ): { x: number; z: number; dA: number; dB: number } | null => {
    let best: { x: number; z: number; dA: number; dB: number; score: number } | null = null;
    for (let i = 0; i < ptsA.length - 1; i++) {
      const a0 = ptsA[i], a1 = ptsA[i + 1];
      const ax = a1.x - a0.x, az = a1.z - a0.z;
      for (let j = 0; j < ptsB.length - 1; j++) {
        const b0 = ptsB[j], b1 = ptsB[j + 1];
        const bx = b1.x - b0.x, bz = b1.z - b0.z;
        const denom = ax * bz - az * bx;
        if (Math.abs(denom) < 1e-6) continue;
        const dx = b0.x - a0.x, dz = b0.z - a0.z;
        const t = (dx * bz - dz * bx) / denom;
        const u = (dx * az - dz * ax) / denom;
        if (t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02) {
          const tc = THREE.MathUtils.clamp(t, 0, 1);
          const uc = THREE.MathUtils.clamp(u, 0, 1);
          const dA = THREE.MathUtils.lerp(a0.d, a1.d, tc);
          const dB = THREE.MathUtils.lerp(b0.d, b1.d, uc);
          const score = dB;
          if (!best || score < best.score) {
            best = {
              x: a0.x + ax * tc,
              z: a0.z + az * tc,
              dA,
              dB,
              score,
            };
          }
        }
      }
    }
    return best ? { x: best.x, z: best.z, dA: best.dA, dB: best.dB } : null;
  };

  const junctionPlans: JunctionPlan[] = [];
  const trunkOpenSpans = new Map<number, Array<{ s0: number; s1: number; side: -1 | 1 }>>();
  const branchClipBounds = new Map<number, { startU: number; endU: number }>();

  for (const js of junctionSpecs) {
    const trunkIdx = indexByOrigId.get(js.trunkOrigId);
    const branchIdx = indexByOrigId.get(js.branchOrigId);
    if (trunkIdx === undefined || branchIdx === undefined) continue;

    const trunkArr = denseChains[trunkIdx];
    const branchLen = preparedChains[branchIdx].len;
    const endSample = evalChainAt(branchIdx, js.branchAtStart ? 0 : branchLen);

    let sCenter = 0;
    let bestD2 = Infinity;
    for (let k = 0; k < trunkArr.length; k++) {
      const dx = trunkArr[k].centerX - endSample.centerX;
      const dz = trunkArr[k].centerZ - endSample.centerZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        sCenter = trunkArr[k].dist;
      }
    }
    const trunkCenterSample = sampleSmoothAtDist(trunkIdx, sCenter);
    const probeDist = Math.min(3.5, branchLen * 0.6);
    const branchOutSample = sampleSmoothAtDist(
      branchIdx,
      js.branchAtStart ? probeDist : branchLen - probeDist,
    );
    const outVecX = branchOutSample.centerX - trunkCenterSample.centerX;
    const outVecZ = branchOutSample.centerZ - trunkCenterSample.centerZ;
    const faceSideOnTrunk: -1 | 1 =
      outVecX * trunkCenterSample.dirX + outVecZ * trunkCenterSample.dirZ >= 0 ? 1 : -1;

    const trunkWin: Array<{ x: number; z: number; d: number }> = [];
    const sMin = Math.max(0.4, sCenter - 9.5);
    const sMax = Math.min(preparedChains[trunkIdx].len - 0.4, sCenter + 9.5);
    for (let s = sMin; s <= sMax; s += 0.25) {
      const sp = sampleSmoothAtDist(trunkIdx, s);
      trunkWin.push({
        x: sp.centerX + sp.dirX * faceSideOnTrunk * sp.halfW,
        z: sp.centerZ + sp.dirZ * faceSideOnTrunk * sp.halfW,
        d: s,
      });
    }

    const branchMaxSearch = Math.min(branchLen - 0.3, 9.5);
    const makeBranchEdgePts = (bSide: -1 | 1) => {
      const pts: Array<{ x: number; z: number; d: number }> = [];
      for (let w = 0; w <= branchMaxSearch; w += 0.22) {
        const u = js.branchAtStart ? w : branchLen - w;
        const sp = sampleSmoothAtDist(branchIdx, u);
        pts.push({
          x: sp.centerX + sp.dirX * bSide * sp.halfW,
          z: sp.centerZ + sp.dirZ * bSide * sp.halfW,
          d: w,
        });
      }
      return pts;
    };

    const branchLeftPts = makeBranchEdgePts(-1);
    const branchRightPts = makeBranchEdgePts(1);

    const backBranchSide: -1 | 1 =
      -(branchOutSample.dirX * trunkCenterSample.tanX + branchOutSample.dirZ * trunkCenterSample.tanZ) < 0
        ? -1
        : 1;
    const fwdBranchSide: -1 | 1 = (-backBranchSide) as -1 | 1;

    const buildCornerPlan = (isForwardCorner: boolean, bSide: -1 | 1): JunctionCornerPlan => {
      const edgePts = bSide === -1 ? branchLeftPts : branchRightPts;
      const trunkHalfWin = trunkWin.filter((pt) =>
        isForwardCorner ? pt.d >= sCenter - 2.0 : pt.d <= sCenter + 2.0,
      );
      const hit = intersect2DEdges(trunkHalfWin, edgePts);

      const isShortSpur = branchLen < 8.0;
      const desiredSetback = isShortSpur ? 1.15 : 2.15;

      let sHit = sCenter + (isForwardCorner ? 2.4 : -2.4);
      let uHitFromEnd = 2.4;
      let hitX = trunkCenterSample.centerX;
      let hitZ = trunkCenterSample.centerZ;

      if (hit) {
        sHit = hit.dA;
        uHitFromEnd = hit.dB;
        hitX = hit.x;
        hitZ = hit.z;
      } else {
        let minD2 = Infinity;
        for (const tp of trunkHalfWin) {
          for (const bp of edgePts) {
            const d2 = (tp.x - bp.x) ** 2 + (tp.z - bp.z) ** 2;
            if (d2 < minD2) {
              minD2 = d2;
              sHit = tp.d;
              uHitFromEnd = bp.d;
              hitX = (tp.x + bp.x) * 0.5;
              hitZ = (tp.z + bp.z) * 0.5;
            }
          }
        }
      }

      const maxBranchStop = Math.max(0.6, branchLen - (isShortSpur ? 0.55 : 2.2));
      const uFromEndStop = Math.min(maxBranchStop, Math.max(uHitFromEnd + desiredSetback, 2.7));
      const actualSetback = Math.max(0.75, uFromEndStop - uHitFromEnd);

      const sStop = isForwardCorner
        ? Math.min(preparedChains[trunkIdx].len - 0.5, sHit + actualSetback)
        : Math.max(0.5, sHit - actualSetback);

      const uBranchDist = js.branchAtStart ? uFromEndStop : branchLen - uFromEndStop;
      const trunkPt = sampleSmoothAtDist(trunkIdx, sStop);
      const branchPt = sampleSmoothAtDist(branchIdx, uBranchDist);

      const awayTrunkX = isForwardCorner ? -trunkPt.tanX : trunkPt.tanX;
      const awayTrunkZ = isForwardCorner ? -trunkPt.tanZ : trunkPt.tanZ;
      const intoBranchX = js.branchAtStart ? -branchPt.tanX : branchPt.tanX;
      const intoBranchZ = js.branchAtStart ? -branchPt.tanZ : branchPt.tanZ;

      const tEdgeX = trunkPt.centerX + trunkPt.dirX * faceSideOnTrunk * trunkPt.halfW;
      const tEdgeZ = trunkPt.centerZ + trunkPt.dirZ * faceSideOnTrunk * trunkPt.halfW;
      const bEdgeX = branchPt.centerX + branchPt.dirX * bSide * branchPt.halfW;
      const bEdgeZ = branchPt.centerZ + branchPt.dirZ * bSide * branchPt.halfW;

      let ctrlIx = hitX;
      let ctrlIz = hitZ;
      const det = awayTrunkX * -intoBranchZ - awayTrunkZ * -intoBranchX;
      if (Math.abs(det) > 0.14) {
        const dxI = bEdgeX - tEdgeX;
        const dzI = bEdgeZ - tEdgeZ;
        const tP = (dxI * -intoBranchZ - dzI * -intoBranchX) / det;
        const sP = (awayTrunkX * dzI - awayTrunkZ * dxI) / det;
        if (tP > 0.25 && tP < 5.5 && sP > 0.25 && sP < 5.5) {
          ctrlIx = tEdgeX + awayTrunkX * tP;
          ctrlIz = tEdgeZ + awayTrunkZ * tP;
        }
      }

      return {
        sideOnTrunk: faceSideOnTrunk,
        sideOnBranch: bSide,
        sTrunkStop: sStop,
        uBranchStart: uBranchDist,
        trunkPt,
        branchPt,
        ctrlIx,
        ctrlIz,
      };
    };

    const backCorner = buildCornerPlan(false, backBranchSide);
    const fwdCorner = buildCornerPlan(true, fwdBranchSide);

    const uMouth = js.branchAtStart
      ? Math.max(backCorner.uBranchStart, fwdCorner.uBranchStart)
      : Math.min(backCorner.uBranchStart, fwdCorner.uBranchStart);

    const existingSpans = trunkOpenSpans.get(trunkIdx) ?? [];
    existingSpans.push({
      s0: Math.min(backCorner.sTrunkStop, fwdCorner.sTrunkStop),
      s1: Math.max(backCorner.sTrunkStop, fwdCorner.sTrunkStop),
      side: faceSideOnTrunk,
    });
    trunkOpenSpans.set(trunkIdx, existingSpans);

    const curClip = branchClipBounds.get(branchIdx) ?? { startU: 0, endU: branchLen };
    if (js.branchAtStart) curClip.startU = Math.max(curClip.startU, uMouth);
    else curClip.endU = Math.min(curClip.endU, uMouth);
    branchClipBounds.set(branchIdx, curClip);

    junctionPlans.push({
      trunkIdx,
      branchIdx,
      branchAtStart: js.branchAtStart,
      sTrunkCenter: sCenter,
      faceSideOnTrunk,
      trunkThroatStart: Math.min(backCorner.sTrunkStop, fwdCorner.sTrunkStop),
      trunkThroatEnd: Math.max(backCorner.sTrunkStop, fwdCorner.sTrunkStop),
      uBranchMouth: uMouth,
      backCorner,
      fwdCorner,
    });
  }

  // ---- Pass 4: Determine Crosswalks, Yellow Dash Intervals, Curbs & Build Every Chain Ribbon ----
  const hardwareSamples: RoadHardwareSample[] = [];
  const crosswalkPlacements: RoadCrosswalkPlacement[] = [];
  const addCrosswalkUnique = (cw: RoadCrosswalkPlacement) => {
    for (let k = 0; k < crosswalkPlacements.length; k++) {
      const existing = crosswalkPlacements[k];
      if (Math.hypot(existing.x - cw.x, existing.z - cw.z) < 9.5) return;
    }
    crosswalkPlacements.push(cw);
  };

  const chainCrosswalks: Array<Array<{ dist: number; withStopBar: boolean; approachDir: 1 | -1 }>> = preparedChains.map(
    ({ wi, len }, chainIdx) => {
      const list: Array<{ dist: number; withStopBar: boolean; approachDir: 1 | -1 }> = [];
      if (len < 12) return list;

      const clip = branchClipBounds.get(chainIdx) ?? { startU: 0, endU: len };
      const usableStart = clip.startU;
      const usableEnd = clip.endU;
      if (usableEnd - usableStart < 8.0) return list;

      if (wi.startSpawnPlaza) {
        list.push({ dist: Math.min(usableEnd - 2.0, usableStart + 2.8), withStopBar: false, approachDir: -1 });
      }
      if (wi.endSpawnPlaza) {
        list.push({ dist: Math.max(usableStart + 2.0, usableEnd - 2.8), withStopBar: false, approachDir: 1 });
      }
      if (wi.startGate && usableEnd - usableStart > 14.0) {
        list.push({ dist: usableStart + 3.2, withStopBar: true, approachDir: -1 });
      }
      if (wi.endGate && usableEnd - usableStart > 14.0) {
        list.push({ dist: usableEnd - 3.2, withStopBar: true, approachDir: 1 });
      }
      for (const jp of junctionPlans) {
        if (jp.branchIdx === chainIdx && usableEnd - usableStart > 16.0) {
          const dCw = jp.branchAtStart ? jp.uBranchMouth + 4.2 : jp.uBranchMouth - 4.2;
          if (dCw > usableStart + 1.5 && dCw < usableEnd - 1.5) {
            list.push({ dist: dCw, withStopBar: true, approachDir: jp.branchAtStart ? -1 : 1 });
          }
        }
      }
      return list;
    },
  );

  for (let chainIdx = 0; chainIdx < preparedChains.length; chainIdx++) {
    for (const cwSpec of chainCrosswalks[chainIdx]) {
      const sPrev = sampleSmoothAtDist(chainIdx, Math.max(0, cwSpec.dist - 0.5));
      const sCur = sampleSmoothAtDist(chainIdx, cwSpec.dist);
      const sNext = sampleSmoothAtDist(
        chainIdx,
        Math.min(preparedChains[chainIdx].len, cwSpec.dist + 0.5),
      );
      if (sCur.inPond) continue;
      const tanY = (sNext.deckY - sPrev.deckY) / Math.max(0.1, sNext.dist - sPrev.dist);

      // Conforming stop bar paint: placed on the approaching side of the crosswalk
      // (1.90m center-to-center = 0.86m clear gap past zebra bars), spanning cleanly from
      // the centerline (0.08m) flush to the inner edge of the white shoulder line (halfW - 0.515m).
      let stopBar: RoadCrosswalkPlacement['stopBar'];
      if (cwSpec.withStopBar) {
        const dBar = cwSpec.dist - cwSpec.approachDir * 1.90;
        const barCrownAt = (sp: ChainSample, d: number): number => {
          let onJunction = false;
          for (const jp of junctionPlans) {
            if (jp.trunkIdx === chainIdx && d >= jp.trunkThroatStart - 1.2 && d <= jp.trunkThroatEnd + 1.2) {
              onJunction = true;
              break;
            }
            if (
              jp.branchIdx === chainIdx &&
              ((jp.branchAtStart && d <= jp.uBranchMouth + 1.2) ||
                (!jp.branchAtStart && d >= jp.uBranchMouth - 1.2))
            ) {
              onJunction = true;
              break;
            }
          }
          if (onJunction) return 0.0;
          let lift = sp.crownLift;
          const otherD = minDistToOtherRoad(chainIdx, sp.centerX, sp.centerZ);
          if (otherD < 5.2) lift *= THREE.MathUtils.smoothstep(otherD, 1.8, 5.2);
          return lift;
        };
        const sBar = sampleSmoothAtDist(
          chainIdx,
          THREE.MathUtils.clamp(dBar, 0, preparedChains[chainIdx].len),
        );
        const halfW = sBar.halfW;
        const laneIn = cwSpec.approachDir * 0.08;
        const laneOut = cwSpec.approachDir * Math.max(0.6, halfW - 0.515);
        // Always sort cross ascending so triangle winding stays +Y (upward).
        const innerOff = Math.min(laneIn, laneOut);
        const outerOff = Math.max(laneIn, laneOut);
        const cross: number[] = [];
        const u: number[] = [];
        for (let c = 0; c < 5; c++) {
          const f = c / 4;
          const off = innerOff + (outerOff - innerOff) * f;
          cross.push(THREE.MathUtils.clamp(off / halfW, -0.94, 0.94));
          u.push(f);
        }
        const rows: NonNullable<RoadCrosswalkPlacement['stopBar']>['rows'] = [];
        let barValid = dBar > 0.5 && dBar < preparedChains[chainIdx].len - 0.5;
        for (const ds of [-0.16, 0.16]) {
          const sp = sampleSmoothAtDist(
            chainIdx,
            THREE.MathUtils.clamp(dBar + ds, 0, preparedChains[chainIdx].len),
          );
          const inBridgeZone =
            sp.centerX > BRIDGE_BOUNDS.minX - 3.12 &&
            sp.centerX < BRIDGE_BOUNDS.maxX + 1.84 &&
            Math.abs(sp.centerZ - BRIDGE_BOUNDS.centerZ) <= 4.5;
          if (sp.inPond || inBridgeZone) barValid = false;
          rows.push({
            x: sBar.centerX + sBar.tanX * ds,
            y: sp.deckY,
            z: sBar.centerZ + sBar.tanZ * ds,
            dirX: sBar.dirX,
            dirZ: sBar.dirZ,
            crownLift: barCrownAt(sp, dBar + ds),
          });
        }
        if (barValid) stopBar = { halfW, cross, u, rows };
      }

      addCrosswalkUnique({
        x: sCur.centerX,
        z: sCur.centerZ,
        y: sCur.deckY,
        tanX: sCur.tanX,
        tanY,
        tanZ: sCur.tanZ,
        dirX: sCur.dirX,
        dirZ: sCur.dirZ,
        width: sCur.halfW * 2,
        crownLift: sCur.crownLift,
        withStopBar: cwSpec.withStopBar,
        stopBar,
      });
    }
  }

  // Emit flush dressed-granite threshold header beam across gated road termini
  const emitGraniteThresholdSlab = (
    cx: number,
    cz: number,
    tanX: number,
    tanZ: number,
    deckY: number,
    halfW: number,
  ) => {
    const yaw = Math.atan2(tanX, tanZ);
    const holder = new THREE.Group();
    holder.position.set(cx, deckY, cz);
    holder.rotation.y = yaw;

    const totalW = halfW * 2 + 0.58;
    // Deeply grounded footing slab so zero floating edge shows on sloped precinct approaches
    const footing = new THREE.Mesh(new THREE.BoxGeometry(totalW, 0.42, 0.36), curbMat);
    footing.position.y = -0.206;
    footing.receiveShadow = true;
    footing.castShadow = true;
    footing.userData.nonCollidable = true;
    holder.add(footing);

    // Segmented dressed granite header capping stones
    const segCount = Math.max(4, Math.round(totalW / 0.85));
    const segW = totalW / segCount;
    for (let si = 0; si < segCount; si++) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(segW - 0.018, 0.036, 0.30), curbMat);
      cap.position.set(-totalW * 0.5 + (si + 0.5) * segW, -0.004, 0);
      cap.receiveShadow = true;
      cap.userData.nonCollidable = true;
      holder.add(cap);
    }

    // Dark recessed neoprene expansion seal strip flush at the asphalt edge
    const sealMat = new THREE.MeshStandardMaterial({
      color: 0x181a1f,
      roughness: 0.92,
      metalness: 0.05,
    });
    const seal = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.04, 0.022, 0.048), sealMat);
    seal.position.set(0, 0.005, -0.155);
    seal.userData.nonCollidable = true;
    holder.add(seal);

    // Twin chamfered granite cheek end-stops capping left/right road curb terminations
    for (const s of [-1, 1]) {
      const endStop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.42), curbMat);
      endStop.position.set(s * (halfW + 0.14), 0.045, 0);
      endStop.castShadow = true;
      endStop.receiveShadow = true;
      endStop.userData.nonCollidable = true;
      holder.add(endStop);
    }

    group.add(holder);
  };

  // Emit flush Spawn Plaza corner curb return fillets + asphalt fan wedges
  const buildSpawnPlazaCornerReturns = (
    chainIdx: number,
    atStart: boolean,
    ap: (typeof aprons)[number],
  ) => {
    const len = preparedChains[chainIdx].len;
    const sEdge = atStart ? 0.0 : len;
    const sStartCurb = atStart ? Math.min(len * 0.4, 1.55) : Math.max(len * 0.6, len - 1.55);
    const spEdge = sampleSmoothAtDist(chainIdx, sEdge);
    const spJoin = sampleSmoothAtDist(chainIdx, sStartCurb);
    const apronTopY = ap.y + 0.10;
    const radAngle = Math.atan2(spEdge.centerZ - ap.z, spEdge.centerX - ap.x);
    const curbInnerR = ap.r - 0.06;

    for (const side of [-1, 1] as const) {
      const outX = spJoin.dirX * side;
      const outZ = spJoin.dirZ * side;
      const bEdgeX = spJoin.centerX + outX * spJoin.halfW;
      const bEdgeZ = spJoin.centerZ + outZ * spJoin.halfW;

      const angStep = (side * (atStart ? 1 : -1)) * 0.015;
      let prevA = radAngle;
      let bestAng = radAngle;
      for (let step = 1; step <= 50; step++) {
        const testA = radAngle + step * angStep;
        const pxT = ap.x + Math.cos(testA) * ap.r;
        const pzT = ap.z + Math.sin(testA) * ap.r;
        const roadD = minDistToOtherRoad(-1, pxT, pzT);
        if (roadD >= SPAWN_PLAZA_CURB_OPEN_HALF_DIST) {
          let lo = testA;
          let hi = prevA;
          for (let bi = 0; bi < 10; bi++) {
            const mid = (lo + hi) * 0.5;
            const dMid = minDistToOtherRoad(-1, ap.x + Math.cos(mid) * ap.r, ap.z + Math.sin(mid) * ap.r);
            if (dMid < SPAWN_PLAZA_CURB_OPEN_HALF_DIST) hi = mid;
            else lo = mid;
          }
          bestAng = lo;
          break;
        }
        prevA = testA;
      }

      const px = ap.x + Math.cos(bestAng) * curbInnerR;
      const pz = ap.z + Math.sin(bestAng) * curbInnerR;
      const pOutX = Math.cos(bestAng);
      const pOutZ = Math.sin(bestAng);

      // Control point = intersection of the plaza-rim tangent at P (heading into the mouth) with the
      // road-edge tangent at B, so the corner return is a true rounded arc (G1 at both ends) instead
      // of a near-straight bar along the chord.
      let ctrlX = spEdge.centerX + outX * (spEdge.halfW + 0.55);
      let ctrlZ = spEdge.centerZ + outZ * (spEdge.halfW + 0.55);
      {
        const dAng = Math.atan2(Math.sin(radAngle - bestAng), Math.cos(radAngle - bestAng));
        const rimSgn = dAng >= 0 ? 1 : -1;
        const rimTx = rimSgn * -Math.sin(bestAng);
        const rimTz = rimSgn * Math.cos(bestAng);
        const spAhead = sampleSmoothAtDist(
          chainIdx,
          THREE.MathUtils.clamp(atStart ? sStartCurb + 0.4 : sStartCurb - 0.4, 0, len),
        );
        const b2X = spAhead.centerX + spAhead.dirX * side * spAhead.halfW;
        const b2Z = spAhead.centerZ + spAhead.dirZ * side * spAhead.halfW;
        let roadTx = b2X - bEdgeX;
        let roadTz = b2Z - bEdgeZ;
        const roadTLen = Math.hypot(roadTx, roadTz);
        if (roadTLen > 1e-4) {
          roadTx /= roadTLen;
          roadTz /= roadTLen;
          const denom = rimTx * roadTz - rimTz * roadTx;
          if (Math.abs(denom) > 0.08) {
            const uHit = ((bEdgeX - px) * roadTz - (bEdgeZ - pz) * roadTx) / denom;
            if (uHit > 0.05 && uHit < 14) {
              ctrlX = px + rimTx * uHit;
              ctrlZ = pz + rimTz * uHit;
            }
          }
        }
      }
      // The straight road ribbon keeps its crowned 7-vertex cross-section right up to the plaza rim,
      // but its edge strip is mark-gated inside the mouth (skipLeft/skipRight). Measure the ribbon's
      // actual rendered surface height so the corner-return fan, gutter & white edge line always sit
      // proud of it — otherwise the crown buries the fan mid-arc and the edge line breaks.
      const ribbonSurfaceY = (x: number, z: number, sDist: number) => {
        const sp = sampleSmoothAtDist(chainIdx, THREE.MathUtils.clamp(sDist, 0.05, len - 0.05));
        const lat = (x - sp.centerX) * sp.dirX + (z - sp.centerZ) * sp.dirZ;
        const cf = THREE.MathUtils.clamp(lat / sp.halfW, -1, 1);
        let crown = sp.crownLift;
        const otherD = minDistToOtherRoad(chainIdx, sp.centerX, sp.centerZ);
        if (otherD < 5.2) crown *= THREE.MathUtils.smoothstep(otherD, 1.8, 5.2);
        return sp.deckY + crown * Math.max(0, 1 - cf * cf);
      };
      const segs = 10;
      const arcPts: Array<{
        ix: number;
        iz: number;
        ox: number;
        oz: number;
        innerBaseY: number;
        deckY: number;
        topY: number;
        botY: number;
        v: number;
        fanY: number;
        fanYIn: number;
      }> = [];
      const rawArc: Array<{ ix: number; iz: number; ux: number; uz: number; u: number; arcLen: number }> = [];
      let arcLen = 0;
      let prevIx = px;
      let prevIz = pz;
      for (let k = 0; k <= segs; k++) {
        const u = k / segs;
        const omt = 1 - u;
        const ix = omt * omt * px + 2 * omt * u * ctrlX + u * u * bEdgeX;
        const iz = omt * omt * pz + 2 * omt * u * ctrlZ + u * u * bEdgeZ;
        if (k > 0) arcLen += Math.hypot(ix - prevIx, iz - prevIz);
        prevIx = ix;
        prevIz = iz;
        const nX = THREE.MathUtils.lerp(pOutX, outX, u);
        const nZ = THREE.MathUtils.lerp(pOutZ, outZ, u);
        const nL = Math.hypot(nX, nZ) || 1;
        rawArc.push({ ix, iz, ux: nX / nL, uz: nZ / nL, u, arcLen });
      }
      const arcTotalLen = Math.max(1e-4, arcLen);
      for (let k = 0; k <= segs; k++) {
        const { ix, iz, ux, uz, u, arcLen: sHere } = rawArc[k];
        const yD = THREE.MathUtils.lerp(apronTopY, spJoin.deckY, u);
        // Fan surface: proud of both the linear apron→join ramp and the ribbon's real crowned deck
        const sDist = THREE.MathUtils.lerp(sEdge, sStartCurb, sHere / arcTotalLen);
        const lift = k === 0 || k === segs ? 0.006 : 0.010;
        const baseY = THREE.MathUtils.lerp(apronTopY, spJoin.deckY, u);
        const fanY = Math.max(baseY, ribbonSurfaceY(ix, iz, sDist)) + lift;
        const fanYIn = Math.max(baseY, ribbonSurfaceY(ix - ux * 0.70, iz - uz * 0.70, sDist)) + lift;
        arcPts.push({
          ix: ix - ux * 0.02,
          iz: iz - uz * 0.02,
          ox: ix + ux * 0.28,
          oz: iz + uz * 0.28,
          innerBaseY: yD - 0.10,
          deckY: yD,
          topY: THREE.MathUtils.lerp(apronTopY + 0.072, spJoin.deckY + 0.072, u),
          botY: yD - 0.34,
          v: (sStartCurb + sHere) * 0.25,
          fanY,
          fanYIn,
        });
      }
      const t0x = arcPts[1].ix - arcPts[0].ix;
      const t0z = arcPts[1].iz - arcPts[0].iz;
      const o0x = arcPts[0].ox - arcPts[0].ix;
      const o0z = arcPts[0].oz - arcPts[0].iz;
      appendCurbRibbon(arcPts, t0z * o0x - t0x * o0z < 0, false, false);

      const rEdgePtX = spEdge.centerX + spEdge.dirX * side * spEdge.halfW;
      const rEdgePtZ = spEdge.centerZ + spEdge.dirZ * side * spEdge.halfW;
      const pivotX = (spEdge.centerX + spJoin.centerX) * 0.5 + spEdge.dirX * side * (spEdge.halfW - 0.9);
      const pivotZ = (spEdge.centerZ + spJoin.centerZ) * 0.5 + spEdge.dirZ * side * (spEdge.halfW - 0.9);
      const pvtIdx = juncVertCount;
      juncPositions.push(pivotX, spEdge.deckY - 0.002, pivotZ);
      juncUvs.push(pivotX * 0.25, pivotZ * 0.25);
      juncCrossAttr.push(0.2);
      juncDistAttr.push(0);
      juncHalfWAttr.push(2.4);
      juncMarkAttr.push(0, 0, 0);
      juncVertCount++;

      const ringVerts: number[] = [];
      let sDist = 0;
      for (let k = 0; k <= segs; k++) {
        const pt = arcPts[k];
        if (k > 0) sDist += Math.hypot(pt.ix - arcPts[k - 1].ix, pt.iz - arcPts[k - 1].iz);
        const oL = Math.hypot(pt.ox - pt.ix, pt.oz - pt.iz) || 1;
        const inX = -(pt.ox - pt.ix) / oL;
        const inZ = -(pt.oz - pt.iz) / oL;
        const shoulderW = 0.68;
        const mInX = pt.ix + inX * shoulderW;
        const mInZ = pt.iz + inZ * shoulderW;
        // Keep the corner-return fan & shoulder proud of the road ribbon's crowned deck (see arcPts)
        const yFlushIn = pt.fanYIn;
        const yFlush = pt.fanY;
        const base = juncVertCount;
        juncPositions.push(mInX, yFlushIn, mInZ);
        juncUvs.push(mInX * 0.25, mInZ * 0.25);
        juncCrossAttr.push(1.0 - shoulderW / 2.4);
        juncDistAttr.push(sDist);
        juncHalfWAttr.push(2.4);
        juncMarkAttr.push(1, 0, 1);

        juncPositions.push(pt.ix, yFlush, pt.iz);
        juncUvs.push(pt.ix * 0.25, pt.iz * 0.25);
        juncCrossAttr.push(1.0);
        juncDistAttr.push(sDist);
        juncHalfWAttr.push(2.4);
        juncMarkAttr.push(1, 0, 1);
        juncVertCount += 2;
        ringVerts.push(base);
      }
      for (let k = 0; k < segs; k++) {
        const r0 = ringVerts[k];
        const r1 = ringVerts[k + 1];
        pushUpJuncTri(r0, r0 + 1, r1);
        pushUpJuncTri(r0 + 1, r1 + 1, r1);
        pushUpJuncTri(pvtIdx, r0, r1);
      }
      const edgeIdx = juncVertCount;
      juncPositions.push(rEdgePtX, spEdge.deckY - 0.001, rEdgePtZ);
      juncUvs.push(rEdgePtX * 0.25, rEdgePtZ * 0.25);
      juncCrossAttr.push(0.5);
      juncDistAttr.push(0);
      juncHalfWAttr.push(2.4);
      juncMarkAttr.push(0, 0, 0);
      juncVertCount++;
      pushUpJuncTri(pvtIdx, edgeIdx, ringVerts[0]);
    }
  };

  for (let chainIdx = 0; chainIdx < preparedChains.length; chainIdx++) {
    const { wi, curve, len } = preparedChains[chainIdx];
    if (len < 1.5) continue;
    const uvScale = 0.25;
    const clip = branchClipBounds.get(chainIdx) ?? { startU: 0, endU: len };
    if (clip.endU - clip.startU < 0.8) continue;

    const openSpans = trunkOpenSpans.get(chainIdx) ?? [];
    const exactAnchors = new Set<number>([clip.startU, clip.endU]);
    for (const sp of openSpans) {
      if (sp.s0 > clip.startU + 0.03 && sp.s0 < clip.endU - 0.03) exactAnchors.add(sp.s0);
      if (sp.s1 > clip.startU + 0.03 && sp.s1 < clip.endU - 0.03) exactAnchors.add(sp.s1);
    }
    if (wi.startSpawnPlaza) {
      const sJoin = Math.min(clip.endU - 0.2, clip.startU + 1.55);
      if (sJoin > clip.startU + 0.03) exactAnchors.add(sJoin);
      buildSpawnPlazaCornerReturns(chainIdx, true, aprons[0]);
    }
    if (wi.endSpawnPlaza) {
      const sJoin = Math.max(clip.startU + 0.2, clip.endU - 1.55);
      if (sJoin < clip.endU - 0.03) exactAnchors.add(sJoin);
      buildSpawnPlazaCornerReturns(chainIdx, false, aprons[0]);
    }

    const anchorArr = Array.from(exactAnchors).sort((a, b) => a - b);
    const splitSet = new Set<number>(anchorArr);
    const stepCount = Math.max(24, Math.min(1100, Math.ceil((clip.endU - clip.startU) * 1.8)));
    for (let i = 1; i < stepCount; i++) {
      const dg = THREE.MathUtils.lerp(clip.startU, clip.endU, i / stepCount);
      // Never place a uniform grid step within 6cm of an exact boundary anchor so anchors are never dropped
      if (anchorArr.some((a) => Math.abs(dg - a) < 0.06)) continue;
      splitSet.add(dg);
    }
    if (wi.startGate && wi.startGate.withHeaderSlab) {
      const s0 = sampleSmoothAtDist(chainIdx, clip.startU);
      emitGraniteThresholdSlab(
        s0.centerX,
        s0.centerZ,
        s0.tanX,
        s0.tanZ,
        wi.startGate.deckY + 0.008,
        s0.halfW,
      );
    }
    if (wi.endGate && wi.endGate.withHeaderSlab) {
      const s1 = sampleSmoothAtDist(chainIdx, clip.endU);
      emitGraniteThresholdSlab(
        s1.centerX,
        s1.centerZ,
        s1.tanX,
        s1.tanZ,
        wi.endGate.deckY + 0.008,
        s1.halfW,
      );
    }

    const sortedDists = Array.from(splitSet)
      .sort((a, b) => a - b)
      .filter((d, idx, arr) => idx === 0 || exactAnchors.has(d) || d - arr[idx - 1] > 0.02);
    if (sortedDists.length < 2) continue;

    interface RingMeta {
      sample: ChainSample;
      renderDeckY: number;
      crownLift: number;
      hasLeftCurb: boolean;
      hasRightCurb: boolean;
      centerMark: number;
      skipLeft: boolean;
      skipRight: boolean;
      nearPlazaEdge: boolean;
      v: number;
    }

    const rings: RingMeta[] = [];
    for (let i = 0; i < sortedDists.length; i++) {
      const d = sortedDists[i];
      const sp = sampleSmoothAtDist(chainIdx, d);

      let skipLeft = false;
      let skipRight = false;
      for (const op of openSpans) {
        if (d > op.s0 + 0.01 && d < op.s1 - 0.01) {
          if (op.side === -1) skipLeft = true;
          else skipRight = true;
        }
      }
      if (wi.startSpawnPlaza && d < clip.startU + 1.54) {
        skipLeft = true;
        skipRight = true;
      }
      if (wi.endSpawnPlaza && d > clip.endU - 1.54) {
        skipLeft = true;
        skipRight = true;
      }
      if (wi.id === 1 && sp.centerZ <= -22.48) {
        skipLeft = true;
        skipRight = true;
      }
      const insideBridge =
        sp.centerX > BRIDGE_BOUNDS.minX - 3.12 &&
        sp.centerX < BRIDGE_BOUNDS.maxX + 1.84 &&
        Math.abs(sp.centerZ - BRIDGE_BOUNDS.centerZ) <= 4.5;
      if (insideBridge || sp.inPond) {
        skipLeft = true;
        skipRight = true;
      }

      let nearCw = false;
      for (const cw of crosswalkPlacements) {
        if (Math.hypot(sp.centerX - cw.x, sp.centerZ - cw.z) < 2.65) {
          nearCw = true;
          break;
        }
      }

      let nearJunc = false;
      for (const jp of junctionPlans) {
        if (jp.trunkIdx === chainIdx && d >= jp.trunkThroatStart - 1.2 && d <= jp.trunkThroatEnd + 1.2) {
          nearJunc = true;
          break;
        }
        if (
          jp.branchIdx === chainIdx &&
          ((jp.branchAtStart && d <= jp.uBranchMouth + 1.2) ||
            (!jp.branchAtStart && d >= jp.uBranchMouth - 1.2))
        ) {
          nearJunc = true;
          break;
        }
      }

      let crownLift = sp.crownLift;
      if (nearJunc) {
        crownLift = 0.0;
      } else {
        const otherD = minDistToOtherRoad(chainIdx, sp.centerX, sp.centerZ);
        if (otherD < 5.2) {
          crownLift *= THREE.MathUtils.smoothstep(otherD, 1.8, 5.2);
        }
      }

      const rawCenterOk =
        !sp.inPond &&
        !insideBridge &&
        !nearCw &&
        !nearJunc &&
        wi.id !== 1 &&
        d > clip.startU + 1.5 &&
        d < clip.endU - 1.5;

      const nearPlazaEdge = aprons.some((ap) => {
        const da = Math.hypot(sp.centerX - ap.x, sp.centerZ - ap.z);
        return da >= ap.r + 1.6 && da <= ap.r + 2.9;
      });

      rings.push({
        sample: sp,
        renderDeckY: sp.deckY,
        crownLift,
        hasLeftCurb: false,
        hasRightCurb: false,
        centerMark: rawCenterOk ? 1.0 : 0.0,
        skipLeft,
        skipRight,
        nearPlazaEdge,
        v: d * uvScale,
      });
    }

    // Integer-Dash Phase Locking for Yellow Centerline (only complete 2.8m dashes, zero chopped/blurry ends)
    const DASH_CYCLE = 5.8;
    const DASH_LEN = 2.8;
    const rawOkFlags = rings.map((r) => r.centerMark > 0.5);
    rings.forEach((r) => {
      r.centerMark = 0.0;
    });
    let rStart = -1;
    for (let i = 0; i <= rings.length; i++) {
      const ok = i < rings.length && rawOkFlags[i];
      if (ok && rStart === -1) rStart = i;
      if ((!ok || i === rings.length) && rStart !== -1) {
        const rEnd = i - 1;
        const distA = rings[rStart].sample.dist;
        const distB = rings[rEnd].sample.dist;
        const firstK = Math.ceil((distA + 1.15) / DASH_CYCLE);
        const lastK = Math.floor((distB - 1.15 - DASH_LEN) / DASH_CYCLE);
        if (lastK >= firstK) {
          const onStart = firstK * DASH_CYCLE - 1.10;
          const onEnd = lastK * DASH_CYCLE + DASH_LEN + 1.10;
          for (let j = rStart; j <= rEnd; j++) {
            const dj = rings[j].sample.dist;
            if (dj >= onStart && dj <= onEnd) {
              rings[j].centerMark = 1.0;
            }
          }
        }
        rStart = -1;
      }
    }

    const curbW = 0.28;
    const curbTop = 0.072;
    const curbBot = -0.38;
    const curbInnerBase = -0.09;

    for (const side of [-1, 1] as const) {
      let runPts: Array<{
        ringIdx: number;
        ix: number;
        iz: number;
        ox: number;
        oz: number;
        deckY: number;
        v: number;
      }> = [];
      let endsAtJunction = { start: false, end: false };

      const flush = (endJunc: boolean) => {
        endsAtJunction.end = endJunc;
        if (runPts.length >= 2) {
          const mapped = runPts.map((pt) => ({
            ix: pt.ix,
            iz: pt.iz,
            ox: pt.ox,
            oz: pt.oz,
            innerBaseY: pt.deckY + curbInnerBase,
            deckY: pt.deckY,
            topY: pt.deckY + curbTop,
            botY: pt.deckY + curbBot,
            v: pt.v,
          }));
          appendCurbRibbon(
            mapped,
            side === 1,
            { start: !endsAtJunction.start, end: !endsAtJunction.end },
            true,
          );
          for (const pt of runPts) {
            if (side === -1) rings[pt.ringIdx].hasLeftCurb = true;
            else rings[pt.ringIdx].hasRightCurb = true;
          }
        }
        runPts = [];
      };

      let prevEndedAtBridge = false;
      for (let i = 0; i < rings.length; i++) {
        const rm = rings[i];
        const sp = rm.sample;
        const skip = side === -1 ? rm.skipLeft : rm.skipRight;
        const bx = side === -1 ? sp.lx : sp.rxp;
        const bz = side === -1 ? sp.lz : sp.rzp;
        // Kerb runs stop squarely and watertightly against BOTH west & east bridge granite headers
        const insideBridgeSpan =
          !skip &&
          bx > BRIDGE_WEST_STEP_FRONT_X - 0.02 &&
          bx < BRIDGE_EAST_HEAD_X + 0.02 &&
          Math.abs(bz - BRIDGE_BOUNDS.centerZ) <= 4.0;
        if (insideBridgeSpan) {
          if (runPts.length > 0 && i > 0) {
            const prevRm = rings[i - 1];
            const psp = prevRm.sample;
            const pbx = side === -1 ? psp.lx : psp.rxp;
            const pbz = side === -1 ? psp.lz : psp.rzp;
            const dx = bx - pbx;
            const targetX =
              pbx < (BRIDGE_WEST_STEP_FRONT_X + BRIDGE_EAST_HEAD_X) * 0.5
                ? BRIDGE_WEST_STEP_FRONT_X
                : BRIDGE_EAST_HEAD_X;
            if (Math.abs(dx) > 1e-4) {
              const tHit = THREE.MathUtils.clamp((targetX - pbx) / dx, 0, 1);
              const hitZ = pbz + (bz - pbz) * tHit;
              const hitDirX = psp.dirX + (sp.dirX - psp.dirX) * tHit;
              const hitDirZ = psp.dirZ + (sp.dirZ - psp.dirZ) * tHit;
              const dLen = Math.hypot(hitDirX, hitDirZ) || 1;
              const hOutZ = (hitDirZ / dLen) * side;
              const lastPt = runPts[runPts.length - 1];
              // Avoid emitting a backward-folded or duplicate zero-length cap shard
              const movingTowardsTarget =
                (targetX === BRIDGE_WEST_STEP_FRONT_X && lastPt.ix < targetX - 0.015) ||
                (targetX === BRIDGE_EAST_HEAD_X && lastPt.ix > targetX + 0.015);
              if (movingTowardsTarget) {
                runPts.push({
                  ringIdx: i,
                  ix: targetX,
                  iz: hitZ - hOutZ * 0.02,
                  ox: targetX,
                  oz: hitZ + hOutZ * curbW,
                  deckY: THREE.MathUtils.lerp(prevRm.renderDeckY, rm.renderDeckY, tHit),
                  v: THREE.MathUtils.lerp(prevRm.v, rm.v, tHit),
                });
              }
            }
            flush(false);
          }
          prevEndedAtBridge = true;
          endsAtJunction.start = false;
          continue;
        }
        if (skip) {
          if (runPts.length > 0) flush(true);
          prevEndedAtBridge = false;
          endsAtJunction.start = true;
          continue;
        }
        // When exiting the bridge header span onto the approach road, emit a capped terminal ring flush on the header
        if (prevEndedAtBridge && runPts.length === 0 && i > 0) {
          const prevRm = rings[i - 1];
          const psp = prevRm.sample;
          const pbx = side === -1 ? psp.lx : psp.rxp;
          const pbz = side === -1 ? psp.lz : psp.rzp;
          const dx = bx - pbx;
          const targetX =
            bx < (BRIDGE_WEST_STEP_FRONT_X + BRIDGE_EAST_HEAD_X) * 0.5
              ? BRIDGE_WEST_STEP_FRONT_X
              : BRIDGE_EAST_HEAD_X;
          if (Math.abs(dx) > 1e-4) {
            const tHit = THREE.MathUtils.clamp((targetX - pbx) / dx, 0, 1);
            const hitZ = pbz + (bz - pbz) * tHit;
            const hitDirX = psp.dirX + (sp.dirX - psp.dirX) * tHit;
            const hitDirZ = psp.dirZ + (sp.dirZ - psp.dirZ) * tHit;
            const dLen = Math.hypot(hitDirX, hitDirZ) || 1;
            const hOutZ = (hitDirZ / dLen) * side;
            runPts.push({
              ringIdx: i,
              ix: targetX,
              iz: hitZ - hOutZ * 0.02,
              ox: targetX,
              oz: hitZ + hOutZ * curbW,
              deckY: THREE.MathUtils.lerp(prevRm.renderDeckY, rm.renderDeckY, tHit),
              v: THREE.MathUtils.lerp(prevRm.v, rm.v, tHit),
            });
          }
          endsAtJunction.start = false;
          prevEndedAtBridge = false;
        }
        const outX = sp.dirX * side;
        const outZ = sp.dirZ * side;
        runPts.push({
          ringIdx: i,
          ix: clampBridgeWestHeadX(bx - outX * 0.02, bz),
          iz: bz - outZ * 0.02,
          ox: clampBridgeWestHeadX(bx + outX * curbW, bz),
          oz: bz + outZ * curbW,
          deckY: rm.renderDeckY,
          v: rm.v,
        });
      }
      if (runPts.length > 0) flush(false);
    }

    // 7-vertex cross-section asphalt ribbon with split vertices at mark-mask transitions
    const positions: number[] = [];
    const uvs: number[] = [];
    const crossAttr: number[] = [];
    const distAttr: number[] = [];
    const halfWAttr: number[] = [];
    const markMaskAttr: number[] = [];
    const indices: number[] = [];
    const crossOffsets = [-1.0, -0.82, -0.45, 0.0, 0.45, 0.82, 1.0];

    const pushRibbonRing = (
      rm: RingMeta,
      lMark: number,
      cMark: number,
      rMark: number,
    ): number => {
      const sp = rm.sample;
      const baseVert = positions.length / 3;
      const v = rm.v;
      for (let cIdx = 0; cIdx < crossOffsets.length; cIdx++) {
        const cf = crossOffsets[cIdx];
        const absC = Math.abs(cf);
        const px = sp.centerX + sp.dirX * cf * sp.halfW;
        const pz = sp.centerZ + sp.dirZ * cf * sp.halfW;
        const lift = rm.crownLift * Math.max(0, 1 - absC * absC);
        positions.push(clampBridgeWestHeadX(px, pz), rm.renderDeckY + lift, pz);
        uvs.push((1 + cf) * sp.halfW * uvScale, v);
        crossAttr.push(cf);
        distAttr.push(sp.dist);
        halfWAttr.push(sp.halfW);
        markMaskAttr.push(lMark, cMark, rMark);
      }
      return baseVert;
    };

    for (let i = 0; i < rings.length - 1; i++) {
      const rm0 = rings[i];
      const rm1 = rings[i + 1];
      const sp0 = rm0.sample;
      const sp1 = rm1.sample;

      const insideBridge0 =
        sp0.centerX > BRIDGE_WEST_STEP_FRONT_X - 0.01 &&
        sp0.centerX < BRIDGE_EAST_HEAD_X + 0.01 &&
        Math.abs(sp0.centerZ - BRIDGE_BOUNDS.centerZ) <= 4.5;
      const insideBridge1 =
        sp1.centerX > BRIDGE_WEST_STEP_FRONT_X - 0.01 &&
        sp1.centerX < BRIDGE_EAST_HEAD_X + 0.01 &&
        Math.abs(sp1.centerZ - BRIDGE_BOUNDS.centerZ) <= 4.5;
      if ((insideBridge0 && insideBridge1) || (sp0.inPond && sp1.inPond)) continue;

      let effRm0 = rm0;
      let effRm1 = rm1;
      if (insideBridge0 !== insideBridge1) {
        const outsideRm = insideBridge0 ? rm1 : rm0;
        const insideRm = insideBridge0 ? rm0 : rm1;
        const oSp = outsideRm.sample;
        const iSp = insideRm.sample;
        const targetX =
          oSp.centerX < (BRIDGE_WEST_STEP_FRONT_X + BRIDGE_EAST_HEAD_X) * 0.5
            ? BRIDGE_WEST_STEP_FRONT_X
            : BRIDGE_EAST_HEAD_X;
        const dx = iSp.centerX - oSp.centerX;
        if (Math.abs(dx) < 1e-4) continue;
        const tHit = THREE.MathUtils.clamp((targetX - oSp.centerX) / dx, 0, 1);
        const hitZ = THREE.MathUtils.lerp(oSp.centerZ, iSp.centerZ, tHit);
        const hitHalfW = THREE.MathUtils.lerp(oSp.halfW, iSp.halfW, tHit);
        const hitDirZ = iSp.dirZ >= 0 ? 1 : -1;
        const clippedRing: RingMeta = {
          ...outsideRm,
          renderDeckY: THREE.MathUtils.lerp(outsideRm.renderDeckY, insideRm.renderDeckY, tHit),
          crownLift: 0,
          v: THREE.MathUtils.lerp(outsideRm.v, insideRm.v, tHit),
          sample: {
            ...oSp,
            centerX: targetX,
            centerZ: hitZ,
            dirX: 0,
            dirZ: hitDirZ,
            halfW: hitHalfW,
            dist: THREE.MathUtils.lerp(oSp.dist, iSp.dist, tHit),
          },
        };
        if (insideBridge0) effRm0 = clippedRing;
        else effRm1 = clippedRing;
      }

      const qLeft = !effRm0.skipLeft && !effRm1.skipLeft ? 1.0 : 0.0;
      const qRight = !effRm0.skipRight && !effRm1.skipRight ? 1.0 : 0.0;
      const qCenter = effRm0.centerMark > 0.5 && effRm1.centerMark > 0.5 ? 1.0 : 0.0;

      const v0 = pushRibbonRing(effRm0, qLeft, qCenter, qRight);
      const v1 = pushRibbonRing(effRm1, qLeft, qCenter, qRight);

      for (let seg = 0; seg < crossOffsets.length - 1; seg++) {
        indices.push(v0 + seg, v0 + seg + 1, v1 + seg);
        indices.push(v0 + seg + 1, v1 + seg + 1, v1 + seg);
      }
    }

    if (indices.length > 0) {
      const roadGeo = new THREE.BufferGeometry();
      roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      roadGeo.setAttribute('aRoadCross', new THREE.Float32BufferAttribute(crossAttr, 1));
      roadGeo.setAttribute('aRoadDist', new THREE.Float32BufferAttribute(distAttr, 1));
      roadGeo.setAttribute('aRoadHalfW', new THREE.Float32BufferAttribute(halfWAttr, 1));
      roadGeo.setAttribute('aRoadMarkMask', new THREE.Float32BufferAttribute(markMaskAttr, 3));
      roadGeo.setIndex(indices);
      roadGeo.computeVertexNormals();
      const roadMesh = new THREE.Mesh(roadGeo, roadRibbonMat);
      roadMesh.receiveShadow = true;
      group.add(roadMesh);
    }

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

    for (let i = 0; i < rings.length; i++) {
      const rm = rings[i];
      const sp = rm.sample;
      const prev = rings[Math.max(0, i - 1)].sample;
      const next = rings[Math.min(rings.length - 1, i + 1)].sample;
      const dDist = Math.max(0.05, next.dist - prev.dist);
      const tanY = (next.deckY - prev.deckY) / dDist;
      hardwareSamples.push({
        centerX: sp.centerX,
        centerZ: sp.centerZ,
        dirX: sp.dirX,
        dirZ: sp.dirZ,
        tanX: sp.tanX,
        tanY,
        tanZ: sp.tanZ,
        deckY: rm.renderDeckY,
        crownLift: rm.crownLift,
        dist: sp.dist,
        width: sp.halfW * 2,
        hasLeftCurb: rm.hasLeftCurb,
        hasRightCurb: rm.hasRightCurb,
        markMask: rm.centerMark,
        nearPlazaEdge: rm.nearPlazaEdge,
        inPond: sp.inPond,
        evalCenterAtDist,
      });
    }
  }

  // ---- Pass 5: Build Watertight Junction Throat Polygons & Tangent Curved Corner Fillets ----
  for (const jp of junctionPlans) {
    const filletSegs = 14;
    const faceSide = jp.faceSideOnTrunk;

    const buildCornerFillet = (corner: JunctionCornerPlan, trunkDir: 1 | -1) => {
      const tSp = corner.trunkPt;
      const bSp = corner.branchPt;
      const tOutX = tSp.dirX * corner.sideOnTrunk;
      const tOutZ = tSp.dirZ * corner.sideOnTrunk;
      const bOutX = bSp.dirX * corner.sideOnBranch;
      const bOutZ = bSp.dirZ * corner.sideOnBranch;

      const aIx = tSp.centerX + tOutX * tSp.halfW - tOutX * 0.02;
      const aIz = tSp.centerZ + tOutZ * tSp.halfW - tOutZ * 0.02;
      const aOx = tSp.centerX + tOutX * (tSp.halfW + 0.28);
      const aOz = tSp.centerZ + tOutZ * (tSp.halfW + 0.28);

      const bIx = bSp.centerX + bOutX * bSp.halfW - bOutX * 0.02;
      const bIz = bSp.centerZ + bOutZ * bSp.halfW - bOutZ * 0.02;
      const bOx = bSp.centerX + bOutX * (bSp.halfW + 0.28);
      const bOz = bSp.centerZ + bOutZ * (bSp.halfW + 0.28);

      // Outer-curve control point = intersection of the two curb outer-face offset lines, so the
      // fillet leaves the trunk and arrives at the branch with cross-sections flush to both curbs
      // (no wedge crack where the arc meets the straight branch curb).
      const bisX = tOutX + bOutX;
      const bisZ = tOutZ + bOutZ;
      const bisLen = Math.hypot(bisX, bisZ);
      const cosHalf = Math.min(1, bisLen * 0.5);
      const sinHalf = Math.sqrt(Math.max(0.02, 1 - cosHalf * cosHalf));
      const ctrlOutDist = Math.min(2.4, 0.30 / sinHalf);
      const ctrlOx = corner.ctrlIx + (bisLen > 0.05 ? (bisX / bisLen) * ctrlOutDist : 0);
      const ctrlOz = corner.ctrlIz + (bisLen > 0.05 ? (bisZ / bisLen) * ctrlOutDist : 0);

      const arcPts: Array<{
        ix: number;
        iz: number;
        ox: number;
        oz: number;
        edgeX: number;
        edgeZ: number;
        inNormX: number;
        inNormZ: number;
        deckY: number;
        halfW: number;
        v: number;
        arcDist: number;
      }> = [];

      let cumArc = 0;
      const baseV = tSp.dist * 0.25;
      for (let s = 0; s <= filletSegs; s++) {
        const u = s / filletSegs;
        const omt = 1 - u;
        const edgeX = omt * omt * (aIx + tOutX * 0.02) + 2 * omt * u * corner.ctrlIx + u * u * (bIx + bOutX * 0.02);
        const edgeZ = omt * omt * (aIz + tOutZ * 0.02) + 2 * omt * u * corner.ctrlIz + u * u * (bIz + bOutZ * 0.02);
        const ox = omt * omt * aOx + 2 * omt * u * ctrlOx + u * u * bOx;
        const oz = omt * omt * aOz + 2 * omt * u * ctrlOz + u * u * bOz;

        const outVX = ox - edgeX;
        const outVZ = oz - edgeZ;
        const outLen = Math.hypot(outVX, outVZ) || 1;
        const ux = outVX / outLen;
        const uz = outVZ / outLen;

        if (s > 0) {
          cumArc += Math.hypot(edgeX - arcPts[s - 1].edgeX, edgeZ - arcPts[s - 1].edgeZ);
        }
        const blend = u * u * (3 - 2 * u);
        let deckY = THREE.MathUtils.lerp(tSp.deckY, bSp.deckY, blend);
        // The straight trunk ribbon keeps climbing through the throat while the smoothstep deck blend
        // starts flat. Clamp the fillet deck to the trunk deck it actually overlays, otherwise the
        // first stretch of the corner shoulder (white edge line, gutter pan, curb toe) sinks under the
        // trunk asphalt and vanishes, leaving a black notch between the straight curb and the arc.
        {
          const trunkLen = preparedChains[jp.trunkIdx].len;
          const deckAt = (px: number, pz: number) => {
            const proj = ((px - tSp.centerX) * tSp.tanX + (pz - tSp.centerZ) * tSp.tanZ) * trunkDir;
            const sd = THREE.MathUtils.clamp(
              corner.sTrunkStop + trunkDir * Math.max(0, proj),
              0.05,
              trunkLen - 0.05,
            );
            return sampleSmoothAtDist(jp.trunkIdx, sd).deckY;
          };
          deckY = Math.max(deckY, deckAt(edgeX, edgeZ), deckAt(edgeX - ux * 0.70, edgeZ - uz * 0.70));
        }
        arcPts.push({
          ix: edgeX - ux * 0.02,
          iz: edgeZ - uz * 0.02,
          ox: edgeX + ux * 0.28,
          oz: edgeZ + uz * 0.28,
          edgeX,
          edgeZ,
          inNormX: -ux,
          inNormZ: -uz,
          deckY,
          halfW: THREE.MathUtils.lerp(tSp.halfW, bSp.halfW, u),
          v: baseV + cumArc * 0.25,
          arcDist: cumArc,
        });
      }

      // If this corner's uBranchStart sits earlier than uBranchMouth on an angled Y-junction,
      // extend both curb & white shoulder straight along the branch edge flush to uBranchMouth (0.000m gap!)
      const uGap = jp.uBranchMouth - corner.uBranchStart;
      if (Math.abs(uGap) > 0.005) {
        const extSteps = Math.max(2, Math.ceil(Math.abs(uGap) / 0.45));
        for (let es = 1; es <= extSteps; es++) {
          const uExt = THREE.MathUtils.lerp(corner.uBranchStart, jp.uBranchMouth, es / extSteps);
          const sp = sampleSmoothAtDist(jp.branchIdx, uExt);
          const ux = sp.dirX * corner.sideOnBranch;
          const uz = sp.dirZ * corner.sideOnBranch;
          const edgeX = sp.centerX + ux * sp.halfW;
          const edgeZ = sp.centerZ + uz * sp.halfW;
          cumArc += Math.hypot(edgeX - arcPts[arcPts.length - 1].edgeX, edgeZ - arcPts[arcPts.length - 1].edgeZ);
          arcPts.push({
            ix: edgeX - ux * 0.02,
            iz: edgeZ - uz * 0.02,
            ox: edgeX + ux * 0.28,
            oz: edgeZ + uz * 0.28,
            edgeX,
            edgeZ,
            inNormX: -ux,
            inNormZ: -uz,
            deckY: sp.deckY,
            halfW: sp.halfW,
            v: uExt * 0.25,
            arcDist: cumArc,
          });
        }
      }

      const curbPts = arcPts.map((ap) => ({
        ix: ap.ix,
        iz: ap.iz,
        ox: ap.ox,
        oz: ap.oz,
        innerBaseY: ap.deckY - 0.10,
        deckY: ap.deckY,
        topY: ap.deckY + 0.072,
        botY: ap.deckY - 0.38,
        v: ap.v,
      }));
      const p0 = curbPts[0], p1 = curbPts[1];
      const tangX = p1.ix - p0.ix;
      const tangZ = p1.iz - p0.iz;
      const oAx = p0.ox - p0.ix;
      const oAz = p0.oz - p0.iz;
      appendCurbRibbon(curbPts, tangZ * oAx - tangX * oAz < 0, false, true);

      const shoulderW = 0.70;
      const ringVerts: number[] = [];
      for (let s = 0; s < arcPts.length; s++) {
        const ap = arcPts[s];
        const inX = ap.edgeX + ap.inNormX * shoulderW;
        const inZ = ap.edgeZ + ap.inNormZ * shoulderW;
        const base = juncVertCount;
        // Hold the fillet shoulder a few mm proud of the overlapping road ribbons so the gutter pan
        // and white edge line never z-fight with the straight trunk/branch asphalt underneath.
        const endFeather = 0.006 + Math.sin((s / (arcPts.length - 1)) * Math.PI) * 0.006;
        const yS = ap.deckY + endFeather;

        juncPositions.push(inX, yS, inZ);
        juncUvs.push(inX * 0.25, inZ * 0.25);
        juncCrossAttr.push(1.0 - shoulderW / ap.halfW);
        juncDistAttr.push(tSp.dist + ap.arcDist);
        juncHalfWAttr.push(ap.halfW);
        juncMarkAttr.push(1, 0, 1);

        juncPositions.push(ap.edgeX, yS, ap.edgeZ);
        juncUvs.push(ap.edgeX * 0.25, ap.edgeZ * 0.25);
        juncCrossAttr.push(1.0);
        juncDistAttr.push(tSp.dist + ap.arcDist);
        juncHalfWAttr.push(ap.halfW);
        juncMarkAttr.push(1, 0, 1);

        juncVertCount += 2;
        ringVerts.push(base);
      }
      for (let s = 0; s < ringVerts.length - 1; s++) {
        const r0 = ringVerts[s], r1 = ringVerts[s + 1];
        pushUpJuncTri(r0, r0 + 1, r1);
        pushUpJuncTri(r0 + 1, r1 + 1, r1);
      }
      return arcPts;
    };

    const backArc = buildCornerFillet(jp.backCorner, 1);
    const fwdArc = buildCornerFillet(jp.fwdCorner, -1);

    const mouthSp = sampleSmoothAtDist(jp.branchIdx, jp.uBranchMouth);
    const backMouthEdgeX = mouthSp.centerX + mouthSp.dirX * jp.backCorner.sideOnBranch * mouthSp.halfW;
    const backMouthEdgeZ = mouthSp.centerZ + mouthSp.dirZ * jp.backCorner.sideOnBranch * mouthSp.halfW;

    const polyPts: Array<{ x: number; z: number; y: number }> = [];
    const tBackSp = sampleSmoothAtDist(jp.trunkIdx, jp.backCorner.sTrunkStop);
    const tMidSp = sampleSmoothAtDist(jp.trunkIdx, jp.sTrunkCenter);
    const tFwdSp = sampleSmoothAtDist(jp.trunkIdx, jp.fwdCorner.sTrunkStop);
    // Start at backCorner trunk edge, tuck intermediate chord slightly inside trunk edge so zero boundary sliver needles form
    polyPts.push({
      x: tBackSp.centerX + tBackSp.dirX * faceSide * tBackSp.halfW,
      z: tBackSp.centerZ + tBackSp.dirZ * faceSide * tBackSp.halfW,
      y: tBackSp.deckY - 0.001,
    });
    polyPts.push({
      x: tMidSp.centerX + tMidSp.dirX * faceSide * (tMidSp.halfW - 0.08),
      z: tMidSp.centerZ + tMidSp.dirZ * faceSide * (tMidSp.halfW - 0.08),
      y: tMidSp.deckY - 0.002,
    });
    polyPts.push({
      x: tFwdSp.centerX + tFwdSp.dirX * faceSide * tFwdSp.halfW,
      z: tFwdSp.centerZ + tFwdSp.dirZ * faceSide * tFwdSp.halfW,
      y: tFwdSp.deckY - 0.001,
    });
    for (let k = 1; k < fwdArc.length; k++) {
      polyPts.push({ x: fwdArc[k].edgeX, z: fwdArc[k].edgeZ, y: fwdArc[k].deckY - 0.001 });
    }
    polyPts.push({ x: mouthSp.centerX, z: mouthSp.centerZ, y: mouthSp.deckY - 0.001 });
    polyPts.push({ x: backMouthEdgeX, z: backMouthEdgeZ, y: mouthSp.deckY - 0.001 });
    for (let k = backArc.length - 2; k >= 1; k--) {
      polyPts.push({ x: backArc[k].edgeX, z: backArc[k].edgeZ, y: backArc[k].deckY - 0.001 });
    }

    const cleanPoly: Array<{ x: number; z: number; y: number }> = [];
    for (const pt of polyPts) {
      const prev = cleanPoly[cleanPoly.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.z - prev.z) > 0.04) {
        cleanPoly.push(pt);
      }
    }
    if (cleanPoly.length >= 3) {
      const first = cleanPoly[0];
      const last = cleanPoly[cleanPoly.length - 1];
      if (Math.hypot(first.x - last.x, first.z - last.z) <= 0.04) {
        cleanPoly.pop();
      }
    }
    if (cleanPoly.length >= 3) {
      const trunkEdgeMidX = tMidSp.centerX + tMidSp.dirX * faceSide * tMidSp.halfW;
      const trunkEdgeMidZ = tMidSp.centerZ + tMidSp.dirZ * faceSide * tMidSp.halfW;
      let cxSum = 0, czSum = 0, cySum = 0;
      for (const pt of cleanPoly) { cxSum += pt.x; czSum += pt.z; cySum += pt.y; }
      const nP = cleanPoly.length;
      const candidateHubs = [
        { x: cxSum / nP, z: czSum / nP, y: cySum / nP },
        {
          x: THREE.MathUtils.lerp(trunkEdgeMidX, mouthSp.centerX, 0.50),
          z: THREE.MathUtils.lerp(trunkEdgeMidZ, mouthSp.centerZ, 0.50),
          y: THREE.MathUtils.lerp(tMidSp.deckY, mouthSp.deckY, 0.50) - 0.001,
        },
        {
          x: THREE.MathUtils.lerp(trunkEdgeMidX, mouthSp.centerX, 0.35),
          z: THREE.MathUtils.lerp(trunkEdgeMidZ, mouthSp.centerZ, 0.35),
          y: THREE.MathUtils.lerp(tMidSp.deckY, mouthSp.deckY, 0.35) - 0.001,
        },
        {
          x: THREE.MathUtils.lerp(trunkEdgeMidX, mouthSp.centerX, 0.68),
          z: THREE.MathUtils.lerp(trunkEdgeMidZ, mouthSp.centerZ, 0.68),
          y: THREE.MathUtils.lerp(tMidSp.deckY, mouthSp.deckY, 0.68) - 0.001,
        },
      ];

      let validHub: { x: number; z: number; y: number } | null = null;
      for (const ch of candidateHubs) {
        let sign = 0;
        let ok = true;
        for (let k = 0; k < cleanPoly.length; k++) {
          const a = cleanPoly[k];
          const b = cleanPoly[(k + 1) % cleanPoly.length];
          const cross = (a.x - ch.x) * (b.z - ch.z) - (a.z - ch.z) * (b.x - ch.x);
          if (Math.abs(cross) < 1e-5) { ok = false; break; }
          const s = cross > 0 ? 1 : -1;
          if (sign === 0) sign = s;
          else if (sign !== s) { ok = false; break; }
        }
        if (ok) { validHub = ch; break; }
      }

      if (validHub) {
        const hubIdx = juncVertCount;
        juncPositions.push(validHub.x, validHub.y, validHub.z);
        juncUvs.push(validHub.x * 0.25, validHub.z * 0.25);
        juncCrossAttr.push(0.20);
        juncDistAttr.push(jp.sTrunkCenter);
        juncHalfWAttr.push(2.4);
        juncMarkAttr.push(0, 0, 0);
        juncVertCount++;

        const ringStart = juncVertCount;
        for (const pt of cleanPoly) {
          juncPositions.push(pt.x, pt.y, pt.z);
          juncUvs.push(pt.x * 0.25, pt.z * 0.25);
          juncCrossAttr.push(0.25);
          juncDistAttr.push(jp.sTrunkCenter);
          juncHalfWAttr.push(2.4);
          juncMarkAttr.push(0, 0, 0);
          juncVertCount++;
        }
        for (let k = 0; k < cleanPoly.length; k++) {
          const iA = ringStart + k;
          const iB = ringStart + ((k + 1) % cleanPoly.length);
          pushUpJuncTri(hubIdx, iA, iB);
        }
      } else {
        const vec2Contour = cleanPoly.map((pt) => new THREE.Vector2(pt.x, pt.z));
        const tris = THREE.ShapeUtils.triangulateShape(vec2Contour, []);
        const polyStart = juncVertCount;
        for (const pt of cleanPoly) {
          juncPositions.push(pt.x, pt.y, pt.z);
          juncUvs.push(pt.x * 0.25, pt.z * 0.25);
          juncCrossAttr.push(0.25);
          juncDistAttr.push(jp.sTrunkCenter);
          juncHalfWAttr.push(2.4);
          juncMarkAttr.push(0, 0, 0);
          juncVertCount++;
        }
        for (const [ia, ib, ic] of tris) {
          pushUpJuncTri(polyStart + ia, polyStart + ib, polyStart + ic);
        }
      }
    }
  }

  if (juncPositions.length > 0 && juncIndices.length > 0) {
    const juncGeo = new THREE.BufferGeometry();
    juncGeo.setAttribute('position', new THREE.Float32BufferAttribute(juncPositions, 3));
    juncGeo.setAttribute('uv', new THREE.Float32BufferAttribute(juncUvs, 2));
    juncGeo.setAttribute('aRoadCross', new THREE.Float32BufferAttribute(juncCrossAttr, 1));
    juncGeo.setAttribute('aRoadDist', new THREE.Float32BufferAttribute(juncDistAttr, 1));
    juncGeo.setAttribute('aRoadHalfW', new THREE.Float32BufferAttribute(juncHalfWAttr, 1));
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
    embGeo.setAttribute('aEmbCross', new THREE.Float32BufferAttribute(embCrossAttr, 1));
    embGeo.setAttribute('aEmbDrop', new THREE.Float32BufferAttribute(embDropAttr, 1));
    embGeo.setIndex(embIndices);
    embGeo.computeVertexNormals();
    const embMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: textures.meadowNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: textures.meadowRough,
      aoMap: textures.meadowAo ?? textures.meadowRough,
      aoMapIntensity: 0.85,
      roughness: 1.0,
      metalness: 0.0,
    });
    applyRoadEmbankmentShader(embMat, textures);
    const embMesh = new THREE.Mesh(embGeo, embMat);
    embMesh.receiveShadow = true;
    embMesh.userData.nonCollidable = true;
    group.add(embMesh);
  }

  // Instanced 3D crushed-granite roadside shoulder cobbles & edging stones
  if (embShoulderStones.length > 0) {
    const stoneGeo = new THREE.IcosahedronGeometry(1.0, 1);
    const sp = stoneGeo.attributes.position;
    for (let vi = 0; vi < sp.count; vi++) {
      const vx = sp.getX(vi);
      const vy = sp.getY(vi);
      const vz = sp.getZ(vi);
      const ch = 0.82 + 0.24 * Math.sin(vx * 5.2 + vy * 3.7) * Math.cos(vz * 4.9 - vx * 2.3);
      sp.setXYZ(vi, vx * ch, vy * (vy < 0 ? 0.58 : 0.94) * ch, vz * ch);
    }
    stoneGeo.computeVertexNormals();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(0.82, 0.82),
      color: 0xc8c2b8,
      roughness: 0.92,
      metalness: 0.02,
    });
    const stoneIm = new THREE.InstancedMesh(stoneGeo, stoneMat, embShoulderStones.length);
    const dObj = new THREE.Object3D();
    const cTmp = new THREE.Color();
    for (let i = 0; i < embShoulderStones.length; i++) {
      const st = embShoulderStones[i];
      dObj.position.set(st.x, st.y, st.z);
      dObj.rotation.set((st.tone - 1.5) * 0.14, st.yaw, ((st.tone + 1) % 3 - 1) * 0.12);
      dObj.scale.set(st.sx, st.sy, st.sz);
      dObj.updateMatrix();
      stoneIm.setMatrixAt(i, dObj.matrix);
      cTmp.setHex(
        st.tone === 0 ? 0x9aa0a6 : st.tone === 1 ? 0xaba294 : st.tone === 2 ? 0x8d9586 : 0xb5aca0,
      );
      stoneIm.setColorAt(i, cTmp);
    }
    stoneIm.instanceMatrix.needsUpdate = true;
    if (stoneIm.instanceColor) stoneIm.instanceColor.needsUpdate = true;
    stoneIm.castShadow = true;
    stoneIm.receiveShadow = true;
    stoneIm.userData.nonCollidable = true;
    stoneIm.computeBoundingSphere();
    group.add(stoneIm);
  }

  // Instanced lush multi-blade curved 3D roadside grass tufts along the curb gravel-to-meadow seam
  if (embGrassTufts.length > 0) {
    const bPos: number[] = [];
    const bCol: number[] = [];
    const bIdx: number[] = [];
    const bladeCount = 5;
    let bv = 0;
    for (let b = 0; b < bladeCount; b++) {
      const ang = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.25;
      const rad = 0.025 + (b % 2) * 0.022;
      const h = 0.115 + (b % 3) * 0.032;
      const lean = 0.065 + (b % 2) * 0.038;
      const halfW = 0.017;
      const cx = Math.cos(ang) * rad;
      const cz = Math.sin(ang) * rad;
      const px = -Math.sin(ang) * halfW;
      const pz = Math.cos(ang) * halfW;
      const tipX = cx + Math.cos(ang) * lean;
      const tipZ = cz + Math.sin(ang) * lean;
      bPos.push(
        cx - px, 0.0, cz - pz,
        cx + px, 0.0, cz + pz,
        cx + Math.cos(ang) * lean * 0.42 - px * 0.58, h * 0.56, cz + Math.sin(ang) * lean * 0.42 - pz * 0.58,
        cx + Math.cos(ang) * lean * 0.42 + px * 0.58, h * 0.56, cz + Math.sin(ang) * lean * 0.42 + pz * 0.58,
        tipX, h, tipZ,
      );
      bCol.push(
        0.24, 0.31, 0.16,
        0.24, 0.31, 0.16,
        0.38, 0.49, 0.23,
        0.38, 0.49, 0.23,
        0.54, 0.65, 0.31,
      );
      bIdx.push(bv, bv + 1, bv + 2, bv + 1, bv + 3, bv + 2, bv + 2, bv + 3, bv + 4);
      bv += 5;
    }
    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
    tuftGeo.setIndex(bIdx);
    tuftGeo.computeVertexNormals();
    const tuftMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const tuftIm = new THREE.InstancedMesh(tuftGeo, tuftMat, embGrassTufts.length);
    const dObj = new THREE.Object3D();
    const cTmp = new THREE.Color();
    for (let i = 0; i < embGrassTufts.length; i++) {
      const gf = embGrassTufts[i];
      dObj.position.set(gf.x, gf.y, gf.z);
      dObj.rotation.set(gf.tilt, gf.yaw, gf.tilt * 0.6);
      dObj.scale.set(gf.s, gf.s * (0.85 + (gf.tint % 3) * 0.16), gf.s);
      dObj.updateMatrix();
      tuftIm.setMatrixAt(i, dObj.matrix);
      cTmp.setHex(
        gf.tint === 0 ? 0xffffff : gf.tint === 1 ? 0xd9e6c8 : gf.tint === 2 ? 0xe7edd0 : 0xc6d6b0,
      );
      tuftIm.setColorAt(i, cTmp);
    }
    tuftIm.instanceMatrix.needsUpdate = true;
    if (tuftIm.instanceColor) tuftIm.instanceColor.needsUpdate = true;
    tuftIm.receiveShadow = true;
    tuftIm.userData.nonCollidable = true;
    tuftIm.computeBoundingSphere();
    group.add(tuftIm);
  }

  // Instanced delicate roadside wildflowers (ivory daisies & alpine buttercups)
  if (embWildflowers.length > 0) {
    const flGeo = new THREE.CylinderGeometry(0.036, 0.014, 0.016, 6);
    const flMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.0,
    });
    const flIm = new THREE.InstancedMesh(flGeo, flMat, embWildflowers.length);
    const dObj = new THREE.Object3D();
    const cTmp = new THREE.Color();
    for (let i = 0; i < embWildflowers.length; i++) {
      const fl = embWildflowers[i];
      dObj.position.set(fl.x, fl.y, fl.z);
      dObj.rotation.set(0.18, fl.yaw, -0.14);
      dObj.scale.setScalar(fl.s);
      dObj.updateMatrix();
      flIm.setMatrixAt(i, dObj.matrix);
      cTmp.setHex(fl.isGold ? 0xf2c94c : 0xf4f1e6);
      flIm.setColorAt(i, cTmp);
    }
    flIm.instanceMatrix.needsUpdate = true;
    if (flIm.instanceColor) flIm.instanceColor.needsUpdate = true;
    flIm.userData.nonCollidable = true;
    flIm.computeBoundingSphere();
    group.add(flIm);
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

  // Flowering Roadside & Woodland Shrubs (non-collidable, placed strictly BEFORE rocks)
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

    // Sculpted Multi-Card Flowering Roadside & Woodland Shrub Bushes (base-pivoted at y=0 so stems root in terrain)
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
    for (let c = 0; c < 6; c++) {
      const cg = shrubCard.clone();
      const ang = (c / 6) * Math.PI * 2;
      cg.rotateX(0.32 + (c % 2) * 0.14);
      cg.rotateY(ang);
      cg.translate(Math.cos(ang) * 0.085, 0, Math.sin(ang) * 0.085);
      shrubParts.push(cg);
    }
    for (let ic = 0; ic < 3; ic++) {
      const ig = shrubCard.clone();
      const ang = (ic / 3) * Math.PI * 2 + 0.52;
      ig.scale(0.76, 0.86, 0.76);
      ig.rotateX(0.16);
      ig.rotateY(ang);
      ig.translate(Math.cos(ang) * 0.04, 0.08, Math.sin(ang) * 0.04);
      shrubParts.push(ig);
    }
    const shrubTop = shrubCard.clone();
    shrubTop.scale(0.72, 0.78, 0.72);
    shrubTop.rotateX(0.10);
    shrubTop.translate(0, 0.12, 0);
    shrubParts.push(shrubTop);
    const shrubBushGeo = mergeStaticGeometries(shrubParts);
    const greenShrubMat = makeFoliageMat(textures.broadleafFoliageMap, 0.78);
    const bloomShrubMat = makeFoliageMat(textures.gulmoharBloomMap ?? textures.sakuraBlossomMap, 0.72);

    // Sculpted 5-stem woody root-crown geometry anchoring every roadside & woodland shrub into terrain
    const shrubStemParts: THREE.BufferGeometry[] = [];
    for (let st = 0; st < 5; st++) {
      const sa = (st / 5) * Math.PI * 2 + 0.35;
      const stem = new THREE.CylinderGeometry(0.011, 0.024, 0.42 + (st % 2) * 0.06, 5);
      stem.translate(0, 0.18, 0);
      stem.rotateZ(0.26 + (st % 2) * 0.10);
      stem.rotateY(sa);
      stem.translate(Math.cos(sa) * 0.03, 0, Math.sin(sa) * 0.03);
      shrubStemParts.push(stem);
    }
    const shrubStemGeo = mergeStaticGeometries(shrubStemParts);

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
      // Road half-width 2.4 m + curb 0.28 m + white line ≈ 2.9 m, plus shrub canopy reach (~0.7 m).
      const lat = (3.9 + ((i * 19) % 24) * 0.08) * side;
      const sx = rs.x + nx * lat;
      const sz = rs.z + nz * lat;
      if (isUnderstoryExcluded(sx, sz, 3.7)) continue;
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
      if (!isUnderstoryExcluded(sx, sz, 3.7)) {
        greenShrubSpots.push({ x: sx, z: sz, s: 0.78 + ((i * 11) % 45) / 100, r: (i * 0.9) % (Math.PI * 2) });
      }
    }

    const allShrubMatrices: THREE.Matrix4[] = [];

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
        allShrubMatrices.push(_mat4.clone());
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
        allShrubMatrices.push(_mat4.clone());
        _color.setHex(bCols[idx % bCols.length]);
        bloomShrubMesh.setColorAt(idx, _color);
      });
      bloomShrubMesh.instanceMatrix.needsUpdate = true;
      if (bloomShrubMesh.instanceColor) bloomShrubMesh.instanceColor.needsUpdate = true;
      bloomShrubMesh.computeBoundingSphere();
      group.add(bloomShrubMesh);
    }

    if (allShrubMatrices.length > 0) {
      const shrubStemMesh = new THREE.InstancedMesh(shrubStemGeo, barkMat, allShrubMatrices.length);
      shrubStemMesh.userData.nonCollidable = true;
      shrubStemMesh.castShadow = true;
      shrubStemMesh.receiveShadow = true;
      allShrubMatrices.forEach((m, idx) => shrubStemMesh.setMatrixAt(idx, m));
      shrubStemMesh.instanceMatrix.needsUpdate = true;
      shrubStemMesh.computeBoundingSphere();
      group.add(shrubStemMesh);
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


