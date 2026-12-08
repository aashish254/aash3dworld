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
  // Prevent flooding all slots within the same frame at the same point
  if (elapsed - lastRippleTime < 0.04) {
    const prev = rippleSlots[(rippleCursor + WATER_RIPPLE_COUNT - 1) % WATER_RIPPLE_COUNT];
    if (Math.hypot(prev.x - worldX, prev.y - worldZ) < 0.65) return;
  }
  rippleSlots[rippleCursor].set(worldX, worldZ, elapsed, THREE.MathUtils.clamp(strength, 0.25, 2.0));
  rippleCursor = (rippleCursor + 1) % WATER_RIPPLE_COUNT;
  lastRippleTime = elapsed;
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
}

/**
 * Creates a real-time planar reflective water surface using Three.js Reflector
 * blended with animated capillary ripples, interactive footstep/prop wave rings,
 * Schlick Fresnel reflection, deep sacred pond emerald tint, and atmospheric fog.
 */
export function createReflectivePondSurface(
  geometry: THREE.BufferGeometry,
  options: ReflectivePondOptions = {},
): Reflector {
  const isSoft = Boolean(options.isSoftwareGl);
  const texSize = options.textureSize ?? (isSoft ? 128 : 512);
  const softSlot = nextSoftReflectorSlot++;
  const deepColor = new THREE.Color(options.deepTint ?? 0x0b2d30);
  const shallowColor = new THREE.Color(options.shallowTint ?? 0x226863);
  const reflectivity = options.reflectivity ?? 0.86;
  const rippleStrength = options.rippleStrength ?? 0.022;
  const anchorPos = (options.anchorWorldPos ?? new THREE.Vector3(-280, 0, 96)).clone();
  const maxActiveDist = options.maxActiveDistance ?? 145;

  const customShader = {
    name: 'SacredPondReflectiveWaterShader',
    uniforms: {
      color: { value: new THREE.Color(0xc8dfdd) },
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
        float wt = uWaterTime * 1.15;
        vec2 wp = baseWorld.xz;
        float gain = 1.0 + clamp(uRainIntensity, 0.0, 1.0) * 0.45;
        float wA = sin(dot(wp, vec2(0.84, 0.54)) * 1.55 - wt * 1.35) * 0.0055;
        float wB = cos(dot(wp, vec2(-0.61, 0.79)) * 2.25 + wt * 1.05) * 0.0042;
        float wC = sin(dot(wp, vec2(0.32, -0.95)) * 3.40 - wt * 1.65) * 0.0026;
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
      uniform vec4 uWaterRipples[${WATER_RIPPLE_COUNT}];
      uniform vec3 uPlayerWaterPos;
      uniform float uPlayerWaterSpeed;
      uniform float uPlayerPondProximity;

      varying vec4 vProjUv;
      varying vec3 vWorldPos;
      varying vec2 vPondUv;
      varying float vWaveCrest;

      #include <logdepthbuf_pars_fragment>

      vec3 rainHash3(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yxz + 33.33);
        return fract((p3.xxy + p3.yzz) * p3.zyx);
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

        float t = uWaterTime * 0.92;
        vec2 wp = vWorldPos.xz;

        // Multi-angled organic capillary wave octaves with subtle cross-phase warp (genuine liquid ripples)
        vec2 dir1 = vec2(0.84, 0.54);
        vec2 dir2 = vec2(-0.61, 0.79);
        vec2 dir3 = vec2(0.32, -0.95);
        vec2 dir4 = vec2(-0.92, -0.39);
        float warp1 = sin(wp.y * 0.85 + t * 0.55) * 0.42;
        float warp2 = cos(wp.x * 0.92 - t * 0.48) * 0.36;
        float p1 = dot(wp, dir1) * 1.95 - t * 1.25 + warp1;
        float p2 = dot(wp, dir2) * 2.85 + t * 0.96 + warp2;
        float p3 = dot(wp, dir3) * 4.35 - t * 1.48 - warp1 * 0.5;
        float p4 = dot(wp, dir4) * 6.15 + t * 1.32 + warp2 * 0.5;
        float w1 = sin(p1);
        float w2 = cos(p2);
        float w3 = sin(p3);
        float w4 = cos(p4);

        float rainAmt = clamp(uRainIntensity, 0.0, 1.0);
        float windGain = 1.0 + rainAmt * 0.65;
        vec2 grad = dir1 * cos(p1) * 0.026
                  - dir2 * sin(p2) * 0.020
                  + dir3 * cos(p3) * 0.014
                  - dir4 * sin(p4) * 0.0095;
        float gx = grad.x * windGain;
        float gz = grad.y * windGain;

        // Procedural multi-scale raindrop ripple rings across pond surface when raining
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

        // World-space interactive concentric ripple rings (pilgrim trails, bridges, wading & splashes)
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

        // Continuous shader-based player proximity & movement wave field around pond shores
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
        vec3 toCam = cameraPosition - vWorldPos;
        float camDist = length(toCam);
        vec3 V = toCam / max(camDist, 0.0001);

        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.05 + 0.90 * pow(max(1.0 - ndv, 0.0001), 4.1);

        // Edge-distance parameter from UV perimeter for brick-step depth absorption & organic shoreline lap
        float edgeDist = clamp(min(min(vPondUv.x, 1.0 - vPondUv.x), min(vPondUv.y, 1.0 - vPondUv.y)), 0.0, 0.5);
        float shallowMask = 1.0 - smoothstep(0.0, 0.18, edgeDist);

        // Projective planar reflection lookup with strong liquid wave refraction (eliminates flat glass sheet)
        vec4 reflUv = vProjUv;
        float projW = max(reflUv.w, 0.001);
        vec2 rippleDisp = vec2(gx * 1.15, gz * 0.95) * (uRippleStrength * 17.5) * projW;
        reflUv.xy += rippleDisp;
        vec2 safeNd = clamp(reflUv.xy / projW, 0.005, 0.995);
        reflUv.xy = safeNd * projW;
        vec3 planarRefl = texture2DProj(tDiffuse, reflUv).rgb;

        // Sharp intersecting caustic web filaments + turquoise subsurface scatter on wave crests
        float cFilamentA = 1.0 - smoothstep(0.0, 0.34, abs(sin(wp.x * 1.45 + cos(wp.y * 1.25 + t * 0.85)) + cos(wp.y * 1.55 - sin(wp.x * 1.15 - t * 0.72))));
        float cFilamentB = 1.0 - smoothstep(0.0, 0.36, abs(cos(wp.x * 2.15 - sin(wp.y * 1.95 - t * 0.95)) - sin(wp.y * 2.05 + cos(wp.x * 1.85 + t * 0.68))));
        float causticWeb = clamp(cFilamentA * 0.62 + cFilamentB * 0.48, 0.0, 1.0);
        float crestScatter = smoothstep(-0.003, 0.011, vWaveCrest);

        float depthMix = clamp(0.10 + 0.16 * (1.0 - ndv) + shallowMask * 0.56, 0.0, 1.0);
        vec3 waterBody = mix(uDeepColor, uShallowColor, depthMix);
        waterBody += vec3(0.032, 0.125, 0.115) * crestScatter * (0.55 + shallowMask * 0.45);
        waterBody += vec3(0.024, 0.095, 0.085) * causticWeb * (0.28 + shallowMask * 0.68);

        // Blend rich water body with distorted planar reflection & sky Fresnel (not uniform glass mirror)
        vec3 envReflect = mix(planarRefl * color * 0.92, uSkyColor * 0.86, 0.14 + rainAmt * 0.16);
        float reflWeight = clamp(fresnel * uReflectivity * 0.74 + 0.06 - rainAmt * 0.04, 0.11, 0.72);
        vec3 col = mix(waterBody, envReflect, reflWeight);

        // Soft organic water-edge meniscus against stone/brick ghat steps
        float organicEdgeNoise = sin(wp.x * 2.1 + wp.y * 1.7 + t * 0.7) * 0.0045 + cos(wp.x * 3.7 - wp.y * 2.9 - t * 0.9) * 0.0035;
        float shoreEdge = max(0.0, edgeDist + organicEdgeNoise);
        float shoreFoam = (1.0 - smoothstep(0.0, 0.018, shoreEdge)) * (0.16 + 0.14 * smoothstep(0.2, 0.85, w1 * 0.5 + 0.5));

        // Crisp sun specular sparkles on broken wave crests + subtle broader sheen
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        float sunHeight = smoothstep(0.02, 0.25, L.y);
        float specSharp = pow(max(dot(N, H), 0.0001), 220.0) * sunHeight;
        float specSheen = pow(max(dot(N, H), 0.0001), 38.0) * sunHeight * 0.14;
        col += uSunColor * (specSharp * 0.95 + specSheen);

        // Interactive splash, shoreline & raindrop ring foam highlights
        col = mix(col, vec3(0.92, 0.97, 0.96), clamp(interactiveFoam + shoreFoam, 0.0, 0.84));

        // Beer-Lambert opacity: clear turquoise glimpse at shallow steps, deeper rich absorption toward center
        float frontAlpha = mix(0.84, 0.985, smoothstep(0.0, 0.16, edgeDist));

        // Match scene exponential squared fog
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
        if (!gl_FrontFacing) {
          // Underwater underside view: Snell's window looking up toward sky + total internal reflection
          vec3 Nunder = normalize(vec3(gx, -1.0, gz));
          float ndvUnder = clamp(dot(Nunder, V), 0.0, 1.0);
          float snellMask = smoothstep(0.58, 0.80, ndvUnder);
          float causticUnder = clamp(cFilamentA * 0.65 + cFilamentB * 0.50, 0.0, 1.0);
          vec3 tirCol = mix(uDeepColor * 0.72, uShallowColor * 0.96, 0.25 + 0.45 * causticUnder);
          vec3 skyWindowCol = mix(uSkyColor * 0.92, uSunColor, 0.22 * causticUnder + 0.28 * pow(max(ndvUnder, 0.0001), 3.0));
          vec3 underCol = mix(tirCol, skyWindowCol, snellMask);
          underCol += vec3(0.04, 0.14, 0.13) * causticUnder * 0.65;
          underCol = mix(underCol, vec3(0.86, 0.96, 0.96), clamp(interactiveFoam * 0.75 + shoreFoam * 0.45, 0.0, 0.72));
          float underFog = 1.0 - exp(-max(uFogDensity, 0.052) * max(uFogDensity, 0.052) * camDist * camDist);
          underCol = mix(underCol, uFogColor, clamp(underFog, 0.0, 0.92));
          gl_FragColor = vec4(underCol, 0.93);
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
    color: 0xd6e6e4,
    shader: customShader,
  });

  // Wire shared live environment uniforms directly after Reflector clones shader.uniforms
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

  // Guard against recursive reflector-in-reflector renders + distance & software-GL frame pacing
  const baseOnBeforeRender = reflector.onBeforeRender;
  let hasRenderedOnce = false;
  let frameCounter = 0;
  const lastCamPos = new THREE.Vector3(1e6, 1e6, 1e6);
  const lastCamQuat = new THREE.Quaternion();

  reflector.onBeforeRender = function (renderer, scene, camera, ...rest) {
    if (isRenderingPlanarReflection) return;
    if (camera.position.distanceTo(anchorPos) > maxActiveDist) return;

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
      // Stagger neighboring planar reflectors across odd/even frames so 2+ ponds in Lumbini never render in the same frame
      return;
    }

    isRenderingPlanarReflection = true;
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
      isRenderingPlanarReflection = false;
    }
  };

  reflector.userData.nonCollidable = true;
  reflector.userData.isReflectiveWater = true;
  return reflector;
}

