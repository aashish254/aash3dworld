export type TrekZoneId = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type TrekSurfaceKind = 'stone' | 'wood' | 'grass' | 'snow' | 'ice';
export type TrekCheckpointId = 'trailhead' | 'teahouse' | 'summit';

export interface TrekWaypointSpec {
  x: number;
  y: number;
  z: number;
  width: number;
  zone: TrekZoneId;
  surface: TrekSurfaceKind;
  isBridge?: boolean;
}

export interface TrekZoneMeta {
  id: TrekZoneId;
  name: string;
  elevationRange: string;
  minS: number;
  maxS: number;
  description: string;
}

export interface TrekSample {
  index: number;
  s: number;
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  width: number;
  zone: TrekZoneId;
  surface: TrekSurfaceKind;
  isBridge: boolean;
}

export interface TrekBridgeSpan {
  id: 'bridge-1' | 'bridge-2' | 'boulder-bridge' | 'crevasse-ladder';
  label: string;
  startS: number;
  endS: number;
  start: [number, number, number];
  end: [number, number, number];
  width: number;
  sag: number;
  surface: TrekSurfaceKind;
}

export interface TrekTelescopeTarget {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  distanceM: number;
  bearingLabel: string;
}

export const SAGARMATHA_PEAK_CENTER = {
  x: 24,
  z: -618,
  summitY: 216.0,
  rx: 335,
  rz: 290,
} as const;

export const TREK_ZONES: TrekZoneMeta[] = [
  {
    id: 1,
    name: 'Zone 1 · Valley Trailhead & Mani Gate',
    elevationRange: '0m – 20m',
    minS: 0,
    maxS: 120,
    description: 'Sherpa timber archway, trail map kiosk, carved Mani prayer walls, and Chautara resting tree.',
  },
  {
    id: 2,
    name: 'Zone 2 · Ulleri Stairs & Glacial Waterfall',
    elevationRange: '20m – 60m',
    minS: 120,
    maxS: 335,
    description: 'Steep granite staircases winding beneath Himalayan pines, scarlet Lali Gurans, and a cascading glacial waterfall.',
  },
  {
    id: 3,
    name: 'Zone 3 · Twin Hillary Suspension Bridges',
    elevationRange: '60m – 95m',
    minS: 335,
    maxS: 530,
    description: 'High-altitude wire-cable suspension spans draped in fluttering Lungta prayer flags over deep alpine gorges.',
  },
  {
    id: 4,
    name: 'Zone 4 · Cliffside Iron Chains & Monal Crag',
    elevationRange: '95m – 130m',
    minS: 530,
    maxS: 700,
    description: 'Narrow carved rock ledges rigged with bolted iron chains, red trail blazes, and iridescent Himalayan Monal pheasants.',
  },
  {
    id: 5,
    name: 'Zone 5 · Sherpa Teahouse (Sagarmatha View Lodge)',
    elevationRange: '130m – 155m',
    minS: 700,
    maxS: 825,
    description: 'Dry-stone Sherpa lodge with a cantilevered viewing deck, steaming Yak butter tea, and a brass scenic telescope.',
  },
  {
    id: 6,
    name: 'Zone 6 · High Camp, Seracs & Crevasse Ladder',
    elevationRange: '155m – 215m',
    minS: 825,
    maxS: 1110,
    description: 'Translucent blue-ice seracs, expedition dome tents at High Camp, fixed ropes, and an aluminum ladder spanning a glowing crevasse.',
  },
  {
    id: 7,
    name: 'Zone 7 · Himalayan Summit Spire',
    elevationRange: '216m',
    minS: 1110,
    maxS: 1260,
    description: 'Snow-crowned pinnacle with a stone Chorten, dense streaming Lungta prayer flags, golden Trishul, and brass elevation plaque.',
  },
];

export const TREK_CHECKPOINTS: Record<
  TrekCheckpointId,
  { id: TrekCheckpointId; label: string; altitudeM: number; x: number; y: number; z: number; yaw: number }
> = {
  trailhead: {
    id: 'trailhead',
    label: 'Trailhead Gate',
    altitudeM: 0,
    x: 8,
    y: 0.25,
    z: -328,
    yaw: Math.PI,
  },
  teahouse: {
    id: 'teahouse',
    label: 'Sherpa Teahouse',
    altitudeM: 142,
    x: 128,
    y: 142.0,
    z: -552,
    yaw: 0.25,
  },
  summit: {
    id: 'summit',
    label: 'Summit Spire',
    altitudeM: 216,
    x: 24,
    y: 216.0,
    z: -618,
    yaw: 0.0,
  },
};

export const TREK_PLATEAUS = {
  trailhead: { x: 8, y: 0.25, z: -328, radius: 7.4 },
  waterfallOverlook: { x: 122, y: 46.5, z: -502, radius: 4.6 },
  teahouse: { x: 128, y: 142.0, z: -552, radius: 9.2 },
  teahouseDeck: { minX: 120.5, maxX: 135.5, minZ: -548.5, maxZ: -541.5, y: 142.0 },
  highCamp: { x: 96, y: 176.0, z: -592, radius: 8.6 },
  summit: { x: 24, y: 216.0, z: -618, radius: 4.5 },
} as const;

