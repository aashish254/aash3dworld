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
 * Smooth tectonic FBM for broad geological domain warping and massif facets.
 */
function smoothFbm2D(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += simplex2D(x * freq + o * 13.7, z * freq - o * 7.9) * amp;
    norm += amp;
    freq *= 2.06;
    amp *= 0.49;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Ridged Multifractal FBM bounded in [0, 1] for structural geological arêtes, rock ribs, and buttresses.
 */
export function ridgedMultifractalFbm(
  x: number,
  z: number,
  octaves = 4,
  lacunarity = 2.06,
  gain = 0.5,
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
    weight = clamp01(signal * 1.82);
    sum += signal * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Dendritic branching glacial couloir & avalanche chute carving down Everest's Southwest Face.
 * Returns [0..1] gully depth without periodic repetition or single-vertex spikes.
 */
function evalCouloirValleys(x: number, z: number, ax: number, az: number): number {
  const dx = x - ax;
  const dz = Math.max(18, z - az);
  const fan = dx / (dz * 0.58 + 38);
  const w1 = smoothFbm2D(x * 0.0046, z * 0.0046, 3) * 0.21;
  const w2 = smoothFbm2D(x * 0.011 + 7.2, z * 0.011 - 4.5, 2) * 0.085;

  // Major Southwest Face gullies (Great Couloir / Central Gully / West Shoulder Chute / SE Couloir)
  const g1 = Math.exp(-Math.pow((fan + 0.42 + w1) / 0.115, 2));
  const g2 = Math.exp(-Math.pow((fan + 0.06 + w1 * 0.85 + w2) / 0.095, 2));
  const g3 = Math.exp(-Math.pow((fan - 0.31 - w1 * 0.9 + w2) / 0.105, 2));
  const g4 = Math.exp(-Math.pow((fan - 0.64 - w1 * 0.7) / 0.125, 2));
  const g5 = Math.exp(-Math.pow((fan + 0.76 - w1 * 0.65) / 0.135, 2));

  // Secondary tributary gullies higher on the upper pyramid
  const upperFade = smoothstep(50, 190, dz) * (1 - smoothstep(260, 420, dz));
  const sub1 = Math.exp(-Math.pow((fan - 0.14 + w2 * 1.4) / 0.068, 2)) * 0.65 * upperFade;
  const sub2 = Math.exp(-Math.pow((fan + 0.24 - w2 * 1.3) / 0.072, 2)) * 0.68 * upperFade;

  return Math.max(g1, g2, g3, g4, g5, sub1, sub2);
}

/**
 * Layer 1: Background Summit Pyramid (Mount Everest + Lhotse Shoulder)
 * Sculpted as a sharp, monumental Himalayan horn pyramid with:
 * - Crisp pyramidal apex & serrated West Ridge descending left with geological gendarmes
 * - Steep Southwest Face broken by rocky vertical buttresses, dendritic couloirs, and strata benches
 * - Sweeping Southeast Ridge descending to the South Col and rising onto Lhotse on the right
 */
export function evalEverestLayerHeight(x: number, z: number): number {
  const ax = EVEREST_MASSIF_ANCHORS.everestApex.x;
  const az = EVEREST_MASSIF_ANCHORS.everestApex.z;
  const dx = x - ax;
  const dz = z - az;

  // Multi-scale geological domain warp so ridge lines bend naturally (anchored cleanly at apex)
  const radialFade = smoothstep(24, 240, Math.hypot(dx, dz));
  const warpX = smoothFbm2D(x * 0.0023, z * 0.0023, 3) * 28 * radialFade;
  const warpZ = smoothFbm2D(x * 0.0023 + 19.3, z * 0.0023 - 8.1, 3) * 24 * radialFade;
  const wx = dx + warpX;
  const wz = dz + warpZ;

  // Sharp 3-faceted pyramidal horn around apex (-24, -1235) matching real Everest SW/SE triangular silhouette
  const dSouthWest = Math.max(0, (wz * 0.94 - wx * 0.28) / 368);
  const dWestNorth = Math.max(0, (-wx * 0.76 - wz * 0.65) / 348);
  const dEastSide = Math.max(0, (wx * 0.82 - wz * 0.57) / 356);
  const pyramidDist = Math.max(dSouthWest, dWestNorth, dEastSide);

  const mainEnv = clamp01(1 - pyramidDist);
  // Crisp, steep upper triangular summit pyramid + sweeping glacial lower buttresses
  const mainPyramidalH =
    (Math.pow(mainEnv, 1.06) * 0.78 + Math.pow(mainEnv, 1.62) * 0.22) *
    EVEREST_MASSIF_ANCHORS.everestApex.y;

  // Sweeping serrated West Ridge arête descending left-southwest from summit
  const westCurve = smoothFbm2D(wx * 0.0035, 1.7, 2) * 20 * smoothstep(20, 220, -wx);
  const westRidgeZ = az + Math.min(0, wx) * -0.15 + westCurve;
  const westDistZ = Math.abs(z - westRidgeZ) / (132 + Math.max(0, -wx) * 0.22);
  const leftMask = smoothstep(18, -75, wx) * clamp01(1 - Math.max(0, -wx) / 575);
  const westRidgeH =
    leftMask *
    Math.pow(Math.max(0, 1 - westDistZ), 1.38) *
    (342 - smoothstep(0, 510, -wx) * 185);

  // Secondary Lhotse / East Shoulder Peak peeking behind the right saddle mist
  const lx = EVEREST_MASSIF_ANCHORS.lhotseShoulder.x;
  const lz = EVEREST_MASSIF_ANCHORS.lhotseShoulder.z;
  const ldx = x - lx;
  const ldz = z - lz;
  const lWarp = smoothFbm2D(x * 0.0032, z * 0.0032, 2) * 14 * smoothstep(20, 160, Math.hypot(ldx, ldz));
  const lFaceA = Math.max(0, ((ldz + lWarp * 0.4) * 0.90 + (ldx + lWarp) * 0.34) / 248);
  const lFaceB = Math.max(0, (-(ldx + lWarp) * 0.80 - (ldz + lWarp * 0.4) * 0.60) / 224);
  const lFaceC = Math.max(0, ((ldx + lWarp) * 0.76 - (ldz + lWarp * 0.4) * 0.65) / 236);
  const lhotseEnv = clamp01(1 - Math.max(lFaceA, lFaceB, lFaceC));
  const lhotseH = Math.pow(lhotseEnv, 1.16) * EVEREST_MASSIF_ANCHORS.lhotseShoulder.y;

  // Sweeping Southeast Ridge descending cleanly to South Col saddle before rising to Lhotse
  const colT = clamp01((x - ax) / (lx - ax));
  const colCenterZ = az + colT * (lz - az) - 18 + Math.sin(colT * Math.PI) * 14;
  const colProfile = Math.exp(-Math.pow((z - colCenterZ) / 96, 2));
  const colBridgeH =
    smoothstep(ax + 12, ax + 68, x) *
    (1 - smoothstep(lx - 42, lx + 38, x)) *
    colProfile *
    (252 - Math.sin(colT * Math.PI) * 58);

  let baseH = Math.max(mainPyramidalH, westRidgeH, lhotseH, colBridgeH);

  // Multi-scale geological buttresses and deeply incised couloir troughs (zero periodic sin steps!)
  const apexLock = smoothstep(12, 68, Math.hypot(dx, dz));
  const primaryRibs = ridgedMultifractalFbm(x * 0.0034, z * 0.0034, 4, 2.06, 0.49, 1.55);
  const secondarySpurs = ridgedMultifractalFbm(x * 0.0078 + 5.3, z * 0.0078 - 2.9, 3, 2.04, 0.48, 1.45);
  const crestGendarme = smoothFbm2D(x * 0.0072, z * 0.0072, 3);

  const swFaceMask =
    smoothstep(-280, 220, wx) *
    smoothstep(-6, 300, wz) *
    smoothstep(70, 230, baseH);
  const couloirTrough = evalCouloirValleys(x, z, ax, az);

  baseH += (primaryRibs - 0.40) * 23.0 * smoothstep(50, 270, baseH) * apexLock;
  baseH += (secondarySpurs - 0.42) * 11.5 * smoothstep(70, 310, baseH) * apexLock;
  baseH += crestGendarme * 9.0 * smoothstep(95, 340, baseH) * apexLock;
  baseH -= couloirTrough * 22.0 * swFaceMask;

  // Ground borders cleanly beneath terrain
  const edgeMask =
    smoothstep(-1625, -1480, z) *
    (1 - smoothstep(-945, -865, z)) *
    smoothstep(-760, -610, x) *
    (1 - smoothstep(590, 740, x));
  return -14 + edgeMask * (Math.max(0, baseH) + 14);
}

/**
 * Layer 2: Mid-Ground Asymmetric Glacial Wall (Nuptse & Snowy West Shoulder Peak)
 * Sculpted with a crisp, asymmetric wind-carved alpine ridge crest and irregular,
 * domain-warped glacial ice buttresses & avalanche chutes (ZERO periodic sine stripes!).
 */
export function evalNuptseLayerHeight(x: number, z: number): number {
  const spineWarp = smoothFbm2D(x * 0.0036, -3.4, 3) * 26;
  const spineZ = -962 + spineWarp - Math.max(0, -x - 135) * 0.092;
  const dz = z - spineZ;

  // Asymmetric ridge profile: steep fluted south face toward valley (+dz), sweeping backslope (-dz)
  const crossR = dz >= 0 ? dz / 176 : -dz / 196;
  if (crossR >= 1.14) return -14;

  // Iconic asymmetric Himalayan silhouette:
  // - Sharp snowy West Shoulder peak (~256m at x ≈ -190) rising in front-left of Everest
  // - Serrated asymmetric Nuptse ridge crest descending gently toward the central-right saddle
  // - Right misty saddle (~158m at x ≈ +185) and far-right snow spur (~238m at x ≈ +385)
  const leftSnowShoulder = Math.exp(-Math.pow((x + 190) / 138, 2)) * 256;
  const farLeftApron = Math.exp(-Math.pow((x + 382) / 142, 2)) * 196;
  const nuptseEastPeak = Math.exp(-Math.pow((x + 42) / 132, 2)) * 228;
  const centralNuptse = smoothstep(-290, -110, x) * (1 - smoothstep(75, 225, x)) * 212;
  const rightSaddle = smoothstep(55, 190, x) * (1 - smoothstep(265, 420, x)) * 162;
  const rightWing = smoothstep(245, 415, x) * (1 - smoothstep(515, 650, x)) * 238;

  const crestBase = Math.max(
    leftSnowShoulder,
    farLeftApron,
    nuptseEastPeak,
    centralNuptse,
    rightSaddle,
    rightWing,
  );

  // Smooth multi-scale alpine crest undulations (continuous across adjacent vertices)
  const crestWave = smoothFbm2D(x * 0.0064, spineZ * 0.0064, 3);
  const crestRidge = ridgedMultifractalFbm(x * 0.0044 + 4.1, spineZ * 0.0044, 3, 2.02, 0.45, 1.35);
  const crestLineH =
    crestBase +
    (crestWave * 8.5 + (crestRidge - 0.42) * 11.0) * smoothstep(80, 230, crestBase);

  // Steep concave-to-planar face descending to the Khumbu glacier apron
  const wallFalloff = dz >= 0
    ? Math.pow(Math.max(0, 1 - crossR), 1.24)
    : Math.pow(Math.max(0, 1 - crossR), 1.34);
  let h = crestLineH * wallFalloff;

  // Aperiodic, fall-line-aligned glacial ice buttresses & rocky spurs across the steep south wall
  // (tapered near crest so crest skyline stays sharp and continuous without stalagmite spikes)
  const wallMidMask =
    smoothstep(16, 62, dz) *
    (1 - smoothstep(128, 168, dz)) *
    smoothstep(38, 138, h);

  // Domain-warped downslope ribs (stretched vertically along z/slope, zero periodic sine!)
  const ribWarp = smoothFbm2D(x * 0.0085, z * 0.0085, 2) * 28;
  const iceButtress = ridgedMultifractalFbm((x + ribWarp) * 0.0115, z * 0.0038, 3, 2.05, 0.48, 1.5);
  const rockSpur = ridgedMultifractalFbm(x * 0.0068 - 2.3, z * 0.0068 + 1.9, 3, 2.04, 0.46, 1.45);
  const chuteCarve = ridgedMultifractalFbm((x - ribWarp * 0.7) * 0.014 + 9.1, z * 0.0045, 2, 2.02, 0.45, 1.6);

  h += (iceButtress - 0.42) * 16.5 * wallMidMask;
  h -= (chuteCarve - 0.45) * 9.5 * wallMidMask;
  h += (rockSpur - 0.42) * 12.5 * smoothstep(24, 110, h) * (1 - wallMidMask * 0.25);

  const edgeMask =
    smoothstep(-1205, -1110, z) *
    (1 - smoothstep(-805, -728, z)) *
    smoothstep(-675, -530, x) *
    (1 - smoothstep(525, 665, x));
  return -14 + edgeMask * (Math.max(0, h) + 14);
}

/**
 * Layer 3: Foreground Craggy Granite Framing Peaks
 * Asymmetric, fractured dark Himalayan spurs on left and right framing the valley vista.
 */
export function evalFramingLayerHeight(x: number, z: number): number {
  const warpL = smoothFbm2D(x * 0.0048, z * 0.0048, 2) * 0.12;
  // Lower-Left Granite Spur
  const ldx = (x - EVEREST_MASSIF_ANCHORS.leftFramingPeak.x) / 315;
  const ldz = (z - EVEREST_MASSIF_ANCHORS.leftFramingPeak.z) / 180;
  const leftRidgeCurve = Math.abs(ldz + ldx * 0.16 + warpL);
  const leftEnv = Math.max(0, 1 - Math.hypot(ldx * 0.84, leftRidgeCurve * 1.18));
  const leftH = Math.pow(leftEnv, 1.16) * EVEREST_MASSIF_ANCHORS.leftFramingPeak.y;

  // Lower-Right Bold Dark Granite Peak
  const rdx = (x - EVEREST_MASSIF_ANCHORS.rightFramingPeak.x) / 335;
  const rdz = (z - EVEREST_MASSIF_ANCHORS.rightFramingPeak.z) / 190;
  const rightArete = Math.abs(rdz - rdx * 0.24 + warpL);
  const rightEnv = Math.max(0, 1 - Math.hypot(rdx * 0.82, rightArete * 1.15));
  const rightH = Math.pow(rightEnv, 1.12) * EVEREST_MASSIF_ANCHORS.rightFramingPeak.y;

  // Low foreground valley threshold keeping the center open
  const centerSaddle =
    Math.exp(-Math.pow((z + 755) / 125, 2)) *
    (1 - smoothstep(420, 700, Math.abs(x))) *
    (34 + 16 * smoothstep(100, 240, Math.abs(x)));

  let h = Math.max(leftH, rightH, centerSaddle);

  // Multi-octave angular rock ribs + recessed diagonal snow gullies
  const rockFacet = ridgedMultifractalFbm(x * 0.0052 + 3.1, z * 0.0052 - 2.4, 4, 2.05, 0.48, 1.5);
  const secondaryCrag = ridgedMultifractalFbm(x * 0.011 - 4.7, z * 0.011 + 6.2, 3, 2.04, 0.46, 1.4);
  const broadShoulder = smoothFbm2D(x * 0.0074, z * 0.0074, 3);
  const rightGully =
    Math.exp(-Math.pow((x - 365 + (z + 746) * 0.42) / 26, 2)) * smoothstep(220, 320, x);
  const leftGully =
    Math.exp(-Math.pow((x + 385 - (z + 775) * 0.36) / 28, 2)) * smoothstep(-220, -320, x);

  h += (rockFacet - 0.40) * 16.5 * smoothstep(22, 115, h);
  h += (secondaryCrag - 0.44) * 7.5 * smoothstep(40, 130, h);
  h += broadShoulder * 7.0 * smoothstep(35, 130, h);
  h -= (rightGully + leftGully) * 11.0 * smoothstep(45, 140, h);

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

interface CompositeHeightGrid {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  nx: number;
  nz: number;
  data: Float32Array;
}

let cachedShadowGrid: CompositeHeightGrid | null = null;

function getCompositeShadowGrid(): CompositeHeightGrid {
  if (cachedShadowGrid) return cachedShadowGrid;
  const minX = -780;
  const maxX = 760;
  const minZ = -1640;
  const maxZ = -520;
  const nx = 160;
  const nz = 128;
  const data = new Float32Array((nx + 1) * (nz + 1));

  for (let iz = 0; iz <= nz; iz++) {
    const z = minZ + (iz / nz) * (maxZ - minZ);
    for (let ix = 0; ix <= nx; ix++) {
      const x = minX + (ix / nx) * (maxX - minX);
      data[iz * (nx + 1) + ix] = evalCompositeHeight(x, z);
    }
  }
  cachedShadowGrid = { minX, maxX, minZ, maxZ, nx, nz, data };
  return cachedShadowGrid;
}

function sampleCompositeShadowGrid(grid: CompositeHeightGrid, x: number, z: number): number {
  const fx = ((x - grid.minX) / (grid.maxX - grid.minX)) * grid.nx;
  const fz = ((z - grid.minZ) / (grid.maxZ - grid.minZ)) * grid.nz;
  if (fx <= 0 || fx >= grid.nx || fz <= 0 || fz >= grid.nz) return -14;
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const tz = fz - iz;
  const stride = grid.nx + 1;
  const i00 = iz * stride + ix;
  const h00 = grid.data[i00];
  const h10 = grid.data[i00 + 1];
  const h01 = grid.data[i00 + stride];
  const h11 = grid.data[i00 + stride + 1];
  return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
}

/**
 * Computes dual-azimuth solar horizon self-shadowing across the 3-layer massif
 * using a fast bilinear composite heightfield grid.
 */
function computeDualHorizonSelfShadowFast(
  grid: CompositeHeightGrid,
  x: number,
  y: number,
  z: number,
): [number, number] {
  if (y <= -6) return [1, 1];
  const steps = 8;
  const stepDist = 26;

  let maxOccW = 0;
  let maxOccE = 0;
  for (let s = 1; s <= steps; s++) {
    const d = s * stepDist;
    const hW = sampleCompositeShadowGrid(grid, x - 0.74 * d, z + 0.42 * d);
    const diffW = hW - (y + 0.52 * d);
    if (diffW > 0) {
      maxOccW = Math.max(maxOccW, clamp01(diffW / 24));
    }
    const hE = sampleCompositeShadowGrid(grid, x + 0.72 * d, z + 0.46 * d);
    const diffE = hE - (y + 0.50 * d);
    if (diffE > 0) {
      maxOccE = Math.max(maxOccE, clamp01(diffE / 24));
    }
  }
  return [1 - maxOccW * 0.78, 1 - maxOccE * 0.78];
}

/**
 * Photorealistic Per-Pixel Geological & Glacial Shader for the 3-Layer Mount Everest & Nuptse Massif:
 * - Zero periodic sine stripes: purely multi-octave, domain-warped aperiodic FBM & ridged noise
 * - Authentic Everest Southwest Face dark gneiss/schist ribs, dendritic snow couloirs, and tilted Yellow Band strata
 * - Fine, non-periodic vertical glacial snow/ice flutes & serac cliff ledges with cool alpine blue shadows
 * - Per-pixel 3D central-difference micro-normal relief (0.40m world-space resolution)
 * - Height-attenuated Himalayan atmospheric perspective (crystal-clear summit against deep sky, misty valley base)
 */
export function applyEverestMassifShader(
  mat: THREE.MeshStandardMaterial,
  textures: ProceduralTextureSet,
  layerKind: 0 | 1 | 2,
): void {
  mat.customProgramCacheKey = () => `everest-massif-layer-${layerKind}-v3`;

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
      attribute vec2 aHorizonOcc;
      attribute float aCrevice;
      attribute float aRidgeExposure;
      varying vec3 vEvWorldPos;
      varying vec3 vEvWorldNormal;
      varying vec2 vEvHorizonOcc;
      varying float vEvCrevice;
      varying float vEvRidgeExposure;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vEvHorizonOcc = aHorizonOcc;
       vEvCrevice = aCrevice;
       vEvRidgeExposure = aRidgeExposure;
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
      varying vec2 vEvHorizonOcc;
      varying float vEvCrevice;
      varying float vEvRidgeExposure;

      vec3 evSafeNorm(vec3 v) {
        float l = length(v);
        return l > 1e-5 ? v / l : vec3(0.0, 1.0, 0.0);
      }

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
        float v = evNoise2(p) * 0.52;
        v += evNoise2(p * 2.13 + vec2(4.7, 9.1)) * 0.27;
        v += evNoise2(p * 4.37 + vec2(1.3, 6.2)) * 0.14;
        v += evNoise2(p * 8.91 + vec2(7.9, 2.5)) * 0.07;
        return v;
      }

      float evRidged2(vec2 p) {
        float n1 = 1.0 - abs(evNoise2(p) * 2.0 - 1.0);
        float n2 = 1.0 - abs(evNoise2(p * 2.17 + vec2(3.1, 7.4)) * 2.0 - 1.0);
        float n3 = 1.0 - abs(evNoise2(p * 4.61 + vec2(6.7, 1.8)) * 2.0 - 1.0);
        float n4 = 1.0 - abs(evNoise2(p * 9.43 + vec2(2.4, 5.9)) * 2.0 - 1.0);
        return pow(max(n1, 0.0001), 1.8) * 0.48 + pow(max(n2, 0.0001), 1.7) * 0.28 + pow(max(n3, 0.0001), 1.6) * 0.15 + pow(max(n4, 0.0001), 1.5) * 0.09;
      }

      // Aperiodic multi-scale vertical glacial ice flutes & wind-scoured snow runnels
      // (narrow branching vertical snow flutes & serac grooves — zero periodic zebra stripes!)
      float evIceFluteField(vec3 wp) {
        float macroWarp = (evFbm2(vec2(wp.x * 0.016, wp.y * 0.011)) - 0.5) * 22.0;
        float fineWarp = (evFbm2(vec2(wp.x * 0.072 + 3.7, wp.y * 0.036)) - 0.5) * 6.5;
        float xFlow = wp.x + macroWarp + fineWarp;

        // 4 scales of narrow branching vertical ice flutes (down to sub-meter razor ridges)
        float r1 = evRidged2(vec2(xFlow * 0.16, wp.y * 0.022));
        float r2 = evRidged2(vec2(xFlow * 0.42 + 11.3, wp.y * 0.055));
        float r3 = evRidged2(vec2(xFlow * 0.98 - 5.1, wp.y * 0.135));
        float r4 = evRidged2(vec2(xFlow * 2.10 + 2.8, wp.y * 0.28));

        // Organic arcing bergschrund & wind-drift lips (aperiodic noise, never horizontal stripes)
        float seracN = evNoise2(vec2(wp.x * 0.024 + macroWarp * 0.03, wp.y * 0.068 + evNoise2(wp.xy * 0.019) * 1.8));
        float seracStep = smoothstep(0.60, 0.80, seracN) * 0.14;

        return r1 * 0.36 + r2 * 0.30 + r3 * 0.22 + r4 * 0.12 + seracStep;
      }

      // Chaotic, multi-angle fractured Himalayan metamorphic rock micro-relief (zero horizontal contour lines!)
      float evRockCragField(vec3 wp) {
        // Domain-warped world coords projected onto oblique 3D fracture planes (+28 deg, -39 deg, +67 deg)
        float w1 = (evFbm2(wp.xy * 0.018 + wp.xz * 0.014) - 0.5) * 14.0;
        float w2 = (evFbm2(wp.xy * 0.068 - wp.xz * 0.052) - 0.5) * 4.5;
        vec2 pA = vec2(wp.x * 0.88 + wp.y * 0.47 + w1, wp.y * 0.88 - wp.x * 0.47 + wp.z * 0.35 + w2);
        vec2 pB = vec2(wp.x * 0.77 - wp.y * 0.63 - w2, wp.y * 0.77 + wp.x * 0.63 + wp.z * 0.28 + w1 * 0.5);
        vec2 pC = vec2(wp.x * 0.39 + wp.z * 0.52 + w2, wp.y * 0.92 + wp.x * 0.22 - w1 * 0.4);

        // Interlocking angular granite blocks, dihedral cracks, and jagged rock crags
        float macroBlock = evRidged2(pA * 0.042);
        float diagFracture = evRidged2(pB * 0.095);
        float verticalCleavage = evRidged2(pC * 0.135);
        float fineCrag = evRidged2(pA * 0.31 + pB * 0.24);
        float microGrit = evFbm2(wp.xy * 0.52 + wp.xz * 0.44);

        return macroBlock * 0.30 + diagFracture * 0.26 + (1.0 - verticalCleavage) * 0.20 + fineCrag * 0.16 + microGrit * 0.12;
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
           vec3 wN = evSafeNorm(vEvWorldNormal);
           vec3 wPow = pow(max(abs(wN), vec3(0.0001)), vec3(4.0));
           wPow /= max(wPow.x + wPow.y + wPow.z, 0.0001);

           float h = wp.y;
           float slopeY = clamp(wN.y, 0.0, 1.0);
           float macroNoise = evFbm2(wp.xy * 0.015 + wp.xz * 0.012);
           float detailNoise = evFbm2(wp.xy * 0.058 + wp.xz * 0.042);
           float microNoise = evFbm2(wp.xy * 0.24 + wp.xz * 0.18);
           float gritNoise = evFbm2(wp.xy * 0.78 + wp.xz * 0.62);

           vec3 rockTex = evTriplanar(uRockMap, wp, wPow, 0.042).rgb;
           float rockLum = clamp(dot(rockTex, vec3(0.299, 0.587, 0.114)), 0.30, 1.28);
           vec3 rockN = evSafeNorm(evTriplanar(uRockNormal, wp, wPow, 0.062).xyz * 2.0 - 1.0);
           float rockR = evTriplanar(uRockRough, wp, wPow, 0.048).g;
           float rockA = evTriplanar(uRockAo, wp, wPow, 0.048).r;

           // 1. Compute analytical 3D central-difference fractured rock micro-relief FIRST
           // so snow accumulation clings realistically to fractured micro-ledges & pockets!
           float epsR = 0.34;
           float rC = evRockCragField(wp);
           float rX = evRockCragField(wp + vec3(epsR, 0.0, 0.0));
           float rY = evRockCragField(wp + vec3(0.0, epsR, 0.0));
           float rZ = evRockCragField(wp + vec3(0.0, 0.0, epsR));
           vec3 rockGrad = vec3(rX - rC, rY - rC, rZ - rC) / epsR;
           vec3 rockMicroN = evSafeNorm(wN - rockGrad * 1.45);
           float microSlopeY = clamp(rockMicroN.y, 0.0, 1.0);

           // Oblique fractured rock joints & branching snow couloirs
           float diagCracks = evRidged2(vec2(wp.x * 0.085 + h * 0.048, h * 0.055 - wp.x * 0.036 + wp.z * 0.024));
           float fineFracture = evRidged2(vec2(wp.x * 0.28 - h * 0.12, h * 0.22 + wp.z * 0.11));
           float couloirPrimary = evRidged2(vec2(wp.x * 0.030 + (h - 240.0) * 0.013 + (macroNoise - 0.5) * 0.9, h * 0.009 + wp.z * 0.008));
           float couloirBranch = evRidged2(vec2(wp.x * 0.086 - h * 0.022 + (detailNoise - 0.5) * 0.6, h * 0.026));
           float fluteVal = evIceFluteField(wp);

           // Realistic High-Himalayan Granite, Schist & Limestone Palette (readable in both day & moonlit night!)
           vec3 deepDihedral   = vec3(0.072, 0.080, 0.096);
           vec3 darkGneiss     = vec3(0.145, 0.156, 0.175);
           vec3 midGranite     = vec3(0.235, 0.238, 0.242);
           vec3 weatheredSlate = vec3(0.320, 0.312, 0.300);
           vec3 yellowBandTone = vec3(0.425, 0.358, 0.278); // authentic broken Everest ochre-buff Yellow Band

           vec3 graniteCol = mix(deepDihedral, darkGneiss, smoothstep(0.18, 0.68, detailNoise));
           graniteCol = mix(graniteCol, midGranite, smoothstep(0.36, 0.80, rC) * 0.72);
           graniteCol = mix(graniteCol, weatheredSlate, smoothstep(0.45, 0.88, gritNoise) * 0.42);

           // Broken organic Everest Yellow Band across upper-middle SW pyramid (NO straight horizontal lines!)
           float bandElev = h + wp.x * 0.11 + (macroNoise - 0.5) * 24.0 + (detailNoise - 0.5) * 10.0;
           float yellowBandZone = (uLayerKind < 0.5)
             ? smoothstep(288.0, 322.0, bandElev) * (1.0 - smoothstep(350.0, 386.0, bandElev))
             : 0.0;
           float yellowPatch = smoothstep(0.34, 0.74, rC * 0.6 + detailNoise * 0.4);
           graniteCol = mix(graniteCol, yellowBandTone, yellowBandZone * yellowPatch * 0.76);

           graniteCol *= mix(0.76, 1.22, rockLum);
           graniteCol *= mix(0.58, 1.10, 1.0 - diagCracks * 0.44 - fineFracture * 0.18);
           graniteCol *= mix(0.70, 1.12, rockA);

           // Physically-grounded Fractured Snow Accumulation:
           // - Multi-scale snow pockets clinging to fractured rock micro-ledges (microSlopeY), branching couloirs, and sheltered crevices
           // - ZERO horizontal topo contour stripes and ZERO soft Dalmatian cow spots!
           float snowMask = 0.0;
           float iceFluteStrength = 0.0;
           float craggyBreak = (detailNoise - 0.5) * 0.22 + (microNoise - 0.5) * 0.24 + (gritNoise - 0.5) * 0.18;

           if (uLayerKind < 0.5) {
             // LAYER 0: Mount Everest Pyramid & Lhotse
             // Iconic fractured dark rock pyramid veined with branching white couloirs & finely speckled craggy snow pockets
             float microLedgeSnow = smoothstep(0.48, 0.78, microSlopeY + (vEvCrevice * 0.22) + (microNoise - 0.5) * 0.28)
               * smoothstep(0.24, 0.48, slopeY + (detailNoise - 0.5) * 0.18)
               * smoothstep(130.0, 225.0, h);
             float gullySnow = smoothstep(0.46, 0.72, couloirPrimary * 0.62 + couloirBranch * 0.38 + vEvCrevice * 0.48)
               * smoothstep(0.18, 0.40, slopeY)
               * smoothstep(115.0, 210.0, h);
             float westRidgeSnow = smoothstep(-28.0, -175.0, wp.x)
               * smoothstep(0.42, 0.66, slopeY + (microSlopeY - 0.5) * 0.28)
               * smoothstep(145.0, 240.0, h);
             float snowPatchDrift = smoothstep(0.54, 0.76, slopeY * 0.75 + microSlopeY * 0.35 + (macroNoise - 0.5) * 0.24)
               * smoothstep(155.0, 255.0, h);
             float summitSnow = smoothstep(428.0, 456.0, h) * smoothstep(0.28, 0.52, microSlopeY * 0.55 + slopeY * 0.45);

             // Wind-scoured convex rock ribs & steep vertical rock facets shed snow cleanly
             float rockRibCut = smoothstep(0.40, 0.76, vEvRidgeExposure + diagCracks * 0.28 + (1.0 - microSlopeY) * 0.35)
               * (1.0 - slopeY * 0.85) * 0.78;

             snowMask = max(max(microLedgeSnow * 0.84, gullySnow), max(max(westRidgeSnow, snowPatchDrift), summitSnow));
             snowMask = clamp(snowMask - rockRibCut, 0.0, 1.0);
             // Crisp, finely-shattered rock/snow edge (NO big smooth rounded blobs)
             snowMask = smoothstep(0.36, 0.60, snowMask + craggyBreak);
             iceFluteStrength = 0.34 * snowMask;
           } else if (uLayerKind < 1.5) {
             // LAYER 1: Mid-Ground Nuptse & Snowy West Shoulder Wall
             // High-albedo, razor-fluted glacial snow & ice wall with jagged diagonal fractured rock outcrops
             float crestSnow = smoothstep(0.44, 0.64, slopeY) * smoothstep(90.0, 160.0, h);
             float glacialWall = smoothstep(38.0, 92.0, h + (macroNoise - 0.5) * 26.0)
               * smoothstep(0.20, 0.42, slopeY + fluteVal * 0.24);

             // Jagged fractured granite outcrops poking through steep oblique rock ridges (no vertical blurry streaks!)
             float steepExposure = clamp((1.0 - slopeY) * 0.95 + (1.0 - microSlopeY) * 0.42 + vEvRidgeExposure * 0.45 - vEvCrevice * 0.60, 0.0, 1.6);
             float obliqueBand = evRidged2(vec2(wp.x * 0.026 + h * 0.018, h * 0.032 - wp.x * 0.012 + wp.z * 0.015));
             float rockOutcrop = smoothstep(0.58, 0.82, steepExposure * 0.55 + obliqueBand * 0.34 + rC * 0.24)
               * smoothstep(110.0, 158.0, h)
               * (1.0 - smoothstep(232.0, 254.0, h) * 0.88);
             float lowerRockScree = smoothstep(0.56, 0.78, (1.0 - slopeY) + rC * 0.34)
               * (1.0 - smoothstep(88.0, 148.0, h));

             float rockCut = max(rockOutcrop * 0.95, lowerRockScree * 0.92);
             snowMask = clamp(max(crestSnow, glacialWall) - rockCut, 0.0, 1.0);
             snowMask = smoothstep(0.32, 0.56, snowMask + craggyBreak * 0.85);
             iceFluteStrength = smoothstep(0.08, 0.42, snowMask) * (1.0 - smoothstep(0.74, 0.92, slopeY) * 0.52);
           } else {
             // LAYER 2: Foreground Dark Granite Framing Peaks
             float gullySnow = smoothstep(0.46, 0.70, couloirPrimary * 0.58 + couloirBranch * 0.42 + vEvCrevice * 0.56)
               * smoothstep(0.28, 0.48, slopeY)
               * smoothstep(48.0, 115.0, h);
             float pocketDust = smoothstep(0.64, 0.84, microSlopeY * 0.65 + slopeY * 0.55) * smoothstep(78.0, 142.0, h);
             float rightGullyD = ((wp.x - 365.0) + (wp.z + 746.0) * 0.42) / 17.0;
             float rightGullyMask = exp(-(rightGullyD * rightGullyD))
               * smoothstep(235.0, 320.0, wp.x)
               * smoothstep(64.0, 122.0, h);
             float leftGullyD = ((wp.x + 385.0) - (wp.z + 775.0) * 0.36) / 18.0;
             float leftGullyMask = exp(-(leftGullyD * leftGullyD))
               * smoothstep(-235.0, -320.0, wp.x)
               * smoothstep(58.0, 118.0, h);
             snowMask = smoothstep(0.36, 0.58, max(max(gullySnow, pocketDust), max(rightGullyMask, leftGullyMask)) + craggyBreak);
             iceFluteStrength = 0.22 * snowMask;
           }

           snowMask = clamp(snowMask + uSnowFrost * smoothstep(0.38, 0.65, slopeY) * 0.62, 0.0, 1.0);

           // Fine 0.26m glacial ice-flute gradient + rock gradient combined for razor-sharp per-pixel relief
           float epsF = 0.26;
           float rockW = 1.0 - snowMask * 0.76;
           float fC = evIceFluteField(wp);
           float fX = evIceFluteField(wp + vec3(epsF, 0.0, 0.0));
           float fY = evIceFluteField(wp + vec3(0.0, epsF, 0.0));
           float fZ = evIceFluteField(wp + vec3(0.0, 0.0, epsF));
           vec3 fluteGrad = vec3(fX - fC, fY - fC, fZ - fC) / epsF;

           float rockBumpAmp = 1.85 * rockW;
           float fluteBumpAmp = (uLayerKind > 0.5 && uLayerKind < 1.5 ? 2.45 : 1.25) * iceFluteStrength;
           evWorldPerturb = -(rockGrad * rockBumpAmp + fluteGrad * fluteBumpAmp);
           vec3 pWN = evSafeNorm(wN + evWorldPerturb * 0.68);

           // High-altitude glacial snow & blue-ice palette (dazzling sunlit snow + rich sky-blue flute grooves)
           vec3 snowBright = vec3(0.965, 0.982, 1.000);
           vec3 iceBlue    = vec3(0.735, 0.855, 0.990);
           vec3 fluteShade = vec3(0.365, 0.555, 0.835);
           float fluteGroove = clamp(1.0 - fC, 0.0, 1.0) * iceFluteStrength;
           vec3 snowCol = mix(snowBright, iceBlue, smoothstep(0.24, 0.78, microNoise) * 0.30 + vEvCrevice * 0.34);
           snowCol = mix(snowCol, fluteShade, smoothstep(0.34, 0.84, fluteGroove) * 0.48);

           // Dynamic Sun-Driven Directional Lighting + Dual-Azimuth Horizon Self-Shadowing
           vec3 sceneSun = evSafeNorm(uSunDir);
           float sunEastWestMix = smoothstep(-0.35, 0.35, sceneSun.x);
           float horizonShadow = mix(vEvHorizonOcc.x, vEvHorizonOcc.y, sunEastWestMix);
           // Blend scene sun with crisp alpine key so fractured rock & ice flutes always stay deeply sculpted
           vec3 alpineKey = evSafeNorm(vec3(sceneSun.x * 0.85 - 0.22, max(sceneSun.y, 0.34), max(sceneSun.z, 0.26)));
           float ndl = max(dot(pWN, alpineKey), 0.0);
           float litContrast = clamp(ndl * horizonShadow, 0.0, 1.0);
           float shadowShade = mix(0.28, 1.26, smoothstep(0.02, 0.74, litContrast));

           // Crisp micro-cavity occlusion inside granite dihedrals & vertical ice-flute channels
           float microAO = mix(1.0 - fluteGroove * 0.28, mix(0.64, 1.12, rC * 0.82), rockW);

           vec3 baseAlb = mix(graniteCol, snowCol, snowMask);
           baseAlb *= shadowShade * microAO;

           // Rich alpine sky-bounce light in unlit shaded snow faces & glacial crevices
           vec3 skyBounceShadow = baseAlb * vec3(0.64, 0.82, 1.16) + vec3(0.030, 0.064, 0.132) * snowMask;
           baseAlb = mix(
             baseAlb,
             skyBounceShadow,
             (1.0 - smoothstep(0.06, 0.54, litContrast)) * 0.62
           );

           // Subtle glacial cyan subsurface glow along backlit thin snow/serac ridges
           float sssDot = clamp(dot(pWN, -alpineKey) * 0.5 + 0.5, 0.0, 1.0);
           float sssMask = (sssDot * sssDot) * iceFluteStrength;
           baseAlb += vec3(0.04, 0.12, 0.22) * sssMask * 0.45;

           // Alpenglow on sunlit snow faces at Dawn / Dusk / Golden Hour
           float highPeakMask = smoothstep(110.0, 290.0, h);
           evAlpenglowAdd = uAlpenglowColor * (uAlpenglowStrength * pow(max(litContrast, 0.0001), 1.45) * highPeakMask * snowMask * 0.52);

           // Crisp glacial specular glint + snow-crystal micro-sparkle + moonlight reflection
           vec3 viewD = evSafeNorm(cameraPosition - wp);
           vec3 halfV = evSafeNorm(alpineKey + viewD);
           float specGlint = pow(max(dot(pWN, halfV), 0.0001), 56.0) * snowMask * horizonShadow;
           float sparkle = step(0.90, evNoise2(wp.xy * 1.8 + wp.xz * 1.4)) * snowMask * litContrast;
           evSnowGlint = uSunColor * (specGlint * 0.28 + sparkle * 0.14) + vec3(0.78, 0.88, 1.0) * (uMoonGlint * specGlint * 0.40);

           diffuseColor.rgb = baseAlb;
           evBlendRough = mix(clamp(rockR * 1.04, 0.64, 0.96), mix(0.34, 0.18, fluteGroove), snowMask);
           vec3 iceN = evSafeNorm(vec3((microNoise - 0.5) * 0.18, (detailNoise - 0.5) * 0.14, 1.0));
           evBlendMapN = evSafeNorm(mix(rockN, iceN, snowMask * 0.58));
           evBlendAo = mix(rockA, 0.96, snowMask * 0.60);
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
           normal = evSafeNorm( tbn * mapN );
         #endif
         normal = evSafeNorm( normal + (mat3(viewMatrix) * evWorldPerturb) * 0.48 );`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#ifdef USE_AOMAP
           float ambientOcclusion = ( evBlendAo - 1.0 ) * aoMapIntensity + 1.0;
           reflectedLight.indirectDiffuse *= ambientOcclusion;
         #endif`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `gl_FragColor.rgb += evAlpenglowAdd + evSnowGlint;
         #include <tonemapping_fragment>`,
      )
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        {
          // Height-attenuated Himalayan atmospheric perspective:
          // - Clear weather: soft cool mist in valley base (<120m) while summit (>240m) stays razor-sharp!
          // - Mist/Foggy/Snow weather: uHazeDensity naturally veils upper ridges too.
          vec3 toFrag = vEvWorldPos - cameraPosition;
          float fragDist = length(toFrag);
          vec3 rayDir = toFrag / max(fragDist, 0.0001);
          float fragH = max(vEvWorldPos.y, 0.0);
          float valleyClear = exp(-fragH * 0.011);
          float weatherFogLift = clamp((uHazeDensity - 0.0008) * 650.0, 0.0, 1.0);
          float heightAtten = mix(0.05 + 0.95 * valleyClear, 0.45 + 0.55 * valleyClear, weatherFogLift);
          float opticalDepth = max(0.0, fragDist - 420.0) * uHazeDensity * 0.55 * heightAtten;
          float hazeFactor = clamp(1.0 - exp(-opticalDepth), 0.0, mix(0.42, uMaxHaze, weatherFogLift));
          vec3 coolAlpineHaze = mix(uHazeColor, vec3(0.46, 0.64, 0.88), 0.24);
          float sunScatter = pow(max(dot(rayDir, evSafeNorm(uSunDir)), 0.0001), 4.0);
          vec3 aerialTint = mix(coolAlpineHaze, mix(coolAlpineHaze, uSunColor, 0.28), sunScatter * 0.45);
          vec3 aerialOut = linearToOutputTexel(vec4(aerialTint, 1.0)).rgb;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialOut, hazeFactor);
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
  shadowGrid: CompositeHeightGrid,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const count = posAttr.count;
  const stride = segX + 1;
  const heights = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    const wy = heightFn(wx, wz);
    heights[i] = wy;
    posAttr.setXYZ(i, wx, wy, wz);
  }

  const horizonOcc = new Float32Array(count * 2);
  const crevices = new Float32Array(count);
  const ridgeExposure = new Float32Array(count);
  const legacySelfShadow = new Float32Array(count);

  const nearOff = 2;
  const broadOff = 5;

  for (let iz = 0; iz <= segZ; iz++) {
    const izN0 = Math.max(0, iz - nearOff);
    const izN1 = Math.min(segZ, iz + nearOff);
    const izB0 = Math.max(0, iz - broadOff);
    const izB1 = Math.min(segZ, iz + broadOff);

    for (let ix = 0; ix <= segX; ix++) {
      const i = iz * stride + ix;
      const wy = heights[i];
      if (wy <= -6) {
        horizonOcc[i * 2] = 1;
        horizonOcc[i * 2 + 1] = 1;
        legacySelfShadow[i] = 1;
        continue;
      }

      const ixN0 = Math.max(0, ix - nearOff);
      const ixN1 = Math.min(segX, ix + nearOff);
      const ixB0 = Math.max(0, ix - broadOff);
      const ixB1 = Math.min(segX, ix + broadOff);

      const nNear =
        (heights[iz * stride + ixN0] +
          heights[iz * stride + ixN1] +
          heights[izN0 * stride + ix] +
          heights[izN1 * stride + ix]) *
        0.25;
      const nBroad =
        (heights[iz * stride + ixB0] +
          heights[iz * stride + ixB1] +
          heights[izB0 * stride + ix] +
          heights[izB1 * stride + ix]) *
        0.25;
      const avgSurround = nNear * 0.55 + nBroad * 0.45;
      crevices[i] = clamp01((avgSurround - wy) / 7.5);
      ridgeExposure[i] = clamp01((wy - avgSurround) / 6.5);

      const wx = posAttr.getX(i);
      const wz = posAttr.getZ(i);
      const [occWest, occEast] = computeDualHorizonSelfShadowFast(shadowGrid, wx, wy, wz);
      horizonOcc[i * 2] = occWest;
      horizonOcc[i * 2 + 1] = occEast;
      legacySelfShadow[i] = occWest;
    }
  }

  geo.setAttribute('aHorizonOcc', new THREE.BufferAttribute(horizonOcc, 2));
  geo.setAttribute('aCrevice', new THREE.BufferAttribute(crevices, 1));
  geo.setAttribute('aRidgeExposure', new THREE.BufferAttribute(ridgeExposure, 1));
  geo.setAttribute('aSelfShadow', new THREE.BufferAttribute(legacySelfShadow, 1));

  geo.computeVertexNormals();
  if (geo.attributes.uv && !geo.attributes.uv1) {
    geo.setAttribute('uv1', geo.attributes.uv.clone());
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.rockMap ?? textures.meadowMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: textures.rockRough ?? textures.meadowRough,
    aoMap: textures.rockAo,
    aoMapIntensity: 0.90,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.FrontSide,
    // Disable uniform FogExp2 so custom height-attenuated aerial perspective keeps the 8,848m summit crisp
    fog: false,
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
 * Builds the ultra-detailed, 3-Plane Mount Everest & Nuptse Massif:
 * 1. Background Summit Pyramid (Mount Everest + Lhotse Shoulder) — 384x256 segments
 * 2. Mid-Ground Fluted Ice Wall (Nuptse & Snowy West Shoulder) — 352x256 segments
 * 3. Foreground Dark Framing Peaks — 320x256 segments
 */
export function createEverestMassif(textures: ProceduralTextureSet): EverestMassifBuild {
  const group = new THREE.Group();
  group.name = 'himalaya-everest-massif';
  group.userData.nonCollidable = true;
  group.userData.skipNavMesh = true;

  const shadowGrid = getCompositeShadowGrid();

  const everestMesh = buildMassifLayerMesh(
    'everest-summit-pyramid',
    -15,
    -1245,
    1520,
    760,
    384,
    256,
    0,
    evalEverestLayerHeight,
    textures,
    shadowGrid,
  );
  const nuptseMesh = buildMassifLayerMesh(
    'nuptse-fluted-ice-wall',
    -10,
    -965,
    1360,
    490,
    352,
    256,
    1,
    evalNuptseLayerHeight,
    textures,
    shadowGrid,
  );
  const framingMesh = buildMassifLayerMesh(
    'foreground-framing-peaks',
    10,
    -762,
    1440,
    465,
    320,
    256,
    2,
    evalFramingLayerHeight,
    textures,
    shadowGrid,
  );

  group.add(everestMesh, nuptseMesh, framingMesh);
  return {
    group,
    everestMesh,
    nuptseMesh,
    framingMesh,
  };
}
