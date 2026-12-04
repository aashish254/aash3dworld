import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PumdikotPbrMaterials } from './pumdikotTextures';

export interface GaneshPagodaRealMats {
  salWoodMat: THREE.MeshStandardMaterial;
  darkSalWoodMat: THREE.MeshStandardMaterial;
  jhingatiRoofMat: THREE.MeshStandardMaterial;
  jhingatiRidgeMat: THREE.MeshStandardMaterial;
  dachiBrickMat: THREE.MeshStandardMaterial;
  granitePlinthMat: THREE.MeshStandardMaterial;
  limestoneWallMat: THREE.MeshStandardMaterial;
  carvedStoneTrimMat: THREE.MeshStandardMaterial;
  sanctumInteriorMat: THREE.MeshStandardMaterial;
  antiqueGoldMat: THREE.MeshStandardMaterial;
  templeBrassMat: THREE.MeshStandardMaterial;
  castBronzeMat: THREE.MeshStandardMaterial;
  bellBronzeMat: THREE.MeshStandardMaterial;
  bellInteriorBronzeMat: THREE.MeshStandardMaterial;
  wroughtIronMat: THREE.MeshStandardMaterial;
  sindoorCrimsonMat: THREE.MeshStandardMaterial;
  zariGoldMat: THREE.MeshStandardMaterial;
  ivoryMat: THREE.MeshStandardMaterial;
  obsidianMat: THREE.MeshStandardMaterial;
  rubyGemMat: THREE.MeshPhysicalMaterial;
  emeraldGemMat: THREE.MeshPhysicalMaterial;
  turquoiseGemMat: THREE.MeshPhysicalMaterial;
  belLeafMat: THREE.MeshStandardMaterial;
  marigoldMat: THREE.MeshStandardMaterial;
  emberMat: THREE.MeshStandardMaterial;
}

function makeCanvasSafe(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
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

function hash2d(x: number, y: number, seed = 41): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const [nCan, nCtx] = makeCanvasSafe(w, h);
  if (!ctx) return nCan;
  const src = ctx.getImageData(0, 0, w, h).data;
  const dst = nCtx.createImageData(w, h);
  const sample = (px: number, py: number) => {
    const sx = ((px % w) + w) % w;
    const sy = ((py % h) + h) % h;
    return src[(sy * w + sx) * 4] / 255;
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
      dst.data[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      dst.data[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      dst.data[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      dst.data[i + 3] = 255;
    }
  }
  nCtx.putImageData(dst, 0, 0);
  return nCan;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildSalWoodPair(dark: boolean): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 256;
  const [col, cCtx] = makeCanvasSafe(w, h);
  const [hgt, hCtx] = makeCanvasSafe(w, h);

  cCtx.fillStyle = dark ? '#341a0d' : '#4f2a15';
  cCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, w, h);

  // Subtle oiled Sal timber grain streaks
  for (let i = 0; i < 160; i++) {
    const x = hash2d(i, 1, 17) * w;
    const width = 1.2 + hash2d(i, 2, 17) * 3.2;
    const tone = hash2d(i, 3, 17);
    const lShift = Math.round((tone - 0.5) * 26);
    const r = Math.max(12, Math.min(130, (dark ? 52 : 82) + lShift));
    const g = Math.max(8, Math.min(80, (dark ? 26 : 44) + Math.round(lShift * 0.55)));
    const b = Math.max(4, Math.min(48, (dark ? 13 : 22) + Math.round(lShift * 0.25)));
    cCtx.fillStyle = `rgba(${r},${g},${b},0.48)`;
    cCtx.fillRect(x, 0, width, h);

    const hv = 116 + Math.round(tone * 24);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, 0, width * 0.8, h);
  }

  // Plank joints + subtle carved chamfer grooves
  for (let px = 0; px < w; px += 64) {
    cCtx.fillStyle = 'rgba(18,8,3,0.45)';
    cCtx.fillRect(px, 0, 2, h);
    hCtx.fillStyle = '#404040';
    hCtx.fillRect(px, 0, 2, h);
  }

  return {
    map: finalizeTexture(col, 2, 2, true),
    normalMap: finalizeTexture(heightCanvasToNormal(hgt, 1.8), 2, 2, false),
  };
}