export const TREK_KEY_SPOTS = {
  trailMapBoard: { x: 4.2, y: 0.25, z: -329.5 },
  maniWallStart: { x: 14.5, y: 2.6, z: -346.0 },
  chautaraTree: { x: 28.5, y: 7.6, z: -370.0 },
  waterfallCenter: { x: 132.0, y: 50.0, z: -498.0 },
  waterfallBridge: { x: 122.0, y: 46.5, z: -502.0 },
  monalPerch: { x: -116.5, y: 111.4, z: -576.0 },
  teahouseLodge: { x: 129.0, y: 142.0, z: -557.0 },
  teahouseDeckCenter: { x: 128.0, y: 142.0, z: -545.0 },
  teahouseKettle: { x: 125.2, y: 142.0, z: -545.2 },
  teahouseTelescope: { x: 131.6, y: 142.0, z: -542.8 },
  highCampTent: { x: 98.5, y: 176.0, z: -594.5 },
  crevasseCenter: { x: 61.0, y: 196.75, z: -607.0 },
  summitChorten: { x: 24.0, y: 216.0, z: -619.6 },
  summitPlaque: { x: 24.0, y: 216.0, z: -615.8 },
} as const;

export const TREK_BRIDGE_SPANS: TrekBridgeSpan[] = [
  {
    id: 'bridge-1',
    label: 'Khumbu East Suspension Bridge',
    startS: 368,
    endS: 422,
    start: [176, 62.0, -618],
    end: [164, 65.0, -672],
    width: 1.9,
    sag: 0.72,
    surface: 'wood',
  },
  {
    id: 'bridge-2',
    label: 'Gorge West Suspension Bridge',
    startS: 590,
    endS: 642,
    start: [-95, 85.0, -704],
    end: [-132, 88.5, -666],
    width: 1.9,
    sag: 0.65,
    surface: 'wood',
  },
  {
    id: 'boulder-bridge',
    label: 'Scramble Timber Bridge',
    startS: 808,
    endS: 826,
    start: [-86, 115.6, -552],
    end: [-72, 118.4, -540],
    width: 1.55,
    sag: 0.14,
    surface: 'wood',
  },
  {
    id: 'crevasse-ladder',
    label: 'Khumbu Crevasse Ladder',
    startS: 1098,
    endS: 1114,
    start: [68, 196.0, -605],
    end: [54, 197.5, -609],
    width: 1.35,
    sag: 0.04,
    surface: 'wood',
  },
];

export const TREK_TELESCOPE_TARGETS: TrekTelescopeTarget[] = [
  {
    id: 'pumdikot-shiva',
    name: 'Pumdikot Mahadev',
    subtitle: '108-ft Meditating Shiva & Himalayan Ridge',
    x: -50,
    y: 16,
    z: -98,
    distanceM: 389,
    bearingLabel: 'SSW · 194°',
  },
  {
    id: 'pashupatinath',
    name: 'Pashupatinath Temple',
    subtitle: 'Golden Pagoda Sanctum & Bagmati Ghats',
    x: -28,
    y: 8,
    z: 300,
    distanceM: 779,
    bearingLabel: 'S · 185°',
  },
  {
    id: 'janaki-mandir',
    name: 'Janaki Mandir',
    subtitle: 'Mithila Marble Palace & Sacred Chowk',
    x: -92,
    y: 10,
    z: 108,
    distanceM: 599,
    bearingLabel: 'SSW · 193°',
  },
  {
    id: 'lumbini-buddha',
    name: 'Lumbini Sacred Garden',
    subtitle: 'Maya Devi Temple, Ashoka Pillar & Eternal Flame',
    x: -280,
    y: 7,
    z: 96,
    distanceM: 657,
    bearingLabel: 'SSW · 209°',
  },
  {
    id: 'boudhanath-stupa',
    name: 'Boudhanath Stupa',
    subtitle: 'Grand White Mandala & All-Seeing Eyes',
    x: -308,
    y: 14,
    z: 302,
    distanceM: 854,
    bearingLabel: 'SSW · 204°',
  },
];

