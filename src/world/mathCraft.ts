// Shared deterministic math helpers used by procedural world, texture, and sculpture modules.
// Keeping them in one place guarantees every landmark sees identical noise/random behaviour.

/** Stable 2D hash in [0, 1) used for deterministic procedural variation. */
export function hash2(x: number, y: number, seed = 17): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Alias kept for texture modules that historically called the same hash `hash2d`. */
export function hash2d(x: number, y: number, seed = 41): number {
  return hash2(x, y, seed);
}

/** Small, fast seeded PRNG (Mulberry32) shared by every procedural generator. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a scalar to [0, 1]. */
export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Linear interpolation shared by camera, weather, and world-logic samplers. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Hermite smoothstep shared by terrain, plaza, and atmosphere samplers. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic pseudo-random unit value in [0, 1) from an integer index and salt.
 * Shared by lantern placement, weather particles, and pigeon flock seeding.
 */
export function seededUnit(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
