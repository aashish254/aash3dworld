import { LANDMARKS } from '../data/portfolioData';
import { BOUDHA_COMPLEX, isInsideBoudhaMandalaTier } from './boudhanathData';
import { PASHUPATI_COMPLEX, PASHUPATI_SHIKHARA_POSITIONS } from './pashupatinathData';
import { EAST_PORTFOLIO_PRECINCT_LIST, OPEN_SOURCE_ORG_STELES } from './portfolioCampusData';
import { OPEN_SOURCE_MONUMENTS } from '../data/openSourceData';
import { PUMDIKOT_COMPLEX } from './pumdikotData';
import {
  BRIDGE_BOUNDS,
  GLACIAL_SHARD_SPECS,
  GLACIAL_STREAM_BRANCHES,
  LUMBINI_FENCE_BOUNDS,
  LUMBINI_PEACE_CANAL,
  LUMBINI_PUSHKARINI_POND,
  LUMBINI_SACRED_POND,
  RIVER_EXTENT,
  RIVER_FOOTBRIDGES,
  RIVER_STEPPING_FORD_Z,
  ROAD_PATHS,
  TreeSpecies,
  getMeadowZoneAt,
  getRiverCenterX,
  getRiverHalfWidthAt,
  getWorldTreeSpots,
  groundHeightAt,
  sampleGlacialStreamCenterline,
} from './worldLogic';

export const WORLD_MAP_BOUNDS = {
  minX: -510,
  maxX: 640,
  minZ: -770,
  maxZ: 520,
} as const;

export const MAP_SPAN_X = WORLD_MAP_BOUNDS.maxX - WORLD_MAP_BOUNDS.minX; // 1150m
export const MAP_SPAN_Z = WORLD_MAP_BOUNDS.maxZ - WORLD_MAP_BOUNDS.minZ; // 1290m

export const ATLAS_TEX_W = 1536;
export const ATLAS_TEX_H = Math.round((ATLAS_TEX_W * MAP_SPAN_Z) / MAP_SPAN_X); // 1723

const DEM_COLS = 383;
const DEM_ROWS = 430;

export const CONTOUR_LEVELS: ReadonlyArray<{ level: number; major: boolean }> = [
  { level: 1, major: false },
  { level: 2.5, major: false },
  { level: 5, major: true },
  { level: 10, major: false },
  { level: 22, major: true },
  { level: 42, major: false },
  { level: 70, major: true },
  { level: 108, major: true },
  { level: 150, major: false },
];

export interface MapBridgeCrossing {
  id: string;
  label: string;
  kind: 'suspension' | 'arched-bridge' | 'footbridge' | 'ford';
  x: number;
  z: number;
  halfSpanX: number;
  halfWidthZ: number;
}

