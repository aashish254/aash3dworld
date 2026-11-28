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
 * Custom GPU Tri-Planar Slope & Altitude Terrain Shader for the Nepal Himalayas:
 * - Valley Floor (0m–25m): lush Himalayan meadow grass, moss, footpaths
 * - Sub-Alpine Forest Zone (25m–85m): pine-needle forest humus + stepped Khet/Bari terraces
 * - Vertical Cliff Faces (slope > 42 deg, worldNormal.y < 0.743): exposed dark-grey & warm-ochre
 *   stratified Himalayan granite with horizontal sedimentary bands + vertical fractures, zero snow sticking
 * - Alpine & Snow Zone (> 85m on gentle/moderate slopes): wind-carved snowfields, blue-ice glacial
 *   subsurface scattering in shaded crevices, crisp specular highlights, Dawn/Dusk alpenglow,
 *   Night moonlight glint, and Snow-weather frost.
 */
export function applyHimalayanTerrainShader(
  mat: THREE.MeshStandardMaterial,
  textures: ProceduralTextureSet,
  opts: { isAmphitheater?: boolean } = {},
): void {
  const isAmphitheater = Boolean(opts.isAmphitheater);
  mat.customProgramCacheKey = () =>
    isAmphitheater ? 'himalaya-triplanar-amphitheater-v7' : 'himalaya-triplanar-peak-v7';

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
      varying vec3 vHimWorldPos;
      varying vec3 vHimWorldNormal;
      varying float vHimSnowAttr;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vHimSnowAttr = aSnowMask;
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
        float v = himNoise2(p) * 0.58;
        v += himNoise2(p * 2.17 + vec2(5.2, 8.7)) * 0.28;
        v += himNoise2(p * 4.41 + vec2(1.9, 3.3)) * 0.14;
        return v;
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
         {
           vec3 wp = vHimWorldPos;
           vec3 wN = normalize(vHimWorldNormal);
           vec3 wPow = pow(abs(wN), vec3(4.0));
           wPow /= max(wPow.x + wPow.y + wPow.z, 0.0001);

           float h = wp.y;
           float slopeY = clamp(wN.y, 0.0, 1.0);
           // Steep cliff threshold: cos(44 deg) = 0.719
           float isCliff = 1.0 - smoothstep(0.56, 0.75, slopeY);
           float macroNoise = himFbm2(wp.xz * 0.022);
           float microNoise = himFbm2(wp.xz * 0.19 + vec2(11.3, 4.7));

           // Tri-planar textures
           float rockScale = uIsAmphitheater > 0.5 ? 0.011 : 0.044;
           vec3 grassAlb = sampleTriplanar(uGrassMap, wp, wPow, 0.085).rgb;
           vec3 pebAlb = sampleTriplanar(uPebbleMap, wp, wPow, 0.075).rgb;
           vec3 rockAlb = sampleTriplanar(uRockMap, wp, wPow, rockScale).rgb;
           vec3 rockN = normalize(sampleTriplanar(uRockNormal, wp, wPow, rockScale).xyz * 2.0 - 1.0);
           float rockR = sampleTriplanar(uRockRough, wp, wPow, rockScale).g;
           float rockA = sampleTriplanar(uRockAo, wp, wPow, rockScale).r;

           // 1. Valley Meadow (0-25m)
           float valleyW = 1.0 - smoothstep(16.0, 30.0, h);
           vec3 meadowCol = grassAlb * mix(vec3(0.72, 0.86, 0.58), vec3(0.88, 0.94, 0.68), macroNoise);

           // 2. Sub-Alpine Forest Zone (25-82m): deep pine humus, dark rhododendron foliage & terraced foothills
           float forestW = smoothstep(16.0, 30.0, h) * (1.0 - smoothstep(66.0, 88.0, h));
           float terraceStep = smoothstep(0.35, 0.65, fract(h * 0.42 + macroNoise * 0.35));
           vec3 forestCol = mix(grassAlb * vec3(0.28, 0.39, 0.24), pebAlb * vec3(0.38, 0.35, 0.30), 0.36 + terraceStep * 0.20);
           if (uIsAmphitheater > 0.5 && h < 70.0) {
             float terraceBand = smoothstep(0.74, 0.96, sin(h * 2.15 + macroNoise * 3.0) * 0.5 + 0.5);
             forestCol = mix(forestCol, grassAlb * vec3(0.50, 0.60, 0.32), terraceBand * 0.44 * (1.0 - isCliff));
           }

           // 3. Dark Slate-Charcoal Everest Granite & Pale Limestone Yellow-Band Strata
           float strataWarp = himFbm2(wp.xz * 0.009) * 3.8 + wp.z * 0.012;
           float strataWave = sin(h * 0.34 + wp.x * 0.024 + strataWarp) * 0.5 + 0.5;
           float fracture = smoothstep(0.54, 0.90, sin(wp.x * 0.44 + wp.z * 0.41 + microNoise * 4.4) * 0.5 + 0.5);
           vec3 darkGranite = rockAlb * vec3(0.085, 0.11, 0.16);
           vec3 ochreBand = rockAlb * vec3(0.36, 0.38, 0.42);
           vec3 cliffCol = mix(darkGranite, ochreBand, smoothstep(0.45, 0.85, strataWave) * 0.38);
           cliffCol *= mix(0.58, 1.12, 1.0 - fracture * 0.46);
           cliffCol *= mix(0.72, 1.12, rockA);

           // Alpine talus rock transition (68m-92m)
           float alpineRockW = smoothstep(64.0, 88.0, h);
           vec3 baseGround = meadowCol * valleyW + forestCol * forestW + cliffCol * 0.88 * alpineRockW;
           float groundNorm = max(valleyW + forestW + alpineRockW, 0.001);
           baseGround /= groundNorm;

           // Blend steep walls cleanly onto stratified granite
           vec3 rockBlended = mix(baseGround, cliffCol, clamp(isCliff + alpineRockW * 0.68, 0.0, 1.0));

           // 4. Alpine & Snow Zone: Dark-granite Everest faces with broken snow couloirs, fractured strata ledges, & Western Cwm glacier
           float ridgeRib = smoothstep(0.46, 0.80, himFbm2(wp.xz * 0.052 + vec2(0.0, h * 0.014)));
           float snowMask = 0.0;
           if (uIsAmphitheater > 0.5) {
             float altSnow = smoothstep(88.0, 152.0, h + (macroNoise - 0.5) * 28.0);
             float slopeRetention = smoothstep(0.50, 0.74, slopeY);
             float couloirSnow = ridgeRib * smoothstep(0.36, 0.64, slopeY) * smoothstep(95.0, 165.0, h) * 0.86;
             snowMask = clamp(max(altSnow * slopeRetention, couloirSnow), 0.0, 1.0);
           } else {
             // Everest flagship: fractured charcoal-granite SW face broken by vertical couloir gullies, diagonal ribs, & fine snow ledges
             float rockBreak = himFbm2(wp.xz * 0.042 + vec2(h * 0.018, -h * 0.012));
             float fineWarp = himFbm2(wp.xz * 0.095) * 4.5;
             float tiltH = h + (wp.x - 24.0) * 0.14 + fineWarp;
             float strataSnow = smoothstep(0.56, 0.88, sin(tiltH * 0.74) * 0.5 + 0.5)
               * smoothstep(0.32, 0.66, rockBreak)
               * smoothstep(0.34, 0.64, slopeY)
               * smoothstep(104.0, 148.0, h);
             // Diagonal gullies radiating down the SW & W flanks
             float diagCouloir = smoothstep(0.52, 0.82, himFbm2(vec2((wp.x - 24.0) * 0.055 + h * 0.016, (wp.z + 618.0) * 0.055)))
               * smoothstep(0.42, 0.70, slopeY)
               * smoothstep(94.0, 146.0, h);
             // Bold dark central SW granite pillar rising toward the apex
             float swPillar = exp(-pow((wp.x - 26.0) / 34.0, 2.0)) * smoothstep(-620.0, -520.0, wp.z) * smoothstep(108.0, 145.0, h) * (1.0 - smoothstep(196.0, 214.0, h));
             // Thick glacier snow strictly in lower-left Western Cwm / Nuptse fluted wall
             float cwmGlacier = smoothstep(4.0, -64.0, wp.x) * smoothstep(68.0, 90.0, h) * (1.0 - smoothstep(118.0, 144.0, h)) * smoothstep(0.46, 0.74, slopeY);
             // Dark foreground rock spur on right stays starkly dark granite
             float rightDarkSpur = smoothstep(95.0, 145.0, wp.x) * smoothstep(-570.0, -505.0, wp.z) * (1.0 - smoothstep(102.0, 130.0, h));
             float gentleSnow = smoothstep(142.0, 204.0, h) * smoothstep(0.82, 0.93, slopeY);
             float summitCrown = smoothstep(198.0, 215.0, h) * smoothstep(0.48, 0.74, slopeY);
             snowMask = clamp(max(max(gentleSnow, summitCrown), max(max(max(ridgeRib * 0.88, diagCouloir * 0.92), strataSnow * 0.78), cwmGlacier)), 0.0, 1.0);
             snowMask *= (1.0 - swPillar * 0.56);
             snowMask *= (1.0 - rightDarkSpur * 0.84);
             snowMask *= smoothstep(0.28, 0.48, slopeY);
           }
           float frostLift = uSnowFrost * smoothstep(0.40, 0.72, slopeY) * smoothstep(14.0, 48.0, h) * 0.68;
           snowMask = clamp(snowMask + frostLift, 0.0, 1.0);

           // Crisp white Himalayan snowfields + blue-ice glacial subsurface tint in shaded flutes
           float sastrugi = sin(wp.x * 0.34 - wp.z * 0.28 + microNoise * 2.6) * 0.5 + 0.5;
           float blueIceMask = smoothstep(0.16, 0.78, 1.0 - rockA) * smoothstep(96.0, 165.0, h) * 0.58;
           vec3 crispSnow = mix(vec3(0.86, 0.92, 0.99), vec3(0.98, 0.99, 1.00), sastrugi * 0.62 + 0.38);
           vec3 glacialIce = vec3(0.56, 0.78, 0.96);
           vec3 snowCol = mix(crispSnow, glacialIce, blueIceMask * 0.46);

           // Sunlit-snow-only Dawn/Dusk Alpenglow (never turns mid-altitude granite cliffs reddish!)
           vec3 sunD = normalize(uSunDir);
           float sunFacing = clamp(dot(wN, sunD) * 0.85 + 0.15, 0.0, 1.0);
           float highPeakMask = smoothstep(92.0, 172.0, h);
           himAlpenglowAdd = uAlpenglowColor * (uAlpenglowStrength * pow(sunFacing, 1.8) * highPeakMask * snowMask * 0.44);

           // Specular snow sparkle & moonlight silver glint
           vec3 viewD = normalize(cameraPosition - wp);
           vec3 halfV = normalize(sunD + viewD);
           float specGlint = pow(max(dot(wN, halfV), 0.0), 42.0) * snowMask;
           float microSparkle = step(0.88, himNoise2(wp.xz * 2.4 + vec2(uWindTime * 0.05))) * snowMask;
           himSnowGlint = uSunColor * (specGlint * 0.24 + microSparkle * 0.12) + vec3(0.78, 0.88, 1.0) * (uMoonGlint * specGlint * 0.38);

           vec3 finalAlb = mix(rockBlended, snowCol, snowMask);
           diffuseColor.rgb = finalAlb * mix(0.88, 1.06, vColor.g);

           himBlendRough = mix(mix(0.90, clamp(rockR * 1.08, 0.58, 0.98), isCliff), mix(0.36, 0.22, blueIceMask), snowMask);
           vec3 snowNorm = normalize(vec3((sastrugi - 0.5) * 0.16, (microNoise - 0.5) * 0.14, 1.0));
           himBlendMapN = normalize(mix(rockN, snowNorm, snowMask * 0.82));
           himBlendAo = mix(mix(0.86, rockA, isCliff), 0.96, snowMask * 0.72);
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
           normal = normalize( tbn * mapN );
         #endif`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#ifdef USE_AOMAP
           float ambientOcclusion = ( himBlendAo - 1.0 ) * aoMapIntensity + 1.0;
           reflectedLight.indirectDiffuse *= ambientOcclusion;
         #endif`,
      )
      .replace(
        '#include <dithering_fragment>',
        `gl_FragColor.rgb += himAlpenglowAdd + himSnowGlint;
         #include <dithering_fragment>`,
      )
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        {
          vec3 toFrag = vHimWorldPos - cameraPosition;
          float fragDist = length(toFrag);
          vec3 rayDir = toFrag / max(fragDist, 0.0001);
          float camH = max(cameraPosition.y, -2.0);
          float fragH = max(vHimWorldPos.y, -2.0);
          float avgH = mix(camH, fragH, 0.45);
          float heightAtten = exp(-max(0.0, avgH + 1.5) * uHeightFalloff);
          float distStart = uIsAmphitheater > 0.5 ? 540.0 : 120.0;
          float densityScale = uIsAmphitheater > 0.5 ? 0.28 : 0.48;
          float opticalDepth = max(0.0, fragDist - distStart) * uHazeDensity * densityScale * (0.25 + 0.75 * heightAtten);
          float hazeFactor = clamp(1.0 - exp(-opticalDepth), 0.0, uMaxHaze * 0.54);
          float sunScatter = pow(max(dot(rayDir, normalize(uSunDir)), 0.0), 5.0);
          vec3 aerialTint = mix(uHazeColor, mix(uHazeColor, uSunColor, 0.35), sunScatter * 0.55);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialTint, hazeFactor);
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

function sharpRidge(angle: number, count: number, phase: number): number {
  return Math.pow(Math.max(0, 1 - Math.abs(Math.sin(angle * count * 0.5 + phase))), 1.65);
}

function ridgedHarmonic(x: number, z: number): number {
  const n1 = 1 - Math.abs(Math.sin(x * 0.0068 + Math.cos(z * 0.0058) * 1.45));
  const n2 = 1 - Math.abs(Math.sin(x * 0.016 - z * 0.013 + 0.8));
  const n3 = 1 - Math.abs(Math.cos(x * 0.036 + z * 0.032 - 0.6));
  const n4 = 1 - Math.abs(Math.sin(x * 0.072 - z * 0.064));
  return Math.pow(n1, 1.45) * 0.48 + Math.pow(n2, 1.35) * 0.28 + n3 * 0.16 + n4 * 0.08;
}

interface IconicPeakSpec {
  x: number;
  z: number;
  rx: number;
  rz: number;
  height: number;
  ridgeCount: number;
  phase: number;
  twinSplit?: boolean;
  flutedGlacier?: boolean;
}

const GREAT_HIMALAYA_PEAKS: IconicPeakSpec[] = [
  // Machapuchare ("Fishtail" Twin Spire in WNW - broader massif shoulders so it reads like natural Himalayan ridges)
  { x: -860, z: -1280, rx: 325, rz: 245, height: 348, ridgeCount: 5, phase: 0.3, twinSplit: true },
  // Annapurna South & Fang flanking West-NW
  { x: -1245, z: -965, rx: 335, rz: 255, height: 342, ridgeCount: 5, phase: 1.1 },
  // Ama Dablam (NNW serrated ridge flanking far left of Everest)
  { x: -460, z: -1490, rx: 320, rz: 245, height: 356, ridgeCount: 5, phase: 0.7, flutedGlacier: true },
  // Distant Great Himalaya Wall behind Everest (kept subtle behind flagship summit)
  { x: -30, z: -1620, rx: 360, rz: 270, height: 362, ridgeCount: 5, phase: 0.2 },
  { x: 420, z: -1510, rx: 345, rz: 260, height: 358, ridgeCount: 5, phase: 1.9, flutedGlacier: true },
  // Makalu / Kanchenjunga East-NE massifs
  { x: 840, z: -1280, rx: 325, rz: 250, height: 346, ridgeCount: 5, phase: 2.4 },
  { x: 1235, z: -895, rx: 315, rz: 255, height: 338, ridgeCount: 5, phase: 0.9 },
  // Eastern, Southern & Western flanking snow massifs completing the 360 amphitheater
  { x: 1475, z: -255, rx: 290, rz: 280, height: 325, ridgeCount: 4, phase: 1.5 },
  { x: 1365, z: 590, rx: 295, rz: 280, height: 318, ridgeCount: 5, phase: 2.1 },
  { x: 790, z: 1290, rx: 315, rz: 270, height: 316, ridgeCount: 4, phase: 0.5 },
  { x: -80, z: 1505, rx: 335, rz: 260, height: 328, ridgeCount: 5, phase: 1.8 },
  { x: -900, z: 1225, rx: 305, rz: 270, height: 318, ridgeCount: 4, phase: 2.7 },
  { x: -1435, z: 505, rx: 300, rz: 280, height: 326, ridgeCount: 5, phase: 0.4 },
  { x: -1485, z: -310, rx: 295, rz: 275, height: 338, ridgeCount: 4, phase: 1.4 },
];

function evalIconicPeak(x: number, z: number, p: IconicPeakSpec): number {
  const dx = (x - p.x) / p.rx;
  const dz = (z - p.z) / p.rz;
  const r = Math.hypot(dx, dz);
  if (r >= 1.15) return 0;

  const angle = Math.atan2(dz, dx);
  const majorArete = 0.28 * sharpRidge(angle, p.ridgeCount, p.phase);
  const crossArete = 0.14 * sharpRidge(angle, p.ridgeCount + 2, -p.phase * 0.7);
  const effR = clamp01(r / (0.88 + majorArete + crossArete));
  let h = Math.pow(Math.max(0, 1 - effR), 1.48) * p.height;

  // Machapuchare Fishtail twin-spire notch
  if (p.twinSplit && r < 0.48) {
    const notch = Math.exp(-Math.pow((x - p.x) / 34, 2)) * (1 - smoothstep(0.1, 0.48, r));
    const twinL = Math.exp(-Math.pow((x - (p.x - 38)) / 36, 2)) * 46;
    const twinR = Math.exp(-Math.pow((x - (p.x + 38)) / 36, 2)) * 42;
    h = h - notch * 58 + (twinL + twinR) * (1 - smoothstep(0.12, 0.52, r));
  }

  // Ama Dablam fluted snow ridges & cirque ribs
  if (p.flutedGlacier && r < 0.80) {
    const flutes = Math.abs(Math.sin(angle * 16 + r * 5.0)) * 20 * (1 - smoothstep(0.15, 0.80, r));
    h += flutes;
  }

  // Wind-carved snow couloirs & glacial cirques
  const couloir = Math.pow(Math.abs(Math.sin(angle * 7.0 + r * 5.5)), 1.35) * 18.0 * smoothstep(0.18, 0.75, 1 - effR);
  return Math.max(0, h - couloir * 0.65);
}

/**
 * Builds the 360-degree Three-Tier Nepali Himalayan Mountain Amphitheater surrounding the valley
 * at 820m–1780m radius (vast open horizon separating temples from the Mahabharat foothills and Great Himalaya wall).
 */
export function createHimalayanAmphitheater(textures: ProceduralTextureSet): THREE.Mesh {
  const segR = 104;
  const segA = 400;
  const rInner = 920;
  const rOuter = 1860;

  const vertCount = (segR + 1) * (segA + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const terrainMix = new Float32Array(vertCount * 3);
  const snowMask = new Float32Array(vertCount);
  const indices: number[] = [];

  for (let ir = 0; ir <= segR; ir++) {
    const vr = ir / segR;
    // Non-linear radial distribution puts higher resolution on Tier 2/3 jagged spires
    const r = rInner + Math.pow(vr, 1.06) * (rOuter - rInner);

    for (let ia = 0; ia <= segA; ia++) {
      const va = ia / segA;
      const theta = va * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      const idx = ir * (segA + 1) + ia;
      uvs[idx * 2] = va * 28;
      uvs[idx * 2 + 1] = vr * 10;

      const ridge = ridgedHarmonic(x, z);

      // Tier 1 (925m – 1170m): Mahabharat terraced green foothills & deep river gorges
      const tier1Env = smoothstep(925, 1010, r) * (1 - smoothstep(1135, 1270, r) * 0.35);
      const riverGorgeCut =
        Math.exp(-Math.pow((x - 16) / 68, 2)) * (z < -850 ? 0.55 : z > 850 ? 0.42 : 0);
      const tier1H =
        tier1Env * (28 + ridge * 56 + Math.sin(theta * 14) * 11) * (1 - riverGorgeCut);

      // Tier 2 (1080m – 1470m): Jagged dark-granite rocky massifs & scree saddles
      const tier2Env = smoothstep(1080, 1200, r) * (1 - smoothstep(1380, 1540, r) * 0.25);
      const mass2Fold = Math.pow(1 - Math.abs(Math.sin(theta * 13 + ridge * 2.4)), 1.55);
      const tier2H = tier2Env * (76 + mass2Fold * 118 + ridge * 58);

      // Tier 3 (1310m – 1860m): Towering Great Himalaya Snow Peaks
      const tier3Env = smoothstep(1310, 1450, r) * (1 - smoothstep(1795, 1860, r));
      let iconicSum = 0;
      for (let pIdx = 0; pIdx < GREAT_HIMALAYA_PEAKS.length; pIdx++) {
        iconicSum = Math.max(iconicSum, evalIconicPeak(x, z, GREAT_HIMALAYA_PEAKS[pIdx]));
      }
      const northBoost = z < -550 ? 1.0 : 0.78;
      const chainSpine =
        tier3Env * northBoost * (138 + Math.pow(1 - Math.abs(Math.sin(theta * 11 + 0.5)), 1.75) * 165 + ridge * 78);

      const outerFade = 1 - smoothstep(1800, 1860, r);
      const skirtDrop = r < 960 ? -5.0 * (1 - smoothstep(920, 960, r)) : -2.5;
      const finalY =
        skirtDrop +
        outerFade * Math.max(tier1H, tier2H, chainSpine, iconicSum * smoothstep(1180, 1360, r));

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

      // Color modulation hint (neutralized so shader drives altitude + slope realism)
      const snowAttr = smoothstep(72, 128, finalY);
      snowMask[idx] = snowAttr;
      colors[idx * 3] = 0.94;
      colors[idx * 3 + 1] = 0.96;
      colors[idx * 3 + 2] = 0.98;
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
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.78,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.03,
    side: THREE.FrontSide,
  });
  applyHimalayanTerrainShader(mat, textures, { isAmphitheater: true });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.skipNavMesh = true;
  mesh.userData.nonCollidable = true;
  return mesh;
}