// 34 carefully graded 3D waypoints climbing the wide-base Everest pyramid slopes & South-East ridge (~1,220m total)
export const HIMALAYA_TREK_WAYPOINTS: TrekWaypointSpec[] = [
  // Zone 1: Valley Trailhead & Mani Gate (0m -> 20m)
  { x: 8, y: 0.25, z: -328, width: 3.0, zone: 1, surface: 'stone' },
  { x: 14, y: 2.6, z: -346, width: 2.9, zone: 1, surface: 'stone' },
  { x: 28, y: 7.6, z: -370, width: 2.8, zone: 1, surface: 'stone' },
  { x: 54, y: 13.8, z: -396, width: 2.75, zone: 1, surface: 'stone' },
  { x: 82, y: 20.0, z: -422, width: 2.7, zone: 1, surface: 'stone' },

  // Zone 2: Ulleri Granite Stairs & Glacial Waterfall (20m -> 60m)
  { x: 112, y: 28.0, z: -450, width: 2.55, zone: 2, surface: 'stone' },
  { x: 136, y: 37.5, z: -478, width: 2.5, zone: 2, surface: 'stone' },
  { x: 122, y: 46.5, z: -502, width: 2.45, zone: 2, surface: 'wood' }, // Waterfall footbridge hairpin
  { x: 152, y: 53.5, z: -534, width: 2.45, zone: 2, surface: 'stone' },
  { x: 174, y: 60.0, z: -576, width: 2.35, zone: 2, surface: 'stone' },

  // Zone 3: Twin Hillary Suspension Bridges (60m -> 95m)
  { x: 176, y: 62.0, z: -618, width: 2.15, zone: 3, surface: 'stone' },
  { x: 170, y: 62.9, z: -645, width: 1.9, zone: 3, surface: 'wood', isBridge: true },
  { x: 164, y: 65.0, z: -672, width: 2.15, zone: 3, surface: 'stone' },
  { x: 118, y: 71.2, z: -704, width: 2.1, zone: 3, surface: 'stone' },
  { x: 48, y: 77.2, z: -722, width: 2.05, zone: 3, surface: 'stone' },
  { x: -30, y: 82.0, z: -720, width: 2.0, zone: 3, surface: 'stone' },
  { x: -95, y: 85.0, z: -704, width: 2.0, zone: 3, surface: 'stone' },
  { x: -114, y: 86.2, z: -685, width: 1.9, zone: 3, surface: 'wood', isBridge: true },
  { x: -132, y: 88.5, z: -666, width: 2.0, zone: 3, surface: 'stone' },
  { x: -148, y: 95.0, z: -630, width: 1.85, zone: 3, surface: 'stone' },

  // Zone 4: Cliffside Iron Chains, Blazes & Western Cwm Traverse (95m -> 130m)
  { x: -142, y: 102.5, z: -600, width: 1.62, zone: 4, surface: 'stone' },
  { x: -116, y: 110.5, z: -576, width: 1.56, zone: 4, surface: 'stone' },
  { x: -79, y: 117.0, z: -546, width: 1.62, zone: 4, surface: 'wood', isBridge: true },
  { x: -30, y: 124.2, z: -522, width: 1.68, zone: 4, surface: 'stone' },
  { x: 34, y: 130.0, z: -518, width: 1.8, zone: 4, surface: 'stone' },

  // Zone 5: Sherpa Teahouse — South-East Col Balcony (130m -> 155m)
  { x: 86, y: 136.5, z: -532, width: 2.1, zone: 5, surface: 'stone' },
  { x: 128, y: 142.0, z: -552, width: 2.6, zone: 5, surface: 'stone' },
  { x: 126, y: 149.2, z: -572, width: 2.05, zone: 5, surface: 'stone' },
  { x: 116, y: 156.0, z: -584, width: 1.95, zone: 5, surface: 'stone' },

  // Zone 6: High Camp, Crevasse Ladder & Knife-Edge South-East Ridge (155m -> 215m)
  { x: 106, y: 165.8, z: -589, width: 1.82, zone: 6, surface: 'snow' },
  { x: 96, y: 176.0, z: -592, width: 2.25, zone: 6, surface: 'snow' },
  { x: 82, y: 186.2, z: -599, width: 1.65, zone: 6, surface: 'snow' },
  { x: 68, y: 196.0, z: -605, width: 1.55, zone: 6, surface: 'snow' },
  { x: 61, y: 196.75, z: -607, width: 1.4, zone: 6, surface: 'wood', isBridge: true },
  { x: 54, y: 197.5, z: -609, width: 1.55, zone: 6, surface: 'snow' },
  { x: 45, y: 204.2, z: -611, width: 1.48, zone: 6, surface: 'snow' },
  { x: 38, y: 209.6, z: -614, width: 1.44, zone: 6, surface: 'snow' },
  { x: 32, y: 213.6, z: -616, width: 1.42, zone: 6, surface: 'snow' },

  // Zone 7: Mount Everest Summit Apex (216m)
  { x: 24, y: 216.0, z: -618, width: 2.6, zone: 7, surface: 'snow' },
];

