import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { applyRealisticWaterShader, applyUnderwaterBedCaustics } from './waterShader';
import {
  PigeonBehaviorState,
  PigeonFlockCoordinator,
  PigeonSpatialSoundEmitter,
  createPigeonBehaviorState,
  stepPigeonBehavior,
} from './pigeonBehavior';
import type { BirdEnvironmentState } from './janakiMandirBirds';

/**
 * Shared reusable geometry cache for high-detail turned & sculpted Nepali sacred architecture,
 * brass oil lamps, sanctum murtis, temple bells, gajur finials, and stone guardian lions.
 */

export const SACRED_FLAME_UNIFORM_TIME = { value: 0 };

export function updateSacredFlameTime(elapsed: number): void {
  SACRED_FLAME_UNIFORM_TIME.value = elapsed;
}

/**
 * Creates a realistic animated GLSL water stream ShaderMaterial for temple taps,
 * Dhara spouts, and Makara fountains (scrolling aerated streaks, sparkling highlights,
 * subtle flow-wave waist modulation, and smooth Fresnel edges).
 */
export function createAnimatedWaterStreamMaterial(
  uTime: { value: number } = SACRED_FLAME_UNIFORM_TIME,
  options: { speed?: number; opacity?: number; tint?: THREE.ColorRepresentation } = {},
): THREE.ShaderMaterial {
  const speed = options.speed ?? 3.4;
  const opacity = options.opacity ?? 0.78;
  const tint = new THREE.Color(options.tint ?? 0x9de8f5);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
      uWaterTint: { value: tint },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec3 p = position;
        // Subtle travelling capillary ripple along the flowing stream (uv.x runs 0..1 along tube)
        float flowPhase = uv.x * 22.0 - uTime * (uSpeed * 4.5);
        float pinch = sin(flowPhase) * 0.0022 + cos(uv.x * 37.0 - uTime * (uSpeed * 6.2) + uv.y * 6.2831) * 0.0012;
        p += normal * pinch * smoothstep(0.0, 0.15, uv.x);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uOpacity;
      uniform vec3 uWaterTint;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float flowA = vnoise(vec2(vUv.y * 8.0, vUv.x * 16.0 - uTime * uSpeed * 2.8));
        float flowB = vnoise(vec2(vUv.y * 14.0 + 3.1, vUv.x * 28.0 - uTime * uSpeed * 4.6));
        float foamStreak = smoothstep(0.54, 0.90, flowA * 0.6 + flowB * 0.45);
        float glint = smoothstep(0.74, 0.96, flowB) * 0.85;
        float fresnel = pow(1.0 - max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0), 2.1);

        // Bright frothy core + clear glassy blue-white sheen + soft entry/exit blend
        vec3 baseCol = mix(uWaterTint * 0.88, vec3(0.95, 0.99, 1.0), foamStreak * 0.72 + fresnel * 0.45);
        baseCol += vec3(0.45, 0.55, 0.60) * glint;
        float endFade = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.94, 1.0, vUv.x) * 0.25);
        float alpha = clamp((uOpacity * (0.58 + foamStreak * 0.34 + fresnel * 0.38)) * endFade, 0.12, 0.94);
        gl_FragColor = vec4(baseCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Welds vertex normals across the phi=0 / phi=2π seam of a LatheGeometry so
 * metallic and polished marble cylinders wrap reflections seamlessly with zero vertical crease.
 */
export function weldLatheSeamNormals(geo: THREE.LatheGeometry, radialSegs: number): THREE.LatheGeometry {
  geo.computeVertexNormals();
  const norm = geo.getAttribute('normal');
  const pos = geo.getAttribute('position');
  if (!norm || !pos) return geo;
  const cols = radialSegs + 1;
  const rows = Math.floor(pos.count / cols);
  if (rows <= 0 || cols < 2) return geo;
  for (let r = 0; r < rows; r++) {
    const i0 = r;
    const i1 = radialSegs * rows + r;
    if (i1 >= norm.count) continue;
    const nx = norm.getX(i0) + norm.getX(i1);
    const ny = norm.getY(i0) + norm.getY(i1);
    const nz = norm.getZ(i0) + norm.getZ(i1);
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-6) {
      const inv = 1 / len;
      norm.setXYZ(i0, nx * inv, ny * inv, nz * inv);
      norm.setXYZ(i1, nx * inv, ny * inv, nz * inv);
    }
  }
  norm.needsUpdate = true;
  return geo;
}

let cachedSculptedPetalGeo: THREE.BufferGeometry | null = null;
function getSculptedLotusPetalGeo(): THREE.BufferGeometry {
  if (cachedSculptedPetalGeo) return cachedSculptedPetalGeo;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.056, 0.015, 0.068, 0.075, 0.038, 0.125);
  shape.quadraticCurveTo(0.014, 0.158, 0, 0.175);
  shape.quadraticCurveTo(-0.014, 0.158, -0.038, 0.125);
  shape.bezierCurveTo(-0.068, 0.075, -0.056, 0.015, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.009);
  // Subtle outward cup curvature + raised central midrib ridge along +Z
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / 0.175, 0, 1);
    const centerRidge = Math.max(0, 1 - Math.abs(x) / 0.045) * 0.007 * Math.sin(t * Math.PI);
    const curveZ = Math.sin(t * Math.PI * 0.85) * 0.014 + Math.pow(t, 2.2) * 0.010;
    pos.setZ(i, pos.getZ(i) + curveZ + (pos.getZ(i) > 0 ? centerRidge : 0));
  }
  geo.computeVertexNormals();
  cachedSculptedPetalGeo = geo;
  return cachedSculptedPetalGeo;
}

let cachedDeepaSpoutGeo: THREE.BufferGeometry | null = null;
function getSculptedDeepaSpoutGeo(): THREE.BufferGeometry {
  if (cachedDeepaSpoutGeo) return cachedDeepaSpoutGeo;
  // Boat/leaf-shaped pinched brass Panaas diyo bowl projecting along +Z
  const outer = new THREE.Shape();
  outer.moveTo(-0.036, 0);
  outer.bezierCurveTo(-0.044, 0.025, -0.036, 0.065, -0.016, 0.095);
  outer.quadraticCurveTo(-0.006, 0.112, 0, 0.118);
  outer.quadraticCurveTo(0.006, 0.112, 0.016, 0.095);
  outer.bezierCurveTo(0.036, 0.065, 0.044, 0.025, 0.036, 0);
  outer.closePath();

  const bowl = new THREE.ExtrudeGeometry(outer, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  bowl.rotateX(Math.PI / 2);
  // Dish concave curve up toward wick tip (+Z)
  const pos = bowl.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(z / 0.118, 0, 1);
    const rimFlare = Math.min(1, Math.abs(x) / 0.032) * 0.010;
    const tipLift = Math.pow(t, 1.55) * 0.022;
    pos.setY(i, y + rimFlare + tipLift);
  }
  bowl.computeVertexNormals();
  cachedDeepaSpoutGeo = bowl;
  return cachedDeepaSpoutGeo;
}

function addBeadedBrassCollar(
  parent: THREE.Object3D,
  y: number,
  radius: number,
  beadRadius: number,
  count: number,
  beadMat: THREE.Material,
  coreMat: THREE.Material,
): void {
  const core = new THREE.Mesh(
    new THREE.TorusGeometry(radius, beadRadius * 0.88, 10, 32),
    coreMat,
  );
  core.rotation.x = Math.PI / 2;
  core.position.y = y;
  parent.add(core);
  const beadGeo = new THREE.SphereGeometry(beadRadius, 8, 6);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const bead = new THREE.Mesh(beadGeo, beadMat);
    bead.position.set(Math.sin(a) * (radius + beadRadius * 0.25), y, Math.cos(a) * (radius + beadRadius * 0.25));
    parent.add(bead);
  }
}

let cachedFlameGeo: THREE.LatheGeometry | null = null;
export function getSacredTeardropFlameGeo(): THREE.LatheGeometry {
  if (cachedFlameGeo) return cachedFlameGeo;
  const spline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.36, 0.08),
    new THREE.Vector2(0.49, 0.23),
    new THREE.Vector2(0.44, 0.44),
    new THREE.Vector2(0.31, 0.70),
    new THREE.Vector2(0.18, 0.98),
    new THREE.Vector2(0.08, 1.26),
    new THREE.Vector2(0.022, 1.42),
    new THREE.Vector2(0.001, 1.48),
  ]);
  const pts = spline.getPoints(22);
  cachedFlameGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 36), 36);
  return cachedFlameGeo;
}

let cachedConcaveGheeGeo: THREE.LatheGeometry | null = null;
export function getConcaveGheeMeniscusGeo(): THREE.LatheGeometry {
  if (cachedConcaveGheeGeo) return cachedConcaveGheeGeo;
  // Unit-radius concave liquid ghee bath: capillary swell at central wick, gentle basin dip, curved meniscus at brass rim
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.010),
    new THREE.Vector2(0.94, -0.010),
    new THREE.Vector2(1.0, 0.0055),
    new THREE.Vector2(0.96, 0.0040),
    new THREE.Vector2(0.82, 0.0008),
    new THREE.Vector2(0.54, -0.0012),
    new THREE.Vector2(0.22, -0.0008),
    new THREE.Vector2(0.08, 0.0012),
    new THREE.Vector2(0.0, 0.0024),
  ];
  cachedConcaveGheeGeo = new THREE.LatheGeometry(pts, 28);
  cachedConcaveGheeGeo.computeVertexNormals();
  return cachedConcaveGheeGeo;
}

let cachedFlameGlowTex: THREE.DataTexture | null = null;
export function getSharedFlameGlowTexture(): THREE.DataTexture {
  if (cachedFlameGlowTex) return cachedFlameGlowTex;
  const size = 96;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ny = ((y + 0.5) / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const r2 = nx * nx + ny * ny;
      // Strict early zero-clamp so texture corners never reveal faint plane edges
      const edgeFade = r2 >= 0.72 ? 0 : Math.pow(1 - r2 / 0.72, 2.8);
      const falloff = edgeFade * Math.exp(-r2 * 4.5);
      const aVal = Math.round(THREE.MathUtils.clamp(falloff * 255, 0, 255));
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 165;
      data[idx + 2] = 48;
      data[idx + 3] = aVal;
    }
  }
  cachedFlameGlowTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  cachedFlameGlowTex.needsUpdate = true;
  return cachedFlameGlowTex;
}

let cachedMoltenGheeMat: THREE.MeshPhysicalMaterial | null = null;
export function getRealisticMoltenGheeMat(): THREE.MeshPhysicalMaterial {
  if (cachedMoltenGheeMat) return cachedMoltenGheeMat;
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xb8660a,
    roughness: 0.07,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: 0xff730c,
    emissiveIntensity: 0.42,
  });
  mat.customProgramCacheKey = () => 'sacred-molten-ghee-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGheeTime = SACRED_FLAME_UNIFORM_TIME;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vGheeLocalXZ;\nvarying float vGheeSeed;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGheeLocalXZ = position.xz;
        vec4 gLocalOrigin = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          gLocalOrigin = instanceMatrix * gLocalOrigin;
        #endif
        vec4 gOrigin = modelMatrix * gLocalOrigin;
        vGheeSeed = dot(gOrigin.xz, vec2(1.73, 2.41));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uGheeTime;\nvarying vec2 vGheeLocalXZ;\nvarying float vGheeSeed;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float gRad = clamp(length(vGheeLocalXZ), 0.0, 1.0);
        float pulse = 0.92 + 0.08 * sin(uGheeTime * 6.5 + vGheeSeed);
        // Deep amber-honey pool at outer brass wall -> luminous golden-amber core beneath flame
        vec3 rimAmber = vec3(0.32, 0.13, 0.015);
        vec3 midHoney = vec3(0.76, 0.38, 0.04);
        vec3 hotPool = vec3(1.0, 0.78, 0.22);
        vec3 poolCol = mix(midHoney, rimAmber, smoothstep(0.30, 0.96, gRad));
        poolCol = mix(hotPool, poolCol, smoothstep(0.04, 0.44, gRad));
        diffuseColor.rgb = poolCol;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float gEmRad = clamp(length(vGheeLocalXZ), 0.0, 1.0);
        float ePulse = 0.88 + 0.12 * sin(uGheeTime * 7.2 + vGheeSeed * 1.3);
        float innerGlow = (1.0 - smoothstep(0.0, 0.52, gEmRad)) * ePulse;
        float rimCatch = smoothstep(0.86, 0.99, gEmRad) * 0.14;
        totalEmissiveRadiance = vec3(0.95, 0.50, 0.10) * (0.09 + innerGlow * 0.44 + rimCatch);`,
      );
  };
  cachedMoltenGheeMat = mat;
  return mat;
}

const FLAME_SHADER_NOISE_GLSL = `
  float flameHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float flameVNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(flameHash(i), flameHash(i + vec2(1.0, 0.0)), f.x),
      mix(flameHash(i + vec2(0.0, 1.0)), flameHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float flameFbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * flameVNoise(p);
      p = rot * p * 2.12 + vec2(13.7, 7.1);
      a *= 0.48;
    }
    return v;
  }
`;

let cachedFlameBodyMat: THREE.ShaderMaterial | null = null;
export function getFlameBodyShaderMat(): THREE.ShaderMaterial {
  if (cachedFlameBodyMat) return cachedFlameBodyMat;
  cachedFlameBodyMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying float vH;
      varying float vAngle;
      varying float vSeed;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        float h = clamp(position.y / 1.48, 0.0, 1.0);
        vH = h;
        float ang = atan(position.z, position.x);
        vAngle = ang;
        vec4 originLocal = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          originLocal = instanceMatrix * originLocal;
        #endif
        vec4 originW = modelMatrix * originLocal;
        float seed = dot(originW.xz, vec2(1.73, 2.41)) + originW.y * 0.91;
        vSeed = seed;

        vec3 p = position;
        // Organic azimuthal pinch & licking tongue ridges so the mesh breaks up the symmetric cone
        float tongueWave = sin(ang * 3.0 + h * 5.2 - uTime * 7.8 + seed) * 0.14
                         + cos(ang * 5.0 - h * 7.5 + uTime * 11.2 + seed * 1.4) * 0.08;
        float radialWobble = 1.0 + tongueWave * smoothstep(0.12, 0.72, h);
        p.x *= radialWobble;
        p.z *= radialWobble;

        float swayX = sin(uTime * 5.8 + h * 5.6 + seed) * 0.30 * h * h
                    + cos(uTime * 10.6 + h * 9.2 + seed * 1.7) * 0.14 * h * h;
        float swayZ = cos(uTime * 5.1 + h * 5.1 + seed * 1.3) * 0.26 * h * h
                    + sin(uTime * 9.4 + h * 8.4 + seed * 2.1) * 0.12 * h * h;
        float tipStretch = 1.0 + 0.16 * sin(uTime * 7.9 + seed + ang * 2.0) * h
                         + 0.07 * cos(uTime * 13.1 + seed * 1.5);
        p.x += swayX;
        p.z += swayZ;
        p.y *= tipStretch;

        vec4 localP = vec4(p, 1.0);
        vec3 instN = normal;
        #ifdef USE_INSTANCING
          localP = instanceMatrix * localP;
          mat3 im = mat3(instanceMatrix);
          mat3 adj = mat3(cross(im[1], im[2]), cross(im[2], im[0]), cross(im[0], im[1]));
          instN = adj * instN;
        #endif
        vec4 mvPos = modelViewMatrix * localP;
        vViewNormal = normalize(normalMatrix * instN);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vH;
      varying float vAngle;
      varying float vSeed;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      ${FLAME_SHADER_NOISE_GLSL}
      void main() {
        float h = clamp(vH, 0.0, 1.0);
        float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(ndotv, 1.35);

        // Seamless periodic angular coordinates + domain-warped upward advection
        vec2 angCoord = vec2(cos(vAngle), sin(vAngle));
        float warp = flameFbm(angCoord * 2.2 + vec2(vSeed, h * 3.2 - uTime * 3.8));
        float fbmA = flameFbm(vec2(angCoord.x * 2.8 + warp * 1.35 + vSeed, h * 4.4 - uTime * 5.6));
        float fbmB = flameFbm(vec2(angCoord.y * 4.6 - warp * 1.10 + vSeed * 1.6, h * 7.8 - uTime * 8.4));
        float turb = fbmA * 0.62 + fbmB * 0.38;

        // Irregular licking flame tip height per angle (no smooth truncated dome)
        float tongueReach = 0.60 + 0.38 * sin(vAngle * 2.0 + warp * 4.2 + uTime * 4.2) * 0.5 + turb * 0.36;
        float baseFade = smoothstep(0.0, 0.11, h);
        float erodedTip = smoothstep(tongueReach + 0.16, tongueReach - 0.30, h + (1.0 - turb) * 0.24);
        float density = clamp(erodedTip * (0.45 + turb * 0.85), 0.0, 1.0);
        float alpha = baseFade * smoothstep(0.14, 0.72, density) * mix(0.18, 0.94, fresnel);
        if (alpha < 0.02) discard;

        // Realistic blackbody combustion palette (saturated crimson/orange tongues, tight golden heart)
        vec3 deepCrimson = vec3(0.78, 0.07, 0.004);
        vec3 fieryVermilion = vec3(0.98, 0.26, 0.012);
        vec3 saffronAmber = vec3(1.0, 0.58, 0.05);
        vec3 hotGold = vec3(1.0, 0.88, 0.34);
        vec3 oxyBlue = vec3(0.10, 0.38, 0.98);

        float heat = clamp((1.0 - h * 0.92) * 0.68 + turb * 0.42 + fresnel * 0.22 - 0.15, 0.0, 1.0);
        vec3 col = mix(deepCrimson, fieryVermilion, smoothstep(0.12, 0.42, heat));
        col = mix(col, saffronAmber, smoothstep(0.40, 0.70, heat));
        col = mix(col, hotGold, smoothstep(0.72, 0.98, heat) * (1.0 - smoothstep(0.22, 0.52, h)));

        // Subtle sapphire blue oxygen envelope hugging bottom wick collar
        float blueMask = (1.0 - smoothstep(0.02, 0.17, h)) * (1.0 - smoothstep(0.18, 0.78, ndotv * 0.85));
        col = mix(col, oxyBlue, blueMask * 0.78);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  return cachedFlameBodyMat;
}

let cachedFlameCoreMat: THREE.ShaderMaterial | null = null;
export function getFlameCoreShaderMat(): THREE.ShaderMaterial {
  if (cachedFlameCoreMat) return cachedFlameCoreMat;
  cachedFlameCoreMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    vertexShader: `
      uniform float uTime;
      varying float vH;
      varying float vSeed;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        float h = clamp(position.y / 1.48, 0.0, 1.0);
        vH = h;
        vec4 originLocal = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          originLocal = instanceMatrix * originLocal;
        #endif
        vec4 originW = modelMatrix * originLocal;
        float seed = dot(originW.xz, vec2(1.73, 2.41)) + originW.y * 0.91;
        vSeed = seed;

        vec3 p = position;
        p.x += sin(uTime * 5.8 + h * 5.6 + seed) * 0.24 * h * h;
        p.z += cos(uTime * 5.1 + h * 5.1 + seed * 1.3) * 0.21 * h * h;
        p.y *= 1.0 + 0.11 * sin(uTime * 7.9 + seed);

        vec4 localP = vec4(p, 1.0);
        vec3 instN = normal;
        #ifdef USE_INSTANCING
          localP = instanceMatrix * localP;
          mat3 im = mat3(instanceMatrix);
          mat3 adj = mat3(cross(im[1], im[2]), cross(im[2], im[0]), cross(im[0], im[1]));
          instN = adj * instN;
        #endif
        vec4 mvPos = modelViewMatrix * localP;
        vViewNormal = normalize(normalMatrix * instN);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vH;
      varying float vSeed;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        float h = clamp(vH, 0.0, 1.0);
        float ndotv = clamp(abs(dot(normalize(vViewNormal), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(ndotv, 2.35);
        float vertMask = smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.28, 0.78, h));
        float flicker = 0.84 + 0.16 * sin(uTime * 12.7 + vSeed) * cos(uTime * 7.3 + vSeed * 0.7);
        float alpha = fresnel * vertMask * 0.50 * flicker;
        if (alpha < 0.01) discard;

        vec3 oxyBlue = vec3(0.14, 0.46, 1.0);
        vec3 whiteHot = vec3(1.0, 0.94, 0.70);
        vec3 amberGlow = vec3(1.0, 0.46, 0.06);
        vec3 col = mix(whiteHot, amberGlow, smoothstep(0.22, 0.75, h));
        col = mix(oxyBlue, col, smoothstep(0.05, 0.18, h));
        gl_FragColor = vec4(col * 0.78, alpha);
      }
    `,
  });
  return cachedFlameCoreMat;
}

let cachedFlameWispMat: THREE.ShaderMaterial | null = null;
export function getFlameWispShaderMat(): THREE.ShaderMaterial {
  if (cachedFlameWispMat) return cachedFlameWispMat;
  cachedFlameWispMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      varying float vStripIdx;
      void main() {
        vUv = uv;
        float h = clamp(position.y / 1.68, 0.0, 1.0);
        vec4 originLocal = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          originLocal = instanceMatrix * originLocal;
        #endif
        vec4 originW = modelMatrix * originLocal;
        float seed = dot(originW.xz, vec2(1.73, 2.41)) + originW.y * 0.91;
        vSeed = seed;
        vStripIdx = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);

        vec3 p = position;
        float gust = sin(uTime * 6.2 + h * 6.0 + seed + position.x * 3.1) * 0.28 * h * h;
        float curl = cos(uTime * 5.4 + h * 5.2 + seed * 1.4 + position.z * 3.1) * 0.25 * h * h;
        p.x += gust;
        p.z += curl;
        p.y *= 1.0 + 0.12 * sin(uTime * 8.4 + seed);
        vec4 localP = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          localP = instanceMatrix * localP;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * localP;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      varying float vStripIdx;
      ${FLAME_SHADER_NOISE_GLSL}
      void main() {
        float h = vUv.y;
        float edge = abs(vUv.x * 2.0 - 1.0);

        vec2 uvWarp = vec2(vUv.x * 3.2 + vSeed, h * 3.4 - uTime * 4.0);
        float w = flameFbm(uvWarp);
        float n1 = flameFbm(vec2((vUv.x + (w - 0.5) * 0.35) * 4.4 + vSeed, h * 4.8 - uTime * 6.2));
        float n2 = flameFbm(vec2((vUv.x - (w - 0.5) * 0.28) * 8.6 + vSeed * 1.9, h * 9.6 - uTime * 9.4));
        float turb = n1 * 0.64 + n2 * 0.36;

        // Sharp organic licking tongue taper with zero flat edge seams
        float taper = mix(0.82, 0.06, pow(h, 0.78));
        float lateralDrift = (w - 0.5) * 0.32 * smoothstep(0.15, 0.9, h);
        float dEdge = abs((vUv.x * 2.0 - 1.0) + lateralDrift);
        float widthMask = smoothstep(taper, taper * 0.18, dEdge + (1.0 - turb) * 0.28);
        float tipHeight = 0.68 + 0.30 * turb;
        float heightMask = smoothstep(0.02, 0.14, h) * smoothstep(tipHeight + 0.12, tipHeight - 0.36, h);
        float alpha = widthMask * heightMask * 0.72 * smoothstep(0.98, 0.72, edge);
        if (alpha < 0.018) discard;

        vec3 crimson = vec3(0.92, 0.12, 0.008);
        vec3 fieryOrange = vec3(1.0, 0.38, 0.02);
        vec3 brightAmber = vec3(1.0, 0.72, 0.12);
        float coreTemp = clamp((1.0 - dEdge) * (1.0 - h * 0.85) + turb * 0.35 - 0.15, 0.0, 1.0);
        vec3 col = mix(crimson, fieryOrange, smoothstep(0.15, 0.52, coreTemp));
        col = mix(col, brightAmber, smoothstep(0.55, 0.95, coreTemp));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  return cachedFlameWispMat;
}

let cachedWickStalkGeo: THREE.CylinderGeometry | null = null;
let cachedWickCharGeo: THREE.CylinderGeometry | null = null;
let cachedWickEmberGeo: THREE.SphereGeometry | null = null;
let cachedFlameWispRibbonGeo: THREE.BufferGeometry | null = null;
let cachedHaloSphereGeo: THREE.SphereGeometry | null = null;
let cachedWickCottonMat: THREE.MeshStandardMaterial | null = null;
let cachedWickCharMat: THREE.MeshStandardMaterial | null = null;
let cachedWickEmberMat: THREE.MeshBasicMaterial | null = null;
let cachedFlameHaloMat: THREE.ShaderMaterial | null = null;

export function getSharedFlameRigParts() {
  if (!cachedWickStalkGeo) {
    cachedWickStalkGeo = new THREE.CylinderGeometry(0.0042, 0.0068, 0.014, 10);
    cachedWickStalkGeo.translate(0, 0.005, 0);
  }
  if (!cachedWickCharGeo) {
    cachedWickCharGeo = new THREE.CylinderGeometry(0.0022, 0.0040, 0.010, 10);
    cachedWickCharGeo.translate(0, 0.014, 0);
  }
  if (!cachedWickEmberGeo) {
    cachedWickEmberGeo = new THREE.SphereGeometry(0.0032, 8, 6);
    cachedWickEmberGeo.scale(0.95, 1.35, 0.95);
    cachedWickEmberGeo.translate(0, 0.019, 0);
  }
  if (!cachedFlameWispRibbonGeo) {
    // 5 curved & subtly twisted overlapping flame tongue ribbons (no flat quad cross look)
    const ribbonParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) {
      const pRaw = new THREE.PlaneGeometry(1.0, 1.68, 4, 14);
      const p = pRaw.index ? pRaw.toNonIndexed() : pRaw;
      const pos = p.getAttribute('position');
      const angOffset = i * 1.37;
      for (let k = 0; k < pos.count; k++) {
        const yNorm = (pos.getY(k) + 0.84) / 1.68;
        const sCurve = Math.sin(yNorm * Math.PI * 1.4 + angOffset) * 0.14 * yNorm;
        const twist = yNorm * 0.42 * (i % 2 === 0 ? 1 : -1);
        const x = pos.getX(k);
        const z = pos.getZ(k);
        pos.setXYZ(
          k,
          x * Math.cos(twist) - z * Math.sin(twist) + sCurve,
          pos.getY(k) + 0.84,
          x * Math.sin(twist) + z * Math.cos(twist) + Math.cos(yNorm * Math.PI + angOffset) * 0.09 * yNorm,
        );
      }
      p.computeVertexNormals();
      p.rotateY((i / 5) * Math.PI);
      ribbonParts.push(p);
    }
    cachedFlameWispRibbonGeo = mergeGeometries(ribbonParts, false)!;
    ribbonParts.forEach((p) => p.dispose());
  }
  if (!cachedHaloSphereGeo) {
    cachedHaloSphereGeo = new THREE.SphereGeometry(0.5, 14, 10);
  }
  if (!cachedWickCottonMat) {
    cachedWickCottonMat = new THREE.MeshStandardMaterial({
      color: 0x6e4a24,
      roughness: 0.90,
      metalness: 0.02,
    });
  }
  if (!cachedWickCharMat) {
    cachedWickCharMat = new THREE.MeshStandardMaterial({
      color: 0x1c120d,
      roughness: 0.88,
      metalness: 0.02,
      emissive: 0xff4206,
      emissiveIntensity: 1.25,
    });
  }
  if (!cachedWickEmberMat) {
    cachedWickEmberMat = new THREE.MeshBasicMaterial({ color: 0xff6e18 });
  }
  if (!cachedFlameHaloMat) {
    // Edge-free spherical Fresnel falloff glow (eliminates flat plane/box edges from every camera angle)
    cachedFlameHaloMat = new THREE.ShaderMaterial({
      uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewV;
        varying float vSeed;
        void main() {
          vec4 originLocal = vec4(0.0, 0.0, 0.0, 1.0);
          vec4 localP = vec4(position, 1.0);
          vec3 instN = normal;
          #ifdef USE_INSTANCING
            originLocal = instanceMatrix * originLocal;
            localP = instanceMatrix * localP;
            mat3 im = mat3(instanceMatrix);
            mat3 adj = mat3(cross(im[1], im[2]), cross(im[2], im[0]), cross(im[0], im[1]));
            instN = adj * instN;
          #endif
          vec4 originW = modelMatrix * originLocal;
          vSeed = dot(originW.xz, vec2(1.73, 2.41));
          vec4 mv = modelViewMatrix * localP;
          vNormalV = normalize(normalMatrix * instN);
          vViewV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vNormalV;
        varying vec3 vViewV;
        varying float vSeed;
        void main() {
          float ndotv = clamp(dot(normalize(vNormalV), normalize(vViewV)), 0.0, 1.0);
          float falloff = pow(ndotv, 4.4);
          float pulse = 0.86 + 0.14 * sin(uTime * 8.4 + vSeed);
          float alpha = falloff * 0.072 * pulse;
          if (alpha < 0.008) discard;
          gl_FragColor = vec4(vec3(1.0, 0.48, 0.10), alpha);
        }
      `,
    });
  }
  return {
    wickStalkGeo: cachedWickStalkGeo,
    wickCharGeo: cachedWickCharGeo,
    wickEmberGeo: cachedWickEmberGeo,
    wispRibbonGeo: cachedFlameWispRibbonGeo,
    haloSphereGeo: cachedHaloSphereGeo,
    wickCottonMat: cachedWickCottonMat,
    wickCharMat: cachedWickCharMat,
    wickEmberMat: cachedWickEmberMat,
    haloMat: cachedFlameHaloMat,
  };
}

export interface RealisticDiyoFireOptions {
  flameRadius?: number;
  flameHeight?: number;
  includeGheeBowlRadius?: number;
  includeWick?: boolean;
  haloScale?: number;
  wickLeanZ?: number;
}

/**
 * Builds a realistic animated oil-lamp fire rig:
 * optional concave clearcoated molten ghee bath + braided charred cotton wick + glowing coal tip +
 * turbulent multi-zone volumetric fire (blue oxygen collar, compact incandescent core,
 * domain-warped FBM crimson-orange licking flame wisps, and edge-free spherical corona glow).
 */
export function createRealisticDiyoFireRig(options: RealisticDiyoFireOptions = {}): THREE.Group {
  const {
    flameRadius = 0.026,
    flameHeight = 0.118,
    includeGheeBowlRadius = 0,
    includeWick = true,
    haloScale = 1.0,
    wickLeanZ = 0.06,
  } = options;

  const rig = new THREE.Group();
  rig.userData.nonCollidable = true;
  rig.userData.isDiyoFireRig = true;

  const parts = getSharedFlameRigParts();
  const teardropGeo = getSacredTeardropFlameGeo();

  if (includeGheeBowlRadius > 0) {
    const ghee = new THREE.Mesh(getConcaveGheeMeniscusGeo(), getRealisticMoltenGheeMat());
    ghee.scale.set(includeGheeBowlRadius, 1.0, includeGheeBowlRadius);
    ghee.userData.nonCollidable = true;
    rig.add(ghee);
  }

  const wickScale = THREE.MathUtils.clamp(flameHeight / 0.11, 0.55, 1.85);
  let flameBaseY = 0;
  if (includeWick) {
    const wickGroup = new THREE.Group();
    wickGroup.rotation.z = wickLeanZ;
    wickGroup.scale.setScalar(wickScale);
    wickGroup.userData.nonCollidable = true;

    const stalk = new THREE.Mesh(parts.wickStalkGeo, parts.wickCottonMat);
    const charTip = new THREE.Mesh(parts.wickCharGeo, parts.wickCharMat);
    const ember = new THREE.Mesh(parts.wickEmberGeo, parts.wickEmberMat);
    stalk.userData.nonCollidable = true;
    charTip.userData.nonCollidable = true;
    ember.userData.nonCollidable = true;
    wickGroup.add(stalk, charTip, ember);
    rig.add(wickGroup);
    flameBaseY = 0.008 * wickScale;
  }

  const flameTongueGroup = new THREE.Group();
  flameTongueGroup.position.y = flameBaseY;
  flameTongueGroup.userData.nonCollidable = true;
  flameTongueGroup.userData.noMerge = true;

  const sx = flameRadius / 0.49;
  const sy = flameHeight / 1.48;

  const bodyMesh = new THREE.Mesh(teardropGeo, getFlameBodyShaderMat());
  bodyMesh.scale.set(sx, sy, sx);
  bodyMesh.renderOrder = 4;
  bodyMesh.userData.nonCollidable = true;
  bodyMesh.userData.noMerge = true;

  const coreMesh = new THREE.Mesh(teardropGeo, getFlameCoreShaderMat());
  coreMesh.scale.set(sx * 0.36, sy * 0.44, sx * 0.36);
  coreMesh.position.y = flameHeight * 0.03;
  coreMesh.renderOrder = 5;
  coreMesh.userData.nonCollidable = true;
  coreMesh.userData.noMerge = true;

  const wispMesh = new THREE.Mesh(parts.wispRibbonGeo, getFlameWispShaderMat());
  wispMesh.scale.set(flameRadius * 2.25, flameHeight * 0.72, flameRadius * 2.25);
  wispMesh.renderOrder = 5;
  wispMesh.userData.nonCollidable = true;
  wispMesh.userData.noMerge = true;

  flameTongueGroup.add(bodyMesh, coreMesh, wispMesh);

  if (haloScale > 0) {
    const haloSize = Math.max(flameHeight * 1.45, flameRadius * 4.5) * haloScale;
    const haloMesh = new THREE.Mesh(parts.haloSphereGeo, parts.haloMat);
    haloMesh.scale.set(haloSize, haloSize * 1.15, haloSize);
    haloMesh.position.y = flameHeight * 0.30;
    haloMesh.renderOrder = 6;
    haloMesh.userData.nonCollidable = true;
    haloMesh.userData.noMerge = true;
    flameTongueGroup.add(haloMesh);
  }

  rig.add(flameTongueGroup);
  return rig;
}

let cachedCauldronTongueGeo: THREE.BufferGeometry | null = null;
let cachedCauldronTongueMat: THREE.ShaderMaterial | null = null;
let cachedCauldronEmberMat: THREE.ShaderMaterial | null = null;
let cachedCauldronSmokeMat: THREE.ShaderMaterial | null = null;
let cachedBrassWickRingMat: THREE.MeshStandardMaterial | null = null;

function getCauldronTongueGeo(): THREE.BufferGeometry {
  if (cachedCauldronTongueGeo) return cachedCauldronTongueGeo;
  // Curved organic flame-tongue ribbon (u in 0..1 across, v in 0..1 bottom-to-tip)
  const geo = new THREE.PlaneGeometry(1.0, 1.0, 6, 16);
  geo.translate(0, 0.5, 0);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Natural candle/cauldron flame width envelope + gentle 3D S-cup curvature
    const widthScale = Math.sin(Math.pow(y, 0.62) * Math.PI) * (1.0 - y * 0.35);
    const cupZ = (1.0 - Math.min(1, Math.abs(x) * 2.0)) * 0.08 + Math.sin(y * Math.PI * 1.35) * 0.09;
    pos.setX(i, x * Math.max(0.18, widthScale));
    pos.setZ(i, cupZ);
  }
  geo.computeVertexNormals();
  cachedCauldronTongueGeo = geo;
  return cachedCauldronTongueGeo;
}

