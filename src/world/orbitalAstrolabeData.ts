export type EducationPadId = 'vit' | 'kmss';

export interface EducationPadSpec {
  id: EducationPadId;
  label: string;
  shortLabel: string;
  lx: number;
  lz: number;
  radius: number;
  accentHex: string;
}

export const ORBITAL_ASTROLABE_SPEC = {
  landmarkId: 'orbital-astrolabe',
  centerX: 68.0,
  centerZ: 48.0,
  plazaRadius: 14.0,
  plazaY: 0.25,
  // Center height of rotating astrolabe rings above plaza surface
  ringCenterHeight: 7.5,
  outerRingRadius: 6.5,
  innerRingRadius: 4.2,
  moteCount: 120,
} as const;

export const HARD_LIGHT_BRIDGE_SPEC = {
  minX: 28.5,
  maxX: 54.0,
  centerZ: 48.0,
  halfWidth: 2.35,
  baseY: 0.28,
  archLift: 0.58,
} as const;

export const ORBITAL_ASTROLABE_PADS: ReadonlyArray<EducationPadSpec> = [
  {
    id: 'vit',
    label: 'VIT Vellore · B.Tech CSE',
    shortLabel: 'VIT VELLORE',
    lx: -5.8,
    lz: 5.2,
    radius: 2.05,
    accentHex: '#22d3ee',
  },
  {
    id: 'kmss',
    label: 'KMSS · Higher Secondary +2',
    shortLabel: 'KMSS +2',
    lx: 5.8,
    lz: 5.2,
    radius: 2.05,
    accentHex: '#f5b942',
  },
];

export function isOnHardLightBridge(x: number, z: number): boolean {
  return (
    x >= HARD_LIGHT_BRIDGE_SPEC.minX &&
    x <= HARD_LIGHT_BRIDGE_SPEC.maxX &&
    Math.abs(z - HARD_LIGHT_BRIDGE_SPEC.centerZ) <= HARD_LIGHT_BRIDGE_SPEC.halfWidth
  );
}

export function getHardLightBridgeDeckY(x: number, z: number): number | null {
  if (!isOnHardLightBridge(x, z)) return null;
  const span = HARD_LIGHT_BRIDGE_SPEC.maxX - HARD_LIGHT_BRIDGE_SPEC.minX;
  const t = Math.max(0, Math.min(1, (x - HARD_LIGHT_BRIDGE_SPEC.minX) / span));
  return HARD_LIGHT_BRIDGE_SPEC.baseY + Math.sin(t * Math.PI) * HARD_LIGHT_BRIDGE_SPEC.archLift;
}

export function isInOrbitalAstrolabePlaza(x: number, z: number, pad = 0): boolean {
  const dx = x - ORBITAL_ASTROLABE_SPEC.centerX;
  const dz = z - ORBITAL_ASTROLABE_SPEC.centerZ;
  const r = ORBITAL_ASTROLABE_SPEC.plazaRadius + pad;
  return dx * dx + dz * dz <= r * r;
}

export function isInOrbitalAstrolabeExclusion(x: number, z: number, pad = 2.5): boolean {
  if (isInOrbitalAstrolabePlaza(x, z, pad)) return true;
  if (
    x >= HARD_LIGHT_BRIDGE_SPEC.minX - pad &&
    x <= HARD_LIGHT_BRIDGE_SPEC.maxX + pad &&
    Math.abs(z - HARD_LIGHT_BRIDGE_SPEC.centerZ) <= HARD_LIGHT_BRIDGE_SPEC.halfWidth + pad
  ) {
    return true;
  }
  return false;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function carveOrbitalAstrolabeGround(x: number, z: number, h: number): number {
  let out = h;
  const dx = x - ORBITAL_ASTROLABE_SPEC.centerX;
  const dz = z - ORBITAL_ASTROLABE_SPEC.centerZ;
  const dist = Math.hypot(dx, dz);
  if (dist < ORBITAL_ASTROLABE_SPEC.plazaRadius + 9.0) {
    const blend = 1 - smoothstep(ORBITAL_ASTROLABE_SPEC.plazaRadius, ORBITAL_ASTROLABE_SPEC.plazaRadius + 9.0, dist);
    out = out + (ORBITAL_ASTROLABE_SPEC.plazaY - out) * blend;
  }

  // Smoothly level the West bank bridgehead landing around (28.5, 48)
  const wDx = x - (HARD_LIGHT_BRIDGE_SPEC.minX - 1.5);
  const wDz = z - HARD_LIGHT_BRIDGE_SPEC.centerZ;
  const wDist = Math.hypot(wDx, wDz);
  if (wDist < 9.0) {
    const wBlend = 1 - smoothstep(3.2, 9.0, wDist);
    out = out + (ORBITAL_ASTROLABE_SPEC.plazaY - out) * wBlend;
  }
  return out;
}

export function getOrbitalAstrolabeSurfaceY(x: number, z: number, refY = 0): number | null {
  if (isOnHardLightBridge(x, z) && refY >= -0.18) {
    return getHardLightBridgeDeckY(x, z);
  }
  if (isInOrbitalAstrolabePlaza(x, z, 0.15)) {
    return ORBITAL_ASTROLABE_SPEC.plazaY + 0.04;
  }
  return null;
}

export function isOrbitalAstrolabeWalkable(x: number, z: number, refY = 0): boolean {
  if (isOnHardLightBridge(x, z)) {
    if (refY >= -0.18) {
      // Low edge hard-light rails prevent stepping off mid-span
      if (Math.abs(z - HARD_LIGHT_BRIDGE_SPEC.centerZ) > HARD_LIGHT_BRIDGE_SPEC.halfWidth - 0.22) {
        return false;
      }
      return true;
    }
    return false;
  }
  // Open-air plaza: only the narrow central beam pedestal core (radius 1.15m) is solid
  const dx = x - ORBITAL_ASTROLABE_SPEC.centerX;
  const dz = z - ORBITAL_ASTROLABE_SPEC.centerZ;
  if (dx * dx + dz * dz < 1.15 * 1.15) {
    return false;
  }
  return true;
}

export function getOrbitalAstrolabePadWorldPos(padId: EducationPadId): { x: number; z: number } {
  const pad = ORBITAL_ASTROLABE_PADS.find((p) => p.id === padId) ?? ORBITAL_ASTROLABE_PADS[0];
  return {
    x: ORBITAL_ASTROLABE_SPEC.centerX + pad.lx,
    z: ORBITAL_ASTROLABE_SPEC.centerZ + pad.lz,
  };
}

export function detectOrbitalAstrolabePadAt(
  x: number,
  z: number,
  radiusScale = 1.0,
): EducationPadId | null {
  for (let i = 0; i < ORBITAL_ASTROLABE_PADS.length; i++) {
    const pad = ORBITAL_ASTROLABE_PADS[i];
    const wx = ORBITAL_ASTROLABE_SPEC.centerX + pad.lx;
    const wz = ORBITAL_ASTROLABE_SPEC.centerZ + pad.lz;
    const r = pad.radius * radiusScale;
    const dx = x - wx;
    const dz = z - wz;
    if (dx * dx + dz * dz <= r * r) {
      return pad.id;
    }
  }
  return null;
}