function catmullRom1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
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

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function buildTrekSplineSamples(): {
  samples: TrekSample[];
  totalLength: number;
  grid: Map<number, number[]>;
  cellSize: number;
} {
  const nPts = HIMALAYA_TREK_WAYPOINTS.length;
  const segSteps = 14;
  const raw: Array<{
    x: number;
    y: number;
    z: number;
    width: number;
    zone: TrekZoneId;
    surface: TrekSurfaceKind;
    isBridge: boolean;
  }> = [];

  for (let seg = 0; seg < nPts - 1; seg++) {
    const w0 = HIMALAYA_TREK_WAYPOINTS[Math.max(0, seg - 1)];
    const w1 = HIMALAYA_TREK_WAYPOINTS[seg];
    const w2 = HIMALAYA_TREK_WAYPOINTS[seg + 1];
    const w3 = HIMALAYA_TREK_WAYPOINTS[Math.min(nPts - 1, seg + 2)];
    const linearBridge = Boolean(w1.isBridge || w2.isBridge);

    for (let k = 0; k < segSteps; k++) {
      const t = k / segSteps;
      const x = linearBridge
        ? w1.x + (w2.x - w1.x) * t
        : catmullRom1D(w0.x, w1.x, w2.x, w3.x, t);
      const y = linearBridge
        ? w1.y + (w2.y - w1.y) * t
        : catmullRom1D(w0.y, w1.y, w2.y, w3.y, t);
      const z = linearBridge
        ? w1.z + (w2.z - w1.z) * t
        : catmullRom1D(w0.z, w1.z, w2.z, w3.z, t);
      const width = w1.width + (w2.width - w1.width) * t;
      const zone = t < 0.5 ? w1.zone : w2.zone;
      const surface = t < 0.5 ? w1.surface : w2.surface;
      const isBridge =
        Boolean(w1.isBridge && w2.isBridge) ||
        (linearBridge && t > 0.08 && t < 0.92 && Boolean(w1.isBridge || w2.isBridge));
      raw.push({ x, y, z, width, zone, surface, isBridge });
    }
  }
  const last = HIMALAYA_TREK_WAYPOINTS[nPts - 1];
  raw.push({
    x: last.x,
    y: last.y,
    z: last.z,
    width: last.width,
    zone: last.zone,
    surface: last.surface,
    isBridge: Boolean(last.isBridge),
  });

  // Apply exact catenary sag along Bridge 1, Bridge 2, Boulder Bridge, and Crevasse Ladder
  const samples: TrekSample[] = [];
  let cumS = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i > 0) {
      cumS += Math.hypot(
        raw[i].x - raw[i - 1].x,
        raw[i].y - raw[i - 1].y,
        raw[i].z - raw[i - 1].z,
      );
    }
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const hLen = Math.hypot(dx, dz) || 1;
    const tx = dx / hLen;
    const tz = dz / hLen;
    const nx = -tz;
    const nz = tx;

    samples.push({
      index: i,
      s: cumS,
      x: raw[i].x,
      y: raw[i].y,
      z: raw[i].z,
      tx,
      tz,
      nx,
      nz,
      width: raw[i].width,
      zone: raw[i].zone,
      surface: raw[i].surface,
      isBridge: raw[i].isBridge,
    });
  }

  // Enforce exact straight catenary deck elevation & alignment inside each TREK_BRIDGE_SPANS
  for (const span of TREK_BRIDGE_SPANS) {
    const [sx, sy, sz] = span.start;
    const [ex, ey, ez] = span.end;
    const vx = ex - sx;
    const vz = ez - sz;
    const lenSq = vx * vx + vz * vz || 1;
    const hLen = Math.sqrt(lenSq);
    const dirX = vx / hLen;
    const dirZ = vz / hLen;

    for (const smp of samples) {
      const proj = ((smp.x - sx) * vx + (smp.z - sz) * vz) / lenSq;
      if (proj >= -0.02 && proj <= 1.02) {
        const perp = Math.abs((smp.x - sx) * -dirZ + (smp.z - sz) * dirX);
        if (perp < 5.5 && Math.abs(smp.y - (sy + ey) * 0.5) < 9) {
          const u = clamp(proj, 0, 1);
          smp.x = sx + vx * u;
          smp.z = sz + vz * u;
          smp.y = sy + (ey - sy) * u - Math.sin(u * Math.PI) * span.sag;
          smp.tx = dirX;
          smp.tz = dirZ;
          smp.nx = -dirZ;
          smp.nz = dirX;
          smp.width = span.width;
          smp.surface = span.surface;
          smp.isBridge = true;
        }
      }
    }
  }

  const cellSize = 10;
  const grid = new Map<number, number[]>();
  for (let i = 0; i < samples.length; i++) {
    const gx = Math.floor(samples[i].x / cellSize);
    const gz = Math.floor(samples[i].z / cellSize);
    const key = (gx + 2048) * 4096 + (gz + 2048);
    let arr = grid.get(key);
    if (!arr) {
      arr = [];
      grid.set(key, arr);
    }
    arr.push(i);
  }

  return {
    samples,
    totalLength: cumS,
    grid,
    cellSize,
  };
}

const BUILT_TREK = buildTrekSplineSamples();
export const TREK_SAMPLES: readonly TrekSample[] = BUILT_TREK.samples;
export const TREK_TOTAL_LENGTH_M: number = BUILT_TREK.totalLength;

export function getZoneMetaById(zoneId: TrekZoneId): TrekZoneMeta {
  return TREK_ZONES.find((z) => z.id === zoneId) ?? TREK_ZONES[0];
}

export function getTrekZoneAtProgress(s: number, y: number): TrekZoneMeta {
  if (y >= 214.0) return TREK_ZONES[6];
  if (y >= 154.5) return TREK_ZONES[5];
  if (y >= 129.5) return TREK_ZONES[4];
  if (y >= 94.5) return TREK_ZONES[3];
  if (y >= 59.5) return TREK_ZONES[2];
  if (y >= 19.5) return TREK_ZONES[1];
  for (const z of TREK_ZONES) {
    if (s >= z.minS && s <= z.maxS) return z;
  }
  return TREK_ZONES[0];
}