function getCauldronTongueShaderMat(): THREE.ShaderMaterial {
  if (cachedCauldronTongueMat) return cachedCauldronTongueMat;
  cachedCauldronTongueMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      varying float vLocalTilt;
      void main() {
        vUv = uv;
        float h = clamp(uv.y, 0.0, 1.0);
        // Derive unique per-tongue seed from model matrix orientation & position
        vec4 originW = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec4 basisX = modelMatrix * vec4(1.0, 0.0, 0.0, 0.0);
        float seed = dot(originW.xz, vec2(3.17, 5.41)) + dot(basisX.xz, vec2(7.3, 11.9));
        vSeed = seed;
        vLocalTilt = basisX.x;

        vec3 p = position;
        float gustA = sin(uTime * 6.4 + h * 5.8 + seed) * 0.24 * pow(h, 1.6);
        float gustB = cos(uTime * 10.9 + h * 9.5 + seed * 1.7) * 0.11 * pow(h, 1.4);
        float swayZ = sin(uTime * 5.3 + h * 4.9 + seed * 2.3) * 0.20 * pow(h, 1.6);
        p.x += gustA + gustB;
        p.z += swayZ;
        // Dynamic tongue height flicker
        p.y *= 1.0 + 0.18 * sin(uTime * 8.1 + seed) * h + 0.08 * cos(uTime * 13.7 + seed * 1.3) * h;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      varying float vLocalTilt;
      ${FLAME_SHADER_NOISE_GLSL}
      void main() {
        float h = clamp(vUv.y, 0.0, 1.0);
        float centeredX = vUv.x * 2.0 - 1.0;

        // Strong domain-warped turbulent advection producing realistic licking tongues & pinched detached wisps
        vec2 warpCoord = vec2(vUv.x * 3.1 + vSeed, h * 3.6 - uTime * 4.4);
        float warpA = flameFbm(warpCoord);
        float warpB = flameFbm(warpCoord * 1.9 + vec2(4.2, -uTime * 3.1));

        float curledX = centeredX + (warpA - 0.5) * 0.72 * smoothstep(0.08, 0.85, h);
        float fbmMain = flameFbm(vec2(curledX * 2.6 + vSeed * 0.7, h * 4.5 - uTime * 6.6));
        float fbmFine = flameFbm(vec2(curledX * 5.8 - warpB * 0.9 + vSeed * 1.4, h * 8.8 - uTime * 9.8));
        float turb = fbmMain * 0.62 + fbmFine * 0.38;

        // Tapered flame silhouette eroded into ragged multi-fork tips + occasional detached tip wisps
        float halfWidth = mix(0.86, 0.14, pow(h, 0.68)) + (turb - 0.5) * 0.30 * h;
        float distFromSpine = abs(curledX) / max(halfWidth, 0.08);
        float edgeMask = smoothstep(1.0, 0.22, distFromSpine + (1.0 - turb) * 0.28);

        // Pinched flame necking & detached tip flamelets
        float tipCutoff = 0.66 + turb * 0.38;
        float heightMask = smoothstep(0.0, 0.09, h) * smoothstep(tipCutoff + 0.14, tipCutoff - 0.34, h);
        float detachedWisp = smoothstep(0.56, 0.82, turb) * smoothstep(0.98, 0.62, h) * smoothstep(0.45, 0.68, h) * (1.0 - smoothstep(0.25, 0.78, distFromSpine));
        float bodyMask = max(edgeMask * heightMask, detachedWisp * 0.78);

        float alpha = smoothstep(0.10, 0.68, bodyMask) * smoothstep(0.98, 0.70, abs(centeredX));
        if (alpha < 0.025) discard;

        // Physically motivated combustion color temperature ramp
        vec3 deepRedTip = vec3(0.72, 0.05, 0.002);
        vec3 vermilion = vec3(0.98, 0.24, 0.01);
        vec3 richOrange = vec3(1.0, 0.48, 0.03);
        vec3 moltenGold = vec3(1.0, 0.78, 0.16);
        vec3 whiteHot = vec3(1.0, 0.96, 0.68);
        vec3 oxyBlue = vec3(0.08, 0.36, 0.98);

        float spineHeat = clamp((1.0 - distFromSpine * 0.82) * (1.0 - h * 0.78) + turb * 0.34 - 0.08, 0.0, 1.0);
        vec3 col = mix(deepRedTip, vermilion, smoothstep(0.08, 0.34, spineHeat));
        col = mix(col, richOrange, smoothstep(0.32, 0.58, spineHeat));
        col = mix(col, moltenGold, smoothstep(0.56, 0.80, spineHeat));
        col = mix(col, whiteHot, smoothstep(0.80, 0.98, spineHeat) * (1.0 - smoothstep(0.18, 0.44, h)));

        // Subtle translucent sapphire vapor collar at bottom of oil wick
        float blueRim = (1.0 - smoothstep(0.01, 0.13, h)) * smoothstep(0.25, 0.85, distFromSpine);
        col = mix(col, oxyBlue, blueRim * 0.72);

        gl_FragColor = vec4(col, clamp(alpha * 0.92, 0.0, 0.95));
      }
    `,
  });
  return cachedCauldronTongueMat;
}

function getCauldronEmberShaderMat(): THREE.ShaderMaterial {
  if (cachedCauldronEmberMat) return cachedCauldronEmberMat;
  cachedCauldronEmberMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      attribute vec4 aSparkData; // x=phase, y=speed, z=radius, w=size
      varying float vLife;
      varying float vTwinkle;
      void main() {
        float phase = aSparkData.x;
        float speed = aSparkData.y;
        float rad = aSparkData.z;
        float life = fract(uTime * speed + phase);
        vLife = life;
        vTwinkle = 0.55 + 0.45 * sin(uTime * 19.0 + phase * 41.0);

        float angle = phase * 6.28318 + life * 4.5 + sin(uTime * 2.4 + phase * 12.0) * 0.8;
        float spread = rad * (0.28 + life * 1.15);
        vec3 p = position;
        p.x += cos(angle) * spread + sin(uTime * 3.1 + life * 5.0 + phase * 9.0) * 0.045;
        p.z += sin(angle) * spread + cos(uTime * 2.7 + life * 4.5 + phase * 7.0) * 0.045;
        p.y += pow(life, 0.85) * 0.92;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        float fadeSize = sin(life * 3.14159);
        gl_PointSize = clamp(aSparkData.w * fadeSize * (12.0 / max(1.0, -mvPos.z)), 1.5, 9.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying float vLife;
      varying float vTwinkle;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(c, c);
        if (r2 > 1.0) discard;
        float glow = pow(max(1.0 - r2, 0.0001), 2.2);
        float alpha = glow * sin(vLife * 3.14159) * vTwinkle;
        vec3 col = mix(vec3(1.0, 0.82, 0.30), vec3(1.0, 0.26, 0.02), smoothstep(0.15, 0.85, vLife));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  return cachedCauldronEmberMat;
}

function getCauldronSmokeShaderMat(): THREE.ShaderMaterial {
  if (cachedCauldronSmokeMat) return cachedCauldronSmokeMat;
  cachedCauldronSmokeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      uniform float uTime;
      attribute vec4 aSmokeData; // x=phase, y=speed, z=radius, w=size
      varying float vLife;
      varying float vPhase;
      void main() {
        float phase = aSmokeData.x;
        float life = fract(uTime * aSmokeData.y + phase);
        vLife = life;
        vPhase = phase;
        float angle = phase * 6.28318 + life * 2.1;
        float spread = aSmokeData.z * (0.4 + life * 1.9);
        vec3 p = position;
        p.x += cos(angle) * spread + sin(uTime * 1.4 + life * 3.0) * 0.08 * life;
        p.z += sin(angle) * spread + cos(uTime * 1.1 + life * 2.8) * 0.08 * life;
        p.y += 0.34 + life * 0.88;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSmokeData.w * (0.6 + life * 1.4) * (14.0 / max(1.0, -mvPos.z)), 4.0, 32.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying float vLife;
      varying float vPhase;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(c, c);
        if (r2 > 1.0) discard;
        float soft = pow(max(1.0 - r2, 0.0001), 2.4);
        float env = smoothstep(0.0, 0.25, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife));
        float alpha = soft * env * 0.13;
        if (alpha < 0.004) discard;
        vec3 warmSmoke = mix(vec3(0.45, 0.26, 0.16), vec3(0.58, 0.56, 0.54), smoothstep(0.05, 0.55, vLife));
        gl_FragColor = vec4(warmSmoke, alpha);
      }
    `,
  });
  return cachedCauldronSmokeMat;
}

export interface RealisticCauldronFireOptions {
  flameRadius?: number;
  flameHeight?: number;
  includeGheeBowlRadius?: number;
  haloScale?: number;
  sparkCount?: number;
}

/**
 * Builds a rich multi-tongue open cauldron fire rig (for Maha-Taila-Patra sacred oil cauldrons):
 * concave molten oil bath + brass wick ring & braided charred cotton wicks +
 * 8 asymmetrical overlapping turbulent FBM flame tongues (eliminating any artificial cone shell) +
 * compact glowing ember heart + rising animated glowing spark embers + faint smoke wisps.
 */
export function createRealisticCauldronFireRig(
  options: RealisticCauldronFireOptions = {},
): THREE.Group {
  const {
    flameRadius = 0.165,
    flameHeight = 0.48,
    includeGheeBowlRadius = 0.38,
    haloScale = 0.85,
    sparkCount = 34,
  } = options;

  const rig = new THREE.Group();
  rig.name = 'SacredCauldronFireRig';
  rig.userData.nonCollidable = true;
  rig.userData.noMerge = true;

  const parts = getSharedFlameRigParts();

  if (includeGheeBowlRadius > 0) {
    const ghee = new THREE.Mesh(getConcaveGheeMeniscusGeo(), getRealisticMoltenGheeMat());
    ghee.scale.set(includeGheeBowlRadius, 1.0, includeGheeBowlRadius);
    ghee.userData.nonCollidable = true;
    ghee.userData.noMerge = true;
    rig.add(ghee);
  }

  // Brass wick holder ring + 3 braided charred cotton wicks emerging from the oil bath
  if (!cachedBrassWickRingMat) {
    cachedBrassWickRingMat = new THREE.MeshStandardMaterial({
      color: 0x8a5a18,
      roughness: 0.42,
      metalness: 0.78,
    });
  }
  const wickHolder = new THREE.Mesh(
    new THREE.TorusGeometry(flameRadius * 0.48, 0.012, 8, 18),
    cachedBrassWickRingMat,
  );
  wickHolder.rotation.x = Math.PI * 0.5;
  wickHolder.position.y = 0.008;
  wickHolder.userData.nonCollidable = true;
  wickHolder.userData.noMerge = true;
  rig.add(wickHolder);

  for (let w = 0; w < 3; w++) {
    const wa = (w / 3) * Math.PI * 2 + 0.3;
    const wickGroup = new THREE.Group();
    wickGroup.position.set(Math.cos(wa) * flameRadius * 0.22, 0.004, Math.sin(wa) * flameRadius * 0.22);
    wickGroup.rotation.z = Math.cos(wa) * 0.22;
    wickGroup.rotation.x = Math.sin(wa) * 0.22;
    wickGroup.scale.setScalar(2.1);
    wickGroup.userData.nonCollidable = true;
    wickGroup.userData.noMerge = true;

    const stalk = new THREE.Mesh(parts.wickStalkGeo, parts.wickCottonMat);
    const charTip = new THREE.Mesh(parts.wickCharGeo, parts.wickCharMat);
    const ember = new THREE.Mesh(parts.wickEmberGeo, parts.wickEmberMat);
    stalk.userData.nonCollidable = true;
    charTip.userData.nonCollidable = true;
    ember.userData.nonCollidable = true;
    wickGroup.add(stalk, charTip, ember);
    rig.add(wickGroup);
  }

  const tongueGeo = getCauldronTongueGeo();
  const tongueMat = getCauldronTongueShaderMat();
  const fireCluster = new THREE.Group();
  fireCluster.position.y = 0.012;
  fireCluster.userData.nonCollidable = true;
  fireCluster.userData.noMerge = true;

  // 8 intersecting, varied-height, curved licking flame tongues forming an irregular roaring blaze
  const tongueSpecs: Array<{
    angle: number;
    radOff: number;
    width: number;
    height: number;
    tiltX: number;
    tiltZ: number;
  }> = [
    { angle: 0.0, radOff: 0.0, width: flameRadius * 1.55, height: flameHeight * 1.06, tiltX: 0.03, tiltZ: -0.02 },
    { angle: Math.PI * 0.52, radOff: 0.015, width: flameRadius * 1.48, height: flameHeight * 0.98, tiltX: -0.04, tiltZ: 0.03 },
    { angle: 0.35, radOff: flameRadius * 0.36, width: flameRadius * 1.05, height: flameHeight * 0.84, tiltX: 0.08, tiltZ: 0.05 },
    { angle: 1.42, radOff: flameRadius * 0.38, width: flameRadius * 0.98, height: flameHeight * 0.78, tiltX: -0.09, tiltZ: 0.04 },
    { angle: 2.55, radOff: flameRadius * 0.34, width: flameRadius * 1.12, height: flameHeight * 0.90, tiltX: 0.06, tiltZ: -0.08 },
    { angle: 3.68, radOff: flameRadius * 0.40, width: flameRadius * 0.94, height: flameHeight * 0.74, tiltX: -0.06, tiltZ: -0.09 },
    { angle: 4.82, radOff: flameRadius * 0.32, width: flameRadius * 1.06, height: flameHeight * 0.86, tiltX: 0.07, tiltZ: 0.07 },
    { angle: 5.75, radOff: flameRadius * 0.28, width: flameRadius * 0.88, height: flameHeight * 0.68, tiltX: -0.05, tiltZ: 0.06 },
  ];

  for (let i = 0; i < tongueSpecs.length; i++) {
    const spec = tongueSpecs[i];
    const tongue = new THREE.Mesh(tongueGeo, tongueMat);
    tongue.position.set(
      Math.cos(spec.angle) * spec.radOff,
      0,
      Math.sin(spec.angle) * spec.radOff,
    );
    tongue.rotation.set(spec.tiltX, spec.angle, spec.tiltZ);
    tongue.scale.set(spec.width, spec.height, spec.width * 0.8);
    tongue.renderOrder = 4 + (i % 2);
    tongue.userData.nonCollidable = true;
    tongue.userData.noMerge = true;
    fireCluster.add(tongue);
  }

  // Tight incandescent heart inside the overlapping tongues (no wide milky shell)
  const innerCore = new THREE.Mesh(getSacredTeardropFlameGeo(), getFlameCoreShaderMat());
  const coreSX = (flameRadius * 0.46) / 0.49;
  const coreSY = (flameHeight * 0.44) / 1.48;
  innerCore.scale.set(coreSX, coreSY, coreSX);
  innerCore.position.y = 0.01;
  innerCore.renderOrder = 5;
  innerCore.userData.nonCollidable = true;
  innerCore.userData.noMerge = true;
  fireCluster.add(innerCore);

  // Subtle curved additive flame-lick ribbons inside center
  const innerWisp = new THREE.Mesh(parts.wispRibbonGeo, getFlameWispShaderMat());
  innerWisp.scale.set(flameRadius * 1.35, flameHeight * 0.56, flameRadius * 1.35);
  innerWisp.renderOrder = 5;
  innerWisp.userData.nonCollidable = true;
  innerWisp.userData.noMerge = true;
  fireCluster.add(innerWisp);

  if (haloScale > 0) {
    const haloSize = flameHeight * 1.15 * haloScale;
    const haloMesh = new THREE.Mesh(parts.haloSphereGeo, parts.haloMat);
    haloMesh.scale.set(haloSize, haloSize * 1.1, haloSize);
    haloMesh.position.y = flameHeight * 0.28;
    haloMesh.renderOrder = 6;
    haloMesh.userData.nonCollidable = true;
    haloMesh.userData.noMerge = true;
    fireCluster.add(haloMesh);
  }

  // Rising animated glowing spark embers
  if (sparkCount > 0) {
    const sparkGeo = new THREE.BufferGeometry();
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkData = new Float32Array(sparkCount * 4);
    for (let i = 0; i < sparkCount; i++) {
      const seedA = (i * 0.61803398875) % 1;
      const seedB = ((i * 0.38196601125) + 0.17) % 1;
      sparkPos[i * 3] = (seedA - 0.5) * flameRadius * 0.75;
      sparkPos[i * 3 + 1] = 0.05;
      sparkPos[i * 3 + 2] = (seedB - 0.5) * flameRadius * 0.75;
      sparkData[i * 4] = i / sparkCount; // phase
      sparkData[i * 4 + 1] = 0.45 + (i % 5) * 0.14; // upward speed
      sparkData[i * 4 + 2] = flameRadius * (0.45 + seedA * 0.85); // swirl radius
      sparkData[i * 4 + 3] = 2.6 + (i % 4) * 1.1; // point size
    }
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('aSparkData', new THREE.BufferAttribute(sparkData, 4));
    sparkGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.55, 0), 1.4);

    const sparks = new THREE.Points(sparkGeo, getCauldronEmberShaderMat());
    sparks.name = 'CauldronEmberSparks';
    sparks.renderOrder = 7;
    sparks.frustumCulled = false;
    sparks.userData.nonCollidable = true;
    sparks.userData.noMerge = true;
    fireCluster.add(sparks);
  }

  // Faint warm smoke / heat wisps drifting off the upper flame tips
  const smokeCount = 12;
  const smokeGeo = new THREE.BufferGeometry();
  const smokePos = new Float32Array(smokeCount * 3);
  const smokeData = new Float32Array(smokeCount * 4);
  for (let i = 0; i < smokeCount; i++) {
    const s = (i * 0.754877666) % 1;
    smokePos[i * 3] = (s - 0.5) * flameRadius * 0.4;
    smokePos[i * 3 + 1] = 0.0;
    smokePos[i * 3 + 2] = (((i * 0.56984) % 1) - 0.5) * flameRadius * 0.4;
    smokeData[i * 4] = i / smokeCount;
    smokeData[i * 4 + 1] = 0.24 + (i % 3) * 0.07;
    smokeData[i * 4 + 2] = flameRadius * 0.65;
    smokeData[i * 4 + 3] = 10.0 + (i % 3) * 3.0;
  }
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  smokeGeo.setAttribute('aSmokeData', new THREE.BufferAttribute(smokeData, 4));
  smokeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.6);

  const smoke = new THREE.Points(smokeGeo, getCauldronSmokeShaderMat());
  smoke.name = 'CauldronHeatSmoke';
  smoke.renderOrder = 3;
  smoke.frustumCulled = false;
  smoke.userData.nonCollidable = true;
  smoke.userData.noMerge = true;
  fireCluster.add(smoke);

  rig.add(fireCluster);
  return rig;
}

/**
 * Builds a realistic sculpted multi-zone Jyoti fire (no solid plastic cones or spheres).
 */
export function createSacredFlameGroup(
  _flameMat: THREE.Material,
  scale = 1,
): THREE.Group {
  return createRealisticDiyoFireRig({
    flameRadius: 0.028 * scale,
    flameHeight: 0.124 * scale,
    includeWick: true,
    haloScale: 0.85,
  });
}

/**
 * Smooth 28-segment LatheGeometry profile for traditional Nepali Gajur / Purna-Kalasha spire finials.
 */
let cachedGajurGeo: THREE.LatheGeometry | null = null;
export function getDetailedGajurKalashGeo(): THREE.LatheGeometry {
  if (cachedGajurGeo) return cachedGajurGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.32, 0.06),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.26, 0.25),
    new THREE.Vector2(0.30, 0.36),
    new THREE.Vector2(0.25, 0.48),
    new THREE.Vector2(0.13, 0.56),
    new THREE.Vector2(0.18, 0.63),
    new THREE.Vector2(0.11, 0.70),
    new THREE.Vector2(0.15, 0.78),
    new THREE.Vector2(0.11, 0.87),
    new THREE.Vector2(0.055, 1.02),
    new THREE.Vector2(0.028, 1.18),
    new THREE.Vector2(0.0, 1.32),
  ];
  cachedGajurGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 32), 32);
  return cachedGajurGeo;
}

/**
 * Creates a smooth turned Nepali Gajur / Kalash roof or chhatri spire finial.
 */
export function createDetailedGajurSpire(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  height = 1.2,
  radiusScale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  const spireGeo = getDetailedGajurKalashGeo();
  const heightRatio = height / 1.32;
  const effectiveRadiusScale = radiusScale * heightRatio;
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.24 * effectiveRadiusScale,
      0.30 * effectiveRadiusScale,
      height * 0.08,
      24,
    ),
    bronzeMat,
  );
  baseRing.position.y = height * 0.04;
  baseRing.castShadow = true;

  const finial = new THREE.Mesh(spireGeo, goldMat);
  finial.scale.set(effectiveRadiusScale, heightRatio, effectiveRadiusScale);
  finial.position.y = height * 0.075;
  finial.castShadow = true;

  g.add(baseRing, finial);
  return g;
}

/**
 * Smooth 28-segment LatheGeometry geometries for Rooftop Kumbha Urns & Parterre Lotus Finials.
 */
let cachedKumbhaUrnGeo: THREE.LatheGeometry | null = null;
export function getDetailedKumbhaUrnGeo(): THREE.LatheGeometry {
  if (cachedKumbhaUrnGeo) return cachedKumbhaUrnGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.40, 0.08),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.42, 0.42),
    new THREE.Vector2(0.34, 0.56),
    new THREE.Vector2(0.20, 0.64),
    new THREE.Vector2(0.25, 0.70),
    new THREE.Vector2(0.14, 0.74),
    new THREE.Vector2(0.0, 0.78),
  ];
  cachedKumbhaUrnGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 28), 28);
  return cachedKumbhaUrnGeo;
}

let cachedParterreFinialGeo: THREE.LatheGeometry | null = null;
export function getDetailedParterreFinialGeo(): THREE.LatheGeometry {
  if (cachedParterreFinialGeo) return cachedParterreFinialGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.115, 0.03),
    new THREE.Vector2(0.075, 0.06),
    new THREE.Vector2(0.10, 0.105),
    new THREE.Vector2(0.095, 0.145),
    new THREE.Vector2(0.055, 0.175),
    new THREE.Vector2(0.03, 0.205),
    new THREE.Vector2(0.0, 0.23),
  ];
  cachedParterreFinialGeo = new THREE.LatheGeometry(pts, 24);
  cachedParterreFinialGeo.computeVertexNormals();
  return cachedParterreFinialGeo;
}

let cachedPrayerCapGeo: THREE.LatheGeometry | null = null;
export function getDetailedPrayerWheelCapGeo(): THREE.LatheGeometry {
  if (cachedPrayerCapGeo) return cachedPrayerCapGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.25, 0.025),
    new THREE.Vector2(0.21, 0.05),
    new THREE.Vector2(0.15, 0.085),
    new THREE.Vector2(0.09, 0.115),
    new THREE.Vector2(0.05, 0.14),
    new THREE.Vector2(0.0, 0.145),
  ];
  cachedPrayerCapGeo = new THREE.LatheGeometry(pts, 28);
  cachedPrayerCapGeo.computeVertexNormals();
  return cachedPrayerCapGeo;
}

/**
 * Builds an authentic, high-detail 32-segment Lathe-turned Nepali Brass Temple Bell (Ghanta)
 * with forged suspension shackle, fluted acoustic bell body, soundbow flare, and inner clapper.
 */
let cachedBellBodyGeo: THREE.LatheGeometry | null = null;
function getDetailedBellBodyGeo(): THREE.LatheGeometry {
  if (cachedBellBodyGeo) return cachedBellBodyGeo;
  // Inner cavity top->bottom (-radial inward normals), chamfered lip, then outer bell bottom->top (+radial outward normals)
  const cleanPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.28),
    new THREE.Vector2(0.11, 0.21),
    new THREE.Vector2(0.145, 0.13),
    new THREE.Vector2(0.195, 0.015),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.238, 0.0),
    new THREE.Vector2(0.245, 0.015),
    new THREE.Vector2(0.23, 0.042),
    new THREE.Vector2(0.185, 0.09),
    new THREE.Vector2(0.162, 0.15),
    new THREE.Vector2(0.156, 0.21),
    new THREE.Vector2(0.135, 0.265),
    new THREE.Vector2(0.085, 0.30),
    new THREE.Vector2(0.045, 0.33),
    new THREE.Vector2(0.0, 0.35),
  ];
  cachedBellBodyGeo = new THREE.LatheGeometry(cleanPts, 28);
  cachedBellBodyGeo.computeVertexNormals();
  return cachedBellBodyGeo;
}

export function createDetailedTempleBell(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  dropLen: number,
  bellScale = 1,
): THREE.Group {
  const b = new THREE.Group();
  b.userData.noMerge = true;

  // Forged iron-bronze chain links suspending bell from beam (fixed to ceiling)
  const linkCount = Math.max(3, Math.round(dropLen / 0.12));
  const linkStep = dropLen / linkCount;
  const linkGeo = new THREE.TorusGeometry(0.028, 0.009, 8, 16);
  for (let i = 0; i < linkCount; i++) {
    const link = new THREE.Mesh(linkGeo, bronzeMat);
    link.position.y = -linkStep * (i + 0.5);
    link.rotation.y = (i % 2) * (Math.PI / 2);
    b.add(link);
  }

  // Dedicated pendulum swing pivot anchored at the suspension crown
  const swingPivot = new THREE.Group();
  swingPivot.position.y = -dropLen;
  b.add(swingPivot);

  // Carved lotus suspension crown loop
  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.045 * bellScale, 0.014 * bellScale, 10, 18),
    bronzeMat,
  );
  crownRing.position.y = -0.01 * bellScale;

  // Smooth Lathe bell body (bottom lip sits at -0.38 * bellScale below pivot)
  const bellBody = new THREE.Mesh(getDetailedBellBodyGeo(), goldMat);
  bellBody.scale.setScalar(bellScale);
  bellBody.position.y = -0.37 * bellScale;
  bellBody.castShadow = true;

  // Molded soundbow bead collar & waist ring
  const waistRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.164 * bellScale, 0.012 * bellScale, 10, 28),
    bronzeMat,
  );
  waistRing.rotation.x = Math.PI / 2;
  waistRing.position.y = -0.22 * bellScale;

  const lipRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.236 * bellScale, 0.014 * bellScale, 10, 28),
    bronzeMat,
  );
  lipRing.rotation.x = Math.PI / 2;
  lipRing.position.y = -0.35 * bellScale;

  // Inner brass clapper pendulum pivoted inside crown for realistic secondary swing lag
  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.14 * bellScale;
  const clapperStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01 * bellScale, 0.012 * bellScale, 0.26 * bellScale, 10),
    bronzeMat,
  );
  clapperStem.position.y = -0.13 * bellScale;
  const clapperBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.042 * bellScale, 14, 12),
    bronzeMat,
  );
  clapperBall.position.y = -0.26 * bellScale;
  clapperPivot.add(clapperStem, clapperBall);

  swingPivot.add(crownRing, bellBody, waistRing, lipRing, clapperPivot);
  b.userData.bellSwingPivot = swingPivot;
  b.userData.bellClapperPivot = clapperPivot;
  b.userData.bellScale = bellScale;
  return b;
}

/**
 * Builds an intricate traditional Nepali Brass Sukunda / Karwa-Diyo oil lamp
 * (turned base, scalloped oil reservoir, wick spout, S-scroll Naga backplate, and teardrop flame).
 */
let cachedSukundaBaseGeo: THREE.LatheGeometry | null = null;
function getSukundaBaseGeo(): THREE.LatheGeometry {
  if (cachedSukundaBaseGeo) return cachedSukundaBaseGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.10, 0.0),
    new THREE.Vector2(0.105, 0.02),
    new THREE.Vector2(0.06, 0.045),
    new THREE.Vector2(0.036, 0.075),
    new THREE.Vector2(0.05, 0.10),
    new THREE.Vector2(0.095, 0.125),
    new THREE.Vector2(0.11, 0.148),
    new THREE.Vector2(0.09, 0.155),
    new THREE.Vector2(0.072, 0.128),
    new THREE.Vector2(0.0, 0.125),
  ];
  cachedSukundaBaseGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 28), 28);
  return cachedSukundaBaseGeo;
}

export function createDetailedBrassSukundaDiyo(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  flameMat: THREE.Material,
  scale = 1,
  withBackShield = true,
): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(getSukundaBaseGeo(), goldMat);
  body.castShadow = true;
  g.add(body);

  // Turned pedestal collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 24), bronzeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.075;
  g.add(collar);

  // Sculpted leaf-shaped oil wick spout (+Z)
  const spout = new THREE.Mesh(getSculptedDeepaSpoutGeo(), bronzeMat);
  spout.scale.setScalar(0.76);
  spout.position.set(0, 0.145, 0.075);
  g.add(spout);

  if (withBackShield) {
    // Graceful S-curved Nepali Sukunda back arch & miniature Kalash crest (-Z)
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, -0.05),
      new THREE.Vector3(0, 0.14, -0.105),
      new THREE.Vector3(0, 0.24, -0.085),
      new THREE.Vector3(0, 0.29, -0.03),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.012, 10, false), bronzeMat);
    const shieldPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.022, 18), goldMat);
    shieldPlate.rotation.x = Math.PI / 2 - 0.2;
    shieldPlate.position.set(0, 0.225, -0.082);
    const crestBud = new THREE.Mesh(getDetailedGajurKalashGeo(), goldMat);
    crestBud.scale.setScalar(0.065);
    crestBud.position.set(0, 0.285, -0.03);
    g.add(handle, shieldPlate, crestBud);
  }

  // Concave molten ghee pool + sculpted organic teardrop Jyoti flame nested inside wick spout
  const flame = createRealisticDiyoFireRig({
    flameRadius: 0.025,
    flameHeight: 0.114,
    includeGheeBowlRadius: 0.068,
    includeWick: true,
    haloScale: 0.85,
  });
  flame.position.set(0, 0.146, 0.132);
  g.add(flame);
  g.userData.flameGroup = flame;

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a realistic, museum-grade 48-segment Nepali Brass Deepastambha / Panasa Oil Lamp Tower
 * with welded seamless lathe normals, sculpted 3D lotus petal collars, beaded rings,
 * S-scroll filigree support brackets, pinched boat-shaped oil spouts, molten ghee pools,
 * hanging miniature brass Ghanti bells, and an openwork Prabha-Torana apex halo arch.
 */
let cachedDeepaStandGeo: THREE.LatheGeometry | null = null;
function getDetailedDeepastambhaStandGeo(): THREE.LatheGeometry {
  if (cachedDeepaStandGeo) return cachedDeepaStandGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.36, 0.042),
    new THREE.Vector2(0.31, 0.085),
    new THREE.Vector2(0.32, 0.118),
    new THREE.Vector2(0.24, 0.175),
    new THREE.Vector2(0.155, 0.23),
    new THREE.Vector2(0.185, 0.275),
    new THREE.Vector2(0.125, 0.335),
    // Lower baluster Kalasha swell
    new THREE.Vector2(0.172, 0.47),
    new THREE.Vector2(0.152, 0.62),
    new THREE.Vector2(0.095, 0.72),
    new THREE.Vector2(0.125, 0.78),
    new THREE.Vector2(0.088, 0.84),
    // Tapered fluted stem
    new THREE.Vector2(0.104, 1.08),
    new THREE.Vector2(0.082, 1.26),
    new THREE.Vector2(0.118, 1.32),
    new THREE.Vector2(0.076, 1.38),
    // Upper baluster shaft
    new THREE.Vector2(0.086, 1.62),
    new THREE.Vector2(0.068, 1.76),
    new THREE.Vector2(0.105, 1.82),
    new THREE.Vector2(0.064, 1.88),
    // Flared lotus seat collar at y=1.98 (cleanly seats apex Purna-Kalasha with zero overlap!)
    new THREE.Vector2(0.098, 1.95),
    new THREE.Vector2(0.088, 1.985),
    new THREE.Vector2(0.0, 1.985),
  ];
  cachedDeepaStandGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 56), 56);
  return cachedDeepaStandGeo;
}

let cachedDeepaBowlGeo: THREE.LatheGeometry | null = null;
function getDetailedDeepaBowlGeo(): THREE.LatheGeometry {
  if (cachedDeepaBowlGeo) return cachedDeepaBowlGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.09, 0.0),
    new THREE.Vector2(0.22, 0.032),
    new THREE.Vector2(0.34, 0.082),
    new THREE.Vector2(0.405, 0.132),
    new THREE.Vector2(0.415, 0.148),
    new THREE.Vector2(0.395, 0.156),
    new THREE.Vector2(0.375, 0.145),
    new THREE.Vector2(0.32, 0.112),
    new THREE.Vector2(0.12, 0.092),
    new THREE.Vector2(0.0, 0.085),
  ];
  cachedDeepaBowlGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 56), 56);
  return cachedDeepaBowlGeo;
}

let cachedMiniBellGeo: THREE.LatheGeometry | null = null;
function getMiniHangingBellGeo(): THREE.LatheGeometry {
  if (cachedMiniBellGeo) return cachedMiniBellGeo;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.015, 0.0),
    new THREE.Vector2(0.018, 0.025),
    new THREE.Vector2(0.028, 0.052),
    new THREE.Vector2(0.022, 0.064),
    new THREE.Vector2(0.014, 0.064),
    new THREE.Vector2(0.0, 0.045),
  ];
  cachedMiniBellGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 18), 18);
  return cachedMiniBellGeo;
}

export function createDetailedDeepastambha(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  _flameMat: THREE.Material,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  // Main 56-segment seamless lathe-turned brass column
  const stand = new THREE.Mesh(getDetailedDeepastambhaStandGeo(), goldMat);
  stand.castShadow = true;
  stand.receiveShadow = true;
  g.add(stand);

  // Carved 3D Padma lotus petal rings wrapping lower dome & Kalasha belly (YXZ radial Euler order -> zero clipping!)
  const petalGeo = getSculptedLotusPetalGeo();
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, bronzeMat);
    petal.scale.set(0.84, 0.80, 0.90);
    petal.position.set(Math.sin(a) * 0.326, 0.106, Math.cos(a) * 0.326);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = -0.80;
    g.add(petal);
  }
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2 + Math.PI / 12;
    const petal = new THREE.Mesh(petalGeo, bronzeMat);
    petal.scale.set(0.58, 0.62, 0.65);
    petal.position.set(Math.sin(a) * 0.132, 0.336, Math.cos(a) * 0.132);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = 0.32;
    g.add(petal);
  }

  // Beaded Rudraksha bronze & gold collars along column
  for (const [ry, rr, br, count] of [
    [0.085, 0.318, 0.015, 28],
    [0.275, 0.185, 0.013, 20],
    [0.78, 0.128, 0.012, 16],
    [1.32, 0.122, 0.011, 16],
    [1.82, 0.108, 0.010, 14],
    [1.96, 0.098, 0.010, 14],
  ] as Array<[number, number, number, number]>) {
    addBeadedBrassCollar(g, ry, rr, br, count, goldMat, bronzeMat);
  }

  // Two sculpted multi-spout brass oil platters with S-scroll filigree brackets,
  // downturned lotus petals, molten ghee pools, boat-shaped spouts & hanging Ghanti bells
  const tiers: Array<{ y: number; scale: number; spouts: number }> = [
    { y: 1.24, scale: 1.0, spouts: 10 },
    { y: 1.72, scale: 0.74, spouts: 8 },
  ];
  const bowlGeo = getDetailedDeepaBowlGeo();
  const spoutGeo = getSculptedDeepaSpoutGeo();
  const miniBellGeo = getMiniHangingBellGeo();
  const rodGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.085, 6);

  for (const tier of tiers) {
    const platter = new THREE.Mesh(bowlGeo, bronzeMat);
    platter.scale.setScalar(tier.scale);
    platter.position.y = tier.y;
    platter.castShadow = true;
    g.add(platter);

    // Molten shimmering ghee pool inside platter dish
    const gheePool = new THREE.Mesh(getConcaveGheeMeniscusGeo(), getRealisticMoltenGheeMat());
    gheePool.scale.set(0.34 * tier.scale, 1.0, 0.34 * tier.scale);
    gheePool.position.y = tier.y + 0.112 * tier.scale;
    gheePool.userData.noMerge = true;
    g.add(gheePool);

    // Double beaded brass rim lip
    addBeadedBrassCollar(
      g,
      tier.y + 0.145 * tier.scale,
      0.398 * tier.scale,
      0.011 * tier.scale,
      tier.spouts * 3,
      goldMat,
      bronzeMat,
    );

    // Downturned carved lotus petals supporting underside of platter
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      const uPetal = new THREE.Mesh(petalGeo, goldMat);
      uPetal.scale.set(0.55 * tier.scale, 0.65 * tier.scale, 0.55 * tier.scale);
      uPetal.position.set(
        Math.sin(a) * 0.14 * tier.scale,
        tier.y + 0.012 * tier.scale,
        Math.cos(a) * 0.14 * tier.scale,
      );
      uPetal.rotation.order = 'YXZ';
      uPetal.rotation.y = a;
      uPetal.rotation.x = 1.15;
      g.add(uPetal);
    }

    // 8 Curved S-Scroll Brass Support Brackets connecting shaft below to platter underside
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      const bracketCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sinA * 0.095 * tier.scale, tier.y - 0.26 * tier.scale, cosA * 0.095 * tier.scale),
        new THREE.Vector3(sinA * 0.22 * tier.scale, tier.y - 0.18 * tier.scale, cosA * 0.22 * tier.scale),
        new THREE.Vector3(sinA * 0.25 * tier.scale, tier.y - 0.05 * tier.scale, cosA * 0.25 * tier.scale),
        new THREE.Vector3(sinA * 0.34 * tier.scale, tier.y + 0.07 * tier.scale, cosA * 0.34 * tier.scale),
      ]);
      const strut = new THREE.Mesh(
        new THREE.TubeGeometry(bracketCurve, 12, 0.011 * tier.scale, 8, false),
        goldMat,
      );
      g.add(strut);
    }

    // Sculpted pinched boat-leaf Panaas Diyo oil spouts + nested flames + hanging miniature Ghanti bells
    for (let s = 0; s < tier.spouts; s++) {
      const a = (s / tier.spouts) * Math.PI * 2;
      const sx = Math.sin(a) * 0.372 * tier.scale;
      const sz = Math.cos(a) * 0.372 * tier.scale;

      const lipSpout = new THREE.Mesh(spoutGeo, goldMat);
      lipSpout.scale.setScalar(tier.scale);
      lipSpout.position.set(sx, tier.y + 0.132 * tier.scale, sz);
      lipSpout.rotation.y = a;
      g.add(lipSpout);

      const tFlame = createRealisticDiyoFireRig({
        flameRadius: 0.022 * tier.scale,
        flameHeight: 0.105 * tier.scale,
        includeGheeBowlRadius: 0.028 * tier.scale,
        includeWick: true,
        haloScale: 0.85,
      });
      tFlame.position.set(
        Math.sin(a) * 0.455 * tier.scale,
        tier.y + 0.162 * tier.scale,
        Math.cos(a) * 0.455 * tier.scale,
      );
      g.add(tFlame);

      // Hang delicate miniature brass Ghanti bells between alternate spouts
      if (s % 2 === 0) {
        const ba = ((s + 0.5) / tier.spouts) * Math.PI * 2;
        const bx = Math.sin(ba) * 0.39 * tier.scale;
        const bz = Math.cos(ba) * 0.39 * tier.scale;
        const rod = new THREE.Mesh(rodGeo, bronzeMat);
        rod.scale.setScalar(tier.scale);
        rod.position.set(bx, tier.y + 0.092 * tier.scale, bz);
        const mBell = new THREE.Mesh(miniBellGeo, goldMat);
        mBell.scale.setScalar(tier.scale);
        mBell.rotation.x = Math.PI;
        mBell.position.set(bx, tier.y + 0.056 * tier.scale, bz);
        g.add(rod, mBell);
      }
    }
  }

  // Ornate Apex 3-Tier Purna-Kalasha + Carved Lotus Cup + Openwork Prabha-Torana Arch
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    const cPetal = new THREE.Mesh(petalGeo, bronzeMat);
    cPetal.scale.set(0.42, 0.48, 0.45);
    cPetal.position.set(Math.sin(a) * 0.092, 1.98, Math.cos(a) * 0.092);
    cPetal.rotation.order = 'YXZ';
    cPetal.rotation.y = a;
    cPetal.rotation.x = 0.42;
    g.add(cPetal);
  }
  const apexKalash = new THREE.Mesh(getDetailedGajurKalashGeo(), goldMat);
  apexKalash.scale.set(0.28, 0.24, 0.28);
  apexKalash.position.y = 1.98;
  g.add(apexKalash);

  // Sculpted brass Prabha-Torana halo arch framing the apex sacred Jyoti flame
  const haloArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.013, 10, 28, Math.PI * 1.35),
    goldMat,
  );
  haloArch.position.y = 2.34;
  haloArch.rotation.z = -Math.PI * 0.175;
  const haloCrown = new THREE.Mesh(getDetailedGajurKalashGeo(), bronzeMat);
  haloCrown.scale.set(0.08, 0.075, 0.08);
  haloCrown.position.y = 2.50;
  g.add(haloArch, haloCrown);

  const apexFlame = createRealisticDiyoFireRig({
    flameRadius: 0.036,
    flameHeight: 0.165,
    includeGheeBowlRadius: 0.055,
    includeWick: true,
    haloScale: 1.05,
  });
  apexFlame.position.y = 2.28;
  g.add(apexFlame);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds an intricately sculpted Golden Sanctum Murti (Shri Ram or Mata Janaki)
 * with draped Lathe garment, lotus Padma-Pitha base, curved arms, Vanamala garland,
 * sculpted serene head, Shira-Chakra halo, and multi-tiered Nepali-Mithila royal crown.
 */
