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
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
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
 * Generates high-resolution seamless procedural PBR textures for modern black asphalt roads,
 * precast concrete curbs, cast-iron manholes, slotted storm drains, and weathered crosswalk paint.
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

  // ---- 1. Modern Black Asphalt PBR (512x512 seamless hot-mix basalt aggregate, zero harsh edges) ----
  const aSize = 512;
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
      const mid = tileNoise(u, v, 12, 23);
      const rollerStreak = tileNoise(u, v * 0.25, 24, 37);
      const coarseChip = tileNoise(u, v, 64, 53);
      const fineChip = tileNoise(u, v, 128, 71);
      const pixelGrain = hash2i(x, y, 89);
      const speckSeed = hash2i(x, y, 131);

      const stoneA = Math.pow(coarseChip, 1.24);
      const stoneB = Math.pow(fineChip, 1.30);
      const aggHeight = 0.22 * macro + 0.16 * mid + 0.30 * stoneA + 0.22 * stoneB + 0.10 * pixelGrain;
      aHeight[idx] = aggHeight;

      // Rich compacted HMA charcoal-black asphalt (#1d2025 - #2a2e34)
      let lum = 31 + (macro - 0.5) * 9 + (mid - 0.5) * 7 + (rollerStreak - 0.5) * 3.5;
      lum += (stoneA - 0.40) * 11 + (stoneB - 0.38) * 9 + (pixelGrain - 0.5) * 6;

      let rTint = 0;
      let gTint = 1;
      let bTint = 2.5;
      let rough = 0.80 - (stoneA - 0.40) * 0.08 + (0.5 - mid) * 0.05 + (pixelGrain - 0.5) * 0.04;
      let ao = 0.80 + aggHeight * 0.22;

      if (speckSeed > 0.974) {
        lum += 11 + (speckSeed - 0.974) * 190;
        rTint += 1.5;
        gTint += 1.5;
        bTint += 1;
        rough -= 0.04;
        aHeight[idx] += 0.035;
      } else if (speckSeed > 0.922) {
        lum += 6 + (speckSeed - 0.922) * 75;
        rough -= 0.025;
        aHeight[idx] += 0.025;
      } else if (speckSeed < 0.07) {
        lum -= 6;
        rough -= 0.04;
        ao -= 0.08;
        aHeight[idx] -= 0.03;
      }

      // Smooth organic aggregate tonal undulation (zero rectangular/wireframe patch seams)
      const tonalWave = tileNoise(u, v, 2, 199);
      lum += (tonalWave - 0.5) * 5;
      rough += (0.5 - tonalWave) * 0.04;

      aRough[idx] = Math.max(0.48, Math.min(0.95, rough));
      aAo[idx] = Math.max(0.48, Math.min(1.0, ao));

      const p = idx * 4;
      ac[p] = clampByte(lum + rTint);
      ac[p + 1] = clampByte(lum + gTint);
      ac[p + 2] = clampByte(lum + bTint);
      ac[p + 3] = 255;
    }
  }

  // Paint 2 ultra-subtle feathered hairline cracks (zero harsh normal step rings!)
  const drawCrack = (startU: number, startV: number, angle: number, length: number, seed: number) => {
    let cu = startU;
    let cv = startV;
    let dir = angle;
    const steps = Math.floor(length);
    for (let s = 0; s < steps; s++) {
      const wobble = (tileNoise(cu, cv, 14, seed) - 0.5) * 0.22;
      dir += wobble;
      cu = (cu + Math.cos(dir) * 0.0020 + 1) % 1;
      cv = (cv + Math.sin(dir) * 0.0020 + 1) % 1;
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
          ac[p] = clampByte(ac[p] * (1 - tarMask * 0.34) + 17 * tarMask * 0.34);
          ac[p + 1] = clampByte(ac[p + 1] * (1 - tarMask * 0.34) + 18 * tarMask * 0.34);
          ac[p + 2] = clampByte(ac[p + 2] * (1 - tarMask * 0.34) + 21 * tarMask * 0.34);
          aRough[idx] = aRough[idx] * (1 - tarMask * 0.35) + 0.56 * tarMask * 0.35;
          aHeight[idx] -= tarMask * 0.014;
          aAo[idx] *= 1 - tarMask * 0.14;
        }
      }
    }
  };
  drawCrack(0.62, 0.14, 1.38, 110, 211);
  drawCrack(0.08, 0.34, 0.22, 80, 307);

  aColorCtx.putImageData(aColorImg, 0, 0);
  const asphaltNormalCanvas = buildNormalFromHeight(aHeight, aSize, 1.25, true)!;
  const asphaltRoughCanvas = buildGrayscaleCanvas(aRough, aSize)!;
  const asphaltAoCanvas = buildGrayscaleCanvas(aAo, aSize)!;

  // ---- 2. Modern Precast Concrete Curb PBR (256x256 seamless) ----
  const cSize = 256;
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
      const m = tileNoise(u, v, 6, 501);
      const f = tileNoise(u, v, 24, 521);
      const grain = hash2i(x, y, 547);
      const streak = tileNoise(u, v * 0.5, 16, 577);

      let lum = 158 + (m - 0.5) * 24 + (f - 0.5) * 15 + (grain - 0.5) * 12;
      lum -= (streak - 0.45) * 18;

      let h = 0.5 + (m - 0.5) * 0.24 + (f - 0.5) * 0.16 + (grain - 0.5) * 0.10;
      let ao = 0.89 + (f - 0.5) * 0.16;
      let rough = 0.82 + (grain - 0.5) * 0.12;

      if (hash2i(x, y, 613) > 0.986) {
        lum -= 38;
        h -= 0.30;
        ao -= 0.30;
        rough = 0.94;
      }

      cHeight[idx] = h;
      cRough[idx] = Math.max(0.45, Math.min(0.98, rough));
      cAo[idx] = Math.max(0.35, Math.min(1.0, ao));
      const p = idx * 4;
      cc[p] = clampByte(lum - 2);
      cc[p + 1] = clampByte(lum);
      cc[p + 2] = clampByte(lum + 3);
      cc[p + 3] = 255;
    }
  }
  cColorCtx.putImageData(cColorImg, 0, 0);
  const curbNormalCanvas = buildNormalFromHeight(cHeight, cSize, 1.85, true)!;
  const curbRoughCanvas = buildGrayscaleCanvas(cRough, cSize)!;
  const curbAoCanvas = buildGrayscaleCanvas(cAo, cSize)!;

  // ---- 3. High-Detail Cast-Iron Municipal Manhole Cover (512x512 full-bleed circular cap) ----
  const mSize = 512;
  const mHeight = new Float32Array(mSize * mSize);
  const mColorCanvas = makeCanvas(mSize, mSize)!;
  const mCtx = mColorCanvas.getContext('2d')!;
  mCtx.fillStyle = '#26292e';
  mCtx.fillRect(0, 0, mSize, mSize);

  const cx = mSize / 2;
  const cy = mSize / 2;

  // Full-bleed cast-iron seat rim (CylinderGeometry top-cap UVs span radius 256)
  mCtx.beginPath();
  mCtx.arc(cx, cy, 248, 0, Math.PI * 2);
  mCtx.fillStyle = '#2a2d33';
  mCtx.fill();

  // Outer seating groove & subtle road-dust/oxidized iron ring
  mCtx.beginPath();
  mCtx.arc(cx, cy, 240, 0, Math.PI * 2);
  mCtx.strokeStyle = '#181a1e';
  mCtx.lineWidth = 10;
  mCtx.stroke();

  mCtx.beginPath();
  mCtx.arc(cx, cy, 224, 0, Math.PI * 2);
  mCtx.strokeStyle = '#484d55';
  mCtx.lineWidth = 14;
  mCtx.stroke();

  mCtx.beginPath();
  mCtx.arc(cx, cy, 212, 0, Math.PI * 2);
  mCtx.strokeStyle = 'rgba(116, 86, 62, 0.32)';
  mCtx.lineWidth = 6;
  mCtx.stroke();

  // Concentric ribbed rings
  for (const r of [188, 146, 100, 56]) {
    mCtx.beginPath();
    mCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mCtx.strokeStyle = '#4c5159';
    mCtx.lineWidth = 7;
    mCtx.stroke();
  }

  // Radial stiffening ribs + staggered diamond anti-slip lugs
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    mCtx.save();
    mCtx.translate(cx, cy);
    mCtx.rotate(a);
    mCtx.fillStyle = i % 2 === 0 ? '#555b64' : '#40454d';
    mCtx.fillRect(106, -5, 34, 10);
    mCtx.fillRect(152, -5.5, 30, 11);
    if (i % 2 === 0) {
      mCtx.fillRect(62, -4, 32, 8);
    }
    mCtx.restore();
  }

  // Cross-hatch waffle anti-slip medallion center
  mCtx.save();
  mCtx.beginPath();
  mCtx.arc(cx, cy, 52, 0, Math.PI * 2);
  mCtx.clip();
  mCtx.fillStyle = '#2c3037';
  mCtx.fillRect(cx - 56, cy - 56, 112, 112);
  mCtx.strokeStyle = '#585e67';
  mCtx.lineWidth = 5;
  for (let g = -48; g <= 48; g += 16) {
    mCtx.beginPath();
    mCtx.moveTo(cx + g, cy - 56);
    mCtx.lineTo(cx + g, cy + 56);
    mCtx.stroke();
    mCtx.beginPath();
    mCtx.moveTo(cx - 56, cy + g);
    mCtx.lineTo(cx + 56, cy + g);
    mCtx.stroke();
  }
  mCtx.restore();

  // Twin recessed lifting key slots + hinge boss
  mCtx.fillStyle = '#0c0d10';
  mCtx.fillRect(cx - 178, cy - 9, 26, 18);
  mCtx.fillRect(cx + 152, cy - 9, 26, 18);
  mCtx.fillStyle = '#525760';
  mCtx.fillRect(cx - 18, cy - 234, 36, 16);

  const mImgData = mCtx.getImageData(0, 0, mSize, mSize).data;
  for (let i = 0; i < mSize * mSize; i++) {
    mHeight[i] = mImgData[i * 4] / 255;
  }
  const manholeNormalCanvas = buildNormalFromHeight(mHeight, mSize, 3.0, false)!;

  // ---- 4. Heavy-Duty Slotted Roadside Storm-Drain Grate (512x256) ----
  const dw = 512;
  const dh = 256;
  const dCanvas = makeCanvas(dw, dh)!;
  const dCtx = dCanvas.getContext('2d')!;
  dCtx.fillStyle = '#0b0c0e';
  dCtx.fillRect(0, 0, dw, dh);
  // Heavy ductile-iron outer perimeter flange
  dCtx.strokeStyle = '#3f444c';
  dCtx.lineWidth = 24;
  dCtx.strokeRect(12, 12, dw - 24, dh - 24);
  // Center longitudinal load rib
  dCtx.fillStyle = '#444951';
  dCtx.fillRect(18, dh / 2 - 12, dw - 36, 24);
  // Heavy transverse slotted bars with subtle gutter oxide patina
  for (let x = 36; x < dw - 36; x += 40) {
    dCtx.fillStyle = '#4e545d';
    dCtx.fillRect(x, 22, 17, dh - 44);
    dCtx.fillStyle = 'rgba(130, 102, 72, 0.24)';
    dCtx.fillRect(x + 17, 22, 3, dh - 44);
  }
  const dNormalCanvas = makeCanvas(dw, dh)!;
  const dnCtx = dNormalCanvas.getContext('2d')!;
  const dImg = dCtx.getImageData(0, 0, dw, dh).data;
  const dOut = dnCtx.createImageData(dw, dh);
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const hL = dImg[(y * dw + Math.max(0, x - 1)) * 4] / 255;
      const hR = dImg[(y * dw + Math.min(dw - 1, x + 1)) * 4] / 255;
      const hU = dImg[(Math.max(0, y - 1) * dw + x) * 4] / 255;
      const hD = dImg[(Math.min(dh - 1, y + 1) * dw + x) * 4] / 255;
      const dx = (hR - hL) * 4.0;
      const dy = (hD - hU) * 4.0;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const p = (y * dw + x) * 4;
      dOut.data[p] = clampByte(((-dx * inv) * 0.5 + 0.5) * 255);
      dOut.data[p + 1] = clampByte(((-dy * inv) * 0.5 + 0.5) * 255);
      dOut.data[p + 2] = clampByte((inv * 0.5 + 0.5) * 255);
      dOut.data[p + 3] = 255;
    }
  }
  dnCtx.putImageData(dOut, 0, 0);

  // ---- 5. Weathered Thermoplastic Crosswalk Paint Texture (128x128) ----
  const cwSize = 128;
  const cwCanvas = makeCanvas(cwSize, cwSize)!;
  const cwCtx = cwCanvas.getContext('2d')!;
  const cwImg = cwCtx.createImageData(cwSize, cwSize);
  for (let y = 0; y < cwSize; y++) {
    const v = y / cwSize;
    for (let x = 0; x < cwSize; x++) {
      const u = x / cwSize;
      const n1 = tileNoise(u, v, 8, 901);
      const n2 = tileNoise(u, v, 24, 929);
      const chip = hash2i(x, y, 977);
      const edgeFade = Math.min(u, 1 - u) < 0.04 || Math.min(v, 1 - v) < 0.03 ? 0.72 : 1.0;
      let paintLum = 228 + (n1 - 0.5) * 18 + (n2 - 0.5) * 14;
      let alpha = 248 * edgeFade;
      if (chip > 0.94 || (n1 < 0.28 && n2 < 0.38)) {
        paintLum -= 88;
        alpha = 185;
      }
      const p = (y * cwSize + x) * 4;
      cwImg.data[p] = clampByte(paintLum);
      cwImg.data[p + 1] = clampByte(paintLum - 2);
      cwImg.data[p + 2] = clampByte(paintLum - 8);
      cwImg.data[p + 3] = clampByte(alpha);
    }
  }
  cwCtx.putImageData(cwImg, 0, 0);

  const drainMap = new THREE.CanvasTexture(dCanvas);
  drainMap.colorSpace = THREE.SRGBColorSpace;
  drainMap.anisotropy = 8;
  const drainNormal = new THREE.CanvasTexture(dNormalCanvas);
  drainNormal.colorSpace = THREE.NoColorSpace;
  drainNormal.anisotropy = 8;

  const crosswalkMap = new THREE.CanvasTexture(cwCanvas);
  crosswalkMap.colorSpace = THREE.SRGBColorSpace;
  crosswalkMap.anisotropy = 8;

  return {
    asphaltMap: finalizeTexture(aColorCanvas, true, 1, 1),
    asphaltNormal: finalizeTexture(asphaltNormalCanvas, false, 1, 1),
    asphaltRough: finalizeTexture(asphaltRoughCanvas, false, 1, 1),
    asphaltAo: finalizeTexture(asphaltAoCanvas, false, 1, 1),
    curbMap: finalizeTexture(cColorCanvas, true, 1, 1),
    curbNormal: finalizeTexture(curbNormalCanvas, false, 1, 1),
    curbRough: finalizeTexture(curbRoughCanvas, false, 1, 1),
    curbAo: finalizeTexture(curbAoCanvas, false, 1, 1),
    manholeMap: finalizeTexture(mColorCanvas, true, 1, 1),
    manholeNormal: finalizeTexture(manholeNormalCanvas, false, 1, 1),
    drainMap,
    drainNormal,
    crosswalkMap,
  };
}

