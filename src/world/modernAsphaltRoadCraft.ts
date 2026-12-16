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
      d[idx + 2] = clampByte(((invLen) * 0.5 + 0.5) * 255);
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

  // ---- 1. Modern Black Asphalt PBR (512x512 seamless, crisp aggregate + sealed cracks + subtle patch) ----
  const aSize = 512;
  const aHeight = new Float32Array(aSize * aSize);
  const aRough = new Float32Array(aSize * aSize);
  const aAo = new Float32Array(aSize * aSize);
  const aColorCanvas = makeCanvas(aSize, aSize)!;
  const aColorCtx = aColorCanvas.getContext('2d')!;
  const aColorImg = aColorCtx.createImageData(aSize, aSize);
  const ac = aColorImg.data;

  // Base multi-scale asphalt bitumen + crushed basalt/granite aggregate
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

      // Fine realistic compacted HMA mineral aggregate (no harsh static or white glitter)
      const stoneA = Math.pow(coarseChip, 1.22);
      const stoneB = Math.pow(fineChip, 1.28);
      const aggHeight = 0.24 * macro + 0.18 * mid + 0.28 * stoneA + 0.20 * stoneB + 0.10 * pixelGrain;
      aHeight[idx] = aggHeight;

      // Rich modern satin-matte charcoal-black asphalt (#1f2227 - #2e3239)
      let lum = 34 + (macro - 0.5) * 12 + (mid - 0.5) * 9 + (rollerStreak - 0.5) * 4;
      lum += (stoneA - 0.40) * 13 + (stoneB - 0.38) * 10 + (pixelGrain - 0.5) * 7;

      let rTint = 0;
      let gTint = 1;
      let bTint = 3;
      let rough = 0.78 - (stoneA - 0.40) * 0.08 + (0.5 - mid) * 0.06 + (pixelGrain - 0.5) * 0.05;
      let ao = 0.78 + aggHeight * 0.24;

      if (speckSeed > 0.968) {
        // Subtle crushed quartz/feldspar micro-chip (muted so sunlight never glitters)
        lum += 14 + (speckSeed - 0.968) * 260;
        rTint += 2;
        gTint += 2;
        bTint += 1;
        rough -= 0.05;
        aHeight[idx] += 0.06;
      } else if (speckSeed > 0.915) {
        // Mid-grey basalt/granite grain
        lum += 8 + (speckSeed - 0.915) * 95;
        rough -= 0.03;
        aHeight[idx] += 0.04;
      } else if (speckSeed < 0.07) {
        // Dark bitumen binder pocket
        lum -= 7;
        rough -= 0.06;
        ao -= 0.10;
        aHeight[idx] -= 0.05;
      }

      // Subtle blended resurfacing patch (soft feathered tonal shift, zero wireframe rim line)
      const pu = (u - 0.29) / 0.13;
      const pv = (v - 0.73) / 0.11;
      const patchDist = Math.max(Math.abs(pu), Math.abs(pv));
      if (patchDist < 1.0) {
        const feather = Math.min(1, (1 - patchDist) * 4.5);
        lum -= 4.5 * feather;
        rough -= 0.05 * feather;
      }

      aRough[idx] = Math.max(0.46, Math.min(0.95, rough));
      aAo[idx] = Math.max(0.45, Math.min(1.0, ao));

      const p = idx * 4;
      ac[p] = clampByte(lum + rTint);
      ac[p + 1] = clampByte(lum + gTint);
      ac[p + 2] = clampByte(lum + bTint);
      ac[p + 3] = 255;
    }
  }

  // Paint 2 very subtle natural bitumen-sealed hairline cracks (matte-satin, zero white edge sparkle)
  const drawCrack = (startU: number, startV: number, angle: number, length: number, seed: number) => {
    let cu = startU;
    let cv = startV;
    let dir = angle;
    const steps = Math.floor(length);
    for (let s = 0; s < steps; s++) {
      const wobble = (tileNoise(cu, cv, 14, seed) - 0.5) * 0.20;
      dir += wobble;
      cu = (cu + Math.cos(dir) * 0.0020 + 1) % 1;
      cv = (cv + Math.sin(dir) * 0.0020 + 1) % 1;
      const px = Math.floor(cu * aSize);
      const py = Math.floor(cv * aSize);
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          const dist = Math.hypot(ox, oy);
          if (dist > 2.0) continue;
          const sx = (px + ox + aSize) % aSize;
          const sy = (py + oy + aSize) % aSize;
          const idx = sy * aSize + sx;
          const p = idx * 4;
          const tarMask = Math.max(0, 1 - dist / 2.0);
          ac[p] = clampByte(ac[p] * (1 - tarMask * 0.42) + 18 * tarMask * 0.42);
          ac[p + 1] = clampByte(ac[p + 1] * (1 - tarMask * 0.42) + 19 * tarMask * 0.42);
          ac[p + 2] = clampByte(ac[p + 2] * (1 - tarMask * 0.42) + 22 * tarMask * 0.42);
          aRough[idx] = aRough[idx] * (1 - tarMask * 0.65) + 0.44 * tarMask * 0.65;
          aHeight[idx] -= dist < 0.9 ? 0.05 : 0.0;
          aAo[idx] *= 1 - tarMask * 0.20;
        }
      }
    }
  };
  drawCrack(0.62, 0.14, 1.38, 130, 211);
  drawCrack(0.08, 0.34, 0.22, 95, 307);

  aColorCtx.putImageData(aColorImg, 0, 0);
  const asphaltNormalCanvas = buildNormalFromHeight(aHeight, aSize, 1.45, true)!;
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

      let lum = 158 + (m - 0.5) * 26 + (f - 0.5) * 16 + (grain - 0.5) * 14;
      // Subtle rainwater weathering streaks across top and face
      lum -= (streak - 0.45) * 20;

      // Subtle concrete air-bubble pinhole pores
      let h = 0.5 + (m - 0.5) * 0.25 + (f - 0.5) * 0.18 + (grain - 0.5) * 0.12;
      let ao = 0.88 + (f - 0.5) * 0.18;
      let rough = 0.80 + (grain - 0.5) * 0.14;

      if (hash2i(x, y, 613) > 0.985) {
        lum -= 42;
        h -= 0.35;
        ao -= 0.35;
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
  const curbNormalCanvas = buildNormalFromHeight(cHeight, cSize, 2.0, true)!;
  const curbRoughCanvas = buildGrayscaleCanvas(cRough, cSize)!;
  const curbAoCanvas = buildGrayscaleCanvas(cAo, cSize)!;

  // ---- 3. Municipal Cast-Iron Manhole Cover (256x256 circular relief) ----
  const mSize = 256;
  const mHeight = new Float32Array(mSize * mSize);
  const mColorCanvas = makeCanvas(mSize, mSize)!;
  const mCtx = mColorCanvas.getContext('2d')!;
  mCtx.fillStyle = '#24262a';
  mCtx.fillRect(0, 0, mSize, mSize);

  const cx = mSize / 2;
  const cy = mSize / 2;
  // Outer recessed dark collar ring
  mCtx.beginPath();
  mCtx.arc(cx, cy, 122, 0, Math.PI * 2);
  mCtx.fillStyle = '#1b1d20';
  mCtx.fill();
  // Cast-iron rim ring
  mCtx.beginPath();
  mCtx.arc(cx, cy, 114, 0, Math.PI * 2);
  mCtx.strokeStyle = '#3b3e44';
  mCtx.lineWidth = 10;
  mCtx.stroke();
  // Subtle rust/road-dust patina in rim groove
  mCtx.beginPath();
  mCtx.arc(cx, cy, 106, 0, Math.PI * 2);
  mCtx.strokeStyle = 'rgba(110, 82, 58, 0.35)';
  mCtx.lineWidth = 4;
  mCtx.stroke();

  // Concentric ribbed rings
  for (const r of [94, 72, 48, 26]) {
    mCtx.beginPath();
    mCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mCtx.strokeStyle = '#474b52';
    mCtx.lineWidth = 4;
    mCtx.stroke();
  }
  // Radial spokes + diamond anti-slip lugs
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    mCtx.save();
    mCtx.translate(cx, cy);
    mCtx.rotate(a);
    mCtx.fillStyle = i % 2 === 0 ? '#4d5159' : '#3a3d43';
    mCtx.fillRect(52, -3, 18, 6);
    mCtx.fillRect(76, -3.5, 16, 7);
    if (i % 3 === 0) {
      mCtx.fillRect(28, -2.5, 18, 5);
    }
    mCtx.restore();
  }
  // Cross-hatch waffle center
  mCtx.save();
  mCtx.beginPath();
  mCtx.arc(cx, cy, 25, 0, Math.PI * 2);
  mCtx.clip();
  mCtx.fillStyle = '#2d3036';
  mCtx.fillRect(cx - 28, cy - 28, 56, 56);
  mCtx.strokeStyle = '#4e525a';
  mCtx.lineWidth = 3;
  for (let g = -24; g <= 24; g += 8) {
    mCtx.beginPath();
    mCtx.moveTo(cx + g, cy - 28);
    mCtx.lineTo(cx + g, cy + 28);
    mCtx.stroke();
    mCtx.beginPath();
    mCtx.moveTo(cx - 28, cy + g);
    mCtx.lineTo(cx + 28, cy + g);
    mCtx.stroke();
  }
  mCtx.restore();
  // Two rectangular lifting key slots
  mCtx.fillStyle = '#0d0e10';
  mCtx.fillRect(cx - 88, cy - 5, 14, 10);
  mCtx.fillRect(cx + 74, cy - 5, 14, 10);

  const mImgData = mCtx.getImageData(0, 0, mSize, mSize).data;
  for (let i = 0; i < mSize * mSize; i++) {
    mHeight[i] = mImgData[i * 4] / 255;
  }
  const manholeNormalCanvas = buildNormalFromHeight(mHeight, mSize, 3.2, false)!;

  // ---- 4. Slotted Roadside Storm-Drain Grate (256x128) ----
  const dw = 256;
  const dh = 128;
  const dCanvas = makeCanvas(dw, dh)!;
  const dCtx = dCanvas.getContext('2d')!;
  dCtx.fillStyle = '#121315';
  dCtx.fillRect(0, 0, dw, dh);
  // Heavy iron outer frame
  dCtx.strokeStyle = '#3c4046';
  dCtx.lineWidth = 14;
  dCtx.strokeRect(7, 7, dw - 14, dh - 14);
  // Longitudinal center spine
  dCtx.fillStyle = '#3b3f45';
  dCtx.fillRect(10, dh / 2 - 6, dw - 20, 12);
  // Heavy cast-iron transverse bars leaving dark deep drainage slots
  for (let x = 22; x < dw - 22; x += 22) {
    dCtx.fillStyle = '#484c53';
    dCtx.fillRect(x, 12, 9, dh - 24);
    dCtx.fillStyle = 'rgba(130, 102, 72, 0.25)';
    dCtx.fillRect(x + 9, 12, 2, dh - 24);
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
      // Crisp warm-white road paint subtly scuffed by tires (shows tiny dark asphalt pits through paint)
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
 * - Faint center oil-drip darkening & glossy tar-sealed macro hairline cracks
 * - Subtle rain-damp sheen patches & dark concrete gutter edge drainage strip
 * - Anti-aliased thermoplastic dashed amber centerline & solid white edge shoulder lines
 * - Subtle retroreflective night glow on road paint markings
 */
export function applyModernAsphaltShader(
  mat: THREE.MeshStandardMaterial,
  mode: 'ribbon' | 'apron',
): void {
  mat.customProgramCacheKey = () => `modern-black-asphalt-${mode}-v1`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      varying vec3 vAsphWorldPos;
      varying vec2 vAsphUv;
      attribute float aRoadCross;
      varying float vRoadCross;
      ${
        mode === 'ribbon'
          ? `attribute float aRoadDist;
             attribute float aRoadMarkMask;
             varying float vRoadDist;
             varying float vRoadMarkMask;`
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
      ${mode === 'ribbon' ? 'varying float vRoadDist;\n      varying float vRoadMarkMask;' : ''}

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

               // Subtle world-scale oxidation variation (fresh deep black vs slightly sun-aged dark slate)
               vec3 freshBlack = vec3(0.84, 0.86, 0.90);
               vec3 agedSlate = vec3(1.16, 1.15, 1.12);
               diffuseColor.rgb *= mix(freshBlack, agedSlate, macroAge);

               float absX = abs(vRoadCross);

               // Dual wheel-track wear polish in both lanes (lane centers ~ +/-0.43, wheel tracks ~ +/-0.24 & +/-0.62)
               float trackInner = exp(-pow((absX - 0.24) / 0.095, 2.0));
               float trackOuter = exp(-pow((absX - 0.62) / 0.095, 2.0));
               float wheelTrack = clamp(trackInner + trackOuter, 0.0, 1.0);
               diffuseColor.rgb *= mix(1.0, 0.84, wheelTrack * 0.72);
               asphRoughDelta -= wheelTrack * 0.16;

               // Faint oil-drip band right down the middle of each lane
               float laneCenter = exp(-pow((absX - 0.43) / 0.065, 2.0));
               diffuseColor.rgb *= mix(1.0, 0.89, laneCenter * (0.4 + 0.6 * midPatch));
               asphRoughDelta -= laneCenter * 0.06 * midPatch;

               // Very subtle smooth bitumen aging streaks (no glittery crack wires)
               float crackField = abs(asphFbm(wp * 0.30 + vec2(18.0, 5.0)) - 0.50);
               float crackLine = 1.0 - smoothstep(0.004, 0.015, crackField);
               float crackGate = smoothstep(0.62, 0.78, midPatch);
               float tarCrack = crackLine * crackGate * (1.0 - smoothstep(0.82, 0.90, absX));
               diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.019, 0.022), tarCrack * 0.42);
               asphRoughDelta -= tarCrack * 0.16;

               // Subtle damp low-spot satin sheen (natural sky & streetlamp reflections without mirror glare)
               float dampMask = smoothstep(0.66, 0.86, asphFbm(wp * 0.16 + vec2(41.3, 13.7)));
               float edgeDamp = smoothstep(0.76, 0.96, absX) * 0.35;
               float damp = clamp(dampMask * 0.45 + edgeDamp * midPatch, 0.0, 1.0);
               diffuseColor.rgb *= mix(1.0, 0.82, damp * 0.48);
               asphRoughDelta -= damp * 0.22;

               // ---- Anti-aliased Thermoplastic Road Markings Gate (also suppresses gutter at intersections!) ----
               float markGate = smoothstep(0.22, 0.78, vRoadMarkMask);

               // Concrete drainage gutter strip along curb shoulders (|vRoadCross| 0.875..1.0), cleanly open at junctions
               float gutterMask = smoothstep(0.872, 0.902, absX) * markGate;
               vec3 gutterCol = vec3(0.125, 0.128, 0.132) * mix(0.86, 1.12, fineWear);
               // Dark trapped road grit shadow directly against the vertical curb toe
               float curbToeAO = smoothstep(0.94, 1.0, absX);
               gutterCol *= mix(1.0, 0.50, curbToeAO);
               diffuseColor.rgb = mix(diffuseColor.rgb, gutterCol, gutterMask);

               // Weathering chips so paint reads realistically bonded to textured asphalt
               float paintWear = mix(0.82, 1.0, smoothstep(0.20, 0.58, paintChatter)) * (0.92 + 0.08 * fineWear);

               // Solid off-white shoulder edge lines (|vRoadCross| ~ 0.805..0.855, ~10cm wide)
               float edgeAA = max(0.004, fwidth(absX) * 1.15);
               float edgeLine =
                 smoothstep(0.798 - edgeAA, 0.798 + edgeAA, absX) *
                 (1.0 - smoothstep(0.852 - edgeAA, 0.852 + edgeAA, absX));
               float edgeAlpha = edgeLine * markGate * paintWear;
               vec3 whitePaint = vec3(0.76, 0.75, 0.72);
               diffuseColor.rgb = mix(diffuseColor.rgb, whitePaint, edgeAlpha * 0.92);
               asphRoughDelta -= edgeAlpha * 0.16;
               asphMarkGlow += whitePaint * edgeAlpha * 0.08;

               // Crisp dashed golden-amber traffic centerline (2.8m dash / 3.0m gap -> 5.8m cycle)
               float centerAA = max(0.003, fwidth(absX) * 1.15);
               float centerStripe = 1.0 - smoothstep(0.029 - centerAA, 0.029 + centerAA, absX);
               float cycle = 5.8;
               float dashCoord = mod(vRoadDist, cycle);
               float dAA = max(0.025, fwidth(vRoadDist) * 1.2);
               float dashOn =
                 smoothstep(0.0, dAA, dashCoord) *
                 (1.0 - smoothstep(2.8 - dAA, 2.8 + dAA, dashCoord));
               float centerAlpha = centerStripe * dashOn * markGate * paintWear;
               vec3 yellowPaint = vec3(0.84, 0.58, 0.11);
               diffuseColor.rgb = mix(diffuseColor.rgb, yellowPaint, centerAlpha * 0.95);
               asphRoughDelta -= centerAlpha * 0.18;
               asphMarkGlow += yellowPaint * centerAlpha * 0.11;
             }`
          : `#include <color_fragment>
             float asphRoughDelta = 0.0;
             vec3 asphMarkGlow = vec3(0.0);
             {
               vec2 wp = vAsphWorldPos.xz;
               float macroAge = asphFbm(wp * 0.09);
               float fineWear = asphNoise(wp * 2.2);
               diffuseColor.rgb *= mix(vec3(0.90, 0.92, 0.96), vec3(1.12, 1.10, 1.08), macroAge);
               // Subtle honed dark basalt plaza ring sheen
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
  mat.customProgramCacheKey = () => 'modern-concrete-curb-v1';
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
         // Precast concrete block joints every ~1.15m along road (uv.y is v = dist * 0.25)
         float blockIdx = floor(vCurbUv.y * 3.45);
         float blockRand = curbHash(blockIdx + 17.3);
         float blockFract = abs(fract(vCurbUv.y * 3.45) - 0.5);
         float joint = smoothstep(0.468, 0.496, blockFract);
         float weather = curbNoise(vCurbWorldPos.xz * 1.1);

         diffuseColor.rgb *= mix(0.91, 1.08, blockRand);
         diffuseColor.rgb *= mix(0.93, 1.06, weather);
         diffuseColor.rgb *= mix(1.0, 0.44, joint * 0.85);

         // Road-splash grime & dark rubber scuff at the inner road-facing curb toe (uv.x -> 0)
         float roadSplash = 1.0 - smoothstep(0.0, 0.28, vCurbUv.x);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.145, 0.15), roadSplash * 0.48);

         // Subtle mossy earth grounding on outer verge side (uv.x -> 1)
         float outerGrime = smoothstep(0.76, 1.0, vCurbUv.x);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.27, 0.20), outerGrime * 0.45);
       }`,
    );
  };
}

/**
 * Adds ultra-detailed instanced 3D modern road hardware in very few draw calls:
 * - Raised cast-aluminum cat's-eye retroreflective studs (amber centerline + white edges)
 * - Cast-iron circular manhole covers & outer collars
 * - Roadside slotted cast-iron storm-drain grates flush in gutter channels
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

  // Collect instance transforms with exact dash-gap phase interpolation (zero drift!)
  const manholeMatrices: THREE.Matrix4[] = [];
  const manholeCollarMatrices: THREE.Matrix4[] = [];
  const drainMatrices: THREE.Matrix4[] = [];
  const studBodyMatrices: THREE.Matrix4[] = [];
  const amberLensMatrices: THREE.Matrix4[] = [];
  const whiteLensMatrices: THREE.Matrix4[] = [];

  const DASH_CYCLE = 5.8;
  const GAP_CENTER_OFFSET = 4.3; // dead-center of 2.8..5.8 gap between yellow dashes

  const lerpSample = (a: RoadHardwareSample, b: RoadHardwareSample, targetDist: number) => {
    const span = Math.max(1e-5, b.dist - a.dist);
    const t = Math.max(0, Math.min(1, (targetDist - a.dist) / span));
    return {
      centerX: a.centerX + (b.centerX - a.centerX) * t,
      centerZ: a.centerZ + (b.centerZ - a.centerZ) * t,
      dirX: a.dirX + (b.dirX - a.dirX) * t,
      dirZ: a.dirZ + (b.dirZ - a.dirZ) * t,
      tanX: a.tanX + (b.tanX - a.tanX) * t,
      tanY: a.tanY + (b.tanY - a.tanY) * t,
      tanZ: a.tanZ + (b.tanZ - a.tanZ) * t,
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
      // New road chain boundary — skip cross-chain segment
      prevDist = s.dist;
      nextDrainDist = s.dist + 11 + (i % 7);
      chainGapIdx = 0;
      continue;
    }
    prevDist = s.dist;
    if (s.deckY <= -0.1 || prev.deckY <= -0.1) continue;

    // 1 & 3. Exact dash-gap-centered manholes & retroreflective cat's-eye studs (zero drift onto yellow dashes!)
    const startCycle = Math.floor((prev.dist - GAP_CENTER_OFFSET) / DASH_CYCLE) + 1;
    const endCycle = Math.floor((s.dist - GAP_CENTER_OFFSET) / DASH_CYCLE);
    for (let cyc = startCycle; cyc <= endCycle; cyc++) {
      const gapDist = cyc * DASH_CYCLE + GAP_CENTER_OFFSET;
      if (gapDist < prev.dist || gapDist > s.dist || gapDist < 4.0) continue;
      const interp = lerpSample(prev, s, gapDist);
      if (interp.deckY <= -0.1 || interp.markMask < 0.88) continue;

      const hasFullCurbs =
        prev.hasLeftCurb &&
        s.hasLeftCurb &&
        prev.hasRightCurb &&
        s.hasRightCurb;

      // Every 6th dash gap (~35m) on curbed open road: place circular cast-iron manhole DEAD-CENTER
      const placeManhole = hasFullCurbs && chainGapIdx > 1 && chainGapIdx % 6 === 2;
      if (placeManhole) {
        manholeCollarMatrices.push(
          composeRoadMatrix(
            interp.centerX,
            interp.deckY + interp.crownLift + 0.004,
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
            interp.deckY + interp.crownLift + 0.008,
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

      // White shoulder edge cat's-eyes every 2nd cycle ONLY where continuous curb exists
      if (chainGapIdx % 2 === 0 && hasFullCurbs) {
        const edgeOff = interp.width * 0.5 * 0.825;
        const edgeLift = interp.crownLift * 0.28;
        for (const side of [-1, 1]) {
          const sx = interp.centerX + interp.dirX * side * edgeOff;
          const sz = interp.centerZ + interp.dirZ * side * edgeOff;
          studBodyMatrices.push(
            composeRoadMatrix(sx, interp.deckY + edgeLift + 0.010, sz, interp.dirX, interp.dirZ, interp.tanX, interp.tanY, interp.tanZ),
          );
          whiteLensMatrices.push(
            composeRoadMatrix(sx, interp.deckY + edgeLift + 0.014, sz, interp.dirX, interp.dirZ, interp.tanX, interp.tanY, interp.tanZ),
          );
        }
      }
      chainGapIdx++;
    }

    // 2. Slotted cast-iron roadside storm-drain grates (require 3 consecutive curbed rings so ZERO overhang!)
    const next = i + 1 < samples.length && samples[i + 1].dist > s.dist ? samples[i + 1] : null;
    if (next && s.dist >= nextDrainDist && s.markMask > 0.82) {
      const continuousLeft = prev.hasLeftCurb && s.hasLeftCurb && next.hasLeftCurb;
      const continuousRight = prev.hasRightCurb && s.hasRightCurb && next.hasRightCurb;
      const gutterOffset = s.width * 0.5 - 0.14;
      let placed = false;
      if (continuousLeft) {
        drainMatrices.push(
          composeRoadMatrix(
            s.centerX - s.dirX * gutterOffset,
            s.deckY + 0.006,
            s.centerZ - s.dirZ * gutterOffset,
            s.dirX,
            s.dirZ,
            s.tanX,
            s.tanY,
            s.tanZ,
          ),
        );
        placed = true;
      }
      if (continuousRight) {
        drainMatrices.push(
          composeRoadMatrix(
            s.centerX + s.dirX * gutterOffset,
            s.deckY + 0.006,
            s.centerZ + s.dirZ * gutterOffset,
            -s.dirX,
            -s.dirZ,
            -s.tanX,
            -s.tanY,
            -s.tanZ,
          ),
        );
        placed = true;
      }
      if (placed) {
        nextDrainDist = s.dist + 28 + ((i * 5) % 9);
      }
    }
  }

  // ---- Instantiate Cast-Iron Manhole Collar Rings & Centered Ribbed Covers ----
  if (manholeCollarMatrices.length > 0) {
    const collarGeo = new THREE.CylinderGeometry(0.41, 0.43, 0.012, 28);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      roughness: 0.72,
      metalness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const collarIm = new THREE.InstancedMesh(collarGeo, collarMat, manholeCollarMatrices.length);
    manholeCollarMatrices.forEach((m, idx) => collarIm.setMatrixAt(idx, m));
    collarIm.instanceMatrix.needsUpdate = true;
    collarIm.receiveShadow = true;
    collarIm.userData.nonCollidable = true;
    group.add(collarIm);
  }

  if (manholeMatrices.length > 0) {
    const mhGeo = new THREE.CylinderGeometry(0.35, 0.365, 0.016, 28);
    const mhMat = new THREE.MeshStandardMaterial({
      map: textures.manholeMap,
      normalMap: textures.manholeNormal,
      normalScale: new THREE.Vector2(1.0, 1.0),
      color: 0x9aa0a8,
      roughness: 0.54,
      metalness: 0.74,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mhIm = new THREE.InstancedMesh(mhGeo, mhMat, manholeMatrices.length);
    manholeMatrices.forEach((m, idx) => mhIm.setMatrixAt(idx, m));
    mhIm.instanceMatrix.needsUpdate = true;
    mhIm.receiveShadow = true;
    mhIm.userData.nonCollidable = true;
    group.add(mhIm);
  }

  // ---- Instantiate Slotted Storm-Drain Grates (tucked strictly inside gutter strip) ----
  if (drainMatrices.length > 0) {
    const drGeo = new THREE.BoxGeometry(0.24, 0.014, 0.64);
    const drMat = new THREE.MeshStandardMaterial({
      map: textures.drainMap,
      normalMap: textures.drainNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      color: 0x9ea4ac,
      roughness: 0.50,
      metalness: 0.74,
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
    // Low-profile beveled aluminum housing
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
    // 7 crisp weathered white zebra stripes across the inner carriageway
    const barCount = 7;
    const usableW = cw.width - 0.88;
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
      // Right-hand approaching stop bar slightly behind the crosswalk
      const barOff = cw.width * 0.21;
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
    const stopGeo = new THREE.PlaneGeometry(1.52, 0.32);
    stopGeo.rotateX(-Math.PI / 2);
    const stopIm = new THREE.InstancedMesh(stopGeo, paintMat, stopBarMatrices.length);
    stopBarMatrices.forEach((m, idx) => stopIm.setMatrixAt(idx, m));
    stopIm.instanceMatrix.needsUpdate = true;
    stopIm.receiveShadow = true;
    stopIm.userData.nonCollidable = true;
    group.add(stopIm);
  }
}
