import * as THREE from 'three';

export interface ModernAsphaltTextureSet {
  asphaltMap: THREE.Texture;
  asphaltNormal: THREE.Texture;
  asphaltRough: THREE.Texture;
  asphaltAo: THREE.Texture;
  curbMap: THREE.Texture;
  curbNormal: THREE.Texture;
  curbRough: THREE.Texture;
  curbAo: THREE.Texture;
  manholeMap: THREE.Texture;
  manholeNormal: THREE.Texture;
  drainMap: THREE.Texture;
  drainNormal: THREE.Texture;
  crosswalkMap: THREE.Texture;
}

export interface RoadHardwareSample {
  centerX: number;
  centerZ: number;
  dirX: number; // unit cross-road vector (+X right)
  dirZ: number;
  tanX: number; // unit along-road vector
  tanY: number;
  tanZ: number;
  deckY: number;
  crownLift: number;
  dist: number; // world meters from chain start
  width: number;
  hasLeftCurb: boolean;
  hasRightCurb: boolean;
  markMask: number; // 0..1 (1 on open road, 0 in intersections/plazas/gates)
  nearPlazaEdge: boolean;
  inPond?: boolean;
  /** Optional exact spline evaluator so manholes & studs have 0.000m chord drift on curves */
  evalCenterAtDist?: (dist: number) => {
    x: number;
    z: number;
    dirX: number;
    dirZ: number;
    tanX: number;
    tanZ: number;
  };
}

export interface RoadStopBarPaint {
  halfW: number;
  /** Normalized cross-road fractions (offset / halfW) for each paint column. */
  cross: number[];
  /** Texture U coordinate for each paint column. */
  u: number[];
  /** Two longitudinal samples (back, front) along the ribbon that the bar conforms to. */
  rows: Array<{ x: number; y: number; z: number; dirX: number; dirZ: number; crownLift: number }>;
}

export interface RoadCrosswalkPlacement {
  x: number;
  z: number;
  y: number;
  tanX: number;
  tanY: number;
  tanZ: number;
  dirX: number;
  dirZ: number;
  width: number;
  crownLift: number;
  withStopBar: boolean;
  stopBar?: RoadStopBarPaint;
}

