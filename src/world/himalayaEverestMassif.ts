import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';
import { WORLD_HAZE_UNIFORMS } from './mountainAndTerrain';
import { HIMALAYA_TERRAIN_UNIFORMS } from './himalayaAmphitheater';

export const EVEREST_MASSIF_ANCHORS = {
  // Positioned well north of the walkable valley boundary (walkable radius <= 560, river waterfall ends at z = -176)
  everestApex: { x: -24, y: 462, z: -1235 },
  lhotseShoulder: { x: 342, y: 346, z: -1268 },
  nuptseCrest: { x: -190, y: 256, z: -962 },
  rightSaddleMistCenter: { x: 196, y: 222, z: -1032 },
  leftFramingPeak: { x: -405, y: 158, z: -775 },
  rightFramingPeak: { x: 392, y: 198, z: -746 },
} as const;

export interface EverestMassifBuild {
  group: THREE.Group;
  everestMesh: THREE.Mesh;
  nuptseMesh: THREE.Mesh;
  framingMesh: THREE.Mesh;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Deterministic 2D Simplex Noise
const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;
const GRAD2: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7071, 0.7071],
  [-0.7071, 0.7071],
  [0.7071, -0.7071],
  [-0.7071, -0.7071],
];

function hashGrid(ix: number, iy: number): number {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) % 12;
}

export function simplex2D(xin: number, yin: number): number {
  const s = (xin + yin) * F2;
  const i = Math.floor(xin + s);
  const j = Math.floor(yin + s);
  const t = (i + j) * G2;
  const X0 = i - t;
  const Y0 = j - t;
  const x0 = xin - X0;
  const y0 = yin - Y0;

  const i1 = x0 > y0 ? 1 : 0;
  const j1 = x0 > y0 ? 0 : 1;

  const x1 = x0 - i1 + G2;
  const y1 = y0 - j1 + G2;
  const x2 = x0 - 1 + 2 * G2;
  const y2 = y0 - 1 + 2 * G2;

  let n0 = 0;
  let n1 = 0;
  let n2 = 0;

  let t0 = 0.5 - x0 * x0 - y0 * y0;
  if (t0 >= 0) {
    const g0 = GRAD2[hashGrid(i, j)];
    t0 *= t0;
    n0 = t0 * t0 * (g0[0] * x0 + g0[1] * y0);
  }

  let t1 = 0.5 - x1 * x1 - y1 * y1;
  if (t1 >= 0) {
    const g1 = GRAD2[hashGrid(i + i1, j + j1)];
    t1 *= t1;
    n1 = t1 * t1 * (g1[0] * x1 + g1[1] * y1);
  }

  let t2 = 0.5 - x2 * x2 - y2 * y2;
  if (t2 >= 0) {
    const g2 = GRAD2[hashGrid(i + 1, j + 1)];
    t2 *= t2;
    n2 = t2 * t2 * (g2[0] * x2 + g2[1] * y2);
  }

  return 70 * (n0 + n1 + n2);
}

/**
 * Smooth tectonic FBM for broad planar mountain facets (never sub-grid spikes).
 */
