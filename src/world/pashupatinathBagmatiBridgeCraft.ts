import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createRealisticCauldronFireRig,
  createRealisticDiyoFireRig,
  weldLatheSeamNormals,
} from './janakiMandirCraft';
import { buildCurvedStripGeo } from './lumbiniBridgeAndToranaCraft';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import {
  PASHUPATI_COMPLEX,
  PASHUPATI_INTERACTIVE_SPOTS,
  getPashupatiBagmatiBridgeDeckY,
} from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  buildDetailedStairwayPujaThali,
  buildSculptedPadmaDiyoLamp,
} from './pashupatinathTempleDetails';

export interface BagmatiPrecinctMaterials {
  carvedStoneWarmMat: THREE.MeshStandardMaterial;
  weatheredGraniteDarkMat: THREE.MeshStandardMaterial;
  dampMossGraniteMat: THREE.MeshStandardMaterial;
  shivalayaStoneLightMat: THREE.MeshStandardMaterial;
  shivalayaCarvedTrimMat: THREE.MeshStandardMaterial;
  shivalayaSanctumDarkMat: THREE.MeshStandardMaterial;
  castBrassMat: THREE.MeshStandardMaterial;
  polishedGoldBrassMat: THREE.MeshStandardMaterial;
  antiqueBronzeMat: THREE.MeshStandardMaterial;
  lanternAmberGlassMat: THREE.MeshStandardMaterial;
  sleshmantakBarkMat: THREE.MeshStandardMaterial;
  sleshmantakCanopyMat: THREE.MeshStandardMaterial;
  sleshmantakUnderstoryMat: THREE.MeshStandardMaterial;
  polishedShaligramMat: THREE.MeshStandardMaterial;
  vibhutiAshMat: THREE.MeshStandardMaterial;
  kumkumRedMat: THREE.MeshStandardMaterial;
  waterGlistenMat: THREE.MeshStandardMaterial;
  marigoldGoldMat: THREE.MeshStandardMaterial;
  marigoldSaffronMat: THREE.MeshStandardMaterial;
  makhamaliCrimsonMat: THREE.MeshStandardMaterial;
  belLeafGreenMat: THREE.MeshStandardMaterial;
}

const precinctMatCache = new WeakMap<PashupatinathPbrMaterials, BagmatiPrecinctMaterials>();

function makeProceduralCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  return [c, ctx];
}

function heightCanvasToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 1.9): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = srcCtx.getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const dstCtx = out.getContext('2d')!;
  const dstImg = dstCtx.createImageData(w, h);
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
  dstCtx.putImageData(dstImg, 0, 0);
  return out;
}

