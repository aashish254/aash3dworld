import * as THREE from 'three';

// Shared canvas + texture-map helpers. Every landmark texture module used to carry its own
// copy of these functions; they now live here so one implementation serves the whole world.

/** Browser canvas suitable for pixel read-back (texture painting, normal-map baking). */
export function makeCanvas(
  width: number,
  height: number,
  willReadFrequently = true,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently })!;
  return [canvas, ctx];
}

/**
 * Headless-safe canvas factory: under Node (tests / build scripts) it returns a stub canvas
 * and context whose pixel buffers are lazily allocated, so world builders run without DOM.
 */
export function makeHeadlessSafeCanvas(
  w: number,
  h: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (typeof document === 'undefined') {
    const noop = () => {};
    let lazyData: { data: Uint8ClampedArray } | null = null;
    const getLazyData = () => {
      if (!lazyData) lazyData = { data: new Uint8ClampedArray(w * h * 4) };
      return lazyData;
    };
    const fakeGrad = { addColorStop: noop };
    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      shadowColor: 'transparent',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      imageSmoothingEnabled: true,
      fillRect: noop,
      clearRect: noop,
      strokeRect: noop,
      fillText: noop,
      strokeText: noop,
      measureText: (txt: string) => ({ width: txt.length * 14 }),
      setLineDash: noop,
      beginPath: noop,
      arc: noop,
      arcTo: noop,
      ellipse: noop,
      moveTo: noop,
      lineTo: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      closePath: noop,
      clip: noop,
      fill: noop,
      stroke: noop,
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      transform: noop,
      setTransform: noop,
      resetTransform: noop,
      rect: noop,
      roundRect: noop,
      drawImage: noop,
      createLinearGradient: () => fakeGrad,
      createRadialGradient: () => fakeGrad,
      createPattern: () => ({}),
      getImageData: () => getLazyData(),
      createImageData: () => getLazyData(),
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    return [
      { width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement,
      fakeCtx,
    ];
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

/** Sobel tangent-space normal map baked from a grayscale height canvas (tileable). */
export function heightCanvasToNormal(
  heightCanvas: HTMLCanvasElement,
  strength = 2.4,
  createOutput: (w: number, h: number) => [HTMLCanvasElement, CanvasRenderingContext2D] = makeHeadlessSafeCanvas,
): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const src = ctx ? ctx.getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
  const [out, outCtx] = createOutput(w, h);
  const img = outCtx.createImageData(w, h);
  const dst = img.data;
  const sample = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);
      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(img, 0, 0);
  return out;
}

/** Same Sobel bake bound to the canonical `makeCanvas` factory (kept as a distinct name for callers). */
export function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  return heightCanvasToNormal(heightCanvas, strength, makeHeadlessSafeCanvas);
}

/** Lightweight central-difference normal map (used by sculpture / gate / shikhara texture modules). */
export function heightCanvasToNormalSimple(
  heightCanvas: HTMLCanvasElement,
  strength = 1.8,
): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [out, outCtx] = makeHeadlessSafeCanvas(w, h);
  const dstImg = outCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(dstImg, 0, 0);
  return out;
}

/** 8-direction multi-radius crevice AO baked from a grayscale height canvas (tileable). */
export function heightToAoCanvas(
  heightCanvas: HTMLCanvasElement,
  radius = 3,
  strength = 1.65,
  floorMin = 84,
  createOutput: (w: number, h: number) => [HTMLCanvasElement, CanvasRenderingContext2D] = makeHeadlessSafeCanvas,
): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = createOutput(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const r1 = Math.max(1, Math.round(radius));
  const r2 = Math.max(2, Math.round(radius * 2));
  const dirs = [
    [r1, 0],
    [-r1, 0],
    [0, r1],
    [0, -r1],
    [r1, r1],
    [-r1, r1],
    [r1, -r1],
    [-r1, -r1],
    [r2, 0],
    [-r2, 0],
    [0, r2],
    [0, -r2],
  ];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const center = src[(y * w + x) * 4] / 255;
      let occ = 0;
      for (let d = 0; d < dirs.length; d++) {
        const sx = (((x + dirs[d][0]) % w) + w) % w;
        const sy = (((y + dirs[d][1]) % h) + h) % h;
        const neighbor = src[(sy * w + sx) * 4] / 255;
        if (neighbor > center) {
          occ += (neighbor - center) * (d < 8 ? 1.0 : 0.55);
        }
      }
      const cavityBoost = center < 0.42 ? (0.42 - center) * 0.48 : 0;
      const ao = Math.max(floorMin / 255, Math.min(1, 1 - (occ / 6.2) * strength - cavityBoost));
      const v = Math.round(ao * 255);
      const idx = (y * w + x) * 4;
      dst[idx] = v;
      dst[idx + 1] = v;
      dst[idx + 2] = v;
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

/** Canonical THREE CanvasTexture wrapper with consistent colour space / wrapping / repeat. */
export function buildTex(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  repX = 1,
  repY = 1,
  clamp = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}