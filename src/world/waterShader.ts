import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export interface WaterShaderOptions {
  mode: 'river' | 'lake' | 'pond';
  shape?: 'rect' | 'circle';
  innerRadius?: number;
  maxRadius?: number;
  flowSpeed?: number;
  shallowTint?: THREE.ColorRepresentation;
  deepTint?: THREE.ColorRepresentation;
  clearBasin?: boolean;
  causticScale?: number;
  depthScale?: number;
}

export interface UnderwaterBedCausticOptions {
  waterY?: number;
  causticScale?: number;
  strength?: number;
  baseLift?: number;
  tint?: THREE.ColorRepresentation;
}

export const WATER_RIPPLE_COUNT = 12;

const rippleSlots: THREE.Vector4[] = Array.from(
  { length: WATER_RIPPLE_COUNT },
  () => new THREE.Vector4(0, 0, -999, 0),
);
let rippleCursor = 0;
let lastRippleTime = -10;

export const WATER_INTERACTION_UNIFORMS = {
  uWaterRipples: { value: rippleSlots },
};

export const REFLECTIVE_WATER_ENV_UNIFORMS = {
  uWaterTime: { value: 0 },
  uRainIntensity: { value: 0 },
  uSkyColor: { value: new THREE.Color('#9ec4de') },
  uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.35).normalize() },
  uSunColor: { value: new THREE.Color('#fff2dc') },
  uFogColor: { value: new THREE.Color('#c9dfef') },
  uFogDensity: { value: 0.0022 },
  uPlayerWaterPos: { value: new THREE.Vector3(0, -999, 0) },
  uPlayerWaterSpeed: { value: 0 },
  uPlayerPondProximity: { value: 0 },
};

let isRenderingPlanarReflection = false;
let nextSoftReflectorSlot = 0;
let lastSoftReflectorRenderMs = -1000;
const _camDeltaPos = new THREE.Vector3();
const registeredReflectors: Array<{ anchorPos: THREE.Vector3; maxActiveDistSq: number }> = [];

/**
 * Returns true if any planar Reflector water surface is within its active rendering distance
 * of the camera, so callers can avoid hiding off-camera geometry that may appear in reflections.
 */
export function hasActiveReflectorNear(cameraPos: THREE.Vector3): boolean {
  for (let i = 0; i < registeredReflectors.length; i++) {
    const entry = registeredReflectors[i];
    if (cameraPos.distanceToSquared(entry.anchorPos) <= entry.maxActiveDistSq) {
      return true;
    }
  }
  return false;
}

export function resetRegisteredReflectors(): void {
  registeredReflectors.length = 0;
}

/**
 * Shared GLSL Voronoi cellular water caustic & optical refraction functions.
 * Produces crisp intersecting sunlit caustic webs with pinched glowing nodes
 * and soft turquoise dispersion halos across all water surfaces and beds.
 */
export const WATER_VORONOI_CAUSTICS_GLSL = /* glsl */ `
  vec2 waterHash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  vec2 waterVoronoiLayer(vec2 uv, float t) {
    vec2 i = floor(uv);
    vec2 f = fract(uv);
    float md1 = 8.0;
    float md2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 o = waterHash22(i + g);
        o = 0.5 + 0.42 * sin(t + 6.283185 * o);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < md1) {
          md2 = md1;
          md1 = d;
        } else if (d < md2) {
          md2 = d;
        }
      }
    }
    float edge = sqrt(max(md2, 0.00001)) - sqrt(max(md1, 0.00001));
    float ridge = exp(-edge * 7.8);
    float halo = exp(-edge * 2.5);
    return vec2(ridge, halo);
  }

  float evalWaterCaustics(vec2 worldXZ, float t, float camDist, float scale) {
    vec2 p1 = worldXZ * (0.64 * scale);
    p1 += 0.25 * vec2(sin(p1.y * 1.45 + t * 0.68), cos(p1.x * 1.35 - t * 0.61));
    vec2 c1 = waterVoronoiLayer(p1, t * 1.12);

    float detailFade = 1.0 - smoothstep(42.0, 96.0, camDist);
    vec2 c2 = vec2(0.0);
    if (detailFade > 0.01) {
      mat2 rot37 = mat2(0.7986, -0.6018, 0.6018, 0.7986);
      vec2 p2 = (rot37 * worldXZ) * (1.04 * scale) + vec2(3.7, -2.1);
      p2 += 0.21 * vec2(cos(p2.y * 1.62 - t * 0.82), sin(p2.x * 1.71 + t * 0.75));
      c2 = waterVoronoiLayer(p2, -t * 0.89 + 2.4) * detailFade;
    }

    float sharp = c1.x * 0.74 + c2.x * 0.54 + (c1.x * c2.x) * 0.68;
    float soft = c1.y * 0.24 + c2.y * 0.16;
    return clamp(sharp + soft, 0.0, 1.65);
  }
`;

/**
 * Spawns an expanding concentric water ripple ring in world XZ coordinates
 * (shared automatically across river, glacial lake, and temple ponds).
 */
export function triggerWaterRipple(
  worldX: number,
  worldZ: number,
  elapsed: number,
  strength = 1.0,
): void {
  if (elapsed - lastRippleTime < 0.04) {
    const prev = rippleSlots[(rippleCursor + WATER_RIPPLE_COUNT - 1) % WATER_RIPPLE_COUNT];
    if (Math.hypot(prev.x - worldX, prev.y - worldZ) < 0.65) return;
  }
  rippleSlots[rippleCursor].set(worldX, worldZ, elapsed, THREE.MathUtils.clamp(strength, 0.25, 2.0));
  rippleCursor = (rippleCursor + 1) % WATER_RIPPLE_COUNT;
  lastRippleTime = elapsed;
}

/**
 * Projects animated Voronoi sunlight caustics onto any submerged pond/canal/basin floor
 * BEFORE Three.js shadow-map evaluation so shadows cast by bridges, temples, boats,
 * and pillars stay crisp and dark while sunlit floor patches shimmer with caustics.
 */