/**
 * Photorealistic modern black asphalt shader with:
 * - World-space macro bitumen aging (eliminates visible tiling)
 * - Dual polished tire-track wear bands (darker + smoother specular sheen)
 * - Faint center oil-drip darkening & subtle rain-damp sheen
 * - Realistic precast concrete gutter drainage channel along curb toe
 * - Anti-aliased thermoplastic dashed amber centerline & solid white edge shoulder lines
 *   positioned cleanly inside the gutter pan so drains never clip the white stripe
 */
export function applyModernAsphaltShader(
  mat: THREE.MeshStandardMaterial,
  mode: 'ribbon' | 'apron',
): void {
  mat.customProgramCacheKey = () => `modern-black-asphalt-${mode}-v3`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      varying vec3 vAsphWorldPos;
      varying vec2 vAsphUv;
      attribute float aRoadCross;
      varying float vRoadCross;
      ${
        mode === 'ribbon'
          ? `attribute float aRoadDist;
             attribute vec3 aRoadMarkMask;
             varying float vRoadDist;
             varying vec3 vRoadMarkMask;`
          : ''
      }
      ${shader.vertexShader}
    `.replace(
      '#include <project_vertex>',
      `vAsphWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
       vAsphUv = uv;
       vRoadCross = aRoadCross;
       ${mode === 'ribbon' ? 'vRoadDist = aRoadDist;\n       vRoadMarkMask = aRoadMarkMask;' : ''}
       #include <project_vertex>`,
    );

    shader.fragmentShader = `
      varying vec3 vAsphWorldPos;
      varying vec2 vAsphUv;
      varying float vRoadCross;
      ${mode === 'ribbon' ? 'varying float vRoadDist;\n      varying vec3 vRoadMarkMask;' : ''}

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

               // Dual wheel-track wear polish in both lanes (lane centers ~ +/-0.40)
               float trackInner = exp(-pow((absX - 0.22) / 0.09, 2.0));
               float trackOuter = exp(-pow((absX - 0.56) / 0.09, 2.0));
               float wheelTrack = clamp(trackInner + trackOuter, 0.0, 1.0);
               diffuseColor.rgb *= mix(1.0, 0.84, wheelTrack * 0.72);
               asphRoughDelta -= wheelTrack * 0.16;

               // Faint oil-drip band right down the middle of each lane
               float laneCenter = exp(-pow((absX - 0.39) / 0.065, 2.0));
               diffuseColor.rgb *= mix(1.0, 0.89, laneCenter * (0.4 + 0.6 * midPatch));
               asphRoughDelta -= laneCenter * 0.06 * midPatch;

               // Subtle damp low-spot satin sheen
               float dampMask = smoothstep(0.68, 0.88, asphFbm(wp * 0.16 + vec2(41.3, 13.7)));
               float edgeDamp = smoothstep(0.80, 0.97, absX) * 0.35;
               float damp = clamp(dampMask * 0.42 + edgeDamp * midPatch, 0.0, 1.0);
               diffuseColor.rgb *= mix(1.0, 0.84, damp * 0.46);
               asphRoughDelta -= damp * 0.20;

               // ---- Anti-aliased Thermoplastic Road Markings & Gutter Gates (L, Center, R) ----
               float sideMask = vRoadCross < 0.0
                 ? smoothstep(0.32, 0.68, vRoadMarkMask.x)
                 : smoothstep(0.32, 0.68, vRoadMarkMask.z);
               float centerGate = smoothstep(0.32, 0.68, vRoadMarkMask.y);

               // Concrete drainage gutter pan along curb toe (|vRoadCross| 0.905..1.0 -> 2.17..2.40m on 4.8m road)
               float gutterMask = smoothstep(0.896, 0.910, absX) * sideMask;
               float gutterJoint = smoothstep(0.47, 0.498, abs(fract(vRoadDist / 1.15) - 0.5));
               vec3 gutterCol = vec3(0.215, 0.220, 0.225) * mix(0.90, 1.10, fineWear);
               gutterCol *= mix(1.0, 0.62, gutterJoint * 0.7);
               float curbToeAO = smoothstep(0.962, 1.0, absX);
               gutterCol *= mix(1.0, 0.48, curbToeAO);
               diffuseColor.rgb = mix(diffuseColor.rgb, gutterCol, gutterMask);

               float paintWear = mix(0.92, 1.0, smoothstep(0.20, 0.58, paintChatter)) * (0.96 + 0.04 * fineWear);

               // Solid off-white shoulder edge lines (|vRoadCross| 0.790..0.838 -> 1.90..2.01m, crisp 11.5cm band clear of gutter)
               float edgeAA = max(0.0035, fwidth(absX) * 1.15);
               float edgeLine =
                 smoothstep(0.790 - edgeAA, 0.790 + edgeAA, absX) *
                 (1.0 - smoothstep(0.838 - edgeAA, 0.838 + edgeAA, absX));
               float edgeAlpha = edgeLine * sideMask * paintWear;
               vec3 whitePaint = vec3(0.87, 0.86, 0.83);
               diffuseColor.rgb = mix(diffuseColor.rgb, whitePaint, edgeAlpha * 0.96);
               asphRoughDelta -= edgeAlpha * 0.16;
               asphMarkGlow += whitePaint * edgeAlpha * 0.10;

               // Crisp dashed golden-amber traffic centerline (2.8m dash / 3.0m gap -> 5.8m cycle)
               float centerAA = max(0.0025, fwidth(absX) * 1.15);
               float centerStripe = 1.0 - smoothstep(0.025 - centerAA, 0.025 + centerAA, absX);
               float cycle = 5.8;
               float dashCoord = mod(vRoadDist, cycle);
               float dAA = max(0.025, fwidth(vRoadDist) * 1.2);
               float dashOn =
                 smoothstep(0.0, dAA, dashCoord) *
                 (1.0 - smoothstep(2.8 - dAA, 2.8 + dAA, dashCoord));
               float centerAlpha = centerStripe * dashOn * centerGate * paintWear;
               vec3 yellowPaint = vec3(0.90, 0.65, 0.14);
               diffuseColor.rgb = mix(diffuseColor.rgb, yellowPaint, centerAlpha * 0.96);
               asphRoughDelta -= centerAlpha * 0.18;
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
               float rimFade = smoothstep(0.82, 1.0, abs(vRoadCross));
               diffuseColor.rgb *= mix(1.0, 0.72, rimFade * 0.6);
               asphRoughDelta -= (0.10 + 0.08 * fineWear);
             }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(roughnessFactor + asphRoughDelta, 0.36, 0.96);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += asphMarkGlow;`,
      );
  };
}