function buildJhingatiTerracottaPair(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 256;
  const [col, cCtx] = makeCanvasSafe(w, h);
  const [hgt, hCtx] = makeCanvasSafe(w, h);

  cCtx.fillStyle = '#7b3020';
  cCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = '#707070';
  hCtx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 8;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * ch;
      const v = hash2d(c, r, 53);
      const red = Math.round(112 + v * 34);
      const grn = Math.round(43 + v * 17);
      const blu = Math.round(28 + v * 12);
      cCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      cCtx.fillRect(x + 1, y + 1, cw - 2, ch - 2);

      // Subtle kiln edge darkening & moss whisper
      cCtx.fillStyle = 'rgba(35,14,9,0.22)';
      cCtx.fillRect(x, y + ch - 4, cw, 4);
      cCtx.fillRect(x + cw - 2, y, 2, ch);

      const grad = hCtx.createLinearGradient(x, y, x, y + ch);
      grad.addColorStop(0, '#9e9e9e');
      grad.addColorStop(0.84, '#d0d0d0');
      grad.addColorStop(1, '#3c3c3c');
      hCtx.fillStyle = grad;
      hCtx.fillRect(x + 1, y, cw - 2, ch);
      hCtx.fillStyle = '#4a4a4a';
      hCtx.fillRect(x, y, 2, ch);
    }
  }

  return {
    map: finalizeTexture(col, 3, 3, true),
    normalMap: finalizeTexture(heightCanvasToNormal(hgt, 2.2), 3, 3, false),
  };
}

function buildDachiAppaBrickPair(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 256;
  const [col, cCtx] = makeCanvasSafe(w, h);
  const [hgt, hCtx] = makeCanvasSafe(w, h);

  // Surkhi lime mortar background
  cCtx.fillStyle = '#bfb09b';
  cCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = '#484848';
  hCtx.fillRect(0, 0, w, h);

  const rows = 8;
  const cols = 4;
  const bh = h / rows;
  const bw = w / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const v = hash2d(c + 5, r, 91);
      const red = Math.round(130 + v * 26);
      const grn = Math.round(35 + v * 14);
      const blu = Math.round(25 + v * 10);
      cCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      cCtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);

      // Subtle glazed highlight along top edge of tapered Dachi-Appa brick
      cCtx.fillStyle = 'rgba(255,215,180,0.08)';
      cCtx.fillRect(x + 2, y + 2, bw - 4, 4);

      hCtx.fillStyle = '#c8c8c8';
      hCtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  return {
    map: finalizeTexture(col, 2, 2, true),
    normalMap: finalizeTexture(heightCanvasToNormal(hgt, 2.3), 2, 2, false),
  };
}

function buildStoneAshlarPair(
  baseRgb: [number, number, number],
  jitter: number,
  mortarRgb: string,
  repeat: [number, number],
): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 256;
  const [col, cCtx] = makeCanvasSafe(w, h);
  const [hgt, hCtx] = makeCanvasSafe(w, h);

  cCtx.fillStyle = mortarRgb;
  cCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = '#525252';
  hCtx.fillRect(0, 0, w, h);

  const rows = 4;
  const cols = 3;
  const bh = h / rows;
  const bw = w / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.45);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const v = hash2d(c + 9, r, 131);
      const d = Math.round((v - 0.5) * jitter);
      const cr = Math.max(40, Math.min(248, baseRgb[0] + d));
      const cg = Math.max(40, Math.min(248, baseRgb[1] + d));
      const cb = Math.max(40, Math.min(248, baseRgb[2] + d));
      cCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
      cCtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);

      // Mineral speckle
      for (let s = 0; s < 24; s++) {
        const sx = x + 3 + hash2d(c * 13 + s, r, 7) * (bw - 6);
        const sy = y + 3 + hash2d(c, r * 17 + s, 11) * (bh - 6);
        const darkDot = hash2d(s, c + r, 23) > 0.5;
        cCtx.fillStyle = darkDot ? 'rgba(40,36,30,0.12)' : 'rgba(255,250,240,0.12)';
        cCtx.fillRect(sx, sy, 2, 2);
      }

      const hv = 176 + Math.round((v - 0.5) * 24);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  return {
    map: finalizeTexture(col, repeat[0], repeat[1], true),
    normalMap: finalizeTexture(heightCanvasToNormal(hgt, 1.5), repeat[0], repeat[1], false),
  };
}

function buildFineChasedMetalNormalTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const [hgt, hCtx] = makeCanvasSafe(w, h);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, w, h);

  // Subtle horizontal lathe chasing lines + delicate micro-planishing (NO giant dimples)
  for (let y = 0; y < h; y += 2) {
    const shade = 124 + Math.round(Math.sin(y * 0.7) * 6 + (hash2d(y, 1, 77) - 0.5) * 6);
    hCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    hCtx.fillRect(0, y, w, 1);
  }
  for (let i = 0; i < 180; i++) {
    const px = hash2d(i, 3, 61) * w;
    const py = hash2d(i, 5, 61) * h;
    const v = 122 + Math.round(hash2d(i, 9, 61) * 14);
    hCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    hCtx.fillRect(px, py, 3, 2);
  }
  return finalizeTexture(heightCanvasToNormal(hgt, 0.35), 2, 2, false);
}