/**
 * Enhances a MeshStandardMaterial with a stylized + physically grounded GLSL water shader:
 * - Multi-octave capillary & current wave displacement
 * - Crisp Bruno-Simon-inspired layered shoreline foam contour ribbons
 * - World-space interactive concentric ripple rings from footsteps, jumps, and splashed props
 * - Analytical wave normal perturbation + Schlick Fresnel sky reflection & sun sparkles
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
  const flowSpeed = options.flowSpeed ?? (options.mode === 'river' ? 2.15 : 1.25);

  const deepColor = new THREE.Color(
    options.deepTint ??
      (options.mode === 'river'
        ? 0x0d4c59
        : options.mode === 'lake'
          ? 0x0e4f60
          : 0x115862),
  );
  const shallowColor = new THREE.Color(
    options.shallowTint ??
      (options.mode === 'river'
        ? 0x2f8a88
        : options.mode === 'lake'
          ? 0x359699
          : 0x32908c),
  );

  material.side = THREE.DoubleSide;
  material.customProgramCacheKey = () =>
    `realistic-water-v8-${modeCode}-${isCircle ? 'circ' : 'rect'}-${clearBasin ? 'clr' : 'std'}-${maxRadius.toFixed(1)}-${innerRadius.toFixed(2)}`;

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
         float w1 = sin(position.z * 0.58 - wt * 1.18 + sin(position.x * 0.78) * 1.35) * 0.024;
         float w2 = cos(position.x * 1.42 - position.z * 0.86 - wt * 0.92) * 0.014;
         float w3 = sin((position.x * 2.15 + position.z * 1.75) - wt * 1.65) * 0.008;
         float wh = (w1 + w2 + w3) * waveDepthGain;`
             : modeCode === 1
               ? `
         float w1 = sin(position.x * 0.92 + position.z * 0.55 - wt * 1.1) * 0.022;
         float w2 = cos(position.z * 1.35 - position.x * 0.68 - wt * 0.85) * 0.015;
         float w3 = sin(length(position.xz) * 1.9 - wt * 1.45) * 0.009;
         float wh = w1 + w2 + w3;`
               : `
         float rad = length(position.xz);
         float wAmp = ${clearBasin ? '0.26' : '1.0'};
         float w1 = sin(rad * 2.2 - wt * 1.3 + sin(position.x * 1.7) * 0.4) * 0.011 * wAmp;
         float w2 = cos(position.x * 2.6 + position.z * 2.1 - wt * 0.95) * 0.007 * wAmp;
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
         float riverDepthAlpha = 0.90;
         ${
           modeCode === 0
             ? `
         vec2 wpR = vWaterWorldPos.xz;
         float edgeNorm = abs(vWaterUv.x - 0.5) * 2.0;
         float flowWarp = riverFbm(vec2(wpR.x * 0.44, wpR.y * 0.24 - wt * 0.46));
         float shoreMicro = (riverFbm(vec2(wpR.x * 1.45, wpR.y * 1.15 - wt * 0.18)) - 0.5) * 0.036;
         float effDepth = vBedDepth + shoreMicro;
         if (effDepth < -0.02) discard;

         float meniscusFade = smoothstep(-0.012, 0.082, effDepth);
         float edgeDist = clamp(edgeNorm + (flowWarp - 0.5) * 0.08, 0.0, 1.0);
         float depthNorm = clamp(effDepth / 0.68, 0.0, 1.0);
         float shallowT = 1.0 - smoothstep(0.06, 0.52, effDepth);
         float flowMask = clamp(vChannelFlow, 0.0, 1.0);

         float macroFlowB = riverFbm(vec2(wpR.x * 0.92 + flowWarp * 0.85, wpR.y * 0.48 - wt * (0.68 + 0.36 * flowMask)));
         float foamLaceNoise = riverFbm(vec2(wpR.x * 2.65 + flowWarp * 1.5, wpR.y * 2.15 - wt * 0.86));
         float fineBubbleNoise = riverFbm(vec2(wpR.x * 5.8 - macroFlowB * 1.2, wpR.y * 5.2 - wt * 1.15));

         // Delicate frothy shore meniscus right along 1-10cm shallow stones (zero solid white paint smears)
         float shoreMeniscusBand = smoothstep(0.002, 0.026, effDepth) * (1.0 - smoothstep(0.035, 0.125, effDepth));
         float lacyEdge = shoreMeniscusBand * smoothstep(0.48, 0.78, foamLaceNoise * 0.65 + fineBubbleNoise * 0.45);
         float currentStreak = smoothstep(0.68, 0.88, macroFlowB * 0.62 + foamLaceNoise * 0.44) * flowMask * smoothstep(0.18, 0.48, effDepth);`
             : modeCode === 1
               ? `
         float edgeNorm = clamp(length(vWaterLocal.xz) / ${maxRadius.toFixed(2)}, 0.0, 1.0);
         float angL = atan(vWaterLocal.z, vWaterLocal.x);
         float edgeNoise = sin(angL * 9.0 + wt * 0.65) * 0.025 + cos(angL * 5.0 - wt * 0.45) * 0.015;
         float edgeDist = clamp(edgeNorm + edgeNoise, 0.0, 1.05);
         float shoreBand = smoothstep(0.89, 0.99, edgeDist);
         float contourPhase = (1.0 - edgeDist) * 32.0 - wt * 1.25;
         float contourWave1 = smoothstep(0.70, 0.92, sin(contourPhase)) * smoothstep(0.78, 0.95, edgeDist);
         float contourWave2 = smoothstep(0.78, 0.94, sin(contourPhase * 0.7 + angL * 3.0)) * smoothstep(0.70, 0.89, edgeDist) * (1.0 - smoothstep(0.90, 0.97, edgeDist));
         float f1 = sin(vWaterLocal.x * 1.25 - vWaterLocal.z * 0.95 + wt * 1.1);
         float f2 = cos(length(vWaterLocal.xz) * 2.4 - wt * 1.35);`
                : isCircle
                  ? `
         float radialR = length(vWaterLocal.xz);
         float spanR = max(0.25, ${maxRadius.toFixed(2)} - ${innerRadius.toFixed(2)});
         float outerNorm = clamp((radialR - ${innerRadius.toFixed(2)}) / spanR, 0.0, 1.0);
         float edgeNorm = clamp(1.0 - min(outerNorm, 1.0 - outerNorm) * 2.0, 0.0, 1.0);
         float angC = atan(vWaterLocal.z, vWaterLocal.x);
         float edgeNoise = sin(angC * 6.0 + wt * 0.7) * 0.028 + cos(angC * 9.0 - wt * 0.5) * 0.018;
         float edgeDist = clamp(edgeNorm + edgeNoise, 0.0, 1.04);
         float shoreBand = smoothstep(0.88, 0.99, edgeDist);
         float contourPhase = (1.0 - edgeDist) * 18.0 - wt * 1.15;
         float contourWave1 = smoothstep(0.80, 0.96, sin(contourPhase)) * smoothstep(0.76, 0.96, edgeDist);
         float contourWave2 = 0.0;
         float f1 = sin(radialR * 3.8 - wt * 1.45 + cos(angC * 3.0) * 0.45);
         float f2 = cos(vWaterLocal.x * 3.1 - vWaterLocal.z * 2.7 + wt * 1.05);`
                  : `
         float edgeNorm = clamp(max(abs(vWaterLocal.x), abs(vWaterLocal.z)) / ${maxRadius.toFixed(2)}, 0.0, 1.0);
         float edgeNoise = sin((vWaterLocal.x + vWaterLocal.z) * 2.2 - wt) * 0.025;
         float edgeDist = clamp(edgeNorm + edgeNoise, 0.0, 1.05);
         float shoreBand = smoothstep(0.86, 0.99, edgeDist);
         float contourPhase = (1.0 - edgeDist) * 18.0 - wt * 1.3;
         float contourWave1 = smoothstep(0.72, 0.92, sin(contourPhase)) * smoothstep(0.74, 0.95, edgeDist);
         float contourWave2 = 0.0;
         float f1 = sin(length(vWaterLocal.xz) * 3.1 - wt * 1.45);
         float f2 = cos(vWaterLocal.x * 2.8 - vWaterLocal.z * 2.4 + wt * 1.1);`
         }

         // Interactive expanding concentric water ripples from footsteps, trails & rain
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
         // True Beer-Lambert depth gradient: crystal-clear shallow turquoise -> luminous jade -> deep Himalayan teal
         vec3 clearShoreCol = mix(uWaterShallow, vec3(0.36, 0.72, 0.68), 0.34);
         vec3 midStreamCol = mix(uWaterShallow, uWaterDeep, 0.48);
         vec3 waterCol = mix(clearShoreCol, midStreamCol, smoothstep(0.05, 0.32, effDepth));
         waterCol = mix(waterCol, uWaterDeep, smoothstep(0.30, 0.78, effDepth));
         waterCol = mix(waterCol, waterCol * vec3(0.88, 1.08, 1.06), macroFlowB * 0.30);

         // Multi-scale refracted riverbed caustics & glacial current eddies
         float rCausA = 1.0 - smoothstep(0.0, 0.34, abs(sin(wpR.x * 2.25 + cos(wpR.y * 1.95 - wt * 0.88)) + cos(wpR.y * 2.15 - wt * 1.02 - sin(wpR.x * 1.80))));
         float rCausB = 1.0 - smoothstep(0.0, 0.36, abs(cos(wpR.x * 3.15 - sin(wpR.y * 2.75 - wt * 1.18)) - sin(wpR.y * 2.85 - wt * 0.92 + cos(wpR.x * 2.45))));
         float causticWeb = clamp(rCausA * 0.56 + rCausB * 0.48, 0.0, 1.0) * (0.28 + 0.72 * shallowT);
         waterCol += vec3(0.065, 0.185, 0.165) * causticWeb;

         // Subsurface sunlit emerald glow on rising river swells
         float crestScatter = smoothstep(-0.004, 0.022, vWaveCrest);
         waterCol += vec3(0.04, 0.14, 0.13) * crestScatter * (0.35 + 0.65 * flowMask);

         float totalFoam = clamp(lacyEdge * 0.46 + currentStreak * 0.24 + interactiveFoam * 0.72, 0.0, 0.74);
         vec3 foamColor = vec3(0.92, 0.97, 0.99);
         diffuseColor.rgb = mix(waterCol, foamColor, totalFoam);
         float beerAbsorption = 1.0 - exp(-max(0.0, effDepth) * 2.45);
         riverDepthAlpha = clamp(mix(0.24, 0.88, beerAbsorption) + totalFoam * 0.26, 0.16, 0.94) * meniscusFade;`
             : clearBasin
               ? `
         vec3 waterCol = mix(uWaterDeep, uWaterShallow, smoothstep(0.32, 0.96, edgeNorm) * 0.42);
         float cFilA = 1.0 - smoothstep(0.0, 0.36, abs(sin(vWaterWorldPos.x * 2.2 + cos(vWaterWorldPos.z * 1.9 + wt * 0.85)) + cos(vWaterWorldPos.z * 2.4 - sin(vWaterWorldPos.x * 1.8 - wt * 0.72))));
         float cFilB = 1.0 - smoothstep(0.0, 0.38, abs(cos(vWaterWorldPos.x * 3.1 - sin(vWaterWorldPos.z * 2.8 - wt * 0.95)) - sin(vWaterWorldPos.z * 2.9 + cos(vWaterWorldPos.x * 2.6 + wt * 0.68))));
         float causticWeb = clamp(cFilA * 0.58 + cFilB * 0.45, 0.0, 1.0);
         waterCol += vec3(0.022, 0.088, 0.082) * causticWeb;
         float goldBounce = exp(-max(0.0, length(vWaterLocal.xz) - ${innerRadius.toFixed(2)}) * 2.15);
         waterCol += vec3(0.14, 0.10, 0.025) * goldBounce * (0.65 + 0.35 * causticWeb);
         float totalFoam = clamp(interactiveFoam * 0.65, 0.0, 0.55);
         diffuseColor.rgb = mix(waterCol, vec3(0.88, 0.95, 0.96), totalFoam);`
               : `
         vec3 waterCol = mix(uWaterDeep, uWaterShallow, smoothstep(0.18, 0.92, edgeNorm));
         float caustic = smoothstep(0.54, 0.96, (f1 * f2) * 0.5 + 0.5);
         waterCol += vec3(0.03, 0.09, 0.10) * caustic;

         float maxFoamCap = ${isCircle ? '0.46' : '0.84'};
         float totalFoam = clamp(shoreBand * ${isCircle ? '0.20' : '0.52'} + contourWave1 * ${isCircle ? '0.24' : '0.62'} + contourWave2 * 0.34 + interactiveFoam, 0.0, maxFoamCap);
         vec3 foamColor = vec3(0.90, 0.96, 0.97);
         diffuseColor.rgb = mix(waterCol, foamColor, totalFoam);`
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         ${modeCode === 0 ? 'roughnessFactor = 0.90;' : ''}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float wtn = uWaterTime * ${flowSpeed.toFixed(2)};
           vec2 wpN = vWaterWorldPos.xz;
           vec3 toWorldCamN = cameraPosition - vWaterWorldPos;
           float worldCamDistN = length(toWorldCamN);
           ${
             modeCode === 0
               ? `
           // Distance-antialiased flow-advected capillary & turbulent eddy ripples (zero moire bands)
           vec2 d1N = normalize(vec2(0.87, 0.49));
           vec2 d2N = normalize(vec2(-0.76, 0.65));
           vec2 d3N = normalize(vec2(0.41, 0.91));
           vec2 d4N = normalize(vec2(-0.58, -0.81));
           float speedFactor = 0.58 + 0.55 * flowMask;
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
           float normalGain = (0.32 + 0.72 * smoothstep(0.01, 0.28, effDepth)) * (1.0 + rainAmt * 0.55);
           vec2 nGrad = (d1N * cos(p1N) * 0.036
                       - d2N * sin(p2N) * 0.028 * aaMid
                       + d3N * cos(p3N) * 0.018 * aaHigh
                       - d4N * sin(p4N) * 0.011 * aaHigh) * normalGain;`
               : `
           vec2 d1N = vec2(0.84, 0.54);
           vec2 d2N = vec2(-0.61, 0.79);
           vec2 d3N = vec2(0.32, -0.95);
           vec2 d4N = vec2(-0.92, -0.39);
           float warp1N = sin(wpN.y * 1.15 + wtn * 0.55) * 0.52;
           float warp2N = cos(wpN.x * 1.22 - wtn * 0.48) * 0.46;
           float p1N = dot(wpN, d1N) * 2.15 - wtn * 1.18 + warp1N;
           float p2N = dot(wpN, d2N) * 3.05 + wtn * 0.94 + warp2N;
           float p3N = dot(wpN, d3N) * 4.45 - wtn * 1.42 - warp1N * 0.5;
           float p4N = dot(wpN, d4N) * 6.25 + wtn * 1.28 + warp2N * 0.5;
           float slopeGain = ${clearBasin ? '0.42' : '1.0'};
           vec2 nGrad = (d1N * cos(p1N) * 0.026
                       - d2N * sin(p2N) * 0.020
                       + d3N * cos(p3N) * 0.014
                       - d4N * sin(p4N) * 0.009) * slopeGain;`
           }
           float gx = nGrad.x + rippleGradX;
           float gz = nGrad.y + rippleGradZ;
           vec3 rippleWorldN = normalize(vec3(-gx, 1.0, -gz));
           vec3 rippleViewN = normalize((viewMatrix * vec4(rippleWorldN, 0.0)).xyz);
           normal = ${modeCode === 0 || clearBasin ? 'rippleViewN' : 'normalize(mix(normal, rippleViewN, 0.65))'};

           float viewLenW = length(vViewPosition);
           vec3 viewDirW = viewLenW > 1e-5 ? vViewPosition / viewLenW : vec3(0.0, 0.0, 1.0);
           float ndv = clamp(dot(normal, viewDirW), 0.0, 1.0);
           float fresnel = pow(max(1.0 - ndv, 0.0001), ${modeCode === 0 ? '3.4' : clearBasin ? '3.8' : '3.4'});
           ${
             modeCode === 0
               ? `
           vec3 worldViewDir = worldCamDistN > 1e-5 ? toWorldCamN / worldCamDistN : vec3(0.0, 1.0, 0.0);
           float worldNdv = clamp(dot(rippleWorldN, worldViewDir), 0.0, 1.0);
           // Schlick Fresnel F0=0.02 so downward look reveals riverbed pebbles while grazing angles reflect sky & trees
           float worldFresnel = mix(0.02, 0.94, pow(max(1.0 - worldNdv, 0.0001), 4.5));

           vec3 reflDir = reflect(-worldViewDir, rippleWorldN);
           float skyAlt = clamp(reflDir.y, 0.0, 1.0);
           vec3 horizonRef = mix(uSkyColor * 0.92, vec3(0.72, 0.85, 0.92), 0.30);
           vec3 zenithRef = uSkyColor * vec3(0.52, 0.75, 0.94);
           vec3 skyEnvRef = mix(horizonRef, zenithRef, pow(max(skyAlt, 0.0001), 0.68));
           // Subtle Himalayan snow-ridge tint toward -Z and lush green riparian tree reflection along banks
           float mtnBand = smoothstep(-0.08, 0.14, reflDir.y) * (1.0 - smoothstep(0.14, 0.34, reflDir.y)) * smoothstep(0.0, -0.5, reflDir.z);
           skyEnvRef = mix(skyEnvRef, vec3(0.66, 0.78, 0.88), mtnBand * 0.40);
           float bankTreeShade = (1.0 - smoothstep(-0.02, 0.24, reflDir.y)) * smoothstep(0.22, 0.78, abs(reflDir.x));
           skyEnvRef = mix(skyEnvRef, vec3(0.14, 0.26, 0.17), bankTreeShade * 0.54);

           diffuseColor.rgb = mix(diffuseColor.rgb, skyEnvRef, worldFresnel * 0.74 * (1.0 - totalFoam * 0.75) * meniscusFade);

           float sunDirLen = length(uSunDir);
           vec3 sunDirN = sunDirLen > 1e-5 ? uSunDir / sunDirLen : vec3(0.0, 1.0, 0.0);
           vec3 halfSum = sunDirN + worldViewDir;
           float halfLen = length(halfSum);
           vec3 halfSun = halfLen > 1e-5 ? halfSum / halfLen : vec3(0.0, 1.0, 0.0);
           float specPinpoint = pow(max(dot(rippleWorldN, halfSun), 0.0001), 260.0);
           float specSheen = pow(max(dot(rippleWorldN, halfSun), 0.0001), 46.0) * 0.075;
           float sunVis = max(0.15, sunDirN.y + 0.22) * (1.0 - totalFoam * 0.65) * meniscusFade;
           float specEnergy = min(specPinpoint * 0.88 + specSheen, 1.10) * sunVis;
           diffuseColor.rgb += uSunColor * specEnergy;

           // Organic flow-warped northern confluence transition (no ruler-straight z=-412 cutoff!)
           float northFeatherNoise = (riverFbm(vec2(vWaterWorldPos.x * 0.42, vWaterWorldPos.z * 0.28)) - 0.5) * 1.9;
           float northHeadT = smoothstep(-411.8, -405.8, vWaterWorldPos.z + northFeatherNoise);
           float northEdgeMask = smoothstep(-0.02, 0.20, effDepth) * northHeadT;
           diffuseColor.a = clamp(max(riverDepthAlpha, worldFresnel * 0.68 * meniscusFade), 0.0, 0.95) * northEdgeMask;`
               : clearBasin
                 ? `
           float bRad = length(vWaterLocal.xz);
           float bSpan = max(0.25, ${maxRadius.toFixed(2)} - ${innerRadius.toFixed(2)});
           float bOuter = clamp((bRad - ${innerRadius.toFixed(2)}) / bSpan, 0.0, 1.0);
           float bMeniscus = smoothstep(0.0, 0.04, bOuter) * smoothstep(1.0, 0.96, bOuter);
           vec3 skyReflect = mix(vec3(0.46, 0.66, 0.78), uSkyColor, 0.45);
           diffuseColor.rgb = mix(diffuseColor.rgb, skyReflect, fresnel * 0.26);
           float sunSparkle = pow(clamp(max(0.0, vWaveCrest * 36.0) + max(0.0, abs(gx) + abs(gz)) * 6.5, 0.0001, 1.0), 4.0);
           diffuseColor.rgb += uSunColor * 0.20 * sunSparkle;
           diffuseColor.a = clamp(mix(0.42, 0.88, fresnel) * mix(0.55, 1.0, bMeniscus) + interactiveFoam * 0.42, 0.28, 0.92);`
                 : `
           vec3 skyReflect = mix(vec3(0.42, 0.60, 0.70), uSkyColor, 0.50);
           diffuseColor.rgb = mix(diffuseColor.rgb, skyReflect, fresnel * 0.36);
           float sunSparkle = pow(clamp(max(0.0, vWaveCrest * 18.0) + max(0.0, abs(gx) + abs(gz)) * 3.2, 0.0001, 1.0), 3.2);
           diffuseColor.rgb += uSunColor * 0.12 * sunSparkle;`
           }

           if (!gl_FrontFacing) {
             float underWindow = smoothstep(0.58, 0.84, ndv);
             diffuseColor.rgb = mix(diffuseColor.rgb * 0.65, vec3(0.56, 0.80, 0.84), underWindow);
           }
         }`,
      );
  };
}