function createFlutedLatheGeometry(
  pts: THREE.Vector2[],
  radialSegs: number,
  fluteCount: number,
  fluteAmp: number,
  twist = 0,
): THREE.BufferGeometry {
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const pos = geo.attributes.position;
  let maxY = 0.001;
  for (let i = 0; i < pos.count; i++) {
    maxY = Math.max(maxY, pos.getY(i));
  }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const hNorm = THREE.MathUtils.clamp(y / maxY, 0, 1);
    const angle = Math.atan2(z, x) + hNorm * twist;
    const fadeEnds = Math.sin(hNorm * Math.PI);
    const wave = Math.sin(angle * fluteCount) * fluteAmp * (0.35 + 0.65 * fadeEnds);
    const scale = (r + wave) / r;
    pos.setX(i, x * scale);
    pos.setZ(i, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export function computeGeometrySignedVolume(geo: THREE.BufferGeometry): number {
  const pos = geo.getAttribute('position');
  if (!pos) return 0;
  const idx = geo.getIndex();
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  let vol = 0;
  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const x0 = pos.getX(i0), y0 = pos.getY(i0), z0 = pos.getZ(i0);
    const x1 = pos.getX(i1), y1 = pos.getY(i1), z1 = pos.getZ(i1);
    const x2 = pos.getX(i2), y2 = pos.getY(i2), z2 = pos.getZ(i2);
    vol += (x0 * (y1 * z2 - y2 * z1) - y0 * (x1 * z2 - x2 * z1) + z0 * (x1 * y2 - x2 * y1)) / 6;
  }
  return vol;
}

function ensureOutwardWinding(geo: THREE.BufferGeometry): void {
  if (computeGeometrySignedVolume(geo) >= 0) return;
  const idx = geo.getIndex();
  if (idx) {
    for (let i = 0; i + 2 < idx.count; i += 3) {
      const a = idx.getX(i + 1);
      const b = idx.getX(i + 2);
      idx.setX(i + 1, b);
      idx.setX(i + 2, a);
    }
    idx.needsUpdate = true;
  }
  geo.computeVertexNormals();
}

function createLoftedSpineGeometry(
  rings: Array<{ center: [number, number, number]; rx: number; rz: number; tiltX?: number }>,
  radialSegs = 24,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const [cx, cy, cz] = ring.center;
    const tilt = ring.tiltX ?? 0;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const vCoord = r / Math.max(1, rings.length - 1);

    for (let s = 0; s <= radialSegs; s++) {
      const uCoord = s / radialSegs;
      const theta = uCoord * Math.PI * 2;
      const lx = Math.cos(theta) * ring.rx;
      const lz = Math.sin(theta) * ring.rz;
      const wy = cy - lz * sinT;
      const wz = cz + lz * cosT;
      positions.push(cx + lx, wy, wz);
      uvs.push(uCoord, vCoord);
    }
  }

  const stride = radialSegs + 1;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  // Cap start and end cleanly with outward normals
  const startCenterIdx = positions.length / 3;
  positions.push(...rings[0].center);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(startCenterIdx, s, s + 1);
  }

  const lastRingOffset = (rings.length - 1) * stride;
  const endCenterIdx = positions.length / 3;
  positions.push(...rings[rings.length - 1].center);
  uvs.push(0.5, 1);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(endCenterIdx, lastRingOffset + s + 1, lastRingOffset + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  ensureOutwardWinding(geo);
  return geo;
}

interface FelineLoftStation {
  pos: THREE.Vector3;
  rx: number;
  ry: number;
  dorsalRidge?: number;
  ventralFlatten?: number;
}

/**
 * Builds a smoothly capped, parallel-transported organic lofted mesh along any 3D curve
 * (for muscular lion spine, limbs, paws, and tail — zero open hollow tube ends!).
 */
function createFelineLoftGeometry(
  rawStations: FelineLoftStation[],
  radialSegs = 20,
  capRounded = true,
): THREE.BufferGeometry {
  const stations: FelineLoftStation[] = [...rawStations];
  if (capRounded && stations.length >= 2) {
    const first = stations[0];
    const second = stations[1];
    const dir0 = first.pos.clone().sub(second.pos).normalize();
    const cap0Len = Math.min(first.rx, first.ry) * 0.55;
    stations.unshift({
      pos: first.pos.clone().addScaledVector(dir0, cap0Len * 0.6),
      rx: first.rx * 0.62,
      ry: first.ry * 0.62,
    });
    stations.unshift({
      pos: first.pos.clone().addScaledVector(dir0, cap0Len),
      rx: first.rx * 0.08,
      ry: first.ry * 0.08,
    });

    const last = stations[stations.length - 1];
    const prev = stations[stations.length - 2];
    const dir1 = last.pos.clone().sub(prev.pos).normalize();
    const cap1Len = Math.min(last.rx, last.ry) * 0.55;
    stations.push({
      pos: last.pos.clone().addScaledVector(dir1, cap1Len * 0.6),
      rx: last.rx * 0.62,
      ry: last.ry * 0.62,
    });
    stations.push({
      pos: last.pos.clone().addScaledVector(dir1, cap1Len),
      rx: last.rx * 0.08,
      ry: last.ry * 0.08,
    });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i < stations.length; i++) {
    const prev = stations[Math.max(0, i - 1)].pos;
    const next = stations[Math.min(stations.length - 1, i + 1)].pos;
    const t = next.clone().sub(prev);
    if (t.lengthSq() < 1e-8) t.set(0, 1, 0);
    tangents.push(t.normalize());
  }

  // Parallel transport frame so limbs/tails never twist
  let nVec = new THREE.Vector3(1, 0, 0);
  if (Math.abs(tangents[0].dot(nVec)) > 0.92) {
    nVec = new THREE.Vector3(0, 0, 1);
  }
  nVec = nVec.clone().cross(tangents[0]).normalize();
  let bVec = tangents[0].clone().cross(nVec).normalize();

  for (let r = 0; r < stations.length; r++) {
    if (r > 0) {
      const prevT = tangents[r - 1];
      const curT = tangents[r];
      const dot = THREE.MathUtils.clamp(prevT.dot(curT), -1, 1);
      if (dot < 0.99999) {
        const axis = prevT.clone().cross(curT);
        if (axis.lengthSq() > 1e-10) {
          axis.normalize();
          const ang = Math.acos(dot);
          nVec.applyAxisAngle(axis, ang).normalize();
        }
      }
      bVec = curT.clone().cross(nVec).normalize();
      nVec = bVec.clone().cross(curT).normalize();
    }

    const st = stations[r];
    const vCoord = r / Math.max(1, stations.length - 1);
    for (let s = 0; s <= radialSegs; s++) {
      const uCoord = s / radialSegs;
      const theta = uCoord * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      let lx = cosT * st.rx;
      let ly = sinT * st.ry;
      if (st.dorsalRidge && sinT > 0.3) {
        ly += Math.pow((sinT - 0.3) / 0.7, 1.6) * st.dorsalRidge;
      }
      if (st.ventralFlatten && sinT < -0.25) {
        ly *= 1 - st.ventralFlatten * ((-sinT - 0.25) / 0.75);
      }
      const wx = st.pos.x + nVec.x * lx + bVec.x * ly;
      const wy = st.pos.y + nVec.y * lx + bVec.y * ly;
      const wz = st.pos.z + nVec.z * lx + bVec.z * ly;
      positions.push(wx, wy, wz);
      uvs.push(uCoord, vCoord);
    }
  }

  const stride = radialSegs + 1;
  for (let r = 0; r < stations.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const startCenterIdx = positions.length / 3;
  positions.push(stations[0].pos.x, stations[0].pos.y, stations[0].pos.z);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(startCenterIdx, s + 1, s);
  }

  const lastOffset = (stations.length - 1) * stride;
  const endCenterIdx = positions.length / 3;
  const lastP = stations[stations.length - 1].pos;
  positions.push(lastP.x, lastP.y, lastP.z);
  uvs.push(0.5, 1);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(endCenterIdx, lastOffset + s, lastOffset + s + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  ensureOutwardWinding(geo);
  return geo;
}

let cachedCurvedManeLockGeo: THREE.BufferGeometry | null = null;
function getCurvedManeLockGeo(): THREE.BufferGeometry {
  if (cachedCurvedManeLockGeo) return cachedCurvedManeLockGeo;
  // Smooth curved S-wave tapered mane lock extending along +Z and curling gracefully down/back
  cachedCurvedManeLockGeo = createFelineLoftGeometry(
    [
      { pos: new THREE.Vector3(0, 0, 0), rx: 0.044, ry: 0.030 },
      { pos: new THREE.Vector3(0, 0.008, 0.065), rx: 0.052, ry: 0.032, dorsalRidge: 0.008 },
      { pos: new THREE.Vector3(0, -0.004, 0.145), rx: 0.040, ry: 0.024, dorsalRidge: 0.007 },
      { pos: new THREE.Vector3(0, -0.032, 0.220), rx: 0.024, ry: 0.015 },
      { pos: new THREE.Vector3(0, -0.058, 0.275), rx: 0.007, ry: 0.005 },
    ],
    12,
    true,
  );
  return cachedCurvedManeLockGeo;
}

/**
 * Helper: samples a CatmullRomCurve3 into smooth FelineLoftStations with interpolated radii.
 */
function sampleCurveStations(
  pts: THREE.Vector3[],
  radii: Array<[number, number]>,
  segments: number,
  ventralFlatten = 0,
): FelineLoftStation[] {
  const curve = new THREE.CatmullRomCurve3(pts);
  const out: FelineLoftStation[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pos = curve.getPoint(t);
    const fIdx = t * (radii.length - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(radii.length - 1, i0 + 1);
    const alpha = fIdx - i0;
    const rx = THREE.MathUtils.lerp(radii[i0][0], radii[i1][0], alpha);
    const ry = THREE.MathUtils.lerp(radii[i0][1], radii[i1][1], alpha);
    out.push({
      pos,
      rx,
      ry,
      ventralFlatten: ventralFlatten > 0 && t > 0.72 ? ventralFlatten * ((t - 0.72) / 0.28) : 0,
    });
  }
  return out;
}

/**
 * Helper: builds an articulated open Abhaya Mudra / Kataka Mudra sculpted bronze hand
 * with sculpted palm cushion, thumb, and 4 articulated fingers (no blunt sphere ends!).
 */
function createSculptedMudraHand(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  side: -1 | 1,
  pose: 'abhaya' | 'bowGrip' | 'lotusHold',
): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), goldMat);
  palm.scale.set(0.95, 1.18, 0.50);
  palm.position.set(0, 0.016, 0);
  hand.add(palm);

  const wristCuff = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0045, 8, 14), bronzeMat);
  wristCuff.rotation.x = Math.PI / 2;
  wristCuff.position.set(0, -0.008, 0);
  hand.add(wristCuff);

  if (pose === 'abhaya') {
    // Open upright blessing palm with 4 distinct fingers + inner thumb
    const fingerHeights = [0.026, 0.032, 0.030, 0.024];
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.0092 * -side;
      const fh = fingerHeights[f];
      const fGeo = new THREE.CapsuleGeometry(0.0042, fh, 4, 8);
      const finger = new THREE.Mesh(fGeo, goldMat);
      finger.position.set(fx, 0.036 + fh * 0.45, 0.002);
      finger.rotation.z = (f - 1.5) * 0.05 * side;
      hand.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0046, 0.020, 4, 8), goldMat);
    thumb.position.set(-0.020 * side, 0.022, 0.009);
    thumb.rotation.z = 0.52 * side;
    thumb.rotation.x = -0.18;
    hand.add(thumb);
  } else {
    // Curled fingers gripping Kodanda bow or holding lotus/sari fold
    for (let f = 0; f < 4; f++) {
      const fy = (f - 1.5) * 0.0085;
      const finger = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.004, 6, 10, Math.PI * 1.15), goldMat);
      finger.rotation.x = Math.PI / 2;
      finger.rotation.z = pose === 'bowGrip' ? Math.PI * 0.1 : -Math.PI * 0.25;
      finger.position.set(0, 0.015 + fy, 0.008);
      hand.add(finger);
    }
  }
  return hand;
}

/**
 * Builds an intricately sculpted Chola-Mithila Cast-Brass Sanctum Murti (Shri Ram or Mata Janaki)
 * inspired by traditional museum bronzes:
 * - Bhadra-Peetha stepped plinth + 24-petal double-tier carved Padma-Peetha lotus pedestal + pearl ring
 * - Sculpted 5-toed bare feet with Nupura anklets
 * - Natural anatomical legs clad in multi-fold catenary U-draped Dhoti/Saree + central Nivi/Kaccha pleats
 * - Ornate Mekhala waist belt with Urudama pearl festoons, Kirtimukha clasp & flowing Uttariya shoulder sashes
 * - Smooth anatomical torso with 3-strand Yajnopavita / pleated Sari Pallu + 3-tier Kanthimala necklaces
 * - Articulated smooth lofted arms with Keyura armlets, Kankana bangles & 5-finger Abhaya Mudra hands
 * - Chiseled serene face (eyebrows, almond eyelids, aquiline nose, smiling lips, Tilak/Bindi, Makara-Kundala)
 * - 3-tier filigree Kiritamakuta / Karandamakuta crown backed by a carved 16-petal radial Siraschakra halo.
 */
function createSculptedSanctumMurti(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  _accentMat: THREE.Material,
  isMataJanaki: boolean,
): THREE.Group {
  const m = new THREE.Group();

  // 1. Stepped Bhadra-Peetha Base + Double-Tier 24-Petal Carved Padma-Peetha Lotus Pedestal (y = 0..0.245)
  const rectPeetha = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.044, 0.36), bronzeMat);
  rectPeetha.position.y = 0.022;
  rectPeetha.castShadow = true;
  rectPeetha.receiveShadow = true;
  const rectStep2 = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.026, 0.31), goldMat);
  rectStep2.position.y = 0.055;
  m.add(rectPeetha, rectStep2);

  const lotusPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.068),
    new THREE.Vector2(0.195, 0.068),
    new THREE.Vector2(0.214, 0.095),
    new THREE.Vector2(0.152, 0.138),
    new THREE.Vector2(0.138, 0.152),
    new THREE.Vector2(0.202, 0.194),
    new THREE.Vector2(0.184, 0.228),
    new THREE.Vector2(0.148, 0.240),
    new THREE.Vector2(0.0, 0.242),
  ];
  const padmaBase = new THREE.Mesh(weldLatheSeamNormals(new THREE.LatheGeometry(lotusPts, 36), 36), bronzeMat);
  padmaBase.castShadow = true;
  m.add(padmaBase);

  // Carved 24-petal upturned & downturned sculpted lotus petals + beaded Kanthi waist & upper pearl rim
  const petalGeo = getSculptedLotusPetalGeo();
  const beadGeo = new THREE.SphereGeometry(0.009, 8, 6);
  for (let p = 0; p < 24; p++) {
    const a = (p / 24) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);

    const upperPetal = new THREE.Mesh(petalGeo, goldMat);
    upperPetal.scale.set(0.22, 0.28, 0.26);
    upperPetal.position.set(sinA * 0.186, 0.165, cosA * 0.172);
    upperPetal.rotation.order = 'YXZ';
    upperPetal.rotation.y = a;
    upperPetal.rotation.x = 0.36;

    const aLow = a + Math.PI / 24;
    const lowerPetal = new THREE.Mesh(petalGeo, bronzeMat);
    lowerPetal.scale.set(0.24, 0.27, 0.26);
    lowerPetal.position.set(Math.sin(aLow) * 0.194, 0.128, Math.cos(aLow) * 0.180);
    lowerPetal.rotation.order = 'YXZ';
    lowerPetal.rotation.y = aLow;
    lowerPetal.rotation.x = Math.PI - 0.38;

    const waistPearl = new THREE.Mesh(beadGeo, goldMat);
    waistPearl.position.set(sinA * 0.148, 0.146, cosA * 0.138);
    const rimPearl = new THREE.Mesh(beadGeo, goldMat);
    rimPearl.position.set(sinA * 0.182, 0.234, cosA * 0.170);
    m.add(upperPetal, lowerPetal, waistPearl, rimPearl);
  }

  // Sculpted bare ankles & 5-toed feet with beaded Nupura anklets resting cleanly on Karnika cushion (y = 0.242)
  for (const side of [-1, 1]) {
    const footX = isMataJanaki ? side * 0.050 : side * 0.058;
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.054, 6, 10), goldMat);
    foot.rotation.x = Math.PI / 2 - 0.05;
    foot.rotation.z = -side * 0.10;
    foot.scale.set(0.96, 1.0, 0.58);
    foot.position.set(footX, 0.252, 0.036);
    m.add(foot);
    for (let t = -2; t <= 2; t++) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.0036, 0.010, 4, 6), goldMat);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(footX + t * 0.0068, 0.248, 0.072 - Math.abs(t) * 0.0022);
      m.add(toe);
    }
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0055, 8, 16), bronzeMat);
    anklet.rotation.x = Math.PI / 2;
    anklet.position.set(footX, 0.270, 0.012);
    m.add(anklet);
  }

  // 2. Sculpted Legs + Layered Catenary Draped Dhoti (Shri Ram) / Sari Pleats (Mata Janaki) (y = 0.27..0.82)
  const hipLean = isMataJanaki ? -0.018 : 0; // gentle Tribhanga grace on Mata Janaki

  // Individual sculpted legs so lower garment reads as draped cloth over real human thighs & calves
  for (const side of [-1, 1]) {
    const legGeo = createFelineLoftGeometry(
      sampleCurveStations(
        [
          new THREE.Vector3(hipLean + side * 0.064, 0.79, 0.002),
          new THREE.Vector3(hipLean * 0.7 + side * 0.068, 0.62, 0.014),
          new THREE.Vector3(hipLean * 0.4 + side * 0.062, 0.48, 0.018),
          new THREE.Vector3(side * (isMataJanaki ? 0.052 : 0.058), 0.36, 0.012),
          new THREE.Vector3(side * (isMataJanaki ? 0.050 : 0.058), 0.26, 0.010),
        ],
        [
          [0.066, 0.064],
          [0.062, 0.060],
          [0.048, 0.048],
          [0.040, 0.040],
          [0.025, 0.025],
        ],
        12,
      ),
      16,
      true,
    );
    const legMesh = new THREE.Mesh(legGeo, goldMat);
    legMesh.castShadow = true;
    m.add(legMesh);
  }

  // Fluted draped outer garment skirt hugging legs + scalloped ankle hem border
  const robePts: THREE.Vector2[] = isMataJanaki
    ? [
        new THREE.Vector2(0.088, 0.0),
        new THREE.Vector2(0.118, 0.07),
        new THREE.Vector2(0.114, 0.20),
        new THREE.Vector2(0.126, 0.34),
        new THREE.Vector2(0.118, 0.46),
        new THREE.Vector2(0.086, 0.53),
      ]
    : [
        new THREE.Vector2(0.098, 0.02),
        new THREE.Vector2(0.124, 0.11),
        new THREE.Vector2(0.126, 0.24),
        new THREE.Vector2(0.132, 0.38),
        new THREE.Vector2(0.122, 0.48),
        new THREE.Vector2(0.102, 0.53),
      ];
  const flutedRobeGeo = createFlutedLatheGeometry(robePts, 48, 22, 0.008, isMataJanaki ? 0.22 : 0.10);
  const lowerRobe = new THREE.Mesh(flutedRobeGeo, goldMat);
  lowerRobe.position.set(hipLean, 0.285, 0);
  lowerRobe.scale.set(1.06, 1.0, 0.82);
  lowerRobe.castShadow = true;
  m.add(lowerRobe);

  // Carved Catenary U-Shaped Dhoti/Sari Drapery Swags across thighs & shins (classic Chola-Mithila look)
  for (let band = 0; band < 5; band++) {
    const yTop = 0.72 - band * 0.088;
    const yDip = yTop - 0.055;
    const spanX = (isMataJanaki ? 0.105 : 0.118) + (band % 2) * 0.008;
    const zFront = (isMataJanaki ? 0.096 : 0.108) - band * 0.004;
    const swagCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hipLean - spanX, yTop, 0.015),
      new THREE.Vector3(hipLean - spanX * 0.55, yDip + 0.012, zFront),
      new THREE.Vector3(hipLean, yDip, zFront + 0.012),
      new THREE.Vector3(hipLean + spanX * 0.55, yDip + 0.012, zFront),
      new THREE.Vector3(hipLean + spanX, yTop, 0.015),
    ]);
    const swag = new THREE.Mesh(
      new THREE.TubeGeometry(swagCurve, 18, 0.0085, 8, false),
      band % 2 === 0 ? bronzeMat : goldMat,
    );
    m.add(swag);
  }

  // Ornate Central Pleated Kaccha / Nivi Apron Fan (7 tapered vertical folds + hem border)
  for (let fl = -3; fl <= 3; fl++) {
    const foldCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hipLean + fl * 0.011, 0.80, 0.086),
      new THREE.Vector3(hipLean + fl * 0.014, 0.56, 0.116),
      new THREE.Vector3(hipLean + fl * 0.017, 0.31, 0.096),
    ]);
    const pleatRidge = new THREE.Mesh(
      new THREE.TubeGeometry(foldCurve, 12, fl === 0 ? 0.010 : 0.0072, 8, false),
      fl % 2 === 0 ? bronzeMat : goldMat,
    );
    m.add(pleatRidge);
  }

  // Ornate 3-Tier Mekhala / Kamarbandh Waist Girdle, Urudama Hip Pearl Festoons & Kirtimukha Clasp
  const beltR = isMataJanaki ? 0.092 : 0.106;
  for (const [dy, dr, tube, mat] of [
    [0.822, beltR, 0.012, bronzeMat],
    [0.800, beltR + 0.006, 0.010, goldMat],
    [0.778, beltR + 0.010, 0.009, bronzeMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const belt = new THREE.Mesh(new THREE.TorusGeometry(dr, tube, 10, 32), mat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.08, 0.84, 1.0);
    belt.position.set(hipLean, dy, 0.004);
    m.add(belt);
  }
  const beltClasp = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.018, 12), bronzeMat);
  beltClasp.rotation.x = Math.PI / 2;
  beltClasp.position.set(hipLean, 0.798, beltR * 0.84 + 0.014);
  const claspJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.012, 1), goldMat);
  claspJewel.position.set(hipLean, 0.798, beltR * 0.84 + 0.023);
  m.add(beltClasp, claspJewel);

  // Urudama hip festoons & flowing side Patka scarf ribbons
  for (const side of [-1, 1]) {
    const festoonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hipLean + side * 0.018, 0.778, beltR * 0.84 + 0.006),
      new THREE.Vector3(hipLean + side * (beltR * 0.65), 0.722, beltR * 0.76),
      new THREE.Vector3(hipLean + side * (beltR * 1.04), 0.770, 0.015),
    ]);
    const festoon = new THREE.Mesh(new THREE.TubeGeometry(festoonCurve, 12, 0.007, 6, false), goldMat);
    const patkaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hipLean + side * (beltR + 0.010), 0.785, 0.015),
      new THREE.Vector3(hipLean + side * (beltR + 0.062), 0.62, 0.012),
      new THREE.Vector3(hipLean + side * (beltR + 0.070), 0.43, -0.005),
      new THREE.Vector3(hipLean + side * (beltR + 0.056), 0.28, -0.018),
    ]);
    const patka = new THREE.Mesh(new THREE.TubeGeometry(patkaCurve, 16, 0.013, 8, false), bronzeMat);
    m.add(festoon, patka);
  }

  // Flowing Royal Uttariya / Vanamala Scarf Ribbon framing shoulders down to knees
  for (const side of [-1, 1]) {
    const uttariyaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hipLean * 0.3 + side * 0.088, 1.08, -0.015),
      new THREE.Vector3(hipLean * 0.3 + side * 0.175, 0.96, -0.010),
      new THREE.Vector3(hipLean * 0.5 + side * 0.215, 0.74, 0.025),
      new THREE.Vector3(hipLean + side * 0.205, 0.48, 0.020),
      new THREE.Vector3(hipLean + side * 0.178, 0.27, 0.005),
    ]);
    const uttariya = new THREE.Mesh(new THREE.TubeGeometry(uttariyaCurve, 22, 0.014, 8, false), goldMat);
    m.add(uttariya);
  }

  // 3. Sculpted Anatomical Torso, Pleated Bodice/Pectorals, Yajnopavita & Multi-Tier Kanthimala (y = 0.81..1.11)
  const torsoPts: THREE.Vector2[] = isMataJanaki
    ? [
        new THREE.Vector2(0.086, 0.0),
        new THREE.Vector2(0.074, 0.065),
        new THREE.Vector2(0.106, 0.165),
        new THREE.Vector2(0.112, 0.225),
        new THREE.Vector2(0.082, 0.278),
        new THREE.Vector2(0.046, 0.31),
      ]
    : [
        new THREE.Vector2(0.098, 0.0),
        new THREE.Vector2(0.094, 0.065),
        new THREE.Vector2(0.132, 0.175),
        new THREE.Vector2(0.144, 0.238),
        new THREE.Vector2(0.104, 0.286),
        new THREE.Vector2(0.052, 0.315),
      ];
  const torso = new THREE.Mesh(weldLatheSeamNormals(new THREE.LatheGeometry(torsoPts, 32), 32), goldMat);
  torso.position.set(hipLean * 0.45, 0.81, 0);
  torso.scale.set(1.14, 1.0, 0.80);
  torso.castShadow = true;
  m.add(torso);

  if (isMataJanaki) {
    // Softly contoured anatomical bodice integrated naturally with torso (no detached sphere balls!)
    for (const side of [-1, 1]) {
      const bust = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), goldMat);
      bust.scale.set(1.08, 0.86, 0.62);
      bust.position.set(hipLean * 0.4 + side * 0.044, 0.985, 0.066);
      m.add(bust);
    }
    // Carved diagonal Sari Pallu pleats sweeping gracefully across chest & left shoulder
    for (let sp = -1; sp <= 1; sp++) {
      const palluCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hipLean * 0.25 - 0.092 + sp * 0.012, 1.07, 0.022),
        new THREE.Vector3(hipLean * 0.35 - 0.015 + sp * 0.014, 0.96, 0.104),
        new THREE.Vector3(hipLean * 0.6 + 0.084 + sp * 0.012, 0.81, 0.056),
      ]);
      const palluFold = new THREE.Mesh(
        new THREE.TubeGeometry(palluCurve, 14, 0.0085, 8, false),
        sp === 0 ? bronzeMat : goldMat,
      );
      m.add(palluFold);
    }
  } else {
    // Broad sculpted pectoral relief & subtle sternum line on Shri Ram
    for (const side of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), goldMat);
      pec.scale.set(1.18, 0.78, 0.42);
      pec.position.set(side * 0.052, 0.998, 0.082);
      m.add(pec);
    }
    // 3-Strand Sacred Yajnopavita Thread + Long Vanamala Garland
    const threadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.090, 1.08, 0.025),
      new THREE.Vector3(-0.025, 0.96, 0.114),
      new THREE.Vector3(0.085, 0.81, 0.062),
      new THREE.Vector3(0.076, 0.85, -0.080),
      new THREE.Vector3(-0.084, 1.05, -0.048),
    ]);
    m.add(new THREE.Mesh(new THREE.TubeGeometry(threadCurve, 22, 0.007, 8, true), bronzeMat));
  }

  // 3-Tier Beaded Kanthimala / Hara Necklaces + Central Kaustubha Locket + Long Ratnamala Loop
  for (const [ny, nr, tube, mat] of [
    [1.088, 0.060, 0.009, bronzeMat],
    [1.064, 0.076, 0.010, goldMat],
    [1.035, 0.092, 0.009, bronzeMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const hara = new THREE.Mesh(new THREE.TorusGeometry(nr, tube, 10, 28), mat);
    hara.rotation.x = Math.PI / 2 - 0.36;
    hara.position.set(hipLean * 0.22, ny, 0.026);
    m.add(hara);
  }
  const longHaraCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(hipLean * 0.22 - 0.068, 1.07, 0.036),
    new THREE.Vector3(hipLean * 0.22 - 0.048, 0.96, 0.104),
    new THREE.Vector3(hipLean * 0.22, 0.915, 0.112),
    new THREE.Vector3(hipLean * 0.22 + 0.048, 0.96, 0.104),
    new THREE.Vector3(hipLean * 0.22 + 0.068, 1.07, 0.036),
  ]);
  m.add(new THREE.Mesh(new THREE.TubeGeometry(longHaraCurve, 18, 0.0085, 8, false), bronzeMat));
  const chestJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 1), bronzeMat);
  chestJewel.scale.set(0.9, 1.3, 0.5);
  chestJewel.position.set(hipLean * 0.22, 0.915, 0.118);
  m.add(chestJewel);

  // 4. Smooth Lofted Articulated Arms, Keyura Armlets, Triple Kankana Bangles & 5-Finger Mudra Hands
  const shX = isMataJanaki ? 0.122 : 0.148;
  for (const side of [-1, 1] as const) {
    const armPts =
      side === 1
        ? [
            new THREE.Vector3(hipLean * 0.22 + shX * 0.92, 1.055, 0.0),
            new THREE.Vector3(shX + 0.042, 0.94, 0.020),
            new THREE.Vector3(shX + 0.034, 0.85, 0.100),
            new THREE.Vector3(shX + 0.012, 0.945, 0.148),
          ]
        : isMataJanaki
          ? [
              new THREE.Vector3(hipLean * 0.22 - shX * 0.92, 1.055, 0.0),
              new THREE.Vector3(-shX - 0.042, 0.91, 0.015),
              new THREE.Vector3(-shX - 0.034, 0.77, 0.045),
              new THREE.Vector3(-0.126, 0.695, 0.088),
            ]
          : [
              new THREE.Vector3(-shX * 0.92, 1.055, 0.0),
              new THREE.Vector3(-shX - 0.048, 0.93, 0.022),
              new THREE.Vector3(-shX - 0.060, 1.01, 0.075),
              new THREE.Vector3(-0.205, 1.115, 0.070),
            ];

    const armRad: Array<[number, number]> = isMataJanaki
      ? [
          [0.034, 0.034],
          [0.026, 0.026],
          [0.022, 0.022],
          [0.016, 0.016],
        ]
      : [
          [0.038, 0.038],
          [0.030, 0.030],
          [0.025, 0.025],
          [0.018, 0.018],
        ];
    const armGeo = createFelineLoftGeometry(sampleCurveStations(armPts, armRad, 16), 14, true);
    const arm = new THREE.Mesh(armGeo, goldMat);
    arm.castShadow = true;
    m.add(arm);

    const armCurve = new THREE.CatmullRomCurve3(armPts);
    const armlet = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.007, 8, 16), bronzeMat);
    armlet.position.copy(armCurve.getPoint(0.26));
    armlet.rotation.x = Math.PI / 2.2;
    m.add(armlet);

    for (const wT of [0.80, 0.86, 0.92]) {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 16), bronzeMat);
      bangle.position.copy(armCurve.getPoint(wT));
      bangle.rotation.x = Math.PI / 2.5;
      m.add(bangle);
    }

    const handTip = armPts[armPts.length - 1];
    const handPose = side === 1 ? 'abhaya' : isMataJanaki ? 'lotusHold' : 'bowGrip';
    const hand = createSculptedMudraHand(goldMat, bronzeMat, side, handPose);
    hand.position.copy(handTip);
    if (side === -1 && !isMataJanaki) hand.rotation.y = Math.PI * 0.35;
    if (side === -1 && isMataJanaki) hand.rotation.z = 0.25;
    m.add(hand);
  }

  // Shri Ram: Tall Recurved Brass Kodanda Bow + String + Quiver of Arrows / Mata Janaki: Sculpted Lotus Bud
  if (!isMataJanaki) {
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.212, 0.26, 0.045),
      new THREE.Vector3(-0.242, 0.66, 0.115),
      new THREE.Vector3(-0.205, 1.06, 0.075),
      new THREE.Vector3(-0.232, 1.48, 0.025),
    ]);
    const bow = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 26, 0.013, 10, false), bronzeMat);
    const bowTopTip = new THREE.Mesh(getDetailedParterreFinialGeo(), goldMat);
    bowTopTip.scale.set(0.18, 0.24, 0.18);
    bowTopTip.position.set(-0.232, 1.48, 0.025);
    const stringCurve = new THREE.LineCurve3(
      new THREE.Vector3(-0.212, 0.26, 0.045),
      new THREE.Vector3(-0.232, 1.48, 0.025),
    );
    const bowString = new THREE.Mesh(new THREE.TubeGeometry(stringCurve, 4, 0.0036, 6, false), goldMat);
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.30, 12), bronzeMat);
    quiver.position.set(0.095, 1.05, -0.095);
    quiver.rotation.z = -0.36;
    quiver.rotation.x = 0.16;
    m.add(bow, bowTopTip, bowString, quiver);
    // 4 feathered arrow fletchings rising cleanly out of Tunira quiver
    for (let ar = 0; ar < 4; ar++) {
      const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.14, 6), goldMat);
      arrow.position.set(0.135 + ar * 0.011, 1.21 + ar * 0.006, -0.105);
      arrow.rotation.z = -0.36;
      arrow.rotation.x = 0.16;
      m.add(arrow);
    }
  } else {
    const lotusBud = new THREE.Mesh(getSculptedLotusPetalGeo(), bronzeMat);
    lotusBud.scale.set(0.18, 0.28, 0.22);
    lotusBud.position.set(-0.128, 0.70, 0.108);
    m.add(lotusBud);
  }

  // 5. Finely Chiseled Serene Face, Braided Hair, Makara-Kundala Earrings & Tiered Crown (y = 1.11..1.64)
  const hx = hipLean * 0.15;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.074, 20), goldMat);
  neck.position.set(hx, 1.132, 0);

  // Sculpted cranium + tapered jaw/chin (true human head silhouette!)
  const headGeo = createFelineLoftGeometry(
    [
      { pos: new THREE.Vector3(hx, 1.158, 0.028), rx: 0.032, ry: 0.034 },
      { pos: new THREE.Vector3(hx, 1.186, 0.020), rx: 0.058, ry: 0.062 },
      { pos: new THREE.Vector3(hx, 1.224, 0.012), rx: 0.072, ry: 0.076 },
      { pos: new THREE.Vector3(hx, 1.264, 0.010), rx: 0.072, ry: 0.076 },
      { pos: new THREE.Vector3(hx, 1.294, 0.008), rx: 0.058, ry: 0.060 },
    ],
    24,
    true,
  );
  const head = new THREE.Mesh(headGeo, goldMat);
  head.castShadow = true;

  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.026, 6, 10), goldMat);
  noseBridge.rotation.x = -0.24;
  noseBridge.position.set(hx, 1.224, 0.088);

  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0046, 0.018, 4, 8), bronzeMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(hx, 1.193, 0.082);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.014, 4, 8), goldMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(hx, 1.184, 0.081);

  const tilak = new THREE.Mesh(
    isMataJanaki ? new THREE.SphereGeometry(0.0055, 8, 8) : new THREE.CapsuleGeometry(0.0028, 0.014, 4, 8),
    bronzeMat,
  );
  tilak.position.set(hx, 1.258, 0.087);
  m.add(neck, head, noseBridge, upperLip, lowerLip, tilak);

  for (const side of [-1, 1]) {
    // Graceful continuous brow arch + sculpted almond eye + circular Makara-Kundala earring + shoulder hair lock
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0030, 6, 12, Math.PI * 0.78), bronzeMat);
    brow.position.set(hx + side * 0.022, 1.242, 0.078);
    brow.rotation.z = Math.PI * 0.11;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), bronzeMat);
    eye.scale.set(1.35, 0.52, 0.45);
    eye.position.set(hx + side * 0.022, 1.230, 0.083);
    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0058, 8, 18), bronzeMat);
    kundala.rotation.y = Math.PI / 2;
    kundala.position.set(hx + side * 0.074, 1.196, 0.012);
    const hairLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.095, 6, 10), bronzeMat);
    hairLock.position.set(hx + side * 0.068, 1.175, -0.028);
    hairLock.rotation.z = side * 0.16;
    m.add(brow, eye, kundala, hairLock);
  }

  // 6. Tiered Filigree Kiritamakuta (Ram) / Karandamakuta (Janaki) Royal Crown + Patta Diadem
  const mukutaPts: THREE.Vector2[] = isMataJanaki
    ? [
        new THREE.Vector2(0.074, 0.0),
        new THREE.Vector2(0.080, 0.032),
        new THREE.Vector2(0.062, 0.075),
        new THREE.Vector2(0.066, 0.108),
        new THREE.Vector2(0.046, 0.152),
        new THREE.Vector2(0.032, 0.198),
        new THREE.Vector2(0.014, 0.242),
        new THREE.Vector2(0.0, 0.275),
      ]
    : [
        new THREE.Vector2(0.076, 0.0),
        new THREE.Vector2(0.084, 0.038),
        new THREE.Vector2(0.066, 0.086),
        new THREE.Vector2(0.072, 0.128),
        new THREE.Vector2(0.052, 0.178),
        new THREE.Vector2(0.056, 0.212),
        new THREE.Vector2(0.032, 0.265),
        new THREE.Vector2(0.015, 0.312),
        new THREE.Vector2(0.0, 0.352),
      ];
  const flutedCrownGeo = createFlutedLatheGeometry(mukutaPts, 32, 14, 0.005, 0);
  const mukuta = new THREE.Mesh(flutedCrownGeo, bronzeMat);
  mukuta.position.set(hx, 1.288, 0.008);
  mukuta.castShadow = true;
  m.add(mukuta);

  for (const [cy, cr] of [
    [1.298, 0.080],
    [1.368, 0.066],
    [1.438, 0.052],
  ] as Array<[number, number]>) {
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.0075, 8, 24), goldMat);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.set(hx, cy, 0.008);
    m.add(crownBand);
  }
  const crownCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 1), goldMat);
  crownCrest.position.set(hx, 1.318, 0.086);
  m.add(crownCrest);

  // 7. Carved 16-Petal Radial Lotus Siraschakra Halo Behind Crown (matching museum photos 6 & 7!)
  const sirasPos = new THREE.Vector3(hx, 1.295, -0.074);
  const haloRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.011, 10, 32), bronzeMat);
  haloRim.position.copy(sirasPos);
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 8, 28), goldMat);
  haloInner.position.copy(sirasPos);
  m.add(haloRim, haloInner);
  for (let s = 0; s < 16; s++) {
    const sa = (s / 16) * Math.PI * 2;
    const radialPetal = new THREE.Mesh(petalGeo, s % 2 === 0 ? goldMat : bronzeMat);
    radialPetal.scale.set(0.15, 0.24, 0.14);
    radialPetal.position.set(
      sirasPos.x + Math.cos(sa) * 0.105,
      sirasPos.y + Math.sin(sa) * 0.105,
      sirasPos.z,
    );
    radialPetal.rotation.z = sa - Math.PI / 2;
    m.add(radialPetal);
  }

  return m;
}

/**
 * Builds the deeply carved Singhasan throne altar, twin Chola-Mithila bronze Shri Ram & Mata Janaki murtis,
 * matte obsidian-velvet recessed niche, intricately sculpted antique bronze Prabhavali Makara-Torana arch
 * with 21 flame-petal Jwala crest, royal Chhatra parasol, and animated Pancharti ritual oil lamps.
 */