export function findNearestTrekSample(
  x: number,
  z: number,
  refY?: number,
): { sample: TrekSample; distXZ: number } {
  const { grid, cellSize, samples } = BUILT_TREK;
  const gx = Math.floor(x / cellSize);
  const gz = Math.floor(z / cellSize);

  let bestIdx = -1;
  let bestScore = Infinity;
  let bestDistXZ = Infinity;

  const evalCandidate = (idx: number) => {
    const smp = samples[idx];
    const dXZ = Math.hypot(x - smp.x, z - smp.z);
    let score = dXZ;
    if (typeof refY === 'number') {
      const dy = Math.abs(smp.y - refY);
      if (dy > 8.5) {
        score += dy * 1.9;
      } else {
        score += dy * 0.25;
      }
    }
    if (score < bestScore) {
      bestScore = score;
      bestDistXZ = dXZ;
      bestIdx = idx;
    }
  };

  for (let ox = -2; ox <= 2; ox++) {
    for (let oz = -2; oz <= 2; oz++) {
      const key = (gx + ox + 2048) * 4096 + (gz + oz + 2048);
      const bucket = grid.get(key);
      if (!bucket) continue;
      for (let k = 0; k < bucket.length; k++) {
        evalCandidate(bucket[k]);
      }
    }
  }

  if (bestIdx === -1) {
    for (let i = 0; i < samples.length; i += 3) {
      evalCandidate(i);
    }
  }

  return {
    sample: samples[Math.max(0, bestIdx)],
    distXZ: bestDistXZ,
  };
}

export function isInsideTrekMountainFootprint(x: number, z: number, _refY?: number): boolean {
  if (z > -312) return false;
  if (Math.hypot(x - TREK_PLATEAUS.trailhead.x, z - TREK_PLATEAUS.trailhead.z) <= 15.0) {
    return true;
  }
  const nx = (x - SAGARMATHA_PEAK_CENTER.x) / (SAGARMATHA_PEAK_CENTER.rx + 28);
  const nz = (z - SAGARMATHA_PEAK_CENTER.z) / (SAGARMATHA_PEAK_CENTER.rz + 28);
  return nx * nx + nz * nz <= 1.0 && z <= -312;
}

function distToSegmentXZ(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): { dist: number; t: number } {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return { dist: Math.hypot(px - ax, pz - az), t: 0 };
  const t = clamp(((px - ax) * vx + (pz - az) * vz) / lenSq, 0, 1);
  const qx = ax + vx * t;
  const qz = az + vz * t;
  return { dist: Math.hypot(px - qx, pz - qz), t };
}

export function getTrekSurfaceHeightAt(x: number, z: number, refY?: number): number | null {
  const yCheck = typeof refY === 'number' ? refY : 0;

  // Flat Summit Spire plateau
  if (
    yCheck >= 204 &&
    Math.hypot(x - TREK_PLATEAUS.summit.x, z - TREK_PLATEAUS.summit.z) <= TREK_PLATEAUS.summit.radius + 1.2
  ) {
    return TREK_PLATEAUS.summit.y;
  }

  // Flat High Camp saddle
  if (
    yCheck >= 165 &&
    yCheck <= 190 &&
    Math.hypot(x - TREK_PLATEAUS.highCamp.x, z - TREK_PLATEAUS.highCamp.z) <= TREK_PLATEAUS.highCamp.radius + 0.8
  ) {
    return TREK_PLATEAUS.highCamp.y;
  }

  // Zone 5 Sherpa Teahouse Terrace + Cantilevered Panorama Deck
  if (yCheck >= 131 && yCheck <= 154) {
    const td = TREK_PLATEAUS.teahouseDeck;
    if (x >= td.minX && x <= td.maxX && z >= td.minZ && z <= td.maxZ) {
      return td.y;
    }
    if (Math.hypot(x - TREK_PLATEAUS.teahouse.x, z - TREK_PLATEAUS.teahouse.z) <= TREK_PLATEAUS.teahouse.radius) {
      return TREK_PLATEAUS.teahouse.y;
    }
  }

  // Zone 1 Trailhead plaza
  if (
    yCheck < 6.0 &&
    Math.hypot(x - TREK_PLATEAUS.trailhead.x, z - TREK_PLATEAUS.trailhead.z) <= TREK_PLATEAUS.trailhead.radius
  ) {
    return TREK_PLATEAUS.trailhead.y;
  }

  // Exact bridge spans
  for (const span of TREK_BRIDGE_SPANS) {
    const seg = distToSegmentXZ(x, z, span.start[0], span.start[2], span.end[0], span.end[2]);
    const midY = (span.start[1] + span.end[1]) * 0.5;
    if (seg.dist <= span.width * 0.72 && Math.abs(yCheck - midY) < 9.5) {
      const baseY = span.start[1] + (span.end[1] - span.start[1]) * seg.t;
      return baseY - Math.sin(seg.t * Math.PI) * span.sag;
    }
  }

  const { sample, distXZ } = findNearestTrekSample(x, z, refY);
  const halfW = sample.width * 0.5 + 0.65;
  if (distXZ <= halfW + 1.2) {
    // Interpolate seamlessly with neighboring sample along tangent
    const nIdx =
      (x - sample.x) * sample.tx + (z - sample.z) * sample.tz >= 0
        ? Math.min(TREK_SAMPLES.length - 1, sample.index + 1)
        : Math.max(0, sample.index - 1);
    const neighbor = TREK_SAMPLES[nIdx];
    const seg = distToSegmentXZ(x, z, sample.x, sample.z, neighbor.x, neighbor.z);
    return sample.y + (neighbor.y - sample.y) * seg.t;
  }

  return null;
}

