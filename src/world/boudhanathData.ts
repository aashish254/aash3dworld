export interface BoudhaSeparationMetrics {
  toLumbiniMeters: number;
  toPashupatiMeters: number;
  toJanakiMeters: number;
}

export const BOUDHA_COMPLEX = {
  centerX: -308,
  centerZ: 302,
  halfSize: 66.0, // 132m x 132m precinct: world X [-374..-242], world Z [236..368]
  groundY: 0.25,
  plazaY: 0.35,
  tier1Radius: 23.0,
  tier2Radius: 19.6,
  tier3Radius: 16.8,
  tier1Y: 2.05,
  tier2Y: 3.85,
  tier3Y: 5.65,
  domeRadius: 13.6,
  stairHalfW: 2.05,
  // Northern Tibetan Monastery (Gompa) — shifted 2.2m North for generous entrance promenade
  gompaCenterZ: -45.7,
  gompaHalfX: 11.5,
  gompaMinZ: -53.7,
  gompaMaxZ: -37.7,
  gompaFloorY: 0.55,
  gompaDoorHalfX: 2.15,
  // Ajima (Hariti) Southern Shrine off-axis
  ajimaLocalX: -14.5,
  ajimaLocalZ: 34.5,
} as const;

export const BOUDHA_HIGHLIGHTS = {
  koraWheels: {
    title: '108 Mani Prayer Wheels · Boudhanath Kora',
    subtitle: 'UNESCO World Heritage · Kathmandu, Nepal',
    description:
      'Pilgrims walk clockwise in Kora around Boudhanath’s massive 44m Mandala base, spinning rows of copper-and-brass Mani wheels embossed with "Om Mani Padme Hum" to send compassionate blessings into the Himalayan wind.',
  },
  gompaAltar: {
    title: 'Samtenling Tibetan Gompa & Singing Bowl',
    subtitle: '108 Butter Lamps · Guru Rinpoche & Shakyamuni Altar',
    description:
      'Inside the red-and-gold monastic hall north of the Great Stupa, butter lamps illuminate silk Thangkas and golden statues of Shakyamuni Buddha and Padmasambhava while a giant prayer wheel and bronze singing bowl anchor daily chanting.',
  },
  buddhaEyes: {
    title: 'All-Seeing Wisdom Eyes & Nepali Numeral "१"',
    subtitle: 'Boudhanath Harmika & 13-Step Bodhi Spire',
    description:
      'Looking out toward the four cardinal directions from the gilded Harmika, the serene blue-and-white Wisdom Eyes symbolize the Buddha’s omnipresent awareness above the curly Nepali numeral "१" (Ek), signifying unity of all beings.',
  },
} as const;

export const BOUDHA_INTERACTIVE_SPOTS = {
  gompaBowl: {
    x: BOUDHA_COMPLEX.centerX + 0,
    z: BOUDHA_COMPLEX.centerZ + BOUDHA_COMPLEX.gompaCenterZ - 2.1,
    label: 'Ring Monastery Singing Bowl & Light Butter Lamps',
  },
  gompaWheel: {
    x: BOUDHA_COMPLEX.centerX + 7.6,
    z: BOUDHA_COMPLEX.centerZ + BOUDHA_COMPLEX.gompaCenterZ + 0.5,
    label: 'Spin Giant Monastery Prayer Wheel',
  },
  ajimaShrine: {
    x: BOUDHA_COMPLEX.centerX + BOUDHA_COMPLEX.ajimaLocalX,
    z: BOUDHA_COMPLEX.centerZ + BOUDHA_COMPLEX.ajimaLocalZ + 3.4,
    label: 'Offer Incense at Ajima (Hariti) Shrine',
  },
} as const;