export function applyUnderwaterBedCaustics(
  material: THREE.MeshStandardMaterial,
  options: UnderwaterBedCausticOptions = {},
): void {
  const hasWaterY = typeof options.waterY === 'number' && Number.isFinite(options.waterY);
  const waterY = options.waterY ?? 9999;
  const causticScale = options.causticScale ?? 1.05;
  const strength = options.strength ?? 1.0;
  const baseLift = options.baseLift ?? 0.0;
  const tint = new THREE.Color(options.tint ?? 0x4ae8ff);

  material.customProgramCacheKey = () =>
    `underwater-bed-caustics-v1-${hasWaterY ? waterY.toFixed(2) : 'all'}-${causticScale.toFixed(2)}-${strength.toFixed(2)}-${baseLift.toFixed(2)}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBedCausticTime = REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime;
    shader.uniforms.uBedSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
    shader.uniforms.uBedSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
    shader.uniforms.uBedSkyColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSkyColor;
    shader.uniforms.uBedCausticTint = { value: tint };

    shader.vertexShader = `
      varying vec3 vBedCausticWorldPos;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vec4 cbwp = modelMatrix * vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         cbwp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
       #endif
       vBedCausticWorldPos = cbwp.xyz;
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      uniform float uBedCausticTime;
      uniform vec3 uBedSunDir;
      uniform vec3 uBedSunColor;
      uniform vec3 uBedSkyColor;
      uniform vec3 uBedCausticTint;
      varying vec3 vBedCausticWorldPos;
      ${WATER_VORONOI_CAUSTICS_GLSL}
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       {
         float subMask = ${
           hasWaterY
             ? `1.0 - smoothstep(${(waterY - 0.06).toFixed(3)}, ${(waterY + 0.03).toFixed(3)}, vBedCausticWorldPos.y)`
             : '1.0'
         };
         if (subMask > 0.01) {
           float cDist = length(cameraPosition - vBedCausticWorldPos);
           float cVal = evalWaterCaustics(vBedCausticWorldPos.xz, uBedCausticTime * 0.95, cDist, ${causticScale.toFixed(2)});
           float daySun = smoothstep(-0.08, 0.36, uBedSunDir.y) * 0.86 + 0.14;
           float bedLift = ${baseLift.toFixed(3)};
           if (bedLift > 0.001) {
             diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb, vec3(0.24, 0.42, 0.48)), bedLift * subMask);
           }
           vec3 sunTint = mix(uBedCausticTint, uBedSunColor * vec3(0.68, 0.96, 1.0), 0.35);
           diffuseColor.rgb += sunTint * (cVal * ${strength.toFixed(2)} * 0.56 * daySun * subMask);
         }
       }`,
    );
  };
}

export interface ReflectivePondOptions {
  textureSize?: number;
  isSoftwareGl?: boolean;
  deepTint?: THREE.ColorRepresentation;
  shallowTint?: THREE.ColorRepresentation;
  reflectivity?: number;
  rippleStrength?: number;
  anchorWorldPos?: THREE.Vector3;
  maxActiveDistance?: number;
  causticScale?: number;
}

/**
 * Creates a real-time planar reflective & optically translucent water surface using
 * Three.js Reflector blended with:
 * - Multi-octave Gerstner-inspired capillary waves & analytical normals
 * - Snell-refracted dual-layer Voronoi cellular caustics
 * - Beer-Lambert depth absorption (crystal clear shallow turquoise -> deep cerulean)
 * - Schlick Fresnel sky/environment reflection & pinpoint sun sparkles
 * - Delicate organic FBM shoreline foam & interactive ripple rings
 */
export function createReflectivePondSurface(
  geometry: THREE.BufferGeometry,
  options: ReflectivePondOptions = {},
): Reflector {
  const isSoft = Boolean(options.isSoftwareGl);
  const texSize = options.textureSize ?? (isSoft ? 128 : 512);
  const softSlot = nextSoftReflectorSlot++;
  const deepColor = new THREE.Color(options.deepTint ?? 0x054a7a);
  const shallowColor = new THREE.Color(options.shallowTint ?? 0x1cc3dc);
  const reflectivity = options.reflectivity ?? 0.84;
  const rippleStrength = options.rippleStrength ?? 0.024;
  const causticScale = options.causticScale ?? 1.05;
  const anchorPos = (options.anchorWorldPos ?? new THREE.Vector3(-280, 0, 96)).clone();
  const maxActiveDist = options.maxActiveDistance ?? 145;

  const customShader = {
    name: 'SacredPondReflectiveWaterShader',
    uniforms: {
      color: { value: new THREE.Color(0xdaf4f8) },
      tDiffuse: { value: null },
      textureMatrix: { value: new THREE.Matrix4() },
      uWaterTime: { value: 0 },
      uRainIntensity: { value: 0 },
      uSkyColor: { value: new THREE.Color('#9ec4de') },
      uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.35).normalize() },
      uSunColor: { value: new THREE.Color('#fff2dc') },
      uFogColor: { value: new THREE.Color('#c9dfef') },
      uFogDensity: { value: 0.0022 },
      uDeepColor: { value: deepColor },
      uShallowColor: { value: shallowColor },
      uReflectivity: { value: reflectivity },
      uRippleStrength: { value: rippleStrength },
      uCausticScale: { value: causticScale },
      uWaterRipples: { value: rippleSlots },
      uPlayerWaterPos: { value: new THREE.Vector3(0, -999, 0) },
      uPlayerWaterSpeed: { value: 0 },
      uPlayerPondProximity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      uniform float uWaterTime;
      uniform float uRainIntensity;
      varying vec4 vProjUv;
      varying vec3 vWorldPos;
      varying vec2 vPondUv;
      varying float vWaveCrest;

      #include <common>
      #include <logdepthbuf_pars_vertex>

      void main() {
        vPondUv = uv;
        vProjUv = textureMatrix * vec4(position, 1.0);
        vec4 baseWorld = modelMatrix * vec4(position, 1.0);
        float wt = uWaterTime * 1.18;
        vec2 wp = baseWorld.xz;
        float gain = 1.0 + clamp(uRainIntensity, 0.0, 1.0) * 0.48;
        float wA = sin(dot(wp, vec2(0.84, 0.54)) * 1.45 - wt * 1.32) * 0.0075;
        float wB = cos(dot(wp, vec2(-0.61, 0.79)) * 2.15 + wt * 1.05) * 0.0052;
        float wC = sin(dot(wp, vec2(0.32, -0.95)) * 3.25 - wt * 1.62) * 0.0032;
        float crest = (wA + wB + wC) * gain;
        vec3 displaced = position;
        displaced.z += crest;
        vWaveCrest = crest;
        vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;

        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform sampler2D tDiffuse;
      uniform float uWaterTime;
      uniform float uRainIntensity;
      uniform vec3 uSkyColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform float uReflectivity;
      uniform float uRippleStrength;
      uniform float uCausticScale;
      uniform vec4 uWaterRipples[${WATER_RIPPLE_COUNT}];
      uniform vec3 uPlayerWaterPos;
      uniform float uPlayerWaterSpeed;
      uniform float uPlayerPondProximity;

      varying vec4 vProjUv;
      varying vec3 vWorldPos;
      varying vec2 vPondUv;
      varying float vWaveCrest;

      #include <logdepthbuf_pars_fragment>

      ${WATER_VORONOI_CAUSTICS_GLSL}

      vec3 rainHash3(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yxz + 33.33);
        return fract((p3.xxy + p3.yzz) * p3.zyx);
      }

      float pondNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
        float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float pondFbm(vec2 p) {
        return pondNoise(p) * 0.56 + pondNoise(p * 2.13 + vec2(4.2, 1.9)) * 0.29 + pondNoise(p * 4.35 + vec2(8.1, 6.7)) * 0.15;
      }

      // Evaluates a localized expanding raindrop ring inside cell [0..1]^2 with zero boundary crossing
      vec3 evalRainRingLayer(vec2 worldXZ, float scale, float angle, float rate, vec2 seedOff) {
        float ca = cos(angle);
        float sa = sin(angle);
        mat2 rot = mat2(ca, -sa, sa, ca);
        vec2 p = (rot * worldXZ) * scale + seedOff;
        vec2 cell = floor(p);
        vec2 f = fract(p);

        float slot = floor(uWaterTime * rate);
        vec3 h = rainHash3(cell + seedOff + slot * 0.37);
        float cycle = fract(uWaterTime * rate + h.z);
        if (cycle < 0.01) return vec3(0.0);

        vec2 center = vec2(0.5) + (h.xy - 0.5) * 0.34;
        vec2 dVec = f - center;
        float dist = length(dVec);
        float radius = cycle * 0.27;
        float ringDelta = dist - radius;
        float fade = smoothstep(0.0, 0.07, cycle) * pow(max(0.0001, 1.0 - cycle), 1.35);
        float env = exp(-ringDelta * ringDelta * 260.0) * fade;
        float ringWave = cos(ringDelta * 46.0) * env;
        float crest = smoothstep(0.28, 0.92, sin(ringDelta * 46.0)) * env;

        vec2 dirLocal = dVec / max(dist, 0.0005);
        vec2 gradWorld = mat2(ca, sa, -sa, ca) * (dirLocal * ringWave * 0.14);
        return vec3(gradWorld.x, gradWorld.y, crest);
      }

      void main() {
        #include <logdepthbuf_fragment>

        float t = uWaterTime * 0.95;
        vec2 wp = vWorldPos.xz;
        vec3 toCam = cameraPosition - vWorldPos;
        float camDist = length(toCam);
        vec3 V = toCam / max(camDist, 0.0001);

        // Multi-directional organic capillary & wind wave octaves with distance antialiasing
        vec2 dir1 = vec2(0.84, 0.54);
        vec2 dir2 = vec2(-0.61, 0.79);
        vec2 dir3 = vec2(0.32, -0.95);
        vec2 dir4 = vec2(-0.92, -0.39);
        float warp1 = pondFbm(wp * 0.46 + vec2(t * 0.18, -t * 0.14)) * 1.45;
        float warp2 = pondFbm(wp * 0.88 + vec2(-t * 0.16, t * 0.21)) * 1.15;
        float p1 = dot(wp, dir1) * 1.85 - t * 1.28 + warp1;
        float p2 = dot(wp, dir2) * 2.75 + t * 0.98 + warp2;
        float p3 = dot(wp, dir3) * 4.25 - t * 1.52 - warp1 * 0.55;
        float p4 = dot(wp, dir4) * 6.40 + t * 1.38 + warp2 * 0.55;
        float w1 = sin(p1);

        float aaMid = 1.0 - smoothstep(28.0, 92.0, camDist);
        float aaHigh = 1.0 - smoothstep(12.0, 44.0, camDist);
        float rainAmt = clamp(uRainIntensity, 0.0, 1.0);
        float windGain = 1.0 + rainAmt * 0.65;
        vec2 grad = dir1 * cos(p1) * 0.048
                  - dir2 * sin(p2) * 0.036 * aaMid
                  + dir3 * cos(p3) * 0.024 * aaHigh
                  - dir4 * sin(p4) * 0.015 * aaHigh;
        float gx = grad.x * windGain;
        float gz = grad.y * windGain;

        float interactiveFoam = 0.0;
        if (rainAmt > 0.005) {
          vec3 r1 = evalRainRingLayer(wp, 0.92, 0.00, 1.45, vec2(1.3, 4.7));
          vec3 r2 = evalRainRingLayer(wp, 1.42, 0.62, 1.85, vec2(11.7, 3.1));
          vec3 r3 = evalRainRingLayer(wp, 2.08, 1.24, 2.35, vec2(5.9, 17.3));
          vec3 rSum = (r1 + r2 * 0.9 + r3 * 0.78) * rainAmt;
          gx += rSum.x;
          gz += rSum.y;
          interactiveFoam += rSum.z * 0.42;
        }

        for (int rIdx = 0; rIdx < ${WATER_RIPPLE_COUNT}; rIdx++) {
          vec4 rp = uWaterRipples[rIdx];
          float age = uWaterTime - rp.z;
          if (age > 0.0 && age < 2.8 && rp.w > 0.01) {
            vec2 dVec = wp - rp.xy;
            float dLen = length(dVec);
            float radius = age * 3.6;
            float ringDelta = dLen - radius;
            float env = exp(-age * 1.15) * exp(-ringDelta * ringDelta * 3.8) * rp.w;
            float ringWave = sin(ringDelta * 10.5);
            interactiveFoam += smoothstep(0.30, 0.92, ringWave) * env * 0.62;
            vec2 dir2R = dVec / max(dLen, 0.001);
            float dWave = cos(ringDelta * 10.5) * env * 0.19;
            gx += dir2R.x * dWave;
            gz += dir2R.y * dWave;
          }
        }

        float proxStrength = clamp(uPlayerPondProximity, 0.0, 1.0);
        if (proxStrength > 0.01) {
          vec2 pVec = wp - uPlayerWaterPos.xz;
          float pDist = length(pVec);
          float pFalloff = (1.0 - smoothstep(0.8, 13.5, pDist)) * proxStrength;
          float moveBoost = clamp(uPlayerWaterSpeed / 5.0, 0.0, 1.2);
          float proxPhase = pDist * 7.6 - uWaterTime * (3.4 + moveBoost * 2.2);
          float proxWave = cos(proxPhase) * pFalloff * (0.048 + 0.072 * moveBoost);
          vec2 pDir = pVec / max(pDist, 0.001);
          gx += pDir.x * proxWave;
          gz += pDir.y * proxWave;
          interactiveFoam += smoothstep(0.42, 0.95, sin(proxPhase)) * pFalloff * (0.14 + 0.24 * moveBoost);
        }

        vec3 N = normalize(vec3(-gx, 1.0, -gz));
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        // True water F0 = 0.02 Schlick Fresnel: crystal clear steep downward, mirror-like at grazing angles
        float fresnel = 0.02 + 0.95 * pow(max(1.0 - ndv, 0.0001), 4.4);

        // Edge-distance parameter from UV perimeter for shallow ghat depth absorption & shoreline meniscus
        float edgeDist = clamp(min(min(vPondUv.x, 1.0 - vPondUv.x), min(vPondUv.y, 1.0 - vPondUv.y)), 0.0, 0.5);
        float shallowMask = 1.0 - smoothstep(0.0, 0.18, edgeDist);
        float opticalDepth = mix(0.95, 0.22, shallowMask);

        // Projective planar reflection lookup warped organically by capillary wave normals
        vec4 reflUv = vProjUv;
        float projW = max(reflUv.w, 0.001);
        vec2 rippleDisp = vec2(gx * 1.15, gz * 0.95) * (uRippleStrength * 19.0) * projW;
        reflUv.xy += rippleDisp;
        vec2 safeNd = clamp(reflUv.xy / projW, 0.005, 0.995);
        reflUv.xy = safeNd * projW;
        vec3 planarRefl = texture2DProj(tDiffuse, reflUv).rgb;

        // Daylight / sky radiance scaling so dusk & night preserve deep moonlit sapphire
        vec3 L = normalize(uSunDir);
        float dayLight = clamp(smoothstep(-0.10, 0.36, L.y) * 0.84 + 0.16, 0.16, 1.0);
        float skyLum = clamp(dot(uSkyColor, vec3(0.299, 0.587, 0.114)), 0.08, 1.0);
        float envBrightness = max(dayLight, skyLum * 0.85);

        // Snell's Law refracted coordinates for swimming underwater Voronoi caustics
        vec3 refrDir = refract(-V, N, 0.75);
        vec2 refrXZ = wp + refrDir.xz / max(abs(refrDir.y), 0.30) * opticalDepth * 0.52 + N.xz * 0.42;
        float causticMain = evalWaterCaustics(refrXZ, t, camDist, uCausticScale);
        float causticDisp = evalWaterCaustics(refrXZ + refrDir.xz * 0.055, t, camDist, uCausticScale);

        // Luminous shallow turquoise -> deep cerulean water volume + subsurface sun scatter
        float depthMix = clamp(0.16 + 0.18 * (1.0 - ndv) + shallowMask * 0.68, 0.0, 1.0);
        vec3 waterBody = mix(uDeepColor, uShallowColor, depthMix) * (0.28 + 0.72 * envBrightness);
        float crestScatter = smoothstep(-0.005, 0.012, vWaveCrest);
        float backScatter = pow(max(dot(V, normalize(-L + N * 0.55)), 0.0), 3.0);
        waterBody += vec3(0.06, 0.36, 0.42) * (crestScatter * 0.48 + backScatter * 0.42) * dayLight;

        // Crisp cyan-aqua Voronoi caustic filament glow refracted inside the water column
        vec3 causticTint = vec3(0.18 * causticDisp, 0.48 * causticMain, 0.56 * causticMain);
        waterBody += causticTint * (0.36 + 0.44 * shallowMask) * dayLight;

        // Analytical sky gradient fallback blends seamlessly with planar reflection
        vec3 reflVec = reflect(-V, N);
        float skyAlt = clamp(reflVec.y, 0.0, 1.0);
        vec3 skyFallback = mix(uSkyColor * 0.94, uSkyColor * vec3(0.58, 0.78, 0.96), pow(max(skyAlt, 0.0001), 0.65));
        float planarWeight = smoothstep(0.015, 0.12, dot(planarRefl, vec3(1.0)));
        vec3 envReflect = mix(skyFallback, mix(planarRefl * color, skyFallback, 0.16 + rainAmt * 0.18), planarWeight);

        float reflWeight = clamp(fresnel * uReflectivity * 0.88 + 0.04 - rainAmt * 0.04, 0.06, 0.92);
        vec3 col = mix(waterBody, envReflect, reflWeight);

        // Delicate organic FBM shoreline meniscus foam hugging ghat steps & stones
        float foamNoise = pondFbm(wp * 2.4 + vec2(t * 0.25, -t * 0.19));
        float organicEdgeNoise = (foamNoise - 0.5) * 0.012;
        float shoreEdge = max(0.0, edgeDist + organicEdgeNoise);
        float shoreFoam = (1.0 - smoothstep(0.0, 0.022, shoreEdge))
                        * smoothstep(0.32, 0.76, foamNoise)
                        * (0.38 + 0.26 * smoothstep(0.15, 0.85, w1 * 0.5 + 0.5));

        // Crisp sun specular sparkles on broken wave crests + silky sun-path sheen
        vec3 H = normalize(L + V);
        float sunHeight = smoothstep(0.02, 0.25, L.y);
        float specSharp = pow(max(dot(N, H), 0.0001), 280.0) * sunHeight;
        float specSheen = pow(max(dot(N, H), 0.0001), 42.0) * sunHeight * 0.16;
        col += uSunColor * (specSharp * 1.15 + specSheen);

        // Interactive splash, shoreline & raindrop ring foam highlights
        float foamAlpha = clamp(interactiveFoam * 0.75 + shoreFoam, 0.0, 0.82);
        col = mix(col, vec3(0.94, 0.99, 1.0), foamAlpha);

        // Genuine Beer-Lambert + Schlick Fresnel translucency:
        // steep view reveals submerged steps, stones & cast shadows; grazing angles turn reflective
        float beerAlpha = mix(0.24, 0.54, smoothstep(0.0, 0.16, edgeDist));
        float frontAlpha = clamp(mix(beerAlpha, 0.92, pow(fresnel, 0.85)) + foamAlpha * 0.38, 0.20, 0.95);

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
        if (!gl_FrontFacing) {
          vec3 Nunder = normalize(vec3(gx, -1.0, gz));
          float ndvUnder = clamp(dot(Nunder, V), 0.0, 1.0);
          float snellMask = smoothstep(0.56, 0.80, ndvUnder);
          float causticUnder = evalWaterCaustics(wp + Nunder.xz * 0.35, t, camDist, uCausticScale);
          vec3 tirCol = mix(uDeepColor * 0.80, uShallowColor, 0.32 + 0.45 * clamp(causticUnder, 0.0, 1.0)) * envBrightness;
          vec3 skyWindowCol = mix(uSkyColor * 0.95, uSunColor, 0.24 * clamp(causticUnder, 0.0, 1.0) + 0.28 * pow(max(ndvUnder, 0.0001), 3.0));
          vec3 underCol = mix(tirCol, skyWindowCol, snellMask);
          underCol += vec3(0.10, 0.36, 0.42) * causticUnder * 0.55 * dayLight;
          underCol = mix(underCol, vec3(0.88, 0.97, 0.99), clamp(interactiveFoam * 0.75 + shoreFoam * 0.45, 0.0, 0.72));
          float underFog = 1.0 - exp(-max(uFogDensity, 0.042) * max(uFogDensity, 0.042) * camDist * camDist);
          underCol = mix(underCol, uFogColor, clamp(underFog, 0.0, 0.90));
          gl_FragColor = vec4(underCol, 0.92);
        } else {
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(col, frontAlpha);
        }

        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  };

  const reflector = new Reflector(geometry, {
    clipBias: 0.003,
    textureWidth: texSize,
    textureHeight: texSize,
    multisample: 0,
    color: 0xdaf4f8,
    shader: customShader,
  });

  const mat = reflector.material as THREE.ShaderMaterial;
  mat.uniforms.uWaterTime = REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime;
  mat.uniforms.uRainIntensity = REFLECTIVE_WATER_ENV_UNIFORMS.uRainIntensity;
  mat.uniforms.uSkyColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSkyColor;
  mat.uniforms.uSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
  mat.uniforms.uSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
  mat.uniforms.uFogColor = REFLECTIVE_WATER_ENV_UNIFORMS.uFogColor;
  mat.uniforms.uFogDensity = REFLECTIVE_WATER_ENV_UNIFORMS.uFogDensity;
  mat.uniforms.uWaterRipples = WATER_INTERACTION_UNIFORMS.uWaterRipples;
  mat.uniforms.uPlayerWaterPos = REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerWaterPos;
  mat.uniforms.uPlayerWaterSpeed = REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerWaterSpeed;
  mat.uniforms.uPlayerPondProximity = REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerPondProximity;
  mat.side = THREE.DoubleSide;
  mat.transparent = true;

  const baseOnBeforeRender = reflector.onBeforeRender;
  let hasRenderedOnce = false;
  let frameCounter = 0;
  const lastCamPos = new THREE.Vector3(1e6, 1e6, 1e6);
  const lastCamQuat = new THREE.Quaternion();

  const maxActiveDistSq = maxActiveDist * maxActiveDist;
  const reflectorEntry = { anchorPos, maxActiveDistSq };
  registeredReflectors.push(reflectorEntry);

  reflector.onBeforeRender = function (renderer, scene, camera, ...rest) {
    if (isRenderingPlanarReflection) return;
    if (camera.position.distanceToSquared(anchorPos) > maxActiveDistSq) return;

    frameCounter++;
    const camPosDeltaSq = _camDeltaPos.subVectors(camera.position, lastCamPos).lengthSq();
    const camRotDelta = 1 - Math.abs(lastCamQuat.dot(camera.quaternion));
    if (hasRenderedOnce && camPosDeltaSq < 0.000625 && camRotDelta < 0.00025) {
      return;
    }

    const camMoved = camPosDeltaSq > 0.04;
    const camRotated = camRotDelta > 0.0015;

    if (isSoft) {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (hasRenderedOnce) {
        if ((frameCounter + softSlot) % 6 !== 0 && !camMoved && !camRotated) return;
        if ((camMoved || camRotated) && (frameCounter + softSlot) % 4 !== 0) return;
      } else if (nowMs - lastSoftReflectorRenderMs < 150) {
        return;
      }
      lastSoftReflectorRenderMs = nowMs;
    } else if (hasRenderedOnce && (frameCounter + softSlot) % 2 !== 0) {
      return;
    }

    isRenderingPlanarReflection = true;
    const prevShadowAutoUpdate = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    try {
      (
        baseOnBeforeRender as (
          r: THREE.WebGLRenderer,
          s: THREE.Scene,
          c: THREE.Camera,
          ...args: unknown[]
        ) => void
      ).call(this, renderer, scene, camera, ...rest);
      hasRenderedOnce = true;
      lastCamPos.copy(camera.position);
      lastCamQuat.copy(camera.quaternion);
    } finally {
      renderer.shadowMap.autoUpdate = prevShadowAutoUpdate;
      isRenderingPlanarReflection = false;
    }
  };

  reflector.userData.nonCollidable = true;
  reflector.userData.isReflectiveWater = true;
  return reflector;
}

/**
 * Enhances a MeshStandardMaterial (or MeshPhysicalMaterial) with a physically grounded,
 * crystal-clear translucent GLSL water shader:
 * - Multi-octave directional wave displacement & distance-antialiased capillary normals
 * - Snell-refracted dual-layer Voronoi cellular caustics
 * - Beer-Lambert optical depth color & dynamic transparency (revealing submerged beds & shadows)
 * - Optical Schlick Fresnel sky/environment reflection & pinpoint sun sparkles in outgoingLight
 * - World-space interactive concentric ripple rings & organic lacy shoreline foam
 */
export function applyRealisticWaterShader(
  material: THREE.MeshStandardMaterial,
  uTime: { value: number },
  options: WaterShaderOptions,
): void {
  const modeCode = options.mode === 'river' ? 0 : options.mode === 'lake' ? 1 : 2;
  const isCircle = options.shape === 'circle';
  const clearBasin = Boolean(options.clearBasin);
  const maxRadius = Math.max(0.5, options.maxRadius ?? 26);
  const innerRadius = Math.max(0.0, options.innerRadius ?? 0);
  const flowSpeed = options.flowSpeed ?? (options.mode === 'river' ? 2.15 : 1.05);
  const causticScale = options.causticScale ?? (clearBasin ? 1.85 : 1.05);
  const depthScale = options.depthScale ?? 1.0;

  const deepColor = new THREE.Color(
    options.deepTint ??
      (options.mode === 'river'
        ? 0x065386
        : options.mode === 'lake'
          ? 0x054c7c
          : 0x065a8e),
  );
  const shallowColor = new THREE.Color(
    options.shallowTint ??
      (options.mode === 'river'
        ? 0x1fc4dd
        : options.mode === 'lake'
          ? 0x22cce4
          : 0x24d0e8),
  );

  material.side = THREE.DoubleSide;
  material.customProgramCacheKey = () =>
    `realistic-water-v10-${modeCode}-${isCircle ? 'circ' : 'rect'}-${clearBasin ? 'clr' : 'std'}-${maxRadius.toFixed(1)}-${innerRadius.toFixed(2)}-${causticScale.toFixed(2)}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = uTime;
    shader.uniforms.uRainIntensity = REFLECTIVE_WATER_ENV_UNIFORMS.uRainIntensity;
    shader.uniforms.uSkyColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSkyColor;
    shader.uniforms.uSunDir = REFLECTIVE_WATER_ENV_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = REFLECTIVE_WATER_ENV_UNIFORMS.uSunColor;
    shader.uniforms.uWaterDeep = { value: deepColor };
    shader.uniforms.uWaterShallow = { value: shallowColor };
    shader.uniforms.uWaterRipples = WATER_INTERACTION_UNIFORMS.uWaterRipples;
    shader.uniforms.uPlayerWaterPos = REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerWaterPos;
    shader.uniforms.uPlayerWaterSpeed = REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerWaterSpeed;
    shader.uniforms.uPlayerPondProximity = REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerPondProximity;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWaterTime;
         varying vec2 vWaterUv;
         varying vec3 vWaterLocal;
         varying vec3 vWaterWorldPos;
         varying float vWaveCrest;
         ${
           modeCode === 0
             ? `
         attribute float aBedDepth;
         attribute float aChannelFlow;
         varying float vBedDepth;
         varying float vChannelFlow;`
             : ''
         }`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vWaterUv = uv;
         vWaterLocal = position;
         float wt = uWaterTime * ${flowSpeed.toFixed(2)};
         ${
           modeCode === 0
             ? `
         vBedDepth = aBedDepth;
         vChannelFlow = aChannelFlow;
         float waveDepthGain = smoothstep(0.015, 0.26, aBedDepth) * (0.35 + 0.65 * clamp(aChannelFlow, 0.0, 1.0));
         float w1 = sin(position.z * 0.58 - wt * 1.18 + sin(position.x * 0.78) * 1.35) * 0.026;
         float w2 = cos(position.x * 1.42 - position.z * 0.86 - wt * 0.92) * 0.015;
         float w3 = sin((position.x * 2.15 + position.z * 1.75) - wt * 1.65) * 0.009;
         float wh = (w1 + w2 + w3) * waveDepthGain;`
             : modeCode === 1
               ? `
         float w1 = sin(position.x * 0.92 + position.z * 0.55 - wt * 1.1) * 0.024;
         float w2 = cos(position.z * 1.35 - position.x * 0.68 - wt * 0.85) * 0.016;
         float w3 = sin(length(position.xz) * 1.9 - wt * 1.45) * 0.009;
         float wh = w1 + w2 + w3;`
               : `
         float rad = length(position.xz);
         float wAmp = ${clearBasin ? '0.32' : '0.75'};
         float w1 = sin(rad * 2.2 - wt * 1.3 + sin(position.x * 1.7) * 0.4) * 0.010 * wAmp;
         float w2 = cos(position.x * 2.6 + position.z * 2.1 - wt * 0.95) * 0.006 * wAmp;
         float wh = w1 + w2;`
         }
         transformed.y += wh;
         vWaveCrest = wh;
         vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWaterTime;
         uniform float uRainIntensity;
         uniform vec3 uSkyColor;
         uniform vec3 uSunDir;
         uniform vec3 uSunColor;
         uniform vec3 uWaterDeep;
         uniform vec3 uWaterShallow;
         uniform vec4 uWaterRipples[${WATER_RIPPLE_COUNT}];
         uniform vec3 uPlayerWaterPos;
         uniform float uPlayerWaterSpeed;
         uniform float uPlayerPondProximity;
         varying vec2 vWaterUv;
         varying vec3 vWaterLocal;
         varying vec3 vWaterWorldPos;
         varying float vWaveCrest;
         ${
           modeCode === 0
             ? `
         varying float vBedDepth;
         varying float vChannelFlow;`
             : ''
         }

         ${WATER_VORONOI_CAUSTICS_GLSL}

         float riverHash21(vec2 p) {
           p = fract(p * vec2(127.1, 311.7));
           p += dot(p, p + 41.32);
           return fract(p.x * p.y);
         }

         float riverVNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           vec2 u = f * f * (3.0 - 2.0 * f);
           float a = riverHash21(i);
           float b = riverHash21(i + vec2(1.0, 0.0));
           float c = riverHash21(i + vec2(0.0, 1.0));
           float d = riverHash21(i + vec2(1.0, 1.0));
           return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
         }

         float riverFbm(vec2 p) {
           float v = riverVNoise(p) * 0.56;
           v += riverVNoise(p * 2.07 + vec2(5.2, 1.3)) * 0.30;
           v += riverVNoise(p * 4.19 + vec2(9.1, 7.7)) * 0.14;
           return v;
         }

         vec3 stdRainHash3(vec2 p) {
           vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
           p3 += dot(p3, p3.yxz + 33.33);
           return fract((p3.xxy + p3.yzz) * p3.zyx);
         }

         vec3 evalStdRainRing(vec2 worldXZ, float scale, float angle, float rate, vec2 seedOff) {
           float ca = cos(angle);
           float sa = sin(angle);
           mat2 rot = mat2(ca, -sa, sa, ca);
           vec2 p = (rot * worldXZ) * scale + seedOff;
           vec2 cell = floor(p);
           vec2 f = fract(p);
           float slot = floor(uWaterTime * rate);
           vec3 h = stdRainHash3(cell + seedOff + slot * 0.37);
           float cycle = fract(uWaterTime * rate + h.z);
           if (cycle < 0.01) return vec3(0.0);
           vec2 center = vec2(0.5) + (h.xy - 0.5) * 0.34;
           vec2 dVec = f - center;
           float dist = length(dVec);
           float radius = cycle * 0.27;
           float ringDelta = dist - radius;
           float fade = smoothstep(0.0, 0.07, cycle) * pow(max(0.0001, 1.0 - cycle), 1.35);
           float env = exp(-ringDelta * ringDelta * 260.0) * fade;
           float ringWave = cos(ringDelta * 46.0) * env;
           float crest = smoothstep(0.28, 0.92, sin(ringDelta * 46.0)) * env;
           vec2 dirLocal = dVec / max(dist, 0.0005);
           vec2 gradWorld = mat2(ca, sa, -sa, ca) * (dirLocal * ringWave * 0.16);
           return vec3(gradWorld.x, gradWorld.y, crest);
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float wt = uWaterTime * ${flowSpeed.toFixed(2)};
         float riverDepthAlpha = 0.45;
         float wEdgeMask = 1.0;
         float wShoreFoam = 0.0;
         float wShallowMask = 0.5;
         float wDepthNorm = 0.5;
         float wFlowMask = 0.0;
         float wEffectiveDepth = 0.45;
         ${
           modeCode === 0
             ? `
         vec2 wpR = vWaterWorldPos.xz;
         float edgeNorm = abs(vWaterUv.x - 0.5) * 2.0;
         float flowWarp = riverFbm(vec2(wpR.x * 0.44, wpR.y * 0.24 - wt * 0.46));
         float shoreMicro = (riverFbm(vec2(wpR.x * 1.45, wpR.y * 1.15 - wt * 0.18)) - 0.5) * 0.036;
         float effDepth = vBedDepth + shoreMicro;
         if (effDepth < -0.02) discard;

         float meniscusFade = smoothstep(-0.012, 0.075, effDepth);
         wEdgeMask = meniscusFade;
         wEffectiveDepth = max(0.05, effDepth);
         float edgeDist = clamp(edgeNorm + (flowWarp - 0.5) * 0.08, 0.0, 1.0);
         wDepthNorm = clamp(effDepth / 0.68, 0.0, 1.0);
         float shallowT = 1.0 - smoothstep(0.05, 0.50, effDepth);
         wShallowMask = shallowT;
         float flowMask = clamp(vChannelFlow, 0.0, 1.0);
         wFlowMask = flowMask;

         float macroFlowB = riverFbm(vec2(wpR.x * 0.92 + flowWarp * 0.85, wpR.y * 0.48 - wt * (0.68 + 0.36 * flowMask)));
         float foamLaceNoise = riverFbm(vec2(wpR.x * 2.65 + flowWarp * 1.5, wpR.y * 2.15 - wt * 0.86));
         float fineBubbleNoise = riverFbm(vec2(wpR.x * 5.8 - macroFlowB * 1.2, wpR.y * 5.2 - wt * 1.15));

         float shoreMeniscusBand = smoothstep(0.002, 0.026, effDepth) * (1.0 - smoothstep(0.035, 0.125, effDepth));
         float lacyEdge = shoreMeniscusBand * smoothstep(0.46, 0.78, foamLaceNoise * 0.65 + fineBubbleNoise * 0.45);
         float currentStreak = smoothstep(0.70, 0.90, macroFlowB * 0.62 + foamLaceNoise * 0.44) * flowMask * smoothstep(0.20, 0.50, effDepth);`
             : modeCode === 1
               ? `
         float edgeNorm = clamp(length(vWaterLocal.xz) / ${maxRadius.toFixed(2)}, 0.0, 1.0);
         float angL = atan(vWaterLocal.z, vWaterLocal.x);
         float edgeNoise = sin(angL * 9.0 + wt * 0.65) * 0.025 + cos(angL * 5.0 - wt * 0.45) * 0.015;
         float edgeDist = clamp(edgeNorm + edgeNoise, 0.0, 1.05);
         wShallowMask = smoothstep(0.55, 0.98, edgeDist);
         wDepthNorm = 1.0 - wShallowMask;
         wEffectiveDepth = mix(0.92, 0.18, wShallowMask);
         float shoreBand = smoothstep(0.90, 0.99, edgeDist);
         float foamDetail = riverFbm(vWaterWorldPos.xz * 2.2 - wt * 0.25);
         float contourWave1 = smoothstep(0.65, 0.94, foamDetail) * shoreBand;`
               : isCircle
                 ? `
         float radialR = length(vWaterLocal.xz);
         float spanR = max(0.25, ${maxRadius.toFixed(2)} - ${innerRadius.toFixed(2)});
         float outerNorm = clamp((radialR - ${innerRadius.toFixed(2)}) / spanR, 0.0, 1.0);
         float edgeNorm = clamp(1.0 - min(outerNorm, 1.0 - outerNorm) * 2.0, 0.0, 1.0);
         float edgeDist = clamp(edgeNorm, 0.0, 1.0);
         wShallowMask = smoothstep(0.52, 0.98, edgeDist);
         wDepthNorm = 1.0 - wShallowMask;
         wEffectiveDepth = mix(0.65, 0.16, wShallowMask) * ${depthScale.toFixed(2)};
         float foamDetail = riverFbm(vWaterWorldPos.xz * 2.8 - wt * 0.22);
         float shoreBand = smoothstep(0.89, 0.99, edgeDist);
         float contourWave1 = smoothstep(0.55, 0.88, foamDetail) * shoreBand;`
                 : `
         float edgeNorm = clamp(max(abs(vWaterLocal.x), abs(vWaterLocal.z)) / ${maxRadius.toFixed(2)}, 0.0, 1.0);
         float foamDetail = riverFbm(vWaterWorldPos.xz * 2.3 + vec2(wt * 0.18, -wt * 0.14));
         float edgeDist = clamp(edgeNorm + (foamDetail - 0.5) * 0.035, 0.0, 1.05);
         wShallowMask = smoothstep(0.56, 0.98, edgeDist);
         wDepthNorm = 1.0 - wShallowMask;
         wEffectiveDepth = mix(0.82, 0.18, wShallowMask) * ${depthScale.toFixed(2)};
         float shoreBand = smoothstep(0.88, 0.99, edgeDist);
         float contourWave1 = smoothstep(0.46, 0.86, foamDetail) * shoreBand;`
         }

         float interactiveFoam = 0.0;
         float rippleGradX = 0.0;
         float rippleGradZ = 0.0;
         float rainAmt = clamp(uRainIntensity, 0.0, 1.0);
         if (rainAmt > 0.005) {
           vec3 rr1 = evalStdRainRing(vWaterWorldPos.xz, 0.92, 0.0, 1.45, vec2(2.3, 6.1));
           vec3 rr2 = evalStdRainRing(vWaterWorldPos.xz, 1.48, 0.71, 1.95, vec2(9.4, 3.8));
           vec3 rrSum = (rr1 + rr2 * 0.85) * rainAmt;
           rippleGradX += rrSum.x;
           rippleGradZ += rrSum.y;
           interactiveFoam += rrSum.z * 0.45;
         }
         for (int rIdx = 0; rIdx < ${WATER_RIPPLE_COUNT}; rIdx++) {
           vec4 rp = uWaterRipples[rIdx];
           float age = uWaterTime - rp.z;
           if (age > 0.0 && age < 2.8 && rp.w > 0.01) {
             vec2 dVec = vWaterWorldPos.xz - rp.xy;
             float dLen = length(dVec);
             float radius = age * 3.6;
             float ringDelta = dLen - radius;
             float env = exp(-age * 1.15) * exp(-ringDelta * ringDelta * 3.8) * rp.w;
             float ringWave = sin(ringDelta * 10.5);
             interactiveFoam += smoothstep(0.30, 0.92, ringWave) * env * 0.65;
             vec2 dir2 = dVec / max(dLen, 0.001);
             float dWave = cos(ringDelta * 10.5) * env * 0.24;
             rippleGradX += dir2.x * dWave;
             rippleGradZ += dir2.y * dWave;
           }
         }
         float stdProx = clamp(uPlayerPondProximity, 0.0, 1.0);
         if (stdProx > 0.01) {
           vec2 pVec = vWaterWorldPos.xz - uPlayerWaterPos.xz;
           float pDist = length(pVec);
           float pFall = (1.0 - smoothstep(0.8, 13.5, pDist)) * stdProx;
           float mvBoost = clamp(uPlayerWaterSpeed / 5.0, 0.0, 1.2);
           float ph = pDist * 7.6 - uWaterTime * (3.4 + mvBoost * 2.2);
           float pW = cos(ph) * pFall * (0.048 + 0.072 * mvBoost);
           vec2 pDir = pVec / max(pDist, 0.001);
           rippleGradX += pDir.x * pW;
           rippleGradZ += pDir.y * pW;
           interactiveFoam += smoothstep(0.42, 0.95, sin(ph)) * pFall * (0.14 + 0.24 * mvBoost);
         }

         ${
           modeCode === 0
             ? `
         vec3 clearShoreCol = mix(uWaterShallow, vec3(0.28, 0.88, 0.96), 0.32);
         vec3 midStreamCol = mix(uWaterShallow, uWaterDeep, 0.45);
         vec3 waterCol = mix(clearShoreCol, midStreamCol, smoothstep(0.05, 0.34, effDepth));
         waterCol = mix(waterCol, uWaterDeep, smoothstep(0.32, 0.78, effDepth));
         waterCol = mix(waterCol, waterCol * vec3(0.90, 1.07, 1.08), macroFlowB * 0.26);

         float totalFoam = clamp(lacyEdge * 0.44 + currentStreak * 0.22 + interactiveFoam * 0.72, 0.0, 0.74);
         wShoreFoam = totalFoam;
         diffuseColor.rgb = mix(waterCol, vec3(0.94, 0.99, 1.0), totalFoam);
         float beerAbsorption = 1.0 - exp(-max(0.0, effDepth) * 2.05);
         riverDepthAlpha = clamp(mix(0.18, 0.58, beerAbsorption) + totalFoam * 0.34, 0.14, 0.86) * meniscusFade;`
             : clearBasin
               ? `
         vec3 waterCol = mix(uWaterDeep, uWaterShallow, clamp(0.22 + wShallowMask * 0.65, 0.0, 1.0));
         float goldBounce = exp(-max(0.0, length(vWaterLocal.xz) - ${innerRadius.toFixed(2)}) * 2.15);
         waterCol += vec3(0.10, 0.07, 0.02) * goldBounce;
         float totalFoam = clamp(interactiveFoam * 0.62, 0.0, 0.55);
         wShoreFoam = totalFoam;
         diffuseColor.rgb = mix(waterCol, vec3(0.92, 0.98, 1.0), totalFoam);
         riverDepthAlpha = clamp(mix(0.28, 0.50, wDepthNorm) + totalFoam * 0.32, 0.22, 0.82);`
               : `
         vec3 waterCol = mix(uWaterDeep, uWaterShallow, clamp(0.18 + wShallowMask * 0.72, 0.0, 1.0));
         float totalFoam = clamp(contourWave1 * 0.42 + shoreBand * 0.16 + interactiveFoam * 0.70, 0.0, 0.68);
         wShoreFoam = totalFoam;
         diffuseColor.rgb = mix(waterCol, vec3(0.94, 0.99, 1.0), totalFoam);
         riverDepthAlpha = clamp(mix(0.24, 0.54, wDepthNorm) + totalFoam * 0.34, 0.20, 0.84);`
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = 0.06;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         vec3 wWorldNorm = vec3(0.0, 1.0, 0.0);
         {
           float wtn = uWaterTime * ${flowSpeed.toFixed(2)};
           vec2 wpN = vWaterWorldPos.xz;
           vec3 toWorldCamN = cameraPosition - vWaterWorldPos;
           float worldCamDistN = length(toWorldCamN);
           ${
             modeCode === 0
               ? `
           vec2 d1N = normalize(vec2(0.87, 0.49));
           vec2 d2N = normalize(vec2(-0.76, 0.65));
           vec2 d3N = normalize(vec2(0.41, 0.91));
           vec2 d4N = normalize(vec2(-0.58, -0.81));
           float speedFactor = 0.58 + 0.55 * wFlowMask;
           vec2 advectA = vec2(sin(wpN.y * 0.16) * 0.35, -wtn * 0.72 * speedFactor);
           vec2 advectB = vec2(cos(wpN.y * 0.21) * 0.28, -wtn * 1.04 * speedFactor);
           vec2 wpFlowA = wpN + advectA;
           vec2 wpFlowB = wpN + advectB;
           float warp1N = riverFbm(wpFlowA * 0.62) * 1.65;
           float warp2N = riverFbm(wpFlowB * 1.18 + vec2(4.1, 8.3)) * 1.35;
           float p1N = dot(wpFlowA, d1N) * 1.85 + warp1N;
           float p2N = dot(wpFlowB, d2N) * 2.65 + warp2N;
           float p3N = dot(wpFlowA, d3N) * 4.10 - warp1N * 0.68;
           float p4N = dot(wpFlowB, d4N) * 6.20 + warp2N * 0.58;
           float aaMid = 1.0 - smoothstep(26.0, 82.0, worldCamDistN);
           float aaHigh = 1.0 - smoothstep(12.0, 38.0, worldCamDistN);
           float normalGain = (0.42 + 0.68 * smoothstep(0.01, 0.28, wEffectiveDepth)) * (1.0 + rainAmt * 0.55);
           vec2 nGrad = (d1N * cos(p1N) * 0.052
                       - d2N * sin(p2N) * 0.038 * aaMid
                       + d3N * cos(p3N) * 0.024 * aaHigh
                       - d4N * sin(p4N) * 0.014 * aaHigh) * normalGain;`
               : `
           vec2 d1N = vec2(0.84, 0.54);
           vec2 d2N = vec2(-0.61, 0.79);
           vec2 d3N = vec2(0.32, -0.95);
           vec2 d4N = vec2(-0.92, -0.39);
           float warp1N = riverFbm(wpN * 0.52 + vec2(wtn * 0.18, -wtn * 0.14)) * 1.35;
           float warp2N = riverFbm(wpN * 0.94 + vec2(-wtn * 0.15, wtn * 0.19)) * 1.10;
           float p1N = dot(wpN, d1N) * 2.05 - wtn * 1.18 + warp1N;
           float p2N = dot(wpN, d2N) * 2.95 + wtn * 0.94 + warp2N;
           float p3N = dot(wpN, d3N) * 4.45 - wtn * 1.42 - warp1N * 0.5;
           float p4N = dot(wpN, d4N) * 6.35 + wtn * 1.28 + warp2N * 0.5;
           float aaMid = 1.0 - smoothstep(26.0, 82.0, worldCamDistN);
           float aaHigh = 1.0 - smoothstep(10.0, 38.0, worldCamDistN);
           float slopeGain = (${clearBasin ? '0.62' : '1.0'}) * (1.0 + rainAmt * 0.55);
           vec2 nGrad = (d1N * cos(p1N) * 0.045
                       - d2N * sin(p2N) * 0.032 * aaMid
                       + d3N * cos(p3N) * 0.021 * aaHigh
                       - d4N * sin(p4N) * 0.013 * aaHigh) * slopeGain;`
           }
           float gx = nGrad.x + rippleGradX;
           float gz = nGrad.y + rippleGradZ;
           wWorldNorm = normalize(vec3(-gx, 1.0, -gz));
           vec3 rippleViewN = normalize((viewMatrix * vec4(wWorldNorm, 0.0)).xyz);
           normal = rippleViewN;
         }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
           vec3 toWorldCamO = cameraPosition - vWaterWorldPos;
           float camDistO = length(toWorldCamO);
           vec3 worldViewDir = camDistO > 1e-5 ? toWorldCamO / camDistO : vec3(0.0, 1.0, 0.0);
           float worldNdv = clamp(dot(wWorldNorm, worldViewDir), 0.0, 1.0);
           float worldFresnel = 0.02 + 0.94 * pow(max(1.0 - worldNdv, 0.0001), 4.4);

           float sunDirLen = length(uSunDir);
           vec3 sunDirN = sunDirLen > 1e-5 ? uSunDir / sunDirLen : vec3(0.0, 1.0, 0.0);
           float dayLight = clamp(smoothstep(-0.10, 0.36, sunDirN.y) * 0.84 + 0.16, 0.16, 1.0);

           // Snell-refracted dual-layer Voronoi caustics dancing beneath the surface
           vec3 refrDir = refract(-worldViewDir, wWorldNorm, 0.75);
           vec2 causticSampleXZ = vWaterWorldPos.xz
             + refrDir.xz / max(abs(refrDir.y), 0.30) * wEffectiveDepth * 0.52
             + wWorldNorm.xz * 0.38
             ${modeCode === 0 ? `- vec2(0.0, uWaterTime * ${(flowSpeed * 0.34).toFixed(2)})` : ''};
           float causticVal = evalWaterCaustics(causticSampleXZ, uWaterTime * 0.95, camDistO, ${causticScale.toFixed(2)});
           float causticDisp = evalWaterCaustics(causticSampleXZ + refrDir.xz * 0.055, uWaterTime * 0.95, camDistO, ${causticScale.toFixed(2)});

           // Luminous subsurface aqua-turquoise crest scatter & Voronoi light web
           float crestScatter = smoothstep(-0.005, 0.018, vWaveCrest);
           float backScatter = pow(max(dot(worldViewDir, normalize(-sunDirN + wWorldNorm * 0.55)), 0.0), 3.0);
           vec3 subSurfaceGlow = vec3(0.05, 0.30, 0.36) * (crestScatter * 0.44 + backScatter * 0.38) * dayLight;
           vec3 causticGlow = vec3(0.15 * causticDisp, 0.42 * causticVal, 0.50 * causticVal) * (0.35 + 0.65 * wShallowMask) * dayLight;
           outgoingLight += (subSurfaceGlow + causticGlow) * (1.0 - wShoreFoam * 0.72) * wEdgeMask;

           // Optical Fresnel reflection of sky, distant Himalayan peaks & riparian banks
           vec3 reflDir = reflect(-worldViewDir, wWorldNorm);
           float skyAlt = clamp(reflDir.y, 0.0, 1.0);
           vec3 horizonRef = mix(uSkyColor * 0.94, vec3(0.76, 0.89, 0.96), 0.28);
           vec3 zenithRef = uSkyColor * vec3(0.54, 0.77, 0.96);
           vec3 skyEnvRef = mix(horizonRef, zenithRef, pow(max(skyAlt, 0.0001), 0.66));
           ${
             modeCode === 0
               ? `
           float mtnBand = smoothstep(-0.08, 0.14, reflDir.y) * (1.0 - smoothstep(0.14, 0.34, reflDir.y)) * smoothstep(0.0, -0.5, reflDir.z);
           skyEnvRef = mix(skyEnvRef, vec3(0.68, 0.80, 0.90), mtnBand * 0.38);
           float bankTreeShade = (1.0 - smoothstep(-0.02, 0.24, reflDir.y)) * smoothstep(0.24, 0.80, abs(reflDir.x));
           skyEnvRef = mix(skyEnvRef, vec3(0.14, 0.26, 0.18), bankTreeShade * 0.46);`
               : ''
           }
           outgoingLight = mix(outgoingLight, skyEnvRef, worldFresnel * 0.82 * (1.0 - wShoreFoam * 0.75) * wEdgeMask);

           // Crisp pinpoint sun specular sparkles & sun-path glitter
           vec3 halfSum = sunDirN + worldViewDir;
           float halfLen = length(halfSum);
           vec3 halfSun = halfLen > 1e-5 ? halfSum / halfLen : vec3(0.0, 1.0, 0.0);
           float specPinpoint = pow(max(dot(wWorldNorm, halfSun), 0.0001), 280.0);
           float specSheen = pow(max(dot(wWorldNorm, halfSun), 0.0001), 44.0) * 0.12;
           float sunVis = smoothstep(0.01, 0.24, sunDirN.y) * (1.0 - wShoreFoam * 0.65) * wEdgeMask;
           outgoingLight += uSunColor * min(specPinpoint * 1.15 + specSheen, 1.35) * sunVis;

           // Final Beer-Lambert + Fresnel opacity
           float finalAlpha = clamp(mix(riverDepthAlpha, 0.91, pow(worldFresnel, 0.88)) + wShoreFoam * 0.36, 0.16, 0.93);
           ${
             modeCode === 0
               ? `
           float northFeatherNoise = (riverFbm(vec2(vWaterWorldPos.x * 0.42, vWaterWorldPos.z * 0.28)) - 0.5) * 1.9;
           float northHeadT = smoothstep(-411.8, -405.8, vWaterWorldPos.z + northFeatherNoise);
           float northEdgeMask = smoothstep(-0.02, 0.20, wEffectiveDepth) * northHeadT;
           diffuseColor.a = finalAlpha * wEdgeMask * northEdgeMask;`
               : clearBasin
                 ? `
           float bRad = length(vWaterLocal.xz);
           float bSpan = max(0.25, ${maxRadius.toFixed(2)} - ${innerRadius.toFixed(2)});
           float bOuter = clamp((bRad - ${innerRadius.toFixed(2)}) / bSpan, 0.0, 1.0);
           float bMeniscus = smoothstep(0.0, 0.035, bOuter) * smoothstep(1.0, 0.965, bOuter);
           diffuseColor.a = finalAlpha * mix(0.65, 1.0, bMeniscus);`
                 : `
           diffuseColor.a = finalAlpha;`
           }

           if (!gl_FrontFacing) {
             float underWindow = smoothstep(0.56, 0.82, worldNdv);
             outgoingLight = mix(outgoingLight * 0.72, mix(uSkyColor * 0.88, uSunColor, 0.28), underWindow);
           }
         }
         #include <opaque_fragment>`,
      );
  };
}