export function isTrekPositionWalkable(x: number, z: number, refY?: number): boolean {
  const yCheck = typeof refY === 'number' ? refY : 0;

  if (
    yCheck >= 204 &&
    Math.hypot(x - TREK_PLATEAUS.summit.x, z - TREK_PLATEAUS.summit.z) <= TREK_PLATEAUS.summit.radius - 0.5
  ) {
    // Exclude Summit Chorten stone core
    if (Math.hypot(x - TREK_KEY_SPOTS.summitChorten.x, z - TREK_KEY_SPOTS.summitChorten.z) < 1.35) {
      return false;
    }
    return true;
  }

  if (
    yCheck >= 165 &&
    yCheck <= 190 &&
    Math.hypot(x - TREK_PLATEAUS.highCamp.x, z - TREK_PLATEAUS.highCamp.z) <= TREK_PLATEAUS.highCamp.radius - 0.5
  ) {
    // Keep outside High Camp main expedition tent footprint
    if (Math.hypot(x - TREK_KEY_SPOTS.highCampTent.x, z - TREK_KEY_SPOTS.highCampTent.z) < 2.15) {
      return false;
    }
    return true;
  }

  if (yCheck >= 131 && yCheck <= 154) {
    const td = TREK_PLATEAUS.teahouseDeck;
    if (x >= td.minX + 0.3 && x <= td.maxX - 0.3 && z >= td.minZ + 0.3 && z <= td.maxZ - 0.3) {
      return true;
    }
    if (Math.hypot(x - TREK_PLATEAUS.teahouse.x, z - TREK_PLATEAUS.teahouse.z) <= TREK_PLATEAUS.teahouse.radius - 0.5) {
      // Keep out of Teahouse stone building walls centered behind terrace
      const lx = TREK_KEY_SPOTS.teahouseLodge.x;
      const lz = TREK_KEY_SPOTS.teahouseLodge.z;
      if (Math.abs(x - lx) <= 4.8 && z >= lz - 3.5 && z <= lz + 3.2) {
        return false;
      }
      return true;
    }
  }

  if (
    yCheck < 6.0 &&
    Math.hypot(x - TREK_PLATEAUS.trailhead.x, z - TREK_PLATEAUS.trailhead.z) <= TREK_PLATEAUS.trailhead.radius
  ) {
    return true;
  }

  for (const span of TREK_BRIDGE_SPANS) {
    const seg = distToSegmentXZ(x, z, span.start[0], span.start[2], span.end[0], span.end[2]);
    const midY = (span.start[1] + span.end[1]) * 0.5;
    if (seg.dist <= span.width * 0.52 && Math.abs(yCheck - midY) < 9.5) {
      return true;
    }
  }

  const { sample, distXZ } = findNearestTrekSample(x, z, refY);
  const walkHalfW = sample.width * 0.5 + 0.35;
  return distXZ <= walkHalfW && (typeof refY !== 'number' || Math.abs(sample.y - refY) < 8.5);
}

export function getTrekFootstepSurface(x: number, y: number, z: number): TrekSurfaceKind | null {
  if (y < 1.2 && Math.hypot(x - TREK_PLATEAUS.trailhead.x, z - TREK_PLATEAUS.trailhead.z) > 8.5) {
    return null;
  }
  const { sample, distXZ } = findNearestTrekSample(x, z, y);
  if (distXZ <= sample.width + 2.5 || y >= 4.0) {
    const td = TREK_PLATEAUS.teahouseDeck;
    if (y >= 139.5 && y <= 144.5 && z >= td.minZ - 1 && z <= td.maxZ + 0.5 && Math.abs(x - TREK_PLATEAUS.teahouse.x) <= 9) {
      return 'wood';
    }
    return sample.surface;
  }
  return null;
}

function sharpAreteProfile(angle: number, count: number, phase: number): number {
  const wave = Math.abs(Math.sin(angle * count * 0.5 + phase));
  return Math.pow(Math.max(0, 1 - wave), 1.65);
}

function ridgedPeakNoise(x: number, z: number): number {
  const n1 = 1 - Math.abs(Math.sin(x * 0.026 + Math.cos(z * 0.022) * 1.45));
  const n2 = 1 - Math.abs(Math.sin(x * 0.058 - z * 0.049 + 0.85));
  const n3 = 1 - Math.abs(Math.cos(x * 0.125 + z * 0.11 - 0.6));
  const n4 = 1 - Math.abs(Math.sin(x * 0.24 - z * 0.21));
  return Math.pow(n1, 1.45) * 0.48 + Math.pow(n2, 1.35) * 0.28 + n3 * 0.16 + n4 * 0.08;
}

function wrapAngleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/**
 * Analytical mountain heightfield for the visual sculpted Mount Everest (Sagarmatha Trek Peak).
 * Models the iconic asymmetric 3-faced pyramidal summit silhouette (West Ridge, South-West Pillar,
 * South-East Hillary Step Ridge, Western Cwm glacier shelf, Nuptse-style fluted foreground ice wall,
 * and sharp dark foreground rock spur), while carving tight trail ledges and deep bridge gorges.
 */
export function computeSagarmathaPeakVisualHeight(x: number, z: number): number {
  const cx = SAGARMATHA_PEAK_CENTER.x;
  const cz = SAGARMATHA_PEAK_CENTER.z;
  const dx = (x - cx) / SAGARMATHA_PEAK_CENTER.rx;
  const dz = (z - cz) / SAGARMATHA_PEAK_CENTER.rz;
  const radial = Math.hypot(dx, dz);

  // Smooth transition to 0 at valley floor edge so it joins diorama terrain without seams
  const env = 1 - smoothstep(0.84, 1.05, radial);
  if (env <= 0.0005) return 0;

  const angle = Math.atan2(dz, dx);
  // 4 crisp Everest arêtes: South-East Ridge (0.14), South-West Central Pillar (1.62), West Ridge (2.96), North Ridge (-1.45)
  const dSE = wrapAngleDiff(angle, 0.14);
  const dSW = wrapAngleDiff(angle, 1.62);
  const dW = wrapAngleDiff(angle, 2.96);
  const dN = wrapAngleDiff(angle, -1.45);
  const areteCrest = Math.max(
    Math.exp(-dSE * dSE * 5.6),
    Math.exp(-dSW * dSW * 7.2),
    Math.exp(-dW * dW * 5.2),
    Math.exp(-dN * dN * 4.4),
  );
  const subRib = 0.04 * sharpAreteProfile(angle + radial * 0.16, 11, 0.4);

  // Straight-sided 3-faced Everest pyramid tapering cleanly to a sharp pointed apex (zero dome/barrel curve)
  const pyrR = clamp(radial / (0.76 + 0.28 * areteCrest + subRib), 0, 1.25);
  const pyramidCone = Math.pow(Math.max(0, 1 - pyrR), 0.96);

  const rNoise = ridgedPeakNoise(x, z);
  const couloirCut =
    Math.pow(Math.abs(Math.sin(angle * 7.0 + rNoise * 0.85)), 1.45) * smoothstep(0.10, 0.72, radial);
  const strataLedge =
    Math.sin(pyramidCone * 26.0 + dx * 2.4 + rNoise * 1.4) * 2.5 * smoothstep(0.22, 0.88, pyramidCone);

  let h =
    env *
    (pyramidCone * 218.0 +
      rNoise * 11.5 * smoothstep(0.08, 0.56, pyramidCone) -
      couloirCut * 15.5 * smoothstep(0.14, 0.68, pyramidCone) +
      strataLedge);

  // Helper for sharp faceted secondary ridges / horns
  const addRidge = (
    hx: number,
    hz: number,
    rx: number,
    rz: number,
    peakH: number,
    rotPhase: number,
    sharpness = 1.22,
  ) => {
    const hdx = (x - hx) / rx;
    const hdz = (z - hz) / rz;
    const hr = Math.hypot(hdx, hdz);
    if (hr >= 1.04) return 0;
    const hAng = Math.atan2(hdz, hdx);
    const hArete = 0.22 * sharpAreteProfile(hAng, 4, rotPhase);
    const hCore = Math.pow(Math.max(0, 1 - hr / (0.84 + hArete)), sharpness);
    return hCore * peakH + rNoise * 6.5 * smoothstep(0.12, 0.65, hCore);
  };

  // Western Cwm snowy glacier saddle (left-mid shelf) + Lhotse East flank
  const westernCwm = addRidge(cx - 126, cz + 78, 132, 74, 96, 0.35, 1.25);
  const lhotseShoulder = addRidge(cx + 158, cz - 28, 118, 86, 132, 1.15, 1.18);

  // Iconic Nuptse-style fluted snow-and-ice foreground ridge across lower-left
  const nDx = (x - (cx - 128)) / 172;
  const nDz = (z - (cz + 148)) / 60;
  const nR = Math.hypot(nDx, nDz);
  let nuptseFlutedWall = 0;
  if (nR < 1.02) {
    const nBase = Math.pow(Math.max(0, 1 - nR), 1.08) * 102;
    const iceFlutes =
      Math.pow(Math.abs(Math.cos((x - cx) * 0.16 + nDz * 1.8)), 1.35) *
      9.6 *
      smoothstep(0.25, 0.85, 1 - nR);
    nuptseFlutedWall = nBase - iceFlutes + rNoise * 5.2 * (1 - nR);
  }

  // Dramatic dark rocky foreground spur on the right (frames Everest just like Nuptse East / Kala Patthar)
  const eastForePeak = addRidge(cx + 172, cz + 132, 102, 66, 98, 0.85, 1.06);

  h = Math.max(h, env * Math.max(westernCwm, lhotseShoulder, nuptseFlutedWall, eastForePeak));

  // Carve dramatic alpine gorges under Bridge 1, Bridge 2, and Zone 6 Crevasse
  const b1Span = TREK_BRIDGE_SPANS[0];
  const b1 = distToSegmentXZ(x, z, b1Span.start[0], b1Span.start[2], b1Span.end[0], b1Span.end[2]);
  if (b1.dist < 19) {
    const notch = (1 - smoothstep(3, 19, b1.dist)) * Math.sin(b1.t * Math.PI);
    h = Math.min(h, 43.0 + b1.dist * 0.65) - notch * 5.5;
  }
  const b2Span = TREK_BRIDGE_SPANS[1];
  const b2 = distToSegmentXZ(x, z, b2Span.start[0], b2Span.start[2], b2Span.end[0], b2Span.end[2]);
  if (b2.dist < 19) {
    const notch = (1 - smoothstep(3, 19, b2.dist)) * Math.sin(b2.t * Math.PI);
    h = Math.min(h, 64.0 + b2.dist * 0.7) - notch * 6.0;
  }
  const crevSpan = TREK_BRIDGE_SPANS[3];
  const crev = distToSegmentXZ(x, z, crevSpan.start[0], crevSpan.start[2], crevSpan.end[0], crevSpan.end[2]);
  if (crev.dist < 10.5) {
    const slot = (1 - smoothstep(1.4, 9.5, crev.dist)) * Math.sin(crev.t * Math.PI);
    h -= slot * 13.0;
  }

  // Tightly carved trail ledges beneath non-bridge segments so paths sit flush without puffing out the pyramid
  const { sample, distXZ } = findNearestTrekSample(x, z, h);
  const carveOuter = sample.width * 0.56 + 2.4;
  if (!sample.isBridge && distXZ < carveOuter) {
    const trailT = 1 - smoothstep(sample.width * 0.54, carveOuter, distXZ);
    const targetTrailBase = sample.y - 0.14;
    h = h + (targetTrailBase - h) * trailT;
  }

  // Flatten Teahouse Terrace, High Camp Saddle, and razor-compact Summit Apex pad
  const dTea = Math.hypot(x - TREK_PLATEAUS.teahouse.x, z - TREK_PLATEAUS.teahouse.z);
  if (dTea < 12.5) {
    const t = 1 - smoothstep(8.0, 12.5, dTea);
    h = h + (TREK_PLATEAUS.teahouse.y - 0.14 - h) * t;
  }
  const dHigh = Math.hypot(x - TREK_PLATEAUS.highCamp.x, z - TREK_PLATEAUS.highCamp.z);
  if (dHigh < 11.5) {
    const t = 1 - smoothstep(7.2, 11.5, dHigh);
    h = h + (TREK_PLATEAUS.highCamp.y - 0.12 - h) * t;
  }
  const dSum = Math.hypot(x - TREK_PLATEAUS.summit.x, z - TREK_PLATEAUS.summit.z);
  if (dSum < 4.4) {
    const t = 1 - smoothstep(2.6, 4.4, dSum);
    h = h + (TREK_PLATEAUS.summit.y - 0.12 - h) * t;
  }

  // Keep Valley Trailhead apron flat at y=0..0.25
  const dHead = Math.hypot(x - TREK_PLATEAUS.trailhead.x, z - TREK_PLATEAUS.trailhead.z);
  if (dHead < 16) {
    const t = 1 - smoothstep(7.2, 16.0, dHead);
    h = h * (1 - t);
  }

  return Math.max(0, h);
}