export function createDetailedSanctumAltarpiece(params: {
  goldMat: THREE.Material;
  bronzeMat: THREE.Material;
  marbleMat: THREE.Material;
  whiteTrimMat: THREE.Material;
  crimsonClothMat: THREE.Material;
  marigoldMat: THREE.Material;
  flameMat: THREE.Material;
  altarHaloMap?: THREE.Texture;
}): THREE.Group {
  const {
    goldMat,
    bronzeMat,
    marbleMat,
    whiteTrimMat,
    crimsonClothMat,
    marigoldMat,
    flameMat,
  } = params;

  const altar = new THREE.Group();

  // Deep museum-dark backdrop material so gilded Ram-Janaki bronze relief gleams without white washout
  const darkNicheMat = new THREE.MeshStandardMaterial({
    color: 0x16090b,
    roughness: 0.94,
    metalness: 0.02,
  });

  // 1. Grounded Carved Marble & Gilded Singhasan Throne Dais (sits solidly on Jagati floor y = 0.72)
  const baseStep = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.22, 0.96), marbleMat);
  baseStep.position.set(0, 0.83, 2.02);
  baseStep.receiveShadow = true;
  baseStep.castShadow = true;

  const midDais = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.36, 0.76), whiteTrimMat);
  midDais.position.set(0, 1.12, 2.02);
  midDais.castShadow = true;

  const brassMolding = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.07, 0.82), bronzeMat);
  brassMolding.position.set(0, 1.32, 2.02);

  // Deep crimson silk throne cloth & carved bronze border drape
  const throneCloth = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 0.72), crimsonClothMat);
  throneCloth.position.set(0, 1.39, 2.02);
  const clothFrontDrape = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.28, 0.05), crimsonClothMat);
  clothFrontDrape.position.set(0, 1.24, 2.385);
  const clothGoldBorder = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.04, 0.06), goldMat);
  clothGoldBorder.position.set(0, 1.11, 2.39);

  // Ornate Lathe-turned Simhasana throne backrest pillars & scalloped bronze lintel
  const thronePostPts: THREE.Vector2[] = [
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.075, 0.09),
    new THREE.Vector2(0.052, 0.16),
    new THREE.Vector2(0.064, 0.28),
    new THREE.Vector2(0.044, 0.45),
    new THREE.Vector2(0.050, 0.88),
    new THREE.Vector2(0.065, 1.02),
    new THREE.Vector2(0.042, 1.16),
    new THREE.Vector2(0.054, 1.42),
    new THREE.Vector2(0.072, 1.50),
    new THREE.Vector2(0.048, 1.54),
  ];
  const thronePostGeo = new THREE.LatheGeometry(thronePostPts, 24);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(thronePostGeo, bronzeMat);
    post.position.set(side * 0.90, 1.36, 1.94);
    post.castShadow = true;
    const finial = new THREE.Mesh(getDetailedParterreFinialGeo(), goldMat);
    finial.scale.set(0.68, 0.78, 0.68);
    finial.position.set(side * 0.90, 2.90, 1.94);
    const cornerArm = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.018, 10, 18, Math.PI * 0.5),
      goldMat,
    );
    cornerArm.position.set(side * 0.74, 2.70, 1.94);
    cornerArm.rotation.z = side === -1 ? Math.PI * 0.5 : 0;
    altar.add(post, finial, cornerArm);
  }
  const throneCrossbar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.065, 0.085), bronzeMat);
  throneCrossbar.position.set(0, 2.86, 1.94);
  const throneTopMold = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.032, 0.096), bronzeMat);
  throneTopMold.position.set(0, 2.905, 1.94);

  altar.add(
    baseStep,
    midDais,
    brassMolding,
    throneCloth,
    clothFrontDrape,
    clothGoldBorder,
    throneCrossbar,
    throneTopMold,
  );

  // 2. Sculpted Antique Bronze Prabhavali Makara-Torana Arch over matte museum dark backdrop
  const velvetBackdrop = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.48, 0.04), darkNicheMat);
  velvetBackdrop.position.set(0, 2.13, 1.90);
  altar.add(velvetBackdrop);

  const prabhavaliOuter = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.034, 14, 48, Math.PI * 1.12), bronzeMat);
  prabhavaliOuter.rotation.z = -Math.PI * 0.06;
  prabhavaliOuter.position.set(0, 2.12, 1.96);
  const prabhavaliMid = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.018, 10, 44, Math.PI * 1.12), goldMat);
  prabhavaliMid.rotation.z = -Math.PI * 0.06;
  prabhavaliMid.position.set(0, 2.12, 1.97);
  const prabhavaliInner = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.015, 10, 40, Math.PI * 1.12), bronzeMat);
  prabhavaliInner.rotation.z = -Math.PI * 0.06;
  prabhavaliInner.position.set(0, 2.12, 1.97);
  altar.add(prabhavaliOuter, prabhavaliMid, prabhavaliInner);

  const jwalaPetalGeo = getSculptedLotusPetalGeo();
  for (let i = 0; i < 21; i++) {
    const a = -Math.PI * 0.04 + (i / 20) * Math.PI * 1.08;
    const isApex = i === 10;
    const boss = new THREE.Mesh(
      isApex ? getDetailedParterreFinialGeo() : jwalaPetalGeo,
      isApex || i % 2 === 0 ? goldMat : bronzeMat,
    );
    if (isApex) {
      boss.scale.set(0.46, 0.56, 0.46);
    } else {
      boss.scale.set(0.24, 0.34, 0.24);
    }
    boss.position.set(Math.cos(a) * 0.89, 2.12 + Math.sin(a) * 0.89, 1.96);
    boss.rotation.z = a - Math.PI / 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), goldMat);
    pearl.position.set(Math.cos(a) * 0.76, 2.12 + Math.sin(a) * 0.76, 1.975);
    altar.add(boss, pearl);
  }

  // 3. Twin Sculpted Chola-Mithila Bronze Sanctum Murtis (Shri Ram at left -0.40, Mata Janaki at right +0.40)
  const ramMurti = createSculptedSanctumMurti(goldMat, bronzeMat, marigoldMat, false);
  ramMurti.position.set(-0.40, 1.43, 2.08);
  const sitaMurti = createSculptedSanctumMurti(goldMat, bronzeMat, marigoldMat, true);
  sitaMurti.position.set(0.40, 1.43, 2.08);
  sitaMurti.scale.setScalar(0.94);
  altar.add(ramMurti, sitaMurti);

  // 4. Royal Gilded Chhatra (Ceremonial Parasol Canopy) crowned above the center
  const chhatraStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 12), bronzeMat);
  chhatraStem.position.set(0, 3.06, 2.08);
  const chhatraCanopyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.40, 0.045),
    new THREE.Vector2(0.26, 0.09),
    new THREE.Vector2(0.11, 0.13),
    new THREE.Vector2(0.0, 0.17),
  ];
  const chhatraDome = new THREE.Mesh(createFlutedLatheGeometry(chhatraCanopyPts, 28, 16, 0.006, 0), bronzeMat);
  chhatraDome.position.set(0, 2.88, 2.08);
  const chhatraTop = new THREE.Mesh(getDetailedParterreFinialGeo(), goldMat);
  chhatraTop.scale.set(0.44, 0.54, 0.44);
  chhatraTop.position.set(0, 3.04, 2.08);
  altar.add(chhatraStem, chhatraDome, chhatraTop);

  // 5. Front Altar Step Ritual Offerings: Center Brass Purna-Kalasha + Flanking Sukunda Lamps
  const centerKalash = new THREE.Mesh(getDetailedKumbhaUrnGeo(), goldMat);
  centerKalash.scale.set(0.32, 0.34, 0.32);
  centerKalash.position.set(0, 0.94, 2.34);
  altar.add(centerKalash);

  for (const lx of [-0.72, 0.72]) {
    const altarDiyo = createDetailedBrassSukundaDiyo(goldMat, bronzeMat, flameMat, 0.86, true);
    altarDiyo.position.set(lx, 0.94, 2.36);
    altar.add(altarDiyo);
  }

  return altar;
}

/**
 * Builds an anatomically sculpted Golden Guardian Singha Lion seated proudly
 * on a stepped marble-and-bronze pedestal:
 * - Seamless outward-wound muscular feline torso (pelvis -> tucked waist -> deep ribcage -> chest -> neck)
 * - Sculpted shoulder blades, pectorals & lumbar spine contour
 * - Grounded articulated forelegs (scapula -> elbow -> tapered forearm -> wrist -> 4-toed clawed paws)
 * - Anatomically folded seated hindquarters (thigh -> knee/stifle -> calf -> hock -> metatarsus -> grounded rear paws)
 * - Continuous tapered feline tail rooted inside the sacrum curving around the right haunch with spade fur tuft
 * - Multi-tier curved S-wave mane locks framing a chiseled roaring lion head (no giant brown sphere or spike cones).
 */
export function createDetailedGuardianLion(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  darkInlayMat: THREE.Material,
  pedestalMat: THREE.Material,
  tealMat: THREE.Material,
): THREE.Group {
  const lion = new THREE.Group();

  // 1. Stepped Carved Stone & Bronze Pedestal
  const pedSub = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 1.48), pedestalMat);
  pedSub.position.y = 0.07;
  pedSub.castShadow = true;
  pedSub.receiveShadow = true;
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 1.34), pedestalMat);
  pedBase.position.y = 0.22;
  pedBase.castShadow = true;
  const pedShaft = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.50, 1.12), pedestalMat);
  pedShaft.position.y = 0.55;
  pedShaft.castShadow = true;
  const pedBrassFillet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.055, 1.22), bronzeMat);
  pedBrassFillet.position.y = 0.828;
  const pedMold = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.10, 1.30), tealMat);
  pedMold.position.y = 0.905;
  const pedTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.065, 1.18), pedestalMat);
  pedTop.position.y = 0.988;
  lion.add(pedSub, pedBase, pedShaft, pedBrassFillet, pedMold, pedTop);

  const baseTop = 1.02;

  // 2. Sculpted Golden Padma-Pitha Plinth Slab
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.065, 1.08), bronzeMat);
  pad.position.set(0, baseTop + 0.032, 0.02);
  pad.castShadow = true;
  const padTrim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.028, 1.12), goldMat);
  padTrim.position.set(0, baseTop + 0.068, 0.02);
  lion.add(pad, padTrim);

  const lBase = baseTop + 0.082;

  // 3. Continuous Anatomical Seated Feline Torso (sacrum -> tucked waist -> deep ribcage -> chest -> neck)
  const bodyGeo = createLoftedSpineGeometry(
    [
      { center: [0, lBase + 0.09, -0.34], rx: 0.105, rz: 0.085, tiltX: -0.25 },
      { center: [0, lBase + 0.14, -0.26], rx: 0.165, rz: 0.145, tiltX: -0.38 },
      { center: [0, lBase + 0.21, -0.17], rx: 0.155, rz: 0.145, tiltX: -0.52 },
      { center: [0, lBase + 0.29, -0.07], rx: 0.162, rz: 0.162, tiltX: -0.68 },
      { center: [0, lBase + 0.39, 0.03], rx: 0.188, rz: 0.195, tiltX: -0.84 },
      { center: [0, lBase + 0.50, 0.12], rx: 0.218, rz: 0.220, tiltX: -1.00 },
      { center: [0, lBase + 0.62, 0.19], rx: 0.205, rz: 0.205, tiltX: -1.16 },
      { center: [0, lBase + 0.72, 0.24], rx: 0.168, rz: 0.172, tiltX: -1.32 },
      { center: [0, lBase + 0.80, 0.28], rx: 0.132, rz: 0.135, tiltX: -1.42 },
    ],
    28,
  );
  const torso = new THREE.Mesh(bodyGeo, goldMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  lion.add(torso);

  // Muscular Dorsal Spine Ridge & Lumbar Pelvis Saddle
  const spineRidgeGeo = createFelineLoftGeometry(
    [
      { pos: new THREE.Vector3(0, lBase + 0.12, -0.31), rx: 0.075, ry: 0.050 },
      { pos: new THREE.Vector3(0, lBase + 0.24, -0.17), rx: 0.072, ry: 0.055 },
      { pos: new THREE.Vector3(0, lBase + 0.40, -0.01), rx: 0.088, ry: 0.065 },
      { pos: new THREE.Vector3(0, lBase + 0.57, 0.12), rx: 0.115, ry: 0.075 },
      { pos: new THREE.Vector3(0, lBase + 0.72, 0.21), rx: 0.110, ry: 0.065 },
    ],
    16,
    true,
  );
  const spineRidge = new THREE.Mesh(spineRidgeGeo, goldMat);
  spineRidge.castShadow = true;
  lion.add(spineRidge);

  // Sculpted Pectoral Chest & Shoulder Blade (Scapula) musculature
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 12), goldMat);
    pec.scale.set(0.86, 1.24, 0.84);
    pec.position.set(side * 0.084, lBase + 0.51, 0.215);
    pec.castShadow = true;

    const latFlank = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), goldMat);
    latFlank.scale.set(0.68, 1.32, 0.96);
    latFlank.position.set(side * 0.145, lBase + 0.40, 0.06);
    latFlank.rotation.x = -0.62;
    lion.add(pec, latFlank);
  }

  // 4. Lush Sculpted Curved Mane Collar, Cheek Ruff, Chest Bib & Shoulder Cape (bell-free royal chest)
  const maneCollarGeo = createFelineLoftGeometry(
    [
      { pos: new THREE.Vector3(0, lBase + 0.62, 0.16), rx: 0.210, ry: 0.175 },
      { pos: new THREE.Vector3(0, lBase + 0.72, 0.22), rx: 0.208, ry: 0.188 },
      { pos: new THREE.Vector3(0, lBase + 0.80, 0.27), rx: 0.178, ry: 0.168 },
    ],
    22,
    true,
  );
  const maneCollar = new THREE.Mesh(maneCollarGeo, goldMat);
  maneCollar.castShadow = true;
  lion.add(maneCollar);

  const lockGeo = getCurvedManeLockGeo();

  // Tier 1: Cheek & Crown Framing Curved Locks
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const isUnderChin = Math.cos(a) < -0.58;
    const lock = new THREE.Mesh(lockGeo, i % 4 === 0 ? bronzeMat : goldMat);
    lock.scale.set(isUnderChin ? 0.78 : 0.92, isUnderChin ? 0.75 : 0.92, isUnderChin ? 0.72 : 0.96);
    lock.position.set(
      Math.sin(a) * (isUnderChin ? 0.125 : 0.168),
      lBase + 0.78 + Math.cos(a) * (isUnderChin ? 0.135 : 0.158),
      0.275 - Math.abs(Math.sin(a)) * 0.025,
    );
    lock.lookAt(
      Math.sin(a) * 0.30,
      lBase + 0.70 + Math.cos(a) * 0.22,
      -0.12,
    );
    lock.castShadow = true;
    lion.add(lock);
  }

  // Tier 2: Sweeping Shoulder & Dorsal Nape Cape Locks hugging the upper back
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * 0.76 + (i / 13) * Math.PI * 1.52;
    const capeLock = new THREE.Mesh(lockGeo, i % 3 === 0 ? bronzeMat : goldMat);
    capeLock.scale.set(1.04, 0.95, 1.18);
    capeLock.position.set(
      Math.sin(a) * 0.185,
      lBase + 0.69 + Math.cos(a) * 0.135,
      0.16 - Math.cos(a) * 0.045,
    );
    capeLock.lookAt(
      Math.sin(a) * 0.21,
      lBase + 0.45 + Math.cos(a) * 0.04,
      -0.16,
    );
    capeLock.castShadow = true;
    lion.add(capeLock);
  }

  // Tier 3: Thick V-shaped Chest & Throat Bib Locks cascading cleanly down the sternum
  for (let b = -3; b <= 3; b++) {
    const chestLock = new THREE.Mesh(lockGeo, Math.abs(b) % 2 === 1 ? bronzeMat : goldMat);
    const ab = Math.abs(b);
    chestLock.scale.set(0.84 - ab * 0.06, 0.80, 0.84 - ab * 0.08);
    chestLock.position.set(b * 0.045, lBase + 0.635 - ab * 0.016, 0.325 - ab * 0.018);
    chestLock.lookAt(b * 0.055, lBase + 0.42, 0.24);
    chestLock.castShadow = true;
    lion.add(chestLock);
  }

  const crownCrest = new THREE.Mesh(lockGeo, goldMat);
  crownCrest.scale.set(0.98, 0.78, 0.95);
  crownCrest.position.set(0, lBase + 0.92, 0.28);
  crownCrest.lookAt(0, lBase + 0.88, -0.05);
  lion.add(crownCrest);

  // 5. Regal Chiseled Lion Head, Snout, Roaring Mouth & Inlaid Eyes
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.168, 22, 16), goldMat);
  cranium.scale.set(0.96, 0.94, 1.04);
  cranium.position.set(0, lBase + 0.785, 0.305);
  cranium.castShadow = true;

  const browBridge = new THREE.Mesh(new THREE.SphereGeometry(0.148, 18, 14), goldMat);
  browBridge.scale.set(1.06, 0.72, 0.96);
  browBridge.position.set(0, lBase + 0.815, 0.345);

  const snoutBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.14, 8, 14), goldMat);
  snoutBridge.rotation.x = Math.PI / 2 + 0.18;
  snoutBridge.scale.set(1.10, 0.86, 1.0);
  snoutBridge.position.set(0, lBase + 0.748, 0.44);

  for (const side of [-1, 1]) {
    const cheekBone = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), goldMat);
    cheekBone.scale.set(0.95, 0.85, 1.15);
    cheekBone.position.set(side * 0.10, lBase + 0.736, 0.37);
    const whiskerPad = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 12), goldMat);
    whiskerPad.scale.set(0.98, 0.86, 1.24);
    whiskerPad.position.set(side * 0.064, lBase + 0.704, 0.455);
    lion.add(cheekBone, whiskerPad);
  }

  const nosePad = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), bronzeMat);
  nosePad.scale.set(1.18, 0.75, 0.92);
  nosePad.position.set(0, lBase + 0.738, 0.535);

  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 10), darkInlayMat);
  mouthCavity.scale.set(1.08, 0.70, 1.15);
  mouthCavity.position.set(0, lBase + 0.654, 0.445);

  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.062, 6, 10), bronzeMat);
  tongue.rotation.x = Math.PI / 2 + 0.36;
  tongue.scale.set(1.15, 0.55, 1.0);
  tongue.position.set(0, lBase + 0.635, 0.466);

  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 8, 12), goldMat);
  lowerJaw.rotation.x = Math.PI / 2 + 0.22;
  lowerJaw.scale.set(1.15, 0.64, 1.0);
  lowerJaw.position.set(0, lBase + 0.614, 0.435);

  const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), bronzeMat);
  chinBeard.scale.set(0.92, 1.28, 1.05);
  chinBeard.position.set(0, lBase + 0.584, 0.43);

  const fangGeo = new THREE.ConeGeometry(0.010, 0.036, 10);
  for (const side of [-1, 1]) {
    const upperFang = new THREE.Mesh(fangGeo, pedestalMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(side * 0.044, lBase + 0.665, 0.490);
    const lowerFang = new THREE.Mesh(fangGeo, pedestalMat);
    lowerFang.position.set(side * 0.037, lBase + 0.640, 0.482);
    lion.add(upperFang, lowerFang);
  }
  lion.add(cranium, browBridge, snoutBridge, nosePad, mouthCavity, tongue, lowerJaw, chinBeard);

  // 6. Expressive Eyes, Ears, Smooth Curve-Sampled Forelegs & Anatomically Folded Hindquarters
  for (const side of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), goldMat);
    earOuter.scale.set(0.88, 1.15, 0.58);
    earOuter.position.set(side * 0.136, lBase + 0.905, 0.278);
    earOuter.rotation.z = -side * 0.36;
    earOuter.rotation.y = side * 0.25;
    const earHollow = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), bronzeMat);
    earHollow.scale.set(0.82, 1.05, 0.38);
    earHollow.position.set(side * 0.136, lBase + 0.902, 0.294);
    earHollow.rotation.z = -side * 0.36;

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.068, 6, 10), goldMat);
    brow.rotation.z = Math.PI / 2 - side * 0.24;
    brow.position.set(side * 0.072, lBase + 0.815, 0.448);
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), bronzeMat);
    eyeSocket.scale.set(1.25, 0.82, 0.72);
    eyeSocket.position.set(side * 0.073, lBase + 0.790, 0.446);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), darkInlayMat);
    pupil.position.set(side * 0.073, lBase + 0.789, 0.458);

    // Smooth curve-sampled Muscular Foreleg (scapula -> triceps -> elbow -> forearm -> wrist -> paw)
    const foreLegStations = sampleCurveStations(
      [
        new THREE.Vector3(side * 0.155, lBase + 0.52, 0.16),
        new THREE.Vector3(side * 0.180, lBase + 0.36, 0.15),
        new THREE.Vector3(side * 0.174, lBase + 0.20, 0.225),
        new THREE.Vector3(side * 0.168, lBase + 0.065, 0.295),
        new THREE.Vector3(side * 0.168, lBase + 0.032, 0.355),
      ],
      [
        [0.090, 0.105],
        [0.074, 0.080],
        [0.056, 0.058],
        [0.044, 0.044],
        [0.062, 0.034],
      ],
      18,
      0.55,
    );
    const foreLeg = new THREE.Mesh(createFelineLoftGeometry(foreLegStations, 18, true), goldMat);
    foreLeg.castShadow = true;

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), goldMat);
    pawPad.scale.set(0.98, 0.50, 1.25);
    pawPad.position.set(side * 0.168, lBase + 0.032, 0.365);
    for (let t = -1.5; t <= 1.5; t += 1) {
      const tx = side * 0.168 + t * 0.029;
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.040, 6, 8), goldMat);
      toe.rotation.x = Math.PI / 2 - 0.10;
      toe.position.set(tx, lBase + 0.026, 0.432);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.028, 8), bronzeMat);
      claw.rotation.x = Math.PI / 2 + 0.18;
      claw.position.set(tx, lBase + 0.018, 0.468);
      lion.add(toe, claw);
    }

    // Smooth curve-sampled Seated Hindquarters (pelvis -> rounded thigh -> knee -> calf -> grounded hock -> paw)
    const hindLegStations = sampleCurveStations(
      [
        new THREE.Vector3(side * 0.112, lBase + 0.15, -0.26),
        new THREE.Vector3(side * 0.158, lBase + 0.21, -0.13),
        new THREE.Vector3(side * 0.168, lBase + 0.19, -0.04),
        new THREE.Vector3(side * 0.166, lBase + 0.10, -0.15),
        new THREE.Vector3(side * 0.166, lBase + 0.052, -0.235),
        new THREE.Vector3(side * 0.170, lBase + 0.036, -0.145),
        new THREE.Vector3(side * 0.172, lBase + 0.030, -0.032),
      ],
      [
        [0.092, 0.098],
        [0.082, 0.092],
        [0.064, 0.072],
        [0.052, 0.056],
        [0.044, 0.044],
        [0.042, 0.034],
        [0.054, 0.032],
      ],
      22,
      0.55,
    );
    const hindLeg = new THREE.Mesh(createFelineLoftGeometry(hindLegStations, 18, true), goldMat);
    hindLeg.castShadow = true;

    const rearPaw = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), goldMat);
    rearPaw.scale.set(0.92, 0.48, 1.26);
    rearPaw.position.set(side * 0.172, lBase + 0.028, 0.005);
    for (let t = -1.5; t <= 1.5; t += 1) {
      const rx = side * 0.172 + t * 0.022;
      const rToe = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.028, 4, 6), goldMat);
      rToe.rotation.x = Math.PI / 2 - 0.08;
      rToe.position.set(rx, lBase + 0.022, 0.060);
      const rClaw = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.020, 6), bronzeMat);
      rClaw.rotation.x = Math.PI / 2 + 0.16;
      rClaw.position.set(rx, lBase + 0.015, 0.086);
      lion.add(rToe, rClaw);
    }

    lion.add(
      earOuter,
      earHollow,
      brow,
      eyeSocket,
      pupil,
      foreLeg,
      pawPad,
      hindLeg,
      rearPaw,
    );
  }

  // 7. Smooth 28-Segment CatmullRom Sinuous Lion Tail Sweeping Cleanly Clear of Right Thigh + Aligned Fur Tuft
  const tailCtrlPts = [
    new THREE.Vector3(0.0, lBase + 0.145, -0.31),
    new THREE.Vector3(0.055, lBase + 0.070, -0.42),
    new THREE.Vector3(0.185, lBase + 0.048, -0.43),
    new THREE.Vector3(0.285, lBase + 0.065, -0.34),
    new THREE.Vector3(0.305, lBase + 0.145, -0.22),
    new THREE.Vector3(0.285, lBase + 0.265, -0.14),
    new THREE.Vector3(0.245, lBase + 0.370, -0.11),
    new THREE.Vector3(0.212, lBase + 0.425, -0.155),
  ];
  const tailStations = sampleCurveStations(
    tailCtrlPts,
    [
      [0.042, 0.040],
      [0.032, 0.032],
      [0.026, 0.026],
      [0.024, 0.024],
      [0.021, 0.021],
      [0.018, 0.018],
      [0.016, 0.016],
      [0.014, 0.014],
    ],
    28,
  );
  const tail = new THREE.Mesh(createFelineLoftGeometry(tailStations, 16, true), goldMat);
  tail.castShadow = true;

  // Sculpted teardrop lion tail tuft aligned cleanly along tail's final tangent
  const tailCurve = new THREE.CatmullRomCurve3(tailCtrlPts);
  const tipPos = tailCurve.getPoint(1);
  const tipDir = tailCurve.getTangent(1).normalize();
  const tuftPts = [
    tipPos.clone().addScaledVector(tipDir, -0.01),
    tipPos.clone().addScaledVector(tipDir, 0.045),
    tipPos.clone().addScaledVector(tipDir, 0.095),
    tipPos.clone().addScaledVector(tipDir, 0.135),
    tipPos.clone().addScaledVector(tipDir, 0.160),
  ];
  const tuftCoreGeo = createFelineLoftGeometry(
    [
      { pos: tuftPts[0], rx: 0.015, ry: 0.015 },
      { pos: tuftPts[1], rx: 0.034, ry: 0.034 },
      { pos: tuftPts[2], rx: 0.028, ry: 0.028 },
      { pos: tuftPts[3], rx: 0.014, ry: 0.014 },
      { pos: tuftPts[4], rx: 0.004, ry: 0.004 },
    ],
    14,
    true,
  );
  const tailTuftCore = new THREE.Mesh(tuftCoreGeo, bronzeMat);
  tailTuftCore.castShadow = true;
  lion.add(tail, tailTuftCore);

  // Align feathered tuft locks radially around tipDir
  const tmpUp = Math.abs(tipDir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const tuftU = new THREE.Vector3().crossVectors(tipDir, tmpUp).normalize();
  const tuftV = new THREE.Vector3().crossVectors(tipDir, tuftU).normalize();
  for (let i = 0; i < 6; i++) {
    const ta = (i / 6) * Math.PI * 2;
    const radialOffset = new THREE.Vector3()
      .addScaledVector(tuftU, Math.cos(ta))
      .addScaledVector(tuftV, Math.sin(ta));
    const tLock = new THREE.Mesh(lockGeo, i % 2 === 0 ? bronzeMat : goldMat);
    tLock.scale.set(0.30, 0.30, 0.38);
    tLock.position.copy(tuftPts[1]).addScaledVector(radialOffset, 0.016);
    const lookTarget = tuftPts[4].clone().addScaledVector(radialOffset, 0.018);
    tLock.lookAt(lookTarget);
    lion.add(tLock);
  }

  return lion;
}

let cachedLanternMicaGlassMat: THREE.MeshPhysicalMaterial | null = null;
function getLanternMicaGlassMat(): THREE.MeshPhysicalMaterial {
  if (cachedLanternMicaGlassMat) return cachedLanternMicaGlassMat;
  cachedLanternMicaGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd28a,
    roughness: 0.24,
    metalness: 0.02,
    transparent: true,
    opacity: 0.28,
    emissive: 0xff7e18,
    emissiveIntensity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return cachedLanternMicaGlassMat;
}

/**
 * Builds a complete, grounded Hanging Brass Akashdeep Pagoda Lantern
 * (chain links, scalloped brass pagoda roof, 4 solid curved brass cage bars joining roof to lower ring,
 * turned drop finial, translucent amber glass cylinder, ghee burner cup, and animated volumetric fire).
 */
export function createHangingBrassAkashdeep(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  _flameMat: THREE.Material,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  // Ceiling mount hook & articulated chain links (y = 0..-0.24)
  const ceilingPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 12), bronzeMat);
  ceilingPlate.position.y = -0.015;
  g.add(ceilingPlate);
  for (let l = 0; l < 4; l++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 12), bronzeMat);
    link.position.y = -0.055 - l * 0.044;
    if (l % 2 === 1) link.rotation.y = Math.PI / 2;
    g.add(link);
  }

  // Tiered brass pagoda canopy (y = -0.23..-0.40)
  const canopyRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.010, 8, 16), goldMat);
  canopyRing.position.y = -0.24;
  const canopyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, -0.04),
    new THREE.Vector2(0.15, -0.10),
    new THREE.Vector2(0.22, -0.145),
    new THREE.Vector2(0.20, -0.16),
    new THREE.Vector2(0.14, -0.14),
    new THREE.Vector2(0.0, -0.14),
  ];
  const canopy = new THREE.Mesh(new THREE.LatheGeometry(canopyPts, 16), goldMat);
  canopy.position.y = -0.24;
  canopy.castShadow = true;
  g.add(canopyRing, canopy);

  // Lower guard ring + bottom brass oil bowl tray + turned drop finial (solidly joined by 4 vertical ribs!)
  const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.015, 10, 24), bronzeMat);
  guardRing.rotation.x = Math.PI / 2;
  guardRing.position.y = -0.64;

  const oilTrayPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.06),
    new THREE.Vector2(0.045, -0.03),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.155, 0.015),
    new THREE.Vector2(0.145, 0.032),
    new THREE.Vector2(0.075, 0.025),
    new THREE.Vector2(0.0, 0.015),
  ];
  const oilTray = new THREE.Mesh(new THREE.LatheGeometry(oilTrayPts, 20), bronzeMat);
  oilTray.position.y = -0.645;
  const dropFinial = new THREE.Mesh(getDetailedParterreFinialGeo(), goldMat);
  dropFinial.rotation.x = Math.PI;
  dropFinial.scale.set(0.46, 0.56, 0.46);
  dropFinial.position.y = -0.70;
  g.add(guardRing, oilTray, dropFinial);

  // 4 Solid brass cage struts joining canopy rim directly to lower guard ring
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.195, -0.385, Math.sin(a) * 0.195),
      new THREE.Vector3(Math.cos(a) * 0.185, -0.51, Math.sin(a) * 0.185),
      new THREE.Vector3(Math.cos(a) * 0.165, -0.64, Math.sin(a) * 0.165),
    ]);
    const strut = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 8, 0.010, 8, false), bronzeMat);
    g.add(strut);
  }

  // Translucent amber glass cylinder + inner animated ghee diyo flame
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.125, 0.24, 16, 1, true),
    getLanternMicaGlassMat(),
  );
  glass.position.y = -0.51;
  glass.userData.noMerge = true;

  const burner = createRealisticDiyoFireRig({
    flameRadius: 0.028,
    flameHeight: 0.125,
    includeGheeBowlRadius: 0.068,
    haloScale: 0.9,
  });
  burner.position.y = -0.625;
  g.add(glass, burner);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a realistic turned cast-iron & glazed brass Chowk heritage lantern post
 * (bottom tray, oil burner cup, frosted amber glass enclosure, full-height mullions, roof & finial).
 */
export function createDetailedChowkLanternPost(
  plinthStoneMat: THREE.Material,
  darkBronzeMat: THREE.Material,
  goldMat: THREE.Material,
  tealMat: THREE.Material,
  _flameMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), plinthStoneMat);
  plinth.position.y = 0.08;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthUpper = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.54), plinthStoneMat);
  plinthUpper.position.y = 0.25;
  plinthUpper.castShadow = true;
  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.58), tealMat);
  plinthCap.position.y = 0.35;

  // 24-segment baluster-turned cast-iron post
  const postPts: THREE.Vector2[] = [
    new THREE.Vector2(0.22, 0.37),
    new THREE.Vector2(0.18, 0.50),
    new THREE.Vector2(0.11, 0.66),
    new THREE.Vector2(0.14, 0.80),
    new THREE.Vector2(0.095, 1.0),
    new THREE.Vector2(0.085, 2.4),
    new THREE.Vector2(0.115, 2.65),
    new THREE.Vector2(0.075, 2.95),
    new THREE.Vector2(0.07, 3.65),
    new THREE.Vector2(0.19, 3.74),
  ];
  const post = new THREE.Mesh(weldLatheSeamNormals(new THREE.LatheGeometry(postPts, 28), 28), darkBronzeMat);
  post.castShadow = true;
  g.add(plinth, plinthUpper, plinthCap, post);

  // Brass collar rings along column
  for (const [ry, rr] of [
    [0.80, 0.145],
    [2.65, 0.12],
    [3.74, 0.215],
    [4.24, 0.225],
  ] as Array<[number, number]>) {
    const c = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.015, 10, 24), goldMat);
    c.rotation.x = Math.PI / 2;
    c.position.y = ry;
    g.add(c);
  }

  // Hexagonal glazed brass lantern cage (bottom tray, oil cup, translucent mica glass, 6 mullions, roof & Gajur)
  const cageBaseY = 3.74;
  const cageH = 0.50;
  const cageR = 0.215;

  const baseTray = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.17, 0.05, 6), goldMat);
  baseTray.position.y = cageBaseY + 0.02;
  const diyoCup = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.055, 0.065, 16), goldMat);
  diyoCup.position.y = cageBaseY + 0.075;
  const glassPane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.185, cageH - 0.04, 6, 1, true),
    getLanternMicaGlassMat(),
  );
  glassPane.position.y = cageBaseY + cageH * 0.5;
  glassPane.userData.noMerge = true;
  g.add(baseTray, diyoCup, glassPane);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, cageH, 8), goldMat);
    mullion.position.set(Math.sin(a) * cageR, cageBaseY + cageH * 0.5, Math.cos(a) * cageR);
    g.add(mullion);
  }

  const warmMantle = createRealisticDiyoFireRig({
    flameRadius: 0.032,
    flameHeight: 0.155,
    includeGheeBowlRadius: 0.068,
    haloScale: 0.95,
  });
  warmMantle.position.y = cageBaseY + 0.105;
  g.add(warmMantle);

  const lanternRoofPts: THREE.Vector2[] = [
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.12, 0.18),
    new THREE.Vector2(0.04, 0.24),
  ];
  const capRoof = new THREE.Mesh(weldLatheSeamNormals(new THREE.LatheGeometry(lanternRoofPts, 24), 24), tealMat);
  capRoof.position.y = cageBaseY + cageH - 0.01;
  const finial = new THREE.Mesh(getDetailedGajurKalashGeo(), goldMat);
  finial.scale.setScalar(0.14);
  finial.position.y = cageBaseY + cageH + 0.22;
  g.add(capRoof, finial);

  return g;
}

/**
 * Towering Carved Stone & Brass Chowk Deepastambha / Garuda Stambha Column (~5.0m tall)
 * resting on an authentic Nepali Ratha carved stone pedestal with recessed Devakoshtha niches,
 * corner pilasters, stepped Kapota moldings, and 16-petal bronze Padma-Pitha.
 */
export function createChowkMonumentalDeepastambha(
  plinthStoneMat: THREE.Material,
  marbleMat: THREE.Material,
  tealMat: THREE.Material,
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  flameMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Multi-tiered carved Bhita stone pedestal
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.18, 1.54), plinthStoneMat);
  base1.position.y = 0.09;
  base1.castShadow = true;
  base1.receiveShadow = true;

  const baseMold = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 1.38), marbleMat);
  baseMold.position.y = 0.225;
  baseMold.castShadow = true;

  const neckBand = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.055, 1.24), tealMat);
  neckBand.position.y = 0.295;

  // Jangha carved shaft with 4 corner stone pilasters & 4 recessed Devakoshtha arch niches
  const jangha = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.50, 1.12), marbleMat);
  jangha.position.y = 0.57;
  jangha.castShadow = true;

  const cornerPilGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.52, 8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pil = new THREE.Mesh(cornerPilGeo, plinthStoneMat);
      pil.position.set(sx * 0.53, 0.57, sz * 0.53);
      g.add(pil);
    }
  }

  const nicheArchGeo = createCuspedArchSpandrelGeo(0.74, 0.38, 0.46, 0.30, 0.06);
  const nicheRosetteGeo = new THREE.TorusGeometry(0.065, 0.016, 8, 20);
  const nicheKalashGeo = getDetailedGajurKalashGeo();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const nGroup = new THREE.Group();
    nGroup.rotation.y = a;
    nGroup.position.set(Math.sin(a) * 0.565, 0.57, Math.cos(a) * 0.565);

    const nBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.03), tealMat);
    nBack.position.z = -0.005;
    const nArch = new THREE.Mesh(nicheArchGeo, marbleMat);
    nArch.position.set(0, -0.18, 0.015);
    const nSill = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.048, 0.085), marbleMat);
    nSill.position.set(0, -0.20, 0.028);
    const nRosette = new THREE.Mesh(nicheRosetteGeo, goldMat);
    nRosette.position.set(0, -0.02, 0.016);
    const nKalash = new THREE.Mesh(nicheKalashGeo, goldMat);
    nKalash.scale.setScalar(0.11);
    nKalash.position.set(0, -0.175, 0.035);
    nGroup.add(nBack, nArch, nSill, nRosette, nKalash);
    g.add(nGroup);
  }

  // Stepped overhanging Kapota cornice + octagonal carved stone seat (strictly inside square inlay -> zero corner clipping!)
  const kapota = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.08, 1.44), marbleMat);
  kapota.position.y = 0.86;
  const kapotaInlay = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.045, 1.36), tealMat);
  kapotaInlay.position.y = 0.9225;
  const seatCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.67, 0.075, 8), plinthStoneMat);
  seatCap.rotation.y = Math.PI / 8;
  seatCap.position.y = 0.9825;

  // 32-segment bronze Padma-Pitha ring cradling the Deepastambha foot flush
  const padmaSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.64, 0.055, 32), bronzeMat);
  padmaSeat.position.y = 1.0475;
  const stambha = createDetailedDeepastambha(goldMat, bronzeMat, flameMat, 1.72);
  stambha.position.y = 1.075;

  g.add(base1, baseMold, neckBand, jangha, kapota, kapotaInlay, seatCap, padmaSeat, stambha);
  return g;
}