// Fast deterministic integer hash returning [0, 1)
function hash2i(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Seamless tileable value noise over period P
function tileNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const a = hash2i(ix0, iy0, seed);
  const b = hash2i(ix1, iy0, seed);
  const c = hash2i(ix0, iy1, seed);
  const d = hash2i(ix1, iy1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : v | 0;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 16,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildNormalFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
  wrap = true,
): HTMLCanvasElement | null {
  const c = makeCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x: number, y: number): number => {
    const sx = wrap ? ((x % size) + size) % size : Math.max(0, Math.min(size - 1, x));
    const sy = wrap ? ((y % size) + size) % size : Math.max(0, Math.min(size - 1, y));
    return height[sy * size + sx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      d[idx] = clampByte(((-dx * invLen) * 0.5 + 0.5) * 255);
      d[idx + 1] = clampByte(((-dy * invLen) * 0.5 + 0.5) * 255);
      d[idx + 2] = clampByte((invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function buildGrayscaleCanvas(data: Float32Array, size: number): HTMLCanvasElement | null {
  const c = makeCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const byte = clampByte(data[i] * 255);
    const idx = i * 4;
    d[idx] = byte;
    d[idx + 1] = byte;
    d[idx + 2] = byte;
    d[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Generates ultra-detailed seamless procedural PBR textures for hot-mix black basalt asphalt,
 * dressed precast granite-concrete curbing, cast-iron manholes, slotted storm drains, and crosswalk paint.
 */
export function createModernAsphaltTextures(): ModernAsphaltTextureSet {
  const fallback = new THREE.Texture();
  if (typeof document === 'undefined') {
    return {
      asphaltMap: fallback,
      asphaltNormal: fallback,
      asphaltRough: fallback,
      asphaltAo: fallback,
      curbMap: fallback,
      curbNormal: fallback,
      curbRough: fallback,
      curbAo: fallback,
      manholeMap: fallback,
      manholeNormal: fallback,
      drainMap: fallback,
      drainNormal: fallback,
      crosswalkMap: fallback,
    };
  }

  // ---- 1. Hot-Mix Dense-Graded Basalt Asphalt PBR (768x768 multi-scale mineral aggregate) ----
  const aSize = 768;
  const aHeight = new Float32Array(aSize * aSize);
  const aRough = new Float32Array(aSize * aSize);
  const aAo = new Float32Array(aSize * aSize);
  const aColorCanvas = makeCanvas(aSize, aSize)!;
  const aColorCtx = aColorCanvas.getContext('2d')!;
  const aColorImg = aColorCtx.createImageData(aSize, aSize);
  const ac = aColorImg.data;

  for (let y = 0; y < aSize; y++) {
    const v = y / aSize;
    for (let x = 0; x < aSize; x++) {
      const u = x / aSize;
      const idx = y * aSize + x;

      const macro = tileNoise(u, v, 4, 11);
      const mid = tileNoise(u, v, 14, 23);
      const rollerStreak = tileNoise(u, v * 0.25, 28, 37);
      const coarseChip = tileNoise(u, v, 84, 53);
      const medChip = tileNoise(u, v, 156, 61);
      const fineChip = tileNoise(u, v, 240, 71);
      const pixelGrain = hash2i(x, y, 89);
      const speckSeed = hash2i(x, y, 131);
      const glintSeed = hash2i(x, y, 173);

      const stoneA = Math.pow(coarseChip, 1.28);
      const stoneB = Math.pow(medChip, 1.30);
      const stoneC = Math.pow(fineChip, 1.35);
      const aggHeight =
        0.18 * macro +
        0.14 * mid +
        0.28 * stoneA +
        0.20 * stoneB +
        0.12 * stoneC +
        0.08 * pixelGrain;
      aHeight[idx] = aggHeight;

      // Deep realistic compacted HMA basalt-bitumen (#1b1e23 - #2b3038)
      let lum = 30 + (macro - 0.5) * 9 + (mid - 0.5) * 7 + (rollerStreak - 0.5) * 3.5;
      lum += (stoneA - 0.40) * 12 + (stoneB - 0.39) * 10 + (stoneC - 0.38) * 7 + (pixelGrain - 0.5) * 5;

      let rTint = 0;
      let gTint = 1.0;
      let bTint = 2.6;
      let rough = 0.81 - (stoneA - 0.40) * 0.09 - (stoneB - 0.40) * 0.04 + (0.5 - mid) * 0.05 + (pixelGrain - 0.5) * 0.04;
      let ao = 0.78 + aggHeight * 0.24;

      // Exposed crushed basalt, quartz & warm feldspar chips
      if (speckSeed > 0.978) {
        lum += 13 + (speckSeed - 0.978) * 210;
        rTint += 2.2;
        gTint += 1.9;
        bTint += 1.1;
        rough -= 0.05;
        aHeight[idx] += 0.045;
      } else if (speckSeed > 0.930) {
        lum += 7 + (speckSeed - 0.930) * 85;
        rough -= 0.03;
        aHeight[idx] += 0.028;
      } else if (glintSeed > 0.992) {
        // Rare crisp feldspar / silica crystal micro-glint
        lum += 18;
        rough -= 0.10;
        aHeight[idx] += 0.05;
      } else if (speckSeed < 0.075) {
        // Deep bitumen micro-pores between coarse aggregate
        lum -= 7;
        rough -= 0.04;
        ao -= 0.10;
        aHeight[idx] -= 0.035;
      }

      const tonalWave = tileNoise(u, v, 2, 199);
      lum += (tonalWave - 0.5) * 4.5;
      rough += (0.5 - tonalWave) * 0.04;

      aRough[idx] = Math.max(0.46, Math.min(0.96, rough));
      aAo[idx] = Math.max(0.44, Math.min(1.0, ao));

      const p = idx * 4;
      ac[p] = clampByte(lum + rTint);
      ac[p + 1] = clampByte(lum + gTint);
      ac[p + 2] = clampByte(lum + bTint);
      ac[p + 3] = 255;
    }
  }

  // Paint 3 realistic feathered tar-sealed hairline cracks (organic weathering without harsh tiling lines)
  const drawCrack = (startU: number, startV: number, angle: number, length: number, seed: number) => {
    let cu = startU;
    let cv = startV;
    let dir = angle;
    const steps = Math.floor(length);
    for (let s = 0; s < steps; s++) {
      const wobble = (tileNoise(cu, cv, 16, seed) - 0.5) * 0.24;
      dir += wobble;
      cu = (cu + Math.cos(dir) * 0.0014 + 1) % 1;
      cv = (cv + Math.sin(dir) * 0.0014 + 1) % 1;
      const px = Math.floor(cu * aSize);
      const py = Math.floor(cv * aSize);
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          const dist = Math.hypot(ox, oy);
          if (dist > 2.2) continue;
          const sx = (px + ox + aSize) % aSize;
          const sy = (py + oy + aSize) % aSize;
          const idx = sy * aSize + sx;
          const p = idx * 4;
          const t = 1 - dist / 2.2;
          const tarMask = t * t * (3 - 2 * t);
          ac[p] = clampByte(ac[p] * (1 - tarMask * 0.36) + 15 * tarMask * 0.36);
          ac[p + 1] = clampByte(ac[p + 1] * (1 - tarMask * 0.36) + 16 * tarMask * 0.36);
          ac[p + 2] = clampByte(ac[p + 2] * (1 - tarMask * 0.36) + 19 * tarMask * 0.36);
          aRough[idx] = aRough[idx] * (1 - tarMask * 0.38) + 0.52 * tarMask * 0.38;
          aHeight[idx] -= tarMask * 0.018;
          aAo[idx] *= 1 - tarMask * 0.16;
        }
      }
    }
  };
  drawCrack(0.62, 0.14, 1.38, 155, 211);
  drawCrack(0.08, 0.34, 0.22, 115, 307);
  drawCrack(0.38, 0.72, -0.46, 95, 419);

  aColorCtx.putImageData(aColorImg, 0, 0);
  const asphaltNormalCanvas = buildNormalFromHeight(aHeight, aSize, 1.45, true)!;
  const asphaltRoughCanvas = buildGrayscaleCanvas(aRough, aSize)!;
  const asphaltAoCanvas = buildGrayscaleCanvas(aAo, aSize)!;

  // ---- 2. Dressed Precast Concrete-Granite Curb PBR (512x512 seamless) ----
  const cSize = 512;
  const cHeight = new Float32Array(cSize * cSize);
  const cRough = new Float32Array(cSize * cSize);
  const cAo = new Float32Array(cSize * cSize);
  const cColorCanvas = makeCanvas(cSize, cSize)!;
  const cColorCtx = cColorCanvas.getContext('2d')!;
  const cColorImg = cColorCtx.createImageData(cSize, cSize);
  const cc = cColorImg.data;

  for (let y = 0; y < cSize; y++) {
    const v = y / cSize;
    for (let x = 0; x < cSize; x++) {
      const u = x / cSize;
      const idx = y * cSize + x;

      const macro = tileNoise(u, v, 6, 401);
      const sand = tileNoise(u, v, 56, 419);
      const brush = tileNoise(u * 0.35, v * 3.0, 64, 431);
      const pit = hash2i(x, y, 449);

      const h = 0.28 * macro + 0.38 * sand + 0.22 * brush + 0.12 * pit;
      cHeight[idx] = h;

      // Crisp clean architectural granite-concrete grey (#aeb2b8 - #cbcfd4)
      let lum = 186 + (macro - 0.5) * 20 + (sand - 0.5) * 16 + (brush - 0.5) * 10 + (pit - 0.5) * 12;
      if (pit < 0.038) {
        lum -= 28;
        cHeight[idx] -= 0.14;
      } else if (pit > 0.968) {
        lum += 16;
        cHeight[idx] += 0.05;
      }
      cRough[idx] = Math.max(0.58, Math.min(0.92, 0.77 + (0.5 - sand) * 0.12 + (0.5 - pit) * 0.08));
      cAo[idx] = Math.max(0.62, Math.min(1.0, 0.84 + h * 0.16));

      const p = idx * 4;
      cc[p] = clampByte(lum + 1.5);
      cc[p + 1] = clampByte(lum + 0.8);
      cc[p + 2] = clampByte(lum - 1.2);
      cc[p + 3] = 255;
    }
  }
  cColorCtx.putImageData(cColorImg, 0, 0);
  const curbNormalCanvas = buildNormalFromHeight(cHeight, cSize, 1.35, true)!;
  const curbRoughCanvas = buildGrayscaleCanvas(cRough, cSize)!;
  const curbAoCanvas = buildGrayscaleCanvas(cAo, cSize)!;

  // ---- 3. Cast-Iron Municipal Manhole Cover (256x256 circular relief) ----
  const mSize = 256;
  const mHeight = new Float32Array(mSize * mSize);
  const mColorCanvas = makeCanvas(mSize, mSize)!;
  const mColorCtx = mColorCanvas.getContext('2d')!;
  const mColorImg = mColorCtx.createImageData(mSize, mSize);
  const mc = mColorImg.data;

  for (let y = 0; y < mSize; y++) {
    for (let x = 0; x < mSize; x++) {
      const idx = y * mSize + x;
      const nx = (x / (mSize - 1)) * 2 - 1;
      const ny = (y / (mSize - 1)) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const ang = Math.atan2(ny, nx);
      const wear = hash2i(x, y, 503);

      let relief = 0.35;
      if (r > 0.84) {
        relief = 0.82;
      } else if (r > 0.74) {
        relief = 0.28;
      } else {
        const ringBand = Math.abs(Math.sin(r * Math.PI * 6));
        const radialRib = Math.abs(Math.sin(ang * 12));
        const diamond = Math.max(
          0,
          1 - Math.abs(Math.sin((nx + ny) * 28)) * 0.7 - Math.abs(Math.sin((nx - ny) * 28)) * 0.7,
        );
        relief = 0.34 + 0.36 * Math.max(ringBand > 0.88 ? 0.8 : 0, radialRib > 0.90 ? 0.7 : 0, diamond * 0.75);
      }
      if (r < 0.84 && Math.abs(Math.abs(nx) - 0.56) < 0.055 && Math.abs(ny) < 0.04) {
        relief = 0.10;
      }
      mHeight[idx] = relief;

      const rustSpot = Math.max(0, tileNoise(x / mSize, y / mSize, 8, 521) - 0.62) * 1.6;
      const ironBase = 48 + relief * 42 + (wear - 0.5) * 10;
      const p = idx * 4;
      mc[p] = clampByte(ironBase + rustSpot * 28);
      mc[p + 1] = clampByte(ironBase + rustSpot * 10);
      mc[p + 2] = clampByte(ironBase + 4 - rustSpot * 8);
      mc[p + 3] = 255;
    }
  }
  mColorCtx.putImageData(mColorImg, 0, 0);
  const manholeNormalCanvas = buildNormalFromHeight(mHeight, mSize, 2.5, false)!;

  // ---- 4. Slotted Cast-Iron Gutter Storm Drain Grate (128x256) ----
  const dW = 128;
  const dH = 256;
  const dHeight = new Float32Array(dW * dH);
  const dColorCanvas = makeCanvas(dW, dH)!;
  const dColorCtx = dColorCanvas.getContext('2d')!;
  const dColorImg = dColorCtx.createImageData(dW, dH);
  const dc = dColorImg.data;

  for (let y = 0; y < dH; y++) {
    const v = y / (dH - 1);
    for (let x = 0; x < dW; x++) {
      const u = x / (dW - 1);
      const idx = y * dW + x;
      const border = u < 0.11 || u > 0.89 || v < 0.06 || v > 0.94;
      const spine = Math.abs(u - 0.5) < 0.065;
      const slotWave = Math.sin(v * Math.PI * 16);
      const inSlot = !border && !spine && slotWave > 0.08;
      const h = border ? 0.84 : inSlot ? 0.06 : 0.72;
      dHeight[idx] = h;
      const grain = (hash2i(x, y, 607) - 0.5) * 10;
      const p = idx * 4;
      const lum = inSlot ? 10 : 58 + h * 36 + grain;
      dc[p] = clampByte(lum);
      dc[p + 1] = clampByte(lum + 1);
      dc[p + 2] = clampByte(lum + 3);
      dc[p + 3] = 255;
    }
  }
  dColorCtx.putImageData(dColorImg, 0, 0);

  const dNormCanvas = makeCanvas(dW, dH)!;
  const dNormCtx = dNormCanvas.getContext('2d')!;
  const dNormImg = dNormCtx.createImageData(dW, dH);
  const dn = dNormImg.data;
  for (let y = 0; y < dH; y++) {
    for (let x = 0; x < dW; x++) {
      const l = dHeight[y * dW + Math.max(0, x - 1)];
      const r = dHeight[y * dW + Math.min(dW - 1, x + 1)];
      const t = dHeight[Math.max(0, y - 1) * dW + x];
      const b = dHeight[Math.min(dH - 1, y + 1) * dW + x];
      const dx = (r - l) * 2.4;
      const dy = (b - t) * 2.4;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const p = (y * dW + x) * 4;
      dn[p] = clampByte(((-dx * inv) * 0.5 + 0.5) * 255);
      dn[p + 1] = clampByte(((-dy * inv) * 0.5 + 0.5) * 255);
      dn[p + 2] = clampByte((inv * 0.5 + 0.5) * 255);
      dn[p + 3] = 255;
    }
  }
  dNormCtx.putImageData(dNormImg, 0, 0);

  // ---- 5. Weathered Thermoplastic Crosswalk Bar Paint Texture (256x256, crisp edges + glass beads) ----
  const pSize = 256;
  const pCanvas = makeCanvas(pSize, pSize)!;
  const pCtx = pCanvas.getContext('2d')!;
  const pImg = pCtx.createImageData(pSize, pSize);
  const pd = pImg.data;
  for (let y = 0; y < pSize; y++) {
    const v = y / pSize;
    for (let x = 0; x < pSize; x++) {
      const u = x / pSize;
      const edgeWear = tileNoise(u, v, 18, 701);
      const grain = hash2i(x, y, 719);
      const bead = hash2i(x, y, 733);
      const distEdgeX = Math.min(u, 1 - u);
      const distEdgeY = Math.min(v, 1 - v);
      const edgeDist = Math.min(distEdgeX * 2.0, distEdgeY * 1.4);
      const alpha = edgeDist > 0.045 ? 0.96 - (1 - edgeWear) * 0.08 : Math.max(0, edgeDist / 0.045) * 0.88;
      const val = clampByte(226 + (bead > 0.93 ? 16 : 0) + (grain - 0.5) * 14);
      const p = (y * pSize + x) * 4;
      pd[p] = val;
      pd[p + 1] = clampByte(val - 2);
      pd[p + 2] = clampByte(val - 6);
      pd[p + 3] = clampByte(alpha * 255);
    }
  }
  pCtx.putImageData(pImg, 0, 0);

  const drainMap = new THREE.CanvasTexture(dColorCanvas);
  drainMap.anisotropy = 16;
  drainMap.colorSpace = THREE.SRGBColorSpace;
  drainMap.needsUpdate = true;

  const drainNormal = new THREE.CanvasTexture(dNormCanvas);
  drainNormal.anisotropy = 16;
  drainNormal.colorSpace = THREE.NoColorSpace;
  drainNormal.needsUpdate = true;

  const crosswalkMap = new THREE.CanvasTexture(pCanvas);
  crosswalkMap.anisotropy = 16;
  crosswalkMap.colorSpace = THREE.SRGBColorSpace;
  crosswalkMap.needsUpdate = true;

  return {
    asphaltMap: finalizeTexture(aColorCanvas, true, 1, 1, 16),
    asphaltNormal: finalizeTexture(asphaltNormalCanvas, false, 1, 1, 16),
    asphaltRough: finalizeTexture(asphaltRoughCanvas, false, 1, 1, 16),
    asphaltAo: finalizeTexture(asphaltAoCanvas, false, 1, 1, 16),
    curbMap: finalizeTexture(cColorCanvas, true, 1, 1, 16),
    curbNormal: finalizeTexture(curbNormalCanvas, false, 1, 1, 16),
    curbRough: finalizeTexture(curbRoughCanvas, false, 1, 1, 16),
    curbAo: finalizeTexture(curbAoCanvas, false, 1, 1, 16),
    manholeMap: finalizeTexture(mColorCanvas, true, 1, 1, 16),
    manholeNormal: finalizeTexture(manholeNormalCanvas, false, 1, 1, 16),
    drainMap,
    drainNormal,
    crosswalkMap,
  };
}

/**
 * Photorealistic modern black asphalt shader with:
 * - Constant world-meter concrete gutter pan (0.00m..0.24m inside curb) via `aRoadHalfW`
 * - Constant world-meter off-white shoulder stripe (0.385m..0.505m inside curb) via `aRoadHalfW`
 * - Anti-aliased fwidth golden-amber 2.8m dash / 3.0m gap centerline locked to integer cycles
 * - Dual polished tire-track wear bands, bitumen aging, damp edge satin & saw-cut asphalt seams
 */
export function applyModernAsphaltShader(
  mat: THREE.MeshStandardMaterial,
  mode: 'ribbon' | 'apron',
): void {
  mat.userData.roadMode = mode;
  mat.customProgramCacheKey = () => `modern-black-asphalt-${mode}-v4`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      varying vec3 vAsphWorldPos;
      varying vec2 vAsphUv;
      attribute float aRoadCross;
      varying float vRoadCross;
      ${
        mode === 'ribbon'
          ? `attribute float aRoadDist;
             attribute float aRoadHalfW;
             attribute vec3 aRoadMarkMask;
             varying float vRoadDist;
             varying float vRoadHalfW;
             varying vec3 vRoadMarkMask;`
          : ''
      }
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vAsphWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       vAsphUv = uv;
       vRoadCross = aRoadCross;
       ${
         mode === 'ribbon'
           ? 'vRoadDist = aRoadDist;\n       vRoadHalfW = aRoadHalfW;\n       vRoadMarkMask = aRoadMarkMask;'
           : ''
       }
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      varying vec3 vAsphWorldPos;
      varying vec2 vAsphUv;
      varying float vRoadCross;
      ${
        mode === 'ribbon'
          ? 'varying float vRoadDist;\n      varying float vRoadHalfW;\n      varying vec3 vRoadMarkMask;'
          : ''
      }

      float asphHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float asphNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(asphHash(i), asphHash(i + vec2(1.0, 0.0)), u.x),
          mix(asphHash(i + vec2(0.0, 1.0)), asphHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float asphFbm(vec2 p) {
        float val = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 3; i++) {
          val += amp * asphNoise(p);
          p *= 2.07;
          amp *= 0.5;
        }
        return val;
      }
      ${shader.fragmentShader}
    `
      .replace(
        '#include <color_fragment>',
        mode === 'ribbon'
          ? `#include <color_fragment>
             float asphRoughDelta = 0.0;
             vec3 asphMarkGlow = vec3(0.0);
             {
               vec2 wp = vAsphWorldPos.xz;
               float macroAge = asphFbm(wp * 0.065);
               float midPatch = asphNoise(wp * 0.28 + vec2(3.1, 7.9));
               float fineWear = asphNoise(wp * 2.1 + vec2(11.4, 2.7));
               float paintChatter = asphNoise(wp * 14.0);

               vec3 freshBlack = vec3(0.84, 0.86, 0.90);
               vec3 agedSlate = vec3(1.16, 1.15, 1.12);
               diffuseColor.rgb *= mix(freshBlack, agedSlate, macroAge);

               float absX = abs(vRoadCross);
               float halfW = max(vRoadHalfW, 1.5);
               // Exact inward distance in meters from curb face (0.0 at curb toe -> halfW at centerline)
               float edgeInMeters = (1.0 - absX) * halfW;

               // Dual wheel-track wear polish in both lanes (lane centers ~ +/-0.40)
               float trackInner = exp(-pow((absX - 0.22) / 0.09, 2.0));
               float trackOuter = exp(-pow((absX - 0.56) / 0.09, 2.0));
               float wheelTrack = clamp(trackInner + trackOuter, 0.0, 1.0);
               diffuseColor.rgb *= mix(1.0, 0.84, wheelTrack * 0.72);
               asphRoughDelta -= wheelTrack * 0.16;

               // Faint oil-drip band down the middle of each lane
               float laneCenter = exp(-pow((absX - 0.39) / 0.065, 2.0));
               diffuseColor.rgb *= mix(1.0, 0.89, laneCenter * (0.4 + 0.6 * midPatch));
               asphRoughDelta -= laneCenter * 0.06 * midPatch;

               // Subtle damp low-spot & curb-channel satin sheen
               float dampMask = smoothstep(0.68, 0.88, asphFbm(wp * 0.16 + vec2(41.3, 13.7)));
               float edgeDamp = smoothstep(0.80, 0.97, absX) * 0.35;
               float damp = clamp(dampMask * 0.42 + edgeDamp * midPatch, 0.0, 1.0);
               diffuseColor.rgb *= mix(1.0, 0.84, damp * 0.46);
               asphRoughDelta -= damp * 0.20;

               // ---- Crisp Binary Thermoplastic Road Markings & Gutter Gates (CPU split-vertex boundaries!) ----
               float sideMask = vRoadCross < 0.0
                 ? smoothstep(0.46, 0.54, vRoadMarkMask.x)
                 : smoothstep(0.46, 0.54, vRoadMarkMask.z);
               float centerGate = smoothstep(0.46, 0.54, vRoadMarkMask.y);

               // Constant-width precast concrete gutter pan (0.00m..0.240m inside curb face)
               float edgeMAA = clamp(fwidth(edgeInMeters) * 1.15, 0.004, 0.025);
               float gutterMask = (1.0 - smoothstep(0.240 - edgeMAA, 0.240 + edgeMAA, edgeInMeters)) * sideMask;
               float gutterJoint = smoothstep(0.474, 0.497, abs(fract(vRoadDist / 1.10) - 0.5));
               // Thin dark bitumen/sand seal line where asphalt meets concrete gutter pan
               float sawSeam = exp(-pow((edgeInMeters - 0.242) / 0.014, 2.0)) * sideMask;
               vec3 gutterCol = vec3(0.235, 0.242, 0.250) * mix(0.90, 1.10, fineWear);
               gutterCol *= mix(1.0, 0.56, gutterJoint * 0.78);
               float curbToeAO = 1.0 - smoothstep(0.0, 0.085, edgeInMeters);
               gutterCol *= mix(1.0, 0.46, curbToeAO);
               diffuseColor.rgb = mix(diffuseColor.rgb, gutterCol, gutterMask);
               diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62, sawSeam * 0.65);

               float paintWear = mix(0.92, 1.0, smoothstep(0.18, 0.55, paintChatter)) * (0.96 + 0.04 * fineWear);

               // Constant-width solid off-white shoulder edge line (0.385m..0.505m inward -> crisp 12cm band)
               float edgeLine =
                 smoothstep(0.385 - edgeMAA, 0.385 + edgeMAA, edgeInMeters) *
                 (1.0 - smoothstep(0.505 - edgeMAA, 0.505 + edgeMAA, edgeInMeters));
               float edgeAlpha = edgeLine * sideMask * paintWear;
               vec3 whitePaint = vec3(0.89, 0.88, 0.85);
               diffuseColor.rgb = mix(diffuseColor.rgb, whitePaint, edgeAlpha * 0.97);
               asphRoughDelta -= edgeAlpha * 0.18;
               asphMarkGlow += whitePaint * edgeAlpha * 0.10;

               // Crisp golden-amber traffic centerline (2.8m dash / 3.0m gap -> 5.8m cycle)
               float centerMeters = absX * halfW;
               float centerMAA = clamp(fwidth(centerMeters) * 1.15, 0.004, 0.022);
               float centerStripe = 1.0 - smoothstep(0.062 - centerMAA, 0.062 + centerMAA, centerMeters);
               float cycle = 5.8;
               float dashCoord = mod(vRoadDist, cycle);
               float dAA = clamp(fwidth(vRoadDist) * 1.15, 0.008, 0.032);
               float dashOn =
                 smoothstep(0.0, dAA, dashCoord) *
                 (1.0 - smoothstep(2.8 - dAA, 2.8 + dAA, dashCoord));
               float centerAlpha = centerStripe * dashOn * centerGate * paintWear;
               vec3 yellowPaint = vec3(0.92, 0.67, 0.14);
               diffuseColor.rgb = mix(diffuseColor.rgb, yellowPaint, centerAlpha * 0.97);
               asphRoughDelta -= centerAlpha * 0.20;
               asphMarkGlow += yellowPaint * centerAlpha * 0.12;
             }`
          : `#include <color_fragment>
             float asphRoughDelta = 0.0;
             vec3 asphMarkGlow = vec3(0.0);
             {
               vec2 wp = vAsphWorldPos.xz;
               float macroAge = asphFbm(wp * 0.09);
               float fineWear = asphNoise(wp * 2.2);
               diffuseColor.rgb *= mix(vec3(0.90, 0.92, 0.96), vec3(1.12, 1.10, 1.08), macroAge);
               float rimFade = smoothstep(0.84, 1.0, abs(vRoadCross));
               diffuseColor.rgb *= mix(1.0, 0.78, rimFade * 0.45);
               asphRoughDelta -= (0.10 + 0.08 * fineWear);
             }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(roughnessFactor + asphRoughDelta, 0.34, 0.96);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += asphMarkGlow;`,
      );
  };
}

/**
 * Modern dressed granite-concrete curb shader with 1.10m precast block expansion joints,
 * bullnose top bevel highlight, road-splash grime at curb toe, and natural verge grounding.
 */
export function applyModernCurbShader(mat: THREE.MeshStandardMaterial): void {
  mat.customProgramCacheKey = () => 'modern-concrete-curb-v3';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      varying vec3 vCurbWorldPos;
      varying vec2 vCurbUv;
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `#ifdef USE_INSTANCING
         vCurbWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
       #else
         vCurbWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       #endif
       vCurbUv = uv;
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      varying vec3 vCurbWorldPos;
      varying vec2 vCurbUv;

      float curbHash(float n) {
        return fract(sin(n) * 43758.5453123);
      }

      float curbNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float n = i.x + i.y * 57.0;
        return mix(
          mix(curbHash(n), curbHash(n + 1.0), u.x),
          mix(curbHash(n + 57.0), curbHash(n + 58.0), u.x),
          u.y
        );
      }
      ${shader.fragmentShader}
    `.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       {
         // Precast concrete block expansion joints matched to 1.10m gutter joints (uv.y = dist * 0.25)
         float blockIdx = floor(vCurbUv.y * 3.63636);
         float blockRand = curbHash(blockIdx + 17.3);
         float blockFract = abs(fract(vCurbUv.y * 3.63636) - 0.5);
         float joint = smoothstep(0.474, 0.497, blockFract);
         float weather = curbNoise(vCurbWorldPos.xz * 1.1);

         diffuseColor.rgb *= mix(0.92, 1.07, blockRand);
         diffuseColor.rgb *= mix(0.93, 1.05, weather);
         diffuseColor.rgb *= mix(1.0, 0.40, joint * 0.85);

         // Sunlit chamfer highlight along bullnose curb arris (uv.x ~ 0.22..0.34)
         float bullnose = exp(-pow((vCurbUv.x - 0.27) / 0.08, 2.0));
         diffuseColor.rgb *= (1.0 + bullnose * 0.07);

         // Road-splash grime & dark rubber scuff at inner road-facing curb toe (uv.x -> 0)
         float roadSplash = 1.0 - smoothstep(0.0, 0.20, vCurbUv.x);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.145, 0.15), roadSplash * 0.44);

         // Mossy earth grounding on outer grass verge base (uv.x -> 1)
         float outerGrime = smoothstep(0.78, 1.0, vCurbUv.x);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.26, 0.18), outerGrime * 0.52);
       }`,
    );
  };
}

/**
 * Adds ultra-detailed instanced 3D modern road hardware:
 * - Raised cast-aluminum cat's-eye retroreflective studs (amber centerline + white edges)
 * - Exact spline-centered cast-iron circular manhole covers, beveled iron frames, and asphalt saw-cut collars
 * - Gutter-contained cast-iron storm-drain frames, slotted grates & 3D granite curb-inlet hoods
 * - Weathered thermoplastic zebra crosswalk bars & stop lines strictly inside white edge lines
 * - Explicit exclusion of all studs, manholes, and drains from crosswalk zones
 */
export function buildModernRoadHardware(
  group: THREE.Group,
  textures: ModernAsphaltTextureSet,
  samples: RoadHardwareSample[],
  crosswalks: RoadCrosswalkPlacement[],
): void {
  const dummy = new THREE.Object3D();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const rotMat = new THREE.Matrix4();

  const composeRoadMatrix = (
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    tanX: number,
    tanY: number,
    tanZ: number,
    scaleX = 1,
    scaleY = 1,
    scaleZ = 1,
  ): THREE.Matrix4 => {
    fwd.set(tanX, tanY, tanZ).normalize();
    right.set(dirX, 0, dirZ).normalize();
    up.crossVectors(fwd, right).normalize();
    if (up.y < 0) up.negate();
    right.crossVectors(up, fwd).normalize();
    rotMat.makeBasis(right, up, fwd);
    dummy.position.set(x, y, z);
    dummy.quaternion.setFromRotationMatrix(rotMat);
    dummy.scale.set(scaleX, scaleY, scaleZ);
    dummy.updateMatrix();
    return dummy.matrix.clone();
  };

  const isNearCrosswalk = (px: number, pz: number, radius = 3.6): boolean => {
    for (let k = 0; k < crosswalks.length; k++) {
      const cw = crosswalks[k];
      if (Math.hypot(px - cw.x, pz - cw.z) < radius) return true;
    }
    return false;
  };

  const manholePatchMatrices: THREE.Matrix4[] = [];
  const manholeCollarMatrices: THREE.Matrix4[] = [];
  const manholeMatrices: THREE.Matrix4[] = [];
  const drainFrameMatrices: THREE.Matrix4[] = [];
  const drainMatrices: THREE.Matrix4[] = [];
  const drainHoodMatrices: THREE.Matrix4[] = [];
  const studBodyMatrices: THREE.Matrix4[] = [];
  const amberLensMatrices: THREE.Matrix4[] = [];
  const whiteLensMatrices: THREE.Matrix4[] = [];

  const DASH_CYCLE = 5.8;
  const GAP_CENTER_OFFSET = 4.3; // dead-center of 2.8..5.8 gap between yellow dashes

  const lerpSample = (a: RoadHardwareSample, b: RoadHardwareSample, targetDist: number) => {
    const span = Math.max(1e-5, b.dist - a.dist);
    const t = Math.max(0, Math.min(1, (targetDist - a.dist) / span));
    const exact = a.evalCenterAtDist?.(targetDist);
    const tanX = exact ? exact.tanX : a.tanX + (b.tanX - a.tanX) * t;
    const tanZ = exact ? exact.tanZ : a.tanZ + (b.tanZ - a.tanZ) * t;
    const dirX = exact ? exact.dirX : a.dirX + (b.dirX - a.dirX) * t;
    const dirZ = exact ? exact.dirZ : a.dirZ + (b.dirZ - a.dirZ) * t;
    const tLen = Math.hypot(tanX, tanZ) || 1;
    const dLen = Math.hypot(dirX, dirZ) || 1;
    return {
      centerX: exact ? exact.x : a.centerX + (b.centerX - a.centerX) * t,
      centerZ: exact ? exact.z : a.centerZ + (b.centerZ - a.centerZ) * t,
      dirX: dirX / dLen,
      dirZ: dirZ / dLen,
      tanX: tanX / tLen,
      tanY: a.tanY + (b.tanY - a.tanY) * t,
      tanZ: tanZ / tLen,
      deckY: a.deckY + (b.deckY - a.deckY) * t,
      crownLift: a.crownLift + (b.crownLift - a.crownLift) * t,
      width: a.width,
      markMask: Math.min(a.markMask, b.markMask),
    };
  };

  let prevDist = Infinity;
  let nextDrainDist = 11;
  let chainGapIdx = 0;

  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1];
    const s = samples[i];
    if (s.dist < prev.dist || s.dist < prevDist) {
      prevDist = s.dist;
      nextDrainDist = s.dist + 11 + (i % 7);
      chainGapIdx = 0;
      continue;
    }
    prevDist = s.dist;
    if (s.inPond || prev.inPond) continue;

    // 1. Exact spline-centered manholes & retroreflective cat's-eye studs inside yellow dash gaps
    const startCycle = Math.floor((prev.dist - GAP_CENTER_OFFSET) / DASH_CYCLE) + 1;
    const endCycle = Math.floor((s.dist - GAP_CENTER_OFFSET) / DASH_CYCLE);
    for (let cyc = startCycle; cyc <= endCycle; cyc++) {
      const gapDist = cyc * DASH_CYCLE + GAP_CENTER_OFFSET;
      if (gapDist < prev.dist || gapDist > s.dist || gapDist < 4.5) continue;
      const interp = lerpSample(prev, s, gapDist);
      if (interp.markMask < 0.92) continue;
      if (isNearCrosswalk(interp.centerX, interp.centerZ, 3.6)) continue;

      const hasFullCurbs =
        prev.hasLeftCurb &&
        s.hasLeftCurb &&
        prev.hasRightCurb &&
        s.hasRightCurb;

      const placeManhole = hasFullCurbs && chainGapIdx > 1 && chainGapIdx % 6 === 2;
      if (placeManhole) {
        const crownY = interp.deckY + interp.crownLift;
        manholePatchMatrices.push(
          composeRoadMatrix(
            interp.centerX,
            crownY + 0.001,
            interp.centerZ,
            interp.dirX,
            interp.dirZ,
            interp.tanX,
            interp.tanY,
            interp.tanZ,
          ),
        );
        manholeCollarMatrices.push(
          composeRoadMatrix(
            interp.centerX,
            crownY + 0.004,
            interp.centerZ,
            interp.dirX,
            interp.dirZ,
            interp.tanX,
            interp.tanY,
            interp.tanZ,
          ),
        );
        manholeMatrices.push(
          composeRoadMatrix(
            interp.centerX,
            crownY + 0.007,
            interp.centerZ,
            interp.dirX,
            interp.dirZ,
            interp.tanX,
            interp.tanY,
            interp.tanZ,
          ),
        );
      } else {
        studBodyMatrices.push(
          composeRoadMatrix(
            interp.centerX,
            interp.deckY + interp.crownLift + 0.010,
            interp.centerZ,
            interp.dirX,
            interp.dirZ,
            interp.tanX,
            interp.tanY,
            interp.tanZ,
          ),
        );
        amberLensMatrices.push(
          composeRoadMatrix(
            interp.centerX,
            interp.deckY + interp.crownLift + 0.014,
            interp.centerZ,
            interp.dirX,
            interp.dirZ,
            interp.tanX,
            interp.tanY,
            interp.tanZ,
          ),
        );
      }

      // White shoulder edge cat's-eyes aligned cleanly onto the 0.445m inward edge stripe
      if (chainGapIdx % 2 === 0 && hasFullCurbs) {
        const edgeOff = interp.width * 0.5 - 0.445;
        const absC = edgeOff / Math.max(interp.width * 0.5, 1);
        const edgeLift = interp.crownLift * Math.max(0, 1 - absC * absC);
        for (const side of [-1, 1]) {
          const sx = interp.centerX + interp.dirX * side * edgeOff;
          const sz = interp.centerZ + interp.dirZ * side * edgeOff;
          studBodyMatrices.push(
            composeRoadMatrix(
              sx,
              interp.deckY + edgeLift + 0.010,
              sz,
              interp.dirX,
              interp.dirZ,
              interp.tanX,
              interp.tanY,
              interp.tanZ,
            ),
          );
          whiteLensMatrices.push(
            composeRoadMatrix(
              sx,
              interp.deckY + edgeLift + 0.014,
              sz,
              interp.dirX,
              interp.dirZ,
              interp.tanX,
              interp.tanY,
              interp.tanZ,
            ),
          );
        }
      }
      chainGapIdx++;
    }

    // 2. Slotted cast-iron storm-drain grates + curb-inlet stone hoods strictly inside concrete gutter pan
    const prev2 = i >= 2 && samples[i - 2].dist < prev.dist ? samples[i - 2] : null;
    const next = i + 1 < samples.length && samples[i + 1].dist > s.dist ? samples[i + 1] : null;
    const next2 = next && i + 2 < samples.length && samples[i + 2].dist > next.dist ? samples[i + 2] : null;
    if (
      prev2 &&
      next &&
      next2 &&
      s.dist >= nextDrainDist &&
      s.markMask > 0.90 &&
      next.markMask > 0.90 &&
      !isNearCrosswalk(s.centerX, s.centerZ, 4.2)
    ) {
      const continuousLeft =
        prev2.hasLeftCurb && prev.hasLeftCurb && s.hasLeftCurb && next.hasLeftCurb && next2.hasLeftCurb;
      const continuousRight =
        prev2.hasRightCurb && prev.hasRightCurb && s.hasRightCurb && next.hasRightCurb && next2.hasRightCurb;
      // Gutter spans [0.00..0.240m] from curb face -> drain grate centered at 0.125m inside curb (never touches 0.385m white line!)
      const gutterOffset = s.width * 0.5 - 0.125;
      const hoodOffset = s.width * 0.5 + 0.135;
      let placed = false;
      if (continuousLeft) {
        const dx = s.centerX - s.dirX * gutterOffset;
        const dz = s.centerZ - s.dirZ * gutterOffset;
        drainFrameMatrices.push(
          composeRoadMatrix(dx, s.deckY + 0.002, dz, s.dirX, s.dirZ, s.tanX, s.tanY, s.tanZ),
        );
        drainMatrices.push(
          composeRoadMatrix(dx, s.deckY + 0.005, dz, s.dirX, s.dirZ, s.tanX, s.tanY, s.tanZ),
        );
        const hx = s.centerX - s.dirX * hoodOffset;
        const hz = s.centerZ - s.dirZ * hoodOffset;
        drainHoodMatrices.push(
          composeRoadMatrix(hx, s.deckY + 0.072, hz, s.dirX, s.dirZ, s.tanX, s.tanY, s.tanZ),
        );
        placed = true;
      }
      if (continuousRight) {
        const dx = s.centerX + s.dirX * gutterOffset;
        const dz = s.centerZ + s.dirZ * gutterOffset;
        drainFrameMatrices.push(
          composeRoadMatrix(dx, s.deckY + 0.002, dz, -s.dirX, -s.dirZ, -s.tanX, -s.tanY, -s.tanZ),
        );
        drainMatrices.push(
          composeRoadMatrix(dx, s.deckY + 0.005, dz, -s.dirX, -s.dirZ, -s.tanX, -s.tanY, -s.tanZ),
        );
        const hx = s.centerX + s.dirX * hoodOffset;
        const hz = s.centerZ + s.dirZ * hoodOffset;
        drainHoodMatrices.push(
          composeRoadMatrix(hx, s.deckY + 0.072, hz, -s.dirX, -s.dirZ, -s.tanX, -s.tanY, -s.tanZ),
        );
        placed = true;
      }
      if (placed) {
        nextDrainDist = s.dist + 28 + ((i * 5) % 9);
      }
    }
  }

  // ---- Instantiate Asphalt Saw-Cut Patch Rings, Cast-Iron Frames & Dead-Center Ribbed Covers ----
  if (manholePatchMatrices.length > 0) {
    const patchGeo = new THREE.CylinderGeometry(0.47, 0.48, 0.006, 28);
    const patchMat = new THREE.MeshStandardMaterial({
      color: 0x15171b,
      roughness: 0.62,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const patchIm = new THREE.InstancedMesh(patchGeo, patchMat, manholePatchMatrices.length);
    manholePatchMatrices.forEach((m, idx) => patchIm.setMatrixAt(idx, m));
    patchIm.instanceMatrix.needsUpdate = true;
    patchIm.receiveShadow = true;
    patchIm.userData.nonCollidable = true;
    group.add(patchIm);
  }

  if (manholeCollarMatrices.length > 0) {
    const collarGeo = new THREE.CylinderGeometry(0.405, 0.425, 0.011, 28);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x202328,
      roughness: 0.58,
      metalness: 0.68,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const collarIm = new THREE.InstancedMesh(collarGeo, collarMat, manholeCollarMatrices.length);
    manholeCollarMatrices.forEach((m, idx) => collarIm.setMatrixAt(idx, m));
    collarIm.instanceMatrix.needsUpdate = true;
    collarIm.receiveShadow = true;
    collarIm.userData.nonCollidable = true;
    group.add(collarIm);
  }

  if (manholeMatrices.length > 0) {
    const mhGeo = new THREE.CylinderGeometry(0.35, 0.362, 0.013, 32);
    const mhMat = new THREE.MeshStandardMaterial({
      map: textures.manholeMap,
      normalMap: textures.manholeNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      color: 0xa2a8b0,
      roughness: 0.52,
      metalness: 0.76,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const mhIm = new THREE.InstancedMesh(mhGeo, mhMat, manholeMatrices.length);
    manholeMatrices.forEach((m, idx) => mhIm.setMatrixAt(idx, m));
    mhIm.instanceMatrix.needsUpdate = true;
    mhIm.receiveShadow = true;
    mhIm.userData.nonCollidable = true;
    group.add(mhIm);
  }

  // ---- Instantiate Cast-Iron Gutter Drain Frames, Slotted Grates & Curb-Inlet Granite Hoods ----
  if (drainFrameMatrices.length > 0) {
    const dfGeo = new THREE.BoxGeometry(0.20, 0.009, 0.68);
    const dfMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e23,
      roughness: 0.64,
      metalness: 0.62,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dfIm = new THREE.InstancedMesh(dfGeo, dfMat, drainFrameMatrices.length);
    drainFrameMatrices.forEach((m, idx) => dfIm.setMatrixAt(idx, m));
    dfIm.instanceMatrix.needsUpdate = true;
    dfIm.receiveShadow = true;
    dfIm.userData.nonCollidable = true;
    group.add(dfIm);
  }

  if (drainMatrices.length > 0) {
    const drGeo = new THREE.BoxGeometry(0.17, 0.012, 0.62);
    const drMat = new THREE.MeshStandardMaterial({
      map: textures.drainMap,
      normalMap: textures.drainNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      color: 0xa2a8b0,
      roughness: 0.48,
      metalness: 0.76,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const drIm = new THREE.InstancedMesh(drGeo, drMat, drainMatrices.length);
    drainMatrices.forEach((m, idx) => drIm.setMatrixAt(idx, m));
    drIm.instanceMatrix.needsUpdate = true;
    drIm.receiveShadow = true;
    drIm.userData.nonCollidable = true;
    group.add(drIm);
  }

  if (drainHoodMatrices.length > 0) {
    const hoodGeo = new THREE.BoxGeometry(0.30, 0.032, 0.76);
    const hoodMat = new THREE.MeshStandardMaterial({
      map: textures.curbMap,
      normalMap: textures.curbNormal,
      roughnessMap: textures.curbRough,
      color: 0xc2c5ca,
      roughness: 0.85,
      metalness: 0.04,
    });
    const hoodIm = new THREE.InstancedMesh(hoodGeo, hoodMat, drainHoodMatrices.length);
    drainHoodMatrices.forEach((m, idx) => hoodIm.setMatrixAt(idx, m));
    hoodIm.instanceMatrix.needsUpdate = true;
    hoodIm.castShadow = true;
    hoodIm.receiveShadow = true;
    hoodIm.userData.nonCollidable = true;
    group.add(hoodIm);
  }

  // ---- Instantiate Cat's-Eye Cast-Aluminum Stud Housings + Retroreflective Lenses ----
  if (studBodyMatrices.length > 0) {
    const bodyGeo = new THREE.BoxGeometry(0.11, 0.022, 0.095);
    const bodyPos = bodyGeo.attributes.position;
    for (let vi = 0; vi < bodyPos.count; vi++) {
      if (bodyPos.getY(vi) > 0) {
        bodyPos.setX(vi, bodyPos.getX(vi) * 0.76);
        bodyPos.setZ(vi, bodyPos.getZ(vi) * 0.68);
      }
    }
    bodyGeo.computeVertexNormals();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x62676f,
      roughness: 0.36,
      metalness: 0.85,
    });
    const bodyIm = new THREE.InstancedMesh(bodyGeo, bodyMat, studBodyMatrices.length);
    studBodyMatrices.forEach((m, idx) => bodyIm.setMatrixAt(idx, m));
    bodyIm.instanceMatrix.needsUpdate = true;
    bodyIm.userData.nonCollidable = true;
    group.add(bodyIm);
  }

  if (amberLensMatrices.length > 0) {
    const lensGeo = new THREE.BoxGeometry(0.068, 0.011, 0.074);
    const amberMat = new THREE.MeshStandardMaterial({
      color: 0xffb830,
      emissive: new THREE.Color(0xff9d1a),
      emissiveIntensity: 1.15,
      roughness: 0.16,
      metalness: 0.12,
    });
    const amberIm = new THREE.InstancedMesh(lensGeo, amberMat, amberLensMatrices.length);
    amberLensMatrices.forEach((m, idx) => amberIm.setMatrixAt(idx, m));
    amberIm.instanceMatrix.needsUpdate = true;
    amberIm.userData.nonCollidable = true;
    group.add(amberIm);
  }

  if (whiteLensMatrices.length > 0) {
    const lensGeo = new THREE.BoxGeometry(0.066, 0.011, 0.074);
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      emissive: new THREE.Color(0xdbe8ff),
      emissiveIntensity: 0.92,
      roughness: 0.16,
      metalness: 0.12,
    });
    const whiteIm = new THREE.InstancedMesh(lensGeo, whiteMat, whiteLensMatrices.length);
    whiteLensMatrices.forEach((m, idx) => whiteIm.setMatrixAt(idx, m));
    whiteIm.instanceMatrix.needsUpdate = true;
    whiteIm.userData.nonCollidable = true;
    group.add(whiteIm);
  }

  // ---- Instantiate Zebra Crosswalk Bars & Conforming Transverse Stop Lines ----
  const zebraMatrices: THREE.Matrix4[] = [];
  const stopPos: number[] = [];
  const stopUv: number[] = [];
  const stopNorm: number[] = [];
  const stopIdx: number[] = [];

  for (const cw of crosswalks) {
    const barCount = 8;
    // Keep all 8 zebra bars strictly inside the 0.505m white edge lines on both sides
    const usableW = Math.max(2.0, cw.width - 1.56);
    for (let b = 0; b < barCount; b++) {
      const frac = barCount > 1 ? b / (barCount - 1) - 0.5 : 0;
      const offset = frac * usableW;
      const crownFrac = Math.abs(offset) / (cw.width * 0.5);
      const lift = cw.crownLift * Math.max(0, 1 - crownFrac * crownFrac);
      zebraMatrices.push(
        composeRoadMatrix(
          cw.x + cw.dirX * offset,
          cw.y + lift + 0.008,
          cw.z + cw.dirZ * offset,
          cw.dirX,
          cw.dirZ,
          cw.tanX,
          cw.tanY,
          cw.tanZ,
        ),
      );
    }
    if (cw.withStopBar && cw.stopBar) {
      // Stop bar is a small grid that follows the exact ribbon surface (slope + crown),
      // so it never sinks under the asphalt or gets clipped diagonally by a ring edge.
      const sb = cw.stopBar;
      const cols = sb.cross.length;
      const base = stopPos.length / 3;
      for (let r = 0; r < sb.rows.length; r++) {
        const row = sb.rows[r];
        for (let c = 0; c < cols; c++) {
          const cf = sb.cross[c];
          const off = cf * sb.halfW;
          const y = row.y + row.crownLift * Math.max(0, 1 - cf * cf) + 0.008;
          stopPos.push(row.x + row.dirX * off, y, row.z + row.dirZ * off);
          stopUv.push(sb.u[c], r === 0 ? 0 : 1);
          stopNorm.push(0, 1, 0);
        }
      }
      for (let c = 0; c < cols - 1; c++) {
        const a = base + c;
        const b = base + c + 1;
        const d = base + cols + c;
        const e = base + cols + c + 1;
        stopIdx.push(a, b, d, b, e, d);
      }
    }
  }

  const paintMat = new THREE.MeshStandardMaterial({
    map: textures.crosswalkMap,
    color: 0xe6e4de,
    emissive: new THREE.Color(0xc8c5bc),
    emissiveIntensity: 0.08,
    roughness: 0.68,
    metalness: 0.02,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  if (zebraMatrices.length > 0) {
    const zebraGeo = new THREE.PlaneGeometry(0.26, 1.76);
    zebraGeo.rotateX(-Math.PI / 2);
    const zebraIm = new THREE.InstancedMesh(zebraGeo, paintMat, zebraMatrices.length);
    zebraMatrices.forEach((m, idx) => zebraIm.setMatrixAt(idx, m));
    zebraIm.instanceMatrix.needsUpdate = true;
    zebraIm.receiveShadow = true;
    zebraIm.userData.nonCollidable = true;
    group.add(zebraIm);
  }

  if (stopIdx.length > 0) {
    const stopGeo = new THREE.BufferGeometry();
    stopGeo.setAttribute('position', new THREE.Float32BufferAttribute(stopPos, 3));
    stopGeo.setAttribute('normal', new THREE.Float32BufferAttribute(stopNorm, 3));
    stopGeo.setAttribute('uv', new THREE.Float32BufferAttribute(stopUv, 2));
    stopGeo.setIndex(stopIdx);
    const stopMesh = new THREE.Mesh(stopGeo, paintMat);
    stopMesh.receiveShadow = true;
    stopMesh.userData.nonCollidable = true;
    group.add(stopMesh);
  }
}