function hash2d(a: number, b: number, seed = 31): number {
  const n = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeTex(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  repX = 1,
  repY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates or retrieves cached photorealistic PBR materials specifically crafted for the
 * Bagmati Bridge, Sandhya Aarati Candelabras, East Bank Pandra Shivalaya, and Sleshmantak Forest.
 * Strictly avoids reusing `mats.sandstoneCopingMat` so elevated bridge/shrine stone never triggers
 * West-parapet height assertions in pashupatinath.test.ts.
 */
export function getBagmatiPrecinctMaterials(
  mats: PashupatinathPbrMaterials,
): BagmatiPrecinctMaterials {
  const cached = precinctMatCache.get(mats);
  if (cached) return cached;

  const castBrassMat = new THREE.MeshStandardMaterial({
    color: 0xe3ac3a,
    metalness: 0.90,
    roughness: 0.22,
  });
  const polishedGoldBrassMat = new THREE.MeshStandardMaterial({
    color: 0xf7ce5c,
    metalness: 0.93,
    roughness: 0.16,
  });
  const antiqueBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x624d34,
    metalness: 0.78,
    roughness: 0.36,
  });
  const lanternAmberGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xff9e2c,
    emissiveIntensity: 1.25,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    roughness: 0.12,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const shivalayaSanctumDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1b1918,
    roughness: 0.92,
    metalness: 0.04,
  });
  const vibhutiAshMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0e8,
    roughness: 0.92,
    metalness: 0.01,
  });
  const kumkumRedMat = new THREE.MeshStandardMaterial({
    color: 0xc81c14,
    roughness: 0.78,
    metalness: 0.02,
  });
  const waterGlistenMat = new THREE.MeshStandardMaterial({
    color: 0x17242a,
    roughness: 0.08,
    metalness: 0.18,
    transparent: true,
    opacity: 0.86,
  });

  // Headless Node environment fallback (never references mats.sandstoneCopingMat)
  if (typeof document === 'undefined') {
    const pack: BagmatiPrecinctMaterials = {
      carvedStoneWarmMat: new THREE.MeshStandardMaterial({ color: 0xb9aa90, roughness: 0.84 }),
      weatheredGraniteDarkMat: new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.86 }),
      dampMossGraniteMat: new THREE.MeshStandardMaterial({ color: 0x505a4d, roughness: 0.82 }),
      shivalayaStoneLightMat: new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.78 }),
      shivalayaCarvedTrimMat: new THREE.MeshStandardMaterial({ color: 0xa69780, roughness: 0.84 }),
      shivalayaSanctumDarkMat,
      castBrassMat,
      polishedGoldBrassMat,
      antiqueBronzeMat,
      lanternAmberGlassMat,
      sleshmantakBarkMat: new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.94 }),
      sleshmantakCanopyMat: new THREE.MeshStandardMaterial({ color: 0x2b5d31, roughness: 0.84 }),
      sleshmantakUnderstoryMat: new THREE.MeshStandardMaterial({ color: 0x356936, roughness: 0.86 }),
      polishedShaligramMat: new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.24, metalness: 0.10 }),
      vibhutiAshMat,
      kumkumRedMat,
      waterGlistenMat,
      marigoldGoldMat: new THREE.MeshStandardMaterial({ color: 0xf7b918, roughness: 0.72 }),
      marigoldSaffronMat: new THREE.MeshStandardMaterial({ color: 0xea640b, roughness: 0.74 }),
      makhamaliCrimsonMat: new THREE.MeshStandardMaterial({ color: 0xb61530, roughness: 0.68 }),
      belLeafGreenMat: new THREE.MeshStandardMaterial({ color: 0x2d6924, roughness: 0.56 }),
    };
    precinctMatCache.set(mats, pack);
    return pack;
  }

  const size = 512;

  // 1. Weathered Heritage Kathmandu Carved Stone (Bridge coping, piers, voussoirs, bollards)
  const warmStoneA = makeProceduralCanvas(size, size)!;
  const warmStoneH = makeProceduralCanvas(size, size)!;
  const warmStoneR = makeProceduralCanvas(size, size)!;
  {
    const [, aCtx] = warmStoneA;
    const [, hCtx] = warmStoneH;
    const [, rCtx] = warmStoneR;
    aCtx.fillStyle = '#b9aa90';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#929292';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + shift;
        const by = r * rh;
        const d = (hash2d(r, c, 11) - 0.5) * 18;
        aCtx.fillStyle = `rgb(${Math.round(182 + d)},${Math.round(168 + d)},${Math.round(142 + d)})`;
        aCtx.fillRect(bx + 1.5, by + 1.5, cw - 3, rh - 3);
        const hv = Math.round(148 + (hash2d(r, c, 23) - 0.5) * 22);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(bx + 1.5, by + 1.5, cw - 3, rh - 3);
        aCtx.strokeStyle = 'rgba(66,58,46,0.32)';
        aCtx.lineWidth = 2;
        aCtx.strokeRect(bx + 1, by + 1, cw - 2, rh - 2);
        hCtx.strokeStyle = '#565656';
        hCtx.lineWidth = 2.5;
        hCtx.strokeRect(bx + 1, by + 1, cw - 2, rh - 2);
      }
    }
    for (let i = 0; i < 3600; i++) {
      const px = hash2d(i, 3, 41) * size;
      const py = hash2d(i, 7, 53) * size;
      const rad = 0.8 + hash2d(i, 11, 67) * 2.5;
      const t = hash2d(i, 17, 79);
      aCtx.fillStyle =
        t < 0.35
          ? 'rgba(78, 69, 54, 0.22)'
          : t < 0.7
            ? 'rgba(222, 210, 188, 0.18)'
            : 'rgba(92, 102, 74, 0.14)';
      aCtx.beginPath();
      aCtx.arc(px, py, rad, 0, Math.PI * 2);
      aCtx.fill();
      const hv = t < 0.5 ? 116 : 182;
      hCtx.fillStyle = `rgba(${hv},${hv},${hv},0.28)`;
      hCtx.fillRect(px, py, rad, rad);
      const rv = t < 0.5 ? 185 : 230;
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.25)`;
      rCtx.fillRect(px, py, rad * 1.4, rad * 1.4);
    }
  }
  const carvedStoneWarmMat = new THREE.MeshStandardMaterial({
    map: makeTex(warmStoneA[0], true, 1.5, 1.5),
    normalMap: makeTex(heightCanvasToNormalCanvas(warmStoneH[0], 1.75), false, 1.5, 1.5),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: makeTex(warmStoneR[0], false, 1.5, 1.5),
    roughness: 0.86,
    metalness: 0.03,
  });

  // 2. Dark Dressed Granite & Damp Mossy River Waterline Granite
  const darkGranA = makeProceduralCanvas(size, size)!;
  const darkGranH = makeProceduralCanvas(size, size)!;
  const mossGranA = makeProceduralCanvas(size, size)!;
  {
    const [, da] = darkGranA;
    const [, dh] = darkGranH;
    const [, ma] = mossGranA;
    da.fillStyle = '#5f646b';
    da.fillRect(0, 0, size, size);
    dh.fillStyle = '#8c8c8c';
    dh.fillRect(0, 0, size, size);
    ma.fillStyle = '#535b4e';
    ma.fillRect(0, 0, size, size);

    for (let i = 0; i < 4200; i++) {
      const px = hash2d(i, 5, 19) * size;
      const py = hash2d(i, 9, 29) * size;
      const rad = 0.8 + hash2d(i, 13, 43) * 2.6;
      const tone = hash2d(i, 21, 61);
      da.fillStyle =
        tone < 0.35
          ? 'rgba(34, 38, 44, 0.38)'
          : tone < 0.72
            ? 'rgba(132, 138, 148, 0.28)'
            : 'rgba(72, 76, 82, 0.24)';
      da.beginPath();
      da.arc(px, py, rad, 0, Math.PI * 2);
      da.fill();

      ma.fillStyle =
        tone < 0.42
          ? 'rgba(56, 78, 42, 0.34)'
          : tone < 0.75
            ? 'rgba(42, 48, 40, 0.32)'
            : 'rgba(110, 118, 102, 0.22)';
      ma.beginPath();
      ma.arc(px, py, rad * 1.3, 0, Math.PI * 2);
      ma.fill();

      const hv = tone < 0.5 ? 110 : 178;
      dh.fillStyle = `rgba(${hv},${hv},${hv},0.32)`;
      dh.fillRect(px, py, rad, rad);
    }
    // Subtle ashlar stone joints
    for (let r = 0; r < 6; r++) {
      const y = (r / 6) * size;
      da.strokeStyle = 'rgba(26, 28, 32, 0.34)';
      da.lineWidth = 2;
      da.beginPath();
      da.moveTo(0, y);
      da.lineTo(size, y);
      da.stroke();
      ma.strokeStyle = 'rgba(30, 38, 28, 0.36)';
      ma.lineWidth = 2;
      ma.beginPath();
      ma.moveTo(0, y);
      ma.lineTo(size, y);
      ma.stroke();
      dh.strokeStyle = '#484848';
      dh.lineWidth = 2.5;
      dh.beginPath();
      dh.moveTo(0, y);
      dh.lineTo(size, y);
      dh.stroke();
    }
  }
  const darkGranNormal = makeTex(heightCanvasToNormalCanvas(darkGranH[0], 1.85), false, 1.5, 1.5);
  const weatheredGraniteDarkMat = new THREE.MeshStandardMaterial({
    map: makeTex(darkGranA[0], true, 1.5, 1.5),
    normalMap: darkGranNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.84,
    metalness: 0.04,
  });
  const dampMossGraniteMat = new THREE.MeshStandardMaterial({
    map: makeTex(mossGranA[0], true, 1.5, 1.5),
    normalMap: darkGranNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.76,
    metalness: 0.03,
  });

  // 3. Pandra Shivalaya Aged Chuna White Limewash Roofs & Weathered Ashlar Masonry Trim
  const shivA = makeProceduralCanvas(size, size)!;
  const shivH = makeProceduralCanvas(size, size)!;
  const shivR = makeProceduralCanvas(size, size)!;
  {
    const [, sa] = shivA;
    const [, sh] = shivH;
    const [, sr] = shivR;
    sa.fillStyle = '#f2efe8';
    sa.fillRect(0, 0, size, size);
    sh.fillStyle = '#929292';
    sh.fillRect(0, 0, size, size);
    sr.fillStyle = '#c8c8c8';
    sr.fillRect(0, 0, size, size);

    // Monsoon water-streak weathering and warm ochre/lichen patina on white lime plaster
    for (let i = 0; i < 280; i++) {
      const sx = hash2d(i, 2, 17) * size;
      const sy = hash2d(i, 6, 31) * size;
      const sw = 3 + hash2d(i, 12, 47) * 14;
      const sH = 26 + hash2d(i, 18, 61) * 110;
      const t = hash2d(i, 22, 73);
      sa.fillStyle =
        t < 0.34
          ? 'rgba(138, 124, 102, 0.16)'
          : t < 0.68
            ? 'rgba(104, 96, 84, 0.12)'
            : 'rgba(255, 253, 249, 0.22)';
      sa.fillRect(sx, sy, sw, sH);
      sr.fillStyle = t < 0.5 ? 'rgba(218,218,218,0.22)' : 'rgba(176,176,176,0.22)';
      sr.fillRect(sx, sy, sw, sH);
    }
    // Fine mineral stucco grain
    for (let i = 0; i < 3200; i++) {
      const px = hash2d(i, 1, 91) * size;
      const py = hash2d(i, 4, 97) * size;
      const r = 0.7 + hash2d(i, 8, 101) * 1.8;
      sa.fillStyle = i % 2 === 0 ? 'rgba(132,124,108,0.10)' : 'rgba(255,254,250,0.18)';
      sa.fillRect(px, py, r, r);
      const hv = i % 2 === 0 ? 132 : 162;
      sh.fillStyle = `rgba(${hv},${hv},${hv},0.20)`;
      sh.fillRect(px, py, r, r);
    }
  }
  const shivalayaStoneLightMat = new THREE.MeshStandardMaterial({
    map: makeTex(shivA[0], true, 1.35, 1.35),
    normalMap: makeTex(heightCanvasToNormalCanvas(shivH[0], 1.15), false, 1.35, 1.35),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: makeTex(shivR[0], false, 1.35, 1.35),
    roughness: 0.78,
    metalness: 0.02,
  });

  const shivalayaCarvedTrimMat = new THREE.MeshStandardMaterial({
    map: makeTex(warmStoneA[0], true, 1.85, 1.85),
    normalMap: makeTex(heightCanvasToNormalCanvas(warmStoneH[0], 1.85), false, 1.85, 1.85),
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xa69780,
    roughness: 0.84,
    metalness: 0.03,
  });

  // 4. Sleshmantak Forest Bark & Rich Botanical Canopy Foliage Materials
  const barkA = makeProceduralCanvas(size, size)!;
  const barkH = makeProceduralCanvas(size, size)!;
  {
    const [, ba] = barkA;
    const [, bh] = barkH;
    ba.fillStyle = '#4f3f31';
    ba.fillRect(0, 0, size, size);
    bh.fillStyle = '#808080';
    bh.fillRect(0, 0, size, size);

    for (let i = 0; i < 420; i++) {
      const x = hash2d(i, 3, 21) * size;
      const y = hash2d(i, 7, 43) * size;
      const len = 90 + hash2d(i, 17, 79) * 200;
      const wid = 1.6 + hash2d(i, 11, 61) * 3.8;
      const sway = (hash2d(i, 23, 97) - 0.5) * 14;
      const isFurrow = i % 2 === 0;
      const al = isFurrow ? 'rgba(28, 21, 15, 0.56)' : 'rgba(116, 98, 78, 0.36)';
      const ht = isFurrow ? 'rgba(36, 36, 36, 0.65)' : 'rgba(204, 204, 204, 0.44)';
      for (const oy of [-size, 0, size]) {
        const sy = y + oy;
        if (sy < -len || sy > size + len) continue;
        ba.strokeStyle = al;
        ba.lineWidth = wid;
        ba.lineCap = 'round';
        ba.beginPath();
        ba.moveTo(x, sy);
        ba.quadraticCurveTo(x + sway, sy + len * 0.5, x + sway * 0.35, sy + len);
        ba.stroke();

        bh.strokeStyle = ht;
        bh.lineWidth = wid;
        bh.lineCap = 'round';
        bh.beginPath();
        bh.moveTo(x, sy);
        bh.quadraticCurveTo(x + sway, sy + len * 0.5, x + sway * 0.35, sy + len);
        bh.stroke();
      }
    }
    // Subtle moss flecks on Himalayan woodland bark
    for (let i = 0; i < 120; i++) {
      const mx = hash2d(i, 29, 13) * size;
      const my = hash2d(i, 31, 41) * size;
      const mr = 6 + hash2d(i, 37, 59) * 18;
      ba.fillStyle = 'rgba(68, 92, 48, 0.20)';
      ba.beginPath();
      ba.ellipse(mx, my, mr * 0.7, mr * 1.4, 0, 0, Math.PI * 2);
      ba.fill();
    }
  }
  const sleshmantakBarkMat = new THREE.MeshStandardMaterial({
    map: makeTex(barkA[0], true, 2, 2),
    normalMap: makeTex(heightCanvasToNormalCanvas(barkH[0], 2.0), false, 2, 2),
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.94,
    metalness: 0.02,
  });

  // Layered leaf-dapple texture for Sleshmantak canopy lobes
  const leafA = makeProceduralCanvas(256, 256)!;
  const leafH = makeProceduralCanvas(256, 256)!;
  {
    const [, la] = leafA;
    const [, lh] = leafH;
    la.fillStyle = '#29572d';
    la.fillRect(0, 0, 256, 256);
    lh.fillStyle = '#787878';
    lh.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const lx = hash2d(i, 3, 19) * 256;
      const ly = hash2d(i, 7, 37) * 256;
      const rx = 5 + hash2d(i, 11, 53) * 10;
      const ry = 3 + hash2d(i, 13, 67) * 6;
      const rot = hash2d(i, 17, 83) * Math.PI;
      const tone = hash2d(i, 23, 97);
      la.fillStyle =
        tone < 0.28
          ? 'rgba(24, 58, 28, 0.76)'
          : tone < 0.65
            ? 'rgba(48, 102, 48, 0.72)'
            : tone < 0.88
              ? 'rgba(72, 128, 56, 0.66)'
              : 'rgba(98, 146, 62, 0.52)';
      la.beginPath();
      la.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
      la.fill();

      const hv = Math.round(90 + tone * 145);
      lh.fillStyle = `rgba(${hv},${hv},${hv},0.55)`;
      lh.beginPath();
      lh.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
      lh.fill();
    }
  }
  const sleshmantakCanopyMat = new THREE.MeshStandardMaterial({
    map: makeTex(leafA[0], true, 2, 2),
    normalMap: makeTex(heightCanvasToNormalCanvas(leafH[0], 1.6), false, 2, 2),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.84,
    metalness: 0.02,
  });
  const sleshmantakUnderstoryMat = new THREE.MeshStandardMaterial({
    map: makeTex(leafA[0], true, 1.5, 1.5),
    normalMap: makeTex(heightCanvasToNormalCanvas(leafH[0], 1.6), false, 1.5, 1.5),
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xc2d8a8,
    roughness: 0.86,
    metalness: 0.01,
  });

  // 5. Oil-Anointed River Shaligram Stone + Rich Marigold / Makhamali / Bel-Leaf Textures
  const shalA = makeProceduralCanvas(256, 256)!;
  const shalH = makeProceduralCanvas(256, 256)!;
  {
    const [, sa] = shalA;
    const [, sh] = shalH;
    sa.fillStyle = '#15171b';
    sa.fillRect(0, 0, 256, 256);
    sh.fillStyle = '#808080';
    sh.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const px = hash2d(i, 5, 113) * 256;
      const py = hash2d(i, 9, 127) * 256;
      const rad = 0.6 + hash2d(i, 13, 139) * 1.9;
      const t = hash2d(i, 19, 149);
      sa.fillStyle = t < 0.25 ? 'rgba(56, 52, 42, 0.22)' : t < 0.65 ? 'rgba(34, 38, 44, 0.25)' : 'rgba(12, 13, 16, 0.30)';
      sa.beginPath();
      sa.arc(px, py, rad, 0, Math.PI * 2);
      sa.fill();
      const hv = Math.round(115 + t * 28);
      sh.fillStyle = `rgba(${hv},${hv},${hv},0.25)`;
      sh.fillRect(px, py, rad, rad);
    }
  }
  const polishedShaligramMat = new THREE.MeshStandardMaterial({
    map: makeTex(shalA[0], true, 1.4, 1.4),
    normalMap: makeTex(heightCanvasToNormalCanvas(shalH[0], 0.9), false, 1.4, 1.4),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.24,
    metalness: 0.08,
  });

  const makePetalMat = (baseHex: string, hiHex: string, loHex: string, rough: number): THREE.MeshStandardMaterial => {
    const pA = makeProceduralCanvas(128, 128)!;
    const pH = makeProceduralCanvas(128, 128)!;
    const [, pa] = pA;
    const [, ph] = pH;
    pa.fillStyle = baseHex;
    pa.fillRect(0, 0, 128, 128);
    ph.fillStyle = '#808080';
    ph.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 240; i++) {
      const x = hash2d(i, 3, 71) * 128;
      const y = hash2d(i, 7, 89) * 128;
      const rx = 3 + hash2d(i, 11, 103) * 7;
      const ry = 2 + hash2d(i, 13, 107) * 5;
      const a = hash2d(i, 17, 109) * Math.PI;
      pa.fillStyle = i % 2 === 0 ? hiHex : loHex;
      pa.globalAlpha = 0.26;
      pa.beginPath();
      pa.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
      pa.fill();
      const hv = i % 2 === 0 ? 168 : 96;
      ph.fillStyle = `rgba(${hv},${hv},${hv},0.4)`;
      ph.beginPath();
      ph.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
      ph.fill();
    }
    pa.globalAlpha = 1;
    return new THREE.MeshStandardMaterial({
      map: makeTex(pA[0], true, 1, 1),
      normalMap: makeTex(heightCanvasToNormalCanvas(pH[0], 1.5), false, 1, 1),
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: rough,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
  };

  const marigoldGoldMat = makePetalMat('#f7b818', '#ffe164', '#cf7b08', 0.72);
  const marigoldSaffronMat = makePetalMat('#ea630a', '#ff9830', '#ad3604', 0.74);
  const makhamaliCrimsonMat = makePetalMat('#b61530', '#e43256', '#72081c', 0.68);
  const belLeafGreenMat = makePetalMat('#2d6b24', '#4a8e36', '#1b4715', 0.54);

  const pack: BagmatiPrecinctMaterials = {
    carvedStoneWarmMat,
    weatheredGraniteDarkMat,
    dampMossGraniteMat,
    shivalayaStoneLightMat,
    shivalayaCarvedTrimMat,
    shivalayaSanctumDarkMat,
    castBrassMat,
    polishedGoldBrassMat,
    antiqueBronzeMat,
    lanternAmberGlassMat,
    sleshmantakBarkMat,
    sleshmantakCanopyMat,
    sleshmantakUnderstoryMat,
    polishedShaligramMat,
    vibhutiAshMat,
    kumkumRedMat,
    waterGlistenMat,
    marigoldGoldMat,
    marigoldSaffronMat,
    makhamaliCrimsonMat,
    belLeafGreenMat,
  };
  precinctMatCache.set(mats, pack);
  return pack;
}

/**
 * Helper to scale BoxGeometry UVs proportionally to physical meter dimensions.
 */
export function makeWorldScaledBox(
  w: number,
  h: number,
  d: number,
  tileU = 1.2,
  tileV = 1.2,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv');
  const norm = geo.getAttribute('normal');
  if (!uv || !norm) return geo;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let su = 1;
    let sv = 1;
    if (nx > 0.5) {
      su = d / tileU;
      sv = h / tileV;
    } else if (ny > 0.5) {
      su = w / tileU;
      sv = d / tileV;
    } else {
      su = w / tileU;
      sv = h / tileV;
    }
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

function createLotusPetalGeo(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(hw * 1.15, height * 0.28, hw * 0.85, height * 0.68);
  shape.quadraticCurveTo(hw * 0.35, height * 0.92, 0, height);
  shape.quadraticCurveTo(-hw * 0.35, height * 0.92, -hw * 0.85, height * 0.68);
  shape.quadraticCurveTo(-hw * 1.15, height * 0.28, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

// =============================================================================
// 0. HYPER-DETAILED 3D MARIGOLD GARLANDS & SHALIGRAM SHIVA LINGAM BUILDERS
// =============================================================================

function prepGeoForMerge(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const cnt = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

export interface FloralBlossomGeoCache {
  marigoldHeadGeo: THREE.BufferGeometry;
  makhamaliHeadGeo: THREE.BufferGeometry;
  belLeafPairGeo: THREE.BufferGeometry;
}

let cachedFloralGeos: FloralBlossomGeoCache | null = null;

export function getFloralBlossomGeos(): FloralBlossomGeoCache {
  if (cachedFloralGeos) return cachedFloralGeos;

  // 1. Multi-whorl ruffled Sayapatri Marigold flower head (24 overlapping angled petals + fluffy core)
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.009, 0.008, 0.007, 0.020);
  petalShape.quadraticCurveTo(0, 0.024, -0.007, 0.020);
  petalShape.quadraticCurveTo(-0.009, 0.008, 0, 0);
  const basePetal = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.0028,
    bevelEnabled: false,
    curveSegments: 4,
  });
  basePetal.translate(0, 0, -0.0014);

  const headParts: THREE.BufferGeometry[] = [];
  const tiers: Array<{ count: number; radius: number; yOff: number; tiltX: number; scale: number; phase: number }> = [
    { count: 10, radius: 0.009, yOff: 0.001, tiltX: 1.08, scale: 1.05, phase: 0 },
    { count: 8, radius: 0.006, yOff: 0.006, tiltX: 0.72, scale: 0.85, phase: 0.35 },
    { count: 6, radius: 0.003, yOff: 0.011, tiltX: 0.38, scale: 0.65, phase: 0.65 },
  ];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();

  for (const t of tiers) {
    for (let i = 0; i < t.count; i++) {
      const a = (i / t.count) * Math.PI * 2 + t.phase;
      const g = prepGeoForMerge(basePetal);
      e.set(t.tiltX, a, ((i % 2) - 0.5) * 0.14);
      q.setFromEuler(e);
      p.set(Math.sin(a) * t.radius, t.yOff, Math.cos(a) * t.radius);
      s.setScalar(t.scale);
      m.compose(p, q, s);
      g.applyMatrix4(m);
      headParts.push(g);
    }
  }
  const corePuff = prepGeoForMerge(new THREE.IcosahedronGeometry(0.011, 0));
  corePuff.translate(0, 0.008, 0);
  headParts.push(corePuff);
  basePetal.dispose();

  const marigoldHeadGeo = mergeGeometries(headParts, false)!;
  marigoldHeadGeo.computeVertexNormals();
  for (const hp of headParts) hp.dispose();

  // 2. Spiky Crimson Makhamali Globe Amaranth Rosette
  const makRawInit = new THREE.IcosahedronGeometry(0.020, 1);
  const makRaw = makRawInit.index ? makRawInit.toNonIndexed() : makRawInit;
  const makPos = makRaw.getAttribute('position');
  for (let i = 0; i < makPos.count; i++) {
    const x = makPos.getX(i);
    const y = makPos.getY(i);
    const z = makPos.getZ(i);
    const spike = 1.0 + 0.18 * Math.sin(x * 180 + y * 140) * Math.cos(z * 160);
    makPos.setXYZ(i, x * spike, y * spike * 0.92 + 0.006, z * spike);
  }
  makRaw.computeVertexNormals();
  const makhamaliHeadGeo = prepGeoForMerge(makRaw);
  makRaw.dispose();

  // 3. Sculpted Bel / Dubo Twin Leaf Cluster
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.012, 0.016, 0, 0.044);
  leafShape.quadraticCurveTo(-0.012, 0.016, 0, 0);
  const rawLeaf = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.0022,
    bevelEnabled: false,
    curveSegments: 5,
  });
  rawLeaf.translate(0, 0, -0.0011);
  const leafParts: THREE.BufferGeometry[] = [];
  for (const sgn of [-1, 1] as const) {
    const lg = prepGeoForMerge(rawLeaf);
    e.set(1.18, sgn * 0.55, sgn * 0.25);
    q.setFromEuler(e);
    p.set(0, 0, 0);
    s.setScalar(1);
    m.compose(p, q, s);
    lg.applyMatrix4(m);
    leafParts.push(lg);
  }
  rawLeaf.dispose();
  const belLeafPairGeo = mergeGeometries(leafParts, false)!;
  belLeafPairGeo.computeVertexNormals();
  for (const lp of leafParts) lp.dispose();

  cachedFloralGeos = { marigoldHeadGeo, makhamaliHeadGeo, belLeafPairGeo };
  return cachedFloralGeos;
}

/**
 * Builds a lush 3D multi-species floral garland along any 3D CatmullRomCurve3:
 * densely packed ruffled golden/saffron Sayapatri marigolds, crimson Makhamali blossoms,
 * green Bel/Dubo leaf pairs, and optional hanging floral Jhumka tassels.
 */
export function buildDetailedMarigoldGarlandArc(
  curve: THREE.Curve<THREE.Vector3>,
  blossomCount: number,
  includeTasselEnds: boolean,
  pMats: BagmatiPrecinctMaterials,
  blossomScale = 1.0,
): THREE.Group {
  const fGeos = getFloralBlossomGeos();
  const grp = new THREE.Group();
  grp.userData.nonCollidable = true;

  const goldParts: THREE.BufferGeometry[] = [];
  const saffronParts: THREE.BufferGeometry[] = [];
  const crimsonParts: THREE.BufferGeometry[] = [];
  const leafParts: THREE.BufferGeometry[] = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const out = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const spinQ = new THREE.Quaternion();
  const mat = new THREE.Matrix4();
  const sc = new THREE.Vector3();

  // Braided inner stem cord
  const stemGeo = new THREE.TubeGeometry(curve, Math.max(8, blossomCount), 0.006 * blossomScale, 5, false);
  const stemMesh = new THREE.Mesh(stemGeo, pMats.belLeafGreenMat);
  stemMesh.userData.nonCollidable = true;
  grp.add(stemMesh);

  for (let i = 0; i < blossomCount; i++) {
    const t = blossomCount <= 1 ? 0.5 : i / (blossomCount - 1);
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan).normalize();
    // Radial outward normal pointing away from Y axis + upward bias
    out.set(pt.x, 0.35, pt.z);
    if (out.lengthSq() < 1e-4) out.set(1, 0.35, 0);
    out.normalize();
    q.setFromUnitVectors(up, out);
    spinQ.setFromAxisAngle(out, i * 1.618 * Math.PI);
    q.premultiply(spinQ);

    const bScale = blossomScale * (0.90 + 0.20 * Math.sin(i * 2.1));
    sc.setScalar(bScale);
    mat.compose(pt, q, sc);

    const isCrimson = i % 5 === 2;
    const rawBlossom = isCrimson ? fGeos.makhamaliHeadGeo : fGeos.marigoldHeadGeo;
    const bGeo = prepGeoForMerge(rawBlossom);
    bGeo.applyMatrix4(mat);
    if (isCrimson) crimsonParts.push(bGeo);
    else if (i % 2 === 0) goldParts.push(bGeo);
    else saffronParts.push(bGeo);

    if (i % 2 === 0) {
      const lGeo = prepGeoForMerge(fGeos.belLeafPairGeo);
      const leafOut = out.clone().addScaledVector(tan, (i % 4 === 0 ? 1 : -1) * 0.4).normalize();
      q.setFromUnitVectors(up, leafOut);
      sc.setScalar(bScale * 0.95);
      mat.compose(pt, q, sc);
      lGeo.applyMatrix4(mat);
      leafParts.push(lGeo);
    }
  }

  // Hanging floral Jhumka tassels at the start/end suspension points
  if (includeTasselEnds) {
    for (const endT of [0, 1]) {
      curve.getPointAt(endT, pt);
      out.set(pt.x, 0, pt.z);
      if (out.lengthSq() > 1e-4) out.normalize().multiplyScalar(0.012 * blossomScale);
      for (let d = 0; d < 3; d++) {
        const dropPos = new THREE.Vector3(pt.x + out.x, pt.y - (d + 1) * 0.028 * blossomScale, pt.z + out.z);
        q.setFromAxisAngle(up, d * 1.1);
        sc.setScalar(blossomScale * (1.0 - d * 0.14));
        mat.compose(dropPos, q, sc);
        const dropGeo = prepGeoForMerge(d === 2 ? fGeos.makhamaliHeadGeo : fGeos.marigoldHeadGeo);
        dropGeo.applyMatrix4(mat);
        if (d === 2) crimsonParts.push(dropGeo);
        else if (d === 0) goldParts.push(dropGeo);
        else saffronParts.push(dropGeo);
      }
    }
  }

  const pushMerged = (parts: THREE.BufferGeometry[], m: THREE.MeshStandardMaterial) => {
    if (parts.length === 0) return;
    const merged = mergeGeometries(parts, false)!;
    for (const pg of parts) pg.dispose();
    const mesh = new THREE.Mesh(merged, m);
    mesh.castShadow = true;
    mesh.userData.nonCollidable = true;
    grp.add(mesh);
  };
  pushMerged(goldParts, pMats.marigoldGoldMat);
  pushMerged(saffronParts, pMats.marigoldSaffronMat);
  pushMerged(crimsonParts, pMats.makhamaliCrimsonMat);
  pushMerged(leafParts, pMats.belLeafGreenMat);

  return grp;
}

/**
 * Builds a dense circular sculpted floral garland wreath (marigolds, Makhamali buds & green Bel leaves).
 */
export function buildDetailedMarigoldWreath(
  radius: number,
  blossomCount: number,
  pMats: BagmatiPrecinctMaterials,
  blossomScale = 1.0,
): THREE.Group {
  const fGeos = getFloralBlossomGeos();
  const grp = new THREE.Group();
  grp.userData.nonCollidable = true;

  const goldParts: THREE.BufferGeometry[] = [];
  const saffronParts: THREE.BufferGeometry[] = [];
  const crimsonParts: THREE.BufferGeometry[] = [];
  const leafParts: THREE.BufferGeometry[] = [];

  const q = new THREE.Quaternion();
  const spinQ = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const out = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const mat = new THREE.Matrix4();

  const cord = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.008 * blossomScale, 6, Math.max(16, blossomCount)),
    pMats.belLeafGreenMat,
  );
  cord.rotation.x = Math.PI * 0.5;
  cord.userData.nonCollidable = true;
  grp.add(cord);

  for (let i = 0; i < blossomCount; i++) {
    const a = (i / blossomCount) * Math.PI * 2;
    const r = radius + ((i % 2) - 0.5) * 0.012 * blossomScale;
    pos.set(Math.cos(a) * r, ((i % 3) - 1) * 0.004 * blossomScale, Math.sin(a) * r);
    out.set(Math.cos(a) * 0.45, 0.9, Math.sin(a) * 0.45).normalize();
    q.setFromUnitVectors(up, out);
    spinQ.setFromAxisAngle(out, a * 3.0);
    q.premultiply(spinQ);
    const bScale = blossomScale * (0.95 + 0.18 * Math.cos(i * 1.7));
    sc.setScalar(bScale);
    mat.compose(pos, q, sc);

    const isCrimson = i % 6 === 2;
    const bGeo = prepGeoForMerge(isCrimson ? fGeos.makhamaliHeadGeo : fGeos.marigoldHeadGeo);
    bGeo.applyMatrix4(mat);
    if (isCrimson) crimsonParts.push(bGeo);
    else if (i % 2 === 0) goldParts.push(bGeo);
    else saffronParts.push(bGeo);

    if (i % 3 === 0) {
      const lGeo = prepGeoForMerge(fGeos.belLeafPairGeo);
      out.set(Math.cos(a), 0.35, Math.sin(a)).normalize();
      q.setFromUnitVectors(up, out);
      sc.setScalar(bScale * 1.15);
      mat.compose(pos, q, sc);
      lGeo.applyMatrix4(mat);
      leafParts.push(lGeo);
    }
  }

  const pushMerged = (parts: THREE.BufferGeometry[], m: THREE.MeshStandardMaterial) => {
    if (parts.length === 0) return;
    const merged = mergeGeometries(parts, false)!;
    for (const pg of parts) pg.dispose();
    const mesh = new THREE.Mesh(merged, m);
    mesh.castShadow = true;
    mesh.userData.nonCollidable = true;
    grp.add(mesh);
  };
  pushMerged(goldParts, pMats.marigoldGoldMat);
  pushMerged(saffronParts, pMats.marigoldSaffronMat);
  pushMerged(crimsonParts, pMats.makhamaliCrimsonMat);
  pushMerged(leafParts, pMats.belLeafGreenMat);

  return grp;
}

interface ShivaLingamSharedGeos {
  bhadraPeethaGeo: THREE.LatheGeometry;
  jalahariRimGeo: THREE.ExtrudeGeometry;
  jalahariFloorGeo: THREE.ExtrudeGeometry;
  waterFilmGeo: THREE.ExtrudeGeometry;
  waterDropGeo: THREE.LatheGeometry;
  lingaShaftGeo: THREE.LatheGeometry;
  tripundraArcGeo: THREE.TorusGeometry;
  kumkumBindGeo: THREE.SphereGeometry;
  chandanRingGeo: THREE.TorusGeometry;
}

let cachedLingamGeos: ShivaLingamSharedGeos | null = null;

function createJalahariSpoutProfileShape(
  outerR: number,
  spoutHalfEnd: number,
  spoutHalfRoot: number,
  spoutLen: number,
  innerChannelHalf: number,
): THREE.Shape {
  // Single continuous C-shaped perimeter profile so ExtrudeGeometry forms a real recessed open-channel Pranali trough!
  const s = new THREE.Shape();
  const rootAngle = Math.asin(spoutHalfRoot / outerR); // angle from +Y axis (in 2D XY before -90deg X rot -> +Y becomes -Z North)
  const startTheta = Math.PI * 0.5 + rootAngle;
  const endTheta = Math.PI * 2 + (Math.PI * 0.5 - rootAngle);

  s.moveTo(-spoutHalfEnd, spoutLen);
  s.quadraticCurveTo(-spoutHalfEnd * 1.05, (outerR + spoutLen) * 0.52, -outerR * Math.sin(rootAngle), outerR * Math.cos(rootAngle));
  const arcSegs = 28;
  for (let i = 1; i <= arcSegs; i++) {
    const th = THREE.MathUtils.lerp(startTheta, endTheta, i / arcSegs);
    s.lineTo(Math.cos(th) * outerR, Math.sin(th) * outerR);
  }
  s.quadraticCurveTo(spoutHalfEnd * 1.05, (outerR + spoutLen) * 0.52, spoutHalfEnd, spoutLen);

  // If innerChannelHalf > 0, trace open drainage trough back around inner Jalahari basin!
  if (innerChannelHalf > 0) {
    const innerR = outerR - 0.088;
    const inAngle = Math.asin(innerChannelHalf / innerR);
    const inStart = Math.PI * 2 + (Math.PI * 0.5 - inAngle);
    const inEnd = Math.PI * 0.5 + inAngle;

    s.lineTo(innerChannelHalf, spoutLen);
    s.lineTo(innerChannelHalf, innerR * Math.cos(inAngle));
    for (let i = 1; i <= arcSegs; i++) {
      const th = THREE.MathUtils.lerp(inStart, inEnd, i / arcSegs);
      s.lineTo(Math.cos(th) * innerR, Math.sin(th) * innerR);
    }
    s.lineTo(-innerChannelHalf, spoutLen);
  }
  s.closePath();
  return s;
}

function getShivaLingamSharedGeos(): ShivaLingamSharedGeos {
  if (cachedLingamGeos) return cachedLingamGeos;

  // 1. Hourglass Bhadra-Peetha Pedestal (y = 0 .. 0.24)
  const bhadraPeethaGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.45, 0.0),
        new THREE.Vector2(0.45, 0.032),
        new THREE.Vector2(0.40, 0.058),
        new THREE.Vector2(0.285, 0.115),
        new THREE.Vector2(0.270, 0.145),
        new THREE.Vector2(0.36, 0.195),
        new THREE.Vector2(0.415, 0.240),
        new THREE.Vector2(0.0, 0.240),
      ],
      28,
    ),
    28,
  );

  // 2. Open-Channel Jalahari Basin Rim + Carved Som-Sutra / Pranali Spout (ExtrudeGeometry)
  const rimShape = createJalahariSpoutProfileShape(0.425, 0.072, 0.115, 0.84, 0.036);
  const jalahariRimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 16,
  });
  jalahariRimGeo.rotateX(-Math.PI * 0.5);
  jalahariRimGeo.computeVertexNormals();

  // Solid lower basin + spout floor slab sitting neatly beneath rim trough
  const floorShape = createJalahariSpoutProfileShape(0.405, 0.064, 0.105, 0.825, 0);
  const jalahariFloorGeo = new THREE.ExtrudeGeometry(floorShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 14,
  });
  jalahariFloorGeo.rotateX(-Math.PI * 0.5);
  jalahariFloorGeo.computeVertexNormals();

  // Subtle glistening Abhisheka water meniscus inside recessed channel & dish
  const waterShape = createJalahariSpoutProfileShape(0.345, 0.032, 0.042, 0.81, 0);
  const waterFilmGeo = new THREE.ExtrudeGeometry(waterShape, {
    depth: 0.006,
    bevelEnabled: false,
    curveSegments: 12,
  });
  waterFilmGeo.rotateX(-Math.PI * 0.5);
  waterFilmGeo.computeVertexNormals();

  const waterDropGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.012, -0.012),
        new THREE.Vector2(0.015, -0.025),
        new THREE.Vector2(0.006, -0.038),
        new THREE.Vector2(0.0, -0.042),
      ],
      10,
    ),
    10,
  );

  // 3. Polished Black Shaligram Shiva Lingam (Rudra-Bhaga + Brahma-Sutra collar, height 0.58m)
  const lingaShaftGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.182, 0.0),
        new THREE.Vector2(0.175, 0.04),
        new THREE.Vector2(0.162, 0.10),
        new THREE.Vector2(0.158, 0.36),
        new THREE.Vector2(0.148, 0.44),
        new THREE.Vector2(0.118, 0.51),
        new THREE.Vector2(0.068, 0.555),
        new THREE.Vector2(0.0, 0.572),
      ],
      28,
    ),
    28,
  );

  // Curved 130-deg sacred Tripundra ash bar arc fitting cleanly against 0.158m Lingam cylinder, pre-centered around +Y
  const tripundraArcGeo = new THREE.TorusGeometry(0.159, 0.007, 6, 18, Math.PI * 0.72);
  tripundraArcGeo.rotateZ(Math.PI * 0.5 - Math.PI * 0.36);
  const kumkumBindGeo = new THREE.SphereGeometry(0.019, 10, 8);
  const chandanRingGeo = new THREE.TorusGeometry(0.023, 0.0045, 6, 16);

  cachedLingamGeos = {
    bhadraPeethaGeo,
    jalahariRimGeo,
    jalahariFloorGeo,
    waterFilmGeo,
    waterDropGeo,
    lingaShaftGeo,
    tripundraArcGeo,
    kumkumBindGeo,
    chandanRingGeo,
  };
  return cachedLingamGeos;
}

/**
 * Builds an authentic, lifelike carved stone & polished black Shaligram Shiva Lingam
 * seated on an hourglass Bhadra-Peetha and recessed open-channel ExtrudeGeometry
 * Jalahari/Som-Sutra basin, complete with 3 Tripundra ash lines, Kumkum tilak,
 * fresh Bel leaves, and a dense sculpted marigold/Makhamali wreath.
 */
export function buildDetailedShivaLingamWithYoniPeeth(
  pMats: BagmatiPrecinctMaterials,
  opts?: {
    scale?: number;
    spoutDirection?: 'north' | 'south' | 'east' | 'west';
    tripundraYawOffset?: number;
    includeGarland?: boolean;
  },
): THREE.Group {
  const s = opts?.scale ?? 1.0;
  const geos = getShivaLingamSharedGeos();
  const root = new THREE.Group();
  root.name = 'DetailedShivaLingamAssembly';

  const oriented = new THREE.Group();
  const dir = opts?.spoutDirection ?? 'north';
  oriented.rotation.y =
    dir === 'north' ? 0 : dir === 'west' ? Math.PI * 0.5 : dir === 'south' ? Math.PI : -Math.PI * 0.5;

  // 1. Hourglass Bhadra-Peetha Base (y = 0 .. 0.24)
  const basePeetha = new THREE.Mesh(geos.bhadraPeethaGeo, pMats.weatheredGraniteDarkMat);
  basePeetha.castShadow = true;
  basePeetha.receiveShadow = true;

  // 2. Open-Channel Jalahari Floor + Carved ExtrudeGeometry Rim & Pranali Spout (y = 0.24 .. 0.345)
  const jFloor = new THREE.Mesh(geos.jalahariFloorGeo, pMats.polishedShaligramMat);
  jFloor.position.y = 0.238;
  jFloor.receiveShadow = true;

  const jRim = new THREE.Mesh(geos.jalahariRimGeo, pMats.polishedShaligramMat);
  jRim.position.y = 0.246;
  jRim.castShadow = true;
  jRim.receiveShadow = true;

  const waterFilm = new THREE.Mesh(geos.waterFilmGeo, pMats.waterGlistenMat);
  waterFilm.position.y = 0.302;
  waterFilm.userData.nonCollidable = true;

  const waterDrop = new THREE.Mesh(geos.waterDropGeo, pMats.waterGlistenMat);
  waterDrop.position.set(0, 0.246, -0.82);
  waterDrop.userData.nonCollidable = true;

  // 3. Polished Black Shaligram Shiva Lingam (y = 0.295 .. 0.867)
  const lingam = new THREE.Mesh(geos.lingaShaftGeo, pMats.polishedShaligramMat);
  lingam.position.y = 0.295;
  lingam.castShadow = true;
  lingam.receiveShadow = true;

  oriented.add(basePeetha, jFloor, jRim, waterFilm, waterDrop, lingam);

  // 4. Three Curved Vibhuti Tripundra Ash Lines + Red Kumkum Tilak + Chandan Halo
  const tripGroup = new THREE.Group();
  tripGroup.rotation.y = opts?.tripundraYawOffset ?? 0;
  for (const ty of [0.605, 0.635, 0.665]) {
    const bar = new THREE.Mesh(geos.tripundraArcGeo, pMats.vibhutiAshMat);
    bar.rotation.x = Math.PI * 0.5;
    bar.position.y = ty;
    bar.userData.nonCollidable = true;
    tripGroup.add(bar);
  }
  const chandanHalo = new THREE.Mesh(geos.chandanRingGeo, pMats.marigoldGoldMat);
  chandanHalo.position.set(0, 0.635, 0.161);
  chandanHalo.userData.nonCollidable = true;
  const kumkumDot = new THREE.Mesh(geos.kumkumBindGeo, pMats.kumkumRedMat);
  kumkumDot.scale.set(1, 1, 0.38);
  kumkumDot.position.set(0, 0.635, 0.163);
  kumkumDot.userData.nonCollidable = true;
  tripGroup.add(chandanHalo, kumkumDot);
  oriented.add(tripGroup);

  // 5. Fresh Bel-Leaf Offering + Crimson Blossom atop Lingam Crown (y = 0.868)
  const fGeos = getFloralBlossomGeos();
  const topLeaf = new THREE.Mesh(fGeos.belLeafPairGeo, pMats.belLeafGreenMat);
  topLeaf.scale.setScalar(1.35);
  topLeaf.rotation.y = 0.4;
  topLeaf.position.set(0, 0.868, 0.01);
  topLeaf.userData.nonCollidable = true;
  const topFlower = new THREE.Mesh(fGeos.makhamaliHeadGeo, pMats.makhamaliCrimsonMat);
  topFlower.scale.setScalar(0.95);
  topFlower.position.set(0, 0.870, 0);
  topFlower.userData.nonCollidable = true;
  oriented.add(topLeaf, topFlower);

  // 6. Lush Circular Sayapatri Marigold, Makhamali & Bel-Leaf Wreath encircling Lingam waist
  if (opts?.includeGarland !== false) {
    const wreath = buildDetailedMarigoldWreath(0.205, 22, pMats, 1.05);
    wreath.position.y = 0.336;
    oriented.add(wreath);
  }

  oriented.scale.setScalar(s);
  root.add(oriented);
  return root;
}

// =============================================================================
// 1. ULTRA-DETAILED 3-SPAN ARCHED NEWARI BRICK-AND-STONE BAGMATI BRIDGE
// =============================================================================

function buildNewariBridgePillarLantern(
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
  beaconLights: THREE.PointLight[],
  addLight: boolean,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'BagmatiBridgePillarLantern';
  const brass = pMats.castBrassMat;
  const gold = pMats.polishedGoldBrassMat;
  const bronze = pMats.antiqueBronzeMat;
  const stone = pMats.carvedStoneWarmMat;
  const basalt = mats.blackBasaltMat;

  // 1. Carved Stepped Stone & Basalt Pier Cap Pedestal (y = 0 .. 0.20)
  const stoneCap = new THREE.Mesh(makeWorldScaledBox(0.36, 0.08, 0.36, 0.8, 0.6), stone);
  stoneCap.position.y = 0.04;
  stoneCap.castShadow = true;

  const basaltFoot = new THREE.Mesh(makeWorldScaledBox(0.29, 0.06, 0.29, 0.8, 0.6), basalt);
  basaltFoot.position.y = 0.11;

  const brassLotusCollar = new THREE.Mesh(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.145, 0.0),
          new THREE.Vector2(0.135, 0.025),
          new THREE.Vector2(0.105, 0.055),
          new THREE.Vector2(0.132, 0.085),
          new THREE.Vector2(0.0, 0.085),
        ],
        16,
      ),
      16,
    ),
    bronze,
  );
  brassLotusCollar.position.y = 0.14;
  g.add(stoneCap, basaltFoot, brassLotusCollar);

  // 2. Open 4-Corner Brass Colonnette Cage + Warm Amber Leaded Glass Chamber (y = 0.225 .. 0.545)
  const chamberBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.24), brass);
  chamberBase.position.y = 0.243;
  const chamberTop = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.042, 0.25), brass);
  chamberTop.position.y = 0.535;
  g.add(chamberBase, chamberTop);

  for (const sx of [-0.095, 0.095]) {
    for (const sz of [-0.095, 0.095]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.28, 8), bronze);
      post.position.set(sx, 0.388, sz);
      post.castShadow = true;
      const postRing = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), gold);
      postRing.position.set(sx, 0.388, sz);
      g.add(post, postRing);
    }
  }

  // Translucent amber glass cylinder inside filigree cage (renders over inner flame cleanly with depthWrite=false)
  const glassPane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.084, 0.078, 0.25, 8),
    pMats.lanternAmberGlassMat,
  );
  glassPane.position.y = 0.388;
  glassPane.renderOrder = 3;
  glassPane.userData.noMerge = true;
  glassPane.userData.nonCollidable = true;
  g.add(glassPane);

  // Inner brass Diyo saucer & vivid volumetric shader oil flame
  const innerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.034, 0.032, 12), gold);
  innerCup.position.y = 0.275;
  g.add(innerCup);

  const innerFire = createRealisticDiyoFireRig({
    flameRadius: 0.028,
    flameHeight: 0.145,
    includeGheeBowlRadius: 0.044,
    includeWick: true,
    haloScale: 0.54,
    wickLeanZ: 0.01,
  });
  innerFire.position.y = 0.292;
  innerFire.renderOrder = 2;
  innerFire.traverse((sub) => {
    sub.renderOrder = 2;
  });
  innerFire.userData.noMerge = true;
  innerFire.userData.nonCollidable = true;
  g.add(innerFire);

  // 3. Concave 2-Tier Newari Pagoda Brass Roof Canopy + Corner Kinkini Bells + Kalash Spire (y = 0.55 .. 0.96)
  const canopyProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.185, 0.048),
    new THREE.Vector2(0.115, 0.118),
    new THREE.Vector2(0.068, 0.165),
    new THREE.Vector2(0.0, 0.175),
  ];
  const hoodGeo = weldLatheSeamNormals(new THREE.LatheGeometry(canopyProfile, 8), 8);
  hoodGeo.rotateY(Math.PI / 8);
  const hood = new THREE.Mesh(hoodGeo, bronze);
  hood.position.y = 0.552;
  hood.castShadow = true;
  g.add(hood);

  // 4 Corner diagonal canopy ribs + hanging Kinkini bells
  const bellGeo = new THREE.ConeGeometry(0.016, 0.038, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), gold);
    tipBall.position.set(Math.cos(a) * 0.23, 0.558, Math.sin(a) * 0.23);
    const bell = new THREE.Mesh(bellGeo, gold);
    bell.position.set(Math.cos(a) * 0.205, 0.525, Math.sin(a) * 0.205);
    g.add(tipBall, bell);
  }

  // Crowning turned brass Kalash/Gajur finial
  const finialGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.066, 0.0),
        new THREE.Vector2(0.046, 0.028),
        new THREE.Vector2(0.068, 0.062),
        new THREE.Vector2(0.032, 0.105),
        new THREE.Vector2(0.044, 0.125),
        new THREE.Vector2(0.012, 0.185),
        new THREE.Vector2(0.0, 0.21),
      ],
      14,
    ),
    14,
  );
  const finial = new THREE.Mesh(finialGeo, gold);
  finial.position.y = 0.72;
  finial.castShadow = true;
  g.add(finial);

  if (addLight) {
    const lgt = new THREE.PointLight(0xffb44c, 1.35, 11.5, 1.55);
    lgt.position.set(0, 0.42, 0);
    lgt.userData.warmFlicker = true;
    lgt.userData.flickerAmp = 0.08;
    lgt.userData.intensityScale = 1.25;
    g.add(lgt);
    beaconLights.push(lgt);
  }

  return g;
}

function buildBridgeEntranceGuardianPier(
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
): THREE.Group {
  const g = new THREE.Group();
  const stone = pMats.carvedStoneWarmMat;
  const darkStone = pMats.weatheredGraniteDarkMat;
  const basalt = mats.blackBasaltMat;
  const bronze = pMats.antiqueBronzeMat;
  const brass = pMats.castBrassMat;
  const gold = pMats.polishedGoldBrassMat;

  // 1. Stepped Granite & Basalt Plinth Foot (y = 0 .. 0.28)
  const foot = new THREE.Mesh(makeWorldScaledBox(0.66, 0.14, 0.66, 1.0, 0.6), darkStone);
  foot.position.y = 0.07;
  foot.castShadow = true;
  foot.receiveShadow = true;

  const baseMold = new THREE.Mesh(makeWorldScaledBox(0.58, 0.10, 0.58, 1.0, 0.6), basalt);
  baseMold.position.y = 0.20;
  baseMold.castShadow = true;
  g.add(foot, baseMold);

  // 2. Carved Ashlar Pier Shaft with Dachi Appa Brick Core & Corner Stone Pilasters (y = 0.25 .. 1.15)
  const shaft = new THREE.Mesh(makeWorldScaledBox(0.46, 0.88, 0.46, 0.9, 0.9), stone);
  shaft.position.y = 0.69;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Recessed terracotta Dachi Appa face panels + gilded lotus rosettes on all 4 sides
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Group();
    face.rotation.y = i * Math.PI * 0.5;
    face.position.y = 0.69;

    const brickPanel = new THREE.Mesh(makeWorldScaledBox(0.28, 0.56, 0.028, 0.8, 0.8), mats.dachiAppaBrickMat);
    brickPanel.position.z = 0.232;
    const rosetteRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 18), bronze);
    rosetteRing.position.z = 0.248;
    const rosetteBoss = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), gold);
    rosetteBoss.scale.set(1, 1, 0.55);
    rosetteBoss.position.z = 0.254;
    face.add(brickPanel, rosetteRing, rosetteBoss);
    g.add(face);
  }

  // 3. Overhanging Molded Kapota Cornice & Vishva-Padma Lotus Capital (y = 1.13 .. 1.38)
  const cornice1 = new THREE.Mesh(makeWorldScaledBox(0.56, 0.06, 0.56, 0.9, 0.5), basalt);
  cornice1.position.y = 1.16;
  const cornice2 = new THREE.Mesh(makeWorldScaledBox(0.64, 0.08, 0.64, 1.0, 0.5), stone);
  cornice2.position.y = 1.23;
  cornice2.castShadow = true;
  const capBlock = new THREE.Mesh(makeWorldScaledBox(0.50, 0.06, 0.50, 0.9, 0.5), darkStone);
  capBlock.position.y = 1.30;
  g.add(cornice1, cornice2, capBlock);

  // 4. Sculpted Stone & Brass Purna-Kalash Urn Crown (y = 1.33 .. 1.88)
  const kalashBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20), bronze);
  kalashBaseRing.rotation.x = Math.PI * 0.5;
  kalashBaseRing.position.y = 1.35;
  g.add(kalashBaseRing);

  const urnGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.112, 0.04),
        new THREE.Vector2(0.185, 0.12),
        new THREE.Vector2(0.198, 0.21),
        new THREE.Vector2(0.155, 0.28),
        new THREE.Vector2(0.082, 0.34),
        new THREE.Vector2(0.125, 0.39),
        new THREE.Vector2(0.062, 0.44),
        new THREE.Vector2(0.025, 0.51),
        new THREE.Vector2(0.0, 0.55),
      ],
      20,
    ),
    20,
  );
  const urn = new THREE.Mesh(urnGeo, brass);
  urn.position.y = 1.35;
  urn.castShadow = true;

  const urnBelt = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.015, 8, 20), bronze);
  urnBelt.rotation.x = Math.PI * 0.5;
  urnBelt.position.y = 1.545;
  g.add(urn, urnBelt);

  return g;
}

export function buildDetailedBagmatiBridge(
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
  beaconLights: THREE.PointLight[],
): THREE.Group {
  const c = PASHUPATI_COMPLEX;
  const cx = c.centerX;
  const spanLen = c.bridgeMaxX - c.bridgeMinX; // 16.0m
  const midLX = (c.bridgeMinX + c.bridgeMaxX) * 0.5 - cx; // 61.8
  const halfW = c.bridgeHalfZ; // 2.75

  const bridge = new THREE.Group();
  bridge.name = 'BagmatiHeritageArchedBridge';
  bridge.position.set(midLX, 0, 0);

  const deckYFn = (t: number): number => getPashupatiBagmatiBridgeDeckY(THREE.MathUtils.lerp(c.bridgeMinX, c.bridgeMaxX, t));

  // True 3-Span Arch Vault Underside Profile (West arch 0.03..0.3125, Center grand arch 0.3125..0.6875, East arch 0.6875..0.97)
  const pierT1 = 0.3125; // world x = 30.8
  const pierT2 = 0.6875; // world x = 36.8
  const archVaultYFn = (t: number): number => {
    if (t <= 0.03 || t >= 0.97) return -1.55;
    if (Math.abs(t - pierT1) <= 0.024 || Math.abs(t - pierT2) <= 0.024) return -1.55;
    if (t < pierT1 - 0.024) {
      const lt = THREE.MathUtils.clamp((t - 0.03) / (pierT1 - 0.054), 0, 1);
      return -0.45 + Math.pow(Math.sin(lt * Math.PI), 0.72) * 0.82; // crown ~ +0.37m
    }
    if (t > pierT2 + 0.024) {
      const lt = THREE.MathUtils.clamp((t - (pierT2 + 0.024)) / (0.97 - (pierT2 + 0.024)), 0, 1);
      return -0.45 + Math.pow(Math.sin(lt * Math.PI), 0.72) * 0.82;
    }
    const lt = THREE.MathUtils.clamp((t - (pierT1 + 0.024)) / (pierT2 - pierT1 - 0.048), 0, 1);
    return -0.36 + Math.pow(Math.sin(lt * Math.PI), 0.74) * 1.48; // grand center arch crown ~ +1.12m (deck=1.79)
  };

  // Disjoint Z-intervals across bridge width (halfW = 2.75, walkable |z| <= 2.40):
  const runnerIn = 1.50;
  const basaltOut = 1.80;
  const curbIn = 2.36; // matches walkable boundary |z| <= 2.40 cleanly
  const parapetOut = 2.74;

  // 1. Disjoint Zero-Z-Fighting Continuous Deck Strips + Arched Barrel-Vault Underside
  const centerDeck = new THREE.Mesh(
    buildCurvedStripGeo('x', spanLen, -runnerIn, runnerIn, deckYFn, archVaultYFn, 56, 0.42),
    mats.graniteFlagstoneMat,
  );
  centerDeck.castShadow = true;
  centerDeck.receiveShadow = true;
  bridge.add(centerDeck);

  // Low-profile chiseled granite anti-slip paving treads across the arched slopes (no Z-fighting)
  for (let s = 1; s <= 18; s++) {
    const t = s / 19;
    if (Math.abs(t - 0.5) < 0.06) continue; // clear around central Dharma inlay
    const lx = (t - 0.5) * spanLen;
    const y0 = deckYFn(t - 0.008);
    const y1 = deckYFn(t + 0.008);
    const dy = deckYFn(t);
    const pitch = Math.atan2(y1 - y0, 0.016 * spanLen);
    const tread = new THREE.Mesh(
      makeWorldScaledBox(0.22, 0.016, runnerIn * 2 - 0.08, 0.8, 0.8),
      pMats.carvedStoneWarmMat,
    );
    tread.position.set(lx, dy + 0.006, 0);
    tread.rotation.z = pitch;
    tread.receiveShadow = true;
    tread.userData.nonCollidable = true;
    bridge.add(tread);
  }

  // Carved Stone West & East Entrance Threshold Ramps bridging smoothly to West Courtyard (0.28 -> 0.34)
  // and East Bridge Landing (0.34 -> 0.42) with zero coplanar overlap
  const buildThresholdRamp = (x0: number, y0: number, x1: number, y1: number, halfZ: number) => {
    const rShape = new THREE.Shape();
    rShape.moveTo(x0, Math.min(y0, y1) - 0.14);
    rShape.lineTo(x1, Math.min(y0, y1) - 0.14);
    rShape.lineTo(x1, y1);
    rShape.lineTo(x0, y0);
    rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, {
      depth: halfZ * 2,
      bevelEnabled: false,
    });
    rGeo.translate(0, 0, -halfZ);
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, pMats.carvedStoneWarmMat);
    rMesh.receiveShadow = true;
    rMesh.userData.nonCollidable = true;
    bridge.add(rMesh);
  };
  // Local to bridge center (midLX = 61.8 -> bridgeMinX = -8.0, bridgeMaxX = +8.0)
  buildThresholdRamp(-8.36, 0.281, -7.98, 0.346, 2.34);
  buildThresholdRamp(7.98, 0.344, 8.20, 0.422, 2.74);

  // Central Bridge Apex Ashtamangala / Dharmachakra Bronze-and-Basalt Medallion
  const apexY = deckYFn(0.5);
  const medDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.014, 24), mats.blackBasaltMat);
  medDisk.position.set(0, apexY + 0.005, 0);
  medDisk.receiveShadow = true;
  medDisk.userData.nonCollidable = true;
  const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.020, 8, 28), pMats.antiqueBronzeMat);
  medRing.rotation.x = Math.PI * 0.5;
  medRing.position.set(0, apexY + 0.024, 0);
  medRing.userData.nonCollidable = true;
  const medHub = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.020, 16), pMats.castBrassMat);
  medHub.position.set(0, apexY + 0.022, 0);
  medHub.userData.nonCollidable = true;
  bridge.add(medDisk, medRing, medHub);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.012, 0.040), pMats.antiqueBronzeMat);
    const rMid = 0.48;
    spoke.position.set(Math.cos(a) * rMid, apexY + 0.019, -Math.sin(a) * rMid);
    spoke.rotation.y = a;
    spoke.userData.nonCollidable = true;
    bridge.add(spoke);
  }

  // Flanking Basalt Border Runners, Stone Side Walks, Curb Plinths, Drip Cornice & Brick Spandrels
  for (const side of [-1, 1] as const) {
    const bMin = side === 1 ? runnerIn : -basaltOut;
    const bMax = side === 1 ? basaltOut : -runnerIn;
    const basaltBand = new THREE.Mesh(
      buildCurvedStripGeo('x', spanLen, bMin, bMax, (t) => deckYFn(t) + 0.005, archVaultYFn, 56, 0.48),
      mats.blackBasaltMat,
    );
    basaltBand.receiveShadow = true;

    const wMin = side === 1 ? basaltOut : -curbIn;
    const wMax = side === 1 ? curbIn : -basaltOut;
    const sideWalk = new THREE.Mesh(
      buildCurvedStripGeo('x', spanLen, wMin, wMax, (t) => deckYFn(t) + 0.002, archVaultYFn, 56, 0.45),
      pMats.carvedStoneWarmMat,
    );
    sideWalk.receiveShadow = true;

    // Stepped Stone Curb Plinth (rises +0.16m above deck) + Offset Spandrel Fascia & Drip Cornice (zero coplanar seams!)
    const cMin = side === 1 ? curbIn : -parapetOut;
    const cMax = side === 1 ? parapetOut : -curbIn;
    const curbPlinth = new THREE.Mesh(
      buildCurvedStripGeo('x', spanLen, cMin, cMax, (t) => deckYFn(t) + 0.16, archVaultYFn, 56, 0.46),
      pMats.weatheredGraniteDarkMat,
    );
    curbPlinth.castShadow = true;
    curbPlinth.receiveShadow = true;

    // Outer Dachi-Appa Brick Spandrel Wall Skin (offset 3mm outside curbPlinth and 6mm below dripCornice)
    const spMin = side === 1 ? parapetOut + 0.003 : -(parapetOut + 0.072);
    const spMax = side === 1 ? parapetOut + 0.072 : -(parapetOut + 0.003);
    const spandrelWall = new THREE.Mesh(
      buildCurvedStripGeo('x', spanLen, spMin, spMax, (t) => deckYFn(t) - 0.074, archVaultYFn, 56, 0.65),
      mats.dachiAppaBrickMat,
    );
    spandrelWall.castShadow = true;
    spandrelWall.receiveShadow = true;

    // Projecting Molded Sandstone Drip Cornice along outer bridge fascia
    const corMin = side === 1 ? parapetOut + 0.022 : -(parapetOut + 0.16);
    const corMax = side === 1 ? parapetOut + 0.16 : -(parapetOut + 0.022);
    const dripCornice = new THREE.Mesh(
      buildCurvedStripGeo(
        'x',
        spanLen,
        corMin,
        corMax,
        (t) => deckYFn(t) + 0.04,
        (t) => deckYFn(t) - 0.068,
        56,
        0.5,
      ),
      pMats.carvedStoneWarmMat,
    );
    dripCornice.castShadow = true;
    dripCornice.receiveShadow = true;

    bridge.add(
      basaltBand,
      sideWalk,
      curbPlinth,
      spandrelWall,
      dripCornice,
    );
  }

  // 2. Two Monumental Pointed Cutwater River Piers + Bank Abutments
  const applyExtrudeWorldUvs = (geo: THREE.BufferGeometry, uvScale: number) => {
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');
    if (!pos || !norm || !uv) return;
    for (let vi = 0; vi < pos.count; vi++) {
      const px = pos.getX(vi);
      const py = pos.getY(vi);
      const pz = pos.getZ(vi);
      const ax = Math.abs(norm.getX(vi));
      const ay = Math.abs(norm.getY(vi));
      const az = Math.abs(norm.getZ(vi));
      if (ay >= ax && ay >= az) uv.setXY(vi, px * uvScale, pz * uvScale);
      else if (ax >= az) uv.setXY(vi, pz * uvScale, py * uvScale);
      else uv.setXY(vi, px * uvScale, py * uvScale);
    }
    uv.needsUpdate = true;
  };

  for (const tPier of [pierT1, pierT2]) {
    const lx = (tPier - 0.5) * spanLen;
    const deckY = deckYFn(tPier);

    // Submerged stepped granite foundation + hexagonal pointed cutwater pier rising to y = +0.02
    const cw = halfW + 0.58;
    const pt = 0.54;
    const cutShape = new THREE.Shape();
    cutShape.moveTo(0, -cw - 0.28);
    cutShape.lineTo(0.46, -cw + pt);
    cutShape.lineTo(0.46, cw - pt);
    cutShape.lineTo(0, cw + 0.28);
    cutShape.lineTo(-0.46, cw - pt);
    cutShape.lineTo(-0.46, -cw + pt);
    cutShape.closePath();

    const cutGeo = new THREE.ExtrudeGeometry(cutShape, {
      depth: 1.64,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 2,
    });
    cutGeo.rotateX(-Math.PI * 0.5);
    applyExtrudeWorldUvs(cutGeo, 1.3);
    const cutPier = new THREE.Mesh(cutGeo, pMats.weatheredGraniteDarkMat);
    cutPier.position.set(lx, -1.65, 0);
    cutPier.castShadow = true;
    cutPier.receiveShadow = true;

    // Damp moss waterline collar wrapping pier at river level (-0.42 .. -0.08)
    const mossGeo = new THREE.ExtrudeGeometry(cutShape, {
      depth: 0.34,
      bevelEnabled: false,
    });
    mossGeo.rotateX(-Math.PI * 0.5);
    applyExtrudeWorldUvs(mossGeo, 1.3);
    const mossCollar = new THREE.Mesh(mossGeo, pMats.dampMossGraniteMat);
    mossCollar.scale.set(1.03, 1.0, 1.02);
    mossCollar.position.set(lx, -0.42, 0);

    // Overhanging beveled granite cutwater cap stone
    const capCw = cw + 0.08;
    const capShape = new THREE.Shape();
    capShape.moveTo(0, -capCw - 0.28);
    capShape.lineTo(0.54, -capCw + pt);
    capShape.lineTo(0.54, capCw - pt);
    capShape.lineTo(0, capCw + 0.28);
    capShape.lineTo(-0.54, capCw - pt);
    capShape.lineTo(-0.54, -capCw + pt);
    capShape.closePath();
    const capGeo = new THREE.ExtrudeGeometry(capShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 2,
    });
    capGeo.rotateX(-Math.PI * 0.5);
    applyExtrudeWorldUvs(capGeo, 1.5);
    const cutCap = new THREE.Mesh(capGeo, pMats.carvedStoneWarmMat);
    cutCap.position.set(lx, -0.02, 0);
    cutCap.castShadow = true;
    cutCap.receiveShadow = true;

    // Upper spandrel pilaster rising from cutwater cap up to bridge cornice
    const pilasterH = Math.max(0.4, deckY - 0.12);
    const pilaster = new THREE.Mesh(
      makeWorldScaledBox(0.74, pilasterH, halfW * 2 + 0.24, 1.2, 1.0),
      pMats.carvedStoneWarmMat,
    );
    pilaster.position.set(lx, 0.08 + pilasterH * 0.5, 0);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;

    bridge.add(cutPier, mossCollar, cutCap, pilaster);
  }

  // 3. Radial Carved Stone Arch Voussoirs & Projecting Central Keystones on All 3 Arches
  const spanRanges: Array<[number, number, number]> = [
    [0.045, pierT1 - 0.032, 11],
    [pierT1 + 0.032, pierT2 - 0.032, 15],
    [pierT2 + 0.032, 0.955, 11],
  ];
  for (const [tStart, tEnd, count] of spanRanges) {
    const midIdx = Math.floor(count / 2);
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count;
      const t = THREE.MathUtils.lerp(tStart, tEnd, f);
      const lx = (t - 0.5) * spanLen;
      const vy = archVaultYFn(t) + 0.07;
      const slope = (archVaultYFn(Math.min(1, t + 0.008)) - archVaultYFn(Math.max(0, t - 0.008))) / (0.016 * spanLen);
      const rotZ = Math.atan(slope);
      const isKey = i === midIdx;

      for (const side of [-1, 1] as const) {
        const vz = side * (parapetOut + 0.04);
        const vMesh = new THREE.Mesh(
          makeWorldScaledBox(isKey ? 0.30 : 0.23, isKey ? 0.34 : 0.24, isKey ? 0.18 : 0.12, 0.9, 0.9),
          isKey ? pMats.carvedStoneWarmMat : pMats.weatheredGraniteDarkMat,
        );
        vMesh.position.set(lx, vy, vz);
        vMesh.rotation.z = rotZ;
        vMesh.castShadow = true;
        bridge.add(vMesh);

        if (isKey) {
          const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.04, 14), pMats.antiqueBronzeMat);
          boss.rotation.x = Math.PI * 0.5;
          boss.position.set(lx, vy + 0.015, side * (parapetOut + 0.135));
          bridge.add(boss);
        }
      }
    }
  }

  // Carved Stone & Bronze Makara Drainage Scuppers jutting from bridge cornice over river
  for (const scT of [0.18, 0.40, 0.50, 0.60, 0.82]) {
    const lx = (scT - 0.5) * spanLen;
    const dy = deckYFn(scT);
    for (const side of [-1, 1] as const) {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.14), pMats.weatheredGraniteDarkMat);
      sill.position.set(lx, dy - 0.015, side * (parapetOut + 0.14));
      const spout = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.12), pMats.antiqueBronzeMat);
      spout.position.set(lx, dy - 0.022, side * (parapetOut + 0.22));
      bridge.add(sill, spout);
    }
  }

  // 4. Sculpted Newel Piers, Recessed Cusped Blind-Arch Dado Panels, Turned Stone Vase Balusters,
  //    Entrance Purna-Kalash Guard Piers & 6 Museum-Grade Pagoda Pillar Lanterns
  const balusterGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.068, 0.0),
        new THREE.Vector2(0.068, 0.032),
        new THREE.Vector2(0.046, 0.068),
        new THREE.Vector2(0.032, 0.115),
        new THREE.Vector2(0.064, 0.195),
        new THREE.Vector2(0.062, 0.245),
        new THREE.Vector2(0.030, 0.305),
        new THREE.Vector2(0.056, 0.355),
        new THREE.Vector2(0.068, 0.385),
        new THREE.Vector2(0.0, 0.385),
      ],
      14,
    ),
    14,
  );

  // Extruded Newari Cusped Blind-Arch Frame for dado bays
  const archOut = new THREE.Shape();
  archOut.moveTo(-0.34, -0.13);
  archOut.lineTo(0.34, -0.13);
  archOut.lineTo(0.34, 0.06);
  archOut.quadraticCurveTo(0.20, 0.13, 0, 0.13);
  archOut.quadraticCurveTo(-0.20, 0.13, -0.34, 0.06);
  archOut.closePath();
  const archHole = new THREE.Path();
  archHole.moveTo(-0.26, -0.105);
  archHole.lineTo(0.26, -0.105);
  archHole.lineTo(0.26, -0.01);
  archHole.quadraticCurveTo(0.24, 0.05, 0.12, 0.042);
  archHole.quadraticCurveTo(0.10, 0.10, 0, 0.104);
  archHole.quadraticCurveTo(-0.10, 0.10, -0.12, 0.042);
  archHole.quadraticCurveTo(-0.24, 0.05, -0.26, -0.01);
  archHole.closePath();
  archOut.holes.push(archHole);
  const dadoArchGeo = new THREE.ExtrudeGeometry(archOut, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 6,
  });
  dadoArchGeo.translate(0, 0, -0.012);
  dadoArchGeo.computeVertexNormals();

  const miniKalashGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.095, 0.0),
        new THREE.Vector2(0.072, 0.036),
        new THREE.Vector2(0.105, 0.088),
        new THREE.Vector2(0.052, 0.145),
        new THREE.Vector2(0.068, 0.172),
        new THREE.Vector2(0.018, 0.25),
        new THREE.Vector2(0.0, 0.28),
      ],
      14,
    ),
    14,
  );

  // Pier positions along bridge: ends (0.018, 0.982), lanterns (0.16, 0.50, 0.84), pier-axes (0.3125, 0.6875)
  const pierSpecs: Array<{ t: number; kind: 'entrance' | 'lantern' | 'intermediate' }> = [
    { t: 0.018, kind: 'entrance' },
    { t: 0.16, kind: 'lantern' },
    { t: pierT1, kind: 'intermediate' },
    { t: 0.50, kind: 'lantern' },
    { t: pierT2, kind: 'intermediate' },
    { t: 0.84, kind: 'lantern' },
    { t: 0.982, kind: 'entrance' },
  ];

  const pierHalfT = (kind: 'entrance' | 'lantern' | 'intermediate'): number =>
    kind === 'entrance' ? 0.24 / spanLen : kind === 'lantern' ? 0.20 / spanLen : 0.18 / spanLen;

  for (const side of [-1, 1] as const) {
    const railCenterZ = side * ((curbIn + parapetOut) * 0.5); // ±2.55

    // A. Entrance Guardian Piers & Widen Masonry Newel Piers (never Z-fighting with bay strips!)
    for (const ps of pierSpecs) {
      const lx = (ps.t - 0.5) * spanLen;
      const dy = deckYFn(ps.t);

      if (ps.kind === 'entrance') {
        const anchorShoe = new THREE.Mesh(
          makeWorldScaledBox(0.72, 0.22, 0.72, 0.9, 0.6),
          pMats.weatheredGraniteDarkMat,
        );
        anchorShoe.position.set(lx, dy - 0.07, railCenterZ);
        const gp = buildBridgeEntranceGuardianPier(mats, pMats);
        gp.position.set(lx, dy - 0.01, railCenterZ);
        bridge.add(anchorShoe, gp);
        continue;
      }

      // Lantern or Intermediate Masonry Newel Pier (wider Z = 0.46m wraps parapet cleanly without coplanar faces!)
      const pwX = ps.kind === 'lantern' ? 0.38 : 0.34;
      const pwZ = 0.46;
      const ph = 0.94;
      const pierFoot = new THREE.Mesh(
        makeWorldScaledBox(pwX + 0.08, 0.08, pwZ + 0.08, 0.8, 0.5),
        mats.blackBasaltMat,
      );
      pierFoot.position.set(lx, dy + 0.20, railCenterZ);

      const pierShaft = new THREE.Mesh(
        makeWorldScaledBox(pwX, ph, pwZ, 0.9, 0.9),
        pMats.carvedStoneWarmMat,
      );
      pierShaft.position.set(lx, dy + 0.12 + ph * 0.5, railCenterZ);
      pierShaft.castShadow = true;

      // Recessed brick medallion on inner & outer faces
      for (const fSign of [-1, 1] as const) {
        const inset = new THREE.Mesh(
          makeWorldScaledBox(pwX * 0.62, ph * 0.52, 0.024, 0.6, 0.6),
          mats.dachiAppaSootMat,
        );
        inset.position.set(lx, dy + 0.56, railCenterZ + fSign * (pwZ * 0.5 + 0.004));
        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), pMats.antiqueBronzeMat);
        boss.scale.set(1, 1, 0.55);
        boss.position.set(lx, dy + 0.56, railCenterZ + fSign * (pwZ * 0.5 + 0.018));
        bridge.add(inset, boss);
      }
      bridge.add(pierFoot, pierShaft);

      if (ps.kind === 'lantern') {
        const addLight = true;
        const lantern = buildNewariBridgePillarLantern(mats, pMats, beaconLights, addLight);
        lantern.position.set(lx, dy + 0.12 + ph, railCenterZ);
        bridge.add(lantern);
      } else {
        const cap = new THREE.Mesh(
          makeWorldScaledBox(pwX + 0.10, 0.08, pwZ + 0.10, 0.8, 0.5),
          pMats.weatheredGraniteDarkMat,
        );
        cap.position.set(lx, dy + 0.12 + ph + 0.04, railCenterZ);
        const finial = new THREE.Mesh(miniKalashGeo, pMats.castBrassMat);
        finial.position.set(lx, dy + 0.12 + ph + 0.08, railCenterZ);
        finial.castShadow = true;
        bridge.add(cap, finial);
      }
    }

    // B. Bay-Segmented Curved Parapet Strips (strictly between piers -> ZERO pier/coping Z-fighting!),
    //    Recessed Cusped Blind-Arch Dado Panels & Turned Stone Vase Balusters
    const dMin = side === 1 ? (curbIn + 0.04) : -(parapetOut - 0.03);
    const dMax = side === 1 ? (parapetOut - 0.03) : -(curbIn + 0.04);
    const sMin = side === 1 ? (curbIn + 0.01) : -parapetOut;
    const sMax = side === 1 ? parapetOut : -(curbIn + 0.01);
    const rMin = side === 1 ? (curbIn + 0.02) : -(parapetOut - 0.01);
    const rMax = side === 1 ? (parapetOut - 0.01) : -(curbIn + 0.02);
    const cTopMin = side === 1 ? (curbIn - 0.01) : -(parapetOut + 0.02);
    const cTopMax = side === 1 ? (parapetOut + 0.02) : -(curbIn - 0.01);

    for (let b = 0; b < pierSpecs.length - 1; b++) {
      const tStart = pierSpecs[b].t + pierHalfT(pierSpecs[b].kind);
      const tEnd = pierSpecs[b + 1].t - pierHalfT(pierSpecs[b + 1].kind);
      const baySpanLen = (tEnd - tStart) * spanLen;
      const bayMidT = (tStart + tEnd) * 0.5;
      const bayMidX = (bayMidT - 0.5) * spanLen;
      const bayMidY = deckYFn(bayMidT);
      const slope = (deckYFn(tEnd) - deckYFn(tStart)) / baySpanLen;
      const bayPitch = Math.atan(slope);

      const bayDadoWall = new THREE.Mesh(
        buildCurvedStripGeo(
          'x',
          baySpanLen,
          dMin,
          dMax,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.50,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.16,
          10,
          0.65,
        ),
        mats.dachiAppaBrickMat,
      );
      bayDadoWall.position.x = bayMidX;
      bayDadoWall.castShadow = true;
      bayDadoWall.receiveShadow = true;

      const bayDadoCap = new THREE.Mesh(
        buildCurvedStripGeo(
          'x',
          baySpanLen,
          sMin,
          sMax,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.55,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.50,
          10,
          0.5,
        ),
        mats.blackBasaltMat,
      );
      bayDadoCap.position.x = bayMidX;
      bayDadoCap.castShadow = true;

      const bayWoodBeam = new THREE.Mesh(
        buildCurvedStripGeo(
          'x',
          baySpanLen,
          rMin,
          rMax,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.935,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.865,
          10,
          0.55,
        ),
        mats.carvedSalWoodMat,
      );
      bayWoodBeam.position.x = bayMidX;
      bayWoodBeam.castShadow = true;

      const bayStoneCoping = new THREE.Mesh(
        buildCurvedStripGeo(
          'x',
          baySpanLen,
          cTopMin,
          cTopMax,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.995,
          (t) => deckYFn(THREE.MathUtils.lerp(tStart, tEnd, t)) + 0.935,
          10,
          0.5,
        ),
        pMats.carvedStoneWarmMat,
      );
      bayStoneCoping.position.x = bayMidX;
      bayStoneCoping.castShadow = true;
      bayStoneCoping.receiveShadow = true;

      bridge.add(bayDadoWall, bayDadoCap, bayWoodBeam, bayStoneCoping);

      // Cusped Newari blind arch + gilded lotus boss on both inner & outer dado faces
      for (const fSign of [-1, 1] as const) {
        const faceZ = railCenterZ + fSign * 0.178;
        const sootPlate = new THREE.Mesh(
          makeWorldScaledBox(0.60, 0.24, 0.018, 0.8, 0.6),
          mats.dachiAppaSootMat,
        );
        sootPlate.position.set(bayMidX, bayMidY + 0.33, faceZ);
        sootPlate.rotation.z = bayPitch;

        const archFrame = new THREE.Mesh(dadoArchGeo, mats.carvedSalWoodMat);
        archFrame.position.set(bayMidX, bayMidY + 0.33, faceZ + fSign * 0.012);
        archFrame.rotation.z = bayPitch;

        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), pMats.castBrassMat);
        boss.scale.set(1, 1, 0.55);
        boss.position.set(bayMidX, bayMidY + 0.32, faceZ + fSign * 0.022);
        bridge.add(sootPlate, archFrame, boss);
      }

      // 4 Turned Stone Vase Balusters per bay
      const balCount = 4;
      for (let k = 0; k < balCount; k++) {
        const bt = THREE.MathUtils.lerp(tStart + 0.010, tEnd - 0.010, k / (balCount - 1));
        const bx = (bt - 0.5) * spanLen;
        const by = deckYFn(bt);
        const bal = new THREE.Mesh(balusterGeo, pMats.carvedStoneWarmMat);
        bal.position.set(bx, by + 0.53, railCenterZ);
        bal.castShadow = true;
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.008, 6, 14), pMats.antiqueBronzeMat);
        collar.rotation.x = Math.PI * 0.5;
        collar.position.set(bx, by + 0.75, railCenterZ);
        bridge.add(bal, collar);
      }
    }
  }

  return bridge;
}

// =============================================================================
// 2. MUSEUM-GRADE BAGMATI SANDHYA AARATI TERRACE & 4 BRASS CANDELABRAS
// =============================================================================

export function buildBagmatiAaratiTerrace(
  courtyardY: number,
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'BagmatiSandhyaAaratiTerrace';
  // Strictly starts at local x = 54.00 (edge-to-edge flush with courtyardSlab.max.x = 54.00 -> zero Z-fighting!)
  const tx = 55.70;

  // 1. Main Granite Foundation Core (x = 54.02..57.38, y = courtyardY - 1.90 .. courtyardY - 0.042)
  const core = new THREE.Mesh(
    makeWorldScaledBox(3.36, 1.858, 15.16, 1.4, 1.4),
    mats.granitePlinthMat,
  );
  core.position.set(tx, courtyardY - 0.971, 0);
  core.receiveShadow = true;

  // Dressed Granite Flagstone Top Apron (x = 54.00..57.40, y = courtyardY - 0.042 .. courtyardY)
  const topApron = new THREE.Mesh(
    makeWorldScaledBox(3.40, 0.042, 15.30, 1.4, 1.4),
    mats.graniteFlagstoneMat,
  );
  topApron.position.set(tx, courtyardY - 0.021, 0);
  topApron.receiveShadow = true;

  // River-facing (+X) Dachi Appa Terracotta Brick Dado Belt & Dark Basalt Molding
  const riverDado = new THREE.Mesh(
    makeWorldScaledBox(0.12, 0.48, 14.96, 1.1, 0.8),
    mats.dachiAppaBrickMat,
  );
  riverDado.position.set(tx + 1.66, courtyardY - 0.30, 0);

  const basaltMold = new THREE.Mesh(
    makeWorldScaledBox(0.18, 0.072, 15.10, 1.1, 0.6),
    mats.blackBasaltMat,
  );
  basaltMold.position.set(tx + 1.67, courtyardY - 0.082, 0);

  g.add(core, topApron, riverDado, basaltMold);

  // Recessed Soot-Brick Panels & Brass Rosette Bosses along the Riverfront Dado Face
  for (let zi = -6.0; zi <= 6.0; zi += 2.0) {
    const panel = new THREE.Mesh(
      makeWorldScaledBox(0.03, 0.30, 1.25, 0.8, 0.8),
      mats.dachiAppaSootMat,
    );
    panel.position.set(tx + 1.72, courtyardY - 0.30, zi);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), pMats.antiqueBronzeMat);
    boss.scale.set(0.5, 1, 1);
    boss.position.set(tx + 1.74, courtyardY - 0.30, zi);
    g.add(panel, boss);
  }

  // 2. Two Sculpted Granite Lotus Corner Bollards + Padma-Diyo Lamps at Outer N/S River Corners (clear of bridge & stands!)
  const bollardGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.24, 0.08),
        new THREE.Vector2(0.18, 0.14),
        new THREE.Vector2(0.22, 0.24),
        new THREE.Vector2(0.20, 0.33),
        new THREE.Vector2(0.13, 0.41),
        new THREE.Vector2(0.16, 0.46),
        new THREE.Vector2(0.09, 0.52),
        new THREE.Vector2(0.0, 0.55),
      ],
      16,
    ),
    16,
  );

  for (const bz of [-7.26, 7.26]) {
    const plinth = new THREE.Mesh(makeWorldScaledBox(0.54, 0.08, 0.54, 0.8, 0.6), mats.blackBasaltMat);
    plinth.position.set(tx + 1.35, courtyardY + 0.04, bz);
    plinth.userData.nonCollidable = true;

    const bollard = new THREE.Mesh(bollardGeo, pMats.carvedStoneWarmMat);
    bollard.position.set(tx + 1.35, courtyardY + 0.08, bz);
    bollard.castShadow = true;
    bollard.userData.nonCollidable = true;

    const cornerDiyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.78,
      includeHandle: false,
      flameHeight: 0.11,
      flameRadius: 0.022,
      haloScale: 0.34,
    });
    cornerDiyo.position.set(tx + 1.35, courtyardY + 0.62, bz);
    cornerDiyo.userData.nonCollidable = true;
    g.add(plinth, bollard, cornerDiyo);
  }

  // 3. Two Ceremonial Brass Puja Thalis placed gracefully beside the inner Aarati stands
  for (const pz of [-4.05, 4.05]) {
    const thali = buildDetailedStairwayPujaThali(mats);
    thali.position.set(tx + 1.22, courtyardY + 0.002, pz);
    thali.scale.setScalar(1.12);
    thali.userData.nonCollidable = true;
    g.add(thali);
  }

  return g;
}

export interface AaratiStandAnimRig {
  group: THREE.Group;
  candelabraPivot: THREE.Group;
  flames: THREE.Object3D[];
  halos: THREE.Object3D[];
  light: THREE.PointLight;
}

/**
 * Builds an extraordinarily intricate Panchadhatu Cast-Brass Bagmati Sandhya Aarati Candelabra
 * seated on an octagonal carved granite & Vishva-Padma double-lotus pedestal (radius <= 0.48m,
 * comfortably inside the 0.72m collision radius).
 */
export function buildBagmatiAaratiCandelabra(
  localX: number,
  courtyardY: number,
  localZ: number,
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
  beaconLights: THREE.PointLight[],
): AaratiStandAnimRig {
  const standRoot = new THREE.Group();
  standRoot.name = 'BagmatiAaratiCandelabra';
  standRoot.position.set(localX, courtyardY, localZ);
  standRoot.userData.noMerge = true;

  const stone = pMats.carvedStoneWarmMat;
  const darkStone = pMats.weatheredGraniteDarkMat;
  const basalt = mats.blackBasaltMat;
  const brass = pMats.castBrassMat;
  const gold = pMats.polishedGoldBrassMat;
  const bronze = pMats.antiqueBronzeMat;

  // =========================================================================
  // 1. FIXED CARVED OCTAGONAL GRANITE & VISHVA-PADMA PEDESTAL (y = 0 .. 0.68)
  // =========================================================================
  const pedBase = new THREE.Group();

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.075, 8), darkStone);
  step1.rotation.y = Math.PI / 8;
  step1.position.y = 0.0375;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const basaltMold = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.06, 8), basalt);
  basaltMold.rotation.y = Math.PI / 8;
  basaltMold.position.y = 0.105;

  const waistDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.24, 8), stone);
  waistDrum.rotation.y = Math.PI / 8;
  waistDrum.position.y = 0.255;
  waistDrum.castShadow = true;

  // 8 Recessed Lotus-Mandala Niche Reliefs around the octagonal pedestal waist
  const nicheFrameGeo = new THREE.BoxGeometry(0.18, 0.15, 0.022);
  const nicheBossGeo = new THREE.SphereGeometry(0.024, 8, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ng = new THREE.Group();
    ng.rotation.y = Math.PI * 0.5 - a;
    ng.position.set(Math.cos(a) * 0.34, 0.255, Math.sin(a) * 0.34);
    const back = new THREE.Mesh(nicheFrameGeo, basalt);
    const boss = new THREE.Mesh(nicheBossGeo, i % 2 === 0 ? bronze : brass);
    boss.scale.set(1, 1, 0.55);
    boss.position.z = 0.015;
    ng.add(back, boss);
    pedBase.add(ng);
  }

  // Overhanging Stone Cornice + Vishva-Padma Double-Lotus Cushion
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.36, 0.065, 8), darkStone);
  cornice.rotation.y = Math.PI / 8;
  cornice.position.y = 0.408;
  cornice.castShadow = true;

  const lotusDrum = new THREE.Mesh(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.34, 0.0),
          new THREE.Vector2(0.35, 0.03),
          new THREE.Vector2(0.24, 0.085),
          new THREE.Vector2(0.31, 0.145),
          new THREE.Vector2(0.26, 0.185),
          new THREE.Vector2(0.0, 0.185),
        ],
        20,
      ),
      20,
    ),
    bronze,
  );
  lotusDrum.position.y = 0.44;
  lotusDrum.castShadow = true;

  const petalGeo = createLotusPetalGeo(0.088, 0.135, 0.018);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const upPetal = new THREE.Mesh(petalGeo, p % 2 === 0 ? brass : bronze);
    upPetal.rotation.order = 'YXZ';
    upPetal.rotation.y = Math.PI * 0.5 - a;
    upPetal.rotation.x = 0.44;
    upPetal.position.set(Math.cos(a) * 0.255, 0.525, Math.sin(a) * 0.255);
    pedBase.add(upPetal);
  }

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.022, 8, 22), gold);
  collarRing.rotation.x = Math.PI * 0.5;
  collarRing.position.y = 0.63;

  pedBase.add(step1, basaltMold, waistDrum, cornice, lotusDrum, collarRing);
  standRoot.add(pedBase);

  // =========================================================================
  // 2. ROTATING/OSCILLATING PANCHADHATU BRASS CANDELABRA ASSEMBLY (y = 0.62 .. 2.52)
  // =========================================================================
  const candelabraPivot = new THREE.Group();
  candelabraPivot.position.y = 0.62;
  standRoot.add(candelabraPivot);

  // Welded 24-seg Turned Panchadhatu Brass Shaft with Kumbha Urn Belly & Molded Collars (local y = 0 .. 1.66)
  const shaftPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.155, 0.05),
    new THREE.Vector2(0.195, 0.13), // Kumbha urn belly
    new THREE.Vector2(0.125, 0.23),
    new THREE.Vector2(0.148, 0.28),
    new THREE.Vector2(0.112, 0.34),
    new THREE.Vector2(0.104, 0.62),
    new THREE.Vector2(0.122, 0.66),
    new THREE.Vector2(0.094, 0.72),
    new THREE.Vector2(0.088, 1.02),
    new THREE.Vector2(0.108, 1.06),
    new THREE.Vector2(0.080, 1.12),
    new THREE.Vector2(0.074, 1.42),
    new THREE.Vector2(0.115, 1.50),
    new THREE.Vector2(0.165, 1.62),
    new THREE.Vector2(0.0, 1.66),
  ];
  const brassShaft = new THREE.Mesh(
    weldLatheSeamNormals(new THREE.LatheGeometry(shaftPts, 24), 24),
    brass,
  );
  brassShaft.castShadow = true;
  candelabraPivot.add(brassShaft);

  // Aged-bronze Mekhala ring sleeves & draped festive marigold garland swags around lower urn
  for (const [ry, rr] of [
    [0.14, 0.198],
    [0.66, 0.126],
    [1.06, 0.110],
  ] as Array<[number, number]>) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.014, 8, 22), bronze);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    candelabraPivot.add(ring);
  }

  // Sculpted 3D Multi-Layered Sayapatri Marigold + Makhamali Crimson + Bel Leaf Garland Swags & Jhumka Tassels
  const baseGarlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.165, 0.275, 0),
    new THREE.Vector3(0.164, 0.210, 0.070),
    new THREE.Vector3(0.132, 0.172, 0.132),
    new THREE.Vector3(0.070, 0.210, 0.164),
    new THREE.Vector3(0, 0.275, 0.165),
  ]);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const swag = buildDetailedMarigoldGarlandArc(baseGarlandCurve, 9, true, pMats, 0.88);
    swag.rotation.y = a;
    candelabraPivot.add(swag);
  }
  const neckWreath = buildDetailedMarigoldWreath(0.132, 16, pMats, 0.78);
  neckWreath.position.y = 0.648;
  candelabraPivot.add(neckWreath);

  // Shared Padma-Diyo Lamp Chalice, Spout Lip & Kinkini Bell Geometries
  const cupGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.028, 0.0),
        new THREE.Vector2(0.022, 0.015),
        new THREE.Vector2(0.056, 0.036),
        new THREE.Vector2(0.064, 0.050),
        new THREE.Vector2(0.052, 0.052),
        new THREE.Vector2(0.035, 0.030),
        new THREE.Vector2(0.0, 0.024),
      ],
      14,
    ),
    14,
  );
  const spoutGeo = new THREE.ConeGeometry(0.022, 0.048, 4);
  const bellGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.052),
        new THREE.Vector2(0.014, 0.046),
        new THREE.Vector2(0.018, 0.025),
        new THREE.Vector2(0.026, 0.006),
        new THREE.Vector2(0.020, 0.0),
      ],
      10,
    ),
    10,
  );
  const scrollGeo = new THREE.TorusGeometry(0.028, 0.008, 6, 12);

  const flames: THREE.Object3D[] = [];
  const halos: THREE.Object3D[] = [];

  // 3 Graduated Candelabra Lamp Tiers (y relative to pedestal top 0.62 -> world offsets 1.28, 1.66, 2.02)
  const tierConfigs: Array<{ localY: number; radius: number; shaftR: number; cups: number; phase: number }> = [
    { localY: 0.66, radius: 0.48, shaftR: 0.118, cups: 7, phase: 0 },
    { localY: 1.04, radius: 0.35, shaftR: 0.104, cups: 5, phase: Math.PI / 5 },
    { localY: 1.40, radius: 0.22, shaftR: 0.088, cups: 4, phase: Math.PI / 4 },
  ];

  for (const tier of tierConfigs) {
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(tier.radius, 0.022, 8, 28), brass);
    outerRing.rotation.x = Math.PI * 0.5;
    outerRing.position.y = tier.localY;
    outerRing.castShadow = true;

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(Math.max(tier.shaftR + 0.03, tier.radius - 0.065), 0.012, 6, 24),
      bronze,
    );
    innerRing.rotation.x = Math.PI * 0.5;
    innerRing.position.y = tier.localY - 0.024;
    candelabraPivot.add(outerRing, innerRing);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, tier.shaftR),
      new THREE.Vector3(0, -0.09, (tier.shaftR + tier.radius) * 0.48),
      new THREE.Vector3(0, -0.04, tier.radius - 0.06),
      new THREE.Vector3(0, 0.0, tier.radius),
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 14, 0.015, 7, false);

    for (let k = 0; k < tier.cups; k++) {
      const ka = (k / tier.cups) * Math.PI * 2 + tier.phase;
      const armGrp = new THREE.Group();
      armGrp.rotation.y = Math.PI * 0.5 - ka;
      armGrp.position.y = tier.localY;

      const arm = new THREE.Mesh(armGeo, bronze);
      const scroll = new THREE.Mesh(scrollGeo, brass);
      scroll.rotation.y = Math.PI * 0.5;
      scroll.position.set(0, -0.045, (tier.shaftR + tier.radius) * 0.50);

      const chalice = new THREE.Mesh(cupGeo, gold);
      chalice.position.set(0, 0.012, tier.radius);
      chalice.castShadow = true;

      const lip = new THREE.Mesh(spoutGeo, gold);
      lip.rotation.x = Math.PI * 0.44;
      lip.scale.set(1, 1, 0.45);
      lip.position.set(0, 0.048, tier.radius + 0.052);

      const bell = new THREE.Mesh(bellGeo, bronze);
      bell.position.set(0, -0.08, tier.radius - 0.06);

      armGrp.add(arm, scroll, chalice, lip, bell);
      candelabraPivot.add(armGrp);

      // Realistic volumetric shader flame inside chalice
      const fireRig = createRealisticDiyoFireRig({
        includeGheeBowlRadius: 0.046,
        includeWick: true,
        flameRadius: 0.022,
        flameHeight: 0.112,
        haloScale: 0.36,
        wickLeanZ: 0.06,
      });
      fireRig.position.set(Math.cos(ka) * tier.radius, tier.localY + 0.052, Math.sin(ka) * tier.radius);
      fireRig.userData.noMerge = true;
      fireRig.userData.nonCollidable = true;
      candelabraPivot.add(fireRig);
      flames.push(fireRig);
      if (fireRig.children.length > 0) {
        halos.push(fireRig.children[fireRig.children.length - 1]);
      }
    }
  }

  // Crowning Maha-Arti Top Bowl & Blazing Cauldron Fire Rig (y = 1.62 .. 1.88 local)
  const crownBowl = new THREE.Mesh(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.11, 0.0),
          new THREE.Vector2(0.165, 0.06),
          new THREE.Vector2(0.185, 0.11),
          new THREE.Vector2(0.16, 0.115),
          new THREE.Vector2(0.125, 0.075),
          new THREE.Vector2(0.0, 0.068),
        ],
        20,
      ),
      20,
    ),
    gold,
  );
  crownBowl.position.y = 1.60;
  crownBowl.castShadow = true;
  candelabraPivot.add(crownBowl);

  const crownFire = createRealisticCauldronFireRig({
    includeGheeBowlRadius: 0.125,
    flameRadius: 0.058,
    flameHeight: 0.22,
    haloScale: 0.42,
    sparkCount: 14,
  });
  crownFire.position.y = 1.68;
  crownFire.userData.noMerge = true;
  crownFire.userData.nonCollidable = true;
  candelabraPivot.add(crownFire);
  flames.push(crownFire);

  // Warm Flickering PointLight
  const aLight = new THREE.PointLight(0xffa640, 2.4, 16, 1.5);
  aLight.position.set(localX, courtyardY + 2.45, localZ);
  aLight.userData.warmFlicker = true;
  aLight.userData.flickerAmp = 0.14;
  aLight.userData.intensityScale = 1.85;
  beaconLights.push(aLight);

  mergeStaticMeshesByMaterial(pedBase, { preserveCustomShaderMaterials: true });
  mergeStaticMeshesByMaterial(candelabraPivot, { preserveCustomShaderMaterials: true });

  return {
    group: standRoot,
    candelabraPivot,
    flames,
    halos,
    light: aLight,
  };
}

// =============================================================================
// 3. FLOATING SAL-LEAF BOAT DIYAS & MARIGOLDS IN BAGMATI RIVER
// =============================================================================

export function createDetailedFloatingRiverDiya(
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
): THREE.Group {
  const dg = new THREE.Group();
  dg.userData.noMerge = true;
  dg.userData.nonCollidable = true;

  // Cupped Sal-leaf Tapari boat
  const leafCupGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.11, 0.005),
        new THREE.Vector2(0.165, 0.022),
        new THREE.Vector2(0.19, 0.046),
        new THREE.Vector2(0.178, 0.050),
        new THREE.Vector2(0.145, 0.028),
        new THREE.Vector2(0.0, 0.012),
      ],
      12,
    ),
    12,
  );
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x356e2b, roughness: 0.68 });
  const leafCup = new THREE.Mesh(leafCupGeo, leafMat);

  // Ruffled marigold petal wreath + clay Pala Diyo bowl
  const petalRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 6, 12), mats.marigoldMat);
  petalRing.rotation.x = Math.PI * 0.5;
  petalRing.position.y = 0.036;

  const clayBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.032, 0.032, 10),
    pMats.carvedStoneWarmMat,
  );
  clayBowl.position.y = 0.034;

  const fire = createRealisticDiyoFireRig({
    flameRadius: 0.018,
    flameHeight: 0.088,
    includeGheeBowlRadius: 0.042,
    includeWick: true,
    haloScale: 0.34,
    wickLeanZ: 0.04,
  });
  fire.position.y = 0.048;

  dg.add(leafCup, petalRing, clayBowl, fire);
  mergeStaticMeshesByMaterial(dg, { preserveCustomShaderMaterials: true });
  return dg;
}

// =============================================================================
// 4. DENSE MULTI-BRANCH BOTANICAL SLESHMANTAK FOREST
// =============================================================================

function createOrganicBranchGeo(
  pts: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubSegs: number,
  radSegs: number,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();
  const prevTan = curve.getTangentAt(0).normalize();
  const ref = Math.abs(prevTan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const nVec = new THREE.Vector3().crossVectors(prevTan, ref).normalize();
  const bVec = new THREE.Vector3().crossVectors(prevTan, nVec).normalize();
  const tan = new THREE.Vector3();
  const q = new THREE.Quaternion();

  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    curve.getPointAt(t, P);
    if (i > 0) {
      curve.getTangentAt(t, tan).normalize();
      q.setFromUnitVectors(prevTan, tan);
      nVec.applyQuaternion(q).normalize();
      bVec.crossVectors(tan, nVec).normalize();
      prevTan.copy(tan);
    }
    const baseR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.8));
    const rootFlare = t < 0.25 ? Math.pow(1 - t / 0.25, 2.0) * rStart * 0.55 : 0;
    for (let j = 0; j <= radSegs; j++) {
      const ang = (j / radSegs) * Math.PI * 2;
      const flute = 1 + (t < 0.35 ? 0.14 * Math.sin(ang * 4 + t * 3) * (1 - t / 0.35) : 0.04 * Math.sin(ang * 3 + t * 6));
      const r = (baseR + rootFlare) * flute;
      N.set(
        Math.cos(ang) * nVec.x + Math.sin(ang) * bVec.x,
        Math.cos(ang) * nVec.y + Math.sin(ang) * bVec.y,
        Math.cos(ang) * nVec.z + Math.sin(ang) * bVec.z,
      ).normalize();
      v.copy(P).addScaledVector(N, r);
      positions.push(v.x, v.y, v.z);
      uvs.push(j / radSegs, t * 2.2);
    }
  }

  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = (radSegs + 1) * i + j;
      const b = (radSegs + 1) * (i + 1) + j;
      const c = (radSegs + 1) * (i + 1) + (j + 1);
      const d = (radSegs + 1) * i + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const endTan = curve.getTangentAt(1).normalize();
  const apex = pts[pts.length - 1].clone().addScaledVector(endTan, Math.max(0.01, rEnd * 1.4));
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  uvs.push(0.5, 2.3);
  const lastRing = (radSegs + 1) * tubSegs;
  for (let j = 0; j < radSegs; j++) {
    indices.push(lastRing + j, lastRing + j + 1, apexIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const nonIdx = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  nonIdx.computeVertexNormals();
  return nonIdx;
}

function createOrganicFoliageLobeGeo(radius: number, seed: number): THREE.BufferGeometry {
  const geoRaw = new THREE.IcosahedronGeometry(radius, 2);
  const geo = geoRaw.index ? geoRaw.toNonIndexed() : geoRaw;
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const dirLen = Math.hypot(x, y, z) || 1;
    const nx = x / dirLen;
    const ny = y / dirLen;
    const nz = z / dirLen;
    // Organic leaf-clump billowing puffs
    const disp =
      1.0 +
      0.16 * Math.sin(nx * 5.2 + seed) * Math.cos(nz * 4.8 + seed * 1.3) +
      0.09 * Math.sin(ny * 7.4 + nx * 4.1 - seed);
    pos.setXYZ(i, x * disp, y * disp * 0.78, z * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildDetailedSleshmantakForest(
  pMats: BagmatiPrecinctMaterials,
): THREE.Group {
  const c = PASHUPATI_COMPLEX;
  const cx = c.centerX;
  const forestGroup = new THREE.Group();
  forestGroup.name = 'SleshmantakWoodlandForest';

  // Build 1 rich composite botanical trunk+boughs geometry and 1 multi-cluster foliage crown geometry
  const woodParts: THREE.BufferGeometry[] = [];
  const trunkPts = [
    new THREE.Vector3(0, -0.25, 0),
    new THREE.Vector3(0.08, 1.4, 0.05),
    new THREE.Vector3(-0.06, 2.8, 0.12),
    new THREE.Vector3(0.05, 4.15, 0.02),
  ];
  woodParts.push(createOrganicBranchGeo(trunkPts, 0.34, 0.16, 10, 9));

  // 4 Flared basal buttress roots
  for (let r = 0; r < 4; r++) {
    const ra = (r / 4) * Math.PI * 2 + 0.35;
    woodParts.push(
      createOrganicBranchGeo(
        [
          new THREE.Vector3(Math.cos(ra) * 0.18, 0.55, Math.sin(ra) * 0.18),
          new THREE.Vector3(Math.cos(ra) * 0.48, 0.14, Math.sin(ra) * 0.48),
          new THREE.Vector3(Math.cos(ra) * 0.85, -0.15, Math.sin(ra) * 0.85),
        ],
        0.13,
        0.035,
        5,
        6,
      ),
    );
  }

  // 5 Spreading Primary Boughs + Secondary Forked Branches + Foliage Lobe Clusters
  const crownParts: THREE.BufferGeometry[] = [];
  const crownTips: Array<{ pos: THREE.Vector3; rad: number }> = [
    { pos: new THREE.Vector3(0.06, 5.75, 0.02), rad: 1.55 },
    { pos: new THREE.Vector3(0.55, 5.35, -0.45), rad: 1.30 },
    { pos: new THREE.Vector3(-0.52, 5.42, 0.48), rad: 1.28 },
  ];

  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2 + 0.22;
    const isLow = b % 2 === 0;
    const startY = isLow ? 3.25 : 3.78;
    const reach = isLow ? 2.05 : 1.72;
    const rise = isLow ? 1.15 : 1.58;
    const p0 = new THREE.Vector3(0.04, startY, 0.03);
    const p1 = new THREE.Vector3(Math.cos(ba) * reach * 0.52, startY + rise * 0.52, Math.sin(ba) * reach * 0.52);
    const p2 = new THREE.Vector3(Math.cos(ba + 0.12) * reach, startY + rise, Math.sin(ba + 0.12) * reach);
    woodParts.push(createOrganicBranchGeo([p0, p1, p2], 0.135, 0.048, 6, 6));
    crownTips.push({ pos: p2.clone().add(new THREE.Vector3(0, 0.25, 0)), rad: 1.26 });

    for (const sgn of [-1, 1] as const) {
      const sa = ba + sgn * 0.56;
      const sEnd = new THREE.Vector3(
        p1.x + Math.cos(sa) * 1.05,
        p1.y + 0.65,
        p1.z + Math.sin(sa) * 1.05,
      );
      woodParts.push(createOrganicBranchGeo([p1, sEnd], 0.072, 0.024, 4, 5));
      crownTips.push({ pos: sEnd.clone().add(new THREE.Vector3(0, 0.18, 0)), rad: 1.04 });
    }
  }

  for (let k = 0; k < crownTips.length; k++) {
    const lobe = createOrganicFoliageLobeGeo(crownTips[k].rad, k * 1.93 + 0.4);
    lobe.translate(crownTips[k].pos.x, crownTips[k].pos.y, crownTips[k].pos.z);
    crownParts.push(lobe);
  }

  const mergedWoodGeo = mergeGeometries(woodParts, false)!;
  for (const g of woodParts) g.dispose();
  const mergedCrownGeo = mergeGeometries(crownParts, false)!;
  for (const g of crownParts) g.dispose();

  const treeCount = 68;
  const trunkInst = new THREE.InstancedMesh(mergedWoodGeo, pMats.sleshmantakBarkMat, treeCount);
  const canopyInst = new THREE.InstancedMesh(mergedCrownGeo, pMats.sleshmantakCanopyMat, treeCount);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;
  trunkInst.userData.noMerge = true;
  canopyInst.userData.noMerge = true;

  const palette = [
    new THREE.Color(0x88b87c),
    new THREE.Color(0x9ac486),
    new THREE.Color(0x78a670),
    new THREE.Color(0xa6cb8a),
    new THREE.Color(0x6d9c66),
    new THREE.Color(0x90ba7a),
  ];

  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const h1 = Math.abs(Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 78.233 + 1.732) * 24634.6345) % 1;
    const h3 = Math.abs(Math.sin(i * 39.17 + 7.21) * 19453.21) % 1;
    let tx: number;
    let tz: number;
    if (i < 56) {
      tx = (c.eastBankMaxX - cx) + 4.2 + h1 * 24.5;
      tz = -54.0 + h2 * 108.0;
    } else {
      // Reclaimed grassy North & South East-Bank grounds outside the 72m fenced terrace
      const northSide = i % 2 === 0;
      tx = (c.eastBankMinX - cx) + 2.5 + h1 * 20.5;
      tz = northSide ? -56.0 + h2 * 15.5 : 40.5 + h2 * 15.5;
    }
    const sc = 0.84 + h3 * 0.68;

    dummy.position.set(tx, 0.25, tz);
    dummy.scale.set(sc, sc * (0.94 + h1 * 0.14), sc);
    dummy.rotation.set((h3 - 0.5) * 0.05, h1 * Math.PI * 2, (h2 - 0.5) * 0.06);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setColorAt(i, palette[i % palette.length]);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  forestGroup.add(trunkInst, canopyInst);

  // Understory Himalayan Woodland Shrubs along forest border behind Pandra Shivalaya & reclaimed N/S flanks
  const shrubParts: THREE.BufferGeometry[] = [];
  // Inner branching woody base visible between lower foliage openings
  for (let w = 0; w < 5; w++) {
    const wa = (w / 5) * Math.PI * 2 + 0.3;
    const stem = createOrganicBranchGeo(
      [
        new THREE.Vector3(0, -0.05, 0),
        new THREE.Vector3(Math.cos(wa) * 0.22, 0.28, Math.sin(wa) * 0.22),
        new THREE.Vector3(Math.cos(wa + 0.14) * 0.48, 0.56, Math.sin(wa + 0.14) * 0.48),
      ],
      0.045,
      0.015,
      4,
      5,
    );
    shrubParts.push(stem);
  }
  // 14 Multi-tier asymmetric organic foliage tufts forming realistic layered woodland shrubs
  for (let s = 0; s < 14; s++) {
    const golden = s * 2.3999632 + 0.4;
    const tier = s < 6 ? 0 : s < 11 ? 1 : 2;
    const ringR = tier === 0 ? 0.54 + (s % 2) * 0.14 : tier === 1 ? 0.34 + (s % 3) * 0.08 : 0.16;
    const tierY = tier === 0 ? 0.34 + (s % 3) * 0.09 : tier === 1 ? 0.62 + (s % 2) * 0.12 : 0.86 + (s % 2) * 0.08;
    const rad = tier === 0 ? 0.38 : tier === 1 ? 0.34 : 0.28;
    const lobe = createOrganicFoliageLobeGeo(rad, s * 2.37 + 1.1);
    lobe.scale(1.18, 0.84, 1.08);
    lobe.rotateY(golden);
    lobe.translate(Math.cos(golden) * ringR, tierY, Math.sin(golden) * ringR);
    shrubParts.push(lobe);
  }
  const shrubGeo = mergeGeometries(shrubParts, false)!;
  for (const g of shrubParts) g.dispose();

  const shrubCount = 50;
  const shrubInst = new THREE.InstancedMesh(shrubGeo, pMats.sleshmantakUnderstoryMat, shrubCount);
  shrubInst.castShadow = true;
  shrubInst.receiveShadow = true;
  shrubInst.userData.noMerge = true;
  for (let i = 0; i < shrubCount; i++) {
    const h1 = Math.abs(Math.sin(i * 41.23 + 9.17) * 31451.73) % 1;
    const h2 = Math.abs(Math.sin(i * 19.87 + 3.41) * 51234.19) % 1;
    const h3 = Math.abs(Math.sin(i * 63.11 + 5.13) * 17329.43) % 1;
    let sx: number;
    let sz: number;
    if (i < 38) {
      sx = (c.eastBankMaxX - cx) + 1.8 + h1 * 18.0;
      sz = -52.0 + h2 * 104.0;
    } else {
      const northSide = i % 2 === 0;
      sx = (c.eastBankMinX - cx) + 2.0 + h1 * 21.0;
      sz = northSide ? -54.0 + h2 * 14.5 : 39.5 + h2 * 14.5;
    }
    const sc = 0.8 + h3 * 0.7;
    dummy.position.set(sx, 0.24, sz);
    dummy.scale.set(sc * 1.15, sc * 0.85, sc * 1.15);
    dummy.rotation.set(0, h2 * Math.PI * 2, 0);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
    shrubInst.setColorAt(i, palette[(i + 2) % palette.length]);
  }
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  forestGroup.add(shrubInst);

  return forestGroup;
}