export function getBoudhaSeparationMetrics(
  landmarks: ReadonlyArray<{ id: string; position: { x: number; z: number } }>,
): BoudhaSeparationMetrics {
  const boudha = landmarks.find((l) => l.id === 'boudhanath-stupa') ?? {
    position: { x: BOUDHA_COMPLEX.centerX, z: BOUDHA_COMPLEX.centerZ },
  };
  const distTo = (id: string) => {
    const target = landmarks.find((l) => l.id === id);
    if (!target) return 999;
    return Math.hypot(boudha.position.x - target.position.x, boudha.position.z - target.position.z);
  };
  return {
    toLumbiniMeters: distTo('lumbini-buddha'),
    toPashupatiMeters: distTo('kathmandu-stupa'),
    toJanakiMeters: distTo('janaki-mandir'),
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Signed/boolean membership inside the authentic 3-projection indented Mandala plinth (Medhi).
 */
export function isInsideBoudhaMandalaTier(lx: number, lz: number, outerRadius: number): boolean {
  const ax = Math.abs(lx);
  const az = Math.abs(lz);
  return (
    (ax <= outerRadius && az <= outerRadius * 0.54) ||
    (az <= outerRadius && ax <= outerRadius * 0.54) ||
    (ax <= outerRadius * 0.82 && az <= outerRadius * 0.74) ||
    (az <= outerRadius * 0.82 && ax <= outerRadius * 0.74)
  );
}

/**
 * Distance to the outer indented perimeter edge of a Mandala tier (0 right on edge, >0 outside, <0 inside).
 */
function mandalaTierEdgeMargin(lx: number, lz: number, outerRadius: number): number {
  const ax = Math.abs(lx);
  const az = Math.abs(lz);
  const rectDist = (hx: number, hz: number) => Math.max(ax - hx, az - hz);
  return Math.min(
    rectDist(outerRadius, outerRadius * 0.54),
    rectDist(outerRadius * 0.54, outerRadius),
    rectDist(outerRadius * 0.82, outerRadius * 0.74),
    rectDist(outerRadius * 0.74, outerRadius * 0.82),
  );
}

export function isInBoudhaPrecinct(x: number, z: number, pad = 0): boolean {
  const c = BOUDHA_COMPLEX;
  return (
    Math.abs(x - c.centerX) <= c.halfSize + pad &&
    Math.abs(z - c.centerZ) <= c.halfSize + pad
  );
}

/**
 * Smoothly levels the terrain base inside & around the 132m x 132m Boudhanath Stupa & Kora Plaza.
 */
export function carveBoudhanathGround(x: number, z: number, baseH: number): number {
  const c = BOUDHA_COMPLEX;
  const lx = x - c.centerX;
  const lz = z - c.centerZ;
  const outX = Math.max(0, Math.abs(lx) - (c.halfSize + 10));
  const outZ = Math.max(0, Math.abs(lz) - (c.halfSize + 10));
  const dist = Math.hypot(outX, outZ);
  if (dist >= 26) return baseH;
  const blend = 1 - smoothstep(0, 26, dist);
  return baseH + (c.groundY - baseH) * blend;
}

/**
 * Exact walkable surface elevation inside Boudhanath (Granite Kora Plaza, 4 Cardinal Stairs,
 * 3 Climbable Mandala Terraces, Northern Gompa Ramp & Floor), or null outside precinct.
 */
export function getBoudhanathSurfaceY(x: number, z: number): number | null {
  const c = BOUDHA_COMPLEX;
  const lx = x - c.centerX;
  const lz = z - c.centerZ;

  // Include outer gate approach aprons + 3-step entrance ramps up to +8.25m beyond fence
  if (Math.abs(lx) > c.halfSize + 8.3 || Math.abs(lz) > c.halfSize + 8.3) {
    return null;
  }

  // Outside fence: only South, East, North gate entrance aprons and their 3-step ramps
  if (Math.abs(lx) > c.halfSize || Math.abs(lz) > c.halfSize) {
    const evalApronRamp = (along: number, perpAbs: number, maxPerp: number): number | null => {
      if (perpAbs > maxPerp || along < c.halfSize) return null;
      if (along <= c.halfSize + 6.5) return c.plazaY;
      if (along <= c.halfSize + 8.22) {
        const t = 1 - (along - (c.halfSize + 6.5)) / 1.72;
        return c.groundY + (c.plazaY - c.groundY) * Math.max(0, Math.min(1, t));
      }
      return null;
    };
    return (
      evalApronRamp(lz, Math.abs(lx), 4.6) ??
      evalApronRamp(lx, Math.abs(lz), 4.2) ??
      evalApronRamp(-lz, Math.abs(lx), 4.2)
    );
  }

  // 1. Check Northern Gompa interior & South approach steps
  if (Math.abs(lx) <= c.gompaHalfX && lz >= c.gompaMinZ && lz <= c.gompaMaxZ) {
    return c.gompaFloorY;
  }
  if (Math.abs(lx) <= 2.6 && lz > c.gompaMaxZ && lz <= c.gompaMaxZ + 2.2) {
    const t = 1 - (lz - c.gompaMaxZ) / 2.2;
    return c.plazaY + (c.gompaFloorY - c.plazaY) * t;
  }

  // 2. Check 4 Cardinal Mandala Staircases with generous flat terrace landings between flights & in front of Cardinal Shrines
  const checkStairAxis = (along: number, perpAbs: number): number | null => {
    if (perpAbs > c.stairHalfW) return null;
    if (along >= 23.0 && along <= 26.2) {
      const t = 1 - (along - 23.0) / (26.2 - 23.0);
      return c.plazaY + (c.tier1Y - c.plazaY) * t;
    }
    if (along > 20.66 && along < 23.0) return c.tier1Y;
    if (along >= 18.46 && along <= 20.66) {
      const t = 1 - (along - 18.46) / (20.66 - 18.46);
      return c.tier1Y + (c.tier2Y - c.tier1Y) * t;
    }
    if (along > 17.14 && along < 18.46) return c.tier2Y;
    if (along >= 15.12 && along <= 17.14) {
      const t = 1 - (along - 15.12) / (17.14 - 15.12);
      return c.tier2Y + (c.tier3Y - c.tier2Y) * t;
    }
    if (along >= 14.38 && along < 15.12) return c.tier3Y;
    return null;
  };

  const sSouth = checkStairAxis(lz, Math.abs(lx));
  if (sSouth !== null) return sSouth;
  const sNorth = checkStairAxis(-lz, Math.abs(lx));
  if (sNorth !== null) return sNorth;
  const sEast = checkStairAxis(lx, Math.abs(lz));
  if (sEast !== null) return sEast;
  const sWest = checkStairAxis(-lx, Math.abs(lz));
  if (sWest !== null) return sWest;

  // 3. Mandala Plinth Terraces (Tier 3 highest -> Tier 2 -> Tier 1)
  if (isInsideBoudhaMandalaTier(lx, lz, c.tier3Radius)) return c.tier3Y;
  if (isInsideBoudhaMandalaTier(lx, lz, c.tier2Radius)) return c.tier2Y;
  if (isInsideBoudhaMandalaTier(lx, lz, c.tier1Radius)) return c.tier1Y;

  return c.plazaY;
}

export function isInBoudhaHardSurface(x: number, z: number): boolean {
  return getBoudhanathSurfaceY(x, z) !== null;
}

export function isBoudhanathWalkable(x: number, z: number): boolean {
  const c = BOUDHA_COMPLEX;
  const lx = x - c.centerX;
  const lz = z - c.centerZ;
  if (Math.abs(lx) > c.halfSize + 7.2 || Math.abs(lz) > c.halfSize + 7.2) {
    return true;
  }

  // Outer gate apron curbs & stone bollards
  const checkApronEdges = (along: number, perpAbs: number, curbX: number) => {
    if (along >= c.halfSize + 1.2 && along <= c.halfSize + 6.5 && Math.abs(perpAbs - curbX) <= 0.34) {
      return true;
    }
    if (along >= c.halfSize + 5.8 && along <= c.halfSize + 6.6 && Math.abs(perpAbs - curbX) <= 0.45) {
      return true;
    }
    return false;
  };
  if (
    checkApronEdges(lz, Math.abs(lx), 4.38) ||
    checkApronEdges(lx, Math.abs(lz), 3.98) ||
    checkApronEdges(-lz, Math.abs(lx), 3.98)
  ) {
    return false;
  }
  if (Math.abs(lx) > c.halfSize + 1.0 || Math.abs(lz) > c.halfSize + 1.0) {
    return true;
  }

  // 1. Perimeter Fence walls (leave South, East, North gates cleanly open)
  const onSouthFence = Math.abs(lz - c.halfSize) <= 0.55 && Math.abs(lx) >= 3.85;
  const onNorthFence = Math.abs(lz + c.halfSize) <= 0.55 && Math.abs(lx) >= 3.45;
  const onEastFence = Math.abs(lx - c.halfSize) <= 0.55 && Math.abs(lz) >= 3.45;
  const onWestFence = Math.abs(lx + c.halfSize) <= 0.55;
  if (onSouthFence || onNorthFence || onEastFence || onWestFence) {
    return false;
  }

  // Main Kora Dwar Gatehouse flanking piers, Snow Lions, Prayer Wheel Racks & Heritage Plaque
  if (Math.abs(Math.abs(lx) - 4.45) <= 0.95 && Math.abs(lz - c.halfSize) <= 1.25) return false;
  if (Math.abs(Math.abs(lx) - 3.52) <= 0.68 && Math.abs(lz - (c.halfSize - 2.96)) <= 0.72) return false;
  if (Math.abs(Math.abs(lx) - 6.4) <= 1.85 && Math.abs(lz - (c.halfSize - 1.8)) <= 0.48) return false;
  if (Math.abs(lx - 4.8) <= 0.95 && Math.abs(lz - (c.halfSize - 4.8)) <= 0.55) return false; // Heritage plaque
  // East & North Gate piers
  if (Math.abs(lx - c.halfSize) <= 1.05 && Math.abs(Math.abs(lz) - 3.95) <= 0.95) return false;
  if (Math.abs(lz + c.halfSize) <= 1.05 && Math.abs(Math.abs(lx) - 3.95) <= 0.95) return false;

  // 2. Massive White Stupa Dome (Anda) core
  if (Math.hypot(lx, lz) <= c.domeRadius + 0.35) {
    return false;
  }

  // 3. Cardinal stair cheek balustrades strictly matching each stair flight (leaving Tier 1, Tier 2 & Tier 3 landings open sideways!)
  const checkCheek = (along: number, perpAbs: number) =>
    perpAbs > c.stairHalfW &&
    perpAbs <= c.stairHalfW + 0.62 &&
    ((along >= 23.0 && along <= 26.25) ||
      (along >= 18.26 && along <= 20.66) ||
      (along >= 15.08 && along <= 17.14));
  if (
    checkCheek(lz, Math.abs(lx)) ||
    checkCheek(-lz, Math.abs(lx)) ||
    checkCheek(lx, Math.abs(lz)) ||
    checkCheek(-lx, Math.abs(lz))
  ) {
    return false;
  }

  // 4. Vertical terrace risers / low parapet walls between Tier 1/2/3 except at 4 cardinal stair openings
  const inCardinalStairOpening =
    Math.abs(lx) <= c.stairHalfW || Math.abs(lz) <= c.stairHalfW;
  if (!inCardinalStairOpening) {
    for (const r of [c.tier1Radius, c.tier2Radius, c.tier3Radius]) {
      if (Math.abs(mandalaTierEdgeMargin(lx, lz, r)) <= 0.34) {
        return false;
      }
    }
  }

  // 5. Walkable Northern Tibetan Monastery (Gompa): hollow walls & interior pillars/altar/wheel
  if (Math.abs(lx) <= c.gompaHalfX + 0.45 && lz >= c.gompaMinZ - 0.45 && lz <= c.gompaMaxZ + 0.45) {
    const insideRoom =
      Math.abs(lx) <= c.gompaHalfX - 1.0 && lz >= c.gompaMinZ + 1.0 && lz <= c.gompaMaxZ - 1.0;
    const inFrontDoor = Math.abs(lx) <= c.gompaDoorHalfX && lz >= c.gompaMaxZ - 1.2;
    if (!insideRoom && !inFrontDoor) {
      return false;
    }
    const gz = c.gompaCenterZ;
    // Interior Main Shakyamuni/Padmasambhava Altar & Butter Lamp table at back North wall
    if (Math.abs(lx) <= 4.4 && lz <= gz - 3.3) return false;
    // Giant floor-to-ceiling Prayer Wheel inside East wing
    if (Math.hypot(lx - 7.6, lz - (gz + 0.5)) <= 1.55) return false;
    // Four Red-Lacquer Monastery Hall Columns & Side Cushion Benches
    for (const px of [-4.6, 4.6]) {
      for (const pz of [gz + 3.0, gz - 2.0]) {
        if (Math.hypot(lx - px, lz - pz) <= 0.58) return false;
      }
    }
    if (Math.abs(lx + 8.6) <= 1.25 && lz >= gz - 5.0 && lz <= gz + 5.0) return false;
  }

  // 6. Ajima (Hariti) Southern Pagoda Shrine & Bell Pavilion off-axis (-14.5, +34.5)
  if (
    lx >= c.ajimaLocalX - 2.95 &&
    lx <= c.ajimaLocalX + 3.72 &&
    Math.abs(lz - c.ajimaLocalZ) <= 3.12
  ) {
    return false;
  }

  // 7. Perimeter Kora Houses & Stalls lining diagonal/outer edges (expanded inside ±66m perimeter)
  const houses: Array<[number, number, number, number]> = [
    [-53.0, -28.0, 5.5, 9.0],
    [-53.0, 0.0, 5.5, 9.0],
    [-53.0, 28.0, 5.5, 9.0],
    [-37.0, 54.0, 8.5, 5.0],
    [37.0, 54.0, 8.5, 5.0],
    [53.0, -28.0, 5.5, 9.0],
    [53.0, 28.0, 5.5, 9.0],
    [-39.0, -53.5, 7.5, 5.0],
    [39.0, -53.5, 7.5, 5.0],
  ];
  for (const [hx, hz, hw, hd] of houses) {
    if (Math.abs(lx - hx) <= hw + 0.4 && Math.abs(lz - hz) <= hd + 0.4) {
      return false;
    }
  }

  // Thangka & Singing Bowl merchant stalls along diagonal mid-ring
  const stalls: Array<[number, number]> = [
    [-33.5, 21.5],
    [33.5, 21.5],
    [-33.5, -21.5],
    [33.5, -21.5],
  ];
  for (const [sx, sz] of stalls) {
    const ry = Math.atan2(-sx, -sz);
    const dx = lx - sx;
    const dz = lz - sz;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    const stallLocalX = dx * cosR - dz * sinR;
    const stallLocalZ = dx * sinR + dz * cosR;
    if (Math.abs(stallLocalX) <= 2.34 && Math.abs(stallLocalZ) <= 0.94) return false;
  }

  return true;
}

export const BOUDHA_KORA_WALL_RADIUS = 30.8;
export const BOUDHA_KORA_SLOT_SPACING = 0.56;

/**
 * Generates coordinates & orientation for the 108 Kora brass prayer wheels mounted along
 * the circular stone Kora gallery ring surrounding the Mandala plinth.
 * Wheels are clustered 3-per-bay (0.56m center-to-center) across 9 bays per quadrant at r = 30.8m,
 * leaving a generous 3.5m–4.9m walking corridor around the Mandala plinth and Snow Lions.
 */
export function getBoudha108PrayerWheelPlacements(): Array<{
  localX: number;
  localY: number;
  localZ: number;
  worldX: number;
  worldZ: number;
  yaw: number;
}> {
  const c = BOUDHA_COMPLEX;
  const out: Array<{
    localX: number;
    localY: number;
    localZ: number;
    worldX: number;
    worldZ: number;
    yaw: number;
  }> = [];
  const quadrants = 4;
  const baysPerQuadrant = 9;
  const wheelsPerBay = 3;
  const ringR = BOUDHA_KORA_WALL_RADIUS;
  const arcHalf = Math.PI * 0.25 - 0.14; // keep cardinal avenues widely open
  const baySpan = (arcHalf * 2) / baysPerQuadrant;
  const slotAngStep = BOUDHA_KORA_SLOT_SPACING / ringR;

  for (let b = 0; b < quadrants; b++) {
    const centerAng = Math.PI * 0.25 + b * (Math.PI * 0.5); // NE, NW, SW, SE quadrants
    for (let bay = 0; bay < baysPerQuadrant; bay++) {
      const bayCenter = centerAng - arcHalf + (bay + 0.5) * baySpan;
      for (let slot = 0; slot < wheelsPerBay; slot++) {
        const a = bayCenter + (slot - 1) * slotAngStep;
        const localX = Math.cos(a) * ringR;
        const localZ = Math.sin(a) * ringR;
        out.push({
          localX,
          localY: c.plazaY + 1.08,
          localZ,
          worldX: c.centerX + localX,
          worldZ: c.centerZ + localZ,
          yaw: -a + Math.PI * 0.5,
        });
      }
    }
  }
  return out;
}
