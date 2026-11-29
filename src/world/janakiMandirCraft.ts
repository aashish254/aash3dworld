import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Shared reusable geometry cache for high-detail turned & sculpted Nepali sacred architecture,
 * brass oil lamps, sanctum murtis, temple bells, gajur finials, and stone guardian lions.
 */

export const SACRED_FLAME_UNIFORM_TIME = { value: 0 };

export function updateSacredFlameTime(elapsed: number): void {
  SACRED_FLAME_UNIFORM_TIME.value = elapsed;
}

/**
 * Welds vertex normals across the phi=0 / phi=2π seam of a LatheGeometry so
 * metallic and polished marble cylinders wrap reflections seamlessly with zero vertical crease.
 */
function weldLatheSeamNormals(geo: THREE.LatheGeometry, radialSegs: number): THREE.LatheGeometry {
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
  shape.bezierCurveTo(0.055, 0.015, 0.068, 0.075, 0.036, 0.125);
  shape.quadraticCurveTo(0.014, 0.158, 0, 0.175);
  shape.quadraticCurveTo(-0.014, 0.158, -0.036, 0.125);
  shape.bezierCurveTo(-0.068, 0.075, -0.055, 0.015, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.007);
  // Subtle outward cup curvature along Y
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / 0.175, 0, 1);
    const curveZ = Math.sin(t * Math.PI * 0.85) * 0.018 - Math.pow(t, 2) * 0.012;
    pos.setZ(i, pos.getZ(i) + curveZ);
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
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.44, 0.08),
    new THREE.Vector2(0.58, 0.24),
    new THREE.Vector2(0.52, 0.44),
    new THREE.Vector2(0.38, 0.68),
    new THREE.Vector2(0.22, 0.94),
    new THREE.Vector2(0.09, 1.24),
    new THREE.Vector2(0.02, 1.42),
    new THREE.Vector2(0.0, 1.48),
  ];
  cachedFlameGeo = new THREE.LatheGeometry(pts, 20);
  cachedFlameGeo.computeVertexNormals();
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
      const falloff = r2 >= 1 ? 0 : Math.pow(1 - r2, 2.4) * Math.exp(-r2 * 3.8);
      const aVal = Math.round(THREE.MathUtils.clamp(falloff * 255, 0, 255));
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 178;
      data[idx + 2] = 62;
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
        vec4 gOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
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
        float rimCatch = smoothstep(0.86, 0.99, gEmRad) * 0.18;
        totalEmissiveRadiance = vec3(1.0, 0.56, 0.09) * (0.28 + innerGlow * 1.45 + rimCatch);`,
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
`;