function smoothFbm2D(x: number, z: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += simplex2D(x * freq + o * 13.7, z * freq - o * 7.9) * amp;
    norm += amp;
    freq *= 2.04;
    amp *= 0.48;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Ridged Multifractal FBM bounded in [0, 1] for structural geological arêtes.
 */
export function ridgedMultifractalFbm(
  x: number,
  z: number,
  octaves = 4,
  lacunarity = 2.04,
  gain = 0.48,
  sharpPower = 1.65,
): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1.0;
  let weight = 1.0;
  let norm = 0;

  for (let o = 0; o < octaves; o++) {
    const n = simplex2D(x * freq + o * 17.3, z * freq - o * 11.7);
    let signal = Math.pow(Math.max(0, 1.0 - Math.abs(n)), sharpPower);
    signal *= weight;
    weight = clamp01(signal * 1.75);
    sum += signal * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Smooth carved valley / couloir groove (always subtractive, smooth over ~30m+ spans so vertices never spike).
 */
function evalCouloirValleys(x: number, z: number, ax: number, az: number): number {
  const dx = x - ax;
  const dz = Math.max(20, z - az);
  // Radial fan coordinate down the Southwest Face
  const fan = dx / (dz * 0.62 + 42);
  const w = smoothFbm2D(x * 0.0048, z * 0.0048, 2) * 0.22;
  const g1 = Math.exp(-Math.pow((fan + 0.36 + w) / 0.13, 2));
  const g2 = Math.exp(-Math.pow((fan - 0.05 + w * 0.8) / 0.11, 2));
  const g3 = Math.exp(-Math.pow((fan - 0.38 - w * 0.9) / 0.12, 2));
  const g4 = Math.exp(-Math.pow((fan + 0.72 - w * 0.7) / 0.14, 2));
  return Math.max(g1, g2, g3, g4);
}

/**
 * Layer 1: Background Summit Pyramid (Mount Everest + Lhotse Shoulder)
 * Sculpted as a broad, monumental 3-sided granite pyramid:
 * - Clean, sweeping West Ridge descending gracefully to the left
 * - Broad planar-faceted Southwest rock face in center with carved downward couloirs
 * - Clean Southeast Ridge descending to the South Col and rising onto Lhotse on the right
 */
export function evalEverestLayerHeight(x: number, z: number): number {
  const ax = EVEREST_MASSIF_ANCHORS.everestApex.x;
  const az = EVEREST_MASSIF_ANCHORS.everestApex.z;
  const dx = x - ax;
  const dz = z - az;

  // Low-frequency geological domain warp so ridge planes bend organically without jagged spikes
  const radialFade = smoothstep(35, 260, Math.hypot(dx, dz));
  const warpX = smoothFbm2D(x * 0.0021, z * 0.0021, 2) * 26 * radialFade;
  const warpZ = smoothFbm2D(x * 0.0021 + 19.3, z * 0.0021 - 8.1, 2) * 22 * radialFade;
  const wx = dx + warpX;
  const wz = dz + warpZ;

  // 3 clean, broad pyramidal faces around apex (-24, -1235):
  // Slightly wider base (~430m half-span) gives the classic monumental Mount Everest proportion
  const dSouthWest = Math.max(0, (wz * 0.92 - wx * 0.31) / 420);
  const dWestNorth = Math.max(0, (-wx * 0.70 - wz * 0.71) / 390);
  const dEastSide = Math.max(0, (wx * 0.81 - wz * 0.58) / 395);
  const pyramidDist = Math.max(dSouthWest, dWestNorth, dEastSide);

  const mainEnv = clamp01(1 - pyramidDist);
  // Subtle concave Himalayan lower apron + crisp upper summit pyramid
  const mainPyramidalH =
    (Math.pow(mainEnv, 1.06) * 0.78 + Math.pow(mainEnv, 1.48) * 0.22) *
    EVEREST_MASSIF_ANCHORS.everestApex.y;

  // Sweeping West Ridge arête descending gracefully left-southwest from the summit
  const westRidgeZ = az + Math.min(0, wx) * -0.14;
  const westDistZ = Math.abs(z - westRidgeZ) / (155 + Math.max(0, -wx) * 0.24);
  const leftMask = smoothstep(25, -80, wx) * clamp01(1 - Math.max(0, -wx) / 560);
  const westRidgeH =
    leftMask *
    Math.pow(Math.max(0, 1 - westDistZ), 1.32) *
    (368 - smoothstep(0, 520, -wx) * 165);

  // Secondary Lhotse / East Shoulder Peak peeking cleanly behind the right saddle mist
  const lx = EVEREST_MASSIF_ANCHORS.lhotseShoulder.x;
  const lz = EVEREST_MASSIF_ANCHORS.lhotseShoulder.z;
  const ldx = x - lx;
  const ldz = z - lz;
  const lFaceA = Math.max(0, (ldz * 0.90 + ldx * 0.34) / 260);
  const lFaceB = Math.max(0, (-ldx * 0.80 - ldz * 0.60) / 235);
  const lFaceC = Math.max(0, (ldx * 0.76 - ldz * 0.65) / 245);
  const lhotseEnv = clamp01(1 - Math.max(lFaceA, lFaceB, lFaceC));
  const lhotseH = Math.pow(lhotseEnv, 1.14) * EVEREST_MASSIF_ANCHORS.lhotseShoulder.y;

  // Sweeping South Col ridge linking Everest SE Ridge to Lhotse
  const colT = clamp01((x - ax) / (lx - ax));
  const colCenterZ = az + colT * (lz - az) - 16;
  const colProfile = Math.exp(-Math.pow((z - colCenterZ) / 115, 2));
  const colBridgeH =
    smoothstep(ax, ax + 55, x) *
    (1 - smoothstep(lx - 40, lx + 45, x)) *
    colProfile *
    (284 - Math.sin(colT * Math.PI) * 44);

  let baseH = Math.max(mainPyramidalH, westRidgeH, lhotseH, colBridgeH);

  // Gentle, broad geological rock shoulders & inward-carved couloir troughs (zero sub-grid spikes!)
  const broadRibs = ridgedMultifractalFbm(x * 0.0028, z * 0.0028, 3, 2.02, 0.46, 1.4);
  const crestShoulder = smoothFbm2D(x * 0.0052, z * 0.0052, 2);
  const swFaceMask = smoothstep(-280, 210, wx) * smoothstep(-10, 290, wz) * smoothstep(85, 250, baseH);
  const couloirTrough = evalCouloirValleys(x, z, ax, az);

  // Subtle upward rock ribs (+/- 10m over 80m+) + smooth downward couloir valleys
  baseH += (broadRibs - 0.42) * 18 * smoothstep(55, 290, baseH);
  baseH += crestShoulder * 8.5 * smoothstep(90, 340, baseH);
  baseH -= couloirTrough * 15.0 * swFaceMask;

  // Ground borders cleanly beneath terrain
  const edgeMask =
    smoothstep(-1625, -1480, z) *
    (1 - smoothstep(-945, -865, z)) *
    smoothstep(-760, -610, x) *
    (1 - smoothstep(590, 740, x));
  return -14 + edgeMask * (Math.max(0, baseH) + 14);
}

/**
 * Layer 2: Mid-Ground Fluted Ice Wall (Nuptse & Snowy Left West Shoulder)
 * Features a clean, monumental wind-sculpted snowy crest silhouette (zero sawtooth stalagmite spikes!)
 * with smooth broad structural ice ribs across the steep south face while ultra-fine vertical glacial
 * fluting is rendered per-pixel via normal perturbation in the fragment shader.
 */
export function evalNuptseLayerHeight(x: number, z: number): number {
  const spineZ = -962 + Math.sin(x * 0.0038) * 28 - Math.max(0, -x - 140) * 0.085;
  const dz = z - spineZ;

  // Asymmetric ridge profile: steep south face toward valley (+dz), broad glacier backslope (-dz)
  const crossR = dz >= 0 ? dz / 172 : -dz / 195;
  if (crossR >= 1.12) return -14;

  // Iconic silhouette matching close-up & wide reference:
  // - Prominent left snowy West Shoulder dome/peak (~256m at x ≈ -195) rising naturally in front-left of Everest
  // - Broad central Nuptse wall crest (~214–228m across x ≈ -80..+90)
  // - Right saddle mist depression (~168m at x ≈ +160..+290)
  // - Far right snowy alpine ridge (~236m at x ≈ +360..+510)
  const leftSnowShoulder = Math.exp(-Math.pow((x + 195) / 148, 2)) * 256;
  const farLeftApron = Math.exp(-Math.pow((x + 385) / 140, 2)) * 198;
  const centralNuptse = smoothstep(-290, -110, x) * (1 - smoothstep(75, 225, x)) * 224;
  const rightSaddle = smoothstep(55, 190, x) * (1 - smoothstep(265, 420, x)) * 168;
  const rightWing = smoothstep(245, 415, x) * (1 - smoothstep(515, 650, x)) * 238;

  const crestBase = Math.max(leftSnowShoulder, farLeftApron, centralNuptse, rightSaddle, rightWing);

  // Smooth natural alpine crest undulations (broad >= 60m wavelength, never needle teeth)
  const crestWave = smoothFbm2D(x * 0.0062, spineZ * 0.0062, 2);
  const crestLineH = crestBase + crestWave * 9.5 * smoothstep(80, 230, crestBase);

  // Steep convex-to-planar wall descending to the glacier floor
  const wallFalloff = dz >= 0
    ? Math.pow(Math.max(0, 1 - crossR), 1.18)
    : Math.pow(Math.max(0, 1 - crossR), 1.32);
  let h = crestLineH * wallFalloff;

  // Broad, coherent structural ice/rock buttresses on the steep face (tapered to 0 near crest!)
  const wallMidMask =
    smoothstep(18, 62, dz) *
    (1 - smoothstep(125, 165, dz)) *
    smoothstep(45, 145, h);
  const broadFlute = Math.sin(x * 0.026 + smoothFbm2D(x * 0.006, z * 0.006, 2) * 1.4);
  const rockSpur = ridgedMultifractalFbm(x * 0.0075, z * 0.0075, 3, 2.02, 0.45, 1.35);

  h += broadFlute * 5.2 * wallMidMask;
  h += (rockSpur - 0.42) * 10.5 * smoothstep(24, 110, h) * (1 - wallMidMask * 0.35);

  const edgeMask =
    smoothstep(-1205, -1110, z) *
    (1 - smoothstep(-805, -728, z)) *
    smoothstep(-675, -530, x) *
    (1 - smoothstep(525, 665, x));
  return -14 + edgeMask * (Math.max(0, h) + 14);
}

/**
 * Layer 3: Foreground Craggy Framing Peaks
 * Solid, asymmetric dark granite mountains in lower-left and lower-right foreground
 * framing the valley vista without needle spikes.
 */
export function evalFramingLayerHeight(x: number, z: number): number {
  // Lower-Left Granite Spur
  const ldx = (x - EVEREST_MASSIF_ANCHORS.leftFramingPeak.x) / 315;
  const ldz = (z - EVEREST_MASSIF_ANCHORS.leftFramingPeak.z) / 180;
  const leftRidgeCurve = Math.abs(ldz + ldx * 0.16);
  const leftEnv = Math.max(0, 1 - Math.hypot(ldx * 0.84, leftRidgeCurve * 1.18));
  const leftH = Math.pow(leftEnv, 1.12) * EVEREST_MASSIF_ANCHORS.leftFramingPeak.y;

  // Lower-Right Bold Dark Granite Peak (iconic silhouetted foreground frame in wide reference)
  const rdx = (x - EVEREST_MASSIF_ANCHORS.rightFramingPeak.x) / 335;
  const rdz = (z - EVEREST_MASSIF_ANCHORS.rightFramingPeak.z) / 190;
  const rightArete = Math.abs(rdz - rdx * 0.24);
  const rightEnv = Math.max(0, 1 - Math.hypot(rdx * 0.82, rightArete * 1.15));
  const rightH = Math.pow(rightEnv, 1.08) * EVEREST_MASSIF_ANCHORS.rightFramingPeak.y;

  // Low foreground valley threshold keeping the center open
  const centerSaddle =
    Math.exp(-Math.pow((z + 755) / 125, 2)) *
    (1 - smoothstep(420, 700, Math.abs(x))) *
    (34 + 16 * smoothstep(100, 240, Math.abs(x)));

  let h = Math.max(leftH, rightH, centerSaddle);

  // Broad angular rock ridge planes + recessed diagonal couloir groove (no spiky needles)
  const rockFacet = ridgedMultifractalFbm(x * 0.0046 + 3.1, z * 0.0046 - 2.4, 3, 2.02, 0.46, 1.4);
  const broadShoulder = smoothFbm2D(x * 0.0072, z * 0.0072, 2);
  // Iconic diagonal snow gully cutting down the lower-right peak face
  const rightGully = Math.exp(-Math.pow(((x - 365) + (z + 746) * 0.42) / 28, 2)) * smoothstep(220, 320, x);

  h += (rockFacet - 0.42) * 14 * smoothstep(24, 115, h);
  h += broadShoulder * 7.5 * smoothstep(35, 130, h);
  h -= rightGully * 9.5 * smoothstep(45, 140, h);

  // Open central viewing valley so Everest + Nuptse rise completely unobstructed
  const centerNotch = 1 - smoothstep(95, 245, Math.abs(x));
  h *= 1 - centerNotch * 0.74;

  const edgeMask =
    smoothstep(-995, -900, z) *
    (1 - smoothstep(-605, -535, z)) *
    smoothstep(-715, -575, x) *
    (1 - smoothstep(585, 725, x));
  return -14 + edgeMask * (Math.max(0, h) + 14);
}

function evalCompositeHeight(x: number, z: number): number {
  return Math.max(
    evalEverestLayerHeight(x, z),
    evalNuptseLayerHeight(x, z),
    evalFramingLayerHeight(x, z),
  );
}

/**
 * Computes upper-left directional self-shadowing across the 3-layer massif.
 * Light direction from upper left: (-0.74, +0.54, +0.38).
 */
function computeUpperLeftSelfShadow(x: number, y: number, z: number): number {
  const lx = -0.74;
  const ly = 0.54;
  const lz = 0.38;
  const steps = 8;
  const stepDist = 26;
  let maxOcclusion = 0;

  for (let s = 1; s <= steps; s++) {
    const d = s * stepDist;
    const sx = x + lx * d;
    const sz = z + lz * d;
    const rayY = y + ly * d;
    const terrainY = evalCompositeHeight(sx, sz);
    const diff = terrainY - rayY;
    if (diff > 0) {
      maxOcclusion = Math.max(maxOcclusion, clamp01(diff / 22));
    }
  }
  return 1 - maxOcclusion * 0.76;
}

/**
 * Ultra-Detailed Per-Pixel Geological Shader for the 3-Layer Mount Everest & Nuptse Massif:
 * - Analytical central-difference world-space micro-relief & normal perturbation (0.5m resolution!)
 * - Crisp tilted sedimentary rock strata & stepped snow shelves on Everest SW Granite Face
 * - Dense, multi-frequency vertical glacial ice fluting with cool alpine shadows on Nuptse Wall
 * - Cold Himalayan slate/charcoal granite (#10161e to #283444) — zero muddy brown, zero speckled noise
 */
export function applyEverestMassifShader(
  mat: THREE.MeshStandardMaterial,
  textures: ProceduralTextureSet,
  layerKind: 0 | 1 | 2,
): void {
  mat.customProgramCacheKey = () => `everest-massif-layer-${layerKind}-v2`;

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

    shader.uniforms.uRockMap = { value: textures.rockMap ?? textures.meadowMap };
    shader.uniforms.uRockNormal = { value: textures.rockNormal };
    shader.uniforms.uRockRough = { value: textures.rockRough ?? textures.meadowRough };
    shader.uniforms.uRockAo = { value: textures.rockAo };
    shader.uniforms.uLayerKind = { value: layerKind };

    shader.vertexShader = `
      attribute float aSelfShadow;
      attribute float aCrevice;
      varying vec3 vEvWorldPos;
      varying vec3 vEvWorldNormal;
      varying float vEvSelfShadow;
      varying float vEvCrevice;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vEvSelfShadow = aSelfShadow;
       vEvCrevice = aCrevice;
       vec4 evWp = modelMatrix * vec4(transformed, 1.0);
       vEvWorldPos = evWp.xyz;
       vEvWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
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
      uniform float uLayerKind;

      uniform sampler2D uRockMap;
      uniform sampler2D uRockNormal;
      uniform sampler2D uRockRough;
      uniform sampler2D uRockAo;

      varying vec3 vEvWorldPos;
      varying vec3 vEvWorldNormal;
      varying float vEvSelfShadow;
      varying float vEvCrevice;

      float evHash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.23);
        return fract(p.x * p.y);
      }

      float evNoise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(evHash21(i), evHash21(i + vec2(1.0, 0.0)), u.x),
          mix(evHash21(i + vec2(0.0, 1.0)), evHash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float evFbm2(vec2 p) {
        float v = evNoise2(p) * 0.54;
        v += evNoise2(p * 2.13 + vec2(4.7, 9.1)) * 0.28;
        v += evNoise2(p * 4.37 + vec2(1.3, 6.2)) * 0.13;
        v += evNoise2(p * 8.91 + vec2(7.9, 2.5)) * 0.05;
        return v;
      }

      float evRidged2(vec2 p) {
        float n1 = 1.0 - abs(evNoise2(p) * 2.0 - 1.0);
        float n2 = 1.0 - abs(evNoise2(p * 2.15 + vec2(3.1, 7.4)) * 2.0 - 1.0);
        float n3 = 1.0 - abs(evNoise2(p * 4.55 + vec2(6.7, 1.8)) * 2.0 - 1.0);
        return pow(n1, 1.85) * 0.56 + pow(n2, 1.75) * 0.30 + pow(n3, 1.65) * 0.14;
      }

      // Stepped geological strata shelf profile (flat shelf top + steep rock riser)
      float evStrataWave(float coord) {
        float f = fract(coord);
        // Quick riser (0..0.28), flatter shelf slope (0.28..1.0)
        float rise = smoothstep(0.0, 0.24, f);
        float fall = 1.0 - smoothstep(0.24, 0.96, f);
        return rise * fall;
      }

      // Multi-scale vertical glacial ice flutes (Y-stretched sharp ridges + V-grooves)
      float evIceFluteField(vec3 wp) {
        float flowWarp = evFbm2(vec2(wp.x * 0.032, wp.y * 0.016)) * 2.4;
        float xFlow = wp.x + flowWarp * 4.2 + (evNoise2(vec2(wp.x * 0.09, wp.y * 0.035)) - 0.5) * 2.8;
        float f1 = 1.0 - abs(sin(xFlow * 0.24 + evNoise2(vec2(wp.x * 0.05, wp.y * 0.02)) * 1.1));
        float f2 = 1.0 - abs(sin(xFlow * 0.58 + 1.7 + sin(wp.y * 0.06) * 0.6));
        float f3 = 1.0 - abs(sin(xFlow * 1.25 - 0.9 + sin(wp.y * 0.11) * 0.5));
        float seracStep = smoothstep(0.35, 0.72, sin(wp.y * 0.19 + evNoise2(wp.xy * 0.03) * 2.8) * 0.5 + 0.5);
        return pow(f1, 1.45) * 0.48 + pow(f2, 1.35) * 0.34 + pow(f3, 1.25) * 0.18 + (seracStep - 0.5) * 0.12;
      }

      // Rock strata & vertical fracture relief height (world-space)
      float evRockReliefField(vec3 wp) {
        float warp = evFbm2(wp.xy * 0.028) * 5.2;
        float tiltedY = wp.y + wp.x * 0.088 + wp.z * 0.024 + warp;
        float macroBench = evStrataWave(tiltedY * 0.062) * 0.52;
        float medLedge = evStrataWave(tiltedY * 0.19 + 0.35) * 0.30;
        float fineBand = evStrataWave(tiltedY * 0.54 + 0.12) * 0.18;
        float verticalJoint = evRidged2(vec2(wp.x * 0.11 + wp.y * 0.022, wp.y * 0.035));
        float rockChisel = evFbm2(wp.xy * 0.24 + wp.xz * 0.14);
        return (macroBench + medLedge + fineBand) * 0.72 + (1.0 - verticalJoint) * 0.28 + rockChisel * 0.22;
      }

      vec4 evTriplanar(sampler2D tex, vec3 wp, vec3 wPow, float scale) {
        vec4 cx = texture2D(tex, wp.zy * scale);
        vec4 cy = texture2D(tex, wp.xz * scale);
        vec4 cz = texture2D(tex, wp.xy * scale);
        return cx * wPow.x + cy * wPow.y + cz * wPow.z;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <map_fragment>',
        `float evBlendRough = 0.88;
         vec3 evBlendMapN = vec3(0.0, 0.0, 1.0);
         float evBlendAo = 1.0;
         vec3 evAlpenglowAdd = vec3(0.0);
         vec3 evSnowGlint = vec3(0.0);
         vec3 evWorldPerturb = vec3(0.0);
         {
           vec3 wp = vEvWorldPos;
           vec3 wN = normalize(vEvWorldNormal);
           vec3 wPow = pow(abs(wN), vec3(4.0));
           wPow /= max(wPow.x + wPow.y + wPow.z, 0.0001);

           float h = wp.y;
           float slopeY = clamp(wN.y, 0.0, 1.0);
           float detailNoise = evFbm2(wp.xy * 0.052 + wp.xz * 0.032);
           float microNoise = evFbm2(wp.xy * 0.22 + wp.xz * 0.15);

           vec3 rockTex = evTriplanar(uRockMap, wp, wPow, 0.032).rgb;
           float rockLum = clamp(dot(rockTex, vec3(0.299, 0.587, 0.114)), 0.30, 1.25);
           vec3 rockN = normalize(evTriplanar(uRockNormal, wp, wPow, 0.042).xyz * 2.0 - 1.0);
           float rockR = evTriplanar(uRockRough, wp, wPow, 0.038).g;
           float rockA = evTriplanar(uRockAo, wp, wPow, 0.038).r;

           // Tilted geological strata signal for crisp granite ledges & Everest Yellow Band
           float warp = detailNoise * 6.5;
           float strataTilt = h + wp.x * 0.088 + wp.z * 0.022 + warp;
           float macroBench = evStrataWave(strataTilt * 0.062);
           float medLedge = evStrataWave(strataTilt * 0.19 + 0.35);
           float fineBand = evStrataWave(strataTilt * 0.54 + 0.12);
           float strataShelf = clamp(macroBench * 0.45 + medLedge * 0.35 + fineBand * 0.20, 0.0, 1.0);
           float verticalCleavage = evRidged2(vec2(wp.x * 0.11 + h * 0.018, h * 0.034));

           // Dendritic branching snow couloirs descending rock faces
           float couloirBranch = evRidged2(vec2(wp.x * 0.046 + (h - 240.0) * 0.014 + detailNoise * 0.65, h * 0.0085));
           float fineGully = evRidged2(vec2(wp.x * 0.115 - h * 0.022, h * 0.016));

           // Fine multi-scale vertical glacial ice flutes
           float fluteVal = evIceFluteField(wp);

           // Cold Himalayan Slate & Charcoal Granite Palette (#0f141c to #283444, ZERO muddy brown)
           vec3 deepShadowSlate = vec3(0.058, 0.078, 0.108); // #0f141c
           vec3 darkGranite     = vec3(0.090, 0.118, 0.158); // #171e28
           vec3 midGranite      = vec3(0.128, 0.165, 0.214); // #212a37
           vec3 coldLimestone   = vec3(0.215, 0.248, 0.295); // subtle Everest upper band grey-slate

           vec3 graniteCol = mix(deepShadowSlate, darkGranite, smoothstep(0.22, 0.76, detailNoise));
           graniteCol = mix(graniteCol, midGranite, smoothstep(0.45, 0.85, strataShelf) * 0.72);
           // Everest Yellow Band cold limestone strata highlight across upper SW wall
           float yellowBandZone = (uLayerKind < 0.5)
             ? smoothstep(285.0, 345.0, h) * (1.0 - smoothstep(375.0, 420.0, h)) * smoothstep(0.50, 0.85, medLedge)
             : 0.0;
           graniteCol = mix(graniteCol, coldLimestone, yellowBandZone * 0.58);
           graniteCol *= mix(0.80, 1.15, rockLum);
           graniteCol *= mix(0.60, 1.06, 1.0 - verticalCleavage * 0.45);
           graniteCol *= mix(0.72, 1.08, rockA);

           // Crisp per-layer Snow & Glacial Ice placement
           float snowMask = 0.0;
           float iceFluteStrength = 0.0;
           if (uLayerKind < 0.5) {
             // LAYER 0: Mount Everest Pyramid
             // Steep SW rock face stays primarily stark charcoal granite with crisp thin snow sitting on
             // tilted strata ledge tops + bright snow-filled vertical/diagonal couloir channels + white West/Summit ridges
             float shelfCatch = smoothstep(0.58, 0.72, medLedge * 0.62 + fineBand * 0.38)
               * smoothstep(0.28, 0.48, slopeY)
               * smoothstep(145.0, 235.0, h);
             float couloirChute = smoothstep(0.58, 0.70, couloirBranch + fineGully * 0.28 + vEvCrevice * 0.45)
               * smoothstep(0.22, 0.38, slopeY)
               * smoothstep(125.0, 220.0, h);
             float westRidgeCap = smoothstep(-35.0, -210.0, wp.x) * smoothstep(0.48, 0.62, slopeY) * smoothstep(160.0, 240.0, h);
             float flatSnowApron = smoothstep(0.58, 0.68, slopeY + (detailNoise - 0.5) * 0.10) * smoothstep(155.0, 250.0, h);
             float summitCap = smoothstep(422.0, 448.0, h) * smoothstep(0.32, 0.48, slopeY);
             snowMask = max(max(shelfCatch * 0.94, couloirChute), max(max(westRidgeCap, flatSnowApron), summitCap));
             snowMask = smoothstep(0.36, 0.52, snowMask + (microNoise - 0.5) * 0.08);
             iceFluteStrength = 0.24 * snowMask;
           } else if (uLayerKind < 1.5) {
             // LAYER 1: Mid-Ground Nuptse & Snowy Left Shoulder Wall
             // Smooth wind-packed snow crest on top + jagged dark rock cornice outcrops just below crest +
             // packed fine vertical glacial ice flutes across the entire steep south wall!
             float crestSnow = smoothstep(0.58, 0.68, slopeY) * smoothstep(110.0, 175.0, h);
             float wallIce = smoothstep(54.0, 102.0, h + (detailNoise - 0.5) * 20.0);
             // Exposed dark granite crag bands protruding along steepest rock faces beneath summit snow cap
             float rockOutcropBand = smoothstep(0.52, 0.72, (1.0 - slopeY) * 1.18 + verticalCleavage * 0.34 - fluteVal * 0.35)
               * smoothstep(145.0, 195.0, h) * (1.0 - smoothstep(232.0, 255.0, h));
             float lowerRockSpur = smoothstep(0.62, 0.76, (1.0 - slopeY) + verticalCleavage * 0.28)
               * (1.0 - smoothstep(110.0, 175.0, h));
             float rockCut = max(rockOutcropBand * 0.88, lowerRockSpur * 0.92);
             snowMask = clamp(max(crestSnow, wallIce * smoothstep(0.30, 0.54, fluteVal + slopeY * 0.55)) - rockCut, 0.0, 1.0);
             snowMask = smoothstep(0.32, 0.48, snowMask + (microNoise - 0.5) * 0.06);
             iceFluteStrength = smoothstep(0.08, 0.45, snowMask) * (1.0 - smoothstep(0.68, 0.84, slopeY) * 0.65);
           } else {
             // LAYER 2: Foreground Dark Granite Framing Peaks
             // Bold charcoal granite with crisp snow strictly in diagonal couloirs & sheltered top ledges
             float gullySnow = smoothstep(0.60, 0.72, couloirBranch + vEvCrevice * 0.48)
               * smoothstep(0.34, 0.48, slopeY)
               * smoothstep(52.0, 118.0, h);
             float ledgeDust = smoothstep(0.70, 0.82, strataShelf * slopeY * 1.45) * smoothstep(82.0, 145.0, h);
             float rightGullyMask = exp(-pow(((wp.x - 365.0) + (wp.z + 746.0) * 0.42) / 18.0, 2.0))
               * smoothstep(240.0, 320.0, wp.x)
               * smoothstep(68.0, 125.0, h);
             snowMask = smoothstep(0.38, 0.54, max(max(gullySnow, ledgeDust), rightGullyMask) + (microNoise - 0.5) * 0.08);
             iceFluteStrength = 0.12 * snowMask;
           }

           snowMask = clamp(snowMask + uSnowFrost * smoothstep(0.45, 0.62, slopeY) * 0.55, 0.0, 1.0);

           // Analytical world-space gradient of our fine rock strata & vertical glacial ice flutes (0.55m sharp detail!)
           float eps = 0.55;
           float rockW = 1.0 - snowMask * 0.72;
           float rC = evRockReliefField(wp);
           float rX = evRockReliefField(wp + vec3(eps, 0.0, 0.0));
           float rY = evRockReliefField(wp + vec3(0.0, eps, 0.0));
           float rZ = evRockReliefField(wp + vec3(0.0, 0.0, eps));
           vec3 rockGrad = vec3(rX - rC, rY - rC, rZ - rC) / eps;

           float fC = evIceFluteField(wp);
           float fX = evIceFluteField(wp + vec3(eps, 0.0, 0.0));
           float fY = evIceFluteField(wp + vec3(0.0, eps, 0.0));
           float fZ = evIceFluteField(wp + vec3(0.0, 0.0, eps));
           vec3 fluteGrad = vec3(fX - fC, fY - fC, fZ - fC) / eps;

           float rockBumpAmp = 1.35 * rockW;
           float fluteBumpAmp = (uLayerKind > 0.5 && uLayerKind < 1.5 ? 2.45 : 0.95) * iceFluteStrength;
           evWorldPerturb = -(rockGrad * rockBumpAmp + fluteGrad * fluteBumpAmp);
           vec3 pWN = normalize(wN + evWorldPerturb * 0.58);

           // High-albedo Glacial White-Blue Snow (#f0f6ff to #cce0ff) with crisp shadowed ice-flute blue grooves
           vec3 snowBright = vec3(0.945, 0.968, 1.000); // #f1f7ff
           vec3 iceBlue    = vec3(0.760, 0.855, 0.985); // #c2daff
           vec3 fluteShade = vec3(0.440, 0.610, 0.845);
           float fluteShadowVal = clamp(1.0 - fC, 0.0, 1.0) * iceFluteStrength;
           vec3 snowCol = mix(snowBright, iceBlue, smoothstep(0.22, 0.76, microNoise) * 0.34 + vEvCrevice * 0.35);
           snowCol = mix(snowCol, fluteShade, smoothstep(0.32, 0.88, fluteShadowVal) * 0.52);

           // Upper-left high-contrast directional sunlight shading using perturbed detail normal pWN!
           vec3 upperLeftSun = normalize(vec3(-0.74, 0.54, 0.38));
           vec3 sceneSun = normalize(uSunDir);
           vec3 keyLightDir = normalize(mix(upperLeftSun, sceneSun, 0.24));
           float ndl = max(dot(pWN, keyLightDir), 0.0);
           float litContrast = clamp(ndl * vEvSelfShadow, 0.0, 1.0);
           float shadowShade = mix(0.34, 1.15, smoothstep(0.04, 0.74, litContrast));

           // Crisp micro-cavity occlusion inside granite ledges & vertical flute grooves
           float microAO = mix(1.0 - fluteShadowVal * 0.28, mix(0.76, 1.04, rC * 0.72), rockW);

           vec3 baseAlb = mix(graniteCol, snowCol, snowMask);
           baseAlb *= shadowShade * microAO;
           // Cool alpine bounce light in unlit right-side shadows & crevices
           baseAlb = mix(
             baseAlb,
             baseAlb * vec3(0.76, 0.88, 1.08) + vec3(0.025, 0.048, 0.095) * snowMask,
             (1.0 - smoothstep(0.08, 0.56, litContrast)) * 0.58
           );

           // Alpenglow on sunlit snow faces at Dawn / Dusk / Golden Hour
           float highPeakMask = smoothstep(130.0, 290.0, h);
           evAlpenglowAdd = uAlpenglowColor * (uAlpenglowStrength * pow(litContrast, 1.5) * highPeakMask * snowMask * 0.42);

           // Crisp glacial specular glint + moonlight reflection along perturbed normals
           vec3 viewD = normalize(cameraPosition - wp);
           vec3 halfV = normalize(keyLightDir + viewD);
           float specGlint = pow(max(dot(pWN, halfV), 0.0), 52.0) * snowMask * vEvSelfShadow;
           evSnowGlint = uSunColor * (specGlint * 0.24) + vec3(0.78, 0.88, 1.0) * (uMoonGlint * specGlint * 0.36);

           diffuseColor.rgb = baseAlb;
           evBlendRough = mix(clamp(rockR * 1.06, 0.68, 0.96), mix(0.38, 0.22, fluteShadowVal), snowMask);
           vec3 iceN = normalize(vec3((microNoise - 0.5) * 0.14, (detailNoise - 0.5) * 0.12, 1.0));
           evBlendMapN = normalize(mix(rockN, iceN, snowMask * 0.62));
           evBlendAo = mix(rockA, 0.95, snowMask * 0.60);
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness * evBlendRough;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#if defined( USE_NORMALMAP_TANGENTSPACE )
           vec3 mapN = evBlendMapN;
           mapN.xy *= normalScale;
           normal = normalize( tbn * mapN );
         #endif
         normal = normalize( normal + (mat3(viewMatrix) * evWorldPerturb) * 0.42 );`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#ifdef USE_AOMAP
           float ambientOcclusion = ( evBlendAo - 1.0 ) * aoMapIntensity + 1.0;
           reflectedLight.indirectDiffuse *= ambientOcclusion;
         #endif`,
      )
      .replace(
        '#include <dithering_fragment>',
        `gl_FragColor.rgb += evAlpenglowAdd + evSnowGlint;
         #include <dithering_fragment>`,
      )
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        {
          // Subtle base-anchored alpine depth haze preserving razor-sharp high-altitude ridges
          vec3 toFrag = vEvWorldPos - cameraPosition;
          float fragDist = length(toFrag);
          vec3 rayDir = toFrag / max(fragDist, 0.0001);
          float fragH = max(vEvWorldPos.y, 0.0);
          float alpineClear = exp(-fragH * 0.012);
          float opticalDepth = max(0.0, fragDist - 540.0) * uHazeDensity * 0.20 * (0.12 + 0.88 * alpineClear);
          float hazeFactor = clamp(1.0 - exp(-opticalDepth), 0.0, uMaxHaze * 0.40);
          vec3 coolAlpineHaze = mix(uHazeColor, vec3(0.58, 0.72, 0.90), 0.36);
          float sunScatter = pow(max(dot(rayDir, normalize(uSunDir)), 0.0), 4.0);
          vec3 aerialTint = mix(coolAlpineHaze, mix(coolAlpineHaze, uSunColor, 0.25), sunScatter * 0.45);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialTint, hazeFactor);
        }`,
      );
  };
}

function buildMassifLayerMesh(
  name: string,
  centerX: number,
  centerZ: number,
  width: number,
  depth: number,
  segX: number,
  segZ: number,
  layerKind: 0 | 1 | 2,
  heightFn: (x: number, z: number) => number,
  textures: ProceduralTextureSet,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const count = posAttr.count;
  const selfShadows = new Float32Array(count);
  const crevices = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    const wy = heightFn(wx, wz);
    posAttr.setXYZ(i, wx, wy, wz);

    // Local couloir / groove concavity depth
    const nAvg =
      (heightFn(wx - 9, wz) + heightFn(wx + 9, wz) + heightFn(wx, wz - 9) + heightFn(wx, wz + 9)) *
      0.25;
    crevices[i] = clamp01((nAvg - wy) / 7.5);
    selfShadows[i] = computeUpperLeftSelfShadow(wx, wy, wz);
  }

  geo.setAttribute('aSelfShadow', new THREE.BufferAttribute(selfShadows, 1));
  geo.setAttribute('aCrevice', new THREE.BufferAttribute(crevices, 1));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.85,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.FrontSide,
  });
  applyEverestMassifShader(mat, textures, layerKind);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.nonCollidable = true;
  mesh.userData.skipNavMesh = true;
  mesh.userData.everestLayerKind = layerKind;
  return mesh;
}

/**
 * Builds the purely scenic, multi-layered 3-Plane Mount Everest & Nuptse Massif:
 * 1. Background Summit Pyramid (Mount Everest + Lhotse Shoulder) — 320x256 segments
 * 2. Mid-Ground Fluted Ice Wall (Nuptse & Snowy Left Shoulder) — 320x256 segments
 * 3. Foreground Dark Framing Peaks — 288x256 segments
 */
export function createEverestMassif(textures: ProceduralTextureSet): EverestMassifBuild {
  const group = new THREE.Group();
  group.name = 'himalaya-everest-massif';
  group.userData.nonCollidable = true;
  group.userData.skipNavMesh = true;

  const everestMesh = buildMassifLayerMesh(
    'everest-summit-pyramid',
    -15,
    -1245,
    1520,
    760,
    320,
    256,
    0,
    evalEverestLayerHeight,
    textures,
  );
  const nuptseMesh = buildMassifLayerMesh(
    'nuptse-fluted-ice-wall',
    -10,
    -965,
    1360,
    490,
    320,
    256,
    1,
    evalNuptseLayerHeight,
    textures,
  );
  const framingMesh = buildMassifLayerMesh(
    'foreground-framing-peaks',
    10,
    -762,
    1440,
    465,
    288,
    256,
    2,
    evalFramingLayerHeight,
    textures,
  );

  group.add(everestMesh, nuptseMesh, framingMesh);
  return {
    group,
    everestMesh,
    nuptseMesh,
    framingMesh,
  };
}