export interface ChowkHitiFountainOptions {
  animatedNodes?: THREE.Object3D[];
  terracottaMat?: THREE.Material;
  flameMat?: THREE.Material;
}

function createHitiSeamlessLatheGeo(
  pts: THREE.Vector2[],
  radialSegs: number,
  uTiles: number,
  vScale: number,
): THREE.LatheGeometry {
  const geo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, radialSegs), radialSegs);
  const uv = geo.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uTiles, uv.getY(i) * vScale);
    }
    uv.needsUpdate = true;
    geo.setAttribute('uv1', uv.clone());
  }
  return geo;
}

function createHitiAnnularWaterGeo(
  innerRadius: number,
  outerRadius: number,
  radialSegs: number,
  angularSegs: number,
): THREE.BufferGeometry {
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r <= radialSegs; r++) {
    const rad = THREE.MathUtils.lerp(innerRadius, outerRadius, r / radialSegs);
    for (let s = 0; s <= angularSegs; s++) {
      const a = (s / angularSegs) * Math.PI * 2;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      pos.push(x, 0, z);
      norm.push(0, 1, 0);
      uv.push(0.5 + x / (outerRadius * 2), 0.5 + z / (outerRadius * 2));
    }
  }
  const stride = angularSegs + 1;
  for (let r = 0; r < radialSegs; r++) {
    const row0 = r * stride;
    const row1 = (r + 1) * stride;
    for (let s = 0; s < angularSegs; s++) {
      const a = row0 + s;
      const b = row0 + s + 1;
      const c = row1 + s;
      const d = row1 + s + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

function createHitiTaperedStreamGeo(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegs: number,
  radialSegs: number,
  rStart: number,
  rMid: number,
  rEnd: number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const P = new THREE.Vector3();
  const Nvec = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r =
      t < 0.5
        ? THREE.MathUtils.lerp(rStart, rMid, THREE.MathUtils.smoothstep(t * 2, 0, 1))
        : THREE.MathUtils.lerp(rMid, rEnd, THREE.MathUtils.smoothstep((t - 0.5) * 2, 0, 1));

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      Nvec.set(
        cosT * N.x + sinT * B.x,
        cosT * N.y + sinT * B.y,
        cosT * N.z + sinT * B.z,
      ).normalize();
      pos.push(P.x + r * Nvec.x, P.y + r * Nvec.y, P.z + r * Nvec.z);
      norm.push(Nvec.x, Nvec.y, Nvec.z);
      uv.push(t, v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      idx.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

function createHitiSpoonPetalGeo(
  width = 0.068,
  length = 0.132,
  cupDepth = 0.022,
): THREE.BufferGeometry {
  const uSegs = 8;
  const vSegs = 10;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const widthEnv = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.94 + 0.12);
    const halfW = width * 0.5 * widthEnv;
    const y = Math.pow(v, 1.06) * length;
    const spoonCurl = Math.sin(v * Math.PI) * cupDepth * 0.58 + Math.pow(v, 2.2) * cupDepth * 0.25;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = u * 2 - 1;
      const x = s * halfW;
      const dish = (1 - s * s) * Math.sin(v * Math.PI) * cupDepth;
      const vein = Math.exp(-s * s * 16) * 0.0026 * Math.sin(v * Math.PI);
      const microFlute = Math.cos(s * Math.PI * 2.5) * 0.0009 * Math.sin(v * Math.PI);
      const z = dish + spoonCurl - vein + microFlute;
      pos.push(x, y, z);
      uv.push(u, v);
    }
  }
  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu + 1;
      const d = (iv + 1) * stride + iu;
      idx.push(a, b, c, a, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function createHitiLilyPadGeo(radius = 0.19, segs = 48): THREE.BufferGeometry {
  const notchGap = 0.30;
  // Slightly sunken central petiole dimple where underwater stem joins
  const pos: number[] = [0, -0.0015, 0];
  const uv: number[] = [0.5, 0.5];
  const idx: number[] = [];

  const ringRadii = [0.24, 0.56, 0.84, 0.96, 1.0];
  const ringY = [0.0004, 0.0012, 0.0028, 0.0075, 0.0115];

  for (let ring = 0; ring < ringRadii.length; ring++) {
    const r = radius * ringRadii[ring];
    for (let i = 0; i <= segs; i++) {
      const tAng = i / segs;
      const a = notchGap * 0.5 + tAng * (Math.PI * 2 - notchGap);
      // Soft rounded cleft shoulders near sinus edges (tAng -> 0 or 1)
      const edgeProx = Math.min(tAng, 1 - tAng);
      const sinusPinch = ring >= 2 ? Math.max(0, 1 - edgeProx * 11) * radius * 0.045 : 0;
      const edgeRipple =
        ring >= 2
          ? (Math.sin(a * 7.0) * 0.018 + Math.cos(a * 5.0) * 0.012) * radius * (ring / 4)
          : Math.sin(a * 4.0) * 0.004 * radius;
      const yWave = ring >= 2 ? (Math.cos(a * 6.0) * 0.0032 + Math.sin(a * 9.0) * 0.0016) * (ring / 4) : 0;
      const effR = Math.max(radius * 0.08, r + edgeRipple - sinusPinch);
      const x = Math.cos(a) * effR;
      const z = Math.sin(a) * effR;
      pos.push(x, ringY[ring] + yWave, z);
      uv.push(0.5 + x / (radius * 2.06), 0.5 + z / (radius * 2.06));
    }
  }
  const stride = segs + 1;
  for (let i = 0; i < segs; i++) {
    idx.push(0, 1 + i + 1, 1 + i);
  }
  for (let ring = 0; ring < ringRadii.length - 1; ring++) {
    const r0 = 1 + ring * stride;
    const r1 = 1 + (ring + 1) * stride;
    for (let i = 0; i < segs; i++) {
      const a = r0 + i;
      const b = r0 + i + 1;
      const c = r1 + i;
      const d = r1 + i + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

let cachedHitiLotusTex: {
  petalMap: THREE.CanvasTexture | null;
  padMap: THREE.CanvasTexture | null;
  padBumpMap: THREE.CanvasTexture | null;
  seedPodMap: THREE.CanvasTexture | null;
} | null = null;
function getHitiLotusTextures(): {
  petalMap: THREE.CanvasTexture | null;
  padMap: THREE.CanvasTexture | null;
  padBumpMap: THREE.CanvasTexture | null;
  seedPodMap: THREE.CanvasTexture | null;
} {
  if (cachedHitiLotusTex) return cachedHitiLotusTex;
  if (typeof document === 'undefined') {
    cachedHitiLotusTex = { petalMap: null, padMap: null, padBumpMap: null, seedPodMap: null };
    return cachedHitiLotusTex;
  }

  // 1. 256x256 Sacred Nelumbo petal texture: creamy ivory claw -> blush rose -> crimson tips & fine veins
  const pc = document.createElement('canvas');
  pc.width = 256;
  pc.height = 256;
  const pCtx = pc.getContext('2d')!;
  const pGrad = pCtx.createLinearGradient(0, 256, 0, 0);
  pGrad.addColorStop(0.0, '#fff7ec');
  pGrad.addColorStop(0.28, '#fde4ea');
  pGrad.addColorStop(0.68, '#f6a8c1');
  pGrad.addColorStop(0.90, '#e36e98');
  pGrad.addColorStop(1.0, '#c84574');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 256, 256);
  pCtx.strokeStyle = 'rgba(186, 48, 94, 0.24)';
  pCtx.lineWidth = 1.6;
  for (let v = -7; v <= 7; v++) {
    pCtx.beginPath();
    pCtx.moveTo(128 + v * 5, 256);
    pCtx.quadraticCurveTo(128 + v * 16, 128, 128 + v * 9, 6);
    pCtx.stroke();
  }
  const petalMap = new THREE.CanvasTexture(pc);
  petalMap.colorSpace = THREE.SRGBColorSpace;

  // 2. 512x512 Botanical emerald lily pad + branched Y-fork veins + sun-blushed rim + bump relief
  const lc = document.createElement('canvas');
  lc.width = 512;
  lc.height = 512;
  const lCtx = lc.getContext('2d')!;
  const lGrad = lCtx.createRadialGradient(256, 256, 10, 256, 256, 252);
  lGrad.addColorStop(0.0, '#84b448');
  lGrad.addColorStop(0.14, '#5e9638');
  lGrad.addColorStop(0.55, '#3b7426');
  lGrad.addColorStop(0.91, '#2b581b');
  lGrad.addColorStop(0.98, '#5a4a24');
  lGrad.addColorStop(1.0, '#4d361d');
  lCtx.fillStyle = lGrad;
  lCtx.fillRect(0, 0, 512, 512);

  // Subtle organic leaf mottling
  for (let m = 0; m < 110; m++) {
    const ang = ((m * 137.5) % 360) * (Math.PI / 180);
    const rr = 30 + ((m * 53) % 205);
    lCtx.fillStyle = m % 2 === 0 ? 'rgba(130, 185, 76, 0.08)' : 'rgba(26, 62, 18, 0.09)';
    lCtx.beginPath();
    lCtx.ellipse(
      256 + Math.cos(ang) * rr,
      256 + Math.sin(ang) * rr,
      14 + (m % 12),
      9 + (m % 8),
      ang,
      0,
      Math.PI * 2,
    );
    lCtx.fill();
  }

  const bc = document.createElement('canvas');
  bc.width = 512;
  bc.height = 512;
  const bCtx = bc.getContext('2d')!;
  bCtx.fillStyle = '#7c7c7c';
  bCtx.fillRect(0, 0, 512, 512);

  // 22 Dichotomously forked primary + secondary veins
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const midR = 148;
    const forkX = 256 + Math.cos(a + 0.05) * midR;
    const forkY = 256 + Math.sin(a + 0.05) * midR;

    lCtx.strokeStyle = 'rgba(164, 214, 102, 0.48)';
    lCtx.lineWidth = 2.6;
    lCtx.beginPath();
    lCtx.moveTo(256, 256);
    lCtx.quadraticCurveTo(256 + Math.cos(a - 0.04) * 78, 256 + Math.sin(a - 0.04) * 78, forkX, forkY);
    lCtx.stroke();

    bCtx.strokeStyle = '#bcbcbc';
    bCtx.lineWidth = 2.8;
    bCtx.beginPath();
    bCtx.moveTo(256, 256);
    bCtx.quadraticCurveTo(256 + Math.cos(a - 0.04) * 78, 256 + Math.sin(a - 0.04) * 78, forkX, forkY);
    bCtx.stroke();

    for (const branchOff of [-0.11, 0.11]) {
      const tipX = 256 + Math.cos(a + branchOff) * 240;
      const tipY = 256 + Math.sin(a + branchOff) * 240;
      lCtx.strokeStyle = 'rgba(148, 198, 92, 0.34)';
      lCtx.lineWidth = 1.4;
      lCtx.beginPath();
      lCtx.moveTo(forkX, forkY);
      lCtx.lineTo(tipX, tipY);
      lCtx.stroke();

      bCtx.strokeStyle = '#a0a0a0';
      bCtx.lineWidth = 1.6;
      bCtx.beginPath();
      bCtx.moveTo(forkX, forkY);
      bCtx.lineTo(tipX, tipY);
      bCtx.stroke();
    }
  }
  // Golden-green central petiole attachment node
  const hubGrad = lCtx.createRadialGradient(256, 256, 1, 256, 256, 16);
  hubGrad.addColorStop(0.0, '#c2d86e');
  hubGrad.addColorStop(1.0, 'rgba(132, 180, 72, 0)');
  lCtx.fillStyle = hubGrad;
  lCtx.beginPath();
  lCtx.arc(256, 256, 16, 0, Math.PI * 2);
  lCtx.fill();

  const padMap = new THREE.CanvasTexture(lc);
  padMap.colorSpace = THREE.SRGBColorSpace;
  const padBumpMap = new THREE.CanvasTexture(bc);

  // 3. 128x128 Golden-Olive Seed Receptacle Texture with recessed alveoli seed dimples
  const sc = document.createElement('canvas');
  sc.width = 128;
  sc.height = 128;
  const sCtx = sc.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  sGrad.addColorStop(0.0, '#e5c14c');
  sGrad.addColorStop(0.65, '#b89428');
  sGrad.addColorStop(1.0, '#7c6b1c');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const rings: Array<[number, number]> = [
    [0, 1],
    [22, 6],
    [43, 12],
  ];
  for (const [rr, cnt] of rings) {
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2;
      const dx = 64 + Math.cos(a) * rr;
      const dy = 64 + Math.sin(a) * rr;
      sCtx.fillStyle = '#4e3f10';
      sCtx.beginPath();
      sCtx.arc(dx, dy, 5.2, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.fillStyle = '#f5dc82';
      sCtx.beginPath();
      sCtx.arc(dx - 0.8, dy - 0.8, 2.4, 0, Math.PI * 2);
      sCtx.fill();
    }
  }
  const seedPodMap = new THREE.CanvasTexture(sc);
  seedPodMap.colorSpace = THREE.SRGBColorSpace;

  cachedHitiLotusTex = { petalMap, padMap, padBumpMap, seedPodMap };
  return cachedHitiLotusTex;
}

function mergeHitiStaticSubtree(root: THREE.Group): void {
  root.updateMatrixWorld(true);
  const buckets = new Map<
    string,
    {
      mat: THREE.Material;
      castShadow: boolean;
      receiveShadow: boolean;
      nonCollidable: boolean;
      geos: THREE.BufferGeometry[];
    }
  >();
  const matIds = new Map<THREE.Material, number>();
  let nextMatId = 1;
  const toRemove: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.userData.noLocalMerge) return;
    if (Array.isArray(mesh.material) || !mesh.material || !mesh.geometry) return;

    const mat = mesh.material;
    let mId = matIds.get(mat);
    if (!mId) {
      mId = nextMatId++;
      matIds.set(mat, mId);
    }
    const nonCol = Boolean(mesh.userData.nonCollidable);
    const key = `${mId}_${mesh.castShadow ? 1 : 0}_${mesh.receiveShadow ? 1 : 0}_${nonCol ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        mat,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        nonCollidable: nonCol,
        geos: [],
      };
      buckets.set(key, bucket);
    }

    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (!g.getAttribute('uv1')) {
      g.setAttribute('uv1', g.getAttribute('uv').clone());
    }
    for (const attrName of Object.keys(g.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv' && attrName !== 'uv1') {
        g.deleteAttribute(attrName);
      }
    }
    g.applyMatrix4(mesh.matrixWorld);
    bucket.geos.push(g);
    toRemove.push(mesh);
  });

  const oldGeos = new Set<THREE.BufferGeometry>();
  for (const m of toRemove) {
    oldGeos.add(m.geometry);
    m.parent?.remove(m);
  }
  oldGeos.forEach((geo) => geo.dispose());

  for (const bucket of buckets.values()) {
    if (bucket.geos.length === 0) continue;
    const merged = mergeGeometries(bucket.geos, false);
    for (const g of bucket.geos) g.dispose();
    if (!merged) continue;
    const mergedMesh = new THREE.Mesh(merged, bucket.mat);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.userData.isMergedBatch = true;
    if (bucket.nonCollidable) mergedMesh.userData.nonCollidable = true;
    root.add(mergedMesh);
  }
}

/**
 * Carved Stone Hiti (Museum-Grade Nepali Tiered Lotus Water Basin & Sculpted 8-Makara Fountain).
 */
export function createChowkHitiFountain(
  marbleMat: THREE.Material,
  plinthStoneMat: THREE.Material,
  tealMat: THREE.Material,
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  waterMat: THREE.Material,
  options: ChowkHitiFountainOptions = {},
): THREE.Group {
  const g = new THREE.Group();
  // Preserve handcrafted seamless cylindrical/lathe UVs without global triplanar box-projection seams
  g.userData.noMerge = true;

  const animatedNodes = options.animatedNodes;
  const terracottaMat =
    options.terracottaMat ??
    new THREE.MeshStandardMaterial({ color: 0xb6593b, roughness: 0.78, metalness: 0.04 });
  const flameMat =
    options.flameMat ??
    new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xe68d1e,
      emissiveIntensity: 2.3,
      roughness: 0.22,
    });

  // -------------------------------------------------------------------------
  // 1. 64-Segment Stepped Granite Apron + 16 Radial Ashlar Expansion Joints
  // -------------------------------------------------------------------------
  const stepProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(2.72, 0.0),
    new THREE.Vector2(2.72, 0.090),
    new THREE.Vector2(2.675, 0.106),
    new THREE.Vector2(2.52, 0.106),
    new THREE.Vector2(2.52, 0.184),
    new THREE.Vector2(2.475, 0.196),
    new THREE.Vector2(2.16, 0.196),
    new THREE.Vector2(2.16, 0.0),
  ];
  const stepApron = new THREE.Mesh(
    createHitiSeamlessLatheGeo(stepProfile, 64, 8, 0.55),
    plinthStoneMat,
  );
  stepApron.castShadow = true;
  stepApron.receiveShadow = true;
  g.add(stepApron);

  const jointStripMat = new THREE.MeshStandardMaterial({
    color: 0x454a4d,
    roughness: 0.86,
    metalness: 0.08,
  });
  const boreDarkMat = new THREE.MeshStandardMaterial({
    color: 0x090e12,
    roughness: 0.88,
    metalness: 0.12,
  });
  for (let ji = 0; ji < 16; ji++) {
    const a = (ji / 16) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);

    const lowerJoint = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.006, 0.18), jointStripMat);
    lowerJoint.position.set(sinA * 2.595, 0.106, cosA * 2.595);
    lowerJoint.rotation.y = a;
    lowerJoint.userData.nonCollidable = true;

    const upperJoint = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.006, 0.16), jointStripMat);
    upperJoint.position.set(sinA * 2.415, 0.196, cosA * 2.415);
    upperJoint.rotation.y = a;
    upperJoint.userData.nonCollidable = true;
    g.add(lowerJoint, upperJoint);

    // 8 cast-bronze corner lotus bollards & drainage weep scuppers on alternating radial lines
    if (ji % 2 === 0) {
      const bollard = new THREE.Group();
      bollard.position.set(sinA * 2.60, 0.106, cosA * 2.60);
      bollard.rotation.y = a;
      const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.050, 0.022, 16), bronzeMat);
      bFoot.position.y = 0.011;
      const bBud = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), goldMat);
      bBud.scale.set(1.0, 1.35, 1.0);
      bBud.position.y = 0.036;
      const grateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 0.042), bronzeMat);
      grateFrame.position.set(0, 0.003, -0.105);
      const grateSlot = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.007, 0.024), boreDarkMat);
      grateSlot.position.set(0, 0.0035, -0.105);
      bollard.add(bFoot, bBud, grateFrame, grateSlot);
      bollard.traverse((c) => {
        c.userData.nonCollidable = true;
      });
      g.add(bollard);
    }
  }

  // -------------------------------------------------------------------------
  // 2. Sculpted 64-Seg Makrana Marble Basin Drum + Mithila Arches + Teal Bullnose
  // -------------------------------------------------------------------------
  const basinWallProfile: THREE.Vector2[] = [
    new THREE.Vector2(2.385, 0.194),
    new THREE.Vector2(2.385, 0.242),
    new THREE.Vector2(2.325, 0.275),
    new THREE.Vector2(2.260, 0.285),
    new THREE.Vector2(2.260, 0.545),
    new THREE.Vector2(2.298, 0.562),
    new THREE.Vector2(2.270, 0.580),
    new THREE.Vector2(2.345, 0.625),
    new THREE.Vector2(2.345, 0.642),
    new THREE.Vector2(2.128, 0.642),
    new THREE.Vector2(2.128, 0.212),
    new THREE.Vector2(2.200, 0.194),
    new THREE.Vector2(2.385, 0.194),
  ];
  const outerWall = new THREE.Mesh(
    createHitiSeamlessLatheGeo(basinWallProfile, 64, 8, 0.90),
    marbleMat,
  );
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  g.add(outerWall);

  // Continuous bronze astragal bead-and-reel ring on upper cornice waist
  const waistBrassRing = new THREE.Mesh(new THREE.TorusGeometry(2.295, 0.011, 10, 64), bronzeMat);
  waistBrassRing.rotation.x = Math.PI / 2;
  waistBrassRing.position.y = 0.562;
  waistBrassRing.userData.nonCollidable = true;
  g.add(waistBrassRing);
  const waistBeadGeo = new THREE.SphereGeometry(0.012, 8, 6);
  for (let bi = 0; bi < 48; bi++) {
    const ba = (bi / 48) * Math.PI * 2;
    const bead = new THREE.Mesh(waistBeadGeo, goldMat);
    bead.position.set(Math.sin(ba) * 2.304, 0.562, Math.cos(ba) * 2.304);
    bead.userData.nonCollidable = true;
    g.add(bead);
  }

  // 16 Carved Marble Pilasters + Recessed Mithila Cusped-Arch Dado Panels + Cast-Bronze Rosettes
  for (let pi = 0; pi < 16; pi++) {
    const pa = (pi / 16) * Math.PI * 2;
    const pilaster = new THREE.Group();
    pilaster.position.set(Math.sin(pa) * 2.275, 0.415, Math.cos(pa) * 2.275);
    pilaster.rotation.y = pa;

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.255, 0.040), marbleMat);
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.026, 0.052), tealMat);
    pBase.position.y = -0.118;
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.024, 0.052), tealMat);
    pCap.position.y = 0.118;
    const pBead = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.020, 0.048), goldMat);
    pBead.position.y = 0.0;
    pilaster.add(shaft, pBase, pCap, pBead);
    pilaster.traverse((c) => {
      c.userData.nonCollidable = true;
      c.castShadow = true;
    });
    g.add(pilaster);

    // Mid-bay Mithila arch panel & bronze lotus rosette
    const ma = ((pi + 0.5) / 16) * Math.PI * 2;
    const bay = new THREE.Group();
    bay.position.set(Math.sin(ma) * 2.256, 0.415, Math.cos(ma) * 2.256);
    bay.rotation.y = ma;

    const panelBg = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.205, 0.018),
      pi % 2 === 0 ? terracottaMat : tealMat,
    );
    const topLintel = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.020, 0.028), marbleMat);
    topLintel.position.y = 0.105;
    const botSill = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.018, 0.028), marbleMat);
    botSill.position.y = -0.105;

    // Cusped Mithila arch molding framing the center rosette
    const archCrown = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.012, 8, 16, Math.PI),
      marbleMat,
    );
    archCrown.position.set(0, 0.01, 0.012);
    const rosetteDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.018, 16), bronzeMat);
    rosetteDisc.rotation.x = Math.PI / 2;
    rosetteDisc.position.z = 0.013;
    const rosetteBoss = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), goldMat);
    rosetteBoss.scale.set(1, 1, 0.55);
    rosetteBoss.position.z = 0.022;
    const rosetteRim = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.008, 8, 20), goldMat);
    rosetteRim.position.z = 0.019;

    bay.add(panelBg, topLintel, botSill, archCrown, rosetteDisc, rosetteBoss, rosetteRim);
    bay.traverse((c) => {
      c.userData.nonCollidable = true;
    });
    g.add(bay);
  }

  // Overhanging Dark-Teal Carved Bullnose Coping Lip (64-seg seamless LatheGeometry)
  const copingProfile: THREE.Vector2[] = [
    new THREE.Vector2(2.128, 0.638),
    new THREE.Vector2(2.352, 0.638),
    new THREE.Vector2(2.405, 0.665),
    new THREE.Vector2(2.416, 0.695),
    new THREE.Vector2(2.402, 0.724),
    new THREE.Vector2(2.368, 0.742),
    new THREE.Vector2(2.122, 0.742),
    new THREE.Vector2(2.092, 0.722),
    new THREE.Vector2(2.088, 0.690),
    new THREE.Vector2(2.124, 0.660),
    new THREE.Vector2(2.128, 0.638),
  ];
  const lipRing = new THREE.Mesh(
    createHitiSeamlessLatheGeo(copingProfile, 64, 8, 0.52),
    tealMat,
  );
  lipRing.castShadow = true;
  lipRing.receiveShadow = true;
  g.add(lipRing);

  // Concentric brass coping inlay rings + 16 carved brass lotus studs on top ledge
  for (const ringR of [2.138, 2.358]) {
    const copingBrass = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.0085, 8, 64), goldMat);
    copingBrass.rotation.x = Math.PI / 2;
    copingBrass.position.y = 0.742;
    copingBrass.userData.nonCollidable = true;
    g.add(copingBrass);
  }
  const copingStudGeo = new THREE.CylinderGeometry(0.020, 0.028, 0.012, 12);
  for (let si = 0; si < 16; si++) {
    const sa = (si / 16) * Math.PI * 2;
    const stud = new THREE.Mesh(copingStudGeo, bronzeMat);
    stud.position.set(Math.sin(sa) * 2.248, 0.746, Math.cos(sa) * 2.248);
    stud.userData.nonCollidable = true;
    g.add(stud);
  }

  // Authentic Wet Capillary Stone Band along interior marble waterline (y = 0.55..0.65m)
  const wetBandMat = new THREE.MeshPhysicalMaterial({
    color: 0x9aa4a6,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.94,
    clearcoatRoughness: 0.07,
    side: THREE.DoubleSide,
  });
  const wetInnerBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.124, 2.124, 0.10, 64, 1, true),
    wetBandMat,
  );
  wetInnerBand.position.y = 0.60;
  wetInnerBand.userData.noLocalMerge = true;
  wetInnerBand.userData.nonCollidable = true;
  g.add(wetInnerBand);

  // -------------------------------------------------------------------------
  // 3. Submerged Caustic-Lit Mosaic Basin Floor + Mandala Inlays + River Cobbles
  // -------------------------------------------------------------------------
  const hitiFloorMat = new THREE.MeshStandardMaterial({
    color: 0x2a4e58,
    roughness: 0.76,
    metalness: 0.06,
  });
  applyUnderwaterBedCaustics(hitiFloorMat, {
    causticScale: 2.35,
    strength: 1.25,
    tint: 0x56ecff,
  });
  const basinFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.132, 2.132, 0.04, 64), hitiFloorMat);
  basinFloor.position.y = 0.205;
  basinFloor.receiveShadow = true;
  basinFloor.userData.noLocalMerge = true;
  g.add(basinFloor);

  // 3 Concentric Brass Mandala Rings + 16 Radial Floor Rays + Central Brass Sump Strainer Grate
  for (const ringR of [0.88, 1.38, 1.84]) {
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(ringR - 0.018, ringR + 0.018, 64), goldMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.227;
    floorRing.userData.nonCollidable = true;
    g.add(floorRing);
  }
  for (let ri = 0; ri < 16; ri++) {
    const ra = (ri / 16) * Math.PI * 2;
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.004, 1.18), bronzeMat);
    ray.position.set(Math.sin(ra) * 1.25, 0.227, Math.cos(ra) * 1.25);
    ray.rotation.y = ra;
    ray.userData.nonCollidable = true;
    g.add(ray);
  }
  const sumpPool = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.70, 0.005, 32), boreDarkMat);
  sumpPool.position.y = 0.226;
  sumpPool.userData.nonCollidable = true;
  const sumpCollar = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.016, 8, 48), bronzeMat);
  sumpCollar.rotation.x = Math.PI / 2;
  sumpCollar.position.y = 0.228;
  sumpCollar.userData.nonCollidable = true;
  g.add(sumpPool, sumpCollar);
  for (let gi = 0; gi < 12; gi++) {
    const ga = (gi / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.24), goldMat);
    spoke.position.set(Math.sin(ga) * 0.58, 0.229, Math.cos(ga) * 0.58);
    spoke.rotation.y = ga;
    spoke.userData.nonCollidable = true;
    g.add(spoke);
  }

  // 36 Smooth Submerged River Cobbles (3 natural river stone tones with wet clearcoat)
  const cobbleMats = [0x4c585c, 0x6c6256, 0x3b5850].map(
    (c) =>
      new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.22,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      }),
  );
  const cobbleGeo = new THREE.DodecahedronGeometry(0.052, 1);
  let rngState = 13579;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let ci = 0; ci < 36; ci++) {
    const ca = (ci / 36) * Math.PI * 2 + (nextRand() - 0.5) * 0.24;
    const cr = 0.78 + nextRand() * 1.22;
    const pebble = new THREE.Mesh(cobbleGeo, cobbleMats[ci % cobbleMats.length]);
    const sc = 0.78 + nextRand() * 0.65;
    pebble.scale.set(sc * (1.1 + nextRand() * 0.35), sc * 0.42, sc * (0.9 + nextRand() * 0.35));
    pebble.position.set(Math.sin(ca) * cr, 0.232, Math.cos(ca) * cr);
    pebble.rotation.set(nextRand() * 0.2, nextRand() * Math.PI, nextRand() * 0.2);
    pebble.userData.nonCollidable = true;
    g.add(pebble);
  }

  // -------------------------------------------------------------------------
  // 4. Crystal-Clear Optical Turquoise Main Basin Water Surface (y = 0.600m)
  // -------------------------------------------------------------------------
  const waterDiscGeo = createHitiAnnularWaterGeo(0.43, 2.126, 16, 72);
  const waterDisc = new THREE.Mesh(waterDiscGeo, waterMat);
  waterDisc.position.y = 0.600;
  waterDisc.receiveShadow = true;
  waterDisc.userData.noLocalMerge = true;
  waterDisc.userData.nonCollidable = true;
  g.add(waterDisc);

  // -------------------------------------------------------------------------
  // 5. Grand Multi-Tier Carved Lotus Central Pedestal & Cascading Upper Bowl
  // -------------------------------------------------------------------------
  const centerPedPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.215),
    new THREE.Vector2(0.55, 0.215),
    new THREE.Vector2(0.53, 0.275),
    new THREE.Vector2(0.42, 0.345),
    new THREE.Vector2(0.36, 0.465),
    new THREE.Vector2(0.44, 0.595),
    new THREE.Vector2(0.36, 0.618),
    new THREE.Vector2(0.45, 0.690),
    new THREE.Vector2(0.67, 0.800),
    new THREE.Vector2(0.83, 0.910),
    new THREE.Vector2(0.848, 0.960),
    new THREE.Vector2(0.768, 0.966),
    new THREE.Vector2(0.752, 0.915),
    new THREE.Vector2(0.635, 0.835),
    new THREE.Vector2(0.255, 0.805),
    new THREE.Vector2(0.215, 0.925),
    new THREE.Vector2(0.155, 1.075),
    new THREE.Vector2(0.195, 1.185),
    new THREE.Vector2(0.345, 1.265),
    new THREE.Vector2(0.478, 1.355),
    new THREE.Vector2(0.486, 1.398),
    new THREE.Vector2(0.422, 1.402),
    new THREE.Vector2(0.412, 1.368),
    new THREE.Vector2(0.315, 1.305),
    new THREE.Vector2(0.125, 1.290),
    new THREE.Vector2(0.112, 1.405),
    new THREE.Vector2(0.0, 1.405),
  ];
  const centerTier = new THREE.Mesh(
    createHitiSeamlessLatheGeo(centerPedPts, 64, 6, 1.1),
    marbleMat,
  );
  centerTier.castShadow = true;
  centerTier.receiveShadow = true;
  g.add(centerTier);

  // Waterline Bronze Padma Collar + 16 Brass Pearls (r = 0.44m, y = 0.602m)
  const waterlineCollar = new THREE.Mesh(new THREE.TorusGeometry(0.442, 0.022, 12, 48), bronzeMat);
  waterlineCollar.rotation.x = Math.PI / 2;
  waterlineCollar.position.y = 0.602;
  waterlineCollar.userData.nonCollidable = true;
  g.add(waterlineCollar);
  const pearlGeo = new THREE.SphereGeometry(0.015, 8, 6);
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, goldMat);
    pearl.position.set(Math.sin(a) * 0.464, 0.602, Math.cos(a) * 0.464);
    pearl.userData.nonCollidable = true;
    g.add(pearl);
  }

  // Two Staggered Tiers of Sculpted 3D Lotus Petals on Grand Lower Bowl (16 + 16 petals!)
  const bowlPetalGeo = createHitiSpoonPetalGeo(0.145, 0.255, 0.032);
  for (let p = 0; p < 16; p++) {
    // Lower calyx tier (bronze-terracotta petals hugging bowl belly)
    const a0 = (p / 16) * Math.PI * 2;
    const lp = new THREE.Mesh(bowlPetalGeo, terracottaMat);
    lp.scale.set(0.86, 0.84, 0.90);
    lp.position.set(Math.sin(a0) * 0.41, 0.635, Math.cos(a0) * 0.41);
    lp.rotation.order = 'YXZ';
    lp.rotation.y = a0;
    lp.rotation.x = 0.88;
    lp.userData.nonCollidable = true;
    g.add(lp);

    // Upper grand marble lotus petal tier staggered cleanly between calyx petals
    const a1 = ((p + 0.5) / 16) * Math.PI * 2;
    const up = new THREE.Mesh(bowlPetalGeo, marbleMat);
    up.scale.set(1.06, 1.06, 1.06);
    up.position.set(Math.sin(a1) * 0.525, 0.705, Math.cos(a1) * 0.525);
    up.rotation.order = 'YXZ';
    up.rotation.y = a1;
    up.rotation.x = 0.74;
    up.userData.nonCollidable = true;
    g.add(up);

    // Scalloped gilded lotus pendant drop under the lower bowl rim
    const dropBud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), goldMat);
    dropBud.scale.set(0.85, 1.35, 0.85);
    dropBud.position.set(Math.sin(a1) * 0.822, 0.922, Math.cos(a1) * 0.822);
    dropBud.userData.nonCollidable = true;
    g.add(dropBud);
  }

  // Lower Bowl Rim Brass & Teal Fillets
  const lowerBowlBrassRim = new THREE.Mesh(new THREE.TorusGeometry(0.812, 0.015, 10, 64), goldMat);
  lowerBowlBrassRim.rotation.x = Math.PI / 2;
  lowerBowlBrassRim.position.y = 0.962;
  lowerBowlBrassRim.userData.nonCollidable = true;
  const lowerBowlTealTrim = new THREE.Mesh(new THREE.TorusGeometry(0.842, 0.014, 10, 64), tealMat);
  lowerBowlTealTrim.rotation.x = Math.PI / 2;
  lowerBowlTealTrim.position.y = 0.946;
  lowerBowlTealTrim.userData.nonCollidable = true;
  g.add(lowerBowlBrassRim, lowerBowlTealTrim);

  // Upper Bowl Carved Lotus Petals (12 petals) + Brass Rim Scallops
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const up = new THREE.Mesh(bowlPetalGeo, marbleMat);
    up.scale.set(0.68, 0.72, 0.72);
    up.position.set(Math.sin(a) * 0.255, 1.215, Math.cos(a) * 0.255);
    up.rotation.order = 'YXZ';
    up.rotation.y = a;
    up.rotation.x = 0.80;
    up.userData.nonCollidable = true;
    g.add(up);
  }
  const upperBowlBrassRim = new THREE.Mesh(new THREE.TorusGeometry(0.456, 0.012, 10, 48), goldMat);
  upperBowlBrassRim.rotation.x = Math.PI / 2;
  upperBowlBrassRim.position.y = 1.400;
  upperBowlBrassRim.userData.nonCollidable = true;
  g.add(upperBowlBrassRim);

  // Interior Water Pools inside Lower & Upper Cascading Bowls
  const lowerBowlWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  applyRealisticWaterShader(lowerBowlWaterMat, SACRED_FLAME_UNIFORM_TIME, {
    mode: 'pond',
    shape: 'circle',
    innerRadius: 0.20,
    maxRadius: 0.76,
    flowSpeed: 1.25,
    clearBasin: true,
    deepTint: 0x096094,
    shallowTint: 0x2ad6ee,
    causticScale: 3.1,
  });
  const lowerBowlWater = new THREE.Mesh(
    createHitiAnnularWaterGeo(0.205, 0.752, 10, 48),
    lowerBowlWaterMat,
  );
  lowerBowlWater.position.y = 0.916;
  lowerBowlWater.userData.noLocalMerge = true;
  lowerBowlWater.userData.nonCollidable = true;

  const upperBowlWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  applyRealisticWaterShader(upperBowlWaterMat, SACRED_FLAME_UNIFORM_TIME, {
    mode: 'pond',
    shape: 'circle',
    innerRadius: 0.11,
    maxRadius: 0.50,
    flowSpeed: 1.35,
    clearBasin: true,
    deepTint: 0x0a689c,
    shallowTint: 0x32ddf2,
    causticScale: 3.5,
  });
  const upperBowlWater = new THREE.Mesh(
    createHitiAnnularWaterGeo(0.11, 0.415, 8, 36),
    upperBowlWaterMat,
  );
  upperBowlWater.position.y = 1.374;
  upperBowlWater.userData.noLocalMerge = true;
  upperBowlWater.userData.nonCollidable = true;
  g.add(lowerBowlWater, upperBowlWater);

  // Crown Gajur Spire + Brass Rose Nozzle (y = 1.40 .. 1.98m)
  const finial = createDetailedGajurSpire(goldMat, bronzeMat, 0.58, 0.74);
  finial.position.y = 1.40;
  finial.traverse((c) => {
    c.userData.nonCollidable = true;
  });
  g.add(finial);

  const apexNozzleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.045, 16), goldMat);
  apexNozzleCap.position.y = 1.965;
  apexNozzleCap.userData.nonCollidable = true;
  const apexNozzleBore = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12), boreDarkMat);
  apexNozzleBore.position.y = 1.986;
  apexNozzleBore.userData.nonCollidable = true;
  g.add(apexNozzleCap, apexNozzleBore);

  // Shared Hydraulic Materials (scrolling GLSL foam streaks + soft mist + aerated splash foam)
  const jetCoreMat = createAnimatedWaterStreamMaterial(SACRED_FLAME_UNIFORM_TIME, {
    speed: 3.6,
    opacity: 0.86,
    tint: 0xb2f2fc,
  });
  const jetMistMat = createAnimatedWaterStreamMaterial(SACRED_FLAME_UNIFORM_TIME, {
    speed: 2.9,
    opacity: 0.44,
    tint: 0xdcfaff,
  });
  const splashFoamMat = new THREE.MeshStandardMaterial({
    color: 0xeefdff,
    roughness: 0.24,
    metalness: 0.02,
    transparent: true,
    opacity: 0.78,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.24,
    depthWrite: false,
  });
  const dropletGeo = new THREE.SphereGeometry(0.012, 8, 6);
  const rippleGeo = new THREE.RingGeometry(0.062, 0.092, 32);
  rippleGeo.rotateX(-Math.PI / 2);

  // -------------------------------------------------------------------------
  // 6. Vertical Crown Plume + 8 Crown Spray Filaments + 12 Upper Spillway Veil
  // -------------------------------------------------------------------------
  const plumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.98, 0),
    new THREE.Vector3(0, 2.13, 0),
    new THREE.Vector3(0, 2.27, 0),
  ]);
  const centralPlume = new THREE.Mesh(
    createHitiTaperedStreamGeo(plumeCurve, 14, 12, 0.016, 0.028, 0.056),
    jetMistMat,
  );
  centralPlume.userData.nonCollidable = true;
  g.add(centralPlume);

  const crownPuff = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), splashFoamMat);
  crownPuff.position.y = 2.27;
  crownPuff.userData.noLocalMerge = true;
  crownPuff.userData.nonCollidable = true;
  crownPuff.userData.onFlickerUpdate = (elapsed: number) => {
    const s = 0.92 + Math.sin(elapsed * 8.4) * 0.18;
    crownPuff.scale.set(s, 0.78 + Math.cos(elapsed * 9.8) * 0.20, s);
  };
  g.add(crownPuff);
  animatedNodes?.push(crownPuff);

  for (let ci = 0; ci < 8; ci++) {
    const ca = (ci / 8) * Math.PI * 2;
    const sinC = Math.sin(ca);
    const cosC = Math.cos(ca);
    const pts: THREE.Vector3[] = [];
    for (let si = 0; si <= 12; si++) {
      const t = si / 12;
      const rr = THREE.MathUtils.lerp(0.014, 0.30, t);
      const yy = 1.985 + 1.05 * t - 1.66 * t * t;
      pts.push(new THREE.Vector3(sinC * rr, yy, cosC * rr));
    }
    const spray = new THREE.Mesh(
      createHitiTaperedStreamGeo(new THREE.CatmullRomCurve3(pts), 20, 8, 0.0065, 0.009, 0.013),
      jetCoreMat,
    );
    spray.userData.nonCollidable = true;
    g.add(spray);
  }

  // 12 Upper Bowl Spillway Brass Weirs & Cascading Water Curtain Streams
  for (let wi = 0; wi < 12; wi++) {
    const wa = (wi / 12) * Math.PI * 2 + Math.PI / 12;
    const sinW = Math.sin(wa);
    const cosW = Math.cos(wa);

    const weirSpout = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.016, 0.055), goldMat);
    weirSpout.position.set(sinW * 0.475, 1.390, cosW * 0.475);
    weirSpout.rotation.y = wa;
    weirSpout.userData.nonCollidable = true;
    g.add(weirSpout);

    const veilPts: THREE.Vector3[] = [];
    for (let si = 0; si <= 12; si++) {
      const t = si / 12;
      const rr = 0.495 + t * 0.145;
      const yy = 1.386 - 0.08 * t - 0.39 * t * t;
      veilPts.push(new THREE.Vector3(sinW * rr, yy, cosW * rr));
    }
    const veilMesh = new THREE.Mesh(
      createHitiTaperedStreamGeo(new THREE.CatmullRomCurve3(veilPts), 18, 8, 0.011, 0.013, 0.018),
      jetCoreMat,
    );
    veilMesh.userData.nonCollidable = true;
    g.add(veilMesh);

    if (wi % 3 === 0) {
      const smallRippleMat = new THREE.MeshBasicMaterial({
        color: 0xd8f8ff,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const smallRipple = new THREE.Mesh(rippleGeo, smallRippleMat);
      smallRipple.position.set(sinW * 0.64, 0.920, cosW * 0.64);
      smallRipple.userData.noLocalMerge = true;
      smallRipple.userData.nonCollidable = true;
      smallRipple.userData.onFlickerUpdate = (elapsed: number) => {
        const ph = (elapsed * 0.85 + wi * 0.19) % 1;
        const sc = 0.32 + ph * 1.15;
        smallRipple.scale.set(sc, 1, sc);
        smallRippleMat.opacity = Math.pow(1 - ph, 1.5) * 0.42;
      };
      g.add(smallRipple);
      animatedNodes?.push(smallRipple);
    }
  }

  // -------------------------------------------------------------------------
  // 7. 8 Ornate Cast-Bronze Makara Gargoyle Spouts + Physics Parabolic Jets
  // -------------------------------------------------------------------------
  const makaraBarrelProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.072, 0.025),
    new THREE.Vector2(0.056, 0.055),
    new THREE.Vector2(0.048, 0.115),
    new THREE.Vector2(0.055, 0.145),
    new THREE.Vector2(0.044, 0.165),
    new THREE.Vector2(0.062, 0.195),
    new THREE.Vector2(0.052, 0.205),
    new THREE.Vector2(0.026, 0.190),
    new THREE.Vector2(0.0, 0.190),
  ];
  const makaraBarrelGeo = createHitiSeamlessLatheGeo(makaraBarrelProfile, 24, 1, 1);

  for (let mi = 0; mi < 8; mi++) {
    const ma = (mi / 8) * Math.PI * 2 + Math.PI / 8;
    const sinM = Math.sin(ma);
    const cosM = Math.cos(ma);

    const makara = new THREE.Group();
    makara.position.set(sinM * 0.785, 0.895, cosM * 0.785);
    makara.rotation.y = ma;

    // Carved marble support corbel + bronze wall lotus escutcheon
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.095), marbleMat);
    corbel.position.set(0, -0.055, 0.032);
    const escutcheon = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.024), bronzeMat);
    escutcheon.position.set(0, 0.0, 0.014);
    for (const rx of [-0.052, 0.052]) {
      for (const ry of [-0.048, 0.048]) {
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), goldMat);
        rivet.position.set(rx, ry, 0.028);
        makara.add(rivet);
      }
    }

    // Cast-bronze Makara snout barrel tilted slightly downward then flaring upward at lip
    const snoutGroup = new THREE.Group();
    snoutGroup.position.set(0, 0.0, 0.012);
    snoutGroup.rotation.x = Math.PI / 2 - 0.10; // launches +10 deg upward from bowl edge
    const snoutBarrel = new THREE.Mesh(makaraBarrelGeo, bronzeMat);
    const jawCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.024, 6), goldMat);
    jawCollar.position.y = 0.145;
    const mouthLip = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 10, 20), goldMat);
    mouthLip.rotation.x = Math.PI / 2;
    mouthLip.position.y = 0.200;
    const hollowBore = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.045, 16), boreDarkMat);
    hollowBore.position.y = 0.184;
    snoutGroup.add(snoutBarrel, jawCollar, mouthLip, hollowBore);

    // Sculpted Mythic Makara Head Crest: curled golden trunk/horn + twin brow fins + gleaming eyes
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.046, 0.145),
      new THREE.Vector3(0, 0.105, 0.165),
      new THREE.Vector3(0, 0.128, 0.115),
      new THREE.Vector3(0, 0.095, 0.088),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.017, 8, false), goldMat);
    const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.022, 0.065), bronzeMat);
    browRidge.position.set(0, 0.058, 0.095);
    for (const sx of [-1, 1]) {
      const earFin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.055, 0.075), goldMat);
      earFin.position.set(sx * 0.062, 0.058, 0.065);
      earFin.rotation.set(0.28, sx * -0.25, sx * 0.22);
      const eyeStud = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), goldMat);
      eyeStud.position.set(sx * 0.046, 0.042, 0.115);
      makara.add(earFin, eyeStud);
    }

    makara.add(corbel, escutcheon, snoutGroup, trunk, browRidge);
    makara.traverse((c) => {
      c.userData.nonCollidable = true;
      c.castShadow = true;
    });
    g.add(makara);

    // Physics-exact dual-layer parabolic water arc originating inside hollowBore!
    const launchPitch = 0.10;
    const sinP = Math.sin(launchPitch);
    const cosP = Math.cos(launchPitch);
    const tipR = 0.785 + 0.012 + 0.190 * cosP; // ~0.986m
    const tipY = 0.895 + 0.190 * sinP; // ~0.914m
    const slope0 = sinP / cosP; // ~0.1003
    const impactR = 1.54;
    const spanS = impactR - tipR; // ~0.554m
    const gravK = (tipY + slope0 * spanS - 0.600) / (spanS * spanS);

    const parabolaPts: THREE.Vector3[] = [];
    for (let si = 0; si <= 16; si++) {
      const s = (si / 16) * spanS;
      const rr = tipR + s;
      const yy = tipY + slope0 * s - gravK * s * s;
      parabolaPts.push(new THREE.Vector3(sinM * rr, yy, cosM * rr));
    }
    const streamCurve = new THREE.CatmullRomCurve3(parabolaPts);

    const coreJet = new THREE.Mesh(
      createHitiTaperedStreamGeo(streamCurve, 28, 12, 0.014, 0.019, 0.024),
      jetCoreMat,
    );
    coreJet.userData.nonCollidable = true;

    const mistJet = new THREE.Mesh(
      createHitiTaperedStreamGeo(streamCurve, 28, 12, 0.019, 0.028, 0.042),
      jetMistMat,
    );
    mistJet.userData.nonCollidable = true;
    g.add(coreJet, mistJet);

    // Aerated Splash Foam Crown + 5 Bouncing Water Droplets + 3 Expanding Ripples
    const impactX = sinM * impactR;
    const impactZ = cosM * impactR;

    const splashCrown = new THREE.Mesh(
      new THREE.TorusGeometry(0.064, 0.018, 10, 20),
      splashFoamMat,
    );
    splashCrown.rotation.x = Math.PI / 2;
    splashCrown.position.set(impactX, 0.604, impactZ);
    splashCrown.userData.noLocalMerge = true;
    splashCrown.userData.nonCollidable = true;
    splashCrown.userData.onFlickerUpdate = (elapsed: number) => {
      const pulse = 1.0 + Math.sin(elapsed * 7.8 + mi * 1.1) * 0.16;
      splashCrown.scale.set(pulse, pulse, 0.85 + Math.cos(elapsed * 9.4 + mi) * 0.22);
    };
    g.add(splashCrown);
    animatedNodes?.push(splashCrown);

    for (let di = 0; di < 5; di++) {
      const da = (di / 5) * Math.PI * 2 + mi * 0.55;
      const drop = new THREE.Mesh(dropletGeo, splashFoamMat);
      drop.userData.noLocalMerge = true;
      drop.userData.nonCollidable = true;
      const phaseOff = (di * 0.21 + mi * 0.17) % 1;
      const reach = 0.08 + (di % 3) * 0.036;
      drop.userData.onFlickerUpdate = (elapsed: number) => {
        const cyc = (elapsed * 1.65 + phaseOff) % 1;
        const arcY = 4 * cyc * (1 - cyc) * (0.095 + (di % 2) * 0.035);
        const rad = 0.035 + cyc * reach;
        drop.position.set(
          impactX + Math.cos(da) * rad,
          0.603 + arcY,
          impactZ + Math.sin(da) * rad,
        );
        drop.scale.setScalar(0.65 + (1 - cyc) * 0.5);
      };
      g.add(drop);
      animatedNodes?.push(drop);
    }

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xd8f8ff,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ripple = new THREE.Mesh(rippleGeo, rippleMat);
      ripple.position.set(impactX, 0.604, impactZ);
      ripple.userData.noLocalMerge = true;
      ripple.userData.nonCollidable = true;
      ripple.userData.onFlickerUpdate = (elapsed: number) => {
        const ph = (elapsed * 0.72 + mi * 0.19 + rIdx / 3) % 1;
        const sc = 0.55 + ph * 2.55;
        ripple.scale.set(sc, 1, sc);
        rippleMat.opacity = Math.pow(1 - ph, 1.55) * 0.50;
      };
      g.add(ripple);
      animatedNodes?.push(ripple);
    }
  }

  // -------------------------------------------------------------------------
  // 8. 6 Sculpted Nelumbo Lotus Clusters & 4 Floating Glowing Temple Diyas
  //    (placed cleanly at calm angles between the 8 Makara splash zones!)
  // -------------------------------------------------------------------------
  const lotusConfigs: Array<[number, number, boolean]> = [
    [0 * (Math.PI / 4), 1.84, true],
    [1 * (Math.PI / 4), 1.88, false],
    [2 * (Math.PI / 4), 1.82, true],
    [4 * (Math.PI / 4), 1.86, true],
    [5 * (Math.PI / 4), 1.83, false],
    [6 * (Math.PI / 4), 1.85, true],
  ];
  lotusConfigs.forEach(([la, lr, hasFlower], idx) => {
    const cluster = createBotanicalSacredLotusCluster({
      padRadius: 0.185,
      hasBloom: hasFlower,
      includeBuddyPad: true,
      includeBud: !hasFlower,
      includeUnderwaterStem: true,
      seed: idx + 31,
      animatedNodes,
    });
    cluster.position.set(Math.sin(la) * lr, 0.605, Math.cos(la) * lr);
    cluster.rotation.y = la + idx * 0.7;
    g.add(cluster);
  });

  // 4 Floating Glowing Temple Diyas gently bobbing on calm outer water ring
  const diyaBowlGeo = createHitiSeamlessLatheGeo(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.056, 0.014),
      new THREE.Vector2(0.050, 0.020),
      new THREE.Vector2(0.034, 0.008),
      new THREE.Vector2(0.0, 0.008),
    ],
    18,
    1,
    1,
  );
  const diyaFlameGeo = new THREE.ConeGeometry(0.012, 0.044, 10);
  const diyaAngles = [3 * (Math.PI / 4) - 0.14, 7 * (Math.PI / 4) + 0.14, 0.24, Math.PI - 0.22];
  diyaAngles.forEach((da, di) => {
    const dr = 1.88 + (di % 2) * 0.06;
    const baseX = Math.sin(da) * dr;
    const baseZ = Math.cos(da) * dr;

    const diya = new THREE.Group();
    diya.position.set(baseX, 0.602, baseZ);

    const dish = new THREE.Mesh(diyaBowlGeo, goldMat);
    const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 14), terracottaMat);
    oil.position.y = 0.009;
    const flame = new THREE.Mesh(diyaFlameGeo, flameMat);
    flame.position.y = 0.032;

    diya.add(dish, oil, flame);
    diya.traverse((c) => {
      c.userData.noLocalMerge = true;
      c.userData.nonCollidable = true;
    });
    diya.userData.onFlickerUpdate = (elapsed: number) => {
      const bob = Math.sin(elapsed * 2.1 + di * 1.7) * 0.0045;
      const tilt = Math.sin(elapsed * 1.6 + di * 2.3) * 0.05;
      diya.position.y = 0.602 + bob;
      diya.rotation.set(tilt, elapsed * 0.12 + di, tilt * 0.7);
      const flScale = 0.90 + Math.sin(elapsed * 11.4 + di * 2.1) * 0.16;
      flame.scale.set(0.95, flScale, 0.95);
    };
    g.add(diya);
    animatedNodes?.push(diya);
  });

  // Merge all static stone/marble/teal/terracotta/gold/bronze/lotus parts cleanly per material
  // while preserving their exact cylindrical/lathe UVs & uv1 (zero world-box UV seams!)
  mergeHitiStaticSubtree(g);

  // Ensure remaining dynamic/water meshes also carry uv1 for aoMap/renderer consistency
  g.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const uv = mesh.geometry.getAttribute('uv');
      if (uv && !mesh.geometry.getAttribute('uv1')) {
        mesh.geometry.setAttribute('uv1', uv.clone());
      }
    }
  });

  return g;
}

export interface BotanicalSacredLotusOptions {
  padRadius?: number;
  hasBloom?: boolean;
  includeBuddyPad?: boolean;
  includeBud?: boolean;
  includeUnderwaterStem?: boolean;
  seed?: number;
  animatedNodes?: THREE.Object3D[];
}

/**
 * Museum-Grade Botanical Sacred Nelumbo nucifera Lotus & Veined Floating Lily Pad Cluster:
 * - 52-seg notched undulating lily pad with rolled hydrophobic rim, dichotomous radial vein relief,
 *   sunken petiole hub, submerged underwater stem, and glistening clear dew droplets
 * - 26-petal multi-whorl cupped rose-to-ivory blossom with calyx sepals, flat-topped dimpled seed
 *   receptacle, and 28 saffron-tipped stamen filaments (or tightly furled upright lotus bud)
 */
export function createBotanicalSacredLotusCluster(
  options: BotanicalSacredLotusOptions = {},
): THREE.Group {
  const padRadius = options.padRadius ?? 0.42;
  const hasBloom = options.hasBloom ?? true;
  const includeBuddyPad = options.includeBuddyPad ?? true;
  const includeBud = options.includeBud ?? !hasBloom;
  const includeStem = options.includeUnderwaterStem ?? true;
  const seed = options.seed ?? 1;

  const cluster = new THREE.Group();
  cluster.userData.noMerge = true;
  cluster.userData.nonCollidable = true;

  const tex = getHitiLotusTextures();
  const lilyPadMat = new THREE.MeshPhysicalMaterial({
    ...(tex.padMap ? { map: tex.padMap } : {}),
    ...(tex.padBumpMap ? { bumpMap: tex.padBumpMap, bumpScale: 0.008 } : {}),
    color: tex.padMap ? 0xffffff : 0x457d32,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.56,
    clearcoatRoughness: 0.16,
    side: THREE.DoubleSide,
  });
  const lotusPetalMat = new THREE.MeshPhysicalMaterial({
    ...(tex.petalMap ? { map: tex.petalMap } : {}),
    color: tex.petalMap ? 0xffffff : 0xf6b8cc,
    roughness: 0.34,
    metalness: 0.0,
    sheen: 0.72,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xffdbe8),
    clearcoat: 0.14,
    side: THREE.DoubleSide,
  });
  const calyxMat = new THREE.MeshStandardMaterial({
    color: 0x3b712b,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });
  const seedPodMat = new THREE.MeshStandardMaterial({
    ...(tex.seedPodMap ? { map: tex.seedPodMap } : {}),
    color: tex.seedPodMap ? 0xffffff : 0xd0a236,
    roughness: 0.64,
    metalness: 0.02,
  });
  const stamenFilamentMat = new THREE.MeshStandardMaterial({
    color: 0xffe48c,
    roughness: 0.44,
  });
  const antherMat = new THREE.MeshStandardMaterial({
    color: 0xf4a418,
    roughness: 0.38,
  });
  const dewDropMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6fbff,
    roughness: 0.02,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.86,
  });

  // 1. Primary 52-segment undulating lily pad + companion buddy pad
  const mainPad = new THREE.Mesh(createHitiLilyPadGeo(padRadius, 52), lilyPadMat);
  mainPad.receiveShadow = true;
  mainPad.castShadow = true;
  cluster.add(mainPad);

  if (includeBuddyPad) {
    const buddy = new THREE.Mesh(createHitiLilyPadGeo(padRadius * 0.56, 40), lilyPadMat);
    buddy.position.set(padRadius * 0.92, -0.0025, padRadius * 0.46);
    buddy.rotation.y = 2.1 + (seed % 7) * 0.25;
    buddy.receiveShadow = true;
    cluster.add(buddy);
  }

  const sc = padRadius / 0.42;

  // 2. Submerged curved petiole stems plunging gently into pond depths
  if (includeStem) {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.002, 0),
      new THREE.Vector3(-0.04 * sc, -0.14 * sc, 0.03 * sc),
      new THREE.Vector3(0.02 * sc, -0.32 * sc, -0.02 * sc),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 8, 0.011 * sc, 7, false), calyxMat);
    cluster.add(stem);
  }

  // 3. Hydrophobic glistening water dew droplets perched on the waxy leaf surface
  const dewGeo = new THREE.SphereGeometry(0.010 * sc, 10, 8);
  for (let di = 0; di < 5; di++) {
    const da = 0.65 + di * 1.15 + (seed % 5) * 0.2;
    const dr = padRadius * (0.34 + (di % 3) * 0.16);
    const drop = new THREE.Mesh(dewGeo, dewDropMat);
    const ds = 0.72 + (di % 3) * 0.34;
    drop.scale.set(ds * 1.15, ds * 0.62, ds * 1.15);
    drop.position.set(Math.cos(da) * dr, 0.0055, Math.sin(da) * dr);
    cluster.add(drop);
  }

  // 4. Full Multi-Whorl Botanical Sacred Nelumbo Blossom (26 petals + sepals + receptacle + 28 stamens)
  if (hasBloom) {
    const flower = new THREE.Group();
    flower.position.set(0.03 * sc, 0.008, -0.02 * sc);

    // 5 outer green-tinted calyx sepals
    const sepalGeo = createHitiSpoonPetalGeo(0.072 * sc, 0.135 * sc, 0.022 * sc);
    for (let s = 0; s < 5; s++) {
      const sa = (s / 5) * Math.PI * 2 + 0.18;
      const sp = new THREE.Mesh(sepalGeo, calyxMat);
      sp.position.set(Math.sin(sa) * 0.042 * sc, 0.005 * sc, Math.cos(sa) * 0.042 * sc);
      sp.rotation.set(1.24, sa, 0, 'YXZ');
      flower.add(sp);
    }

    // Whorl 1: 8 broad outer guard petals spreading gracefully
    const petalGeo = createHitiSpoonPetalGeo(0.112 * sc, 0.205 * sc, 0.042 * sc);
    for (let i = 0; i < 8; i++) {
      const pa = (i / 8) * Math.PI * 2 + Math.sin(seed + i * 2.1) * 0.05;
      const p = new THREE.Mesh(petalGeo, lotusPetalMat);
      p.position.set(Math.sin(pa) * 0.048 * sc, 0.012 * sc, Math.cos(pa) * 0.048 * sc);
      p.rotation.set(0.98 + (i % 2) * 0.09, pa, 0, 'YXZ');
      p.castShadow = true;
      flower.add(p);
    }

    // Whorl 2: 8 mid cupped corolla petals cradling inward
    for (let i = 0; i < 8; i++) {
      const pa = ((i + 0.5) / 8) * Math.PI * 2 + Math.cos(seed + i) * 0.04;
      const p = new THREE.Mesh(petalGeo, lotusPetalMat);
      p.scale.set(0.88, 0.92, 0.90);
      p.position.set(Math.sin(pa) * 0.036 * sc, 0.022 * sc, Math.cos(pa) * 0.036 * sc);
      p.rotation.set(0.58 + (i % 2) * 0.07, pa, 0, 'YXZ');
      p.castShadow = true;
      flower.add(p);
    }

    // Whorl 3: 6 upright inner heart petals
    for (let i = 0; i < 6; i++) {
      const pa = ((i + 0.25) / 6) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, lotusPetalMat);
      p.scale.set(0.74, 0.80, 0.78);
      p.position.set(Math.sin(pa) * 0.024 * sc, 0.030 * sc, Math.cos(pa) * 0.024 * sc);
      p.rotation.set(0.28 + (i % 2) * 0.05, pa, 0, 'YXZ');
      flower.add(p);
    }

    // Whorl 4: 4 tender crown petals gently guarding the stamen halo
    for (let i = 0; i < 4; i++) {
      const pa = ((i + 0.5) / 4) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, lotusPetalMat);
      p.scale.set(0.56, 0.64, 0.62);
      p.position.set(Math.sin(pa) * 0.015 * sc, 0.036 * sc, Math.cos(pa) * 0.015 * sc);
      p.rotation.set(0.12, pa, 0, 'YXZ');
      flower.add(p);
    }

    // Inverted flat-topped obconical seed receptacle (LatheGeometry + dimpled seedPodMap)
    const podPts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.016 * sc, 0.0),
      new THREE.Vector2(0.034 * sc, 0.024 * sc),
      new THREE.Vector2(0.048 * sc, 0.048 * sc),
      new THREE.Vector2(0.044 * sc, 0.053 * sc),
      new THREE.Vector2(0.0, 0.051 * sc),
    ];
    const podGeo = createHitiSeamlessLatheGeo(podPts, 24, 1, 1);
    // Planar top UV mapping for the seed receptacle top face so alveoli pattern aligns cleanly
    const pUv = podGeo.getAttribute('uv');
    const pPos = podGeo.getAttribute('position');
    if (pUv && pPos) {
      const maxR = 0.050 * sc;
      for (let i = 0; i < pPos.count; i++) {
        pUv.setXY(i, 0.5 + pPos.getX(i) / (maxR * 2), 0.5 + pPos.getZ(i) / (maxR * 2));
      }
      pUv.needsUpdate = true;
    }
    const pod = new THREE.Mesh(podGeo, seedPodMat);
    pod.position.y = 0.022 * sc;
    flower.add(pod);

    // 28 slender golden stamen filaments + plump saffron anther tips around the receptacle
    const filGeo = new THREE.CylinderGeometry(0.0018 * sc, 0.0022 * sc, 0.042 * sc, 6);
    const anthGeo = new THREE.SphereGeometry(0.0042 * sc, 6, 5);
    for (let st = 0; st < 28; st++) {
      const sa = (st / 28) * Math.PI * 2;
      const rad = (0.042 + (st % 2) * 0.009) * sc;
      const tilt = 0.24 + (st % 2) * 0.14;
      const fil = new THREE.Mesh(filGeo, stamenFilamentMat);
      fil.position.set(Math.sin(sa) * rad, 0.052 * sc, Math.cos(sa) * rad);
      fil.rotation.set(tilt, sa, 0, 'YXZ');
      const anth = new THREE.Mesh(anthGeo, antherMat);
      anth.scale.set(0.75, 1.55, 0.75);
      anth.position.set(
        Math.sin(sa) * (rad + Math.sin(tilt) * 0.022 * sc),
        (0.052 + Math.cos(tilt) * 0.022) * sc,
        Math.cos(sa) * (rad + Math.sin(tilt) * 0.022 * sc),
      );
      flower.add(fil, anth);
    }

    cluster.add(flower);
  }

  // 5. Tall curved stalk + tightly imbricated pointed Nelumbo bud (on bud-only or dual clusters)
  if (includeBud) {
    const budOffset = hasBloom ? new THREE.Vector3(-0.18 * sc, 0, 0.14 * sc) : new THREE.Vector3(0.05 * sc, 0, 0.02 * sc);
    const budStemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(budOffset.x * 0.35, -0.02, budOffset.z * 0.35),
      new THREE.Vector3(budOffset.x * 0.75, 0.05 * sc, budOffset.z * 0.75),
      new THREE.Vector3(budOffset.x, 0.115 * sc, budOffset.z),
    ]);
    const budStem = new THREE.Mesh(new THREE.TubeGeometry(budStemCurve, 10, 0.0095 * sc, 7, false), calyxMat);
    cluster.add(budStem);

    const bud = new THREE.Group();
    bud.position.set(budOffset.x, 0.112 * sc, budOffset.z);
    bud.rotation.z = hasBloom ? 0.12 : -0.08;
    const budSepalGeo = createHitiSpoonPetalGeo(0.044 * sc, 0.072 * sc, 0.014 * sc);
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2;
      const sp = new THREE.Mesh(budSepalGeo, calyxMat);
      sp.position.set(Math.sin(sa) * 0.010 * sc, -0.004 * sc, Math.cos(sa) * 0.010 * sc);
      sp.rotation.set(0.32, sa, 0, 'YXZ');
      bud.add(sp);
    }
    const budPetalGeo = createHitiSpoonPetalGeo(0.062 * sc, 0.122 * sc, 0.024 * sc);
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * Math.PI * 2;
      const bp = new THREE.Mesh(budPetalGeo, lotusPetalMat);
      bp.position.set(Math.sin(ba) * 0.008 * sc, 0.002 * sc, Math.cos(ba) * 0.008 * sc);
      bp.rotation.set(0.11 + (b % 2) * 0.04, ba, 0, 'YXZ');
      bud.add(bp);
    }
    cluster.add(bud);
  }

  cluster.traverse((c) => {
    c.userData.nonCollidable = true;
  });
  mergeHitiStaticSubtree(cluster);

  // Ensure every merged batch carries uv1 and stays excluded from global triplanar UV overwriting
  cluster.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      mesh.userData.noMerge = true;
      mesh.userData.nonCollidable = true;
      const uv = mesh.geometry.getAttribute('uv');
      if (uv && !mesh.geometry.getAttribute('uv1')) {
        mesh.geometry.setAttribute('uv1', uv.clone());
      }
    }
  });

  if (options.animatedNodes) {
    const phase = seed * 1.37;
    let baseY: number | null = null;
    cluster.userData.onFlickerUpdate = (elapsed: number) => {
      if (baseY === null) baseY = cluster.position.y;
      cluster.position.y = baseY + Math.sin(elapsed * 1.35 + phase) * 0.004;
      cluster.rotation.x = Math.sin(elapsed * 1.05 + phase) * 0.018;
      cluster.rotation.z = Math.cos(elapsed * 0.92 + phase * 1.2) * 0.018;
    };
    options.animatedNodes.push(cluster);
  }

  return cluster;
}

/**
 * Detailed Floating Lotus-Leaf Boat Diyo (sculpted curled leaf cradle, marigold/rose petal rim,
 * turned brass oil bowl, and sacred flickering flame rig).
 */
export function createFloatingLeafBoatDiya(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  seed = 1,
  animatedNodes?: THREE.Object3D[],
): THREE.Group {
  const g = new THREE.Group();
  g.userData.noMerge = true;
  g.userData.nonCollidable = true;

  const tex = getHitiLotusTextures();
  const leafBoatMat = new THREE.MeshPhysicalMaterial({
    ...(tex.padMap ? { map: tex.padMap } : {}),
    color: tex.padMap ? 0xffffff : 0x3b7628,
    roughness: 0.44,
    clearcoat: 0.48,
    side: THREE.DoubleSide,
  });
  const petalTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf49422,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });

  // Curled cupped green lotus-leaf cradle
  const boatPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.002),
    new THREE.Vector2(0.175, 0.014),
    new THREE.Vector2(0.205, 0.038),
    new THREE.Vector2(0.192, 0.044),
    new THREE.Vector2(0.155, 0.022),
    new THREE.Vector2(0.0, 0.010),
  ];
  const leafBoat = new THREE.Mesh(createHitiSeamlessLatheGeo(boatPts, 28, 1, 1), leafBoatMat);
  leafBoat.receiveShadow = true;

  // 8 scalloped marigold offering petals cradling the brass bowl
  const rimPetalGeo = createHitiSpoonPetalGeo(0.046, 0.072, 0.012);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(rimPetalGeo, petalTrimMat);
    pet.position.set(Math.sin(a) * 0.088, 0.018, Math.cos(a) * 0.088);
    pet.rotation.set(1.08, a, 0, 'YXZ');
    g.add(pet);
  }

  // Turned fluted brass diya cup
  const brassCupPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.012),
    new THREE.Vector2(0.056, 0.012),
    new THREE.Vector2(0.084, 0.036),
    new THREE.Vector2(0.094, 0.058),
    new THREE.Vector2(0.082, 0.062),
    new THREE.Vector2(0.064, 0.032),
    new THREE.Vector2(0.0, 0.028),
  ];
  const brassCup = new THREE.Mesh(createHitiSeamlessLatheGeo(brassCupPts, 24, 1, 1), bronzeMat);
  const brassRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.006, 8, 24), goldMat);
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = 0.060;
  g.add(leafBoat, brassCup, brassRim);

  g.traverse((c) => {
    c.userData.nonCollidable = true;
  });
  mergeHitiStaticSubtree(g);

  const flameRig = createRealisticDiyoFireRig({
    flameRadius: 0.022,
    flameHeight: 0.096,
    includeGheeBowlRadius: 0.058,
    haloScale: 0.85,
  });
  flameRig.position.y = 0.044;
  flameRig.traverse((c) => {
    c.userData.noMerge = true;
    c.userData.nonCollidable = true;
  });
  g.add(flameRig);

  if (animatedNodes) {
    const phase = seed * 2.13;
    let baseY: number | null = null;
    g.userData.onFlickerUpdate = (elapsed: number) => {
      if (baseY === null) baseY = g.position.y;
      g.position.y = baseY + Math.sin(elapsed * 1.85 + phase) * 0.005;
      g.rotation.x = Math.sin(elapsed * 1.4 + phase) * 0.035;
      g.rotation.z = Math.cos(elapsed * 1.2 + phase * 1.3) * 0.035;
      g.rotation.y += 0.0012;
    };
    animatedNodes.push(g);
  }

  return g;
}

/**
 * Traditional Nepali Brick-and-Marble Chautara Platform with Multi-Branch Sacred Peepal Tree
 * (sculpted TubeGeometry trunk/roots/boughs + botanical alpha-cutout leaf cluster cards — zero poly balls!).
 */
export function createChowkChautaraTree(params: {
  brickMat: THREE.Material;
  marbleMat: THREE.Material;
  tealMat: THREE.Material;
  barkMat: THREE.Material;
  soilMat: THREE.Material;
  foliageMat: THREE.Material;
  goldMat: THREE.Material;
  bronzeMat: THREE.Material;
  flameMat: THREE.Material;
  seed: number;
}): THREE.Group {
  const {
    brickMat,
    marbleMat,
    tealMat,
    barkMat,
    soilMat,
    foliageMat,
    goldMat,
    bronzeMat,
    flameMat,
    seed,
  } = params;
  const g = new THREE.Group();

  // Stepped brick & marble Chautara seat platform (2.8m × 2.8m)
  const lowerTier = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 2.85), brickMat);
  lowerTier.position.y = 0.17;
  lowerTier.castShadow = true;
  lowerTier.receiveShadow = true;
  const lowerCap = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.08, 2.96), marbleMat);
  lowerCap.position.y = 0.38;
  lowerCap.receiveShadow = true;

  const upperTier = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.40, 1.78), brickMat);
  upperTier.position.y = 0.62;
  upperTier.castShadow = true;
  const upperRim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 1.88), tealMat);
  upperRim.position.y = 0.85;

  const soilMound = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.12, 20), soilMat);
  soilMound.position.y = 0.88;
  g.add(lowerTier, lowerCap, upperTier, upperRim, soilMound);

  // Corner brass Sukunda oil lamps on Chautara bench ledge
  for (const [lx, lz] of [
    [-1.18, 1.18],
    [1.18, 1.18],
  ] as Array<[number, number]>) {
    const lamp = createDetailedBrassSukundaDiyo(goldMat, bronzeMat, flameMat, 0.72, true);
    lamp.position.set(lx, 0.42, lz);
    g.add(lamp);
  }

  // Sculpted gnarled Peepal trunk + 4 buttress roots + 6 spreading primary branches (TubeGeometry)
  const hRand = (n: number) => {
    const s = Math.sin(seed * 91.3 + n * 47.7) * 43758.5453;
    return s - Math.floor(s);
  };

  const trunkPts = [
    new THREE.Vector3(0, 0.84, 0),
    new THREE.Vector3((hRand(1) - 0.5) * 0.14, 1.8, (hRand(2) - 0.5) * 0.14),
    new THREE.Vector3((hRand(3) - 0.5) * 0.18, 2.8, (hRand(4) - 0.5) * 0.18),
    new THREE.Vector3(0, 3.65, 0),
  ];
  const trunk = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 14, 0.24, 12, false),
    barkMat,
  );
  trunk.castShadow = true;
  g.add(trunk);

  // Buttress roots anchoring into Chautara soil
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * Math.PI * 2 + hRand(10 + r) * 0.4;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.16, 1.38, Math.sin(a) * 0.16),
      new THREE.Vector3(Math.cos(a) * 0.38, 1.04, Math.sin(a) * 0.38),
      new THREE.Vector3(Math.cos(a) * 0.64, 0.86, Math.sin(a) * 0.64),
    ]);
    const root = new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 8, 0.085, 8, false), barkMat);
    g.add(root);
  }

  // Layered curved boughs & arched botanical alpha-cutout leaf clusters
  const leafSprayGeo = new THREE.PlaneGeometry(1.45, 1.55, 3, 4);
  leafSprayGeo.translate(0, 0.775, 0);
  const pos = leafSprayGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = Math.max(0, pos.getY(i) / 1.55);
    const x = pos.getX(i);
    pos.setZ(i, Math.pow(y, 1.4) * 0.38 - (x * x) * 0.22);
    pos.setY(i, pos.getY(i) - Math.pow(y, 2.1) * 0.24);
  }
  leafSprayGeo.computeVertexNormals();

  const branchCount = 7;
  for (let b = 0; b < branchCount; b++) {
    const a = (b / branchCount) * Math.PI * 2 + hRand(20 + b) * 0.5;
    const reach = 1.65 + hRand(30 + b) * 0.55;
    const tipY = 4.65 + hRand(40 + b) * 0.95;
    const startY = 2.95 + (b % 3) * 0.32;
    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, startY, 0),
      new THREE.Vector3(Math.cos(a) * reach * 0.45, startY + 0.75, Math.sin(a) * reach * 0.45),
      new THREE.Vector3(Math.cos(a) * reach, tipY, Math.sin(a) * reach),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(branchCurve, 10, 0.095, 8, false), barkMat);
    limb.castShadow = true;
    g.add(limb);

    const tipPt = branchCurve.getPoint(1);
    const midPt = branchCurve.getPoint(0.68);
    // Arching leaf spray rosettes at branch tips & mid-crown
    for (const [pt, sc] of [
      [tipPt, 1.05],
      [midPt, 0.88],
    ] as Array<[THREE.Vector3, number]>) {
      for (let k = 0; k < 4; k++) {
        const yaw = a + k * 1.57 + hRand(b * 9 + k) * 0.4;
        const spray = new THREE.Mesh(leafSprayGeo, foliageMat);
        spray.position.copy(pt);
        spray.rotation.set(0.55 + hRand(b + k) * 0.28, yaw, (hRand(k * 7) - 0.5) * 0.25, 'YXZ');
        spray.scale.setScalar(sc);
        spray.castShadow = true;
        g.add(spray);
      }
    }
  }

  // Crown apex leaf sprays
  for (let k = 0; k < 6; k++) {
    const yaw = (k / 6) * Math.PI * 2;
    const crownSpray = new THREE.Mesh(leafSprayGeo, foliageMat);
    crownSpray.position.set(Math.cos(yaw) * 0.24, 4.95, Math.sin(yaw) * 0.24);
    crownSpray.rotation.set(0.42, yaw, 0, 'YXZ');
    crownSpray.scale.setScalar(1.12);
    crownSpray.castShadow = true;
    g.add(crownSpray);
  }

  return g;
}

/**
 * Traditional Wooden & Terracotta-Tiled Mithila Puja / Prasad Offering Mandapa Stall
 * featuring turned columns, stacked brass Kalasha pots, marigold offerings, and glowing Sukunda diya.
 */
export function createChowkPujaStall(params: {
  plinthStoneMat: THREE.Material;
  woodMat: THREE.Material;
  terracottaMat: THREE.Material;
  tealMat: THREE.Material;
  crimsonMat: THREE.Material;
  goldMat: THREE.Material;
  bronzeMat: THREE.Material;
  marigoldMat: THREE.Material;
  flameMat: THREE.Material;
}): THREE.Group {
  const {
    plinthStoneMat,
    woodMat,
    terracottaMat,
    tealMat,
    crimsonMat,
    goldMat,
    bronzeMat,
    marigoldMat,
    flameMat,
  } = params;
  const g = new THREE.Group();

  // Stone stall plinth (2.9m wide × 2.0m deep)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 2.0), plinthStoneMat);
  plinth.position.y = 0.11;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  // Carved wooden counter desk + crimson cloth drape
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.68, 0.96), woodMat);
  counterBase.position.set(0, 0.56, 0.14);
  counterBase.castShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.08, 1.10), woodMat);
  counterTop.position.set(0, 0.94, 0.14);
  const counterCloth = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.56, 0.04), crimsonMat);
  counterCloth.position.set(0, 0.58, 0.63);
  g.add(plinth, counterBase, counterTop, counterCloth);

  // 4 Turned Sal-wood corner colonnettes supporting tiled pagoda canopy
  const colPts: THREE.Vector2[] = [
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.09, 0.14),
    new THREE.Vector2(0.058, 0.24),
    new THREE.Vector2(0.068, 0.85),
    new THREE.Vector2(0.054, 1.45),
    new THREE.Vector2(0.062, 1.98),
    new THREE.Vector2(0.092, 2.12),
    new THREE.Vector2(0.095, 2.18),
  ];
  const colGeo = new THREE.LatheGeometry(colPts, 18);
  for (const cx of [-1.22, 1.22]) {
    for (const cz of [-0.76, 0.76]) {
      const col = new THREE.Mesh(colGeo, woodMat);
      col.position.set(cx, 0.22, cz);
      col.castShadow = true;
      g.add(col);
    }
  }

  // Carved wooden eave fascia & sloped terracotta Khaprail pagoda roof + brass Kalash spire
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 1.82), woodMat);
  topBeam.position.y = 2.44;
  const canopyRoof = new THREE.Mesh(
    createRectangularHipRoofGeometry(3.04, 0.86, 2.12, 0.52),
    terracottaMat,
  );
  canopyRoof.position.y = 2.94;
  canopyRoof.castShadow = true;
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.08, 2.04), tealMat);
  roofTrim.position.y = 2.52;
  const roofGajur = createDetailedGajurSpire(goldMat, bronzeMat, 0.48, 0.56);
  roofGajur.position.y = 3.36;
  g.add(topBeam, canopyRoof, roofTrim, roofGajur);

  // Brass ritual vessels (Kalasha pots), Puja Thali trays, marigold bowls & Sukunda lamp on counter
  const kalashGeo = getDetailedKumbhaUrnGeo();
  for (const kx of [-0.82, -0.52, 0.56]) {
    const k = new THREE.Mesh(kalashGeo, goldMat);
    k.scale.set(0.26, 0.28, 0.26);
    k.position.set(kx, 0.98, 0.16);
    g.add(k);
  }
  for (const tx of [-0.14, 0.22]) {
    const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.03, 18), bronzeMat);
    thali.position.set(tx, 0.995, 0.22);
    const prasad = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.09, 12), marigoldMat);
    prasad.position.set(tx, 1.045, 0.22);
    g.add(thali, prasad);
  }
  const stallLamp = createDetailedBrassSukundaDiyo(goldMat, bronzeMat, flameMat, 0.72, true);
  stallLamp.position.set(0.92, 0.98, 0.24);
  g.add(stallLamp);

  return g;
}

/**
 * Carved Sandstone & Teal-Inlaid Courtyard Rest Bench.
 */
export function createChowkStoneBench(
  stoneMat: THREE.Material,
  marbleMat: THREE.Material,
  tealMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 1.94), marbleMat);
  seat.position.y = 0.47;
  seat.castShadow = true;
  seat.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 1.88), tealMat);
  trim.position.y = 0.415;
  const underApron = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 1.62), stoneMat);
  underApron.position.y = 0.36;

  const corbelGeo = createCurvedBracketGeometry(0.14, 0.34, 0.24);
  const bolsterGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.64, 12);
  bolsterGeo.rotateZ(Math.PI / 2);

  for (const bz of [-0.70, 0.70]) {
    const legPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.28), stoneMat);
    legPlinth.position.set(0, 0.045, bz);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.19), stoneMat);
    leg.position.set(0, 0.23, bz);
    leg.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.11), marbleMat);
    arm.position.set(0, 0.58, bz * 1.24);
    const bolster = new THREE.Mesh(bolsterGeo, tealMat);
    bolster.position.set(0, 0.66, bz * 1.24);
    const corbelL = new THREE.Mesh(corbelGeo, stoneMat);
    corbelL.position.set(0, 0.25, bz + 0.18);
    corbelL.rotation.y = Math.PI / 2;
    const corbelR = new THREE.Mesh(corbelGeo, stoneMat);
    corbelR.position.set(0, 0.25, bz - 0.18);
    corbelR.rotation.y = -Math.PI / 2;
    g.add(legPlinth, leg, arm, bolster, corbelL, corbelR);
  }
  g.add(seat, trim, underApron);
  return g;
}

/**
 * Woven crimson & zari-gold ceremonial Asana prayer carpet laid flush before the Garbhagriha steps.
 */
export function createGarbhagrihaAsanaCarpet(
  crimsonMat: THREE.Material,
  goldMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.noMerge = true;

  const baseMat = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.016, 1.28), crimsonMat);
  baseMat.position.y = 0.008;
  baseMat.receiveShadow = true;
  g.add(baseMat);

  // Inner zari gold border strips
  for (const bz of [-0.56, 0.56]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.019, 0.055), goldMat);
    strip.position.set(0, 0.009, bz);
    g.add(strip);
  }
  for (const bx of [-0.88, 0.88]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.019, 1.18), goldMat);
    strip.position.set(bx, 0.009, 0);
    g.add(strip);
  }

  // Woven fringe tassels at front & back edges
  const tasselGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.09, 6);
  tasselGeo.rotateX(Math.PI / 2);
  for (const fz of [-0.68, 0.68]) {
    for (let i = -7; i <= 7; i++) {
      const tassel = new THREE.Mesh(tasselGeo, goldMat);
      tassel.position.set(i * 0.115, 0.006, fz);
      g.add(tassel);
    }
  }
  return g;
}

/**
 * Five-wick turned brass Pancharti lamp stand flanking the Garbhagriha sanctum threshold.
 */
export function createDetailedPanchartiStand(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  flameMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.noMerge = true;

  const standPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.05),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.065, 0.44),
    new THREE.Vector2(0.10, 0.56),
    new THREE.Vector2(0.055, 0.68),
    new THREE.Vector2(0.062, 0.92),
    new THREE.Vector2(0.18, 1.00),
    new THREE.Vector2(0.15, 1.04),
    new THREE.Vector2(0.0, 1.02),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(standPts, 24), bronzeMat);
  pedestal.castShadow = true;
  g.add(pedestal);

  // Radial 5 Pancharti oil spoons + glowing teardrop Jyoti flames
  const bowlGeo = new THREE.CylinderGeometry(0.048, 0.024, 0.032, 12);
  const armGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.16, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(armGeo, goldMat);
    arm.rotation.z = Math.PI / 2 - 0.18;
    arm.rotation.y = -a;
    arm.position.set(Math.cos(a) * 0.14, 1.04, Math.sin(a) * 0.14);
    const bowl = new THREE.Mesh(bowlGeo, goldMat);
    bowl.position.set(Math.cos(a) * 0.21, 1.07, Math.sin(a) * 0.21);
    const flame = createSacredFlameGroup(flameMat, 0.65);
    flame.position.set(Math.cos(a) * 0.22, 1.085, Math.sin(a) * 0.22);
    g.add(arm, bowl, flame);
  }
  const crownFlame = createSacredFlameGroup(flameMat, 0.85);
  crownFlame.position.set(0, 1.06, 0);
  g.add(crownFlame);

  return g;
}

/**
 * Embossed brass Puja Thali tray with spiral white Shankha conch, sandalwood katori, marigold blossoms & central aarti diya.
 */
export function createPujaThaliWithShankha(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  marigoldMat: THREE.Material,
  whiteMat: THREE.Material,
  flameMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.noMerge = true;

  const trayPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.27, 0.035),
    new THREE.Vector2(0.255, 0.04),
    new THREE.Vector2(0.22, 0.012),
    new THREE.Vector2(0.0, 0.012),
  ];
  const tray = new THREE.Mesh(new THREE.LatheGeometry(trayPts, 28), bronzeMat);
  tray.castShadow = true;
  g.add(tray);

  // Spiral sacred white Shankha conch shell
  const shankhaPts: THREE.Vector2[] = [
    new THREE.Vector2(0.002, -0.09),
    new THREE.Vector2(0.025, -0.06),
    new THREE.Vector2(0.048, -0.02),
    new THREE.Vector2(0.056, 0.025),
    new THREE.Vector2(0.040, 0.06),
    new THREE.Vector2(0.018, 0.088),
    new THREE.Vector2(0.0, 0.102),
  ];
  const shankha = new THREE.Mesh(new THREE.LatheGeometry(shankhaPts, 18), whiteMat);
  shankha.rotation.z = Math.PI / 2 - 0.18;
  shankha.rotation.y = 0.42;
  shankha.position.set(-0.085, 0.058, 0.035);
  g.add(shankha);

  // Sandalwood / kumkum katori bowl + marigold petals
  const katori = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.032, 16), goldMat);
  katori.position.set(0.095, 0.028, 0.055);
  const kumkum = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), marigoldMat);
  kumkum.scale.set(1, 0.45, 1);
  kumkum.position.set(0.095, 0.042, 0.055);
  g.add(katori, kumkum);

  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI - 0.2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), marigoldMat);
    petal.scale.set(1.1, 0.65, 1.1);
    petal.position.set(Math.cos(a) * 0.11, 0.026, -0.09 + Math.sin(a) * 0.04);
    g.add(petal);
  }

  // Central brass aarti diya
  const diyaCup = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.024, 0.032, 16), goldMat);
  diyaCup.position.set(0.01, 0.028, -0.01);
  const flame = createSacredFlameGroup(flameMat, 0.68);
  flame.position.set(0.01, 0.045, -0.01);
  g.add(diyaCup, flame);

  return g;
}

/**
 * Generates an extruded wall pier/spandrel framing an authentic multi-foil cusped Mughal-Rajput archway.
 */
export function createCuspedArchSpandrelGeo(
  width: number,
  height: number,
  archWidth: number,
  archHeight: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const haw = archWidth * 0.5;
  const springY = archHeight * 0.54;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-haw, 0);
  shape.lineTo(-haw, springY);
  shape.quadraticCurveTo(-haw * 0.96, archHeight * 0.68, -haw * 0.72, archHeight * 0.74);
  shape.quadraticCurveTo(-haw * 0.58, archHeight * 0.86, -haw * 0.34, archHeight * 0.88);
  shape.quadraticCurveTo(-haw * 0.18, archHeight * 0.97, 0, archHeight);
  shape.quadraticCurveTo(haw * 0.18, archHeight * 0.97, haw * 0.34, archHeight * 0.88);
  shape.quadraticCurveTo(haw * 0.58, archHeight * 0.86, haw * 0.72, archHeight * 0.74);
  shape.quadraticCurveTo(haw * 0.96, archHeight * 0.68, haw, springY);
  shape.lineTo(haw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 12,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an authentic Mithila-Mughal bulbous ribbed onion dome profile via LatheGeometry.
 */
export function createOnionDomeGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 0.8, 0),
    new THREE.Vector2(radius * 0.98, height * 0.14),
    new THREE.Vector2(radius * 1.0, height * 0.34),
    new THREE.Vector2(radius * 0.84, height * 0.56),
    new THREE.Vector2(radius * 0.54, height * 0.76),
    new THREE.Vector2(radius * 0.22, height * 0.92),
    new THREE.Vector2(0.02, height),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

/**
 * Generates an extruded S-curve Rajput-Mughal madal corbel bracket centered at origin.
 */
export function createCurvedBracketGeometry(
  thickness: number,
  height: number,
  projection: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hh = height * 0.5;
  const hp = projection * 0.5;
  shape.moveTo(-hp, hh);
  shape.lineTo(hp, hh);
  shape.lineTo(hp, hh * 0.52);
  shape.bezierCurveTo(hp * 0.55, hh * 0.32, hp * 0.35, -hh * 0.15, -hp * 0.22, -hh * 0.38);
  shape.quadraticCurveTo(-hp * 0.58, -hh * 0.55, -hp * 0.62, -hh);
  shape.lineTo(-hp, -hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an undistorted, true orthogonal rectangular hipped terracotta roof
 * (replacing skewed ConeGeometry+scale pyramids) centered vertically on [-height/2 .. +height/2].
 */
export function createRectangularHipRoofGeometry(
  width: number,
  height: number,
  depth: number,
  ridgeInsetScale = 0.68,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  const fl = new THREE.Vector3(-hw, -hh, hd);
  const fr = new THREE.Vector3(hw, -hh, hd);
  const br = new THREE.Vector3(hw, -hh, -hd);
  const bl = new THREE.Vector3(-hw, -hh, -hd);

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    ua: number,
    va: number,
    ub: number,
    vb: number,
    uc: number,
    vc: number,
  ) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(ua, va, ub, vb, uc, vc);
  };

  if (width >= depth) {
    const rx = Math.max(0.04, Math.min(hw * 0.84, hw - hd * ridgeInsetScale));
    const rl = new THREE.Vector3(-rx, hh, 0);
    const rr = new THREE.Vector3(rx, hh, 0);

    // Front (+Z) slope
    pushTri(fl, fr, rr, 0, 0, width * 0.5, 0, (hw + rx) * 0.5, 1);
    pushTri(fl, rr, rl, 0, 0, (hw + rx) * 0.5, 1, (hw - rx) * 0.5, 1);
    // Back (-Z) slope
    pushTri(br, bl, rl, 0, 0, width * 0.5, 0, (hw + rx) * 0.5, 1);
    pushTri(br, rl, rr, 0, 0, (hw + rx) * 0.5, 1, (hw - rx) * 0.5, 1);
    // Left (-X) hip
    pushTri(bl, fl, rl, 0, 0, depth * 0.5, 0, depth * 0.25, 1);
    // Right (+X) hip
    pushTri(fr, br, rr, 0, 0, depth * 0.5, 0, depth * 0.25, 1);
  } else {
    const rz = Math.max(0.04, Math.min(hd * 0.84, hd - hw * ridgeInsetScale));
    const rf = new THREE.Vector3(0, hh, rz);
    const rb = new THREE.Vector3(0, hh, -rz);

    // Right (+X) slope
    pushTri(fr, br, rb, 0, 0, depth * 0.5, 0, (hd + rz) * 0.5, 1);
    pushTri(fr, rb, rf, 0, 0, (hd + rz) * 0.5, 1, (hd - rz) * 0.5, 1);
    // Left (-X) slope
    pushTri(bl, fl, rf, 0, 0, depth * 0.5, 0, (hd + rz) * 0.5, 1);
    pushTri(bl, rf, rb, 0, 0, (hd + rz) * 0.5, 1, (hd - rz) * 0.5, 1);
    // Front (+Z) hip
    pushTri(fl, fr, rf, 0, 0, width * 0.5, 0, width * 0.25, 1);
    // Back (-Z) hip
    pushTri(br, bl, rb, 0, 0, width * 0.5, 0, width * 0.25, 1);
  }

  // Bottom soffit cap (-Y normal)
  pushTri(bl, fr, fl, 0, 0, 1, 1, 0, 1);
  pushTri(bl, br, fr, 0, 0, 1, 0, 1, 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

interface DanaPedestalTextureSet {
  marbleMap: THREE.CanvasTexture;
  marbleBumpMap: THREE.CanvasTexture;
  grainMap: THREE.CanvasTexture;
  grainBumpMap: THREE.CanvasTexture;
  pigeonPlumageMap: THREE.CanvasTexture;
  pigeonPlumageBumpMap: THREE.CanvasTexture;
  dovePlumageMap: THREE.CanvasTexture;
}

let cachedDanaTextures: DanaPedestalTextureSet | null = null;

function getDanaPedestalTextures(): DanaPedestalTextureSet | null {
  if (cachedDanaTextures) return cachedDanaTextures;
  if (typeof document === 'undefined') return null;

  const TAU = Math.PI * 2;
  let rng = 812491;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  // 1. 512x512 Seamless Carved Makrana Marble Albedo & Micro-Chisel Bump (zero brick/border seams)
  const mCanvas = document.createElement('canvas');
  mCanvas.width = 512;
  mCanvas.height = 512;
  const mCtx = mCanvas.getContext('2d')!;
  const mbCanvas = document.createElement('canvas');
  mbCanvas.width = 512;
  mbCanvas.height = 512;
  const mbCtx = mbCanvas.getContext('2d')!;

  const mImg = mCtx.createImageData(512, 512);
  const mbImg = mbCtx.createImageData(512, 512);
  const md = mImg.data;
  const mbd = mbImg.data;
  for (let y = 0; y < 512; y++) {
    const v = (y / 512) * TAU;
    for (let x = 0; x < 512; x++) {
      const u = (x / 512) * TAU;
      const f1 = Math.sin(u * 2 + v) * 0.55 + Math.cos(u - v * 2) * 0.45;
      const f2 = Math.sin(u * 4 - v * 3 + f1 * 1.9) * 0.5 + Math.cos(u * 3 + v * 5) * 0.35;
      const f3 = Math.sin(u * 9 + v * 7 + f2 * 2.1) * 0.28 + Math.cos(u * 13 - v * 11) * 0.16;
      const turb = f1 * 1.4 + f2 * 0.9 + f3 * 0.5;
      const majorVein = Math.pow(1 - Math.min(1, Math.abs(Math.sin(u * 2 + v * 2 + turb * 1.65))), 4.8);
      const fineVein = Math.pow(1 - Math.min(1, Math.abs(Math.sin(u * 5 - v * 3 + turb * 2.4))), 7.2) * 0.52;
      const goldTrace = Math.pow(1 - Math.min(1, Math.abs(Math.cos(u * 3 + v * 4 + turb * 1.8))), 6.0) * 0.35;
      const cloud = (f1 * 0.45 + f2 * 0.25 + 0.5) * 0.08;
      const mix = Math.min(1, majorVein * 0.65 + fineVein * 0.42 + cloud);
      const crystal = Math.sin(u * 37 + v * 41) * Math.cos(u * 29 - v * 43) * 3.5;

      const r = Math.max(0, Math.min(255, Math.round(238 * (1 - mix) + 178 * mix + goldTrace * 22 + crystal)));
      const g = Math.max(0, Math.min(255, Math.round(233 * (1 - mix) + 173 * mix + goldTrace * 12 + crystal)));
      const b = Math.max(0, Math.min(255, Math.round(223 * (1 - mix) + 165 * mix - goldTrace * 8 + crystal)));
      const idx = (y * 512 + x) * 4;
      md[idx] = r;
      md[idx + 1] = g;
      md[idx + 2] = b;
      md[idx + 3] = 255;

      const bump = Math.max(0, Math.min(255, Math.round(145 - majorVein * 28 - fineVein * 18 + crystal * 3.2)));
      mbd[idx] = bump;
      mbd[idx + 1] = bump;
      mbd[idx + 2] = bump;
      mbd[idx + 3] = 255;
    }
  }
  mCtx.putImageData(mImg, 0, 0);
  mbCtx.putImageData(mbImg, 0, 0);

  const marbleMap = new THREE.CanvasTexture(mCanvas);
  marbleMap.colorSpace = THREE.SRGBColorSpace;
  marbleMap.wrapS = THREE.RepeatWrapping;
  marbleMap.wrapT = THREE.RepeatWrapping;

  const marbleBumpMap = new THREE.CanvasTexture(mbCanvas);
  marbleBumpMap.wrapS = THREE.RepeatWrapping;
  marbleBumpMap.wrapT = THREE.RepeatWrapping;

  // 2. 512x512 Multi-Grain Sacred Temple Dana Seed Mixture (Millet, Cracked Corn, Paddy Rice, Sorghum, Til)
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 512;
  gCanvas.height = 512;
  const gCtx = gCanvas.getContext('2d')!;
  const gbCanvas = document.createElement('canvas');
  gbCanvas.width = 512;
  gbCanvas.height = 512;
  const gbCtx = gbCanvas.getContext('2d')!;

  gCtx.fillStyle = '#5c431f';
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#242424';
  gbCtx.fillRect(0, 0, 512, 512);

  const seedTypes: Array<{ fill: string; highlight: string; rx: number; ry: number; weight: number }> = [
    { fill: '#c89b44', highlight: '#ecc773', rx: 3.4, ry: 2.3, weight: 0.36 }, // yellow millet
    { fill: '#d6a432', highlight: '#f7d463', rx: 4.5, ry: 3.2, weight: 0.24 }, // cracked maize corn
    { fill: '#d4bd7b', highlight: '#f1e1a9', rx: 5.8, ry: 2.0, weight: 0.20 }, // unhusked paddy rice
    { fill: '#9f4e2a', highlight: '#c97144', rx: 3.6, ry: 3.0, weight: 0.12 }, // red sorghum / milo
    { fill: '#2a221c', highlight: '#4b4037', rx: 2.2, ry: 1.7, weight: 0.08 }, // black mustard / sesame til
  ];

  for (let i = 0; i < 4200; i++) {
    const pick = rand();
    let acc = 0;
    let st = seedTypes[0];
    for (let s = 0; s < seedTypes.length; s++) {
      acc += seedTypes[s].weight;
      if (pick <= acc) {
        st = seedTypes[s];
        break;
      }
    }
    const cx = rand() * 512;
    const cy = rand() * 512;
    const rot = rand() * TAU;
    const sc = 0.8 + rand() * 0.45;
    const rx = st.rx * sc;
    const ry = st.ry * sc;

    // Dark seed crevice shadow
    gCtx.save();
    gCtx.translate(cx + 1.1, cy + 1.3);
    gCtx.rotate(rot);
    gCtx.fillStyle = 'rgba(26, 17, 7, 0.48)';
    gCtx.beginPath();
    gCtx.ellipse(0, 0, rx + 0.6, ry + 0.6, 0, 0, TAU);
    gCtx.fill();
    gCtx.restore();

    // Main seed coat + sunlit top highlight
    gCtx.save();
    gCtx.translate(cx, cy);
    gCtx.rotate(rot);
    gCtx.fillStyle = st.fill;
    gCtx.beginPath();
    gCtx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    gCtx.fill();
    gCtx.fillStyle = st.highlight;
    gCtx.beginPath();
    gCtx.ellipse(-rx * 0.18, -ry * 0.22, rx * 0.56, ry * 0.48, 0, 0, TAU);
    gCtx.fill();
    gCtx.restore();

    // 3D height relief for seed bump map
    gbCtx.save();
    gbCtx.translate(cx, cy);
    gbCtx.rotate(rot);
    const bVal = 170 + Math.round(rand() * 80);
    gbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    gbCtx.beginPath();
    gbCtx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    gbCtx.fill();
    gbCtx.restore();
  }

  // Subtle ambient rim-bowl darkening around perimeter edge
  const rimGrad = gCtx.createRadialGradient(256, 256, 95, 256, 256, 256);
  rimGrad.addColorStop(0.0, 'rgba(255, 240, 200, 0.06)');
  rimGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
  rimGrad.addColorStop(1.0, 'rgba(24, 15, 5, 0.36)');
  gCtx.fillStyle = rimGrad;
  gCtx.fillRect(0, 0, 512, 512);

  const grainMap = new THREE.CanvasTexture(gCanvas);
  grainMap.colorSpace = THREE.SRGBColorSpace;
  grainMap.wrapS = THREE.RepeatWrapping;
  grainMap.wrapT = THREE.RepeatWrapping;

  const grainBumpMap = new THREE.CanvasTexture(gbCanvas);
  grainBumpMap.wrapS = THREE.RepeatWrapping;
  grainBumpMap.wrapT = THREE.RepeatWrapping;

  // 3. 256x256 Scalloped Avian Feather Barbule Plumage (Rock Pigeon & White Dove)
  const buildFeatherTex = (baseHex: string, darkHex: string, tipHex: string, makeBump: boolean) => {
    const fc = document.createElement('canvas');
    fc.width = 256;
    fc.height = 256;
    const fCtx = fc.getContext('2d')!;
    const bfc = makeBump ? document.createElement('canvas') : null;
    if (bfc) {
      bfc.width = 256;
      bfc.height = 256;
    }
    const bfCtx = bfc?.getContext('2d') ?? null;

    fCtx.fillStyle = baseHex;
    fCtx.fillRect(0, 0, 256, 256);
    if (bfCtx) {
      bfCtx.fillStyle = '#808080';
      bfCtx.fillRect(0, 0, 256, 256);
    }

    const rows = 16;
    const cols = 12;
    const rowH = 256 / rows;
    const colW = 256 / cols;
    for (let r = -1; r <= rows; r++) {
      const xOff = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const fx = c * colW + xOff + (rand() - 0.5) * 2.5;
        const fy = r * rowH + (rand() - 0.5) * 1.8;

        fCtx.save();
        fCtx.beginPath();
        fCtx.ellipse(fx, fy, colW * 0.54, rowH * 0.68, 0, 0, TAU);
        fCtx.fillStyle = baseHex;
        fCtx.fill();
        fCtx.lineWidth = 1.3;
        fCtx.strokeStyle = darkHex;
        fCtx.stroke();
        // Fine pale outer feather fringe + rachis vein
        fCtx.strokeStyle = tipHex;
        fCtx.lineWidth = 0.85;
        fCtx.beginPath();
        fCtx.arc(fx, fy, colW * 0.44, 0.25, Math.PI - 0.25);
        fCtx.stroke();
        fCtx.beginPath();
        fCtx.moveTo(fx, fy - rowH * 0.45);
        fCtx.lineTo(fx, fy + rowH * 0.48);
        fCtx.stroke();
        fCtx.restore();

        if (bfCtx) {
          bfCtx.fillStyle = '#b4b4b4';
          bfCtx.beginPath();
          bfCtx.ellipse(fx, fy, colW * 0.50, rowH * 0.62, 0, 0, TAU);
          bfCtx.fill();
          bfCtx.strokeStyle = '#4a4a4a';
          bfCtx.lineWidth = 1.2;
          bfCtx.stroke();
        }
      }
    }
    const colorTex = new THREE.CanvasTexture(fc);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.wrapS = THREE.RepeatWrapping;
    colorTex.wrapT = THREE.RepeatWrapping;
    colorTex.repeat.set(1, 1);

    const bumpTex = bfc ? new THREE.CanvasTexture(bfc) : null;
    if (bumpTex) {
      bumpTex.wrapS = THREE.RepeatWrapping;
      bumpTex.wrapT = THREE.RepeatWrapping;
      bumpTex.repeat.set(1, 1);
    }
    return { colorTex, bumpTex };
  };

  const pigeonTex = buildFeatherTex('#8c97a6', 'rgba(62, 72, 86, 0.18)', 'rgba(196, 206, 220, 0.16)', true);
  const doveTex = buildFeatherTex('#f4f0e8', 'rgba(202, 194, 180, 0.16)', 'rgba(255, 252, 246, 0.25)', false);

  cachedDanaTextures = {
    marbleMap,
    marbleBumpMap,
    grainMap,
    grainBumpMap,
    pigeonPlumageMap: pigeonTex.colorTex,
    pigeonPlumageBumpMap: pigeonTex.bumpTex!,
    dovePlumageMap: doveTex.colorTex,
  };
  return cachedDanaTextures;
}

type DanaPigeonSpecies = 'blue_rock_pigeon' | 'white_dove' | 'ringneck_dove';

interface DanaPigeonController {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  tailPivot: THREE.Group;
  shadowMesh: THREE.Mesh | null;
  baseYaw: number;
  lockToPerch: boolean;
  behavior: PigeonBehaviorState;
  spatialEmitter: PigeonSpatialSoundEmitter;
}

const _danaFoldLeftQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.08, 1.50, -0.18, 'YXZ'));
const _danaFoldRightQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.08, -1.50, 0.18, 'YXZ'));
const _danaSpreadLeftQuat = new THREE.Quaternion();
const _danaSpreadRightQuat = new THREE.Quaternion();
const _danaSpreadEuler = new THREE.Euler();
const _danaPlayerLocal = new THREE.Vector3();
const _danaBirdWorld = new THREE.Vector3();
const _defaultDanaBirdEnv: BirdEnvironmentState = {
  elapsed: 0,
  dt: 0.016,
  windX: 0.45,
  windZ: 0.25,
  windSpeed: 0.52,
  sunColorHex: '#fff4d6',
  skyColorHex: '#93c5fd',
  lanternIntensity: 0.2,
  weather: 'clear',
};

function finalizeDanaPigeonGeo<T extends THREE.BufferGeometry>(geo: T): T {
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  if (!geo.getAttribute('uv')) {
    const count = geo.getAttribute('position').count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (!geo.getAttribute('uv1')) {
    geo.setAttribute('uv1', geo.getAttribute('uv').clone());
  }
  return geo;
}

function createDanaPigeonWingGeo(side: 1 | -1, span: number, chord: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, chord * 0.42);
  s.quadraticCurveTo(side * span * 0.35, chord * 0.56, side * span * 0.78, chord * 0.24);
  s.quadraticCurveTo(side * span * 1.02, chord * 0.06, side * span, -chord * 0.15);
  s.quadraticCurveTo(side * span * 0.80, -chord * 0.35, side * span * 0.50, -chord * 0.44);
  s.quadraticCurveTo(side * span * 0.22, -chord * 0.52, 0, -chord * 0.38);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Center extrusion around Z=0 then rotateX(+PI/2) so +Y shape -> +Z forward, -Y -> -Z aft
  geo.translate(0, 0, -0.0055);
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return finalizeDanaPigeonGeo(geo);
}

function createDanaPigeonTailFanGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.020, 0);
  s.lineTo(0.020, 0);
  s.quadraticCurveTo(0.060, -0.075, 0.056, -0.145);
  s.quadraticCurveTo(0, -0.165, -0.056, -0.145);
  s.quadraticCurveTo(-0.060, -0.075, -0.020, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.0045);
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return finalizeDanaPigeonGeo(geo);
}

interface DanaPigeonAssetBundle {
  torsoGeo: THREE.BufferGeometry;
  rumpPatchGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  cereGeo: THREE.BufferGeometry;
  beakGeo: THREE.BufferGeometry;
  eyeRingGeo: THREE.BufferGeometry;
  pupilGeo: THREE.BufferGeometry;
  tailGeo: THREE.BufferGeometry;
  tailBandGeo: THREE.BufferGeometry;
  leftWingGeo: THREE.BufferGeometry;
  rightWingGeo: THREE.BufferGeometry;
  leftCovertGeo: THREE.BufferGeometry;
  rightCovertGeo: THREE.BufferGeometry;
  leftWingBarGeo: THREE.BufferGeometry;
  rightWingBarGeo: THREE.BufferGeometry;
  thighGeo: THREE.BufferGeometry;
  tarsusGeo: THREE.BufferGeometry;
  toeGeo: THREE.BufferGeometry;
  shadowDiscGeo: THREE.BufferGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  eyeAmberMat: THREE.MeshStandardMaterial;
  pupilMat: THREE.MeshStandardMaterial;
  cereMat: THREE.MeshStandardMaterial;
  rumpMat: THREE.MeshStandardMaterial;
  palettes: Record<
    DanaPigeonSpecies,
    {
      body: THREE.Material;
      wing: THREE.Material;
      neckIridescent: THREE.Material;
      accentDark: THREE.Material;
      beak: THREE.Material;
      feet: THREE.Material;
    }
  >;
}

let cachedDanaPigeonAssets: DanaPigeonAssetBundle | null = null;

function getDanaPigeonAssets(): DanaPigeonAssetBundle {
  if (cachedDanaPigeonAssets) return cachedDanaPigeonAssets;

  const tex = getDanaPedestalTextures();
  const torsoPts = [
    new THREE.Vector2(0.002, -0.132),
    new THREE.Vector2(0.022, -0.112),
    new THREE.Vector2(0.046, -0.066),
    new THREE.Vector2(0.066, -0.010),
    new THREE.Vector2(0.070, 0.044),
    new THREE.Vector2(0.054, 0.088),
    new THREE.Vector2(0.028, 0.114),
    new THREE.Vector2(0.002, 0.122),
  ];
  const torsoGeo = weldLatheSeamNormals(new THREE.LatheGeometry(torsoPts, 20), 20);
  torsoGeo.rotateX(Math.PI * 0.5);
  torsoGeo.scale(0.92, 0.96, 1.0);
  torsoGeo.computeVertexNormals();
  finalizeDanaPigeonGeo(torsoGeo);

  const rumpPatchGeo = finalizeDanaPigeonGeo(
    new THREE.SphereGeometry(0.026, 10, 8).scale(0.88, 0.34, 1.25),
  );
  const neckGeo = finalizeDanaPigeonGeo(new THREE.CylinderGeometry(0.028, 0.044, 0.072, 14));
  const headGeo = finalizeDanaPigeonGeo(
    new THREE.SphereGeometry(0.036, 14, 12).scale(0.90, 0.96, 1.16),
  );
  const cereGeo = finalizeDanaPigeonGeo(
    new THREE.SphereGeometry(0.012, 10, 8).scale(1.1, 0.72, 0.9),
  );
  const beakGeo = finalizeDanaPigeonGeo(
    new THREE.ConeGeometry(0.0095, 0.034, 8).rotateX(Math.PI * 0.5),
  );
  const eyeRingGeo = finalizeDanaPigeonGeo(new THREE.SphereGeometry(0.0068, 10, 8));
  const pupilGeo = finalizeDanaPigeonGeo(new THREE.SphereGeometry(0.0042, 8, 6));

  const tailGeo = createDanaPigeonTailFanGeo();
  const tailBandGeo = finalizeDanaPigeonGeo(new THREE.BoxGeometry(0.095, 0.008, 0.026));

  const leftWingGeo = createDanaPigeonWingGeo(1, 0.255, 0.122);
  const rightWingGeo = createDanaPigeonWingGeo(-1, 0.255, 0.122);
  const leftCovertGeo = createDanaPigeonWingGeo(1, 0.148, 0.078);
  const rightCovertGeo = createDanaPigeonWingGeo(-1, 0.148, 0.078);
  const leftWingBarGeo = createDanaPigeonWingGeo(1, 0.112, 0.024);
  const rightWingBarGeo = createDanaPigeonWingGeo(-1, 0.112, 0.024);

  const thighGeo = finalizeDanaPigeonGeo(new THREE.CylinderGeometry(0.013, 0.008, 0.028, 8));
  const tarsusGeo = finalizeDanaPigeonGeo(new THREE.CylinderGeometry(0.0045, 0.0042, 0.046, 8));
  const toeGeo = finalizeDanaPigeonGeo(
    new THREE.CylinderGeometry(0.0028, 0.0022, 0.028, 6).rotateX(Math.PI * 0.5),
  );

  let shadowTex: THREE.DataTexture | null = null;
  if (typeof document !== 'undefined') {
    const s = 64;
    const data = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++) {
      const ny = (y / (s - 1)) * 2 - 1;
      for (let x = 0; x < s; x++) {
        const nx = (x / (s - 1)) * 2 - 1;
        const r2 = nx * nx + ny * ny;
        const a = r2 >= 1 ? 0 : Math.pow(1 - r2, 2.2) * 105;
        const idx = (y * s + x) * 4;
        data[idx] = 16;
        data[idx + 1] = 18;
        data[idx + 2] = 24;
        data[idx + 3] = Math.round(a);
      }
    }
    shadowTex = new THREE.DataTexture(data, s, s, THREE.RGBAFormat);
    shadowTex.needsUpdate = true;
  }
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    color: 0x101218,
    transparent: true,
    opacity: shadowTex ? 0.82 : 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadowDiscGeo = finalizeDanaPigeonGeo(
    new THREE.CircleGeometry(0.115, 14).rotateX(-Math.PI * 0.5),
  );

  const eyeAmberMat = new THREE.MeshStandardMaterial({ color: 0xe68422, roughness: 0.22 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.12 });
  const cereMat = new THREE.MeshStandardMaterial({ color: 0xede6da, roughness: 0.65 });
  const rumpMat = new THREE.MeshStandardMaterial({ color: 0xe2e6ec, roughness: 0.72 });

  const rockBodyTexProps = tex
    ? { map: tex.pigeonPlumageMap, bumpMap: tex.pigeonPlumageBumpMap, bumpScale: 0.0014 }
    : {};
  const doveBodyTexProps = tex
    ? { map: tex.dovePlumageMap, bumpMap: tex.pigeonPlumageBumpMap, bumpScale: 0.001 }
    : {};

  const palettes: DanaPigeonAssetBundle['palettes'] = {
    blue_rock_pigeon: {
      body: new THREE.MeshPhysicalMaterial({
        ...rockBodyTexProps,
        color: tex ? 0xffffff : 0x8d97a4,
        roughness: 0.68,
        metalness: 0.04,
        sheen: 0.42,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(0xc8d4e3),
      }),
      wing: new THREE.MeshPhysicalMaterial({
        ...rockBodyTexProps,
        color: 0x85909f,
        roughness: 0.70,
        metalness: 0.04,
        sheen: 0.36,
        sheenRoughness: 0.68,
        sheenColor: new THREE.Color(0xb8c5d6),
      }),
      neckIridescent: new THREE.MeshPhysicalMaterial({
        color: 0x35584f,
        roughness: 0.40,
        metalness: 0.22,
        iridescence: 0.68,
        iridescenceIOR: 1.44,
        iridescenceThicknessMinimum: 260,
        iridescenceThicknessMaximum: 520,
        sheen: 0.35,
        sheenColor: new THREE.Color(0x5eb596),
      }),
      accentDark: new THREE.MeshStandardMaterial({ color: 0x262c35, roughness: 0.62, metalness: 0.06 }),
      beak: new THREE.MeshStandardMaterial({ color: 0x32353c, roughness: 0.45 }),
      feet: new THREE.MeshStandardMaterial({ color: 0xc26c62, roughness: 0.55 }),
    },
    white_dove: {
      body: new THREE.MeshPhysicalMaterial({
        ...doveBodyTexProps,
        color: 0xf7f3eb,
        roughness: 0.70,
        metalness: 0.02,
        sheen: 0.48,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(0xfffaf0),
      }),
      wing: new THREE.MeshPhysicalMaterial({
        ...doveBodyTexProps,
        color: 0xebe5d9,
        roughness: 0.72,
        metalness: 0.02,
        sheen: 0.40,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(0xf7f1e6),
      }),
      neckIridescent: new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.62, metalness: 0.04 }),
      accentDark: new THREE.MeshStandardMaterial({ color: 0xd4ccbd, roughness: 0.72 }),
      beak: new THREE.MeshStandardMaterial({ color: 0xc88074, roughness: 0.48 }),
      feet: new THREE.MeshStandardMaterial({ color: 0xc5756b, roughness: 0.55 }),
    },
    ringneck_dove: {
      body: new THREE.MeshPhysicalMaterial({
        ...doveBodyTexProps,
        color: 0xeadbc5,
        roughness: 0.72,
        metalness: 0.02,
        sheen: 0.36,
        sheenRoughness: 0.66,
        sheenColor: new THREE.Color(0xf6ecdc),
      }),
      wing: new THREE.MeshPhysicalMaterial({
        ...doveBodyTexProps,
        color: 0xd5c4ab,
        roughness: 0.74,
        metalness: 0.02,
        sheen: 0.32,
        sheenRoughness: 0.68,
        sheenColor: new THREE.Color(0xeaddca),
      }),
      neckIridescent: new THREE.MeshStandardMaterial({ color: 0x5c4b3f, roughness: 0.64 }),
      accentDark: new THREE.MeshStandardMaterial({ color: 0x4b3f36, roughness: 0.68 }),
      beak: new THREE.MeshStandardMaterial({ color: 0x4b423c, roughness: 0.48 }),
      feet: new THREE.MeshStandardMaterial({ color: 0xc0766b, roughness: 0.55 }),
    },
  };

  cachedDanaPigeonAssets = {
    torsoGeo,
    rumpPatchGeo,
    neckGeo,
    headGeo,
    cereGeo,
    beakGeo,
    eyeRingGeo,
    pupilGeo,
    tailGeo,
    tailBandGeo,
    leftWingGeo,
    rightWingGeo,
    leftCovertGeo,
    rightCovertGeo,
    leftWingBarGeo,
    rightWingBarGeo,
    thighGeo,
    tarsusGeo,
    toeGeo,
    shadowDiscGeo,
    shadowMat,
    eyeAmberMat,
    pupilMat,
    cereMat,
    rumpMat,
    palettes,
  };
  return cachedDanaPigeonAssets;
}

/**
 * Pashupatinath-style Sculpted Anatomical Temple Pigeon & Dove (`blue_rock_pigeon`,
 * `white_dove`, `ringneck_dove`) with Lathe teardrop torso, chest-integrated iridescent collar,
 * domed head, fleshy cere, curved beak, amber iris eyes, fanned tail, flush-folded airfoil wings
 * that smoothly unfold for proximity startle takeoff & gliding return, and 4-toe grounded feet.
 */
function buildDanaPigeonMesh(
  species: DanaPigeonSpecies,
  scale: number,
): Omit<DanaPigeonController, 'baseYaw' | 'lockToPerch' | 'behavior' | 'spatialEmitter'> {
  const assets = getDanaPigeonAssets();
  const pMat = assets.palettes[species];
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.userData.noMerge = true;
  root.userData.nonCollidable = true;

  // Body rig pivoted at hip height (y = 0.070) so articulated 4-toe feet stand cleanly at y = 0
  const hipY = 0.070;
  const bodyCenterOffsetY = 0.048;
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = hipY;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(assets.torsoGeo, pMat.body);
  torso.position.y = bodyCenterOffsetY;
  torso.rotation.x = -0.14;
  torso.castShadow = true;
  bodyPivot.add(torso);

  if (species === 'blue_rock_pigeon') {
    const rump = new THREE.Mesh(assets.rumpPatchGeo, assets.rumpMat);
    rump.position.set(0, bodyCenterOffsetY + 0.028, -0.068);
    rump.rotation.x = -0.18;
    bodyPivot.add(rump);
  }

  // Chest-integrated Head & Iridescent Neck Pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, bodyCenterOffsetY + 0.044, 0.082);

  const neck = new THREE.Mesh(assets.neckGeo, pMat.neckIridescent);
  neck.position.set(0, 0.018, 0.008);
  neck.rotation.x = 0.30;
  headPivot.add(neck);

  const head = new THREE.Mesh(assets.headGeo, pMat.body);
  head.position.set(0, 0.048, 0.024);
  head.castShadow = true;
  headPivot.add(head);

  const cere = new THREE.Mesh(assets.cereGeo, assets.cereMat);
  cere.position.set(0, 0.049, 0.058);
  const beak = new THREE.Mesh(assets.beakGeo, pMat.beak);
  beak.position.set(0, 0.043, 0.075);
  beak.rotation.x = 0.22;
  headPivot.add(cere, beak);

  for (const ex of [-0.028, 0.028]) {
    const eye = new THREE.Mesh(assets.eyeRingGeo, assets.eyeAmberMat);
    eye.position.set(ex, 0.056, 0.038);
    const pupil = new THREE.Mesh(assets.pupilGeo, assets.pupilMat);
    pupil.position.set(ex * 1.06, 0.056, 0.040);
    headPivot.add(eye, pupil);
  }
  bodyPivot.add(headPivot);

  // Fanned Tail Feathers + Dark Sub-Terminal Band
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, bodyCenterOffsetY + 0.006, -0.104);
  tailPivot.rotation.x = -0.10;
  const tailMain = new THREE.Mesh(assets.tailGeo, pMat.wing);
  const tailBand = new THREE.Mesh(assets.tailBandGeo, pMat.accentDark);
  tailBand.position.set(0, 0.001, -0.128);
  tailPivot.add(tailMain, tailBand);
  bodyPivot.add(tailPivot);

  // Full-Span Sculpted Airfoil Wings (flush-folded at rest, unfold for flight)
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(0.044, bodyCenterOffsetY + 0.020, 0.030);
  const lMain = new THREE.Mesh(assets.leftWingGeo, pMat.wing);
  lMain.castShadow = true;
  const lCov = new THREE.Mesh(assets.leftCovertGeo, pMat.accentDark);
  lCov.position.set(0.004, 0.008, 0.006);
  const lBar = new THREE.Mesh(assets.leftWingBarGeo, pMat.accentDark);
  lBar.scale.set(1.0, 0.45, 1.0);
  lBar.position.set(0.075, 0.006, -0.028);
  leftWingPivot.add(lMain, lCov, lBar);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(-0.044, bodyCenterOffsetY + 0.020, 0.030);
  const rMain = new THREE.Mesh(assets.rightWingGeo, pMat.wing);
  rMain.castShadow = true;
  const rCov = new THREE.Mesh(assets.rightCovertGeo, pMat.accentDark);
  rCov.position.set(-0.004, 0.008, 0.006);
  const rBar = new THREE.Mesh(assets.rightWingBarGeo, pMat.accentDark);
  rBar.scale.set(1.0, 0.45, 1.0);
  rBar.position.set(-0.075, 0.006, -0.028);
  rightWingPivot.add(rMain, rCov, rBar);

  leftWingPivot.quaternion.copy(_danaFoldLeftQuat);
  rightWingPivot.quaternion.copy(_danaFoldRightQuat);
  leftWingPivot.scale.set(0.72, 1.0, 0.88);
  rightWingPivot.scale.set(0.72, 1.0, 0.88);
  bodyPivot.add(leftWingPivot, rightWingPivot);

  // Articulated Hip Leg Pivots + Splayed 4-Toe Feet grounded cleanly at y = 0.000
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(0.024, hipY, -0.002);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-0.024, hipY, -0.002);

  for (const legPivot of [leftLegPivot, rightLegPivot]) {
    const thigh = new THREE.Mesh(assets.thighGeo, pMat.body);
    thigh.position.set(0, -0.006, 0);
    thigh.rotation.x = 0.16;

    const tarsus = new THREE.Mesh(assets.tarsusGeo, pMat.feet);
    tarsus.position.set(0, -0.041, 0.002);
    tarsus.rotation.x = -0.10;
    legPivot.add(thigh, tarsus);

    for (const toeAngle of [-0.36, 0, 0.36]) {
      const toe = new THREE.Mesh(assets.toeGeo, pMat.feet);
      toe.position.set(
        Math.sin(toeAngle) * 0.011,
        -0.064,
        0.014 + Math.cos(toeAngle) * 0.006,
      );
      toe.rotation.y = toeAngle;
      legPivot.add(toe);
    }
    const hallux = new THREE.Mesh(assets.toeGeo, pMat.feet);
    hallux.scale.set(0.9, 0.9, 0.65);
    hallux.position.set(0, -0.064, -0.010);
    legPivot.add(hallux);
  }
  root.add(leftLegPivot, rightLegPivot);

  const shadowMesh = new THREE.Mesh(assets.shadowDiscGeo, assets.shadowMat);
  shadowMesh.position.set(0, 0.002, 0.01);
  root.add(shadowMesh);

  root.traverse((c) => {
    c.userData.noMerge = true;
    c.userData.nonCollidable = true;
  });

  return {
    root,
    bodyPivot,
    headPivot,
    leftWingPivot,
    rightWingPivot,
    leftLegPivot,
    rightLegPivot,
    tailPivot,
    shadowMesh,
  };
}

/**
 * Museum-Grade Carved Makrana Marble Sacred Dana (Bird-Feeding) Pedestal & Flock:
 * - Stepped chamfered square Makrana marble plinth with deep-teal serpentine & bronze Mithila medallions
 * - 64-segment seamless lathe Kalash baluster shaft with carved flutes, brass astragal bead collars,
 *   double-tier sculpted 3D lotus calyx petals, gilded brass bowl rim fillet, and ZERO UV seam tears
 * - Multi-grain seed mound (procedural millet/corn/rice/sorghum albedo + bump) + ~180 3D scattered grains
 * - Fresh ruffled marigold blossom offerings + turned brass katori bowl with clear drinking water
 * - 4 anatomical articulated temple rock pigeons & white peace dove perched/foraging with live animation
 */
export function createDanaBirdFeederPedestal(options: {
  tealMat: THREE.Material;
  goldMat: THREE.Material;
  bronzeMat: THREE.Material;
  terracottaMat: THREE.Material;
  marigoldMat: THREE.Material;
  animatedNodes?: THREE.Object3D[];
}): THREE.Group {
  const { tealMat, goldMat, bronzeMat, terracottaMat, marigoldMat, animatedNodes } = options;
  const g = new THREE.Group();
  g.name = 'JanakiDanaBirdFeederPedestal';
  // Prevent global world-box UV projection from slicing diagonal panel borders across curved marble lathe faces
  g.userData.noMerge = true;

  const tex = getDanaPedestalTextures();
  const carvedMarbleMat = new THREE.MeshPhysicalMaterial({
    ...(tex
      ? {
          map: tex.marbleMap,
          bumpMap: tex.marbleBumpMap,
          bumpScale: 0.004,
        }
      : {}),
    color: tex ? 0xffffff : 0xeee8db,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.22,
    clearcoatRoughness: 0.34,
  });

  const grainMoundMat = new THREE.MeshStandardMaterial({
    ...(tex
      ? {
          map: tex.grainMap,
          bumpMap: tex.grainBumpMap,
          bumpScale: 0.016,
        }
      : {}),
    color: tex ? 0xffffff : 0xd69a34,
    roughness: 0.88,
    metalness: 0.0,
  });

  const saffronPetalMat = new THREE.MeshStandardMaterial({
    color: 0xff8c18,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  const seedGoldMat = new THREE.MeshStandardMaterial({ color: 0xe6b544, roughness: 0.56 });
  const seedRedMat = new THREE.MeshStandardMaterial({ color: 0x9c4626, roughness: 0.64 });
  const seedRiceMat = new THREE.MeshStandardMaterial({ color: 0xdfca8c, roughness: 0.60 });

  // -------------------------------------------------------------------------
  // 1. Stepped Carved Square Makrana Plinth (y = 0.000..0.215m, collidable base)
  // -------------------------------------------------------------------------
  const subPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.056, 0.96), carvedMarbleMat);
  subPlinth.position.y = 0.028;
  subPlinth.castShadow = true;
  subPlinth.receiveShadow = true;

  const dadoBlock = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.124, 0.84), carvedMarbleMat);
  dadoBlock.position.y = 0.118;
  dadoBlock.castShadow = true;
  dadoBlock.receiveShadow = true;

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.036, 0.88), carvedMarbleMat);
  plinthCap.position.y = 0.198;
  plinthCap.castShadow = true;
  plinthCap.receiveShadow = true;

  const plinthCapTrim = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.014, 0.90), tealMat);
  plinthCapTrim.position.y = 0.184;
  plinthCapTrim.userData.nonCollidable = true;

  g.add(subPlinth, dadoBlock, plinthCap, plinthCapTrim);

  // Carved Mithila inlay dado panels, bronze rosettes, and corner brass studs on all 4 plinth faces
  for (let side = 0; side < 4; side++) {
    const a = (side / 4) * Math.PI * 2;
    const face = new THREE.Group();
    face.position.set(Math.sin(a) * 0.422, 0.118, Math.cos(a) * 0.422);
    face.rotation.y = a;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.092, 0.012), tealMat);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.068, 0.016), carvedMarbleMat);
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.012, 16), bronzeMat);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.z = 0.008;
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), goldMat);
    boss.scale.set(1, 1, 0.55);
    boss.position.z = 0.015;

    for (const dx of [-0.18, 0.18]) {
      const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.014), terracottaMat);
      diamond.position.set(dx, 0, 0.008);
      diamond.rotation.z = Math.PI / 4;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), goldMat);
      dot.position.set(dx, 0, 0.015);
      face.add(diamond, dot);
    }

    face.add(frame, tablet, rosette, boss);
    face.traverse((c) => {
      c.userData.nonCollidable = true;
    });
    g.add(face);

    // Corner brass lotus finial stud on plinth deck
    const cornerAng = a + Math.PI / 4;
    const studBase = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.014, 12), bronzeMat);
    studBase.position.set(Math.sin(cornerAng) * 0.525, 0.223, Math.cos(cornerAng) * 0.525);
    const studBud = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), goldMat);
    studBud.scale.set(1, 1.35, 1);
    studBud.position.set(Math.sin(cornerAng) * 0.525, 0.238, Math.cos(cornerAng) * 0.525);
    studBase.userData.nonCollidable = true;
    studBud.userData.nonCollidable = true;
    g.add(studBase, studBud);
  }

  // -------------------------------------------------------------------------
  // 2. Sculpted 64-Segment Makrana Marble Kalash Pedestal & Flared Feeding Bowl
  // -------------------------------------------------------------------------
  const pedestalPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.215),
    new THREE.Vector2(0.325, 0.215),
    new THREE.Vector2(0.325, 0.242),
    new THREE.Vector2(0.285, 0.268),
    new THREE.Vector2(0.242, 0.292),
    new THREE.Vector2(0.265, 0.345),
    new THREE.Vector2(0.232, 0.405),
    new THREE.Vector2(0.165, 0.475),
    new THREE.Vector2(0.132, 0.545),
    new THREE.Vector2(0.165, 0.615),
    new THREE.Vector2(0.212, 0.685),
    new THREE.Vector2(0.185, 0.745),
    new THREE.Vector2(0.145, 0.795),
    new THREE.Vector2(0.175, 0.845),
    new THREE.Vector2(0.315, 0.925),
    new THREE.Vector2(0.455, 1.015),
    new THREE.Vector2(0.528, 1.085),
    new THREE.Vector2(0.548, 1.115),
    new THREE.Vector2(0.535, 1.132),
    new THREE.Vector2(0.492, 1.134),
    new THREE.Vector2(0.468, 1.112),
    new THREE.Vector2(0.385, 1.062),
    new THREE.Vector2(0.215, 1.032),
    new THREE.Vector2(0.0, 1.024),
  ];
  const pedestalGeo = createHitiSeamlessLatheGeo(pedestalPts, 64, 4, 2);
  const pedestalMesh = new THREE.Mesh(pedestalGeo, carvedMarbleMat);
  pedestalMesh.castShadow = true;
  pedestalMesh.receiveShadow = true;
  g.add(pedestalMesh);

  // Carved Flush Makrana Lotus Petal Collar on Lower Bell + Kumbha Pietra-Dura Equator Band
  const lowerBellPetalGeo = createHitiSpoonPetalGeo(0.086, 0.128, 0.015);
  for (let fi = 0; fi < 12; fi++) {
    const a = (fi / 12) * Math.PI * 2;
    const bellPetal = new THREE.Mesh(lowerBellPetalGeo, carvedMarbleMat);
    bellPetal.position.set(Math.sin(a) * 0.278, 0.264, Math.cos(a) * 0.278);
    bellPetal.rotation.set(-0.28, a, 0, 'YXZ');
    bellPetal.userData.nonCollidable = true;
    g.add(bellPetal);
  }

  const kumbhaTealRing = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.0085, 10, 48), tealMat);
  kumbhaTealRing.rotation.x = Math.PI / 2;
  kumbhaTealRing.position.y = 0.685;
  kumbhaTealRing.userData.nonCollidable = true;
  const kumbhaMoldTop = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.0065, 8, 48), carvedMarbleMat);
  kumbhaMoldTop.rotation.x = Math.PI / 2;
  kumbhaMoldTop.position.y = 0.722;
  kumbhaMoldTop.userData.nonCollidable = true;
  const kumbhaMoldBot = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.0065, 8, 48), carvedMarbleMat);
  kumbhaMoldBot.rotation.x = Math.PI / 2;
  kumbhaMoldBot.position.y = 0.648;
  kumbhaMoldBot.userData.nonCollidable = true;
  g.add(kumbhaTealRing, kumbhaMoldTop, kumbhaMoldBot);

  const kumbhaDiamondGeo = new THREE.BoxGeometry(0.018, 0.018, 0.008);
  const kumbhaGemGeo = new THREE.SphereGeometry(0.0055, 8, 6);
  for (let bi = 0; bi < 12; bi++) {
    const ba = ((bi + 0.5) / 12) * Math.PI * 2;
    const gemPanel = new THREE.Group();
    gemPanel.position.set(Math.sin(ba) * 0.219, 0.685, Math.cos(ba) * 0.219);
    gemPanel.rotation.y = ba;
    const diamond = new THREE.Mesh(kumbhaDiamondGeo, terracottaMat);
    diamond.rotation.z = Math.PI / 4;
    const gem = new THREE.Mesh(kumbhaGemGeo, goldMat);
    gem.position.z = 0.004;
    gemPanel.add(diamond, gem);
    gemPanel.traverse((c) => {
      c.userData.nonCollidable = true;
    });
    g.add(gemPanel);
  }

  // Concentric Cast-Brass & Teal Astragal Bead Collars
  for (const [ry, rad, tube, beadCount] of [
    [0.246, 0.312, 0.011, 28],
    [0.545, 0.140, 0.012, 18],
    [0.795, 0.152, 0.012, 20],
  ] as Array<[number, number, number, number]>) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 10, 48), bronzeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    ring.userData.nonCollidable = true;
    g.add(ring);

    const beadGeo = new THREE.SphereGeometry(0.0085, 8, 6);
    for (let bi = 0; bi < beadCount; bi++) {
      const ba = (bi / beadCount) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, goldMat);
      bead.position.set(Math.sin(ba) * (rad + tube * 0.8), ry, Math.cos(ba) * (rad + tube * 0.8));
      bead.userData.nonCollidable = true;
      g.add(bead);
    }
  }

  // Double-Tier Sculpted 3D Lotus Calyx Petals Cradling Bowl Underside + Brass Rim Fillet
  const bowlPetalGeo = createHitiSpoonPetalGeo(0.115, 0.195, 0.025);
  for (let pi = 0; pi < 16; pi++) {
    const a0 = (pi / 16) * Math.PI * 2;
    const lp = new THREE.Mesh(bowlPetalGeo, terracottaMat);
    lp.scale.set(0.84, 0.82, 0.88);
    lp.position.set(Math.sin(a0) * 0.195, 0.835, Math.cos(a0) * 0.195);
    lp.rotation.set(0.95, a0, 0, 'YXZ');
    lp.userData.nonCollidable = true;
    g.add(lp);

    const a1 = ((pi + 0.5) / 16) * Math.PI * 2;
    const up = new THREE.Mesh(bowlPetalGeo, carvedMarbleMat);
    up.scale.set(1.06, 1.05, 1.05);
    up.position.set(Math.sin(a1) * 0.315, 0.915, Math.cos(a1) * 0.315);
    up.rotation.set(0.86, a1, 0, 'YXZ');
    up.userData.nonCollidable = true;
    g.add(up);

    // Pendant brass lotus drop bud under rim lip
    const dropBud = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), goldMat);
    dropBud.scale.set(0.85, 1.35, 0.85);
    dropBud.position.set(Math.sin(a1) * 0.530, 1.076, Math.cos(a1) * 0.530);
    dropBud.userData.nonCollidable = true;
    g.add(dropBud);
  }

  const tealBowlInlay = new THREE.Mesh(new THREE.TorusGeometry(0.542, 0.011, 10, 64), tealMat);
  tealBowlInlay.rotation.x = Math.PI / 2;
  tealBowlInlay.position.y = 1.102;
  tealBowlInlay.userData.nonCollidable = true;

  const brassRimFillet = new THREE.Mesh(new THREE.TorusGeometry(0.514, 0.0095, 10, 64), goldMat);
  brassRimFillet.rotation.x = Math.PI / 2;
  brassRimFillet.position.y = 1.135;
  brassRimFillet.userData.nonCollidable = true;
  g.add(tealBowlInlay, brassRimFillet);

  // -------------------------------------------------------------------------
  // 3. Multi-Grain Dana Seed Pile + 3D Scattered Grains + Marigolds + Water Katori
  // -------------------------------------------------------------------------
  // Sculpted displaced grain mound (48x14 polar dome with organic bird-peck craters)
  const moundGeo = new THREE.SphereGeometry(0.365, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const mPos = moundGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const y = mPos.getY(i);
    const z = mPos.getZ(i);
    const r = Math.hypot(x, z) / 0.365;
    const angle = Math.atan2(z, x);
    // Natural conical grain angle-of-repose + peck depressions where pigeons dine
    const baseH = Math.pow(Math.max(0, 1 - r), 1.35) * 0.068;
    const microRipple = Math.sin(angle * 7 + r * 14) * 0.0025 * (1 - r * 0.6);
    const peckPit1 = Math.exp(-((x + 0.11) * (x + 0.11) + (z - 0.07) * (z - 0.07)) / 0.0036) * 0.014;
    const peckPit2 = Math.exp(-((x - 0.08) * (x - 0.08) + (z + 0.06) * (z + 0.06)) / 0.0032) * 0.012;
    mPos.setY(i, Math.max(0.002, (y > 0.001 ? baseH + microRipple - peckPit1 - peckPit2 : 0)));
  }
  moundGeo.computeVertexNormals();
  const moundMesh = new THREE.Mesh(moundGeo, grainMoundMat);
  moundMesh.position.set(0.055, 1.028, -0.045);
  moundMesh.receiveShadow = true;
  moundMesh.castShadow = true;
  moundMesh.userData.nonCollidable = true;
  g.add(moundMesh);

  // Turned 32-Segment Brass Drinking Water Katori Cup tucked neatly beside grain mound
  const katoriPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.010),
    new THREE.Vector2(0.056, -0.010),
    new THREE.Vector2(0.058, 0.006),
    new THREE.Vector2(0.086, 0.024),
    new THREE.Vector2(0.096, 0.048),
    new THREE.Vector2(0.090, 0.051),
    new THREE.Vector2(0.080, 0.036),
    new THREE.Vector2(0.048, 0.010),
    new THREE.Vector2(0.0, 0.008),
  ];
  const katoriCup = new THREE.Mesh(createHitiSeamlessLatheGeo(katoriPts, 32, 1, 1), bronzeMat);
  katoriCup.position.set(-0.20, 1.040, 0.13);
  katoriCup.userData.nonCollidable = true;
  const katoriRim = new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.004, 8, 32), goldMat);
  katoriRim.rotation.x = Math.PI / 2;
  katoriRim.position.set(-0.20, 1.090, 0.13);
  katoriRim.userData.nonCollidable = true;

  const katoriWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x3ecae0,
    roughness: 0.03,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.86,
  });
  const katoriWaterGeo = new THREE.CircleGeometry(0.082, 28);
  const kwUv = katoriWaterGeo.getAttribute('uv');
  if (kwUv) katoriWaterGeo.setAttribute('uv1', kwUv.clone());
  const katoriWater = new THREE.Mesh(katoriWaterGeo, katoriWaterMat);
  katoriWater.rotation.x = -Math.PI / 2;
  katoriWater.position.set(-0.20, 1.078, 0.13);
  katoriWater.userData.noLocalMerge = true;
  katoriWater.userData.nonCollidable = true;
  g.add(katoriCup, katoriRim, katoriWater);

  // 4 Fresh Ruffled Marigold Offering Blossoms + Loose Petals on the rim shoulder
  const miniPetalGeo = createHitiSpoonPetalGeo(0.012, 0.022, 0.006);
  const addMiniMarigold = (mx: number, my: number, mz: number, sc: number, rotSeed: number) => {
    const mg = new THREE.Group();
    mg.position.set(mx, my, mz);
    mg.scale.setScalar(sc);
    for (let w = 0; w < 3; w++) {
      const cnt = 8 - w * 2;
      for (let pi = 0; pi < cnt; pi++) {
        const a = (pi / cnt) * Math.PI * 2 + w * 0.4 + rotSeed;
        const p = new THREE.Mesh(miniPetalGeo, w === 2 ? saffronPetalMat : marigoldMat);
        p.scale.setScalar(1.0 - w * 0.22);
        p.position.set(Math.sin(a) * (0.014 - w * 0.004), 0.005 + w * 0.004, Math.cos(a) * (0.014 - w * 0.004));
        p.rotation.set(0.95 - w * 0.35, a, 0, 'YXZ');
        mg.add(p);
      }
    }
    mg.traverse((c) => {
      c.userData.nonCollidable = true;
    });
    g.add(mg);
  };
  addMiniMarigold(0.29, 1.044, 0.25, 1.0, 0.3);
  addMiniMarigold(0.34, 1.050, 0.17, 0.88, 1.4);
  addMiniMarigold(-0.14, 1.044, -0.32, 0.92, 2.2);
  addMiniMarigold(-0.32, 0.218, 0.34, 1.05, 0.9);

  // ~180 3D Grains scattered over the mound, bare tray edges, and spilled on the marble plinth deck!
  const seedGeo = new THREE.SphereGeometry(0.0055, 6, 5);
  let sr = 94127;
  const nRand = () => {
    sr = (sr * 1664525 + 1013904223) >>> 0;
    return sr / 4294967296;
  };
  for (let si = 0; si < 180; si++) {
    const sMat = si % 4 === 0 ? seedRedMat : si % 3 === 0 ? seedRiceMat : seedGoldMat;
    const grain = new THREE.Mesh(seedGeo, sMat);
    if (si < 135) {
      // Seeds across the tray & grain pile surface
      const ang = nRand() * Math.PI * 2;
      const rad = 0.02 + Math.pow(nRand(), 0.7) * 0.39;
      const gx = 0.045 + Math.cos(ang) * rad;
      const gz = -0.035 + Math.sin(ang) * rad;
      // Avoid clipping inside water katori cup
      if (Math.hypot(gx + 0.20, gz - 0.13) < 0.115) continue;
      const dFromMound = Math.hypot(gx - 0.055, gz + 0.045) / 0.365;
      const gy = dFromMound < 1.0 ? 1.032 + Math.pow(1 - dFromMound, 1.35) * 0.068 : 1.035 + (Math.hypot(gx, gz) - 0.21) * 0.14;
      grain.position.set(gx, gy, gz);
    } else {
      // Spilled grains on lower stepped Makrana marble plinth deck for ground-foraging pigeon!
      const gx = (nRand() > 0.25 ? 0.23 : -0.26) + (nRand() - 0.5) * 0.18;
      const gz = 0.20 + (nRand() - 0.5) * 0.18;
      if (Math.hypot(gx, gz) < 0.335 || Math.hypot(gx, gz) > 0.43) continue;
      grain.position.set(gx, 0.219, gz);
    }
    grain.scale.set(0.85 + nRand() * 0.7, 0.55 + nRand() * 0.3, 1.2 + nRand() * 0.9);
    grain.rotation.set(nRand() * 0.5, nRand() * Math.PI * 2, nRand() * 0.5);
    grain.userData.nonCollidable = true;
    g.add(grain);
  }

  // Merge all static decorative & marble components locally per material (preserving custom seamless UVs + uv1!)
  mergeHitiStaticSubtree(g);

  // -------------------------------------------------------------------------
  // 4. Pashupatinath-Style Anatomical Pigeons & Interactive Startle Flight Flock
  // -------------------------------------------------------------------------
  const danaFlockGroup = new THREE.Group();
  danaFlockGroup.name = 'JanakiDanaPigeonsFlock';
  danaFlockGroup.userData.noMerge = true;
  danaFlockGroup.userData.nonCollidable = true;
  g.add(danaFlockGroup);

  const flockCoordinator = new PigeonFlockCoordinator({
    flockStartleRadius: 4.5,
  });
  danaFlockGroup.userData.flockCoordinator = flockCoordinator;

  const danaPigeonSpecs: Array<{
    id: string;
    species: DanaPigeonSpecies;
    x: number;
    y: number;
    z: number;
    scale: number;
    yaw: number;
    phase: number;
    lockToPerch: boolean;
  }> = [
    {
      id: 'janaki-dana-rim-left',
      species: 'blue_rock_pigeon',
      x: -0.37,
      y: 1.134,
      z: 0.35,
      scale: 0.96,
      yaw: 2.38,
      phase: 0.4,
      lockToPerch: true,
    },
    {
      id: 'janaki-dana-rim-right',
      species: 'blue_rock_pigeon',
      x: 0.36,
      y: 1.134,
      z: -0.36,
      scale: 0.92,
      yaw: -0.78,
      phase: 1.9,
      lockToPerch: true,
    },
    {
      id: 'janaki-dana-tray-dove',
      species: 'white_dove',
      x: -0.08,
      y: 1.036,
      z: 0.22,
      scale: 0.86,
      yaw: -1.95,
      phase: 3.1,
      lockToPerch: true,
    },
    {
      id: 'janaki-dana-plinth-dove',
      species: 'ringneck_dove',
      x: 0.31,
      y: 0.216,
      z: 0.25,
      scale: 0.90,
      yaw: -2.35,
      phase: 4.6,
      lockToPerch: true,
    },
  ];

  const danaPigeons: DanaPigeonController[] = [];
  const danaBehaviors: PigeonBehaviorState[] = [];

  for (const spec of danaPigeonSpecs) {
    const bird = buildDanaPigeonMesh(spec.species, spec.scale);
    const behavior = createPigeonBehaviorState(spec.x, spec.y, spec.z, spec.phase, spec.yaw);
    behavior.seedTargetX = spec.x;
    behavior.seedTargetZ = spec.z;
    behavior.subState = 'peck';

    bird.root.position.set(spec.x, spec.y, spec.z);
    bird.root.rotation.order = 'YXZ';
    bird.root.rotation.y = spec.yaw;

    const spatialEmitter = new PigeonSpatialSoundEmitter(
      spec.id,
      spec.phase + 2.0,
      spec.x,
      spec.y,
      spec.z,
    );
    bird.root.userData.spatialSoundEmitter = spatialEmitter;
    bird.root.userData.pigeonState = behavior.pigeonState;
    bird.root.userData.pigeonLifecycleState = behavior.state;
    danaFlockGroup.add(bird.root);

    const ctrl: DanaPigeonController = {
      ...bird,
      baseYaw: spec.yaw,
      lockToPerch: spec.lockToPerch,
      behavior,
      spatialEmitter,
    };
    danaPigeons.push(ctrl);
    danaBehaviors.push(behavior);
  }

  const normalizeAngleDelta = (target: number, current: number) => {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  };

  const stepResults: Array<ReturnType<typeof stepPigeonBehavior>> = [];
  const initialStartled: number[] = [];

  const updateDanaPigeons = (env: BirdEnvironmentState) => {
    const dt = Math.max(0.008, Math.min(0.05, env.dt ?? 0.016));
    const elapsed = env.elapsed ?? 0;
    const isPlaying = env.isPlaying !== false;
    const hasPlayer =
      isPlaying &&
      typeof env.playerX === 'number' &&
      typeof env.playerZ === 'number';

    let px = 0;
    let py = 0;
    let pz = 0;
    if (hasPlayer) {
      g.updateWorldMatrix(true, false);
      _danaPlayerLocal.set(env.playerX!, env.playerY ?? 0, env.playerZ!);
      g.worldToLocal(_danaPlayerLocal);
      px = _danaPlayerLocal.x;
      py = _danaPlayerLocal.y;
      pz = _danaPlayerLocal.z;
    }

    stepResults.length = 0;
    initialStartled.length = 0;

    // Pass 1: Step each bird & keep perched birds safely anchored to bowl rim / plinth spots
    for (let i = 0; i < danaPigeons.length; i++) {
      const pg = danaPigeons[i];
      const b = pg.behavior;

      if (pg.lockToPerch && b.pigeonState === 'pecking/idle') {
        if (b.subState === 'walk') {
          b.subState = 'peck';
        }
        b.x = b.homeX;
        b.z = b.homeZ;
        b.seedTargetX = b.homeX;
        b.seedTargetZ = b.homeZ;
      }

      const res = stepPigeonBehavior(b, {
        dt,
        elapsed,
        playerX: hasPlayer ? px : undefined,
        playerY: hasPlayer ? py : undefined,
        playerZ: hasPlayer ? pz : undefined,
        playerForwardX: env.playerForwardX,
        playerForwardZ: env.playerForwardZ,
        isPlaying,
        maxVerticalFlushDiff: 3.4,
      });
      stepResults.push(res);
      if (res.triggeredFlyAway) {
        initialStartled.push(i);
      }
    }

    if (hasPlayer && initialStartled.length > 0) {
      flockCoordinator.propagateSimultaneousStartle(danaBehaviors, initialStartled, px, pz);
    }

    let cooCandidate: { pan: number; gain: number } | null = null;
    let flushCount = 0;
    let flushPanSum = 0;

    // Pass 2: Enforce accurate return landing onto perches, emit spatial audio, & update articulated joints
    for (let i = 0; i < danaPigeons.length; i++) {
      const pg = danaPigeons[i];
      const b = pg.behavior;
      const res = stepResults[i];

      if (b.state === 'returning') {
        b.seedTargetX = b.homeX;
        b.seedTargetZ = b.homeZ;
      }
      if (pg.lockToPerch && b.pigeonState === 'pecking/idle') {
        b.x = b.homeX;
        b.z = b.homeZ;
        b.y = b.homeY;
        b.leftLegSwing = 0;
        b.rightLegSwing = 0;
        b.yaw += normalizeAngleDelta(pg.baseYaw, b.yaw) * Math.min(1, dt * 6.0);
      }

      const clampedY = Math.max(b.homeY, b.y);
      pg.root.userData.pigeonState = b.pigeonState;
      pg.root.userData.pigeonLifecycleState = b.state;

      _danaBirdWorld.set(b.x, clampedY, b.z);
      g.localToWorld(_danaBirdWorld);

      const emitterRes = pg.spatialEmitter.update({
        dt,
        elapsed,
        pigeonState: b.pigeonState,
        worldX: _danaBirdWorld.x,
        worldY: _danaBirdWorld.y,
        worldZ: _danaBirdWorld.z,
        distToPlayer: res.distToPlayer,
        isNearby: res.isNearby,
        isPlaying,
        pan: res.pan,
        distanceGain: res.distanceGain,
        callbacks: {
          onCoo: env.onSpatialCoo,
          onWingFlap: env.onSpatialWingFlap,
        },
      });

      if (res.triggeredCoo || emitterRes.triggeredCoo) {
        cooCandidate = { pan: res.pan, gain: res.distanceGain };
      }
      if (res.triggeredFlyAway || emitterRes.triggeredWingFlap) {
        flushCount++;
        flushPanSum += res.pan;
      }

      pg.root.position.set(b.x, clampedY, b.z);
      const isGroundedState = b.pigeonState === 'pecking/idle';
      pg.root.rotation.order = 'YXZ';
      pg.root.rotation.set(isGroundedState ? 0 : b.bodyPitch, b.yaw, b.bodyRoll);

      pg.bodyPivot.position.y = 0.070 + b.bodyYOffset;
      pg.bodyPivot.rotation.x = isGroundedState ? Math.max(0, b.bodyPitch) : 0;
      pg.headPivot.position.z = 0.082 + b.headBobZ;
      pg.headPivot.rotation.set(b.headPitch, b.headYaw, 0);
      pg.tailPivot.rotation.x = b.tailPitch;

      pg.leftLegPivot.position.y = 0.070 + Math.abs(b.leftLegSwing) * 0.020 + b.bodyYOffset;
      pg.rightLegPivot.position.y = 0.070 + Math.abs(b.rightLegSwing) * 0.020 + b.bodyYOffset;
      pg.leftLegPivot.rotation.x = b.leftLegSwing;
      pg.rightLegPivot.rotation.x = b.rightLegSwing;

      if (b.wingSpread <= 0.001) {
        pg.leftWingPivot.quaternion.copy(_danaFoldLeftQuat);
        pg.rightWingPivot.quaternion.copy(_danaFoldRightQuat);
        pg.leftWingPivot.scale.set(0.72, 1.0, 0.88);
        pg.rightWingPivot.scale.set(0.72, 1.0, 0.88);
      } else {
        _danaSpreadEuler.set(0, 0, b.wingFlapAngle, 'YXZ');
        _danaSpreadLeftQuat.setFromEuler(_danaSpreadEuler);
        _danaSpreadEuler.set(0, 0, -b.wingFlapAngle, 'YXZ');
        _danaSpreadRightQuat.setFromEuler(_danaSpreadEuler);

        pg.leftWingPivot.quaternion.copy(_danaFoldLeftQuat).slerp(_danaSpreadLeftQuat, b.wingSpread);
        pg.rightWingPivot.quaternion.copy(_danaFoldRightQuat).slerp(_danaSpreadRightQuat, b.wingSpread);
        const sx = THREE.MathUtils.lerp(0.72, 1.0, b.wingSpread);
        const sz = THREE.MathUtils.lerp(0.88, 1.0, b.wingSpread);
        pg.leftWingPivot.scale.set(sx, 1.0, sz);
        pg.rightWingPivot.scale.set(sx, 1.0, sz);
      }

      if (pg.shadowMesh) {
        const altAbovePerch = Math.max(0, clampedY - b.homeY);
        pg.shadowMesh.visible = altAbovePerch < 0.06 && isGroundedState;
      }
    }

    if (flushCount > 0) {
      env.onFlyAway?.(flushPanSum / flushCount, flushCount);
    } else if (cooCandidate) {
      env.onProximityCoo?.(cooCandidate.pan, cooCandidate.gain);
    }
  };

  danaFlockGroup.userData.pigeons = danaPigeons;
  danaFlockGroup.userData.onEnvironmentUpdate = updateDanaPigeons;
  danaFlockGroup.userData.onFlickerUpdate = (elapsed: number) => {
    _defaultDanaBirdEnv.elapsed = elapsed;
    updateDanaPigeons(_defaultDanaBirdEnv);
  };
  updateDanaPigeons(_defaultDanaBirdEnv);

  if (animatedNodes) {
    animatedNodes.push(danaFlockGroup);
  }

  return g;
}