export interface ContourSegment {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface ContourLevelSegments {
  level: number;
  major: boolean;
  segments: ContourSegment[];
}

export interface WorldCartographyLayers {
  terrain: HTMLCanvasElement;
  contours: HTMLCanvasElement;
  water: HTMLCanvasElement;
  forests: HTMLCanvasElement;
  roads: HTMLCanvasElement;
  blueprints: HTMLCanvasElement;
  grid: HTMLCanvasElement;
  width: number;
  height: number;
}

export type CartographyLayerKey =
  | 'contours'
  | 'water'
  | 'forests'
  | 'roads'
  | 'blueprints'
  | 'grid';

const PANDRA_SHIVALAYA_WORLD_COORDS: ReadonlyArray<[number, number]> = [
  [48.0, 274],
  [48.0, 282],
  [48.0, 290],
  [48.0, 310],
  [48.0, 318],
  [48.0, 326],
  [54.3, 274],
  [54.3, 282],
  [54.3, 290],
  [54.3, 310],
  [54.3, 318],
  [54.3, 326],
  [60.3, 282],
  [60.3, 300],
  [60.3, 318],
];

export function worldToMapPixel(
  x: number,
  z: number,
  width = ATLAS_TEX_W,
  height = ATLAS_TEX_H,
): { px: number; py: number } {
  return {
    px: ((x - WORLD_MAP_BOUNDS.minX) / MAP_SPAN_X) * width,
    py: ((z - WORLD_MAP_BOUNDS.minZ) / MAP_SPAN_Z) * height,
  };
}

export function mapPixelToWorld(
  px: number,
  py: number,
  width = ATLAS_TEX_W,
  height = ATLAS_TEX_H,
): { x: number; z: number } {
  return {
    x: WORLD_MAP_BOUNDS.minX + (px / width) * MAP_SPAN_X,
    z: WORLD_MAP_BOUNDS.minZ + (py / height) * MAP_SPAN_Z,
  };
}

export function getMapBridgeCrossings(): MapBridgeCrossing[] {
  const bridges: MapBridgeCrossing[] = [
    {
      id: 'jhulunge-pul',
      label: 'Jhulunge Pul Suspension Bridge',
      kind: 'suspension',
      x: (BRIDGE_BOUNDS.minX + BRIDGE_BOUNDS.maxX) * 0.5,
      z: BRIDGE_BOUNDS.centerZ,
      halfSpanX: (BRIDGE_BOUNDS.maxX - BRIDGE_BOUNDS.minX) * 0.5,
      halfWidthZ: BRIDGE_BOUNDS.halfWidth,
    },
    {
      id: 'pashupati-bagmati-bridge',
      label: 'Bagmati Arched Newari Bridge',
      kind: 'arched-bridge',
      x: (PASHUPATI_COMPLEX.bridgeMinX + PASHUPATI_COMPLEX.bridgeMaxX) * 0.5,
      z: PASHUPATI_COMPLEX.bridgeCenterZ,
      halfSpanX: (PASHUPATI_COMPLEX.bridgeMaxX - PASHUPATI_COMPLEX.bridgeMinX) * 0.5,
      halfWidthZ: PASHUPATI_COMPLEX.bridgeHalfZ,
    },
  ];

  for (const fb of RIVER_FOOTBRIDGES) {
    bridges.push({
      id: fb.id,
      label: fb.centerZ < 200 ? 'Mid-Valley Footbridge' : 'South Valley Footbridge',
      kind: 'footbridge',
      x: getRiverCenterX(fb.centerZ),
      z: fb.centerZ,
      halfSpanX: fb.spanHalfX,
      halfWidthZ: fb.halfWidth,
    });
  }

  for (const fz of RIVER_STEPPING_FORD_Z) {
    bridges.push({
      id: `ford-${fz}`,
      label: `River Stepping Ford (Z=${fz})`,
      kind: 'ford',
      x: getRiverCenterX(fz),
      z: fz,
      halfSpanX: 6.2,
      halfWidthZ: 1.4,
    });
  }

  return bridges;
}

export function getZoneLabelAt(x: number, z: number): string {
  const nearest = LANDMARKS.reduce<{ lm: (typeof LANDMARKS)[number] | null; dist: number }>(
    (best, lm) => {
      const d = Math.hypot(x - lm.position.x, z - lm.position.z);
      return d < best.dist ? { lm, dist: d } : best;
    },
    { lm: null, dist: Infinity },
  );
  if (nearest.lm && nearest.dist <= nearest.lm.interactRadius + 16) {
    return nearest.lm.zoneName;
  }
  const cx = getRiverCenterX(z);
  if (z >= RIVER_EXTENT.minZ && z <= RIVER_EXTENT.maxZ && Math.abs(x - cx) <= 11) {
    return 'Bagmati River Gorge';
  }
  if (z <= -390) {
    return 'Himalayan Amphitheater & Glacial Headwaters';
  }
  return getMeadowZoneAt(x, z).zoneName ?? 'Kathmandu Valley Meadow';
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstepCart(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/**
 * Unified valley + Himalayan framing-peak elevation evaluator so both flat/undulating
 * Kathmandu valley plazas and the steep northern Everest foothills render accurate topography.
 */
function evaluateCartographicElevation(x: number, z: number): number {
  const baseValley = groundHeightAt(x, z, { includeBridges: false });

  // Smoothly add northern Himalayan foothills & framing peaks north of glacial headwaters
  const northMountMask = smoothstepCart(-545, -675, z);
  const glacialCorridor = Math.exp(-Math.pow((x - 16) / 96, 2));
  const peakA = Math.exp(-((x + 405) * (x + 405) + (z + 775) * (z + 775)) / (175 * 175)) * 165;
  const peakB = Math.exp(-((x - 392) * (x - 392) + (z + 746) * (z + 746)) / (185 * 185)) * 195;
  const peakNuptse = Math.exp(-((x + 190) * (x + 190) + (z + 962) * (z + 962)) / (270 * 270)) * 220;
  const ridgeHarmonic =
    Math.abs(Math.sin(x * 0.011 + z * 0.008)) * 28 +
    Math.abs(Math.cos(x * 0.023 - z * 0.017)) * 14;
  const northElev =
    northMountMask *
    ((1 - glacialCorridor * 0.62) * (24 + ridgeHarmonic) + peakA + peakB + peakNuptse);

  // Subtle Mahabharat perimeter foothills outside walkable 540m radius
  const r = Math.hypot(x, z);
  const rimMask = smoothstepCart(520, 680, r) * smoothstepCart(-560, -340, z);
  const rimElev = rimMask * (18 + Math.abs(Math.sin(x * 0.014 - z * 0.012)) * 26);

  return Math.max(baseValley, baseValley * (1 - northMountMask * 0.7) + northElev + rimElev);
}

let cachedDem: Float32Array | null = null;

export function getElevationDemGrid(): {
  cols: number;
  rows: number;
  data: Float32Array;
} {
  if (cachedDem) {
    return { cols: DEM_COLS, rows: DEM_ROWS, data: cachedDem };
  }
  const data = new Float32Array(DEM_COLS * DEM_ROWS);
  for (let row = 0; row < DEM_ROWS; row++) {
    const z = WORLD_MAP_BOUNDS.minZ + (row / (DEM_ROWS - 1)) * MAP_SPAN_Z;
    for (let col = 0; col < DEM_COLS; col++) {
      const x = WORLD_MAP_BOUNDS.minX + (col / (DEM_COLS - 1)) * MAP_SPAN_X;
      data[row * DEM_COLS + col] = evaluateCartographicElevation(x, z);
    }
  }
  cachedDem = data;
  return { cols: DEM_COLS, rows: DEM_ROWS, data };
}

export function sampleMapElevation(x: number, z: number): number {
  const { cols, rows, data } = getElevationDemGrid();
  const u = Math.max(0, Math.min(1, (x - WORLD_MAP_BOUNDS.minX) / MAP_SPAN_X));
  const v = Math.max(0, Math.min(1, (z - WORLD_MAP_BOUNDS.minZ) / MAP_SPAN_Z));
  const fx = u * (cols - 1);
  const fz = v * (rows - 1);
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fz);
  const c1 = Math.min(cols - 1, c0 + 1);
  const r1 = Math.min(rows - 1, r0 + 1);
  const tx = fx - c0;
  const tz = fz - r0;
  const h00 = data[r0 * cols + c0];
  const h10 = data[r0 * cols + c1];
  const h01 = data[r1 * cols + c0];
  const h11 = data[r1 * cols + c1];
  const a = h00 + (h10 - h00) * tx;
  const b = h01 + (h11 - h01) * tx;
  return a + (b - a) * tz;
}

/**
 * Pure Marching-Squares contour extractor operating on the cached elevation DEM.
 */
export function extractContourSegments(
  levels: ReadonlyArray<{ level: number; major: boolean }> = CONTOUR_LEVELS,
): ContourLevelSegments[] {
  const { cols, rows, data } = getElevationDemGrid();
  const dx = MAP_SPAN_X / (cols - 1);
  const dz = MAP_SPAN_Z / (rows - 1);

  return levels.map(({ level, major }) => {
    const segments: ContourSegment[] = [];
    for (let r = 0; r < rows - 1; r++) {
      const z0 = WORLD_MAP_BOUNDS.minZ + r * dz;
      const z1 = z0 + dz;
      const rowOff = r * cols;
      const nextOff = (r + 1) * cols;

      for (let c = 0; c < cols - 1; c++) {
        const h00 = data[rowOff + c]; // top-left
        const h10 = data[rowOff + c + 1]; // top-right
        const h11 = data[nextOff + c + 1]; // bottom-right
        const h01 = data[nextOff + c]; // bottom-left

        const mask =
          (h00 >= level ? 8 : 0) |
          (h10 >= level ? 4 : 0) |
          (h11 >= level ? 2 : 0) |
          (h01 >= level ? 1 : 0);

        if (mask === 0 || mask === 15) continue;

        const x0 = WORLD_MAP_BOUNDS.minX + c * dx;
        const x1 = x0 + dx;

        const interp = (va: number, vb: number) => {
          const denom = vb - va;
          if (Math.abs(denom) < 1e-5) return 0.5;
          return Math.max(0, Math.min(1, (level - va) / denom));
        };

        // Edges: 0=top (h00->h10), 1=right (h10->h11), 2=bottom (h01->h11), 3=left (h00->h01)
        const edgePt = (edge: number): [number, number] => {
          if (edge === 0) return [x0 + interp(h00, h10) * dx, z0];
          if (edge === 1) return [x1, z0 + interp(h10, h11) * dz];
          if (edge === 2) return [x0 + interp(h01, h11) * dx, z1];
          return [x0, z0 + interp(h00, h01) * dz];
        };

        const addPair = (eA: number, eB: number) => {
          const [ax, az] = edgePt(eA);
          const [bx, bz] = edgePt(eB);
          segments.push({ x0: ax, z0: az, x1: bx, z1: bz });
        };

        switch (mask) {
          case 1:
          case 14:
            addPair(3, 2);
            break;
          case 2:
          case 13:
            addPair(2, 1);
            break;
          case 3:
          case 12:
            addPair(3, 1);
            break;
          case 4:
          case 11:
            addPair(0, 1);
            break;
          case 5: {
            const center = 0.25 * (h00 + h10 + h11 + h01);
            if (center >= level) {
              addPair(3, 0);
              addPair(2, 1);
            } else {
              addPair(3, 2);
              addPair(0, 1);
            }
            break;
          }
          case 6:
          case 9:
            addPair(0, 2);
            break;
          case 7:
          case 8:
            addPair(3, 0);
            break;
          case 10: {
            const center = 0.25 * (h00 + h10 + h11 + h01);
            if (center >= level) {
              addPair(0, 1);
              addPair(3, 2);
            } else {
              addPair(3, 0);
              addPair(2, 1);
            }
            break;
          }
        }
      }
    }
    return { level, major, segments };
  });
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  if (typeof document === 'undefined') {
    throw new Error('World cartography layer rendering requires a browser DOM canvas.');
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function catmullRomVal(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleRoadChain(chain: Array<[number, number]>): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = [];
  const n = chain.length;
  if (n < 2) return pts;
  for (let i = 0; i < n - 1; i++) {
    const p0 = chain[Math.max(0, i - 1)];
    const p1 = chain[i];
    const p2 = chain[i + 1];
    const p3 = chain[Math.min(n - 1, i + 2)];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(8, Math.ceil(segLen * 1.6));
    for (let s = 0; s <= steps; s++) {
      if (i > 0 && s === 0) continue;
      const t = s / steps;
      pts.push({
        x: catmullRomVal(p0[0], p1[0], p2[0], p3[0], t),
        z: catmullRomVal(p0[1], p1[1], p2[1], p3[1], t),
      });
    }
  }
  return pts;
}

function hypsometricColor(elev: number, shade: number): [number, number, number] {
  let r = 28;
  let g = 61;
  let b = 45;

  if (elev < -0.05) {
    // Sub-waterline riverbed / pond basins
    r = 22;
    g = 52;
    b = 64;
  } else if (elev < 3.5) {
    const t = Math.max(0, Math.min(1, elev / 3.5));
    r = 29 + t * 14;
    g = 65 + t * 15;
    b = 46 + t * 5;
  } else if (elev < 18) {
    const t = (elev - 3.5) / 14.5;
    r = 43 + t * 24;
    g = 80 + t * 10;
    b = 51 + t * 7;
  } else if (elev < 52) {
    const t = (elev - 18) / 34;
    r = 67 + t * 32;
    g = 90 + t * 10;
    b = 58 + t * 22;
  } else if (elev < 90) {
    const t = (elev - 52) / 38;
    r = 99 + t * 38;
    g = 100 + t * 40;
    b = 80 + t * 55;
  } else if (elev < 126) {
    const t = (elev - 90) / 36;
    r = 137 + t * 65;
    g = 140 + t * 68;
    b = 135 + t * 80;
  } else {
    const t = Math.min(1, (elev - 126) / 60);
    r = 202 + t * 42;
    g = 208 + t * 40;
    b = 215 + t * 36;
  }

  // Apply NW directional hillshade & subtle alpine glacier blue shadow tint
  const lit = 0.62 + shade * 0.56;
  const rr = Math.max(8, Math.min(252, Math.round(r * lit)));
  const gg = Math.max(12, Math.min(252, Math.round(g * lit)));
  const bb = Math.max(14, Math.min(255, Math.round(b * (lit + (elev > 88 && shade < 0.45 ? 0.08 : 0)))));
  return [rr, gg, bb];
}

function buildTerrainCanvas(w: number, h: number): HTMLCanvasElement {
  const { cols, rows, data } = getElevationDemGrid();
  const demImgCanvas = createCanvas(cols, rows);
  const demCtx = demImgCanvas.getContext('2d')!;
  const img = demCtx.createImageData(cols, rows);

  const dxWorld = MAP_SPAN_X / (cols - 1);
  const dzWorld = MAP_SPAN_Z / (rows - 1);
  const lx = -0.62;
  const ly = 0.64;
  const lz = -0.45;

  for (let row = 0; row < rows; row++) {
    const rPrev = Math.max(0, row - 1);
    const rNext = Math.min(rows - 1, row + 1);
    for (let col = 0; col < cols; col++) {
      const cPrev = Math.max(0, col - 1);
      const cNext = Math.min(cols - 1, col + 1);
      const elev = data[row * cols + col];
      const dhdx = (data[row * cols + cNext] - data[row * cols + cPrev]) / ((cNext - cPrev || 1) * dxWorld);
      const dhdz = (data[rNext * cols + col] - data[rPrev * cols + col]) / ((rNext - rPrev || 1) * dzWorld);

      // Surface normal (-dhdx, 1, -dhdz) normalized
      const nx = -dhdx * 1.45;
      const ny = 1.0;
      const nz = -dhdz * 1.45;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const dot = (nx * lx + ny * ly + nz * lz) * invLen;
      const shade = Math.max(0.08, Math.min(1.0, dot * 0.72 + 0.34));

      const [r, g, b] = hypsometricColor(elev, shade);
      const idx = (row * cols + col) * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;
    }
  }
  demCtx.putImageData(img, 0, 0);

  const out = createCanvas(w, h);
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(demImgCanvas, 0, 0, w, h);

  // Subtle paper vignette / valley edge contrast
  const grad = ctx.createRadialGradient(w * 0.48, h * 0.52, w * 0.2, w * 0.5, h * 0.5, h * 0.68);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  return out;
}

function buildContoursCanvas(w: number, h: number): HTMLCanvasElement {
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d')!;
  const groups = extractContourSegments(CONTOUR_LEVELS);

  for (const grp of groups) {
    ctx.beginPath();
    if (grp.major) {
      ctx.strokeStyle = grp.level >= 90 ? 'rgba(226, 240, 255, 0.42)' : 'rgba(235, 224, 195, 0.34)';
      ctx.lineWidth = 1.35;
    } else {
      ctx.strokeStyle = grp.level >= 90 ? 'rgba(205, 226, 250, 0.20)' : 'rgba(182, 204, 178, 0.16)';
      ctx.lineWidth = 0.75;
    }
    for (let i = 0; i < grp.segments.length; i++) {
      const s = grp.segments[i];
      const p0 = worldToMapPixel(s.x0, s.z0, w, h);
      const p1 = worldToMapPixel(s.x1, s.z1, w, h);
      ctx.moveTo(p0.px, p0.py);
      ctx.lineTo(p1.px, p1.py);
    }
    ctx.stroke();

    // Place clean elevation numbers along sparse major contour segments
    if (grp.major && grp.segments.length > 25) {
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = grp.level >= 90 ? 'rgba(226, 242, 255, 0.72)' : 'rgba(240, 226, 186, 0.65)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const step = Math.max(110, Math.floor(grp.segments.length / 6));
      for (let i = Math.floor(step * 0.4); i < grp.segments.length; i += step) {
        const s = grp.segments[i];
        const mid = worldToMapPixel((s.x0 + s.x1) * 0.5, (s.z0 + s.z1) * 0.5, w, h);
        ctx.fillText(`${grp.level}m`, mid.px, mid.py);
      }
    }
  }

  return out;
}

function buildWaterCanvas(w: number, h: number): HTMLCanvasElement {
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d')!;
  const pxPerM = w / MAP_SPAN_X;

  // 1. Glacial Meltwater Stream Network in Northern Amphitheater
  for (const branch of GLACIAL_STREAM_BRANCHES) {
    const pts = sampleGlacialStreamCenterline(branch, 16);
    if (pts.length < 2) continue;

    // Outer icy wet moraine casing
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const pA = worldToMapPixel(a.x, a.z, w, h);
      const pB = worldToMapPixel(b.x, b.z, w, h);
      const widthPx = Math.max(1.8, (a.hw + b.hw) * pxPerM);
      ctx.beginPath();
      ctx.moveTo(pA.px, pA.py);
      ctx.lineTo(pB.px, pB.py);
      ctx.strokeStyle = 'rgba(136, 210, 232, 0.45)';
      ctx.lineWidth = widthPx + 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pA.px, pA.py);
      ctx.lineTo(pB.px, pB.py);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = widthPx;
      ctx.stroke();
    }

    for (const node of branch.nodes) {
      if (node.poolRadius <= 0) continue;
      const pp = worldToMapPixel(node.x, node.z, w, h);
      ctx.beginPath();
      ctx.arc(pp.px, pp.py, Math.max(2.5, node.poolRadius * pxPerM), 0, Math.PI * 2);
      ctx.fillStyle = '#22a6d4';
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  // Glacial Crystalline Ice Shards (North Headwaters)
  for (const sh of GLACIAL_SHARD_SPECS) {
    const p = worldToMapPixel(sh.x, sh.z, w, h);
    ctx.save();
    ctx.translate(p.px, p.py);
    ctx.rotate(sh.ry);
    const rx = Math.max(1.5, sh.sx * 0.55 * pxPerM);
    const rz = Math.max(1.5, sh.sz * 0.55 * pxPerM);
    ctx.beginPath();
    ctx.moveTo(0, -rz);
    ctx.lineTo(rx, 0);
    ctx.lineTo(0, rz);
    ctx.lineTo(-rx, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(205, 240, 255, 0.85)';
    ctx.fill();
    ctx.restore();
  }

  // 2. Serpentine Bagmati River using exact sculpted left/right shoreline curves
  const zMin = RIVER_EXTENT.minZ;
  const zMax = Math.min(RIVER_EXTENT.maxZ, WORLD_MAP_BOUNDS.maxZ);
  const leftShore: Array<{ px: number; py: number }> = [];
  const rightShore: Array<{ px: number; py: number }> = [];
  const centerLine: Array<{ px: number; py: number; z: number }> = [];

  for (let z = zMin; z <= zMax; z += 3) {
    const cx = getRiverCenterX(z);
    const hwL = getRiverHalfWidthAt(z, -1);
    const hwR = getRiverHalfWidthAt(z, 1);
    leftShore.push(worldToMapPixel(cx - hwL, z, w, h));
    rightShore.push(worldToMapPixel(cx + hwR, z, w, h));
    centerLine.push({ ...worldToMapPixel(cx, z, w, h), z });
  }

  if (leftShore.length > 1) {
    ctx.beginPath();
    ctx.moveTo(leftShore[0].px, leftShore[0].py);
    for (let i = 1; i < leftShore.length; i++) {
      ctx.lineTo(leftShore[i].px, leftShore[i].py);
    }
    for (let i = rightShore.length - 1; i >= 0; i--) {
      ctx.lineTo(rightShore[i].px, rightShore[i].py);
    }
    ctx.closePath();

    // Shallow turquoise edge + shoreline bank stroke
    ctx.fillStyle = '#1b6d8a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(147, 217, 236, 0.62)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Deep center thalweg stream
    ctx.beginPath();
    ctx.moveTo(centerLine[0].px, centerLine[0].py);
    for (let i = 1; i < centerLine.length; i++) {
      ctx.lineTo(centerLine[i].px, centerLine[i].py);
    }
    ctx.strokeStyle = '#0e4c68';
    ctx.lineWidth = Math.max(3, 7.2 * pxPerM);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Crisp current flow center shimmer + directional southward flow chevrons
    ctx.beginPath();
    ctx.moveTo(centerLine[0].px, centerLine[0].py);
    for (let i = 1; i < centerLine.length; i++) {
      ctx.lineTo(centerLine[i].px, centerLine[i].py);
    }
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = Math.max(1.2, 2.0 * pxPerM);
    ctx.setLineDash([7, 9]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small directional river flow chevrons every ~75m
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 1.25;
    for (let i = 12; i < centerLine.length - 4; i += 24) {
      const a = centerLine[i - 1];
      const b = centerLine[i + 1];
      const ang = Math.atan2(b.py - a.py, b.px - a.px);
      ctx.save();
      ctx.translate(centerLine[i].px, centerLine[i].py);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-3.5, -2.8);
      ctx.lineTo(1.5, 0);
      ctx.lineTo(-3.5, 2.8);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Lumbini Sacred Pond (perimeter moat framing central Maya Devi island)
  const sp = LUMBINI_SACRED_POND;
  const oTL = worldToMapPixel(sp.outerMinX, sp.outerMinZ, w, h);
  const oBR = worldToMapPixel(sp.outerMaxX, sp.outerMaxZ, w, h);
  const iTL = worldToMapPixel(sp.innerMinX, sp.innerMinZ, w, h);
  const iBR = worldToMapPixel(sp.innerMaxX, sp.innerMaxZ, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(oTL.px, oTL.py, oBR.px - oTL.px, oBR.py - oTL.py);
  ctx.rect(iTL.px, iTL.py, iBR.px - iTL.px, iBR.py - iTL.py);
  ctx.fillStyle = '#2088ab';
  ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(165, 232, 250, 0.65)';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(oTL.px, oTL.py, oBR.px - oTL.px, oBR.py - oTL.py);
  ctx.strokeRect(iTL.px, iTL.py, iBR.px - iTL.px, iBR.py - iTL.py);
  ctx.restore();

  // 4. Lumbini Peace Canal + Pushkarini Sacred Pond
  const pcTL = worldToMapPixel(LUMBINI_PEACE_CANAL.minX, LUMBINI_PEACE_CANAL.minZ, w, h);
  const pcBR = worldToMapPixel(LUMBINI_PEACE_CANAL.maxX, LUMBINI_PEACE_CANAL.maxZ, w, h);
  ctx.fillStyle = '#2187a8';
  ctx.fillRect(pcTL.px, pcTL.py, pcBR.px - pcTL.px, pcBR.py - pcTL.py);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(pcTL.px, pcTL.py, pcBR.px - pcTL.px, pcBR.py - pcTL.py);

  const pkTL = worldToMapPixel(LUMBINI_PUSHKARINI_POND.minX, LUMBINI_PUSHKARINI_POND.minZ, w, h);
  const pkBR = worldToMapPixel(LUMBINI_PUSHKARINI_POND.maxX, LUMBINI_PUSHKARINI_POND.maxZ, w, h);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(pkTL.px, pkTL.py, pkBR.px - pkTL.px, pkBR.py - pkTL.py);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(pkTL.px, pkTL.py, pkBR.px - pkTL.px, pkBR.py - pkTL.py);

  // 5. Pumdikot Shivakunda Pond + Janaki Ganga Sagar Kund
  const pumdikotPond = PUMDIKOT_COMPLEX;
  const pPondCenter = worldToMapPixel(
    pumdikotPond.centerX + pumdikotPond.pondLocalX,
    pumdikotPond.centerZ + pumdikotPond.pondLocalZ,
    w,
    h,
  );
  const pHalfPx = pumdikotPond.pondWaterHalf * pxPerM;
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(pPondCenter.px - pHalfPx, pPondCenter.py - pHalfPx, pHalfPx * 2, pHalfPx * 2);
  ctx.strokeStyle = '#cffafe';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(pPondCenter.px - pHalfPx, pPondCenter.py - pHalfPx, pHalfPx * 2, pHalfPx * 2);

  // Janaki Ganga Sagar Kund (-92 - 44.5, 92 + 16.0)
  const janaki = LANDMARKS.find((l) => l.id === 'janaki-mandir');
  if (janaki) {
    const kTL = worldToMapPixel(janaki.position.x - 51.2, janaki.position.z + 7.6, w, h);
    const kBR = worldToMapPixel(janaki.position.x - 37.8, janaki.position.z + 24.4, w, h);
    ctx.fillStyle = '#1888ab';
    ctx.fillRect(kTL.px, kTL.py, kBR.px - kTL.px, kBR.py - kTL.py);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(kTL.px, kTL.py, kBR.px - kTL.px, kBR.py - kTL.py);
  }

  return out;
}

const TREE_SPECIES_COLOR: Record<TreeSpecies, { fill: string; highlight: string }> = {
  sakura: { fill: 'rgba(236, 134, 178, 0.76)', highlight: 'rgba(252, 207, 226, 0.85)' },
  rhodo: { fill: 'rgba(214, 62, 86, 0.78)', highlight: 'rgba(248, 136, 152, 0.85)' },
  maple: { fill: 'rgba(218, 98, 42, 0.78)', highlight: 'rgba(246, 165, 96, 0.84)' },
  jacaranda: { fill: 'rgba(136, 112, 226, 0.78)', highlight: 'rgba(188, 172, 248, 0.85)' },
  gulmohar: { fill: 'rgba(232, 86, 48, 0.78)', highlight: 'rgba(251, 162, 92, 0.85)' },
  deodar: { fill: 'rgba(30, 88, 60, 0.82)', highlight: 'rgba(66, 138, 98, 0.80)' },
  cypress: { fill: 'rgba(24, 78, 56, 0.82)', highlight: 'rgba(56, 126, 90, 0.80)' },
  peepal: { fill: 'rgba(54, 122, 64, 0.78)', highlight: 'rgba(110, 176, 102, 0.82)' },
  birch: { fill: 'rgba(104, 146, 68, 0.78)', highlight: 'rgba(176, 208, 112, 0.82)' },
  palm: { fill: 'rgba(62, 136, 72, 0.80)', highlight: 'rgba(128, 198, 104, 0.86)' },
};

function buildForestsCanvas(w: number, h: number): HTMLCanvasElement {
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d')!;
  const pxPerM = w / MAP_SPAN_X;
  const trees = getWorldTreeSpots();

  for (let i = 0; i < trees.length; i++) {
    const tr = trees[i];
    const p = worldToMapPixel(tr.x, tr.z, w, h);
    const r = Math.max(2.6, (2.2 + tr.scale * 1.6) * pxPerM);
    const palette = TREE_SPECIES_COLOR[tr.type];

    // Subtle ground canopy shadow offset SE (matching NW sun)
    ctx.beginPath();
    ctx.arc(p.px + r * 0.28, p.py + r * 0.28, r * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5, 10, 14, 0.34)';
    ctx.fill();

    if (tr.type === 'deodar' || tr.type === 'cypress') {
      // Conifer star crown
      ctx.beginPath();
      const spikes = 7;
      for (let s = 0; s < spikes * 2; s++) {
        const ang = (s / (spikes * 2)) * Math.PI * 2 + (i % 5);
        const rad = s % 2 === 0 ? r * 1.05 : r * 0.56;
        const px = p.px + Math.cos(ang) * rad;
        const py = p.py + Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = palette.fill;
      ctx.fill();
    } else if (tr.type === 'palm') {
      // 6 radiating palm fronds
      ctx.strokeStyle = palette.fill;
      ctx.lineWidth = Math.max(1.4, r * 0.28);
      ctx.lineCap = 'round';
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2 + (i % 3) * 0.3;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.px + Math.cos(ang) * r * 1.12, p.py + Math.sin(ang) * r * 1.12);
        ctx.stroke();
      }
    } else {
      // Broadleaf multi-lobe crown
      ctx.beginPath();
      ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
      ctx.fillStyle = palette.fill;
      ctx.fill();
    }

    // NW crown highlight dot
    ctx.beginPath();
    ctx.arc(p.px - r * 0.22, p.py - r * 0.22, r * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = palette.highlight;
    ctx.fill();
  }

  return out;
}

function buildRoadsCanvas(w: number, h: number): HTMLCanvasElement {
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d')!;
  const pxPerM = w / MAP_SPAN_X;

  const chains = ROAD_PATHS.map((chain) => sampleRoadChain(chain));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: Stone curb casing
  for (const pts of chains) {
    if (pts.length < 2) continue;
    ctx.beginPath();
    const p0 = worldToMapPixel(pts[0].x, pts[0].z, w, h);
    ctx.moveTo(p0.px, p0.py);
    for (let i = 1; i < pts.length; i++) {
      const p = worldToMapPixel(pts[i].x, pts[i].z, w, h);
      ctx.lineTo(p.px, p.py);
    }
    ctx.strokeStyle = 'rgba(20, 18, 14, 0.85)';
    ctx.lineWidth = Math.max(4.6, 5.2 * pxPerM);
    ctx.stroke();
  }

  // Pass 2: Warm paved heritage stone roadbed
  for (const pts of chains) {
    if (pts.length < 2) continue;
    ctx.beginPath();
    const p0 = worldToMapPixel(pts[0].x, pts[0].z, w, h);
    ctx.moveTo(p0.px, p0.py);
    for (let i = 1; i < pts.length; i++) {
      const p = worldToMapPixel(pts[i].x, pts[i].z, w, h);
      ctx.lineTo(p.px, p.py);
    }
    ctx.strokeStyle = '#cbb389';
    ctx.lineWidth = Math.max(2.8, 3.2 * pxPerM);
    ctx.stroke();
  }

  // Pass 3: Subtle dashed spine trail
  ctx.setLineDash([5, 6]);
  for (const pts of chains) {
    if (pts.length < 2) continue;
    ctx.beginPath();
    const p0 = worldToMapPixel(pts[0].x, pts[0].z, w, h);
    ctx.moveTo(p0.px, p0.py);
    for (let i = 1; i < pts.length; i++) {
      const p = worldToMapPixel(pts[i].x, pts[i].z, w, h);
      ctx.lineTo(p.px, p.py);
    }
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.55)';
    ctx.lineWidth = Math.max(0.9, 0.85 * pxPerM);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Pass 4: Bridges, Footbridges, Lumbini Causeways & Stepping-Stone Fords
  const drawBridgeSpan = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    deckColor: string,
    railColor: string,
  ) => {
    const tl = worldToMapPixel(minX, minZ, w, h);
    const br = worldToMapPixel(maxX, maxZ, w, h);
    ctx.fillStyle = deckColor;
    ctx.fillRect(tl.px, tl.py, br.px - tl.px, br.py - tl.py);
    ctx.strokeStyle = railColor;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(tl.px, tl.py, br.px - tl.px, br.py - tl.py);
  };

  // Jhulunge Pul Suspension Bridge
  drawBridgeSpan(
    BRIDGE_BOUNDS.minX,
    BRIDGE_BOUNDS.maxX,
    BRIDGE_BOUNDS.centerZ - BRIDGE_BOUNDS.halfWidth,
    BRIDGE_BOUNDS.centerZ + BRIDGE_BOUNDS.halfWidth,
    '#b45309',
    '#fbbf24',
  );
  // Suspension tower ticks
  for (const tx of [BRIDGE_BOUNDS.minX + 0.6, BRIDGE_BOUNDS.maxX - 0.6]) {
    const tp = worldToMapPixel(tx, BRIDGE_BOUNDS.centerZ, w, h);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(tp.px - 2.2, tp.py - 4.5, 4.4, 9);
  }

  // Bagmati Arched Newari Bridge at Pashupatinath
  drawBridgeSpan(
    PASHUPATI_COMPLEX.bridgeMinX,
    PASHUPATI_COMPLEX.bridgeMaxX,
    PASHUPATI_COMPLEX.bridgeCenterZ - PASHUPATI_COMPLEX.bridgeHalfZ,
    PASHUPATI_COMPLEX.bridgeCenterZ + PASHUPATI_COMPLEX.bridgeHalfZ,
    '#b94835',
    '#fde68a',
  );

  // Mid-Valley & South-Valley Footbridges
  for (const fb of RIVER_FOOTBRIDGES) {
    const rcx = getRiverCenterX(fb.centerZ);
    drawBridgeSpan(
      rcx - fb.spanHalfX,
      rcx + fb.spanHalfX,
      fb.centerZ - fb.halfWidth,
      fb.centerZ + fb.halfWidth,
      '#a16207',
      '#fde68a',
    );
  }

  // Lumbini Peace Canal Bridge & 4 Sacred Pond Causeways
  drawBridgeSpan(
    LUMBINI_PEACE_CANAL.bridgeMinX,
    LUMBINI_PEACE_CANAL.bridgeMaxX,
    LUMBINI_PEACE_CANAL.bridgeCenterZ - LUMBINI_PEACE_CANAL.bridgeHalfWidth,
    LUMBINI_PEACE_CANAL.bridgeCenterZ + LUMBINI_PEACE_CANAL.bridgeHalfWidth,
    '#d6c39c',
    '#ffffff',
  );
  const pondBridges = [
    LUMBINI_SACRED_POND.southBridge,
    LUMBINI_SACRED_POND.northBridge,
    LUMBINI_SACRED_POND.eastBridge,
    LUMBINI_SACRED_POND.westBridge,
  ];
  for (const pb of pondBridges) {
    drawBridgeSpan(pb.minX, pb.maxX, pb.minZ, pb.maxZ, '#d6c39c', '#f8fafc');
  }

  // 4 Stepping-Stone Fords across Bagmati River
  const dxPattern = [-5.0, -3.05, -1.02, 1.02, 3.05, 5.0];
  for (const fz of RIVER_STEPPING_FORD_Z) {
    const cx = getRiverCenterX(fz);
    for (const dx of dxPattern) {
      const sp = worldToMapPixel(cx + dx, fz, w, h);
      ctx.beginPath();
      ctx.arc(sp.px, sp.py, Math.max(1.6, 0.85 * pxPerM), 0, Math.PI * 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
    }
  }

  return out;
}

function buildBlueprintsCanvas(w: number, h: number): HTMLCanvasElement {
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d')!;
  const pxPerM = w / MAP_SPAN_X;

  const drawWorldRect = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    fill?: string,
    stroke?: string,
    lineW = 1.2,
  ) => {
    const tl = worldToMapPixel(minX, minZ, w, h);
    const br = worldToMapPixel(maxX, maxZ, w, h);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(tl.px, tl.py, br.px - tl.px, br.py - tl.py);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.strokeRect(tl.px, tl.py, br.px - tl.px, br.py - tl.py);
    }
  };

  const drawWorldCircle = (
    cx: number,
    cz: number,
    rMeters: number,
    fill?: string,
    stroke?: string,
    lineW = 1.1,
  ) => {
    const p = worldToMapPixel(cx, cz, w, h);
    const r = Math.max(1.2, rMeters * pxPerM);
    ctx.beginPath();
    ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.stroke();
    }
  };

  // -------------------------------------------------------------------------
  // 1. BOUDHANATH STUPA & KORA PLAZA (-308, 302)
  // -------------------------------------------------------------------------
  const bc = BOUDHA_COMPLEX;
  drawWorldRect(
    bc.centerX - bc.halfSize,
    bc.centerX + bc.halfSize,
    bc.centerZ - bc.halfSize,
    bc.centerZ + bc.halfSize,
    'rgba(224, 198, 152, 0.24)',
    'rgba(251, 191, 36, 0.72)',
    1.4,
  );
  // Outer Kora circumambulation ring
  drawWorldCircle(bc.centerX, bc.centerZ, 34.5, undefined, 'rgba(250, 204, 21, 0.55)', 1.2);
  // 3-Tier Indented Mandala Plinth sampled accurately
  const stepM = 0.8;
  for (let lz = -bc.tier1Radius; lz <= bc.tier1Radius; lz += stepM) {
    for (let lx = -bc.tier1Radius; lx <= bc.tier1Radius; lx += stepM) {
      if (isInsideBoudhaMandalaTier(lx, lz, bc.tier1Radius)) {
        const p = worldToMapPixel(bc.centerX + lx, bc.centerZ + lz, w, h);
        const s = stepM * pxPerM + 0.5;
        ctx.fillStyle = isInsideBoudhaMandalaTier(lx, lz, bc.tier3Radius)
          ? 'rgba(250, 244, 232, 0.78)'
          : 'rgba(228, 214, 188, 0.58)';
        ctx.fillRect(p.px - s * 0.5, p.py - s * 0.5, s, s);
      }
    }
  }
  drawWorldCircle(bc.centerX, bc.centerZ, bc.domeRadius, '#f8fafc', '#eab308', 1.4);
  drawWorldRect(bc.centerX - 3.2, bc.centerX + 3.2, bc.centerZ - 3.2, bc.centerZ + 3.2, '#f59e0b', '#fef08a', 1.1);
  // Northern Tibetan Gompa + Ajima Southern Shrine
  drawWorldRect(
    bc.centerX - bc.gompaHalfX,
    bc.centerX + bc.gompaHalfX,
    bc.centerZ + bc.gompaMinZ,
    bc.centerZ + bc.gompaMaxZ,
    'rgba(185, 28, 28, 0.78)',
    '#fde047',
    1.2,
  );
  drawWorldRect(
    bc.centerX + bc.ajimaLocalX - 3.2,
    bc.centerX + bc.ajimaLocalX + 3.2,
    bc.centerZ + bc.ajimaLocalZ - 3.2,
    bc.centerZ + bc.ajimaLocalZ + 3.2,
    'rgba(217, 119, 6, 0.8)',
    '#fef3c7',
  );

  // -------------------------------------------------------------------------
  // 2. LUMBINI SACRED GARDEN & MAYA DEVI TEMPLE (-280, 96)
  // -------------------------------------------------------------------------
  drawWorldRect(
    LUMBINI_FENCE_BOUNDS.minX,
    LUMBINI_FENCE_BOUNDS.maxX,
    LUMBINI_FENCE_BOUNDS.minZ,
    LUMBINI_FENCE_BOUNDS.maxZ,
    'rgba(20, 83, 45, 0.22)',
    'rgba(52, 211, 153, 0.72)',
    1.5,
  );
  // Maya Devi Temple outer walls & 21-chamber interior sanctum footprint (centered at -280, 96 - 22 = 74)
  const mdX = LUMBINI_SACRED_POND.centerX;
  const mdZ = LUMBINI_SACRED_POND.centerZ - 22.0;
  drawWorldRect(mdX - 18.0, mdX + 18.0, mdZ - 12.0, mdZ + 12.0, 'rgba(248, 250, 252, 0.82)', '#10b981', 1.5);
  drawWorldRect(mdX - 9.0, mdX + 9.0, mdZ - 5.6, mdZ + 5.6, 'rgba(180, 120, 90, 0.65)', '#fbbf24', 1.0);
  // Myanmar Golden Pagoda & Royal Thai Marble Pavilion & Ashoka Pillar & Eternal Peace Flame
  drawWorldCircle(mdX - 30.0, LUMBINI_SACRED_POND.centerZ + 12.0, 5.2, '#f59e0b', '#fef08a', 1.1); // Myanmar Pagoda
  drawWorldRect(mdX + 24.0, mdX + 34.0, LUMBINI_SACRED_POND.centerZ + 6.0, LUMBINI_SACRED_POND.centerZ + 18.0, '#f1f5f9', '#fbbf24', 1.1); // Thai Pavilion
  drawWorldCircle(mdX - 13.0, mdZ + 16.5, 1.3, '#fde047', '#ffffff', 1.0); // Ashoka Pillar
  drawWorldCircle(mdX, LUMBINI_FENCE_BOUNDS.minZ + 10.0, 2.2, '#fb923c', '#fef08a', 1.1); // Eternal Peace Flame

  // -------------------------------------------------------------------------
  // 3. JANAKI MANDIR · JANAKPUR PALACE (-92, 92)
  // -------------------------------------------------------------------------
  const janaki = LANDMARKS.find((l) => l.id === 'janaki-mandir');
  if (janaki) {
    const jx = janaki.position.x;
    const jz = janaki.position.z;
    // Outer Chowk plaza
    drawWorldRect(jx - 56, jx + 39, jz - 34, jz + 58, 'rgba(217, 155, 102, 0.22)', 'rgba(245, 158, 11, 0.55)', 1.2);
    // 49m Nau Lakha Palace main plinth & enclosed Parikrama colonnade wings
    drawWorldRect(jx - 25.0, jx + 25.0, jz - 22.0, jz + 18.6, 'rgba(248, 245, 238, 0.85)', '#f59e0b', 1.5);
    // Inner Prangan open courtyard
    drawWorldRect(jx - 13.55, jx + 13.55, jz - 12.6, jz + 10.1, 'rgba(180, 128, 92, 0.52)', '#fcd34d', 1.0);
    // Garbhagriha Ram-Janaki inner sanctum + South staircase
    drawWorldRect(jx - 4.9, jx + 4.9, jz - 10.8, jz - 1.25, '#fef3c7', '#d97706', 1.1);
    drawWorldRect(jx - 5.0, jx + 5.0, jz + 18.6, jz + 22.8, '#e2d3ba', '#d97706', 1.0);
  }

  // -------------------------------------------------------------------------
  // 4. PUMDIKOT MAHADEV TEMPLE (-50, -88)
  // -------------------------------------------------------------------------
  const pk = PUMDIKOT_COMPLEX;
  drawWorldRect(
    pk.centerX - pk.halfX,
    pk.centerX + pk.halfX,
    pk.centerZ - pk.halfZ,
    pk.centerZ + pk.halfZ,
    'rgba(56, 189, 248, 0.14)',
    'rgba(56, 189, 248, 0.72)',
    1.5,
  );
  // Chamfered inner plaza balustrade polygon
  const cPts: Array<[number, number]> = [
    [-pk.innerPlazaHalfX + pk.innerPlazaChamfer, pk.innerPlazaMinZ],
    [pk.innerPlazaHalfX - pk.innerPlazaChamfer, pk.innerPlazaMinZ],
    [pk.innerPlazaHalfX, pk.innerPlazaMinZ + pk.innerPlazaChamfer],
    [pk.innerPlazaHalfX, pk.innerPlazaMaxZ - pk.innerPlazaChamfer],
    [pk.innerPlazaHalfX - pk.innerPlazaChamfer, pk.innerPlazaMaxZ],
    [-pk.innerPlazaHalfX + pk.innerPlazaChamfer, pk.innerPlazaMaxZ],
    [-pk.innerPlazaHalfX, pk.innerPlazaMaxZ - pk.innerPlazaChamfer],
    [-pk.innerPlazaHalfX, pk.innerPlazaMinZ + pk.innerPlazaChamfer],
  ];
  ctx.beginPath();
  cPts.forEach(([lx, lz], idx) => {
    const p = worldToMapPixel(pk.centerX + lx, pk.centerZ + lz, w, h);
    if (idx === 0) ctx.moveTo(p.px, p.py);
    else ctx.lineTo(p.px, p.py);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.58)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Two-tier Blush-Pink Rotunda + White Ribbed Dome + 108-ft Shiva Halo + Nandi + Ganesh
  drawWorldCircle(pk.centerX, pk.centerZ + pk.rotundaCenterLocalZ, pk.rotundaOuterR, 'rgba(244, 174, 174, 0.75)', '#e0f2fe', 1.4);
  drawWorldCircle(pk.centerX, pk.centerZ + pk.rotundaCenterLocalZ, pk.domeRadius, '#f8fafc', '#38bdf8', 1.3);
  drawWorldCircle(pk.centerX, pk.centerZ + pk.rotundaCenterLocalZ, pk.lingamAltarR, '#38bdf8', '#ffffff', 1.1);
  drawWorldRect(
    pk.centerX - pk.porticoHalfX,
    pk.centerX + pk.porticoHalfX,
    pk.centerZ + pk.porticoMinLocalZ,
    pk.centerZ + pk.porticoMaxLocalZ,
    '#10b981',
    '#ecfdf5',
  );
  drawWorldRect(
    pk.centerX + pk.nandiLocalX - pk.nandiHalfX,
    pk.centerX + pk.nandiLocalX + pk.nandiHalfX,
    pk.centerZ + pk.nandiLocalZ - pk.nandiHalfZ,
    pk.centerZ + pk.nandiLocalZ + pk.nandiHalfZ,
    '#fbbf24',
    '#fffbeb',
  );
  drawWorldRect(
    pk.centerX + pk.ganeshLocalX - pk.ganeshPlinthHalf,
    pk.centerX + pk.ganeshLocalX + pk.ganeshPlinthHalf,
    pk.centerZ + pk.ganeshLocalZ - pk.ganeshPlinthHalf,
    pk.centerZ + pk.ganeshLocalZ + pk.ganeshPlinthHalf,
    '#d97706',
    '#fef3c7',
  );

  // -------------------------------------------------------------------------
  // 5. PASHUPATINATH TEMPLE COMPLEX & 15 PANDRA SHIVALAYA (-28, 300)
  // -------------------------------------------------------------------------
  const ps = PASHUPATI_COMPLEX;
  drawWorldRect(
    ps.minX,
    ps.maxX,
    ps.minZ,
    ps.maxZ,
    'rgba(210, 172, 130, 0.25)',
    'rgba(217, 119, 6, 0.80)',
    1.5,
  );
  // 24x24m 3-tier Peti Plinth + 15.6m Garbhagriha Sanctum
  drawWorldRect(
    ps.centerX - ps.plinthOuterHalf,
    ps.centerX + ps.plinthOuterHalf,
    ps.centerZ - ps.plinthOuterHalf,
    ps.centerZ + ps.plinthOuterHalf,
    'rgba(245, 245, 244, 0.55)',
    '#f59e0b',
    1.3,
  );
  drawWorldRect(
    ps.centerX - ps.sanctumOuterHalf,
    ps.centerX + ps.sanctumOuterHalf,
    ps.centerZ - ps.sanctumOuterHalf,
    ps.centerZ + ps.sanctumOuterHalf,
    '#b45309',
    '#fef08a',
    1.4,
  );
  // Golden Nandi + 8 Shikhara Shrines
  drawWorldCircle(ps.centerX - 19.5, ps.centerZ, 2.6, '#fbbf24', '#ffffff', 1.1);
  for (const [lx, lz, sc] of PASHUPATI_SHIKHARA_POSITIONS) {
    drawWorldRect(
      ps.centerX + lx - 2.3 * sc,
      ps.centerX + lx + 2.3 * sc,
      ps.centerZ + lz - 2.3 * sc,
      ps.centerZ + lz + 2.3 * sc,
      'rgba(245, 232, 210, 0.75)',
      '#d97706',
    );
  }
  // Aryaghat Steps + East Bank Terrace & all 15 Pandra Shivalaya White Domes
  drawWorldRect(ps.eastBankMinX, ps.eastBankMaxX, ps.eastBankMinZ, ps.eastBankMaxZ, 'rgba(203, 213, 225, 0.35)', '#94a3b8', 1.1);
  for (const [sx, sz] of PANDRA_SHIVALAYA_WORLD_COORDS) {
    drawWorldRect(sx - 1.5, sx + 1.5, sz - 1.5, sz + 1.5, '#f8fafc', '#d97706', 0.9);
  }

  // -------------------------------------------------------------------------
  // 6. ALL 5 EAST-BANK PORTFOLIO CAMPUSES (Full Precincts, Gates & Buildings)
  // -------------------------------------------------------------------------
  const precinctAccents: Record<string, string> = {
    'vit-vellore-tower': '#e05d44',
    'aniflow-studio': '#38bdf8',
    'agent-infra-monolith': '#10b981',
    'nova-experience-campus': '#06b6d4',
    'recruiter-beacon': '#f59e0b',
  };

  for (const p of EAST_PORTFOLIO_PRECINCT_LIST) {
    const accent = precinctAccents[p.id] ?? '#f59e0b';
    // Landscaped compound apron & plaza
    // Base paved courtyard footprint
    if (p.id === 'agent-infra-monolith') {
      const steppedZones: Array<[number, number, number, number]> = [
        [-53.5, 53.5, -45.5, 45.5],
        [-75.5, -53.5, -26.0, 26.0],
        [53.5, 74.5, -26.0, 26.0],
        [-81.0, -53.5, -49.5, -26.0],
        [-81.0, -53.5, 26.0, 49.5],
      ];
      for (const [x0, x1, z0, z1] of steppedZones) {
        drawWorldRect(
          p.centerX + x0,
          p.centerX + x1,
          p.centerZ + z0,
          p.centerZ + z1,
          'rgba(18, 28, 46, 0.56)',
          accent,
          1.4,
        );
      }
    } else {
      drawWorldRect(
        p.centerX - p.halfX,
        p.centerX + p.halfX,
        p.centerZ - p.halfZ,
        p.centerZ + p.halfZ,
        'rgba(18, 28, 46, 0.56)',
        accent,
        1.6,
      );
    }

    // Axial cross-boulevards inside precinct
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = Math.max(2.0, 3.2 * pxPerM);
    const leftX = p.id === 'agent-infra-monolith' ? p.centerX - 75.5 : p.centerX - p.halfX;
    const rightX = p.id === 'agent-infra-monolith' ? p.centerX + 74.5 : p.centerX + p.halfX;
    const topZ = p.id === 'agent-infra-monolith' ? p.centerZ - 45.5 : p.centerZ - p.halfZ;
    const botZ = p.id === 'agent-infra-monolith' ? p.centerZ + 45.5 : p.centerZ + p.halfZ;
    const left = worldToMapPixel(leftX, p.centerZ, w, h);
    const right = worldToMapPixel(rightX, p.centerZ, w, h);
    const top = worldToMapPixel(p.centerX, topZ, w, h);
    const bot = worldToMapPixel(p.centerX, botZ, w, h);
    ctx.beginPath();
    ctx.moveTo(left.px, left.py);
    ctx.lineTo(right.px, right.py);
    ctx.moveTo(top.px, top.py);
    ctx.lineTo(bot.px, bot.py);
    ctx.stroke();

    // Every architectural building rectangle in rects[]
    for (const r of p.rects) {
      drawWorldRect(
        p.centerX + r.lx - r.halfX,
        p.centerX + r.lx + r.halfX,
        p.centerZ + r.lz - r.halfZ,
        p.centerZ + r.lz + r.halfZ,
        'rgba(226, 232, 240, 0.72)',
        accent,
        1.1,
      );
    }

    // Every tower / geodesic dome / sundial / fountain in circles[]
    for (const c of p.circles) {
      drawWorldCircle(p.centerX + c.lx, p.centerZ + c.lz, c.radius, accent, '#f8fafc', 1.1);
    }

    // Extra detail: Open Source Sanctuary 21 individual sections + gallery walkways
    if (p.id === 'agent-infra-monolith') {
      // Secondary internal gallery walkways
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
      ctx.lineWidth = Math.max(1.4, 2.4 * pxPerM);
      for (const gx of [-31.25, 31.25, -51.75, 51.75]) {
        const a = worldToMapPixel(p.centerX + gx, p.centerZ - 42.1, w, h);
        const b = worldToMapPixel(p.centerX + gx, p.centerZ + 42.1, w, h);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
      for (const [gz, xMin, xMax] of [
        [-24.75, -74.5, 73.5],
        [24.75, -74.5, 73.5],
        [-43.5, -53.0, 53.0],
        [43.5, -53.0, 53.0],
      ] as Array<[number, number, number]>) {
        const a = worldToMapPixel(p.centerX + xMin, p.centerZ + gz, w, h);
        const b = worldToMapPixel(p.centerX + xMax, p.centerZ + gz, w, h);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
      // All 21 individual bordered organization section courts
      for (const m of OPEN_SOURCE_MONUMENTS) {
        drawWorldRect(
          p.centerX + m.lx - m.courtHalfX,
          p.centerX + m.lx + m.courtHalfX,
          p.centerZ + m.lz - m.courtHalfZ,
          p.centerZ + m.lz + m.courtHalfZ,
          'rgba(15, 23, 42, 0.45)',
          m.accent,
          1.1,
        );
      }
      for (const stele of OPEN_SOURCE_ORG_STELES) {
        drawWorldRect(
          p.centerX + stele.lx - 1.3,
          p.centerX + stele.lx + 1.3,
          p.centerZ + stele.lz - 1.3,
          p.centerZ + stele.lz + 1.3,
          stele.accent,
          '#0f172a',
          0.8,
        );
      }
    }
  }

  return out;
}

function buildGridAndLabelsCanvas(w: number, h: number): HTMLCanvasElement {
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d')!;

  // 100m coordinate grid lines
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';

  for (let gx = -500; gx <= 600; gx += 100) {
    const p0 = worldToMapPixel(gx, WORLD_MAP_BOUNDS.minZ, w, h);
    const p1 = worldToMapPixel(gx, WORLD_MAP_BOUNDS.maxZ, w, h);
    ctx.beginPath();
    ctx.moveTo(p0.px, p0.py);
    ctx.lineTo(p1.px, p1.py);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${gx >= 0 ? '+' : ''}${gx}m`, p0.px, 8);
  }

  for (let gz = -700; gz <= 500; gz += 100) {
    const p0 = worldToMapPixel(WORLD_MAP_BOUNDS.minX, gz, w, h);
    const p1 = worldToMapPixel(WORLD_MAP_BOUNDS.maxX, gz, w, h);
    ctx.beginPath();
    ctx.moveTo(p0.px, p0.py);
    ctx.lineTo(p1.px, p1.py);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${gz >= 0 ? '+' : ''}${gz}m`, 8, p0.py);
  }

  // Axis Origin 0,0 crosshair subtle hairline
  const o = worldToMapPixel(0, 0, w, h);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(o.px - 10, o.py);
  ctx.lineTo(o.px + 10, o.py);
  ctx.moveTo(o.px, o.py - 10);
  ctx.lineTo(o.px, o.py + 10);
  ctx.stroke();

  // Engraved cartographic region captions
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 16px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = 'rgba(226, 240, 255, 0.80)';
  const himPos = worldToMapPixel(-25, -675, w, h);
  ctx.fillText('HIMALAYAN AMPHITHEATER · EVEREST MASSIF', himPos.px, himPos.py);

  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(253, 230, 138, 0.62)';
  const westPos = worldToMapPixel(-200, -210, w, h);
  ctx.fillText('WEST BANK · NEPAL HERITAGE VALLEY', westPos.px, westPos.py);

  ctx.fillStyle = 'rgba(165, 243, 252, 0.62)';
  const eastPos = worldToMapPixel(215, -320, w, h);
  ctx.fillText('EAST BANK · PORTFOLIO CAMPUSES', eastPos.px, eastPos.py);

  // Bagmati River engraved rotated caption
  const rivPos = worldToMapPixel(getRiverCenterX(20) + 18, 20, w, h);
  ctx.save();
  ctx.translate(rivPos.px, rivPos.py);
  ctx.rotate(Math.PI * 0.47);
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(125, 211, 252, 0.78)';
  ctx.fillText('BAGMATI RIVER', 0, 0);
  ctx.restore();

  return out;
}

let cachedAtlas: WorldCartographyLayers | null = null;

export function getWorldCartographyAtlas(): WorldCartographyLayers {
  if (cachedAtlas) return cachedAtlas;

  const w = ATLAS_TEX_W;
  const h = ATLAS_TEX_H;
  cachedAtlas = {
    terrain: buildTerrainCanvas(w, h),
    contours: buildContoursCanvas(w, h),
    water: buildWaterCanvas(w, h),
    forests: buildForestsCanvas(w, h),
    roads: buildRoadsCanvas(w, h),
    blueprints: buildBlueprintsCanvas(w, h),
    grid: buildGridAndLabelsCanvas(w, h),
    width: w,
    height: h,
  };
  return cachedAtlas;
}