let cachedFlameBodyMat: THREE.ShaderMaterial | null = null;
export function getFlameBodyShaderMat(): THREE.ShaderMaterial {
  if (cachedFlameBodyMat) return cachedFlameBodyMat;
  cachedFlameBodyMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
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
        vAngle = atan(position.z, position.x);
        vec4 originW = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float seed = dot(originW.xz, vec2(1.73, 2.41));
        vSeed = seed;

        vec3 p = position;
        float swayX = sin(uTime * 5.2 + h * 5.4 + seed) * 0.28 * h * h
                    + cos(uTime * 9.4 + h * 8.3 + seed * 1.7) * 0.11 * h * h;
        float swayZ = cos(uTime * 4.6 + h * 4.9 + seed * 1.3) * 0.24 * h * h
                    + sin(uTime * 8.3 + h * 7.6 + seed * 2.1) * 0.09 * h * h;
        float stretch = 1.0 + 0.11 * sin(uTime * 7.1 + seed) + 0.05 * cos(uTime * 11.7 + seed);
        p.x += swayX;
        p.z += swayZ;
        p.y *= stretch;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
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
        float fresnel = pow(ndotv, 1.25);

        float anglePhase = sin(vAngle * 2.0 + vSeed) * 0.5 + 0.5;
        float n1 = flameVNoise(vec2(anglePhase * 3.8 + vSeed, h * 4.6 - uTime * 4.8));
        float n2 = flameVNoise(vec2(anglePhase * 7.6 + vSeed * 1.7, h * 9.2 - uTime * 7.8));
        float turb = n1 * 0.62 + n2 * 0.38;

        // Soft bottom cup and eroded turbulent wispy flame tip
        float baseFade = smoothstep(0.0, 0.12, h);
        float tipCutoff = smoothstep(0.95, 0.36, h + (turb - 0.5) * 0.42);
        float alpha = baseFade * tipCutoff * mix(0.08, 0.86, fresnel);
        if (alpha < 0.015) discard;

        // Richly saturated oil-lamp flame gradient (never clips to flat chalky white plastic)
        vec3 deepCrimson = vec3(0.88, 0.12, 0.01);
        vec3 fieryOrange = vec3(1.0, 0.36, 0.025);
        vec3 brightAmber = vec3(1.0, 0.68, 0.10);
        vec3 warmGoldCore = vec3(1.0, 0.90, 0.48);
        vec3 oxyBlue = vec3(0.16, 0.44, 0.96);

        vec3 col = mix(brightAmber, fieryOrange, smoothstep(0.24, 0.64, h));
        col = mix(col, deepCrimson, smoothstep(0.60, 0.94, h + (turb - 0.5) * 0.22));
        float innerHeat = smoothstep(0.58, 0.96, ndotv) * (1.0 - smoothstep(0.12, 0.44, h));
        col = mix(col, warmGoldCore, innerHeat * 0.65);
        float blueMask = (1.0 - smoothstep(0.02, 0.18, h)) * (1.0 - smoothstep(0.15, 0.82, ndotv * 0.85));
        col = mix(col, oxyBlue, blueMask * 0.82);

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
        vec4 originW = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float seed = dot(originW.xz, vec2(1.73, 2.41));
        vSeed = seed;

        vec3 p = position;
        p.x += sin(uTime * 5.2 + h * 5.4 + seed) * 0.22 * h * h;
        p.z += cos(uTime * 4.6 + h * 4.9 + seed * 1.3) * 0.19 * h * h;
        p.y *= 1.0 + 0.09 * sin(uTime * 7.1 + seed);

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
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
        float fresnel = pow(ndotv, 1.65);
        float vertMask = smoothstep(0.02, 0.16, h) * (1.0 - smoothstep(0.38, 0.90, h));
        float flicker = 0.88 + 0.12 * sin(uTime * 11.3 + vSeed);
        float alpha = fresnel * vertMask * 0.56 * flicker;
        if (alpha < 0.01) discard;

        vec3 oxyBlue = vec3(0.20, 0.52, 0.98);
        vec3 warmGold = vec3(1.0, 0.86, 0.46);
        vec3 amberGlow = vec3(1.0, 0.54, 0.08);
        vec3 col = mix(warmGold, amberGlow, smoothstep(0.30, 0.85, h));
        col = mix(oxyBlue, col, smoothstep(0.06, 0.22, h));
        gl_FragColor = vec4(col * 0.85, alpha);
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
      void main() {
        vUv = uv;
        float h = uv.y;
        vec4 originW = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float seed = dot(originW.xz, vec2(1.73, 2.41));
        vSeed = seed;
        vec3 p = position;
        p.x += sin(uTime * 5.6 + h * 5.8 + seed) * 0.24 * h * h;
        p.z += cos(uTime * 4.9 + h * 5.0 + seed * 1.4) * 0.21 * h * h;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      ${FLAME_SHADER_NOISE_GLSL}
      void main() {
        float h = vUv.y;
        float edge = abs(vUv.x * 2.0 - 1.0);
        float n1 = flameVNoise(vec2(vUv.x * 4.5 + vSeed, h * 4.6 - uTime * 5.2));
        float n2 = flameVNoise(vec2(vUv.x * 9.0 + vSeed * 1.9, h * 9.0 - uTime * 8.0));
        float turb = n1 * 0.62 + n2 * 0.38;

        float taper = mix(0.84, 0.05, pow(h, 0.72));
        float widthMask = smoothstep(taper, taper * 0.16, edge + (turb - 0.5) * 0.42);
        float heightMask = smoothstep(0.02, 0.16, h) * (1.0 - smoothstep(0.38, 0.96, h + turb * 0.30));
        float alpha = widthMask * heightMask * 0.62;
        if (alpha < 0.015) discard;

        vec3 crimson = vec3(0.95, 0.22, 0.02);
        vec3 orange = vec3(1.0, 0.48, 0.04);
        vec3 amber = vec3(1.0, 0.78, 0.18);
        vec3 col = mix(orange, amber, (1.0 - edge) * (1.0 - h * 0.65));
        col = mix(col, crimson, smoothstep(0.55, 0.95, h));
        gl_FragColor = vec4(col * 0.95, alpha);
      }
    `,
  });
  return cachedFlameWispMat;
}

let cachedWickStalkGeo: THREE.CylinderGeometry | null = null;
let cachedWickCharGeo: THREE.CylinderGeometry | null = null;
let cachedWickEmberGeo: THREE.SphereGeometry | null = null;
let cachedFlameWispRibbonGeo: THREE.BufferGeometry | null = null;
let cachedHaloCrossGeo: THREE.BufferGeometry | null = null;
let cachedWickCottonMat: THREE.MeshStandardMaterial | null = null;
let cachedWickCharMat: THREE.MeshStandardMaterial | null = null;
let cachedWickEmberMat: THREE.MeshBasicMaterial | null = null;
let cachedFlameHaloMat: THREE.MeshBasicMaterial | null = null;

function getSharedFlameRigParts() {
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
    const ribbonParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 3; i++) {
      const p = new THREE.PlaneGeometry(1.0, 1.54, 3, 8).toNonIndexed();
      p.translate(0, 0.77, 0);
      p.rotateY((i / 3) * Math.PI);
      ribbonParts.push(p);
    }
    cachedFlameWispRibbonGeo = mergeGeometries(ribbonParts, false)!;
    ribbonParts.forEach((p) => p.dispose());
  }
  if (!cachedHaloCrossGeo) {
    const haloParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 3; i++) {
      const p = new THREE.PlaneGeometry(1.0, 1.0).toNonIndexed();
      p.rotateY((i / 3) * Math.PI);
      haloParts.push(p);
    }
    const flatDisc = new THREE.PlaneGeometry(0.85, 0.85).toNonIndexed();
    flatDisc.rotateX(-Math.PI / 2);
    haloParts.push(flatDisc);
    cachedHaloCrossGeo = mergeGeometries(haloParts, false)!;
    haloParts.forEach((p) => p.dispose());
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
    cachedFlameHaloMat = new THREE.MeshBasicMaterial({
      map: getSharedFlameGlowTexture(),
      color: 0xff8c20,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }
  return {
    wickStalkGeo: cachedWickStalkGeo,
    wickCharGeo: cachedWickCharGeo,
    wickEmberGeo: cachedWickEmberGeo,
    wispRibbonGeo: cachedFlameWispRibbonGeo,
    haloCrossGeo: cachedHaloCrossGeo,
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
 * Fresnel-feathered multi-zone volumetric fire (blue oxygen collar, incandescent white core,
 * turbulent orange-crimson flame wisps, and soft Gaussian radial corona glow).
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
  rig.userData.noMerge = true;

  const parts = getSharedFlameRigParts();
  const teardropGeo = getSacredTeardropFlameGeo();

  if (includeGheeBowlRadius > 0) {
    const ghee = new THREE.Mesh(getConcaveGheeMeniscusGeo(), getRealisticMoltenGheeMat());
    ghee.scale.set(includeGheeBowlRadius, 1.0, includeGheeBowlRadius);
    ghee.userData.nonCollidable = true;
    ghee.userData.noMerge = true;
    rig.add(ghee);
  }

  const wickScale = THREE.MathUtils.clamp(flameHeight / 0.11, 0.55, 1.85);
  let flameBaseY = 0;
  if (includeWick) {
    const wickGroup = new THREE.Group();
    wickGroup.rotation.z = wickLeanZ;
    wickGroup.scale.setScalar(wickScale);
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
    flameBaseY = 0.008 * wickScale;
  }

  const flameTongueGroup = new THREE.Group();
  flameTongueGroup.position.y = flameBaseY;
  flameTongueGroup.userData.nonCollidable = true;
  flameTongueGroup.userData.noMerge = true;

  const sx = flameRadius / 0.58;
  const sy = flameHeight / 1.48;

  const bodyMesh = new THREE.Mesh(teardropGeo, getFlameBodyShaderMat());
  bodyMesh.scale.set(sx, sy, sx);
  bodyMesh.renderOrder = 4;
  bodyMesh.userData.nonCollidable = true;
  bodyMesh.userData.noMerge = true;

  const coreMesh = new THREE.Mesh(teardropGeo, getFlameCoreShaderMat());
  coreMesh.scale.set(sx * 0.44, sy * 0.50, sx * 0.44);
  coreMesh.position.y = flameHeight * 0.04;
  coreMesh.renderOrder = 5;
  coreMesh.userData.nonCollidable = true;
  coreMesh.userData.noMerge = true;

  const wispMesh = new THREE.Mesh(parts.wispRibbonGeo, getFlameWispShaderMat());
  wispMesh.scale.set(flameRadius * 2.15, flameHeight * 0.78, flameRadius * 2.15);
  wispMesh.renderOrder = 5;
  wispMesh.userData.nonCollidable = true;
  wispMesh.userData.noMerge = true;

  flameTongueGroup.add(bodyMesh, coreMesh, wispMesh);

  if (haloScale > 0) {
    const haloSize = Math.max(flameHeight * 1.9, flameRadius * 6.0) * haloScale;
    const haloMesh = new THREE.Mesh(parts.haloCrossGeo, parts.haloMat);
    haloMesh.scale.setScalar(haloSize);
    haloMesh.position.y = flameHeight * 0.34;
    haloMesh.renderOrder = 6;
    haloMesh.userData.nonCollidable = true;
    haloMesh.userData.noMerge = true;
    flameTongueGroup.add(haloMesh);
  }

  rig.add(flameTongueGroup);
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
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * radiusScale, 0.30 * radiusScale, height * 0.08, 24),
    bronzeMat,
  );
  baseRing.position.y = height * 0.04;
  baseRing.castShadow = true;

  const finial = new THREE.Mesh(spireGeo, goldMat);
  finial.scale.set(radiusScale * (height / 1.32), height / 1.32, radiusScale * (height / 1.32));
  finial.position.y = height * 0.06;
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
  cachedDeepaStandGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 48), 48);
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
  cachedDeepaBowlGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 48), 48);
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

  // Main 48-segment seamless lathe-turned brass column
  const stand = new THREE.Mesh(getDetailedDeepastambhaStandGeo(), goldMat);
  stand.castShadow = true;
  stand.receiveShadow = true;
  g.add(stand);

  // Carved 3D Padma lotus petal rings wrapping lower dome & Kalasha belly
  const petalGeo = getSculptedLotusPetalGeo();
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, bronzeMat);
    petal.scale.set(0.86, 0.92, 0.86);
    petal.position.set(Math.sin(a) * 0.285, 0.045, Math.cos(a) * 0.285);
    petal.rotation.y = a;
    petal.rotation.x = -0.52;
    g.add(petal);
  }
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2 + Math.PI / 12;
    const petal = new THREE.Mesh(petalGeo, bronzeMat);
    petal.scale.set(0.56, 0.64, 0.56);
    petal.position.set(Math.sin(a) * 0.148, 0.34, Math.cos(a) * 0.148);
    petal.rotation.y = a;
    petal.rotation.x = -0.34;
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
        Math.sin(a) * 0.24 * tier.scale,
        tier.y + 0.04 * tier.scale,
        Math.cos(a) * 0.24 * tier.scale,
      );
      uPetal.rotation.y = a;
      uPetal.rotation.x = Math.PI - 0.72;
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
    cPetal.scale.set(0.42, 0.48, 0.42);
    cPetal.position.set(Math.sin(a) * 0.085, 1.98, Math.cos(a) * 0.085);
    cPetal.rotation.y = a;
    cPetal.rotation.x = -0.35;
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
      indices.push(a, b, d, b, c, d);
    }
  }

  // Cap start and end cleanly
  const startCenterIdx = positions.length / 3;
  positions.push(...rings[0].center);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(startCenterIdx, s + 1, s);
  }

  const lastRingOffset = (rings.length - 1) * stride;
  const endCenterIdx = positions.length / 3;
  positions.push(...rings[rings.length - 1].center);
  uvs.push(0.5, 1);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(endCenterIdx, lastRingOffset + s, lastRingOffset + s + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an intricately sculpted Chola-Nepali Bronze Sanctum Murti (Shri Ram or Mata Janaki)
 * with double-tier 16-petal Padmapitha lotus base, bare feet, deeply fluted pleated Dhoti/Saree,
 * ornate Kamarbandh waist girdle, Yajnopavita sacred thread, multi-tier necklaces, detailed face,
 * tiered Kiritamukuta/Karandamukuta crown, delicate spoked Shira-Chakra wire halo, Kodanda bow
 * + quiver (Ram) or Abhaya/Sari-fold poise (Janaki) — zero flat orange discs or tubes.
 */
function createSculptedSanctumMurti(
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  _accentMat: THREE.Material,
  isMataJanaki: boolean,
): THREE.Group {
  const m = new THREE.Group();

  // 1. Molded Rectangular Peetha Plinth & Double-Tier 16-Petal Padmapitha Lotus Pedestal (y = 0..0.24)
  const rectPeetha = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.048, 0.34), bronzeMat);
  rectPeetha.position.y = 0.024;
  rectPeetha.castShadow = true;
  rectPeetha.receiveShadow = true;
  const rectFillet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.30), goldMat);
  rectFillet.position.y = 0.058;
  m.add(rectPeetha, rectFillet);

  const lotusPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.065),
    new THREE.Vector2(0.185, 0.065),
    new THREE.Vector2(0.205, 0.092),
    new THREE.Vector2(0.145, 0.135),
    new THREE.Vector2(0.195, 0.185),
    new THREE.Vector2(0.178, 0.222),
    new THREE.Vector2(0.14, 0.232),
    new THREE.Vector2(0.0, 0.235),
  ];
  const padmaBase = new THREE.Mesh(new THREE.LatheGeometry(lotusPts, 32), bronzeMat);
  padmaBase.castShadow = true;
  m.add(padmaBase);

  // Carved 16-petal upturned & downturned lotus petals circling Padma-Pitha + beaded pearl rim
  const petalGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const beadGeo = new THREE.SphereGeometry(0.011, 8, 6);
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const upperPetal = new THREE.Mesh(petalGeo, goldMat);
    upperPetal.scale.set(0.88, 1.35, 0.38);
    upperPetal.position.set(Math.sin(a) * 0.175, 0.182, Math.cos(a) * 0.165);
    upperPetal.rotation.y = a;
    upperPetal.rotation.x = 0.28;

    const lowerPetal = new THREE.Mesh(petalGeo, bronzeMat);
    lowerPetal.scale.set(0.92, 1.25, 0.38);
    lowerPetal.position.set(Math.sin(a + Math.PI / 16) * 0.185, 0.105, Math.cos(a + Math.PI / 16) * 0.175);
    lowerPetal.rotation.y = a + Math.PI / 16;
    lowerPetal.rotation.x = Math.PI - 0.35;

    const rimPearl = new THREE.Mesh(beadGeo, goldMat);
    rimPearl.position.set(Math.sin(a) * 0.176, 0.226, Math.cos(a) * 0.166);
    m.add(upperPetal, lowerPetal, rimPearl);
  }

  // Bare sculpted ankles & feet planted gracefully on top of Padma-Pitha (y = 0.235)
  for (const side of [-1, 1]) {
    const footX = isMataJanaki ? side * 0.048 : side * 0.056;
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.058, 6, 10), goldMat);
    foot.rotation.x = Math.PI / 2 - 0.06;
    foot.rotation.z = -side * 0.12;
    foot.scale.set(0.95, 1.0, 0.65);
    foot.position.set(footX, 0.248, 0.042);
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 14), bronzeMat);
    anklet.rotation.x = Math.PI / 2;
    anklet.position.set(footX, 0.264, 0.014);
    m.add(foot, anklet);
  }

  // 2. Deeply Fluted Pleated Lower Garment (Dhoti / Draped Saree, y = 0.27..0.82)
  const hipLean = isMataJanaki ? -0.016 : 0; // gentle graceful Tribhanga sway on Mata Janaki
  const robePts: THREE.Vector2[] = isMataJanaki
    ? [
        new THREE.Vector2(0.095, 0.0),
        new THREE.Vector2(0.132, 0.09),
        new THREE.Vector2(0.145, 0.24),
        new THREE.Vector2(0.140, 0.38),
        new THREE.Vector2(0.118, 0.48),
        new THREE.Vector2(0.088, 0.55),
      ]
    : [
        new THREE.Vector2(0.110, 0.0),
        new THREE.Vector2(0.142, 0.10),
        new THREE.Vector2(0.146, 0.25),
        new THREE.Vector2(0.136, 0.40),
        new THREE.Vector2(0.118, 0.50),
        new THREE.Vector2(0.102, 0.55),
      ];
  const flutedRobeGeo = createFlutedLatheGeometry(robePts, 42, 18, 0.0075, isMataJanaki ? 0.18 : 0.08);
  const lowerRobe = new THREE.Mesh(flutedRobeGeo, goldMat);
  lowerRobe.position.set(hipLean, 0.27, 0);
  lowerRobe.scale.set(1.06, 1.0, 0.86);
  lowerRobe.castShadow = true;
  m.add(lowerRobe);

  // Carved Central Pleated Apron Fan (Kaccha / Nivi pleats cascading down front center)
  for (let fl = -2; fl <= 2; fl++) {
    const foldCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hipLean + fl * 0.015, 0.80, 0.086),
      new THREE.Vector3(hipLean + fl * 0.019, 0.56, 0.116),
      new THREE.Vector3(hipLean + fl * 0.022, 0.31, 0.094),
    ]);
    const pleatRidge = new THREE.Mesh(
      new THREE.TubeGeometry(foldCurve, 12, fl === 0 ? 0.012 : 0.009, 8, false),
      fl % 2 === 0 ? bronzeMat : goldMat,
    );
    m.add(pleatRidge);
  }

  // Diagonal Carved Thigh-Wrap Bands (Urubandhana drapery folds) + Scalloped Ankle Hem Ring
  for (let band = 0; band < 3; band++) {
    const by = 0.36 + band * 0.13;
    const br = isMataJanaki ? 0.132 - band * 0.006 : 0.138 - band * 0.006;
    const foldBand = new THREE.Mesh(new THREE.TorusGeometry(br, 0.0085, 8, 28), bronzeMat);
    foldBand.rotation.x = Math.PI / 2 + (band % 2 === 0 ? 0.18 : -0.14);
    foldBand.scale.set(1.06, 0.88, 1.0);
    foldBand.position.set(hipLean, by, 0.006);
    m.add(foldBand);
  }

  // Ornate 3-Tier Engraved Kamarbandh Waist Girdle, Central Lotus Clasp & Side Sash Ribbons (Patka)
  const beltR = isMataJanaki ? 0.094 : 0.106;
  for (const [dy, dr, tube, mat] of [
    [0.818, beltR, 0.012, bronzeMat],
    [0.796, beltR + 0.006, 0.010, goldMat],
    [0.774, beltR + 0.010, 0.009, bronzeMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const belt = new THREE.Mesh(new THREE.TorusGeometry(dr, tube, 10, 28), mat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.06, 0.84, 1.0);
    belt.position.set(hipLean, dy, 0.004);
    m.add(belt);
  }
  const beltClasp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.018, 12), bronzeMat);
  beltClasp.rotation.x = Math.PI / 2;
  beltClasp.position.set(hipLean, 0.794, beltR * 0.84 + 0.014);
  m.add(beltClasp);

  for (const side of [-1, 1]) {
    const patkaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hipLean + side * (beltR + 0.008), 0.785, 0.02),
      new THREE.Vector3(hipLean + side * (beltR + 0.052), 0.62, 0.012),
      new THREE.Vector3(hipLean + side * (beltR + 0.046), 0.44, -0.008),
    ]);
    const patka = new THREE.Mesh(new THREE.TubeGeometry(patkaCurve, 12, 0.013, 8, false), bronzeMat);
    m.add(patka);
  }

  // 3. Anatomical Sculpted Chola-Bronze Torso, Bust/Chest & Shoulder Mantle (y = 0.81..1.11)
  const torsoPts: THREE.Vector2[] = isMataJanaki
    ? [
        new THREE.Vector2(0.088, 0.0),
        new THREE.Vector2(0.080, 0.06),
        new THREE.Vector2(0.112, 0.16),
        new THREE.Vector2(0.116, 0.23),
        new THREE.Vector2(0.084, 0.28),
        new THREE.Vector2(0.048, 0.31),
      ]
    : [
        new THREE.Vector2(0.100, 0.0),
        new THREE.Vector2(0.104, 0.07),
        new THREE.Vector2(0.136, 0.18),
        new THREE.Vector2(0.146, 0.24),
        new THREE.Vector2(0.104, 0.29),
        new THREE.Vector2(0.054, 0.315),
      ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), goldMat);
  torso.position.set(hipLean * 0.5, 0.81, 0);
  torso.scale.set(1.14, 1.0, 0.80);
  torso.castShadow = true;
  m.add(torso);

  if (isMataJanaki) {
    // Graceful contoured bodice & folded sari pallu drape across chest
    for (const side of [-1, 1]) {
      const bust = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), goldMat);
      bust.scale.set(1.0, 0.92, 0.86);
      bust.position.set(hipLean * 0.4 + side * 0.046, 0.975, 0.068);
      m.add(bust);
    }
    const kuchabandh = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.008, 8, 24), bronzeMat);
    kuchabandh.rotation.x = Math.PI / 2;
    kuchabandh.scale.set(1.12, 0.84, 1.0);
    kuchabandh.position.set(hipLean * 0.4, 0.925, 0.008);
    m.add(kuchabandh);
  } else {
    // Sculpted pectoral chest plates & abdominal line on Shri Ram
    for (const side of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), goldMat);
      pec.scale.set(1.15, 0.82, 0.56);
      pec.position.set(side * 0.055, 0.995, 0.082);
      m.add(pec);
    }
  }

  // Sculpted Yajnopavita (3-strand sacred thread on Shri Ram) / Draped Sari Pallu (Mata Janaki)
  const sashCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.088, 1.08, 0.022),
    new THREE.Vector3(-0.025, 0.96, 0.114),
    new THREE.Vector3(0.082, 0.81, 0.062),
    new THREE.Vector3(0.075, 0.85, -0.078),
    new THREE.Vector3(-0.082, 1.05, -0.048),
  ]);
  const sacredThread = new THREE.Mesh(
    new THREE.TubeGeometry(sashCurve, 22, isMataJanaki ? 0.015 : 0.008, 8, true),
    bronzeMat,
  );
  m.add(sacredThread);

  // 3-Tier Carved Hara Necklaces + Central Kaustubha Locket
  for (const [ny, nr, tube, mat] of [
    [1.085, 0.062, 0.009, bronzeMat],
    [1.062, 0.078, 0.011, goldMat],
    [1.032, 0.095, 0.010, bronzeMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const hara = new THREE.Mesh(new THREE.TorusGeometry(nr, tube, 10, 24), mat);
    hara.rotation.x = Math.PI / 2 - 0.38;
    hara.position.set(hipLean * 0.25, ny, 0.028);
    m.add(hara);
  }
  const chestJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 1), bronzeMat);
  chestJewel.scale.set(0.9, 1.3, 0.5);
  chestJewel.position.set(hipLean * 0.25, 1.015, 0.114);
  m.add(chestJewel);

  // 4. Articulated Arms, Armlets (Keyura), Wrist Bangles (Kankana) & Sacred Mudras
  const shX = isMataJanaki ? 0.122 : 0.148;
  for (const side of [-1, 1]) {
    const shBall = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), goldMat);
    shBall.position.set(hipLean * 0.25 + side * shX, 1.055, 0.0);
    m.add(shBall);

    const armCurve =
      side === 1
        ? new THREE.CatmullRomCurve3([
            new THREE.Vector3(hipLean * 0.25 + shX, 1.055, 0.0),
            new THREE.Vector3(shX + 0.044, 0.90, 0.025),
            new THREE.Vector3(shX + 0.034, 0.84, 0.112),
            new THREE.Vector3(shX + 0.010, 0.945, 0.152),
          ])
        : isMataJanaki
          ? new THREE.CatmullRomCurve3([
              new THREE.Vector3(hipLean * 0.25 - shX, 1.055, 0.0),
              new THREE.Vector3(-shX - 0.042, 0.90, 0.015),
              new THREE.Vector3(-shX - 0.032, 0.77, 0.048),
              new THREE.Vector3(-0.125, 0.70, 0.092),
            ])
          : new THREE.CatmullRomCurve3([
              new THREE.Vector3(-shX, 1.055, 0.0),
              new THREE.Vector3(-shX - 0.048, 0.93, 0.02),
              new THREE.Vector3(-shX - 0.062, 1.02, 0.075),
              new THREE.Vector3(-0.205, 1.12, 0.068),
            ]);

    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(armCurve, 16, isMataJanaki ? 0.023 : 0.026, 10, false),
      goldMat,
    );
    arm.castShadow = true;
    m.add(arm);

    // Sculpted Keyura upper armlet + triple wrist Kankana bangles
    const armlet = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16), bronzeMat);
    armlet.position.copy(armCurve.getPoint(0.28));
    armlet.rotation.x = Math.PI / 2.2;
    m.add(armlet);

    for (const wT of [0.78, 0.84, 0.90]) {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0055, 8, 16), bronzeMat);
      bangle.position.copy(armCurve.getPoint(wT));
      bangle.rotation.x = Math.PI / 2.6;
      m.add(bangle);
    }

    // Sculpted open palm / fingers at hand tip
    const handTip = armCurve.getPoint(1);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), goldMat);
    palm.scale.set(0.85, 1.25, 0.55);
    palm.position.copy(handTip);
    m.add(palm);
  }

  // Shri Ram: Recurved Bronze Kodanda Bow, Arrow & Shoulder Quiver / Mata Janaki: Delicate Lotus Bud
  if (!isMataJanaki) {
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.215, 0.30, 0.05),
      new THREE.Vector3(-0.245, 0.66, 0.115),
      new THREE.Vector3(-0.205, 1.04, 0.075),
      new THREE.Vector3(-0.228, 1.44, 0.025),
    ]);
    const bow = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 24, 0.013, 10, false), bronzeMat);
    const stringCurve = new THREE.LineCurve3(
      new THREE.Vector3(-0.215, 0.30, 0.05),
      new THREE.Vector3(-0.228, 1.44, 0.025),
    );
    const bowString = new THREE.Mesh(
      new THREE.TubeGeometry(stringCurve, 4, 0.0038, 6, false),
      goldMat,
    );
    // Arrow held gently in right Kataka-mukha hand + Carved Quiver (Tunira) over right shoulder
    const arrowCurve = new THREE.LineCurve3(
      new THREE.Vector3(0.155, 0.82, 0.145),
      new THREE.Vector3(0.165, 1.12, 0.165),
    );
    const poisedArrow = new THREE.Mesh(new THREE.TubeGeometry(arrowCurve, 4, 0.0045, 6, false), bronzeMat);
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.28, 12), bronzeMat);
    quiver.position.set(0.095, 1.06, -0.095);
    quiver.rotation.z = -0.35;
    quiver.rotation.x = 0.15;
    m.add(bow, bowString, poisedArrow, quiver);
  } else {
    // Graceful small lotus bud in right hand Abhaya/Kataka pose
    const lotusBud = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 10), bronzeMat);
    lotusBud.position.set(0.132, 0.985, 0.158);
    m.add(lotusBud);
  }

  // 5. Finely Chiseled Serene Face, Eyes, Brows, Lips & Makara-Kundala Earrings (y = 1.11..1.31)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.050, 0.072, 20), goldMat);
  neck.position.set(hipLean * 0.15, 1.13, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.082, 24, 18), goldMat);
  head.scale.set(0.86, 1.08, 0.94);
  head.position.set(hipLean * 0.15, 1.225, 0.01);
  head.castShadow = true;

  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.022, 6, 10), goldMat);
  noseBridge.rotation.x = -0.22;
  noseBridge.position.set(hipLean * 0.15, 1.22, 0.083);

  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.018, 4, 8), bronzeMat);
  lips.rotation.z = Math.PI / 2;
  lips.position.set(hipLean * 0.15, 1.186, 0.078);

  const tilak = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.012, 4, 8), bronzeMat);
  tilak.position.set(hipLean * 0.15, 1.252, 0.082);
  m.add(neck, head, noseBridge, lips, tilak);

  for (const side of [-1, 1]) {
    // Sculpted arched eyebrow + almond eye lid
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0032, 6, 12, Math.PI * 0.72), bronzeMat);
    brow.position.set(hipLean * 0.15 + side * 0.024, 1.236, 0.072);
    brow.rotation.z = Math.PI * 0.14;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), bronzeMat);
    eye.scale.set(1.3, 0.55, 0.5);
    eye.position.set(hipLean * 0.15 + side * 0.024, 1.226, 0.078);
    // Circular Makara-Kundala royal ear-ornaments
    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 18), bronzeMat);
    kundala.rotation.y = Math.PI / 2;
    kundala.position.set(hipLean * 0.15 + side * 0.078, 1.192, 0.010);
    m.add(brow, eye, kundala);
  }

  // 6. Ornate Fluted Kiritamukuta (Ram) / Karandamukuta (Janaki) Royal Crown
  const mukutaPts: THREE.Vector2[] = [
    new THREE.Vector2(0.076, 0.0),
    new THREE.Vector2(0.082, 0.036),
    new THREE.Vector2(0.064, 0.080),
    new THREE.Vector2(0.070, 0.118),
    new THREE.Vector2(0.050, 0.165),
    new THREE.Vector2(0.054, 0.195),
    new THREE.Vector2(0.030, 0.245),
    new THREE.Vector2(0.014, 0.295),
    new THREE.Vector2(0.0, 0.335),
  ];
  const flutedCrownGeo = createFlutedLatheGeometry(mukutaPts, 28, 12, 0.0045, 0);
  const mukuta = new THREE.Mesh(flutedCrownGeo, bronzeMat);
  mukuta.position.set(hipLean * 0.15, 1.28, 0.008);
  mukuta.castShadow = true;
  const crownDiadem = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.009, 8, 24), goldMat);
  crownDiadem.rotation.x = Math.PI / 2;
  crownDiadem.position.set(hipLean * 0.15, 1.294, 0.008);
  const crownCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 1), goldMat);
  crownCrest.position.set(hipLean * 0.15, 1.312, 0.084);
  m.add(mukuta, crownDiadem, crownCrest);

  // 7. Delicate Openwork Bronze Spoked Shira-Chakra Wire Halo Behind Head (zero solid orange circle!)
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.009, 8, 28), bronzeMat);
  haloRing.position.set(hipLean * 0.15, 1.255, -0.072);
  m.add(haloRing);
  for (let s = 0; s < 8; s++) {
    const sa = (s / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.16, 6), goldMat);
    spoke.position.set(
      hipLean * 0.15 + Math.cos(sa) * 0.08,
      1.255 + Math.sin(sa) * 0.08,
      -0.072,
    );
    spoke.rotation.z = sa - Math.PI / 2;
    m.add(spoke);
  }

  return m;
}

/**
 * Replaces the 2 stick-like golden cylinders + flat orange circular halo inside the Garbhagriha
 * with a deeply carved Singhasan throne altar, twin Chola-Nepali bronze Shri Ram & Mata Janaki murtis,
 * crimson velvet recessed niche, intricately sculpted antique bronze Prabhavali scalloped arch,
 * royal Chhatra parasol, and animated Pancharti ritual oil lamps.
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

  // Deep crimson silk throne cloth & carved golden border drape
  const throneCloth = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 0.72), crimsonClothMat);
  throneCloth.position.set(0, 1.39, 2.02);
  const clothFrontDrape = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.28, 0.05), crimsonClothMat);
  clothFrontDrape.position.set(0, 1.24, 2.385);
  const clothGoldBorder = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.04, 0.06), goldMat);
  clothGoldBorder.position.set(0, 1.11, 2.39);

  // Ornate Lathe-turned Simhasana throne backrest pillars & scalloped brass lintel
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
  const throneTopMold = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.035, 0.10), goldMat);
  throneTopMold.position.set(0, 2.91, 1.94);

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

  // 2. Sculpted Antique Bronze Prabhavali Makara-Torana Arch (replaces circular orange halo completely!)
  const velvetBackdrop = new THREE.Mesh(new THREE.BoxGeometry(1.74, 1.46, 0.04), crimsonClothMat);
  velvetBackdrop.position.set(0, 2.13, 1.90);
  altar.add(velvetBackdrop);

  // Double concentric carved bronze Torana arch ribs + Kirtimukha apex finial + 13 flame scroll bosses
  const prabhavaliOuter = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.032, 12, 44, Math.PI * 1.12), bronzeMat);
  prabhavaliOuter.rotation.z = -Math.PI * 0.06;
  prabhavaliOuter.position.set(0, 2.12, 1.96);
  const prabhavaliInner = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 10, 40, Math.PI * 1.12), goldMat);
  prabhavaliInner.rotation.z = -Math.PI * 0.06;
  prabhavaliInner.position.set(0, 2.12, 1.97);
  altar.add(prabhavaliOuter, prabhavaliInner);

  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * 0.04 + (i / 12) * Math.PI * 1.08;
    const isApex = i === 6;
    const boss = new THREE.Mesh(getDetailedParterreFinialGeo(), isApex ? goldMat : bronzeMat);
    boss.scale.set(isApex ? 0.42 : 0.26, isApex ? 0.52 : 0.34, isApex ? 0.42 : 0.26);
    boss.position.set(Math.cos(a) * 0.89, 2.12 + Math.sin(a) * 0.89, 1.96);
    boss.rotation.z = a - Math.PI / 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), goldMat);
    pearl.position.set(Math.cos(a) * 0.79, 2.12 + Math.sin(a) * 0.79, 1.97);
    altar.add(boss, pearl);
  }

  // 3. Twin Sculpted Chola-Nepali Bronze Sanctum Murtis (Shri Ram at left -0.40, Mata Janaki at right +0.40)
  const ramMurti = createSculptedSanctumMurti(goldMat, bronzeMat, marigoldMat, false);
  ramMurti.position.set(-0.40, 1.43, 2.08);
  const sitaMurti = createSculptedSanctumMurti(goldMat, bronzeMat, marigoldMat, true);
  sitaMurti.position.set(0.40, 1.43, 2.08);
  sitaMurti.scale.setScalar(0.95);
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
  const chhatraDome = new THREE.Mesh(createFlutedLatheGeometry(chhatraCanopyPts, 28, 16, 0.006, 0), goldMat);
  chhatraDome.position.set(0, 2.88, 2.08);
  const chhatraTop = new THREE.Mesh(getDetailedParterreFinialGeo(), bronzeMat);
  chhatraTop.scale.set(0.45, 0.55, 0.45);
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
 * on a stepped marble-and-bronze pedestal (smooth continuous lofted feline spine & chest,
 * tucked athletic hind limbs, articulated forelegs, layered dorsal mane cape, roaring head).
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
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.065, 1.02), bronzeMat);
  pad.position.set(0, baseTop + 0.032, 0.02);
  pad.castShadow = true;
  const padTrim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.028, 1.06), goldMat);
  padTrim.position.set(0, baseTop + 0.068, 0.02);
  lion.add(pad, padTrim);

  const lBase = baseTop + 0.082;

  // 3. Continuous Anatomical Seated Feline Spine, Tucked Loin & Broad Ribcage (no inverted cone or frog sac!)
  const bodyGeo = createLoftedSpineGeometry(
    [
      { center: [0, lBase + 0.11, -0.34], rx: 0.11, rz: 0.09, tiltX: -0.35 },
      { center: [0, lBase + 0.16, -0.24], rx: 0.175, rz: 0.155, tiltX: -0.45 },
      { center: [0, lBase + 0.25, -0.13], rx: 0.165, rz: 0.15, tiltX: -0.60 },
      { center: [0, lBase + 0.36, -0.02], rx: 0.185, rz: 0.175, tiltX: -0.78 },
      { center: [0, lBase + 0.50, 0.10], rx: 0.22, rz: 0.21, tiltX: -0.92 },
      { center: [0, lBase + 0.64, 0.19], rx: 0.205, rz: 0.195, tiltX: -1.12 },
      { center: [0, lBase + 0.77, 0.25], rx: 0.15, rz: 0.15, tiltX: -1.30 },
    ],
    26,
  );
  const torso = new THREE.Mesh(bodyGeo, goldMat);
  torso.castShadow = true;
  lion.add(torso);

  // Subtle sculpted pectoral chest fullness
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), goldMat);
    pec.scale.set(0.88, 1.25, 0.85);
    pec.position.set(side * 0.085, lBase + 0.50, 0.195);
    pec.castShadow = true;
    lion.add(pec);
  }

  // 4. Ornate Ceremonial Temple Collar & Hanging Gilded Ghanta Bell
  const bellCollar = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.020, 12, 28), bronzeMat);
  bellCollar.rotation.x = Math.PI / 2 - 0.44;
  bellCollar.position.set(0, lBase + 0.58, 0.22);
  const collarBeadGeo = new THREE.SphereGeometry(0.018, 8, 8);
  for (let b = -3; b <= 3; b++) {
    const a = b * 0.32;
    const cBead = new THREE.Mesh(collarBeadGeo, goldMat);
    cBead.position.set(Math.sin(a) * 0.20, lBase + 0.515 + Math.abs(b) * 0.014, 0.22 + Math.cos(a) * 0.19);
    lion.add(cBead);
  }
  const neckBell = new THREE.Mesh(getDetailedBellBodyGeo(), bronzeMat);
  neckBell.scale.setScalar(0.20);
  neckBell.position.set(0, lBase + 0.41, 0.39);
  lion.add(bellCollar, neckBell);

  // 5. Lush Flowing Tapered Golden Mane Collar & Dorsal Shoulder Cape (smooth seamless back silhouette)
  const lockGeo = new THREE.ConeGeometry(0.068, 0.28, 12);
  lockGeo.rotateX(Math.PI / 2);
  lockGeo.scale(0.88, 0.68, 1.0);

  // Tier 1: Face-framing mane ruff curls
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const isUnder = Math.cos(a) < -0.55;
    const lock = new THREE.Mesh(lockGeo, i % 3 === 0 ? bronzeMat : goldMat);
    lock.position.set(
      Math.sin(a) * (isUnder ? 0.145 : 0.185),
      lBase + 0.77 + Math.cos(a) * (isUnder ? 0.155 : 0.175),
      0.24 - Math.abs(Math.sin(a)) * 0.03,
    );
    lock.lookAt(
      Math.sin(a) * 0.38,
      lBase + 0.64 + Math.cos(a) * 0.30,
      -0.14,
    );
    lock.castShadow = true;
    lion.add(lock);
  }

  // Tier 2: Sweeping dorsal nape & shoulder cape locks tapering cleanly into spine
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * 0.72 + (i / 12) * Math.PI * 1.44;
    const capeLock = new THREE.Mesh(lockGeo, i % 4 === 0 ? bronzeMat : goldMat);
    capeLock.scale.set(1.05, 0.85, 1.32);
    capeLock.position.set(
      Math.sin(a) * 0.195,
      lBase + 0.68 + Math.cos(a) * 0.14,
      0.13 - Math.cos(a) * 0.06,
    );
    capeLock.lookAt(
      Math.sin(a) * 0.24,
      lBase + 0.42 + Math.cos(a) * 0.04,
      -0.18,
    );
    capeLock.castShadow = true;
    lion.add(capeLock);
  }

  // Dorsal mane saddle shell smoothing transition from crown across upper back
  const dorsalMane = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), bronzeMat);
  dorsalMane.scale.set(0.95, 1.05, 1.18);
  dorsalMane.position.set(0, lBase + 0.70, 0.13);
  lion.add(dorsalMane);

  const crownCrest = new THREE.Mesh(lockGeo, goldMat);
  crownCrest.scale.set(1.1, 0.72, 1.05);
  crownCrest.position.set(0, lBase + 0.91, 0.27);
  crownCrest.rotation.x = 0.35;
  lion.add(crownCrest);

  // 6. Regal Chiseled Lion Head, Snout, Roaring Mouth & Inlaid Eyes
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

  // 7. Expressive Eyes, Ears, Articulated 2-Segment Forelegs & Sleek Folded Hind Limbs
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

    // Articulated Foreleg: scapula -> angled humerus/elbow -> tapered forearm -> wrist -> clawed paw
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), goldMat);
    shoulder.scale.set(0.78, 1.25, 0.95);
    shoulder.position.set(side * 0.165, lBase + 0.49, 0.18);
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.162, lBase + 0.48, 0.19),
      new THREE.Vector3(side * 0.174, lBase + 0.34, 0.165),
      new THREE.Vector3(side * 0.172, lBase + 0.20, 0.235),
      new THREE.Vector3(side * 0.168, lBase + 0.066, 0.295),
    ]);
    const foreLeg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 16, 0.056, 12, false), goldMat);
    foreLeg.castShadow = true;

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.070, 14, 12), goldMat);
    pawPad.scale.set(0.95, 0.56, 1.24);
    pawPad.position.set(side * 0.168, lBase + 0.056, 0.365);
    for (let t = -1.5; t <= 1.5; t += 1) {
      const tx = side * 0.168 + t * 0.030;
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.042, 6, 8), goldMat);
      toe.rotation.x = Math.PI / 2 - 0.14;
      toe.position.set(tx, lBase + 0.050, 0.438);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.030, 8), bronzeMat);
      claw.rotation.x = Math.PI / 2 + 0.22;
      claw.position.set(tx, lBase + 0.038, 0.476);
      lion.add(toe, claw);
    }

    // Sleek Folded Feline Hindquarters hugging the flanks (curved femur + folded tibia + hock -> rear paw)
    const hindLegCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.135, lBase + 0.21, -0.22),
      new THREE.Vector3(side * 0.178, lBase + 0.24, -0.10),
      new THREE.Vector3(side * 0.165, lBase + 0.12, -0.24),
      new THREE.Vector3(side * 0.172, lBase + 0.052, -0.04),
    ]);
    const hindLeg = new THREE.Mesh(new THREE.TubeGeometry(hindLegCurve, 16, 0.058, 12, false), goldMat);
    hindLeg.castShadow = true;
    const thighMuscle = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), goldMat);
    thighMuscle.scale.set(0.62, 0.92, 1.48);
    thighMuscle.position.set(side * 0.155, lBase + 0.205, -0.155);
    thighMuscle.rotation.x = 0.24;

    const rearPaw = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), goldMat);
    rearPaw.scale.set(0.88, 0.52, 1.28);
    rearPaw.position.set(side * 0.172, lBase + 0.050, 0.02);
    for (let t = -1.5; t <= 1.5; t += 1) {
      const rToe = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.030, 4, 6), goldMat);
      rToe.rotation.x = Math.PI / 2 - 0.12;
      rToe.position.set(side * 0.172 + t * 0.022, lBase + 0.044, 0.08);
      lion.add(rToe);
    }

    lion.add(
      earOuter,
      earHollow,
      brow,
      eyeSocket,
      pupil,
      shoulder,
      foreLeg,
      pawPad,
      hindLeg,
      thighMuscle,
      rearPaw,
    );
  }

  // 8. Graceful S-Curved Dorsal Tail Arching Up Over the Back with Bronze Tuft
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, lBase + 0.11, -0.35),
    new THREE.Vector3(0.058, lBase + 0.24, -0.42),
    new THREE.Vector3(0.068, lBase + 0.42, -0.28),
    new THREE.Vector3(0.025, lBase + 0.49, -0.13),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.026, 10, false), goldMat);
  const tailTuft = new THREE.Mesh(lockGeo, bronzeMat);
  tailTuft.scale.set(0.55, 0.55, 0.72);
  tailTuft.rotation.x = 0.45;
  tailTuft.position.set(0.025, lBase + 0.495, -0.11);
  lion.add(tail, tailTuft);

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
  const nicheLotusGeo = getSculptedLotusPetalGeo();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const nGroup = new THREE.Group();
    nGroup.rotation.y = a;
    nGroup.position.set(Math.sin(a) * 0.565, 0.57, Math.cos(a) * 0.565);

    const nBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.03), tealMat);
    nBack.position.z = -0.005;
    const nArch = new THREE.Mesh(nicheArchGeo, marbleMat);
    nArch.position.set(0, -0.18, 0.015);
    const nSill = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.075), bronzeMat);
    nSill.position.set(0, -0.19, 0.025);
    const nBoss = new THREE.Mesh(nicheLotusGeo, goldMat);
    nBoss.scale.set(0.85, 0.85, 0.85);
    nBoss.position.set(0, -0.12, 0.02);
    nGroup.add(nBack, nArch, nSill, nBoss);
    g.add(nGroup);
  }

  // Stepped overhanging Kapota cornice + octagonal carved stone seat (no oversized flat cyan slab!)
  const kapota = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.28), marbleMat);
  kapota.position.y = 0.86;
  const kapotaInlay = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.045, 1.18), tealMat);
  kapotaInlay.position.y = 0.915;
  const seatCap = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.72, 0.08, 8), plinthStoneMat);
  seatCap.rotation.y = Math.PI / 8;
  seatCap.position.y = 0.97;

  // 16-petal bronze Padma-Pitha ring cradling the Deepastambha foot
  const padmaSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.06, 24), bronzeMat);
  padmaSeat.position.y = 1.035;
  const stambha = createDetailedDeepastambha(goldMat, bronzeMat, flameMat, 1.72);
  stambha.position.y = 1.06;

  g.add(base1, baseMold, neckBand, jangha, kapota, kapotaInlay, seatCap, padmaSeat, stambha);
  return g;
}

/**
 * Carved Stone Hiti (Traditional Nepali Tiered Lotus Water Basin & Sculpted Makara Fountain).
 */
export function createChowkHitiFountain(
  marbleMat: THREE.Material,
  plinthStoneMat: THREE.Material,
  tealMat: THREE.Material,
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  waterMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Outer stepped octagonal stone apron
  const stepRim = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.72, 0.18, 16), plinthStoneMat);
  stepRim.position.y = 0.09;
  stepRim.receiveShadow = true;
  stepRim.castShadow = true;

  // Molded Makrana marble basin wall + carved teal lip
  const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.34, 0.58, 28, 1, true), marbleMat);
  outerWall.position.y = 0.46;
  outerWall.castShadow = true;
  const basinFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.12, 28), plinthStoneMat);
  basinFloor.position.y = 0.22;
  const lipRing = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.10, 12, 32), tealMat);
  lipRing.rotation.x = Math.PI / 2;
  lipRing.position.y = 0.74;
  lipRing.castShadow = true;

  // Calm turquoise water surface inside basin (keep isolated for realistic GLSL shader animation)
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.18, 0.04, 32), waterMat);
  waterDisc.position.y = 0.60;
  waterDisc.userData.noMerge = true;

  // Central carved lotus fountain pedestal + brass Kalasha tier
  const centerPedPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.50, 0.16),
    new THREE.Vector2(0.32, 0.34),
    new THREE.Vector2(0.42, 0.58),
    new THREE.Vector2(0.68, 0.72),
    new THREE.Vector2(0.64, 0.80),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.18, 1.06),
    new THREE.Vector2(0.42, 1.18),
    new THREE.Vector2(0.38, 1.24),
    new THREE.Vector2(0.12, 1.22),
  ];
  const centerTier = new THREE.Mesh(weldLatheSeamNormals(new THREE.LatheGeometry(centerPedPts, 28), 28), marbleMat);
  centerTier.position.y = 0.24;
  centerTier.castShadow = true;

  const hitiPetalGeo = getSculptedLotusPetalGeo();
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const hp = new THREE.Mesh(hitiPetalGeo, marbleMat);
    hp.scale.set(1.2, 1.3, 1.2);
    hp.position.set(Math.sin(a) * 0.44, 0.76, Math.cos(a) * 0.44);
    hp.rotation.y = a;
    hp.rotation.x = -0.42;
    g.add(hp);
  }

  const finial = createDetailedGajurSpire(goldMat, bronzeMat, 0.72, 0.74);
  finial.position.y = 1.44;

  // 4 Curved Bronze Makara Gargoyle Spouts + arching glistening water jets
  const makaraJetMat = new THREE.MeshPhysicalMaterial({
    color: 0xa4ecf6,
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.55,
    transmission: 0.5,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    const snoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sinA * 0.28, 0.98, cosA * 0.28),
      new THREE.Vector3(sinA * 0.44, 0.94, cosA * 0.44),
      new THREE.Vector3(sinA * 0.58, 0.97, cosA * 0.58),
    ]);
    const snout = new THREE.Mesh(new THREE.TubeGeometry(snoutCurve, 10, 0.055, 10, false), bronzeMat);
    const jawCollar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 8, 16), goldMat);
    jawCollar.position.set(sinA * 0.57, 0.97, cosA * 0.57);
    jawCollar.rotation.y = a;
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), goldMat);
    crest.scale.set(0.8, 1.15, 1.2);
    crest.position.set(sinA * 0.46, 1.02, cosA * 0.46);

    const waterArc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sinA * 0.59, 0.96, cosA * 0.59),
      new THREE.Vector3(sinA * 1.05, 0.86, cosA * 1.05),
      new THREE.Vector3(sinA * 1.42, 0.58, cosA * 1.42),
    ]);
    const jet = new THREE.Mesh(new THREE.TubeGeometry(waterArc, 12, 0.022, 8, false), makaraJetMat);
    jet.userData.noMerge = true;
    g.add(snout, jawCollar, crest, jet);
  }

  g.add(stepRim, outerWall, basinFloor, lipRing, waterDisc, centerTier, finial);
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