export function computeHimalayaTrekAmbience(x: number, y: number, z: number): {
  onMountain: boolean;
  altitudeNorm: number;
  windStrength: number;
  waterfallGain: number;
  zone: TrekZoneMeta | null;
} {
  if (y < 2.0 && !isInsideTrekMountainFootprint(x, z, y)) {
    return { onMountain: false, altitudeNorm: 0, windStrength: 0, waterfallGain: 0, zone: null };
  }
  const { sample, distXZ } = findNearestTrekSample(x, z, y);
  const onMountain = y >= 2.2 || distXZ < 12;
  if (!onMountain) {
    return { onMountain: false, altitudeNorm: 0, windStrength: 0, waterfallGain: 0, zone: null };
  }
  const altitudeNorm = clamp(y / SAGARMATHA_PEAK_CENTER.summitY, 0, 1);
  const windStrength = clamp(0.18 + altitudeNorm * 0.82, 0, 1);
  const dWf = Math.hypot(
    x - TREK_KEY_SPOTS.waterfallCenter.x,
    y - TREK_KEY_SPOTS.waterfallCenter.y,
    z - TREK_KEY_SPOTS.waterfallCenter.z,
  );
  const waterfallGain = clamp(1 - dWf / 38, 0, 1);
  return {
    onMountain: true,
    altitudeNorm,
    windStrength,
    waterfallGain,
    zone: getTrekZoneAtProgress(sample.s, y),
  };
}
