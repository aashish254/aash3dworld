import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';
import { WORLD_HAZE_UNIFORMS } from './mountainAndTerrain';

export const HIMALAYA_TERRAIN_UNIFORMS = {
  uAlpenglowColor: { value: new THREE.Color('#ff8450') },
  uAlpenglowStrength: { value: 0.0 },
  uMoonGlint: { value: 0.0 },
  uSnowFrost: { value: 0.0 },
  uWindTime: { value: 0.0 },
};

/**
 * Photorealistic GPU Tri-Planar, Fractured Granite & Glacial Couloir Shader for the 360° Nepal Himalayas:
 * - Valley Floor (0–28m): lush Himalayan meadow grass & moss
 * - Sub-Alpine Mahabharat Foothills (28–88m): dark pine-forest ridges & weathered talus
 * - Alpine Rock Cliffs: multi-angle fractured metamorphic gneiss/granite with micro-ledge snow pockets
 * - High Peaks: wind-scoured exposed dark rock arêtes, branching snow couloirs, 4-scale vertical glacial flutes,
 *   analytical 3D central-difference micro-normal relief, horizon self-shadowing, and height-attenuated haze.
 */
export function applyHimalayanTerrainShader(
  mat: THREE.MeshStandardMaterial,
  textures: ProceduralTextureSet,
  opts: { isAmphitheater?: boolean } = {},
): void {
  const isAmphitheater = Boolean(opts.isAmphitheater);
  mat.customProgramCacheKey = () =>
    isAmphitheater ? 'himalaya-triplanar-amphitheater-v10' : 'himalaya-triplanar-peak-v10';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHazeColor = WORLD_HAZE_UNIFORMS.uHazeColor;
    shader.uniforms.uSunDir = WORLD_HAZE_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = WORLD_HAZE_UNIFORMS.uSunColor;
    shader.uniforms.uHazeDensity = WORLD_HAZE_UNIFORMS.uHazeDensity;
    shader.uniforms.uHeightFalloff = WORLD_HAZE_UNIFORMS.uHeightFalloff;
    shader.uniforms.uMaxHaze = WORLD_HAZE_UNIFORMS.uMaxHaze;

    shader.uniforms.uAlpenglowColor = HIMALAYA_TERRAIN_UNIFORMS.uAlpenglowColor;
    shader.uniforms.uAlpenglowStrength = HIMALAYA_TERRAIN_UNIFORMS.uAlpenglowStrength;
    shader.uniforms.uMoonGlint = HIMALAYA_TERRAIN_UNIFORMS.uMoonGlint;
    shader.uniforms.uSnowFrost = HIMALAYA_TERRAIN_UNIFORMS.uSnowFrost;
    shader.uniforms.uWindTime = HIMALAYA_TERRAIN_UNIFORMS.uWindTime;

    shader.uniforms.uGrassMap = { value: textures.meadowMap };
    shader.uniforms.uPebbleMap = { value: textures.pebbleMap ?? textures.meadowMap };
    shader.uniforms.uRockMap = { value: textures.rockMap ?? textures.meadowMap };
    shader.uniforms.uRockNormal = { value: textures.rockNormal };
    shader.uniforms.uRockRough = { value: textures.rockRough ?? textures.meadowRough };
    shader.uniforms.uRockAo = { value: textures.rockAo };
    shader.uniforms.uIsAmphitheater = { value: isAmphitheater ? 1.0 : 0.0 };

    shader.vertexShader = `
      attribute float aSnowMask;
      attribute vec2 aHorizonOcc;
      attribute float aCrevice;
      attribute float aRidgeExposure;
      varying vec3 vHimWorldPos;
      varying vec3 vHimWorldNormal;
      varying float vHimSnowAttr;
      varying vec2 vHimHorizonOcc;
      varying float vHimCrevice;
      varying float vHimRidgeExposure;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vHimSnowAttr = aSnowMask;
       vHimHorizonOcc = aHorizonOcc;
       vHimCrevice = aCrevice;
       vHimRidgeExposure = aRidgeExposure;
       vec4 himWp = modelMatrix * vec4(transformed, 1.0);
       vHimWorldPos = himWp.xyz;
       vHimWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      uniform vec3 uHazeColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uHazeDensity;
      uniform float uHeightFalloff;
      uniform float uMaxHaze;

      uniform vec3 uAlpenglowColor;
      uniform float uAlpenglowStrength;
      uniform float uMoonGlint;
      uniform float uSnowFrost;
      uniform float uWindTime;
      uniform float uIsAmphitheater;

      uniform sampler2D uGrassMap;
      uniform sampler2D uPebbleMap;
      uniform sampler2D uRockMap;
      uniform sampler2D uRockNormal;
      uniform sampler2D uRockRough;
      uniform sampler2D uRockAo;

      varying vec3 vHimWorldPos;
      varying vec3 vHimWorldNormal;
      varying float vHimSnowAttr;
      varying vec2 vHimHorizonOcc;
      varying float vHimCrevice;
      varying float vHimRidgeExposure;

      vec3 himSafeNorm(vec3 v) {
        float l = length(v);
        return l > 1e-5 ? v / l : vec3(0.0, 1.0, 0.0);
      }

      float himHash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.23);
        return fract(p.x * p.y);
      }

      float himNoise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(himHash21(i), himHash21(i + vec2(1.0, 0.0)), u.x),
          mix(himHash21(i + vec2(0.0, 1.0)), himHash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float himFbm2(vec2 p) {
        float v = himNoise2(p) * 0.52;
        v += himNoise2(p * 2.17 + vec2(5.2, 8.7)) * 0.27;
        v += himNoise2(p * 4.41 + vec2(1.9, 3.3)) * 0.14;
        v += himNoise2(p * 8.93 + vec2(7.1, 2.4)) * 0.07;
        return v;
      }

      float himRidged2(vec2 p) {
        float n1 = 1.0 - abs(himNoise2(p) * 2.0 - 1.0);
        float n2 = 1.0 - abs(himNoise2(p * 2.15 + vec2(3.4, 7.1)) * 2.0 - 1.0);
        float n3 = 1.0 - abs(himNoise2(p * 4.65 + vec2(6.2, 1.9)) * 2.0 - 1.0);
        float n4 = 1.0 - abs(himNoise2(p * 9.31 + vec2(2.7, 5.4)) * 2.0 - 1.0);
        return pow(max(n1, 0.0001), 1.75) * 0.48 + pow(max(n2, 0.0001), 1.65) * 0.28 + pow(max(n3, 0.0001), 1.55) * 0.15 + pow(max(n4, 0.0001), 1.45) * 0.09;
      }

      // Chaotic multi-angle fractured Himalayan rock crags (zero horizontal bands)
      float himRockCragField(vec3 wp) {
        float w1 = (himFbm2(wp.xz * 0.016 + wp.xy * 0.012) - 0.5) * 16.0;
        float w2 = (himFbm2(wp.xz * 0.055 - wp.xy * 0.042) - 0.5) * 5.0;
        vec2 pA = vec2(wp.x * 0.86 + wp.y * 0.49 + w1, wp.y * 0.86 - wp.x * 0.49 + wp.z * 0.36 + w2);
        vec2 pB = vec2(wp.z * 0.80 - wp.y * 0.58 - w2, wp.y * 0.76 + wp.z * 0.62 + wp.x * 0.28 + w1 * 0.5);
        float blockA = himRidged2(pA * 0.036);
        float blockB = himRidged2(pB * 0.074);
        float fineCrag = himRidged2(pA * 0.21 + pB * 0.17);
        float grit = himFbm2(wp.xz * 0.36 + wp.xy * 0.28);
        return blockA * 0.34 + blockB * 0.28 + fineCrag * 0.24 + grit * 0.14;
      }

      // Aperiodic branching vertical glacial ice flutes along radial slope direction
      float himIceFluteField(vec3 wp) {
        float ang = atan(wp.z, wp.x);
        float arcCoord = ang * length(wp.xz);
        float w1 = (himFbm2(vec2(arcCoord * 0.014, wp.y * 0.012)) - 0.5) * 20.0;
        float w2 = (himFbm2(vec2(arcCoord * 0.052 + 4.1, wp.y * 0.028)) - 0.5) * 6.0;
        float flow = arcCoord + w1 + w2;
        float f1 = himRidged2(vec2(flow * 0.125, wp.y * 0.020));
        float f2 = himRidged2(vec2(flow * 0.32 + 7.4, wp.y * 0.048));
        float f3 = himRidged2(vec2(flow * 0.78 - 3.9, wp.y * 0.115));
        return f1 * 0.44 + f2 * 0.34 + f3 * 0.22;
      }

      vec4 sampleTriplanar(sampler2D tex, vec3 wp, vec3 wNormPow, float scale) {
        vec4 cx = texture2D(tex, wp.zy * scale);
        vec4 cy = texture2D(tex, wp.xz * scale);
        vec4 cz = texture2D(tex, wp.xy * scale);
        return cx * wNormPow.x + cy * wNormPow.y + cz * wNormPow.z;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <map_fragment>',
        `float himBlendRough = 0.88;
         vec3 himBlendMapN = vec3(0.0, 0.0, 1.0);
         float himBlendAo = 1.0;
         vec3 himAlpenglowAdd = vec3(0.0);
         vec3 himSnowGlint = vec3(0.0);
         vec3 himWorldPerturb = vec3(0.0);
         {
           vec3 wp = vHimWorldPos;
           vec3 wN = himSafeNorm(vHimWorldNormal);
           vec3 wPow = pow(max(abs(wN), vec3(0.0001)), vec3(4.0));
           wPow /= max(wPow.x + wPow.y + wPow.z, 0.0001);

           float h = wp.y;
           float slopeY = clamp(wN.y, 0.0, 1.0);
           float isCliff = 1.0 - smoothstep(0.50, 0.74, slopeY);
           float macroNoise = himFbm2(wp.xz * 0.012);
           float detailNoise = himFbm2(wp.xz * 0.048 + vec2(11.3, 4.7));
           float microNoise = himFbm2(wp.xz * 0.19 + vec2(3.1, 8.9));
           float gritNoise = himFbm2(wp.xz * 0.58 + wp.xy * 0.44);

           float rockScale = uIsAmphitheater > 0.5 ? 0.018 : 0.044;
           vec3 grassAlb = sampleTriplanar(uGrassMap, wp, wPow, 0.085).rgb;
           vec3 rockAlb = sampleTriplanar(uRockMap, wp, wPow, rockScale).rgb;
           vec3 rockN = himSafeNorm(sampleTriplanar(uRockNormal, wp, wPow, rockScale).xyz * 2.0 - 1.0);
           float rockR = sampleTriplanar(uRockRough, wp, wPow, rockScale).g;
           float rockA = sampleTriplanar(uRockAo, wp, wPow, rockScale).r;

           // 1. Compute 3D central-difference fractured rock micro-relief FIRST
           // so snow clings naturally in craggy micro-ledges & couloirs instead of coating whole cones!
           float epsR = 0.52;
           float rC = himRockCragField(wp);
           float rX = himRockCragField(wp + vec3(epsR, 0.0, 0.0));
           float rY = himRockCragField(wp + vec3(0.0, epsR, 0.0));
           float rZ = himRockCragField(wp + vec3(0.0, 0.0, epsR));
           vec3 rockGrad = vec3(rX - rC, rY - rC, rZ - rC) / epsR;
           vec3 rockMicroN = himSafeNorm(wN - rockGrad * 1.48);
           float microSlopeY = clamp(rockMicroN.y, 0.0, 1.0);

           // Valley Meadow (0-26m)
           float valleyW = 1.0 - smoothstep(14.0, 30.0, h);
           vec3 meadowCol = grassAlb * mix(vec3(0.70, 0.84, 0.56), vec3(0.86, 0.92, 0.66), macroNoise);

           // Sub-Alpine Pine-Forest & Foothill Shrubs (22-92m) with deep forested ridge pockets
           float forestW = smoothstep(14.0, 30.0, h) * (1.0 - smoothstep(68.0, 96.0, h));
           float pinePatch = himFbm2(wp.xz * 0.032 + vec2(4.1, 9.2));
           vec3 pineTone = mix(vec3(0.078, 0.132, 0.095), vec3(0.115, 0.155, 0.128), pinePatch);
           vec3 forestCol = mix(pineTone, vec3(0.135, 0.150, 0.172), smoothstep(42.0, 88.0, h) * 0.72);

           // Fractured High-Altitude Himalayan Gneiss, Slate & Weathered Granite
           float diagFacet = himRidged2(vec2(wp.x * 0.034 + h * 0.022, h * 0.028 - wp.z * 0.030));
           float fracture = himRidged2(vec2(wp.x * 0.062 + h * 0.016, wp.z * 0.062 - h * 0.014));
           float rockLum = clamp(dot(rockAlb, vec3(0.299, 0.587, 0.114)), 0.30, 1.25);

           vec3 deepShadowSlate = vec3(0.075, 0.084, 0.102);
           vec3 darkGranite = vec3(0.145, 0.156, 0.178) * mix(0.76, 1.20, rockLum);
           vec3 warmGranite = vec3(0.245, 0.242, 0.236) * mix(0.80, 1.18, rockLum);
           vec3 cliffCol = mix(deepShadowSlate, darkGranite, smoothstep(0.18, 0.72, detailNoise));
           cliffCol = mix(cliffCol, warmGranite, smoothstep(0.38, 0.80, rC * 0.6 + diagFacet * 0.4) * 0.70);
           cliffCol *= mix(0.58, 1.10, 1.0 - fracture * 0.44);
           cliffCol *= mix(0.72, 1.12, rockA);

           float alpineRockW = smoothstep(56.0, 92.0, h + (macroNoise - 0.5) * 22.0);
           vec3 baseGround = meadowCol * valleyW + forestCol * forestW + cliffCol * alpineRockW;
           float groundNorm = max(valleyW + forestW + alpineRockW, 0.001);
           baseGround /= groundNorm;
           vec3 rockBlended = mix(baseGround, cliffCol, clamp(isCliff * 0.88 + alpineRockW * 0.82, 0.0, 1.0));

           // Radial & oblique couloirs, hanging glacier pockets, and wind-scoured exposed rock ribs
           float ang = atan(wp.z, wp.x);
           float rad = length(wp.xz);
           float couloirChutes = himRidged2(vec2(ang * rad * 0.022 + h * 0.010 + (macroNoise - 0.5) * 1.1, rad * 0.012 + h * 0.008));
           float fineGullies = himRidged2(vec2(ang * rad * 0.056 - h * 0.015, rad * 0.026));
           float fluteVal = himIceFluteField(wp);
           float craggyBreak = (detailNoise - 0.5) * 0.24 + (microNoise - 0.5) * 0.22 + (gritNoise - 0.5) * 0.16;

           // Uneven natural snowline varying across aspect & wind exposure (95m..175m)
           float aspectVar = sin(ang * 2.0 + 0.8) * 16.0 + cos(ang * 3.0 - 0.5) * 12.0;
           float localSnowElev = 104.0 + aspectVar + (macroNoise - 0.5) * 44.0;

           float snowMask = 0.0;
           if (uIsAmphitheater > 0.5) {
             float elevFactor = smoothstep(localSnowElev, localSnowElev + 74.0, h);
             float microLedgeSnow = smoothstep(0.46, 0.76, microSlopeY + vHimCrevice * 0.28 + (microNoise - 0.5) * 0.24)
               * smoothstep(0.24, 0.50, slopeY)
               * elevFactor;
             float gullySnow = smoothstep(0.46, 0.72, couloirChutes * 0.62 + fineGullies * 0.38 + vHimCrevice * 0.54)
               * smoothstep(0.20, 0.44, slopeY)
               * smoothstep(localSnowElev - 14.0, localSnowElev + 54.0, h);
             float cirqueSnow = smoothstep(0.52, 0.74, slopeY + fluteVal * 0.20 + vHimCrevice * 0.35)
               * smoothstep(localSnowElev + 16.0, localSnowElev + 98.0, h);

             // Wind-scoured convex rock spurs & sheer cliff faces stay dark jagged rock right up to high peaks!
             float rockRibCut = smoothstep(0.38, 0.74, vHimRidgeExposure * 0.95 + fracture * 0.28 + (1.0 - microSlopeY) * 0.36)
               * (1.0 - slopeY * 0.75) * 0.84;

             snowMask = max(max(microLedgeSnow * 0.90, gullySnow), cirqueSnow);
             snowMask = clamp(snowMask - rockRibCut, 0.0, 1.0);
             snowMask = smoothstep(0.36, 0.60, snowMask + craggyBreak);
           } else {
             snowMask = smoothstep(0.35, 0.65, vHimSnowAttr + craggyBreak);
           }
           float frostLift = uSnowFrost * smoothstep(0.40, 0.72, slopeY) * smoothstep(14.0, 48.0, h) * 0.68;
           snowMask = clamp(snowMask + frostLift, 0.0, 1.0);

           // Fine 0.45m ice-flute normal perturbation combined with fractured rock crags
           float epsF = 0.45;
           float rockW = 1.0 - snowMask * 0.76;
           float fC = himIceFluteField(wp);
           float fX = himIceFluteField(wp + vec3(epsF, 0.0, 0.0));
           float fY = himIceFluteField(wp + vec3(0.0, epsF, 0.0));
           float fZ = himIceFluteField(wp + vec3(0.0, 0.0, epsF));
           vec3 fluteGrad = vec3(fX - fC, fY - fC, fZ - fC) / epsF;

           himWorldPerturb = -(rockGrad * 1.80 * rockW + fluteGrad * 1.75 * snowMask);
           vec3 pWN = himSafeNorm(wN + himWorldPerturb * 0.64);

           // Glacial white-blue snow with crisp blue-shadowed couloir & flute grooves
           float sastrugi = himFbm2(wp.xz * 0.22 + vec2(microNoise * 2.0));
           float fluteGroove = clamp(1.0 - fC, 0.0, 1.0) * snowMask;
           vec3 crispSnow = mix(vec3(0.84, 0.91, 0.99), vec3(0.97, 0.99, 1.00), sastrugi * 0.65 + 0.35);
           vec3 fluteIce = vec3(0.42, 0.63, 0.90);
           vec3 snowCol = mix(crispSnow, fluteIce, smoothstep(0.34, 0.84, fluteGroove) * 0.44 + vHimCrevice * 0.24);

           // Sculpted directional lighting + horizon self-shadowing + cool alpine sky-bounce
           vec3 sunD = himSafeNorm(uSunDir);
           float sunEastWestMix = smoothstep(-0.35, 0.35, sunD.x);
           float horizonShadow = mix(vHimHorizonOcc.x, vHimHorizonOcc.y, sunEastWestMix);
           vec3 alpineKey = himSafeNorm(vec3(sunD.x * 0.85 - 0.18, max(sunD.y, 0.32), max(sunD.z, 0.22)));
           float ndl = max(dot(pWN, alpineKey), 0.0);
           float litContrast = clamp(ndl * horizonShadow, 0.0, 1.0);
           float shadeContrast = mix(0.28, 1.24, smoothstep(0.03, 0.74, litContrast));

           float microAO = mix(1.0 - fluteGroove * 0.24, mix(0.66, 1.12, rC * 0.80), rockW);

           float highPeakMask = smoothstep(88.0, 178.0, h);
           himAlpenglowAdd = uAlpenglowColor * (uAlpenglowStrength * pow(max(litContrast, 0.0001), 1.55) * highPeakMask * snowMask * 0.50);

           vec3 viewD = himSafeNorm(cameraPosition - wp);
           vec3 halfV = himSafeNorm(alpineKey + viewD);
           float specGlint = pow(max(dot(pWN, halfV), 0.0001), 48.0) * snowMask * horizonShadow;
           float microSparkle = step(0.90, himNoise2(wp.xz * 2.1 + vec2(uWindTime * 0.04))) * snowMask * litContrast;
           himSnowGlint = uSunColor * (specGlint * 0.26 + microSparkle * 0.12) + vec3(0.78, 0.88, 1.0) * (uMoonGlint * specGlint * 0.38);

           vec3 finalAlb = mix(rockBlended, snowCol, snowMask) * shadeContrast * microAO;
           finalAlb = mix(
             finalAlb,
             finalAlb * vec3(0.64, 0.82, 1.15) + vec3(0.028, 0.060, 0.125) * snowMask,
             (1.0 - smoothstep(0.08, 0.54, litContrast)) * 0.60
           );
           diffuseColor.rgb = finalAlb * mix(0.92, 1.04, vColor.g);

           himBlendRough = mix(mix(0.90, clamp(rockR * 1.06, 0.62, 0.98), isCliff), mix(0.36, 0.20, fluteGroove), snowMask);
           vec3 snowNorm = himSafeNorm(vec3((sastrugi - 0.5) * 0.18, (microNoise - 0.5) * 0.16, 1.0));
           himBlendMapN = himSafeNorm(mix(rockN, snowNorm, snowMask * 0.70));
           himBlendAo = mix(mix(0.84, rockA, isCliff), 0.96, snowMask * 0.68);
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness * himBlendRough;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#if defined( USE_NORMALMAP_TANGENTSPACE )
           vec3 mapN = himBlendMapN;
           mapN.xy *= normalScale;
           normal = himSafeNorm( tbn * mapN );
         #endif
         normal = himSafeNorm( normal + (mat3(viewMatrix) * himWorldPerturb) * 0.48 );`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#ifdef USE_AOMAP
           float ambientOcclusion = ( himBlendAo - 1.0 ) * aoMapIntensity + 1.0;
           reflectedLight.indirectDiffuse *= ambientOcclusion;
         #endif`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `gl_FragColor.rgb += himAlpenglowAdd + himSnowGlint;
         #include <tonemapping_fragment>`,
      )
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        {
          vec3 toFrag = vHimWorldPos - cameraPosition;
          float fragDist = length(toFrag);
          vec3 rayDir = toFrag / max(fragDist, 0.0001);
          float fragH = max(vHimWorldPos.y, 0.0);
          float valleyClear = exp(-fragH * 0.011);
          float weatherFogLift = clamp((uHazeDensity - 0.0008) * 650.0, 0.0, 1.0);
          float heightAtten = mix(0.08 + 0.92 * valleyClear, 0.48 + 0.52 * valleyClear, weatherFogLift);
          float distStart = uIsAmphitheater > 0.5 ? 540.0 : 120.0;
          float opticalDepth = max(0.0, fragDist - distStart) * uHazeDensity * 0.56 * heightAtten;
          float hazeFactor = clamp(1.0 - exp(-opticalDepth), 0.0, mix(0.46, uMaxHaze, weatherFogLift));
          vec3 coolAlpineHaze = mix(uHazeColor, vec3(0.46, 0.64, 0.88), 0.22);
          float sunScatter = pow(max(dot(rayDir, himSafeNorm(uSunDir)), 0.0001), 4.5);
          vec3 aerialTint = mix(coolAlpineHaze, mix(coolAlpineHaze, uSunColor, 0.30), sunScatter * 0.48);
          vec3 aerialOut = linearToOutputTexel(vec4(aerialTint, 1.0)).rgb;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialOut, hazeFactor);
        }`,
      );
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Fast deterministic 2D value noise for amphitheater sculpting
function hash2(ix: number, iz: number): number {
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function vnoise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbmAmph(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += (vnoise2(x * freq + o * 11.3, z * freq - o * 7.1) * 2 - 1) * amp;
    norm += amp;
    freq *= 2.06;
    amp *= 0.49;
  }
  return norm > 0 ? sum / norm : 0;
}

function ridgedAmph(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let weight = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const n = vnoise2(x * freq + o * 17.1, z * freq - o * 9.7) * 2 - 1;
    let sig = Math.pow(Math.max(0, 1 - Math.abs(n)), 1.55);
    sig *= weight;
    weight = clamp01(sig * 1.75);
    sum += sig * amp;
    norm += amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Asymmetric elongated Himalayan massif ridges & glacial horns with wildly varied
 * height, strike azimuth, breadth, distance, and intersecting spur geometry (never uniform cones!).
 */
interface HimalayanRangeMassif {
  x: number;
  z: number;
  strikeRad: number; // ridge crest azimuth
  lenAlong: number; // ridge crest half-length
  lenCross: number; // flank width perpendicular to ridge
  height: number;
  power: number; // 0.92..1.35 varied crest sharpness vs broad shoulder
  twinSpire?: boolean;
  cirqueCarve?: number;
}

const HIMALAYAN_RANGE_MASSIFS: HimalayanRangeMassif[] = [
  // WNW Machapuchare & Annapurna Cluster (dramatic tall jagged wall + twin spire)
  { x: -1290, z: -1020, strikeRad: 0.42, lenAlong: 540, lenCross: 320, height: 312, power: 1.05, cirqueCarve: 0.35 },
  { x: -870, z: -1310, strikeRad: -0.35, lenAlong: 410, lenCross: 270, height: 348, power: 0.98, twinSpire: true, cirqueCarve: 0.25 },
  { x: -580, z: -1560, strikeRad: 0.28, lenAlong: 360, lenCross: 260, height: 286, power: 1.14, cirqueCarve: 0.30 },
  // Distant Northern Wall behind Everest (low pass keeping Everest towering cleanly)
  { x: -20, z: -1680, strikeRad: 0.08, lenAlong: 520, lenCross: 290, height: 245, power: 1.25 },
  // NE Makalu, Baruntse & Kanchenjunga Range (staggered distances & broad serrated massifs)
  { x: 540, z: -1540, strikeRad: -0.24, lenAlong: 440, lenCross: 280, height: 295, power: 1.08, cirqueCarve: 0.28 },
  { x: 960, z: -1360, strikeRad: 0.55, lenAlong: 510, lenCross: 310, height: 356, power: 0.96, cirqueCarve: 0.38 },
  { x: 1320, z: -860, strikeRad: 1.12, lenAlong: 430, lenCross: 275, height: 258, power: 1.18, cirqueCarve: 0.22 },
  // Eastern Rolwaling & Gaurishankar Ridge (varied lower pass -> broad massif)
  { x: 1520, z: -190, strikeRad: 1.48, lenAlong: 580, lenCross: 330, height: 278, power: 1.15, cirqueCarve: 0.32 },
  { x: 1410, z: 480, strikeRad: -1.18, lenAlong: 460, lenCross: 290, height: 215, power: 1.24 },
  { x: 1180, z: 980, strikeRad: -0.78, lenAlong: 520, lenCross: 310, height: 304, power: 1.04, cirqueCarve: 0.36 },
  // Southern Mahabharat / High Passes & Langtang Horizon (authentic wide variation 178m..296m)
  { x: 640, z: 1410, strikeRad: -0.34, lenAlong: 490, lenCross: 305, height: 234, power: 1.20, cirqueCarve: 0.20 },
  { x: 40, z: 1560, strikeRad: 0.14, lenAlong: 610, lenCross: 335, height: 292, power: 1.06, cirqueCarve: 0.34 },
  { x: -640, z: 1440, strikeRad: 0.58, lenAlong: 450, lenCross: 295, height: 196, power: 1.28 },
  { x: -1180, z: 1020, strikeRad: 0.88, lenAlong: 540, lenCross: 315, height: 288, power: 1.02, cirqueCarve: 0.30 },
  // Western Ganesh Himal & Manaslu Wall
  { x: -1480, z: 360, strikeRad: 1.36, lenAlong: 560, lenCross: 325, height: 264, power: 1.12, cirqueCarve: 0.26 },
  { x: -1540, z: -380, strikeRad: -1.32, lenAlong: 480, lenCross: 295, height: 226, power: 1.22 },
];

function evalRangeMassif(x: number, z: number, m: HimalayanRangeMassif): number {
  // Geological warp bends the strike line naturally so ridges curve & branch
  const warpX = fbmAmph(x * 0.0021, z * 0.0021, 2) * 58;
  const warpZ = fbmAmph(x * 0.0021 + 9.2, z * 0.0021 - 5.1, 2) * 58;
  const dx = x + warpX - m.x;
  const dz = z + warpZ - m.z;

  const cosA = Math.cos(m.strikeRad);
  const sinA = Math.sin(m.strikeRad);
  // u = along main serrated ridge crest; v = perpendicular slope face
  const u = dx * cosA + dz * sinA;
  const v = -dx * sinA + dz * cosA;

  const uNorm = Math.abs(u) / m.lenAlong;
  const vNorm = Math.abs(v) / m.lenCross;
  if (uNorm >= 1.18 || vNorm >= 1.18) return 0;

  // Elongated ridge envelope: stays high along the ridge spine (u) while dropping steeply on flanks (v)
  const crestDrop = clamp01(1 - Math.pow(uNorm, 1.65));
  const flankDrop = clamp01(1 - vNorm);

  // Branching transverse spurs radiating off the main ridge spine
  const spurWave = ridgedAmph(u * 0.0052 + m.strikeRad, v * 0.0038, 3);
  const flankWithSpurs = clamp01(flankDrop + (spurWave - 0.42) * 0.22 * (1 - flankDrop * 0.5));

  // Asymmetric ridge height modulated by serrated crest sub-peaks (eliminates single pointy ice-cream top!)
  const crestSubPeaks =
    0.76 +
    0.24 * Math.sin(u * 0.0095 + m.strikeRad * 2.3) * 0.5 +
    0.26 * ridgedAmph(u * 0.0046 + 1.9, m.strikeRad * 3.1, 3);
  let h =
    Math.pow(crestDrop, 0.85) *
    Math.pow(flankWithSpurs, m.power) *
    m.height *
    clamp01(crestSubPeaks);

  // Machapuchare Fishtail twin-spire notch
  if (m.twinSpire && uNorm < 0.55 && vNorm < 0.65) {
    const notch = Math.exp(-Math.pow(u / 42, 2)) * (1 - smoothstep(0.12, 0.55, vNorm));
    const twinL = Math.exp(-Math.pow((u + 46) / 48, 2)) * 42;
    const twinR = Math.exp(-Math.pow((u - 48) / 48, 2)) * 34;
    h = h - notch * 48 + (twinL + twinR) * (1 - smoothstep(0.15, 0.62, vNorm));
  }

  // Glacial cirque bowl bitten out of one side of the flank for authentic carved mountain asymmetry
  if (m.cirqueCarve && v > -35 && uNorm < 0.65) {
    const cirqueMask =
      Math.exp(-Math.pow((u - 32) / (m.lenAlong * 0.34), 2)) *
      Math.exp(-Math.pow((v - m.lenCross * 0.28) / (m.lenCross * 0.32), 2));
    h *= 1 - cirqueMask * m.cirqueCarve;
  }

  // Deep multi-octave ridged arêtes & couloir gullies
  const peakRibs =
    (ridgedAmph(x * 0.0042 + m.strikeRad, z * 0.0042, 4) - 0.40) *
    34 *
    smoothstep(0.08, 0.72, crestDrop * flankWithSpurs);
  const fineSpurs =
    (ridgedAmph(x * 0.0095 - m.strikeRad, z * 0.0095 + 3.7, 3) - 0.44) *
    15 *
    smoothstep(0.15, 0.78, flankWithSpurs);

  return Math.max(0, h + peakRibs + fineSpurs);
}

/**
 * Builds the 360-degree Multi-Tier Nepali Himalayan Mountain Range surrounding the valley
 * at 920m–1860m radius with continuous serrated tectonic ridges, staggered varied peaks,
 * Mahabharat foothills, geometric crevice/ridge exposure attributes, and horizon self-shadowing.
 */
export function createHimalayanAmphitheater(textures: ProceduralTextureSet): THREE.Mesh {
  const segR = 148;
  const segA = 760;
  const rInner = 920;
  const rOuter = 1860;

  const vertCount = (segR + 1) * (segA + 1);
  const positions = new Float32Array(vertCount * 3);
  const heights = new Float32Array(vertCount);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const terrainMix = new Float32Array(vertCount * 3);
  const snowMask = new Float32Array(vertCount);
  const horizonOcc = new Float32Array(vertCount * 2);
  const crevices = new Float32Array(vertCount);
  const ridgeExposure = new Float32Array(vertCount);
  const indices: number[] = [];

  for (let ir = 0; ir <= segR; ir++) {
    const vr = ir / segR;
    const r = rInner + Math.pow(vr, 1.05) * (rOuter - rInner);

    for (let ia = 0; ia <= segA; ia++) {
      const va = ia / segA;
      const theta = va * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      const idx = ir * (segA + 1) + ia;
      uvs[idx * 2] = va * 32;
      uvs[idx * 2 + 1] = vr * 12;

      const ridge = ridgedAmph(x * 0.0034, z * 0.0034, 4);
      const fineRidge = ridgedAmph(x * 0.0086 + 5.1, z * 0.0086 - 3.4, 3);
      const macroVar = fbmAmph(x * 0.0014, z * 0.0014, 3);

      // Tier 1 (925m – 1195m): Varied Mahabharat foothills & river gorges (never uniform wall)
      const tier1Env = smoothstep(925, 1020, r) * (1 - smoothstep(1135, 1280, r) * 0.35);
      const riverGorgeCut =
        Math.exp(-Math.pow((x - 16) / 72, 2)) * (z < -850 ? 0.58 : z > 850 ? 0.44 : 0);
      const foothillUndul = 0.72 + 0.38 * (macroVar * 0.5 + 0.5);
      const tier1H =
        tier1Env * foothillUndul * (20 + ridge * 62 + fineRidge * 22) * (1 - riverGorgeCut);

      // Tier 2 (1060m – 1500m): Jagged intermediate slate/granite spurs & high passes
      const tier2Env = smoothstep(1060, 1200, r) * (1 - smoothstep(1400, 1560, r) * 0.25);
      const mass2Fold = ridgedAmph(x * 0.0024 + 1.9, z * 0.0024 + 4.3, 4);
      const passSaddle = 0.66 + 0.46 * clamp01(Math.sin(theta * 3.0 + macroVar * 2.2) * 0.5 + 0.5);
      const tier2H = tier2Env * passSaddle * (56 + mass2Fold * 108 + fineRidge * 34);

      // Tier 3 (1260m – 1860m): Continuous jagged Great Himalaya Spine + Elongated Massif Ridges
      const tier3Env = smoothstep(1260, 1430, r) * (1 - smoothstep(1795, 1860, r));
      let massifMax = 0;
      for (let mIdx = 0; mIdx < HIMALAYAN_RANGE_MASSIFS.length; mIdx++) {
        massifMax = Math.max(massifMax, evalRangeMassif(x, z, HIMALAYAN_RANGE_MASSIFS[mIdx]));
      }
      // Continuous jagged tectonic backbone varying naturally in height between 110m saddles and 255m ridges
      const spineWarpTheta = theta + macroVar * 0.28;
      const spineMod =
        0.58 +
        0.26 * Math.sin(spineWarpTheta * 5.0 + 0.4) +
        0.16 * Math.cos(spineWarpTheta * 9.0 - 1.1);
      const spineFold = ridgedAmph(x * 0.0022 - 2.2, z * 0.0022 + 6.7, 4);
      const chainSpine =
        tier3Env * clamp01(spineMod) * (112 + spineFold * 138 + fineRidge * 44);

      const outerFade = 1 - smoothstep(1800, 1860, r);
      const skirtDrop = r < 960 ? -5.0 * (1 - smoothstep(920, 960, r)) : -2.5;

      // Carve clean sky window directly behind the 3-layer Everest & Nuptse massif
      const everestCorridor =
        z < -680
          ? (1 - smoothstep(340, 740, Math.abs(x))) * smoothstep(-680, -960, z)
          : 0;
      const rawPeakH = Math.max(tier1H, tier2H, chainSpine, massifMax * smoothstep(1150, 1340, r));
      const sculptedH = rawPeakH * (1 - everestCorridor * 0.86);
      const finalY = skirtDrop + outerFade * sculptedH;

      heights[idx] = finalY;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = finalY;
      positions[idx * 3 + 2] = z;

      const grassW = 1 - smoothstep(16, 48, finalY);
      const rockW = smoothstep(32, 78, finalY);
      const pebbleW = Math.max(0, 1 - grassW - rockW);
      const wSum = grassW + pebbleW + rockW || 1;
      terrainMix[idx * 3] = grassW / wSum;
      terrainMix[idx * 3 + 1] = pebbleW / wSum;
      terrainMix[idx * 3 + 2] = rockW / wSum;

      const snowAttr = smoothstep(86, 152, finalY);
      snowMask[idx] = snowAttr;
      colors[idx * 3] = 0.94;
      colors[idx * 3 + 1] = 0.96;
      colors[idx * 3 + 2] = 0.98;
    }
  }

  // Compute O(1) crevice occlusion, ridge exposure, and dual-azimuth horizon self-shadowing across the ring
  const stride = segA + 1;
  const nearR = 2;
  const nearA = 2;
  const broadR = 5;
  const broadA = 5;

  for (let ir = 0; ir <= segR; ir++) {
    const irN0 = Math.max(0, ir - nearR);
    const irN1 = Math.min(segR, ir + nearR);
    const irB0 = Math.max(0, ir - broadR);
    const irB1 = Math.min(segR, ir + broadR);

    for (let ia = 0; ia <= segA; ia++) {
      const idx = ir * stride + ia;
      const wy = heights[idx];

      const iaN0 = (ia - nearA + segA) % segA;
      const iaN1 = (ia + nearA) % segA;
      const iaB0 = (ia - broadA + segA) % segA;
      const iaB1 = (ia + broadA) % segA;

      const nNear =
        (heights[ir * stride + iaN0] +
          heights[ir * stride + iaN1] +
          heights[irN0 * stride + ia] +
          heights[irN1 * stride + ia]) *
        0.25;
      const nBroad =
        (heights[ir * stride + iaB0] +
          heights[ir * stride + iaB1] +
          heights[irB0 * stride + ia] +
          heights[irB1 * stride + ia]) *
        0.25;
      const avgSurround = nNear * 0.56 + nBroad * 0.44;
      crevices[idx] = clamp01((avgSurround - wy) / 9.5);
      ridgeExposure[idx] = clamp01((wy - avgSurround) / 8.0);

      // Fast directional horizon occlusion along -azimuth (West sun) and +azimuth (East sun) + radial outer peaks
      let maxOccW = 0;
      let maxOccE = 0;
      for (let s = 1; s <= 5; s++) {
        const dA = s * 3;
        const dR = Math.min(segR, ir + s * 3);
        const hW = heights[dR * stride + ((ia - dA + segA) % segA)];
        const diffW = hW - (wy + s * 14);
        if (diffW > 0) maxOccW = Math.max(maxOccW, clamp01(diffW / 32));

        const hE = heights[dR * stride + ((ia + dA) % segA)];
        const diffE = hE - (wy + s * 14);
        if (diffE > 0) maxOccE = Math.max(maxOccE, clamp01(diffE / 32));
      }
      horizonOcc[idx * 2] = 1 - maxOccW * 0.72;
      horizonOcc[idx * 2 + 1] = 1 - maxOccE * 0.72;
    }
  }

  for (let ir = 0; ir < segR; ir++) {
    for (let ia = 0; ia < segA; ia++) {
      const a = ir * (segA + 1) + ia;
      const b = (ir + 1) * (segA + 1) + ia;
      const c = (ir + 1) * (segA + 1) + (ia + 1);
      const d = ir * (segA + 1) + (ia + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(), 2));
  geo.setAttribute('aTerrainMix', new THREE.BufferAttribute(terrainMix, 3));
  geo.setAttribute('aSnowMask', new THREE.BufferAttribute(snowMask, 1));
  geo.setAttribute('aHorizonOcc', new THREE.BufferAttribute(horizonOcc, 2));
  geo.setAttribute('aCrevice', new THREE.BufferAttribute(crevices, 1));
  geo.setAttribute('aRidgeExposure', new THREE.BufferAttribute(ridgeExposure, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.88,
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.03,
    side: THREE.FrontSide,
    fog: false,
  });
  applyHimalayanTerrainShader(mat, textures, { isAmphitheater: true });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.skipNavMesh = true;
  mesh.userData.nonCollidable = true;
  return mesh;
}