/**
 * Modern precast concrete curb shader with crisp ~1.15m block expansion joints,
 * subtle per-block luminance variation, gutter splash grime at road toe, and grounded verge base.
 */
export function applyModernCurbShader(mat: THREE.MeshStandardMaterial): void {
  mat.customProgramCacheKey = () => 'modern-concrete-curb-v2';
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
         // Precast concrete block expansion joints every ~1.15m along road (uv.y = dist * 0.25)
         float blockIdx = floor(vCurbUv.y * 3.478);
         float blockRand = curbHash(blockIdx + 17.3);
         float blockFract = abs(fract(vCurbUv.y * 3.478) - 0.5);
         float joint = smoothstep(0.472, 0.497, blockFract);
         float weather = curbNoise(vCurbWorldPos.xz * 1.1);

         diffuseColor.rgb *= mix(0.92, 1.07, blockRand);
         diffuseColor.rgb *= mix(0.93, 1.05, weather);
         diffuseColor.rgb *= mix(1.0, 0.42, joint * 0.85);

         // Road-splash grime & dark rubber scuff at the inner road-facing curb toe (uv.x -> 0)
         float roadSplash = 1.0 - smoothstep(0.0, 0.24, vCurbUv.x);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.145, 0.15), roadSplash * 0.46);

         // Subtle mossy earth grounding on outer verge side (uv.x -> 1)
         float outerGrime = smoothstep(0.76, 1.0, vCurbUv.x);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.26, 0.18), outerGrime * 0.52);
       }`,
    );
  };
}

/**
 * Adds ultra-detailed instanced 3D modern road hardware in minimal draw calls:
 * - Raised cast-aluminum cat's-eye retroreflective studs (amber centerline + white edges)
 * - Exact spline-centered cast-iron circular manhole covers, beveled iron frames, and asphalt saw-cut collars
 * - Gutter-contained cast-iron storm-drain frames & slotted grates (strictly clear of white edge lines)
 * - Weathered thermoplastic zebra crosswalk bars & stop lines at plaza approaches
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

  const manholePatchMatrices: THREE.Matrix4[] = [];
  const manholeCollarMatrices: THREE.Matrix4[] = [];
  const manholeMatrices: THREE.Matrix4[] = [];
  const drainFrameMatrices: THREE.Matrix4[] = [];
  const drainMatrices: THREE.Matrix4[] = [];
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

      const hasFullCurbs =
        prev.hasLeftCurb &&
        s.hasLeftCurb &&
        prev.hasRightCurb &&
        s.hasRightCurb;

      // Every 6th dash gap (~35m) on curbed open road: circular cast-iron manhole DEAD-CENTER on road crown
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
        // Amber retroreflective cat's-eye stud dead-center inside yellow dash gap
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

      // White shoulder edge cat's-eyes aligned cleanly with the 0.814 white edge stripe
      if (chainGapIdx % 2 === 0 && hasFullCurbs) {
        const edgeOff = interp.width * 0.5 * 0.814;
        const edgeLift = interp.crownLift * 0.36;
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

    // 2. Slotted cast-iron roadside storm-drain grates strictly tucked inside concrete gutter pan
    const prev2 = i >= 2 && samples[i - 2].dist < prev.dist ? samples[i - 2] : null;
    const next = i + 1 < samples.length && samples[i + 1].dist > s.dist ? samples[i + 1] : null;
    const next2 = next && i + 2 < samples.length && samples[i + 2].dist > next.dist ? samples[i + 2] : null;
    if (prev2 && next && next2 && s.dist >= nextDrainDist && s.markMask > 0.90 && next.markMask > 0.90) {
      const continuousLeft =
        prev2.hasLeftCurb && prev.hasLeftCurb && s.hasLeftCurb && next.hasLeftCurb && next2.hasLeftCurb;
      const continuousRight =
        prev2.hasRightCurb && prev.hasRightCurb && s.hasRightCurb && next.hasRightCurb && next2.hasRightCurb;
      // Gutter spans [1.79..2.00m], curb toe starts at 1.98m -> center at 1.885m with width 0.18m ([1.795..1.975])
      const gutterOffset = s.width * 0.5 - 0.115;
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

  // ---- Instantiate Cast-Iron Gutter Drain Frames & Slotted Grates ----
  if (drainFrameMatrices.length > 0) {
    const dfGeo = new THREE.BoxGeometry(0.21, 0.009, 0.68);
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
    const drGeo = new THREE.BoxGeometry(0.18, 0.012, 0.62);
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

  // ---- Instantiate Zebra Crosswalk Bars & Transverse Stop Lines ----
  const zebraMatrices: THREE.Matrix4[] = [];
  const stopBarMatrices: THREE.Matrix4[] = [];

  for (const cw of crosswalks) {
    const barCount = 8;
    const usableW = cw.width - 1.24;
    for (let b = 0; b < barCount; b++) {
      const frac = barCount > 1 ? b / (barCount - 1) - 0.5 : 0;
      const offset = frac * usableW;
      const crownFrac = Math.abs(offset) / (cw.width * 0.5);
      const lift = cw.crownLift * Math.max(0, 1 - crownFrac * crownFrac * 0.9);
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
    if (cw.withStopBar) {
      const barOff = cw.width * 0.22;
      const barLift = cw.crownLift * 0.72;
      stopBarMatrices.push(
        composeRoadMatrix(
          cw.x - cw.tanX * 1.48 + cw.dirX * barOff,
          cw.y + barLift + 0.008,
          cw.z - cw.tanZ * 1.48 + cw.dirZ * barOff,
          cw.dirX,
          cw.dirZ,
          cw.tanX,
          cw.tanY,
          cw.tanZ,
        ),
      );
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
    const zebraGeo = new THREE.PlaneGeometry(0.28, 1.82);
    zebraGeo.rotateX(-Math.PI / 2);
    const zebraIm = new THREE.InstancedMesh(zebraGeo, paintMat, zebraMatrices.length);
    zebraMatrices.forEach((m, idx) => zebraIm.setMatrixAt(idx, m));
    zebraIm.instanceMatrix.needsUpdate = true;
    zebraIm.receiveShadow = true;
    zebraIm.userData.nonCollidable = true;
    group.add(zebraIm);
  }

  if (stopBarMatrices.length > 0) {
    const stopGeo = new THREE.PlaneGeometry(1.62, 0.32);
    stopGeo.rotateX(-Math.PI / 2);
    const stopIm = new THREE.InstancedMesh(stopGeo, paintMat, stopBarMatrices.length);
    stopBarMatrices.forEach((m, idx) => stopIm.setMatrixAt(idx, m));
    stopIm.instanceMatrix.needsUpdate = true;
    stopIm.receiveShadow = true;
    stopIm.userData.nonCollidable = true;
    group.add(stopIm);
  }
}
