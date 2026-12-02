import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';

export interface PashupatinathPbrMaterials {
  dachiAppaBrickMat: THREE.MeshStandardMaterial;
  dachiAppaSootMat: THREE.MeshStandardMaterial;
  gildedCopperRoofMat: THREE.MeshStandardMaterial;
  gildedTrimMat: THREE.MeshStandardMaterial;
  castGoldSculptureMat: THREE.MeshStandardMaterial;
  castSilverSculptureMat: THREE.MeshStandardMaterial;
  carvedSalWoodMat: THREE.MeshStandardMaterial;
  salLatticeMat: THREE.MeshStandardMaterial;
  graniteFlagstoneMat: THREE.MeshStandardMaterial;
  granitePlinthMat: THREE.MeshStandardMaterial;
  sculptedElephantStoneMat: THREE.MeshStandardMaterial;
  sanctumFloorMat: THREE.MeshStandardMaterial;
  repousseSilverMat: THREE.MeshStandardMaterial;
  jhingatiTileMat: THREE.MeshStandardMaterial;
  whitePlasterMat: THREE.MeshStandardMaterial;
  creamPolychromeMat: THREE.MeshStandardMaterial;
  crimsonTrimMat: THREE.MeshStandardMaterial;
  wroughtIronMat: THREE.MeshStandardMaterial;
  agedBronzeMat: THREE.MeshStandardMaterial;
  blackBasaltMat: THREE.MeshStandardMaterial;
  sandstoneCopingMat: THREE.MeshStandardMaterial;
  toranaGildedMat: THREE.MeshStandardMaterial;
  shivaMuralMat: THREE.MeshStandardMaterial;
  signboardMat: THREE.MeshStandardMaterial;
  crimsonClothMat: THREE.MeshStandardMaterial;
  marigoldMat: THREE.MeshStandardMaterial;
  belLeafMat: THREE.MeshStandardMaterial;
  sindoorMat: THREE.MeshStandardMaterial;
  gateStuccoMat: THREE.MeshStandardMaterial;
  gateDarkWoodMat: THREE.MeshStandardMaterial;
  gateBasaltShaftMat: THREE.MeshStandardMaterial;
  gateCapitalStoneMat: THREE.MeshStandardMaterial;
  gateRoofSheetMat: THREE.MeshStandardMaterial;
  gateSignboardDevanagariMat: THREE.MeshStandardMaterial;
  gateShivaTableauMat: THREE.MeshStandardMaterial;
  gateKalashFloralMat: THREE.MeshStandardMaterial;
  gateVineFriezeMat: THREE.MeshStandardMaterial;
  gateOmGableMat: THREE.MeshStandardMaterial;
  gateNicheSkyMat: THREE.MeshStandardMaterial;
  gateChandraMat: THREE.MeshStandardMaterial;
  gateSuryaMat: THREE.MeshStandardMaterial;
  gateToranaBronzeMat: THREE.MeshStandardMaterial;
  gateSaffronMat: THREE.MeshStandardMaterial;
  gateIvoryMat: THREE.MeshStandardMaterial;
  gateShivaBlueMat: THREE.MeshStandardMaterial;
  gateLotusPinkMat: THREE.MeshStandardMaterial;
  gateGaneshaReliefMat: THREE.MeshStandardMaterial;
  gateDeviReliefMat: THREE.MeshStandardMaterial;
  deepstambhaCarvedStoneMat: THREE.MeshStandardMaterial;
  deepstambhaRepousseBrassMat: THREE.MeshStandardMaterial;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (typeof document === 'undefined') {
    const noop = () => {};
    const fakeData = { data: new Uint8ClampedArray(w * h * 4) };
    const fakeGrad = { addColorStop: noop };
    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      fillRect: noop,
      clearRect: noop,
      strokeRect: noop,
      roundRect: noop,
      fillText: noop,
      beginPath: noop,
      arc: noop,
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
      createLinearGradient: () => fakeGrad,
      createRadialGradient: () => fakeGrad,
      getImageData: () => fakeData,
      createImageData: () => fakeData,
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    return [{ width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement, fakeCtx];
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

function hash2d(x: number, y: number, seed = 41): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.6): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const src = ctx ? ctx.getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
  const [out, outCtx] = makeCanvas(w, h);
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

function buildTex(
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

/**
 * Generates and globally caches singleton PBR textures & materials for the Pashupatinath complex:
 * Dachi Appa glazed brick, Repoussé Gilded Copper, Carved Aged Sal Wood,
 * Kathmandu Granite Flagstones (with moss & Sindoor/Kesari stains), and Repoussé Silver Plate.
 */
export function getPashupatinathMaterials(textures: ProceduralTextureSet): PashupatinathPbrMaterials {
  // 1. Newari Dachi Appa Glazed Terracotta Brick (Albedo + Soft-Bevel Normal + Matte Surkhi Mortar Roughness)
  const dachiBrickAlbedo = getCachedTexture('pashupati-dachi-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#2d1813';
    ctx.fillRect(0, 0, s, s);
    const rows = 16;
    const cols = 6;
    const bh = s / rows;
    const bw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 17);
        const bx = col * bw + stagger + 1.2;
        const by = r * bh + 1.2;
        const w = bw - 2.4;
        const h = bh - 2.4;
        const grad = ctx.createLinearGradient(bx, by, bx, by + h);
        const red = Math.round(120 + n * 40);
        const grn = Math.round(34 + n * 20);
        const blu = Math.round(24 + n * 14);
        grad.addColorStop(0, `rgb(${red + 10}, ${grn + 6}, ${blu + 4})`);
        grad.addColorStop(0.55, `rgb(${red}, ${grn}, ${blu})`);
        grad.addColorStop(1, `rgb(${Math.max(58, red - 24)}, ${Math.max(16, grn - 9)}, ${Math.max(12, blu - 7)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, w, h);

        // Micro-pitted clay glaze & kiln firing variations
        for (let p = 0; p < 14; p++) {
          const px = bx + hash2d(col * 19 + p, r, 31) * w;
          const py = by + hash2d(col, r * 23 + p, 53) * h;
          ctx.fillStyle = p % 3 === 0 ? 'rgba(220,126,86,0.10)' : 'rgba(26,12,10,0.20)';
          ctx.fillRect(px, py, 2.0, 2.0);
        }
      }
    }
    // Subtle soot weathering gradient across upper seam bands
    const soot = ctx.createLinearGradient(0, 0, 0, s);
    soot.addColorStop(0, 'rgba(18, 12, 10, 0.22)');
    soot.addColorStop(0.28, 'rgba(18, 12, 10, 0.0)');
    soot.addColorStop(0.85, 'rgba(18, 12, 10, 0.05)');
    soot.addColorStop(1, 'rgba(14, 10, 8, 0.20)');
    ctx.fillStyle = soot;
    ctx.fillRect(0, 0, s, s);
    return buildTex(c, true, 3, 2.4);
  });

  const dachiBrickHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#484848';
    ctx.fillRect(0, 0, s, s);
    const rows = 16;
    const cols = 6;
    const bh = s / rows;
    const bw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 17);
        const bx = col * bw + stagger + 1.2;
        const by = r * bh + 1.2;
        const w = bw - 2.4;
        const h = bh - 2.4;
        const midVal = Math.round(166 + n * 32);
        const edgeVal = Math.round(midVal * 0.68);
        ctx.fillStyle = `rgb(${edgeVal},${edgeVal},${edgeVal})`;
        ctx.fillRect(bx, by, w, h);
        ctx.fillStyle = `rgb(${midVal},${midVal},${midVal})`;
        ctx.fillRect(bx + 1.5, by + 1.5, Math.max(1, w - 3.0), Math.max(1, h - 3.0));
      }
    }
    return c;
  })();

  const dachiBrickNormal = getCachedTexture('pashupati-dachi-normal-v2', () =>
    buildTex(heightCanvasToNormal(dachiBrickHeight, 1.35), false, 3, 2.4),
  );
  const dachiBrickRough = getCachedTexture('pashupati-dachi-rough-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    // Deep matte surkhi lime mortar so mortar joints never catch bright white/silver specular highlights
    ctx.fillStyle = '#f4f4f4';
    ctx.fillRect(0, 0, s, s);
    const rows = 16;
    const cols = 6;
    const bh = s / rows;
    const bw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 73);
        const rVal = Math.round(138 + n * 42); // authentic soft-glazed terracotta (~0.54..0.70 roughness)
        ctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        ctx.fillRect(col * bw + stagger + 1.2, r * bh + 1.2, bw - 2.4, bh - 2.4);
      }
    }
    return buildTex(c, false, 3, 2.4);
  });

  // 2. Repoussé Gilded Copper Standing-Seam Sheets (clean hammered gold without noisy circles)
  const copperGoldAlbedo = getCachedTexture('pashupati-gold-copper-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const bg = ctx.createLinearGradient(0, 0, 0, s);
    bg.addColorStop(0, '#dba630');
    bg.addColorStop(0.5, '#f4ca5c');
    bg.addColorStop(1, '#c88d1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Subtle longitudinal brushed patina inside each copper bay
    const bays = 8;
    const bayW = s / bays;
    for (let b = 0; b < bays; b++) {
      const x = b * bayW;
      const panGrad = ctx.createLinearGradient(x, 0, x + bayW, 0);
      panGrad.addColorStop(0, 'rgba(138, 86, 12, 0.24)');
      panGrad.addColorStop(0.22, 'rgba(255, 238, 172, 0.14)');
      panGrad.addColorStop(0.78, 'rgba(255, 238, 172, 0.10)');
      panGrad.addColorStop(1, 'rgba(138, 86, 12, 0.22)');
      ctx.fillStyle = panGrad;
      ctx.fillRect(x, 0, bayW, s);

      // Raised vertical standing-seam rib
      ctx.fillStyle = 'rgba(112, 68, 10, 0.50)';
      ctx.fillRect(x, 0, 3, s);
      ctx.fillStyle = 'rgba(255, 242, 185, 0.56)';
      ctx.fillRect(x + 3, 0, 3, s);
    }
    // Delicate horizontal lap joints with subtle copper shadow
    for (let y = 128; y < s; y += 128) {
      ctx.fillStyle = 'rgba(110, 66, 10, 0.34)';
      ctx.fillRect(0, y, s, 2.5);
      ctx.fillStyle = 'rgba(255, 242, 185, 0.28)';
      ctx.fillRect(0, y + 2.5, s, 1.5);
    }
    return buildTex(c, true, 4, 2);
  });

  const copperGoldHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    const bays = 8;
    const bayW = s / bays;
    for (let b = 0; b < bays; b++) {
      const x = b * bayW;
      ctx.fillStyle = '#dcdcdc'; // raised vertical standing seam
      ctx.fillRect(x, 0, 6, s);
    }
    for (let y = 128; y < s; y += 128) {
      ctx.fillStyle = '#a4a4a4';
      ctx.fillRect(0, y, s, 3);
    }
    return c;
  })();

  const copperGoldNormal = getCachedTexture('pashupati-gold-copper-normal-v2', () =>
    buildTex(heightCanvasToNormal(copperGoldHeight, 2.0), false, 4, 2),
  );
  const copperGoldRough = getCachedTexture('pashupati-gold-copper-rough-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#444444'; // ~0.27 roughness base
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 360; i++) {
      const v = 58 + Math.round(hash2d(i, 5, 19) * 24);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hash2d(i, 1, 29) * s, hash2d(i, 2, 37) * s, 6, 3);
    }
    return buildTex(c, false, 4, 2);
  });

  // Fine organic micro-hammered cast-metal normal DataTexture (zero masonry grid lines on statues/Kalashes!)
  const castMetalNormal = getCachedTexture('pashupati-cast-metal-micro-normal', () => {
    const size = 128;
    const normData = new Uint8Array(size * size * 4);
    const heights = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const ny = (y / size) * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * Math.PI * 2;
        const dimple =
          Math.sin(nx * 5.0 + Math.cos(ny * 4.0) * 0.5) * 0.16 +
          Math.cos(ny * 5.0 - Math.sin(nx * 4.0) * 0.5) * 0.16 +
          Math.sin(nx * 11.0 + ny * 7.0) * 0.08;
        const grain = (hash2d(x, y, 89) - 0.5) * 0.08;
        heights[y * size + x] = dimple * 0.28 + grain;
      }
    }
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * 0.55;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * 0.55;
        const invLen = 1.0 / Math.hypot(dx, dy, 1.0);
        const idx = (y * size + x) * 4;
        normData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        normData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
        normData[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
        normData[idx + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(normData, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  });

  // 3. Carved Aged Sal Wood (warm oiled chestnut-mahogany Nepali timber with carved relief grain)
  const salWoodAlbedo = getCachedTexture('pashupati-sal-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#633a24';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 3) {
      const g = hash2d(x, 1, 47);
      ctx.fillStyle = g > 0.5 ? 'rgba(132, 82, 48, 0.44)' : 'rgba(46, 24, 14, 0.42)';
      ctx.fillRect(x, 0, 2, s);
    }
    // Carved geometric border friezes & warm beveled edge highlight
    for (let y = 0; y < s; y += 64) {
      ctx.strokeStyle = 'rgba(34, 16, 10, 0.52)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(4, y + 4, s - 8, 56);
      ctx.strokeStyle = 'rgba(176, 118, 72, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(7, y + 7, s - 14, 50);
    }
    return buildTex(c, true, 2, 2);
  });

  const salWoodHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) {
      const hVal = 110 + Math.round(hash2d(x, 2, 59) * 65);
      ctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      ctx.fillRect(x, 0, 2, s);
    }
    return c;
  })();

  const salWoodNormal = getCachedTexture('pashupati-sal-normal', () =>
    buildTex(heightCanvasToNormal(salWoodHeight, 2.2), false, 2, 2),
  );

  // 4. Kathmandu Valley Granite & Basalt Flagstones (moss crevices + Sindoor vermilion & Kesari saffron stains)
  const flagstoneAlbedo = getCachedTexture('pashupati-flagstone-albedo', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#3a3f42';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 6;
    const sh = s / rows;
    const sw = s / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (sw * 0.45);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 103);
        const sx = col * sw + offset + 2.5;
        const sy = r * sh + 2.5;
        const w = sw - 5;
        const h = sh - 5;
        const base = Math.round(108 + n * 34);
        ctx.fillStyle = `rgb(${base - 4}, ${base}, ${base + 8})`;
        ctx.fillRect(sx, sy, w, h);

        // Subtle moss along mortar seams
        if (hash2d(col, r, 131) > 0.56) {
          ctx.fillStyle = 'rgba(72, 98, 52, 0.28)';
          ctx.fillRect(sx - 2, sy - 2, w * 0.45, 4);
        }
      }
    }
    // Scattered ceremonial Sindoor (vermilion) & Kesari (saffron) powder traces
    for (let i = 0; i < 24; i++) {
      const px = hash2d(i, 3, 211) * s;
      const py = hash2d(i, 9, 223) * s;
      const rad = 6 + hash2d(i, 1, 227) * 14;
      const isSindoor = i % 2 === 0;
      const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
      g.addColorStop(0, isSindoor ? 'rgba(205, 44, 28, 0.26)' : 'rgba(232, 152, 24, 0.22)');
      g.addColorStop(1, 'rgba(200, 80, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 16, 18);
  });

  const flagstoneHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 6;
    const sh = s / rows;
    const sw = s / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (sw * 0.45);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 103);
        const hv = Math.round(175 + n * 50);
        ctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        ctx.fillRect(col * sw + offset + 2.5, r * sh + 2.5, sw - 5, sh - 5);
      }
    }
    return c;
  })();

  const flagstoneNormal = getCachedTexture('pashupati-flagstone-normal', () =>
    buildTex(heightCanvasToNormal(flagstoneHeight, 2.5), false, 16, 18),
  );
  const flagstoneRough = getCachedTexture('pashupati-flagstone-rough', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#c4c4c4';
    ctx.fillRect(0, 0, s, s);
    return buildTex(c, false, 16, 18);
  });

  // 5. Repoussé Antique Newari Silver Plate (brushed sterling patina, crisp recessed relief, subtle metallic sheen)
  const silverAlbedo = getCachedTexture('pashupati-silver-albedo-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#aeb7c6';
    ctx.fillRect(0, 0, s, s);

    // Fine brushed sterling silver grain
    for (let i = 0; i < 1100; i++) {
      const gx = hash2d(i, 7, 313) * s;
      const gy = hash2d(i, 13, 317) * s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(222, 230, 242, 0.16)' : 'rgba(68, 76, 90, 0.12)';
      ctx.fillRect(gx, gy, 12, 1.5);
    }

    // Ornate embossed grid + lotus rosettes + oxidized silver borders
    const panelsX = 2;
    const panelsY = 3;
    const pw = s / panelsX;
    const ph = s / panelsY;
    for (let py = 0; py < panelsY; py++) {
      for (let px = 0; px < panelsX; px++) {
        const x = px * pw;
        const y = py * ph;
        ctx.strokeStyle = 'rgba(42, 48, 60, 0.72)';
        ctx.lineWidth = 6;
        ctx.strokeRect(x + 12, y + 12, pw - 24, ph - 24);
        ctx.strokeStyle = 'rgba(226, 233, 244, 0.78)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 20, y + 20, pw - 40, ph - 40);
        // Subtle filigree corner flourishes
        ctx.strokeStyle = 'rgba(218, 226, 238, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 28, y + 28, pw - 56, ph - 56);
        // Central repoussé lotus medallion
        ctx.fillStyle = 'rgba(54, 62, 76, 0.34)';
        ctx.beginPath();
        ctx.arc(x + pw * 0.5, y + ph * 0.5, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d0d7e3';
        ctx.beginPath();
        ctx.arc(x + pw * 0.5, y + ph * 0.5, 19, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return buildTex(c, true, 1, 1);
  });

  const silverHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#747474';
    ctx.fillRect(0, 0, s, s);
    const panelsX = 2;
    const panelsY = 3;
    const pw = s / panelsX;
    const ph = s / panelsY;
    for (let py = 0; py < panelsY; py++) {
      for (let px = 0; px < panelsX; px++) {
        const x = px * pw;
        const y = py * ph;
        ctx.strokeStyle = '#e8e8e8';
        ctx.lineWidth = 7;
        ctx.strokeRect(x + 18, y + 18, pw - 36, ph - 36);
        ctx.fillStyle = '#f8f8f8';
        ctx.beginPath();
        ctx.arc(x + pw * 0.5, y + ph * 0.5, 20, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return c;
  })();

  const silverNormal = getCachedTexture('pashupati-silver-normal-v3', () =>
    buildTex(heightCanvasToNormal(silverHeight, 2.1), false, 1, 1),
  );

  // 6. Jhingati Clay Roof Tiles
  const jhingatiAlbedo = getCachedTexture('pashupati-jhingati-albedo', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#48241d';
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < 14; r++) {
      const y = (r / 14) * s;
      for (let col = 0; col < 12; col++) {
        const x = (col / 12) * s;
        const n = hash2d(col, r, 151);
        ctx.fillStyle = `rgb(${Math.round(92 + n * 34)}, ${Math.round(42 + n * 18)}, ${Math.round(32 + n * 14)})`;
        ctx.fillRect(x + 1, y + 1, s / 12 - 2, s / 14 - 2);
      }
    }
    return buildTex(c, true, 3, 3);
  });

  // 7. Pashupatinath Heritage UNESCO Signboard
  const signboardTex = getCachedTexture('pashupati-unesco-signboard', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    ctx.fillStyle = '#1b1410';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.strokeStyle = '#d4a23a';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, 984, 472);
    ctx.strokeStyle = '#9c6e18';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 952, 440);

    ctx.fillStyle = '#f3c95b';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PASHUPATINATH TEMPLE COMPLEX', 512, 145);

    ctx.fillStyle = '#f7e6bd';
    ctx.font = '600 32px Georgia, serif';
    ctx.fillText('UNESCO World Heritage Site · Kathmandu, Nepal', 512, 222);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '26px sans-serif';
    ctx.fillText('5th Century Pagoda · Chaturmukha Shiva Lingam · Bagmati Sacred Ghats', 512, 305);

    ctx.fillStyle = '#e5b84b';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('ॐ श्री पशुपतये नमः · Paschim Dwar Entrance', 512, 392);
    return buildTex(c, true, 1, 1, true);
  });

  // 8. Paschim Dwar Polychrome Shiva / Om Arch Mural Texture
  const shivaMuralTex = getCachedTexture('pashupati-shiva-mural', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#1e4e79');
    sky.addColorStop(0.55, '#64a5d6');
    sky.addColorStop(1, '#2f7a6d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 512);

    // Himalayan snow peaks backdrop
    ctx.fillStyle = '#eef6ff';
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.lineTo(110, 145);
    ctx.lineTo(220, 260);
    ctx.lineTo(310, 115);
    ctx.lineTo(420, 240);
    ctx.lineTo(512, 155);
    ctx.lineTo(512, 350);
    ctx.lineTo(0, 350);
    ctx.closePath();
    ctx.fill();

    // Stylized Lord Shiva & Golden Om aura
    ctx.fillStyle = 'rgba(255, 220, 120, 0.45)';
    ctx.beginPath();
    ctx.arc(256, 210, 74, 0, Math.PI * 2);
    ctx.fill();

    // Blue silhouette of Lord Shiva holding Golden Trishul
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(256, 195, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(228, 225, 56, 98);
    // Tiger skin wrap
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(226, 290, 60, 46);
    // Golden Trishul
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(332, 390);
    ctx.lineTo(332, 120);
    ctx.moveTo(304, 155);
    ctx.quadraticCurveTo(332, 192, 360, 155);
    ctx.stroke();

    // Ornate golden border
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 18;
    ctx.strokeRect(10, 10, 492, 492);
    return buildTex(c, true, 1, 1, true);
  });

  // Materials (globally cached singletons)
  const dachiAppaBrickMat = getCachedMaterial(textures, 'pashupati-dachi-brick-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: dachiBrickAlbedo,
      normalMap: dachiBrickNormal,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: dachiBrickRough,
      roughness: 1.0,
      metalness: 0.02,
    }),
  );

  const dachiAppaSootMat = getCachedMaterial(textures, 'pashupati-dachi-soot-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: dachiBrickAlbedo,
      normalMap: dachiBrickNormal,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: dachiBrickRough,
      color: 0xc29e96,
      roughness: 1.0,
      metalness: 0.01,
    }),
  );

  const gildedCopperRoofMat = getCachedMaterial(textures, 'pashupati-gilded-copper-mat', () =>
    new THREE.MeshStandardMaterial({
      map: copperGoldAlbedo,
      normalMap: copperGoldNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: copperGoldRough,
      color: 0xf7cf6d,
      metalness: 0.90,
      roughness: 1.0,
      side: THREE.DoubleSide,
    }),
  );

  const gildedTrimMat = getCachedMaterial(textures, 'pashupati-gilded-trim-mat', () =>
    new THREE.MeshStandardMaterial({
      map: copperGoldAlbedo,
      normalMap: copperGoldNormal,
      normalScale: new THREE.Vector2(0.36, 0.36),
      color: 0xf7cf5c,
      metalness: 0.91,
      roughness: 0.24,
    }),
  );

  const castGoldSculptureMat = getCachedMaterial(textures, 'pashupati-cast-gold-sculpture-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      normalMap: castMetalNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      color: 0xf2c44e,
      metalness: 0.86,
      roughness: 0.27,
      envMapIntensity: 0.78,
    }),
  );

  const castSilverSculptureMat = getCachedMaterial(textures, 'pashupati-cast-silver-sculpture-mat-v4', () =>
    new THREE.MeshStandardMaterial({
      normalMap: castMetalNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      color: 0xc6cfd9,
      metalness: 0.80,
      roughness: 0.385,
      envMapIntensity: 0.64,
    }),
  );

  const carvedSalWoodMat = getCachedMaterial(textures, 'pashupati-sal-wood-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: salWoodAlbedo,
      normalMap: salWoodNormal,
      normalScale: new THREE.Vector2(0.82, 0.82),
      color: 0xdcb496,
      roughness: 0.48,
      metalness: 0.06,
    }),
  );

  const salLatticeMat = getCachedMaterial(textures, 'pashupati-sal-lattice-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: salWoodAlbedo,
      normalMap: salWoodNormal,
      color: 0xc29270,
      roughness: 0.50,
      metalness: 0.05,
    }),
  );

  const graniteFlagstoneMat = getCachedMaterial(textures, 'pashupati-granite-flagstone-mat', () =>
    new THREE.MeshStandardMaterial({
      map: flagstoneAlbedo,
      normalMap: flagstoneNormal,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: flagstoneRough,
      color: 0xd4d8de,
      roughness: 0.88,
      metalness: 0.03,
    }),
  );

  const granitePlinthMat = getCachedMaterial(textures, 'pashupati-granite-plinth-mat', () =>
    new THREE.MeshStandardMaterial({
      normalMap: flagstoneNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0x858b94,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );

  const sanctumFloorMat = getCachedMaterial(textures, 'pashupati-sanctum-floor-mat', () =>
    new THREE.MeshStandardMaterial({
      normalMap: flagstoneNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      color: 0x3b4048,
      roughness: 0.36,
      metalness: 0.14,
    }),
  );

  const repousseSilverMat = getCachedMaterial(textures, 'pashupati-silver-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: silverAlbedo,
      normalMap: silverNormal,
      normalScale: new THREE.Vector2(0.48, 0.48),
      color: 0xc8d1de,
      metalness: 0.80,
      roughness: 0.445,
      envMapIntensity: 0.68,
    }),
  );

  const jhingatiTileMat = getCachedMaterial(textures, 'pashupati-jhingati-mat', () =>
    new THREE.MeshStandardMaterial({
      map: jhingatiAlbedo,
      normalMap: dachiBrickNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0xb87e6d,
      roughness: 0.76,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  const whitePlasterAlbedo = getCachedTexture('pashupati-white-plaster-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#e6dfd0';
    ctx.fillRect(0, 0, s, s);
    // Seamlessly wrapped fine lime-wash trowel texture and subtle mineral flecks
    for (let i = 0; i < 3200; i++) {
      const px = hash2d(i, 11, 809) * s;
      const py = hash2d(i, 19, 821) * s;
      const rx = 3 + hash2d(i, 29, 827) * 14;
      const ry = 1.5 + hash2d(i, 37, 839) * 5;
      const rot = hash2d(i, 41, 853) * Math.PI;
      const shade = i % 3 === 0 ? 'rgba(255,252,244,0.06)' : 'rgba(182,172,152,0.05)';
      ctx.fillStyle = shade;
      for (const ox of [-s, 0, s]) {
        for (const oy of [-s, 0, s]) {
          const x = px + ox;
          const y = py + oy;
          if (x < -rx * 2 || x > s + rx * 2 || y < -rx * 2 || y > s + rx * 2) continue;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.fillRect(-rx * 0.5, -ry * 0.5, rx, ry);
          ctx.restore();
        }
      }
    }
    return buildTex(c, true, 2, 2);
  });

  const whitePlasterNormal = getCachedTexture('pashupati-white-plaster-normal-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const px = hash2d(i, 13, 863) * s;
      const py = hash2d(i, 23, 877) * s;
      const rx = 2.5 + hash2d(i, 31, 881) * 9;
      const ry = 1.2 + hash2d(i, 43, 887) * 4;
      const g = i % 2 === 0 ? 136 : 118;
      ctx.fillStyle = `rgba(${g},${g},${g},0.16)`;
      for (const ox of [-s, 0, s]) {
        for (const oy of [-s, 0, s]) {
          const x = px + ox;
          const y = py + oy;
          if (x < -rx || x > s + rx || y < -rx || y > s + rx) continue;
          ctx.fillRect(x - rx * 0.5, y - ry * 0.5, rx, ry);
        }
      }
    }
    return buildTex(heightCanvasToNormal(c, 0.55), false, 2, 2);
  });

  const whitePlasterMat = getCachedMaterial(textures, 'pashupati-white-plaster-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: whitePlasterAlbedo,
      normalMap: whitePlasterNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );

  const creamPolychromeMat = getCachedMaterial(textures, 'pashupati-cream-polychrome-mat', () =>
    new THREE.MeshStandardMaterial({
      normalMap: textures.sandstoneNormal,
      color: 0xe9d399,
      roughness: 0.74,
      metalness: 0.03,
    }),
  );

  const crimsonTrimMat = getCachedMaterial(textures, 'pashupati-crimson-trim-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x99201c,
      roughness: 0.66,
      metalness: 0.05,
    }),
  );

  const wroughtIronMat = getCachedMaterial(textures, 'pashupati-wrought-iron-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x22262d,
      roughness: 0.42,
      metalness: 0.86,
    }),
  );

  const agedBronzeMat = getCachedMaterial(textures, 'pashupati-aged-bronze-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x8f6b3d,
      roughness: 0.38,
      metalness: 0.80,
      envMapIntensity: 0.75,
    }),
  );

  const blackBasaltMat = getCachedMaterial(textures, 'pashupati-black-basalt-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x23262b,
      roughness: 0.28,
      metalness: 0.16,
    }),
  );

  const sandstoneCopingAlbedo = getCachedTexture('pashupati-sandstone-coping-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#cbb896';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 4200; i++) {
      const px = hash2d(i, 7, 907) * s;
      const py = hash2d(i, 17, 919) * s;
      const r = 1 + hash2d(i, 29, 929) * 5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(232,216,184,0.09)' : 'rgba(138,118,86,0.09)';
      for (const ox of [-s, 0, s]) {
        for (const oy of [-s, 0, s]) {
          const x = px + ox;
          const y = py + oy;
          if (x < -r || x > s + r || y < -r || y > s + r) continue;
          ctx.fillRect(x, y, r, r * 0.75);
        }
      }
    }
    return buildTex(c, true, 2, 2);
  });

  const sandstoneCopingMat = getCachedMaterial(textures, 'pashupati-sandstone-coping-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: sandstoneCopingAlbedo,
      normalMap: whitePlasterNormal,
      normalScale: new THREE.Vector2(0.42, 0.42),
      color: 0xffffff,
      roughness: 0.76,
      metalness: 0.03,
    }),
  );

  const toranaGildedMat = getCachedMaterial(textures, 'pashupati-torana-gilded-mat', () =>
    new THREE.MeshStandardMaterial({
      map: silverAlbedo,
      normalMap: silverNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0xf6ce58,
      metalness: 0.92,
      roughness: 0.22,
    }),
  );

  const shivaMuralMat = getCachedMaterial(textures, 'pashupati-shiva-mural-mat', () =>
    new THREE.MeshStandardMaterial({
      map: shivaMuralTex,
      roughness: 0.48,
      metalness: 0.06,
    }),
  );

  const signboardMat = getCachedMaterial(textures, 'pashupati-unesco-sign-mat', () =>
    new THREE.MeshStandardMaterial({
      map: signboardTex,
      roughness: 0.42,
      metalness: 0.22,
    }),
  );

  const crimsonClothMat = getCachedMaterial(textures, 'pashupati-crimson-cloth-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const marigoldMat = getCachedMaterial(textures, 'pashupati-marigold-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.16,
      roughness: 0.72,
    }),
  );

  const belLeafMat = getCachedMaterial(textures, 'pashupati-bel-leaf-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x2f7d32,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const sindoorMat = getCachedMaterial(textures, 'pashupati-sindoor-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.14,
      roughness: 0.88,
    }),
  );

  // =========================================================================
  // 9. PASCHIM DWAR ULTRA-DETAILED GATEHOUSE TEXTURES & MATERIALS
  // =========================================================================
  const gateStuccoTex = getCachedTexture('pashupati-gate-stucco-albedo-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#e5dcc1';
    ctx.fillRect(0, 0, s, s);
    // Fine toroidally wrapped hand-troweled Nepali lime-plaster patina (zero clipped horizontal edges!)
    for (let i = 0; i < 4800; i++) {
      const px = hash2d(i, 11, 301) * s;
      const py = hash2d(i, 17, 307) * s;
      const w = 2.5 + hash2d(i, 23, 311) * 11;
      const h = 1.5 + hash2d(i, 31, 313) * 5;
      const ang = hash2d(i, 43, 317) * Math.PI;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(255,251,238,0.055)'
          : i % 3 === 1
            ? 'rgba(176,160,126,0.048)'
            : 'rgba(148,132,102,0.035)';
      for (const ox of [-s, 0, s]) {
        for (const oy of [-s, 0, s]) {
          const x = px + ox;
          const y = py + oy;
          if (x < -w || x > s + w || y < -w || y > s + w) continue;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
          ctx.restore();
        }
      }
    }
    return buildTex(c, true, 2, 2);
  });

  const gateStuccoNormal = getCachedTexture('pashupati-gate-stucco-normal-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 3600; i++) {
      const px = hash2d(i, 13, 401) * s;
      const py = hash2d(i, 19, 409) * s;
      const w = 2 + hash2d(i, 29, 419) * 8;
      const h = 1.2 + hash2d(i, 37, 421) * 3.5;
      const g = Math.round(124 + (i % 2 === 0 ? 11 : -11));
      ctx.fillStyle = `rgba(${g},${g},${g},0.14)`;
      for (const ox of [-s, 0, s]) {
        for (const oy of [-s, 0, s]) {
          const x = px + ox;
          const y = py + oy;
          if (x < -w || x > s + w || y < -w || y > s + w) continue;
          ctx.fillRect(x - w * 0.5, y - h * 0.5, w, h);
        }
      }
    }
    return buildTex(heightCanvasToNormal(c, 0.72), false, 2, 2);
  });

  const gateStuccoMat = getCachedMaterial(textures, 'pashupati-gate-stucco-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: gateStuccoTex,
      normalMap: gateStuccoNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );

  const gateDarkWoodMat = getCachedMaterial(textures, 'pashupati-gate-dark-wood-mat', () =>
    new THREE.MeshStandardMaterial({
      map: salWoodAlbedo,
      normalMap: salWoodNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0xd2a88e,
      roughness: 0.48,
      metalness: 0.06,
    }),
  );

  // Honed Kathmandu Basalt Grain (fine micro-chiseled mineral speckles, smooth honed patina)
  const gateBasaltAlbedo = getCachedTexture('pashupati-gate-basalt-grain-albedo-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#4e535b';
    ctx.fillRect(0, 0, s, s);
    let seed = 4192;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 12000; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      const sz = 0.7 + rnd() * 1.1;
      const v = Math.floor(64 + rnd() * 34);
      ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 8}, 0.24)`;
      ctx.fillRect(x, y, sz, sz);
    }
    return buildTex(c, true, 2, 2);
  });

  const gateBasaltHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    let seed = 7731;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 10000; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      const sz = 0.8 + rnd() * 1.0;
      const g = Math.floor(118 + rnd() * 20);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(x, y, sz, sz);
    }
    return c;
  })();

  const gateBasaltNormal = getCachedTexture('pashupati-gate-basalt-grain-normal-v3', () =>
    buildTex(heightCanvasToNormal(gateBasaltHeight, 0.75), false, 2, 2),
  );

  const gateBasaltShaftMat = getCachedMaterial(textures, 'pashupati-gate-basalt-shaft-mat-v4', () =>
    new THREE.MeshStandardMaterial({
      map: gateBasaltAlbedo,
      normalMap: gateBasaltNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      color: 0xc2c8d2,
      roughness: 0.44,
      metalness: 0.08,
    }),
  );

  const gateCapitalStoneMat = getCachedMaterial(textures, 'pashupati-gate-capital-stone-mat-v4', () =>
    new THREE.MeshStandardMaterial({
      map: gateBasaltAlbedo,
      normalMap: gateBasaltNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      color: 0x9ca3af,
      roughness: 0.46,
      metalness: 0.08,
    }),
  );

  // Mortar-free fine-grained carved Himalayan stone for Guardian Elephant & animal sculptures
  const sculptedElephantStoneMat = getCachedMaterial(textures, 'pashupati-sculpted-elephant-stone-mat', () =>
    new THREE.MeshStandardMaterial({
      map: gateBasaltAlbedo,
      normalMap: gateBasaltNormal,
      normalScale: new THREE.Vector2(0.16, 0.16),
      color: 0xc2c8d1,
      roughness: 0.68,
      metalness: 0.04,
    }),
  );

  const gateRoofSheetAlbedo = getCachedTexture('pashupati-gate-roof-sheet-albedo', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#ddd1b2';
    ctx.fillRect(0, 0, s, s);
    const seams = 16;
    const sw = s / seams;
    for (let i = 0; i < seams; i++) {
      const x = i * sw;
      ctx.fillStyle = 'rgba(130, 118, 92, 0.26)';
      ctx.fillRect(x, 0, 4, s);
      ctx.fillStyle = 'rgba(255, 250, 236, 0.32)';
      ctx.fillRect(x + 4, 0, 3, s);
    }
    return buildTex(c, true, 3, 2);
  });

  const gateRoofSheetHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    const seams = 16;
    const sw = s / seams;
    for (let i = 0; i < seams; i++) {
      ctx.fillStyle = '#e8e8e8';
      ctx.fillRect(i * sw, 0, 5, s);
    }
    return c;
  })();

  const gateRoofSheetNormal = getCachedTexture('pashupati-gate-roof-sheet-normal', () =>
    buildTex(heightCanvasToNormal(gateRoofSheetHeight, 2.2), false, 3, 2),
  );

  const gateRoofSheetMat = getCachedMaterial(textures, 'pashupati-gate-roof-sheet-mat', () =>
    new THREE.MeshStandardMaterial({
      map: gateRoofSheetAlbedo,
      normalMap: gateRoofSheetNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0xffffff,
      roughness: 0.54,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }),
  );

  // Devanagari Entrance Signboard: "卐 श्री पशुपतिनाथ मन्दिर 卐"
  const gateSignboardTex = getCachedTexture('pashupati-gate-devanagari-sign', () => {
    const [c, ctx] = makeCanvas(1024, 256);
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#184b32');
    bg.addColorStop(0.5, '#226543');
    bg.addColorStop(1, '#14412b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 256);

    // Ornate golden double frame
    ctx.strokeStyle = '#e5b84b';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 1000, 232);
    ctx.strokeStyle = '#9e751d';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 976, 208);

    // Corner decorative lotus brackets
    ctx.fillStyle = '#f3cd62';
    ctx.font = 'bold 68px "Noto Sans Devanagari", "Kohinoor Devanagari", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 8;
    ctx.fillText('卐  श्री पशुपतिनाथ मन्दिर  卐', 512, 134);
    return buildTex(c, true, 1, 1, true);
  });

  const gateSignboardDevanagariMat = getCachedMaterial(textures, 'pashupati-gate-devanagari-mat', () =>
    new THREE.MeshStandardMaterial({
      map: gateSignboardTex,
      emissiveMap: gateSignboardTex,
      emissive: 0xffe49e,
      emissiveIntensity: 0.32,
      roughness: 0.36,
      metalness: 0.16,
    }),
  );

  // Upper Central Shiva Shrine Tableau Backdrop (Mt. Kailash + Ganga + Lingam + Detailed Blue Lord Shiva Bas-Relief)
  const gateShivaTableauTex = getCachedTexture('pashupati-gate-shiva-tableau-bg-v2', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#1d5ca0');
    sky.addColorStop(0.55, '#4b92cf');
    sky.addColorStop(1, '#9ad0f2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 1024);

    // Towering Himalayan Snow Peaks (Mt. Kailash) with layered rocky crags & snow cornices
    ctx.fillStyle = '#f5f9fe';
    ctx.beginPath();
    ctx.moveTo(0, 500);
    ctx.lineTo(95, 220);
    ctx.lineTo(175, 310);
    ctx.lineTo(295, 145);
    ctx.lineTo(395, 275);
    ctx.lineTo(525, 92);
    ctx.lineTo(660, 260);
    ctx.lineTo(790, 130);
    ctx.lineTo(905, 290);
    ctx.lineTo(1024, 175);
    ctx.lineTo(1024, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();

    // Cool indigo-blue alpine shadow facets & crag lines
    ctx.fillStyle = '#6093c2';
    for (const [px, py, rx, ry, bx, by] of [
      [95, 220, 175, 310, 130, 440],
      [295, 145, 395, 275, 330, 460],
      [525, 92, 660, 260, 560, 470],
      [790, 130, 905, 290, 825, 450],
    ]) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(rx, ry);
      ctx.lineTo(bx, by);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#386896';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(110 + i * 155, 200 + (i % 2) * 50);
      ctx.lineTo(155 + i * 155, 380);
      ctx.stroke();
    }

    // Lush dark-green pine & rhododendron foothills
    ctx.fillStyle = '#1b4f38';
    ctx.beginPath();
    ctx.moveTo(0, 510);
    ctx.quadraticCurveTo(230, 425, 512, 495);
    ctx.quadraticCurveTo(790, 430, 1024, 510);
    ctx.lineTo(1024, 1024);
    ctx.lineTo(0, 1024);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#266b4c';
    for (let px = 40; px < 1000; px += 52) {
      ctx.beginPath();
      ctx.moveTo(px, 510);
      ctx.lineTo(px + 22, 448 + (px % 3) * 12);
      ctx.lineTo(px + 44, 510);
      ctx.closePath();
      ctx.fill();
    }

    // Winding turquoise Ganga / Bagmati river with white foam streaks
    const river = ctx.createLinearGradient(0, 520, 0, 1024);
    river.addColorStop(0, '#62bfd4');
    river.addColorStop(0.5, '#3593ad');
    river.addColorStop(1, '#1d6984');
    ctx.fillStyle = river;
    ctx.beginPath();
    ctx.moveTo(430, 515);
    ctx.bezierCurveTo(640, 610, 960, 645, 1024, 710);
    ctx.lineTo(1024, 1024);
    ctx.lineTo(110, 1024);
    ctx.bezierCurveTo(240, 825, 410, 725, 360, 540);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(236, 252, 255, 0.62)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 20; i++) {
      const y = 585 + i * 21;
      const x = 310 + Math.sin(i * 0.85) * 135;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 95, y - 10, x + 195, y + 6);
      ctx.stroke();
    }

    // Left rocky shoreline & Detailed Shiva Lingam on Yoni Peetham
    const shore = ctx.createLinearGradient(0, 560, 340, 980);
    shore.addColorStop(0, '#5a6a5d');
    shore.addColorStop(1, '#2f3d33');
    ctx.fillStyle = shore;
    ctx.beginPath();
    ctx.moveTo(0, 550);
    ctx.quadraticCurveTo(280, 585, 365, 765);
    ctx.quadraticCurveTo(270, 915, 160, 1024);
    ctx.lineTo(0, 1024);
    ctx.closePath();
    ctx.fill();

    // Stone floor platform under Shiva & Lingam
    ctx.fillStyle = '#5f6f66';
    ctx.beginPath();
    ctx.ellipse(512, 922, 340, 55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shiva Lingam with Yoni Jalahari Spout on left bank
    ctx.fillStyle = '#252a30';
    ctx.beginPath();
    ctx.ellipse(225, 808, 86, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(275, 794, 58, 22);
    ctx.fillStyle = '#1b1f24';
    ctx.fillRect(193, 722, 64, 86);
    ctx.beginPath();
    ctx.arc(225, 722, 32, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    for (const ty of [730, 741, 752]) {
      ctx.beginPath();
      ctx.moveTo(205, ty);
      ctx.lineTo(245, ty);
      ctx.stroke();
    }
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(225, 692, 10, 0, Math.PI * 2);
    ctx.fill();

    // =========================================================================
    // STANDING FOUR-ARMED BLUE LORD SHIVA (HIGH-DETAIL PAINTED BAS-RELIEF)
    // =========================================================================
    const shivaSkin = ctx.createRadialGradient(488, 395, 25, 512, 460, 220);
    shivaSkin.addColorStop(0, '#5db9f5');
    shivaSkin.addColorStop(0.55, '#2b82c9');
    shivaSkin.addColorStop(1, '#184f88');

    // Bare feet & muscular calves standing gracefully on shore
    for (const lx of [474, 550]) {
      ctx.fillStyle = shivaSkin;
      ctx.beginPath();
      ctx.roundRect(lx - 22, 690, 44, 210, 18);
      ctx.fill();
      // Bare foot + gold anklet
      ctx.beginPath();
      ctx.ellipse(lx, 902, 28, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(lx - 22, 882);
      ctx.lineTo(lx + 22, 882);
      ctx.stroke();
    }

    // Tiger-skin & ivory pleated dhoti wrap
    const dhotiGrad = ctx.createLinearGradient(420, 535, 604, 735);
    dhotiGrad.addColorStop(0, '#fff7ed');
    dhotiGrad.addColorStop(0.45, '#fde68a');
    dhotiGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = dhotiGrad;
    ctx.beginPath();
    ctx.moveTo(436, 540);
    ctx.lineTo(588, 540);
    ctx.lineTo(604, 738);
    ctx.quadraticCurveTo(512, 765, 422, 738);
    ctx.closePath();
    ctx.fill();
    // Tiger-skin spots on upper hip wrap
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.moveTo(436, 535);
    ctx.lineTo(588, 535);
    ctx.lineTo(596, 622);
    ctx.quadraticCurveTo(512, 645, 430, 622);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#451a03';
    for (const [sx, sy] of [[462, 568], [505, 582], [548, 565], [482, 608], [534, 606], [570, 592]]) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 9, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Golden jeweled waist belt
    ctx.fillStyle = '#facc15';
    ctx.fillRect(435, 526, 154, 18);

    // Flowing four muscular azure-blue arms
    const drawShivaArm = (x1: number, y1: number, x2: number, y2: number, w: number) => {
      ctx.strokeStyle = '#2e88cf';
      ctx.lineCap = 'round';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = '#4bb2f2';
      ctx.beginPath();
      ctx.arc(x2, y2, w * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x2, y2, w * 0.46, 0, Math.PI * 2);
      ctx.stroke();
    };
    drawShivaArm(445, 365, 368, 290, 34); // upper left (blessing/mudra)
    drawShivaArm(579, 365, 656, 286, 34); // upper right (Kamandalu pot)
    drawShivaArm(440, 405, 374, 495, 34); // lower left (Rudraksha rosary)
    drawShivaArm(584, 405, 650, 488, 34); // lower right (holding Trishul shaft)

    // Tall Golden Trishul on right with Damaru drum
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(648, 905);
    ctx.lineTo(654, 150);
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(654, 182, 42, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(654, 108);
    ctx.lineTo(638, 160);
    ctx.lineTo(670, 160);
    ctx.closePath();
    ctx.fill();
    // Damaru drum tied below trident prongs
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(626, 232);
    ctx.lineTo(682, 250);
    ctx.lineTo(626, 268);
    ctx.lineTo(682, 232);
    ctx.closePath();
    ctx.fill();

    // Golden Kamandalu water pot in upper right hand
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(672, 272, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(664, 242, 16, 16);

    // Muscular blue torso with chest shading & sacred white Tripundra stripes
    ctx.fillStyle = shivaSkin;
    ctx.beginPath();
    ctx.moveTo(432, 342);
    ctx.quadraticCurveTo(512, 326, 592, 342);
    ctx.lineTo(578, 530);
    ctx.lineTo(446, 530);
    ctx.closePath();
    ctx.fill();

    // Rudraksha necklaces & cobra serpent coiled around Shiva's neck
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(512, 430, 56, 86, 0, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(512, 340, 44, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Sacred Tripundra ash stripes on chest
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.lineWidth = 4;
    for (const cy of [375, 386, 397]) {
      ctx.beginPath();
      ctx.moveTo(476, cy);
      ctx.lineTo(548, cy);
      ctx.stroke();
    }

    // Head, serene expressive face, Third Eye & Jata hair bun with crescent moon
    ctx.fillStyle = '#1f1614';
    ctx.beginPath();
    ctx.arc(512, 230, 38, 0, Math.PI * 2); // top Jata hair bun
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(512, 275, 54, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glowing silver crescent moon in hair
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(482, 240, 16, 0.75 * Math.PI, 1.75 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = shivaSkin;
    ctx.beginPath();
    ctx.ellipse(512, 286, 44, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    // Expressive eyes, eyebrows, third eye & calm smile
    for (const sx of [-1, 1]) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(512 + sx * 17, 274, 11, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(512 + sx * 17, 282, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(512 + sx * 17, 282, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(512, 266, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(512, 306, 12, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // Ornate carved dark border frame
    ctx.strokeStyle = '#261a14';
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, 1000, 1000);
    return buildTex(c, true, 1, 1, true);
  });

  const gateShivaTableauHeight = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#555555';
    ctx.fillRect(0, 0, 512, 512);
    // Raised mountain relief
    ctx.fillStyle = '#8c8c8c';
    ctx.beginPath();
    ctx.moveTo(0, 260);
    ctx.lineTo(150, 72);
    ctx.lineTo(262, 46);
    ctx.lineTo(395, 65);
    ctx.lineTo(512, 260);
    ctx.closePath();
    ctx.fill();
    // Raised Shiva bas-relief figure silhouette
    ctx.fillStyle = '#ebebeb';
    ctx.beginPath();
    ctx.ellipse(256, 250, 58, 125, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(256, 142, 30, 0, Math.PI * 2);
    ctx.fill();
    // Raised Lingam relief on left
    ctx.fillStyle = '#d4d4d4';
    ctx.beginPath();
    ctx.ellipse(112, 404, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(96, 360, 32, 44);
    return c;
  })();

  const gateShivaTableauNormal = getCachedTexture('pashupati-gate-shiva-tableau-normal-v2', () =>
    buildTex(heightCanvasToNormal(gateShivaTableauHeight, 2.2), false, 1, 1, true),
  );

  const gateShivaTableauMat = getCachedMaterial(textures, 'pashupati-gate-shiva-tableau-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: gateShivaTableauTex,
      normalMap: gateShivaTableauNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.44,
      metalness: 0.05,
    }),
  );

  // Flanking Vertical Poorna Kalash & Intricate Floral Vine Panels
  const gateKalashFloralTex = getCachedTexture('pashupati-gate-kalash-floral-v2', () => {
    const [c, ctx] = makeCanvas(512, 1024);
    ctx.fillStyle = '#f2ede0';
    ctx.fillRect(0, 0, 512, 1024);

    // Layered shaded multi-petal lotus base at bottom
    for (let i = -4; i <= 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e0534d' : '#f48fb1';
      ctx.beginPath();
      ctx.ellipse(256 + i * 24, 875, 22, 48, i * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(256, 845, 95, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ornate Brass/Gold Poorna Kalash Urn with Peacock-Blue & Crimson Decorative Bands
    const urn = ctx.createLinearGradient(155, 600, 357, 790);
    urn.addColorStop(0, '#b45309');
    urn.addColorStop(0.35, '#fbbf24');
    urn.addColorStop(0.65, '#fde68a');
    urn.addColorStop(1, '#92400e');
    ctx.fillStyle = urn;
    ctx.beginPath();
    ctx.ellipse(256, 712, 86, 98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Neck & flaring rim
    ctx.fillStyle = urn;
    ctx.fillRect(210, 578, 92, 54);
    ctx.beginPath();
    ctx.ellipse(256, 578, 66, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Decorative turquoise & crimson waist bands
    ctx.fillStyle = '#1e5e96';
    ctx.fillRect(172, 694, 168, 26);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(184, 720, 144, 14);
    // Mango leaf fan + sacred coconut crowning the Poorna Kalash
    ctx.fillStyle = '#15803d';
    for (const a of [-0.65, -0.32, 0, 0.32, 0.65]) {
      ctx.beginPath();
      ctx.ellipse(256 + Math.sin(a) * 46, 560 - Math.cos(a) * 16, 14, 34, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(256, 562, 22, 0, Math.PI * 2);
    ctx.fill();

    // Symmetrical curling dark-green Newari acanthus vines rising upward
    ctx.strokeStyle = '#144d2f';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256, 540);
      ctx.bezierCurveTo(256 + side * 145, 460, 256 - side * 78, 345, 256 + side * 130, 215);
      ctx.quadraticCurveTo(256 + side * 52, 115, 256, 62);
      ctx.stroke();

      // Secondary curling tendrils & shaded serrated leaves
      for (const [ly, dx] of [[440, 110], [340, 125], [240, 118], [140, 82]]) {
        ctx.strokeStyle = '#1a5e3a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(256 + side * (dx * 0.4), ly);
        ctx.quadraticCurveTo(256 + side * (dx + 20), ly - 24, 256 + side * dx, ly - 52);
        ctx.stroke();

        ctx.fillStyle = '#257042';
        ctx.beginPath();
        ctx.ellipse(256 + side * dx, ly - 52, 22, 10, side * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rich multi-layered blooming lotus blossoms along the vine
    const blossoms: Array<[number, number, string, string]> = [
      [256, 468, '#dc2626', '#fca5a5'],
      [148, 378, '#2563eb', '#93c5fd'],
      [364, 378, '#2563eb', '#93c5fd'],
      [256, 295, '#ea580c', '#fdba74'],
      [162, 192, '#dc2626', '#fca5a5'],
      [350, 192, '#dc2626', '#fca5a5'],
      [256, 98, '#d97706', '#fde047'],
    ];
    for (const [bx, by, col, inner] of blossoms) {
      ctx.fillStyle = col;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(bx + Math.cos(a) * 16, by + Math.sin(a) * 16, 13, 8, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#261a14';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 1010);
    return buildTex(c, true, 1, 1, true);
  });

  const gateKalashFloralHeight = (() => {
    const [c, ctx] = makeCanvas(256, 512);
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, 256, 512);
    // Raised Poorna Kalash urn & lotus relief
    ctx.fillStyle = '#e5e5e5';
    ctx.beginPath();
    ctx.ellipse(128, 356, 44, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(104, 286, 48, 30);
    ctx.beginPath();
    ctx.ellipse(128, 438, 52, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Raised blossoms along vine
    ctx.fillStyle = '#d4d4d4';
    for (const [bx, by] of [[128, 234], [74, 189], [182, 189], [128, 148], [81, 96], [175, 96], [128, 49]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  })();

  const gateKalashFloralNormal = getCachedTexture('pashupati-gate-kalash-floral-normal-v2', () =>
    buildTex(heightCanvasToNormal(gateKalashFloralHeight, 1.8), false, 1, 1, true),
  );

  const gateKalashFloralMat = getCachedMaterial(textures, 'pashupati-gate-kalash-floral-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: gateKalashFloralTex,
      normalMap: gateKalashFloralNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.50,
      metalness: 0.08,
    }),
  );

  // Horizontal Symmetrical Newari Vine & Lotus Frieze below Shiva Mural
  const gateVineFriezeTex = getCachedTexture('pashupati-gate-vine-frieze-v2', () => {
    const [c, ctx] = makeCanvas(1024, 256);
    ctx.fillStyle = '#f2ede0';
    ctx.fillRect(0, 0, 1024, 256);

    // Symmetrical curling dark-green Newari acanthus scrollwork radiating from center
    ctx.strokeStyle = '#143d25';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(512, 128);
      ctx.bezierCurveTo(512 + sx * 120, 32, 512 + sx * 220, 224, 512 + sx * 340, 120);
      ctx.bezierCurveTo(512 + sx * 410, 56, 512 + sx * 440, 192, 512 + sx * 475, 135);
      ctx.stroke();

      // Secondary inner scroll loops & carved leaf sprays
      for (const ox of [155, 315, 430]) {
        ctx.beginPath();
        ctx.arc(512 + sx * ox, ox === 315 ? 148 : 98, 28, 0, Math.PI * 1.45);
        ctx.stroke();
        ctx.fillStyle = '#1f613b';
        ctx.beginPath();
        ctx.ellipse(512 + sx * (ox - 24), 165, 22, 9, sx * 0.4, 0, Math.PI * 2);
        ctx.ellipse(512 + sx * (ox + 26), 86, 22, 9, -sx * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const [fx, fy] of [
      [135, 118],
      [330, 146],
      [512, 128],
      [694, 146],
      [889, 118],
    ]) {
      ctx.fillStyle = '#dc2626';
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * 18, fy + Math.sin(a) * 18, 13, 8, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(fx, fy, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 1, 1, true);
  });

  const gateVineFriezeHeight = (() => {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = '#686868';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#d4d4d4';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256, 64);
      ctx.bezierCurveTo(256 + sx * 60, 16, 256 + sx * 110, 112, 256 + sx * 170, 60);
      ctx.stroke();
    }
    ctx.fillStyle = '#efefef';
    for (const [fx, fy] of [[68, 59], [165, 73], [256, 64], [347, 73], [444, 59]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  })();

  const gateVineFriezeNormal = getCachedTexture('pashupati-gate-vine-frieze-normal-v2', () =>
    buildTex(heightCanvasToNormal(gateVineFriezeHeight, 1.8), false, 1, 1, true),
  );

  const gateVineFriezeMat = getCachedMaterial(textures, 'pashupati-gate-vine-frieze-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: gateVineFriezeTex,
      normalMap: gateVineFriezeNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.55,
      metalness: 0.05,
    }),
  );

  // Om Gable Sky-Blue & Layered Tibetan/Newari Auspicious Clouds Backdrop
  const gateOmGableTex = getCachedTexture('pashupati-gate-om-gable-v2', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#134987');
    sky.addColorStop(0.65, '#2570b8');
    sky.addColorStop(1, '#58a2e0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle golden sunbeam aura behind 3D Om
    const glow = ctx.createRadialGradient(512, 245, 25, 512, 245, 210);
    glow.addColorStop(0, 'rgba(255, 232, 148, 0.42)');
    glow.addColorStop(1, 'rgba(255, 232, 148, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 512);

    // Layered Tibetan/Newari stylized swirling cloud ribbons along bottom & side borders
    const drawCloudCluster = (cx: number, cy: number, scale: number) => {
      ctx.fillStyle = '#e8f4fd';
      ctx.strokeStyle = '#1a4c85';
      ctx.lineWidth = 4;
      for (const [ox, oy, r] of [
        [-26 * scale, 10 * scale, 26 * scale],
        [24 * scale, 10 * scale, 24 * scale],
        [0, -4 * scale, 32 * scale],
      ]) {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Inner blue spiral curl
      ctx.strokeStyle = '#2568ad';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 14 * scale, 0.2, Math.PI * 1.55);
      ctx.stroke();
    };
    for (let x = 60; x <= 965; x += 82) {
      drawCloudCluster(x, 458, 1.08);
    }
    for (let i = 0; i < 4; i++) {
      drawCloudCluster(135 + i * 76, 392 - i * 44, 0.85);
      drawCloudCluster(889 - i * 76, 392 - i * 44, 0.85);
    }
    return buildTex(c, true, 1, 1, true);
  });

  const gateOmGableMat = getCachedMaterial(textures, 'pashupati-gate-om-gable-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: gateOmGableTex,
      roughness: 0.54,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  // Royal-Blue Niche Sky Backing for Ganesha & Devi Bas-Reliefs
  const gateNicheSkyTex = getCachedTexture('pashupati-gate-niche-sky', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const g = ctx.createRadialGradient(256, 230, 20, 256, 256, 260);
    g.addColorStop(0, '#3085d6');
    g.addColorStop(0.55, '#195aa3');
    g.addColorStop(1, '#0f3b70');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Radiating gold halo lines
    ctx.strokeStyle = 'rgba(248, 206, 92, 0.28)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 55, 220 + Math.sin(a) * 55);
      ctx.lineTo(256 + Math.cos(a) * 230, 220 + Math.sin(a) * 230);
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1, true);
  });

  const gateNicheSkyMat = getCachedMaterial(textures, 'pashupati-gate-niche-sky-mat', () =>
    new THREE.MeshStandardMaterial({
      map: gateNicheSkyTex,
      roughness: 0.54,
      metalness: 0.04,
    }),
  );

  // Chandra (Moon) & Surya (Sun) Framed Polychrome Panels
  const gateChandraTex = getCachedTexture('pashupati-gate-chandra-v2', () => {
    const [c, ctx] = makeCanvas(512, 384);
    const sky = ctx.createRadialGradient(256, 185, 20, 256, 192, 260);
    sky.addColorStop(0, '#3689d6');
    sky.addColorStop(1, '#154e8c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#f2c74b';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 364);

    // Radiating faint silver stars
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (const [sx, sy] of [[80, 75], [430, 82], [95, 305], [415, 295]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing white crescent moon cradle curving underneath
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(256, 180, 126, 0.08 * Math.PI, 0.92 * Math.PI, false);
    ctx.arc(256, 125, 100, 0.88 * Math.PI, 0.12 * Math.PI, true);
    ctx.closePath();
    ctx.fill();

    // Serene moon face cradled inside crescent
    ctx.fillStyle = '#fff5e6';
    ctx.beginPath();
    ctx.arc(256, 174, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Eyes, eyebrows, red bindi & gentle smile
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.ellipse(234, 168, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(278, 168, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 188, 16, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(256, 148, 6, 0, Math.PI * 2);
    ctx.fill();
    return buildTex(c, true, 1, 1, true);
  });

  const gateSuryaTex = getCachedTexture('pashupati-gate-surya-v2', () => {
    const [c, ctx] = makeCanvas(512, 384);
    const sky = ctx.createRadialGradient(256, 192, 20, 256, 192, 260);
    sky.addColorStop(0, '#2d7dc9');
    sky.addColorStop(1, '#144985');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#f2c74b';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 364);

    // 16 pointed blazing vermilion & gold sun rays
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const r = i % 2 === 0 ? 142 : 82;
      const a = (i / 32) * Math.PI * 2;
      const x = 256 + Math.cos(a) * r;
      const y = 192 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Inner orange-gold halo
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(256, 192, 80, 0, Math.PI * 2);
    ctx.fill();

    // Serene golden sun face
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(256, 192, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.ellipse(234, 184, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(278, 184, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 204, 16, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(256, 165, 6, 0, Math.PI * 2);
    ctx.fill();
    return buildTex(c, true, 1, 1, true);
  });

  const gateChandraMat = getCachedMaterial(textures, 'pashupati-gate-chandra-mat', () =>
    new THREE.MeshStandardMaterial({
      map: gateChandraTex,
      roughness: 0.44,
      metalness: 0.06,
    }),
  );

  const gateSuryaMat = getCachedMaterial(textures, 'pashupati-gate-surya-mat', () =>
    new THREE.MeshStandardMaterial({
      map: gateSuryaTex,
      roughness: 0.44,
      metalness: 0.06,
    }),
  );

  // Rich Repousse Oxidized Dark-Bronze & Lahara-Scroll Tympanum Material (1024x512 matched to elliptical tympanum + Sobel normal map)
  const gateToranaBronzeAlbedo = getCachedTexture('pashupati-torana-bronze-albedo-v5', () => {
    const w = 1024;
    const h = 512;
    const [c, ctx] = makeCanvas(w, h);
    // Deep warm patinated cast-bronze background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.92, 36, w * 0.5, h * 0.78, w * 0.56);
    bg.addColorStop(0, '#3e250f');
    bg.addColorStop(0.55, '#2b1909');
    bg.addColorStop(1, '#1b0f05');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Hand-hammered antique bronze planishing dimples & fine patina grain
    for (let i = 0; i < 4200; i++) {
      const px = hash2d(i, 3, 611) * w;
      const py = hash2d(i, 7, 617) * h;
      const r = 1.5 + hash2d(i, 11, 619) * 2.4;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 86, 36, 0.08)' : 'rgba(16, 8, 3, 0.16)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = w * 0.5;
    const cy = h * 0.98;
    const aspectY = 0.96;

    // Subtle concentric repousse bronze ribs & elliptical lahara scrollwork matching tympanum arch
    for (let band = 1; band <= 5; band++) {
      const rx = band * 96;
      const ry = rx * aspectY;
      ctx.strokeStyle = 'rgba(122, 82, 32, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Undulating dark-bronze lahara vine scroll between ribs
      const midRx = rx - 48;
      const midRy = midRx * aspectY;
      const waveCount = 6 + band * 3;
      ctx.strokeStyle = 'rgba(140, 94, 36, 0.26)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let step = 0; step <= 112; step++) {
        const t = step / 112;
        const a = Math.PI + t * Math.PI;
        const wave = Math.sin(t * waveCount * Math.PI * 2) * 12;
        const vx = cx + Math.cos(a) * (midRx + wave);
        const vy = cy + Math.sin(a) * (midRy + wave * aspectY);
        if (step === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();

      // Subtle chased leaf curls & lotus buds nestled inside wave crests
      for (let k = 0; k < waveCount; k++) {
        const t = (k + 0.5) / waveCount;
        const a = Math.PI + t * Math.PI;
        const off = k % 2 === 0 ? -8 : 8;
        const px = cx + Math.cos(a) * (midRx + off);
        const py = cy + Math.sin(a) * (midRy + off * aspectY);

        ctx.strokeStyle = 'rgba(148, 100, 40, 0.24)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, py, 8, a, a + Math.PI * 1.45);
        ctx.stroke();

        ctx.fillStyle = 'rgba(132, 88, 34, 0.22)';
        ctx.beginPath();
        ctx.ellipse(
          px + Math.cos(a + 0.5) * 9,
          py + Math.sin(a + 0.5) * 9,
          7,
          3.2,
          a + 0.7,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    return buildTex(c, true, 1, 1, true);
  });

  const gateToranaBronzeHeight = (() => {
    const w = 1024;
    const h = 512;
    const [c, ctx] = makeCanvas(w, h);
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 3200; i++) {
      const px = hash2d(i, 5, 701) * w;
      const py = hash2d(i, 9, 709) * h;
      ctx.fillStyle = i % 2 === 0 ? '#444444' : '#2e2e2e';
      ctx.fillRect(px, py, 2, 2);
    }

    const cx = w * 0.5;
    const cy = h * 0.98;
    const aspectY = 0.96;

    // Two-pass soft bevel strokes so Sobel normal map renders smooth rounded hammered relief
    for (let band = 1; band <= 5; band++) {
      const rx = band * 96;
      const ry = rx * aspectY;
      for (const [col, lw] of [
        ['#6a6a6a', 9],
        ['#989898', 4],
      ] as Array<[string, number]>) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }

      const midRx = rx - 48;
      const midRy = midRx * aspectY;
      const waveCount = 6 + band * 3;
      for (const [col, lw] of [
        ['#6c6c6c', 8],
        ['#a4a4a4', 3.4],
      ] as Array<[string, number]>) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let step = 0; step <= 112; step++) {
          const t = step / 112;
          const a = Math.PI + t * Math.PI;
          const wave = Math.sin(t * waveCount * Math.PI * 2) * 12;
          const vx = cx + Math.cos(a) * (midRx + wave);
          const vy = cy + Math.sin(a) * (midRy + wave * aspectY);
          if (step === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }

      for (let k = 0; k < waveCount; k++) {
        const t = (k + 0.5) / waveCount;
        const a = Math.PI + t * Math.PI;
        const off = k % 2 === 0 ? -8 : 8;
        const px = cx + Math.cos(a) * (midRx + off);
        const py = cy + Math.sin(a) * (midRy + off * aspectY);
        ctx.strokeStyle = '#9a9a9a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(px, py, 8, a, a + Math.PI * 1.45);
        ctx.stroke();
      }
    }
    return c;
  })();

  const gateToranaBronzeNormal = getCachedTexture('pashupati-torana-bronze-normal-v5', () =>
    buildTex(heightCanvasToNormal(gateToranaBronzeHeight, 2.2), false, 1, 1, true),
  );

  const gateToranaBronzeMat = getCachedMaterial(textures, 'pashupati-gate-torana-bronze-mat-v5', () =>
    new THREE.MeshStandardMaterial({
      map: gateToranaBronzeAlbedo,
      normalMap: gateToranaBronzeNormal,
      normalScale: new THREE.Vector2(0.92, 0.92),
      color: 0xd4a656,
      metalness: 0.64,
      roughness: 0.52,
    }),
  );

  const gateSaffronMat = getCachedMaterial(textures, 'pashupati-gate-saffron-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe68a15,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );

  const gateIvoryMat = getCachedMaterial(textures, 'pashupati-gate-ivory-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf7efe0,
      roughness: 0.52,
      metalness: 0.04,
    }),
  );

  const gateShivaBlueMat = getCachedMaterial(textures, 'pashupati-gate-shiva-blue-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x3898d8,
      roughness: 0.48,
      metalness: 0.06,
    }),
  );

  const gateLotusPinkMat = getCachedMaterial(textures, 'pashupati-gate-lotus-pink-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd94645,
      roughness: 0.60,
      metalness: 0.03,
    }),
  );

  // Ultra-detailed Painted Polychrome Bas-Relief Texture for Lord Ganesha Shrine (North Bay)
  const gateGaneshaReliefTex = getCachedTexture('pashupati-gate-ganesha-relief-v1', () => {
    const W = 768;
    const H = 960;
    const [c, ctx] = makeCanvas(W, H);
    const sky = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.48, 520);
    sky.addColorStop(0, '#368ce0');
    sky.addColorStop(0.55, '#195aa3');
    sky.addColorStop(1, '#0e376b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Radiating golden aureole behind head
    ctx.strokeStyle = 'rgba(248, 206, 92, 0.34)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + Math.cos(a) * 80, 290 + Math.sin(a) * 80);
      ctx.lineTo(W * 0.5 + Math.cos(a) * 340, 290 + Math.sin(a) * 340);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.beginPath();
    ctx.arc(W * 0.5, 295, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8b93c';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Double-lotus pedestal cushion at base
    for (let i = -5; i <= 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e14d52' : '#f48fb1';
      ctx.beginPath();
      ctx.ellipse(W * 0.5 + i * 44, 835, 32, 60, i * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9b1c26';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 795, 225, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Saffron-gold pleated dhoti & crossed seated legs
    const dhoti = ctx.createLinearGradient(200, 620, 568, 810);
    dhoti.addColorStop(0, '#fbbf24');
    dhoti.addColorStop(0.5, '#f59e0b');
    dhoti.addColorStop(1, '#c2690a');
    ctx.fillStyle = dhoti;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 715, 200, 96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    for (let p = -4; p <= 4; p++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + p * 34, 648);
      ctx.quadraticCurveTo(W * 0.5 + p * 38, 725, W * 0.5 + p * 30, 792);
      ctx.stroke();
    }

    // Four ivory arms with golden bangles & sacred attributes
    const drawArm = (x1: number, y1: number, x2: number, y2: number, w: number) => {
      ctx.strokeStyle = '#efe5d4';
      ctx.lineCap = 'round';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = '#efe5d4';
      ctx.beginPath();
      ctx.arc(x2, y2, w * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x2, y2, w * 0.52, 0, Math.PI * 2);
      ctx.stroke();
    };
    drawArm(275, 465, 165, 360, 42); // upper left (axe/parashu)
    drawArm(493, 465, 603, 360, 42); // upper right (noose/lotus)
    drawArm(265, 530, 175, 635, 44); // lower left (blessing/tusk)
    drawArm(503, 530, 595, 630, 44); // lower right (modak bowl)

    // Parashu golden axe & Pasha noose attributes
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(155, 420);
    ctx.lineTo(140, 225);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(142, 235);
    ctx.quadraticCurveTo(90, 255, 110, 315);
    ctx.lineTo(146, 290);
    ctx.closePath();
    ctx.fill();
    // Modak bowl in lower right palm
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(595, 622, 32, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(595, 610, 20, 0, Math.PI * 2);
    ctx.fill();

    // Ivory belly & chest torso
    const skinGrad = ctx.createRadialGradient(W * 0.5 - 24, 510, 25, W * 0.5, 535, 170);
    skinGrad.addColorStop(0, '#fff9ef');
    skinGrad.addColorStop(0.65, '#ede2d0');
    skinGrad.addColorStop(1, '#cbbba3');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 540, 134, 148, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden sacred thread & flower garland
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 515, 92, 128, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(315, 428);
    ctx.quadraticCurveTo(395, 550, 480, 620);
    ctx.stroke();

    // Large shaded elephant ears with golden ear studs
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#e7dac5';
      ctx.beginPath();
      ctx.ellipse(W * 0.5 + sx * 124, 328, 62, 92, sx * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e89ca8';
      ctx.beginPath();
      ctx.ellipse(W * 0.5 + sx * 120, 336, 36, 56, sx * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Elephant Head
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.arc(W * 0.5, 322, 96, 0, Math.PI * 2);
    ctx.fill();

    // Almond eyes, curved brows & red tilak
    for (const sx of [-1, 1]) {
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(W * 0.5 + sx * 42, 296, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(W * 0.5 + sx * 42, 312, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 274, 7, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curved elephant trunk + tusks
    ctx.strokeStyle = '#f5ecdd';
    ctx.lineWidth = 38;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 332);
    ctx.bezierCurveTo(W * 0.5 + 8, 410, W * 0.5 + 56, 445, W * 0.5 + 86, 405);
    ctx.stroke();
    ctx.fillStyle = '#fffdf7';
    for (const [tx, len] of [[-46, 48], [46, 28]]) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + tx, 365);
      ctx.lineTo(W * 0.5 + tx * 1.35, 365 + len);
      ctx.lineTo(W * 0.5 + tx * 0.72, 378);
      ctx.closePath();
      ctx.fill();
    }

    // Ornate 3-Tier Golden Mukut Crown with Ruby & Emerald Gems
    const crownGrad = ctx.createLinearGradient(300, 100, 468, 250);
    crownGrad.addColorStop(0, '#ca8a04');
    crownGrad.addColorStop(0.5, '#fde047');
    crownGrad.addColorStop(1, '#a16207');
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(302, 248);
    ctx.lineTo(332, 165);
    ctx.lineTo(384, 92);
    ctx.lineTo(436, 165);
    ctx.lineTo(466, 248);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(384, 212, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    for (const gx of [334, 434]) {
      ctx.beginPath();
      ctx.arc(gx, 222, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sacred Mushika (Mouse) at bottom left of lotus base
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.ellipse(215, 868, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(246, 858, 14, 0, Math.PI * 2);
    ctx.fill();

    return buildTex(c, true, 1, 1, true);
  });

  // Ultra-detailed Painted Polychrome Bas-Relief Texture for Devi / Bhairav Shrine (South Bay)
  const gateDeviReliefTex = getCachedTexture('pashupati-gate-devi-relief-v1', () => {
    const W = 768;
    const H = 960;
    const [c, ctx] = makeCanvas(W, H);
    const sky = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.48, 520);
    sky.addColorStop(0, '#2d7fd1');
    sky.addColorStop(0.55, '#174e91');
    sky.addColorStop(1, '#0b2d59');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Radiating gold halo
    ctx.strokeStyle = 'rgba(248, 206, 92, 0.34)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + Math.cos(a) * 80, 290 + Math.sin(a) * 80);
      ctx.lineTo(W * 0.5 + Math.cos(a) * 340, 290 + Math.sin(a) * 340);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.beginPath();
    ctx.arc(W * 0.5, 295, 132, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Double-lotus pedestal
    for (let i = -5; i <= 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f472b6';
      ctx.beginPath();
      ctx.ellipse(W * 0.5 + i * 44, 835, 32, 60, i * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 795, 225, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gold-bordered saffron silk garment & seated crossed legs
    const robe = ctx.createLinearGradient(210, 620, 558, 810);
    robe.addColorStop(0, '#f59e0b');
    robe.addColorStop(0.5, '#d97706');
    robe.addColorStop(1, '#92400e');
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 715, 195, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Four vermilion-crimson arms with golden bangles & sacred weapons
    const drawArm = (x1: number, y1: number, x2: number, y2: number, w: number) => {
      ctx.strokeStyle = '#b91c1c';
      ctx.lineCap = 'round';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(x2, y2, w * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x2, y2, w * 0.52, 0, Math.PI * 2);
      ctx.stroke();
    };
    drawArm(295, 455, 172, 345, 36);
    drawArm(473, 455, 595, 345, 36);
    drawArm(290, 520, 182, 622, 36);
    drawArm(478, 520, 586, 622, 36);

    // Golden Trishul held in right hand + Damaru / Sword in left
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(575, 760);
    ctx.lineTo(615, 200);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(614, 232, 38, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Vermilion-crimson Devi torso with ornate golden breastplate & garlands
    const skinGrad = ctx.createRadialGradient(W * 0.5 - 16, 485, 20, W * 0.5, 515, 145);
    skinGrad.addColorStop(0, '#ef4444');
    skinGrad.addColorStop(0.65, '#b91c1c');
    skinGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 525, 102, 138, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy golden necklaces & skull/flower garland
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(W * 0.5, 425, 62, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 525, 78, 122, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Expressive Devi Head with 3 eyes, nose ring & fierce/serene smile
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.arc(W * 0.5, 315, 78, 0, Math.PI * 2);
    ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(W * 0.5 + sx * 30, 308, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(W * 0.5 + sx * 30, 308, 6, 0, Math.PI * 2);
      ctx.fill();
      // Gold hoop earrings
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(W * 0.5 + sx * 80, 336, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Third eye on forehead
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, 278, 6, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ornate 5-peaked Golden Mukut Crown
    const crownGrad = ctx.createLinearGradient(300, 100, 468, 250);
    crownGrad.addColorStop(0, '#ca8a04');
    crownGrad.addColorStop(0.5, '#fde047');
    crownGrad.addColorStop(1, '#a16207');
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(306, 252);
    ctx.lineTo(324, 178);
    ctx.lineTo(352, 204);
    ctx.lineTo(384, 104);
    ctx.lineTo(416, 204);
    ctx.lineTo(444, 178);
    ctx.lineTo(462, 252);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(384, 218, 13, 0, Math.PI * 2);
    ctx.fill();

    return buildTex(c, true, 1, 1, true);
  });

  const gateDeityReliefHeight = (() => {
    const [c, ctx] = makeCanvas(384, 480);
    ctx.fillStyle = '#525252';
    ctx.fillRect(0, 0, 384, 480);
    // Raised central deity silhouette + lotus throne + golden Mukut crown
    ctx.fillStyle = '#e5e5e5';
    ctx.beginPath();
    ctx.ellipse(192, 360, 102, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(192, 265, 64, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(192, 160, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f8f8';
    ctx.beginPath();
    ctx.moveTo(150, 128);
    ctx.lineTo(192, 48);
    ctx.lineTo(234, 128);
    ctx.closePath();
    ctx.fill();
    return c;
  })();

  const gateDeityReliefNormal = getCachedTexture('pashupati-gate-deity-relief-normal-v2', () =>
    buildTex(heightCanvasToNormal(gateDeityReliefHeight, 2.2), false, 1, 1, true),
  );

  const gateGaneshaReliefMat = getCachedMaterial(textures, 'pashupati-gate-ganesha-relief-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: gateGaneshaReliefTex,
      normalMap: gateDeityReliefNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.42,
      metalness: 0.08,
    }),
  );

  const gateDeviReliefMat = getCachedMaterial(textures, 'pashupati-gate-devi-relief-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: gateDeviReliefTex,
      normalMap: gateDeityReliefNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.42,
      metalness: 0.08,
    }),
  );

  // Carved Newari Stone Relief Texture (lotus petals, pearl beads & diamond filigree)
  const deepstambhaStoneReliefHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, s, s);
    // Subtle mineral chisel grain
    for (let i = 0; i < 4500; i++) {
      const px = hash2d(i, 7, 503) * s;
      const py = hash2d(i, 13, 509) * s;
      const v = Math.round(104 + hash2d(i, 19, 521) * 24);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(px, py, 1.5, 1.5);
    }
    // Top & bottom pearl-bead borders
    for (const by of [28, s - 28]) {
      ctx.fillStyle = '#525252';
      ctx.fillRect(0, by - 14, s, 28);
      for (let bx = 16; bx < s; bx += 32) {
        const g = ctx.createRadialGradient(bx, by, 1, bx, by, 11);
        g.addColorStop(0, '#ededed');
        g.addColorStop(0.65, '#b6b6b6');
        g.addColorStop(1, '#585858');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Repeating carved vertical lotus-flute & floral vine band across center
    const cols = 8;
    const cw = s / cols;
    for (let i = 0; i < cols; i++) {
      const cx = (i + 0.5) * cw;
      ctx.fillStyle = '#4c4c4c';
      ctx.beginPath();
      ctx.moveTo(cx, 72);
      ctx.quadraticCurveTo(cx + cw * 0.42, 175, cx + cw * 0.36, 420);
      ctx.lineTo(cx - cw * 0.36, 420);
      ctx.quadraticCurveTo(cx - cw * 0.42, 175, cx, 72);
      ctx.closePath();
      ctx.fill();

      const pg = ctx.createLinearGradient(cx - cw * 0.3, 0, cx + cw * 0.3, 0);
      pg.addColorStop(0, '#626262');
      pg.addColorStop(0.5, '#dcdcdc');
      pg.addColorStop(1, '#626262');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(cx, 84);
      ctx.quadraticCurveTo(cx + cw * 0.32, 185, cx + cw * 0.27, 412);
      ctx.lineTo(cx - cw * 0.27, 412);
      ctx.quadraticCurveTo(cx - cw * 0.32, 185, cx, 84);
      ctx.closePath();
      ctx.fill();

      // Central lotus vein + diamond medallion
      ctx.strokeStyle = '#efefef';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, 96);
      ctx.lineTo(cx, 405);
      ctx.stroke();

      ctx.fillStyle = '#eaeaea';
      ctx.beginPath();
      ctx.moveTo(cx, 224);
      ctx.lineTo(cx + 12, 256);
      ctx.lineTo(cx, 288);
      ctx.lineTo(cx - 12, 256);
      ctx.closePath();
      ctx.fill();
    }
    return c;
  })();

  const deepstambhaStoneReliefAlbedo = getCachedTexture('pashupati-deepstambha-stone-albedo', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#606670';
    ctx.fillRect(0, 0, s, s);
    const cols = 8;
    const cw = s / cols;
    for (let i = 0; i < cols; i++) {
      const cx = (i + 0.5) * cw;
      ctx.fillStyle = '#484d55';
      ctx.fillRect(i * cw, 0, 3, s);
      const lg = ctx.createLinearGradient(cx - cw * 0.28, 0, cx + cw * 0.28, 0);
      lg.addColorStop(0, '#555b65');
      lg.addColorStop(0.5, '#7c838e');
      lg.addColorStop(1, '#555b65');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(cx, 84);
      ctx.quadraticCurveTo(cx + cw * 0.30, 185, cx + cw * 0.25, 412);
      ctx.lineTo(cx - cw * 0.25, 412);
      ctx.quadraticCurveTo(cx - cw * 0.30, 185, cx, 84);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 6500; i++) {
      const px = hash2d(i, 3, 541) * s;
      const py = hash2d(i, 11, 547) * s;
      const v = Math.round(70 + hash2d(i, 17, 557) * 35);
      ctx.fillStyle = `rgba(${v},${v + 4},${v + 8},0.22)`;
      ctx.fillRect(px, py, 1.3, 1.3);
    }
    return buildTex(c, true, 1, 1);
  });

  const deepstambhaStoneReliefNormal = getCachedTexture('pashupati-deepstambha-stone-normal', () =>
    buildTex(heightCanvasToNormal(deepstambhaStoneReliefHeight, 1.8), false, 1, 1),
  );

  const deepstambhaCarvedStoneMat = getCachedMaterial(textures, 'pashupati-deepstambha-carved-stone-mat', () =>
    new THREE.MeshStandardMaterial({
      map: deepstambhaStoneReliefAlbedo,
      normalMap: deepstambhaStoneReliefNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.05,
    }),
  );

  // Repousse Panchadhatu Brass Relief (embossed lotus gadroons & beaded scrollwork)
  const deepstambhaBrassHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#6c6c6c';
    ctx.fillRect(0, 0, s, s);
    const cols = 12;
    const cw = s / cols;
    for (let i = 0; i < cols; i++) {
      const cx = (i + 0.5) * cw;
      const g = ctx.createLinearGradient(cx - cw * 0.42, 0, cx + cw * 0.42, 0);
      g.addColorStop(0, '#444444');
      g.addColorStop(0.5, '#eaeaea');
      g.addColorStop(1, '#444444');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.5, cw * 0.36, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const by of [36, s - 36]) {
      for (let bx = 12; bx < s; bx += 24) {
        const bg = ctx.createRadialGradient(bx, by, 1, bx, by, 9);
        bg.addColorStop(0, '#f4f4f4');
        bg.addColorStop(0.65, '#a8a8a8');
        bg.addColorStop(1, '#484848');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return c;
  })();

  const deepstambhaBrassAlbedo = getCachedTexture('pashupati-deepstambha-brass-albedo', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const bg = ctx.createLinearGradient(0, 0, 0, s);
    bg.addColorStop(0, '#d89b28');
    bg.addColorStop(0.45, '#f2c75c');
    bg.addColorStop(1, '#9e6a18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);
    const cols = 12;
    const cw = s / cols;
    for (let i = 0; i < cols; i++) {
      const cx = (i + 0.5) * cw;
      ctx.strokeStyle = 'rgba(72, 42, 10, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.5, cw * 0.36, s * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1);
  });

  const deepstambhaBrassNormal = getCachedTexture('pashupati-deepstambha-brass-normal', () =>
    buildTex(heightCanvasToNormal(deepstambhaBrassHeight, 2.0), false, 1, 1),
  );

  const deepstambhaRepousseBrassMat = getCachedMaterial(textures, 'pashupati-deepstambha-repousse-brass-mat', () =>
    new THREE.MeshStandardMaterial({
      map: deepstambhaBrassAlbedo,
      normalMap: deepstambhaBrassNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      color: 0xffffff,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  return {
    dachiAppaBrickMat,
    dachiAppaSootMat,
    gildedCopperRoofMat,
    gildedTrimMat,
    castGoldSculptureMat,
    castSilverSculptureMat,
    carvedSalWoodMat,
    salLatticeMat,
    graniteFlagstoneMat,
    granitePlinthMat,
    sculptedElephantStoneMat,
    sanctumFloorMat,
    repousseSilverMat,
    jhingatiTileMat,
    whitePlasterMat,
    creamPolychromeMat,
    crimsonTrimMat,
    wroughtIronMat,
    agedBronzeMat,
    blackBasaltMat,
    sandstoneCopingMat,
    toranaGildedMat,
    shivaMuralMat,
    signboardMat,
    crimsonClothMat,
    marigoldMat,
    belLeafMat,
    sindoorMat,
    gateStuccoMat,
    gateDarkWoodMat,
    gateBasaltShaftMat,
    gateCapitalStoneMat,
    gateRoofSheetMat,
    gateSignboardDevanagariMat,
    gateShivaTableauMat,
    gateKalashFloralMat,
    gateVineFriezeMat,
    gateOmGableMat,
    gateNicheSkyMat,
    gateChandraMat,
    gateSuryaMat,
    gateToranaBronzeMat,
    gateSaffronMat,
    gateIvoryMat,
    gateShivaBlueMat,
    gateLotusPinkMat,
    gateGaneshaReliefMat,
    gateDeviReliefMat,
    deepstambhaCarvedStoneMat,
    deepstambhaRepousseBrassMat,
  };
}