/**
 * Dedicated authentic Nepali Pagoda color scheme isolated strictly to the Ganesh Pagoda Shrine
 * so no other Pumdikot structure changes color.
 */
export function getGaneshPagodaRealMaterials(scopeMats: PumdikotPbrMaterials): GaneshPagodaRealMats {
  const texKey = (name: string) => `ganeshPagodaReal:tex:${name}`;
  const mat = <T extends THREE.Material>(name: string, factory: () => T): T =>
    getCachedMaterial(scopeMats, `ganeshPagodaReal:mat:${name}`, factory);

  const salMap = getCachedTexture(texKey('salMap'), () => buildSalWoodPair(false).map);
  const salNorm = getCachedTexture(texKey('salNorm'), () => buildSalWoodPair(false).normalMap);
  const darkSalMap = getCachedTexture(texKey('darkSalMap'), () => buildSalWoodPair(true).map);
  const darkSalNorm = getCachedTexture(texKey('darkSalNorm'), () => buildSalWoodPair(true).normalMap);

  const roofMap = getCachedTexture(texKey('jhingatiMap'), () => buildJhingatiTerracottaPair().map);
  const roofNorm = getCachedTexture(texKey('jhingatiNorm'), () => buildJhingatiTerracottaPair().normalMap);

  const brickMap = getCachedTexture(texKey('dachiBrickMap'), () => buildDachiAppaBrickPair().map);
  const brickNorm = getCachedTexture(texKey('dachiBrickNorm'), () => buildDachiAppaBrickPair().normalMap);

  const graniteMap = getCachedTexture(
    texKey('graniteMap'),
    () => buildStoneAshlarPair([132, 129, 122], 16, '#65625c', [2, 2]).map,
  );
  const graniteNorm = getCachedTexture(
    texKey('graniteNorm'),
    () => buildStoneAshlarPair([132, 129, 122], 16, '#65625c', [2, 2]).normalMap,
  );

  const limestoneMap = getCachedTexture(
    texKey('limestoneMap'),
    () => buildStoneAshlarPair([188, 178, 160], 14, '#a29580', [2, 2]).map,
  );
  const limestoneNorm = getCachedTexture(
    texKey('limestoneNorm'),
    () => buildStoneAshlarPair([188, 178, 160], 14, '#a29580', [2, 2]).normalMap,
  );

  const trimStoneMap = getCachedTexture(
    texKey('trimStoneMap'),
    () => buildStoneAshlarPair([160, 144, 123], 12, '#867661', [2, 2]).map,
  );
  const trimStoneNorm = getCachedTexture(
    texKey('trimStoneNorm'),
    () => buildStoneAshlarPair([160, 144, 123], 12, '#867661', [2, 2]).normalMap,
  );

  const interiorMap = getCachedTexture(
    texKey('interiorMap'),
    () => buildStoneAshlarPair([236, 226, 210], 8, '#c8bba7', [2, 2]).map,
  );
  const interiorNorm = getCachedTexture(
    texKey('interiorNorm'),
    () => buildStoneAshlarPair([236, 226, 210], 8, '#c8bba7', [2, 2]).normalMap,
  );

  const fineMetalNorm = getCachedTexture(texKey('fineMetalNorm'), buildFineChasedMetalNormalTexture);

  return {
    salWoodMat: mat(
      'salWood',
      () =>
        new THREE.MeshStandardMaterial({
          map: salMap,
          normalMap: salNorm,
          normalScale: new THREE.Vector2(0.75, 0.75),
          roughness: 0.56,
          metalness: 0.04,
        }),
    ),
    darkSalWoodMat: mat(
      'darkSalWood',
      () =>
        new THREE.MeshStandardMaterial({
          map: darkSalMap,
          normalMap: darkSalNorm,
          normalScale: new THREE.Vector2(0.75, 0.75),
          roughness: 0.60,
          metalness: 0.04,
        }),
    ),
    jhingatiRoofMat: mat(
      'jhingatiRoof',
      () =>
        new THREE.MeshStandardMaterial({
          map: roofMap,
          normalMap: roofNorm,
          normalScale: new THREE.Vector2(0.95, 0.95),
          roughness: 0.72,
          metalness: 0.04,
        }),
    ),
    jhingatiRidgeMat: mat(
      'jhingatiRidge',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x6f2618,
          normalMap: roofNorm,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughness: 0.66,
          metalness: 0.05,
        }),
    ),
    dachiBrickMat: mat(
      'dachiBrick',
      () =>
        new THREE.MeshStandardMaterial({
          map: brickMap,
          normalMap: brickNorm,
          normalScale: new THREE.Vector2(0.90, 0.90),
          roughness: 0.56,
          metalness: 0.05,
        }),
    ),
    granitePlinthMat: mat(
      'granitePlinth',
      () =>
        new THREE.MeshStandardMaterial({
          map: graniteMap,
          normalMap: graniteNorm,
          normalScale: new THREE.Vector2(0.72, 0.72),
          roughness: 0.74,
          metalness: 0.04,
        }),
    ),
    limestoneWallMat: mat(
      'limestoneWall',
      () =>
        new THREE.MeshStandardMaterial({
          map: limestoneMap,
          normalMap: limestoneNorm,
          normalScale: new THREE.Vector2(0.58, 0.58),
          roughness: 0.70,
          metalness: 0.03,
        }),
    ),
    carvedStoneTrimMat: mat(
      'carvedStoneTrim',
      () =>
        new THREE.MeshStandardMaterial({
          map: trimStoneMap,
          normalMap: trimStoneNorm,
          normalScale: new THREE.Vector2(0.65, 0.65),
          roughness: 0.68,
          metalness: 0.04,
        }),
    ),
    sanctumInteriorMat: mat(
      'sanctumInterior',
      () =>
        new THREE.MeshStandardMaterial({
          map: interiorMap,
          normalMap: interiorNorm,
          normalScale: new THREE.Vector2(0.42, 0.42),
          roughness: 0.66,
          metalness: 0.02,
        }),
    ),
    antiqueGoldMat: mat(
      'antiqueGold',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xf4bd38,
          normalMap: fineMetalNorm,
          normalScale: new THREE.Vector2(0.22, 0.22),
          metalness: 0.95,
          roughness: 0.14,
          envMapIntensity: 1.32,
        }),
    ),
    templeBrassMat: mat(
      'templeBrass',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xdca130,
          normalMap: fineMetalNorm,
          normalScale: new THREE.Vector2(0.26, 0.26),
          metalness: 0.92,
          roughness: 0.18,
          envMapIntensity: 1.26,
        }),
    ),
    castBronzeMat: mat(
      'castBronze',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x8f6626,
          normalMap: fineMetalNorm,
          normalScale: new THREE.Vector2(0.32, 0.32),
          metalness: 0.88,
          roughness: 0.25,
          envMapIntensity: 1.20,
        }),
    ),
    bellBronzeMat: mat(
      'bellBronze',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xb2802e,
          normalMap: fineMetalNorm,
          normalScale: new THREE.Vector2(0.26, 0.26),
          metalness: 0.91,
          roughness: 0.20,
          envMapIntensity: 1.26,
        }),
    ),
    bellInteriorBronzeMat: mat(
      'bellInteriorBronze',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x5c401a,
          metalness: 0.78,
          roughness: 0.46,
        }),
    ),
    wroughtIronMat: mat(
      'wroughtIron',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x28292e,
          metalness: 0.82,
          roughness: 0.38,
        }),
    ),
    sindoorCrimsonMat: mat(
      'sindoorCrimson',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x941818,
          roughness: 0.60,
          metalness: 0.04,
        }),
    ),
    zariGoldMat: mat(
      'zariGold',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xdba53c,
          roughness: 0.40,
          metalness: 0.48,
        }),
    ),
    ivoryMat: mat(
      'ivory',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xf4ecdc,
          roughness: 0.36,
          metalness: 0.04,
        }),
    ),
    obsidianMat: mat(
      'obsidian',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x141418,
          roughness: 0.18,
          metalness: 0.15,
        }),
    ),
    rubyGemMat: mat(
      'rubyGem',
      () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xa61036,
          roughness: 0.12,
          metalness: 0.10,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        }),
    ),
    emeraldGemMat: mat(
      'emeraldGem',
      () =>
        new THREE.MeshPhysicalMaterial({
          color: 0x057a55,
          roughness: 0.12,
          metalness: 0.10,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        }),
    ),
    turquoiseGemMat: mat(
      'turquoiseGem',
      () =>
        new THREE.MeshPhysicalMaterial({
          color: 0x0f7a96,
          roughness: 0.16,
          metalness: 0.08,
          clearcoat: 0.9,
          clearcoatRoughness: 0.10,
        }),
    ),
    belLeafMat: mat(
      'belLeaf',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x2c5c26,
          roughness: 0.52,
          metalness: 0.04,
        }),
    ),
    marigoldMat: mat(
      'marigold',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xe68b14,
          roughness: 0.56,
          metalness: 0.02,
        }),
    ),
    emberMat: mat(
      'ember',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x361809,
          roughness: 0.85,
          metalness: 0.05,
        }),
    ),
  };
}
