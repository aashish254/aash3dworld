import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';

export interface PumdikotPbrMaterials {
  diamondPlazaMat: THREE.MeshStandardMaterial;
  blushRotundaMat: THREE.MeshStandardMaterial;
  whitePlasterMat: THREE.MeshStandardMaterial;
  ribbedDomeMat: THREE.MeshStandardMaterial;
  blueMosaicMat: THREE.MeshStandardMaterial;
  emeraldRoofMat: THREE.MeshStandardMaterial;
  crimsonGateMat: THREE.MeshStandardMaterial;
  dachiAppaBrickMat: THREE.MeshStandardMaterial;
  graniteCurbMat: THREE.MeshStandardMaterial;
  greyPagodaStoneMat: THREE.MeshStandardMaterial;
  carvedTimberMat: THREE.MeshStandardMaterial;
  wroughtIronMat: THREE.MeshStandardMaterial;
  stainlessRailMat: THREE.MeshStandardMaterial;
  polishedBrassMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  shivaBlueMat: THREE.MeshStandardMaterial;
  shivaHairMat: THREE.MeshStandardMaterial;
  silverMoonMat: THREE.MeshStandardMaterial;
  tigerPeltMat: THREE.MeshStandardMaterial;
  rudrakshaMat: THREE.MeshStandardMaterial;
  blackBasaltMat: THREE.MeshStandardMaterial;
  sphatikCrystalMat: THREE.MeshPhysicalMaterial;
  garbhagrihaFloorMat: THREE.MeshStandardMaterial;
  signboardMat: THREE.MeshStandardMaterial;
  omPedimentMat: THREE.MeshStandardMaterial;
  kailashMuralMat: THREE.MeshStandardMaterial;
  kailashMuralMats: THREE.MeshStandardMaterial[];
  skylightGlassMat: THREE.MeshStandardMaterial;
  warmLampMat: THREE.MeshStandardMaterial;
  saffronClothMat: THREE.MeshStandardMaterial;
  marigoldMat: THREE.MeshStandardMaterial;
  belLeafMat: THREE.MeshStandardMaterial;
  honedSandstoneMat: THREE.MeshStandardMaterial;
  nicheBackstoneMat: THREE.MeshStandardMaterial;
  burnishedGoldMat: THREE.MeshStandardMaterial;
  ivoryMat: THREE.MeshStandardMaterial;
  dressedGraniteMat: THREE.MeshStandardMaterial;
  agedBronzeMat: THREE.MeshStandardMaterial;
  cowBronzeMat: THREE.MeshStandardMaterial;
  terracottaUrnMat: THREE.MeshStandardMaterial;
  pagodaRoofMat: THREE.MeshStandardMaterial;
  warmSandstoneTrimMat: THREE.MeshStandardMaterial;
  terracePavingMat: THREE.MeshStandardMaterial;
  stainedWindowMat: THREE.MeshStandardMaterial;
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
      fillText: noop,
      strokeText: noop,
      setLineDash: noop,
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

function hash2d(x: number, y: number, seed = 73): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const [nCan, nCtx] = makeCanvas(w, h);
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
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * w + x) * 4;
      dst.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(dst, 0, 0);
  return nCan;
}

function buildDiamondPlazaTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-diamond-map', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#c8c3b8';
    ctx.fillRect(0, 0, 512, 512);
    // Rotated 45-degree checkerboard of slate-blue granite & ivory-cream marble diamonds
    const cells = 4;
    const step = 512 / cells;
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(Math.PI * 0.25);
    const span = 512 * 1.6;
    const half = span * 0.5;
    const count = Math.ceil(span / (step * 0.707));
    const unit = step * 0.7071;
    for (let ix = -count; ix <= count; ix++) {
      for (let iy = -count; iy <= count; iy++) {
        const isDark = ((ix + iy) & 1) === 0;
        const n = hash2d(ix + 31, iy + 17, 11);
        if (isDark) {
          const r = Math.round(126 + n * 14);
          const g = Math.round(136 + n * 14);
          const b = Math.round(146 + n * 14);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
        } else {
          const r = Math.round(238 + n * 10);
          const g = Math.round(230 + n * 10);
          const b = Math.round(214 + n * 10);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
        }
        const px = ix * unit;
        const py = iy * unit;
        if (px + unit < -half || px > half || py + unit < -half || py > half) continue;
        ctx.fillRect(px + 2, py + 2, unit - 4, unit - 4);
      }
    }
    ctx.restore();
    // Subtle granite speckles
    for (let i = 0; i < 4200; i++) {
      const sx = hash2d(i, 1, 91) * 512;
      const sy = hash2d(i, 2, 92) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(25,35,48,0.07)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 20);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-diamond-normal', () => {
    const [hc, hCtx] = makeCanvas(512, 512);
    hCtx.fillStyle = '#909090';
    hCtx.fillRect(0, 0, 512, 512);
    const unit = (512 / 4) * 0.7071;
    hCtx.save();
    hCtx.translate(256, 256);
    hCtx.rotate(Math.PI * 0.25);
    const count = 12;
    for (let ix = -count; ix <= count; ix++) {
      for (let iy = -count; iy <= count; iy++) {
        hCtx.fillStyle = ((ix + iy) & 1) === 0 ? '#dcdcdc' : '#e6e6e6';
        hCtx.fillRect(ix * unit + 2.5, iy * unit + 2.5, unit - 5, unit - 5);
      }
    }
    hCtx.restore();
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 2.2));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 20);
    tex.anisotropy = 8;
    return tex;
  });

  const rough = getCachedTexture('pumdikot-diamond-rough', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#969696';
    ctx.fillRect(0, 0, 512, 512);
    const unit = (512 / 4) * 0.7071;
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(Math.PI * 0.25);
    for (let ix = -12; ix <= 12; ix++) {
      for (let iy = -12; iy <= 12; iy++) {
        ctx.fillStyle = ((ix + iy) & 1) === 0 ? '#6e6e6e' : '#585858';
        ctx.fillRect(ix * unit + 2.5, iy * unit + 2.5, unit - 5, unit - 5);
      }
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 20);
    return tex;
  });

  return { map, normal, rough };
}

function buildBlueMosaicTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-blue-mosaic-map', () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(0, 0, 256, 256);
    const cols = 16;
    const sz = 256 / cols;
    for (let y = 0; y < cols; y++) {
      for (let x = 0; x < cols; x++) {
        const n = hash2d(x, y, 53);
        if (n < 0.32) ctx.fillStyle = '#0e6d9c';
        else if (n < 0.68) ctx.fillStyle = '#1488bd';
        else ctx.fillStyle = '#22a4d6';
        ctx.fillRect(x * sz + 1, y * sz + 1, sz - 2, sz - 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.anisotropy = 4;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-blue-mosaic-normal', () => {
    const [hc, hCtx] = makeCanvas(256, 256);
    hCtx.fillStyle = '#707070';
    hCtx.fillRect(0, 0, 256, 256);
    const cols = 16;
    const sz = 256 / cols;
    hCtx.fillStyle = '#f0f0f0';
    for (let y = 0; y < cols; y++) {
      for (let x = 0; x < cols; x++) {
        hCtx.fillRect(x * sz + 1.5, y * sz + 1.5, sz - 3, sz - 3);
      }
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 2.0));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  });

  return { map, normal };
}

function buildRibbedDomeTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-ribbed-dome-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#f6f2ea';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 26;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const shade = 242 + Math.round(hash2d(r, 3, 21) * 9);
      ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 7})`;
      ctx.fillRect(0, y + 1, 512, rowH - 2);
      // Subtle lime-plaster shadow seam
      ctx.fillStyle = 'rgba(155, 146, 134, 0.22)';
      ctx.fillRect(0, y, 512, 1.4);
      const blocks = 16;
      const bw = 512 / blocks;
      const offset = (r % 2) * (bw * 0.5);
      for (let b = 0; b <= blocks; b++) {
        const bx = (b * bw + offset) % 512;
        ctx.fillStyle = 'rgba(162, 154, 142, 0.16)';
        ctx.fillRect(bx, y, 1.1, rowH);
      }
    }
    // Fine plaster grain
    for (let i = 0; i < 2400; i++) {
      const sx = hash2d(i, 5, 43) * 512;
      const sy = hash2d(i, 9, 47) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(148,138,125,0.06)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1.5);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-ribbed-dome-normal-v2', () => {
    const [hc, hCtx] = makeCanvas(512, 512);
    hCtx.fillStyle = '#d4d4d4';
    hCtx.fillRect(0, 0, 512, 512);
    const rows = 26;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      hCtx.fillStyle = '#929292';
      hCtx.fillRect(0, y, 512, 1.6);
      const blocks = 16;
      const bw = 512 / blocks;
      const offset = (r % 2) * (bw * 0.5);
      for (let b = 0; b <= blocks; b++) {
        const bx = (b * bw + offset) % 512;
        hCtx.fillStyle = '#a2a2a2';
        hCtx.fillRect(bx, y, 1.2, rowH);
      }
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 1.4));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1.5);
    tex.anisotropy = 8;
    return tex;
  });

  return { map, normal };
}

function buildShivaSculptSkinTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-shiva-skin-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#62afe8');
    grad.addColorStop(0.5, '#58a4de');
    grad.addColorStop(1.0, '#4d96d0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle divine Vibhuti / sacred mineral patina mottling (no stone-block lines!)
    for (let i = 0; i < 220; i++) {
      const cx = hash2d(i, 11, 131) * 512;
      const cy = hash2d(i, 17, 137) * 512;
      const rad = 12 + hash2d(i, 23, 139) * 34;
      const rGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rad);
      const bright = i % 3 === 0;
      rGrad.addColorStop(0, bright ? 'rgba(186, 230, 253, 0.08)' : 'rgba(30, 64, 115, 0.055)');
      rGrad.addColorStop(1, 'rgba(90, 166, 223, 0)');
      ctx.fillStyle = rGrad;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 3200; i++) {
      const sx = hash2d(i, 3, 149) * 512;
      const sy = hash2d(i, 7, 151) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(224,242,254,0.045)' : 'rgba(23,55,94,0.04)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-shiva-skin-normal-v2', () => {
    const [hc, hCtx] = makeCanvas(256, 256);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const sx = hash2d(i, 5, 163) * 256;
      const sy = hash2d(i, 9, 167) * 256;
      const v = 122 + Math.round(hash2d(i, 13, 173) * 14);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 0.45));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  });

  return { map, normal };
}

function buildBlushStuccoTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-blush-stucco-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#f1c2b0';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle plaster ashlar scoring & warm terracotta mottling
    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const n = hash2d(r, 2, 181) - 0.5;
      ctx.fillStyle = `rgb(${Math.round(241 + n * 8)}, ${Math.round(194 + n * 8)}, ${Math.round(176 + n * 8)})`;
      ctx.fillRect(0, y + 1, 512, rh - 1.5);
      ctx.fillStyle = 'rgba(165, 108, 88, 0.14)';
      ctx.fillRect(0, y, 512, 1.5);
    }
    for (let i = 0; i < 3600; i++) {
      const sx = hash2d(i, 3, 191) * 512;
      const sy = hash2d(i, 7, 193) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,238,0.08)' : 'rgba(180,115,92,0.06)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-blush-stucco-normal-v2', () => {
    const [hc, hCtx] = makeCanvas(256, 256);
    hCtx.fillStyle = '#848484';
    hCtx.fillRect(0, 0, 256, 256);
    const rows = 4;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      hCtx.fillStyle = '#686868';
      hCtx.fillRect(0, r * rh, 256, 1.5);
    }
    for (let i = 0; i < 2000; i++) {
      const sx = hash2d(i, 1, 197) * 256;
      const sy = hash2d(i, 2, 199) * 256;
      const v = 118 + Math.round(hash2d(i, 3, 211) * 24);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 1.1));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  });

  return { map, normal };
}

function buildEmeraldRoofTileTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-emerald-roof-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#1f8a58';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 18;
    const rows = 14;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const n = hash2d(col, r, 223);
        const rC = Math.round(28 + n * 16);
        const gC = Math.round(138 + n * 28);
        const bC = Math.round(88 + n * 18);
        const tileGrad = ctx.createLinearGradient(x, 0, x + cw, 0);
        tileGrad.addColorStop(0.0, `rgb(${Math.max(12, rC - 14)},${Math.max(85, gC - 38)},${Math.max(52, bC - 26)})`);
        tileGrad.addColorStop(0.35, `rgb(${rC},${gC},${bC})`);
        tileGrad.addColorStop(0.55, `rgb(${rC + 22},${Math.min(220, gC + 34)},${Math.min(165, bC + 26)})`);
        tileGrad.addColorStop(1.0, `rgb(${Math.max(12, rC - 16)},${Math.max(82, gC - 40)},${Math.max(50, bC - 28)})`);
        ctx.fillStyle = tileGrad;
        ctx.fillRect(x, y + 1, cw, rh - 2);
      }
      ctx.fillStyle = 'rgba(8, 48, 28, 0.42)';
      ctx.fillRect(0, y + rh - 3, 512, 3);
      ctx.fillStyle = 'rgba(167, 243, 208, 0.18)';
      ctx.fillRect(0, y, 512, 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-emerald-roof-normal-v2', () => {
    const [hc, hCtx] = makeCanvas(512, 512);
    hCtx.fillStyle = '#7c7c7c';
    hCtx.fillRect(0, 0, 512, 512);
    const cols = 18;
    const rows = 14;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const hGrad = hCtx.createLinearGradient(x, 0, x + cw, 0);
        hGrad.addColorStop(0.0, '#424242');
        hGrad.addColorStop(0.5, '#f2f2f2');
        hGrad.addColorStop(1.0, '#424242');
        hCtx.fillStyle = hGrad;
        hCtx.fillRect(x, y + 1, cw, rh - 3);
      }
      hCtx.fillStyle = '#2e2e2e';
      hCtx.fillRect(0, y + rh - 3, 512, 3);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 2.4));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = 8;
    return tex;
  });

  return { map, normal };
}

function buildTerracePavingTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-terrace-paving-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#e7dfd0';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 6;
    const rows = 6;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const stag = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + stag;
        const y = r * rh;
        const n = hash2d(col + 15, r + 9, 229) - 0.5;
        const warm = ((col + r) & 1) === 0;
        const base = warm ? 236 + Math.round(n * 12) : 218 + Math.round(n * 12);
        ctx.fillStyle = warm
          ? `rgb(${base},${base - 8},${base - 20})`
          : `rgb(${base - 8},${base - 6},${base})`;
        ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        ctx.strokeStyle = 'rgba(130, 120, 108, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 2, y + 2, cw - 4, rh - 4);
      }
    }
    for (let i = 0; i < 3000; i++) {
      const sx = hash2d(i, 3, 233) * 512;
      const sy = hash2d(i, 7, 239) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(90,82,72,0.06)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-terrace-paving-normal-v2', () => {
    const [hc, hCtx] = makeCanvas(512, 512);
    hCtx.fillStyle = '#888888';
    hCtx.fillRect(0, 0, 512, 512);
    const cols = 6;
    const rows = 6;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const stag = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + stag;
        const y = r * rh;
        hCtx.fillStyle = '#dcdcdc';
        hCtx.fillRect(x + 2.5, y + 2.5, cw - 5, rh - 5);
      }
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 1.8));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    tex.anisotropy = 8;
    return tex;
  });

  return { map, normal };
}

function buildStainedWindowTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-stained-window-map-v2', () => {
    const [c, ctx] = makeCanvas(256, 384);
    const bg = ctx.createRadialGradient(128, 180, 12, 128, 192, 185);
    bg.addColorStop(0.0, '#fef3c7');
    bg.addColorStop(0.35, '#fbbf24');
    bg.addColorStop(0.75, '#d97706');
    bg.addColorStop(1.0, '#78350f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 384);

    // Mandala lotus geometry inside stained-glass window
    ctx.save();
    ctx.translate(128, 182);
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.72)';
    ctx.lineWidth = 4;
    for (const rad of [34, 66, 94]) {
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 50, Math.sin(a) * 50, 24, 9, a, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // Outer lead came grid lines
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.8)';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 244, 372);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

function buildSignboardTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-signboard-map-v2', () => {
    const [c, ctx] = makeCanvas(1024, 320);
    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, '#681214');
    grad.addColorStop(0.5, '#510c0e');
    grad.addColorStop(1, '#3b0709');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 320);

    // Subtle diagonal brocade texture
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.045)';
    ctx.lineWidth = 2;
    for (let x = -320; x < 1280; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 320, 320);
      ctx.stroke();
    }

    // Triple layered gold filigree frame
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 1000, 296);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 976, 272);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(34, 34, 956, 252);

    // Ornate corner lotus rosettes & Newari corner scroll brackets
    for (const [cx, cy, sx, sy] of [
      [54, 54, 1, 1],
      [970, 54, -1, 1],
      [54, 266, 1, -1],
      [970, 266, -1, -1],
    ]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 10, Math.sin(a) * 10, 7, 3.2, a, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Flanking sacred Om & Trishul heraldic motifs
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText('ॐ', 112, 168);
    ctx.fillText('ॐ', 912, 168);

    // Golden embossed typography
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText('PUMDIKOT MAHADEV TEMPLE', 512, 108);

    // Ornamental divider line with central diamond
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(220, 130);
    ctx.lineTo(486, 130);
    ctx.moveTo(538, 130);
    ctx.lineTo(804, 130);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(512, 121);
    ctx.lineTo(524, 130);
    ctx.lineTo(512, 139);
    ctx.lineTo(500, 130);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText('108 ft Lord Shiva Sanctuary · Pokhara, Nepal', 512, 178);

    ctx.fillStyle = '#fed7aa';
    ctx.font = '23px Georgia, serif';
    ctx.fillText('Om Namah Shivaya · Shivakunda · Garbhagriha · 108 Shiva Lingams', 512, 238);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

function buildOmPedimentTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-om-pediment-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 256);
    const grad = ctx.createRadialGradient(256, 128, 18, 256, 128, 260);
    grad.addColorStop(0, '#fef3c7');
    grad.addColorStop(0.55, '#fde08e');
    grad.addColorStop(1, '#d99b43');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Emerald & gold filigree double border
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 472, 216);

    // Radiant lotus sunburst rays behind Om
    ctx.save();
    ctx.translate(256, 128);
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
      ctx.lineTo(Math.cos(a) * 102, Math.sin(a) * 102);
      ctx.stroke();
    }
    ctx.restore();

    // Flanking Damaru / Swastik-lotus accents
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    for (const cx of [86, 426]) {
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 14, 128 + Math.sin(a) * 14, 10, 4, a, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#9a3412';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 124px Georgia, serif';
    ctx.strokeText('ॐ', 256, 132);
    ctx.fillText('ॐ', 256, 132);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

function paintHimalayanPeaks(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  peaks: Array<{ x: number; y: number; w: number; snowColor: string; shadeColor: string; warmRim: string }>,
  seed: number,
) {
  for (let pIdx = 0; pIdx < peaks.length; pIdx++) {
    const pk = peaks[pIdx];
    const leftX = pk.x - pk.w * 0.5;
    const rightX = pk.x + pk.w * 0.5;

    // Jagged sunlit left facet + ridge spline
    ctx.beginPath();
    ctx.moveTo(leftX, horizonY);
    const steps = 12;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const rx = leftX + (pk.x - leftX) * t;
      const ry = horizonY + (pk.y - horizonY) * Math.pow(t, 0.92) + (hash2d(pIdx, s, seed) - 0.5) * 18;
      ctx.lineTo(rx, ry);
    }
    ctx.lineTo(pk.x, pk.y);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const rx = pk.x + (rightX - pk.x) * t;
      const ry = pk.y + (horizonY - pk.y) * Math.pow(t, 1.06) + (hash2d(pIdx + 17, s, seed + 5) - 0.5) * 18;
      ctx.lineTo(rx, ry);
    }
    ctx.lineTo(rightX, horizonY);
    ctx.closePath();

    const sunGrad = ctx.createLinearGradient(leftX, pk.y, pk.x + pk.w * 0.12, horizonY);
    sunGrad.addColorStop(0, pk.warmRim);
    sunGrad.addColorStop(0.42, pk.snowColor);
    sunGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = sunGrad;
    ctx.fill();

    // Deep sculpted glacial shadow facet on right ridge
    ctx.beginPath();
    ctx.moveTo(pk.x, pk.y);
    const spineMidX = pk.x + pk.w * 0.06;
    const spineMidY = (pk.y + horizonY) * 0.52;
    ctx.lineTo(spineMidX, spineMidY);
    ctx.lineTo(pk.x + pk.w * 0.02, horizonY);
    ctx.lineTo(rightX, horizonY);
    for (let s = steps - 1; s >= 1; s--) {
      const t = s / steps;
      const rx = pk.x + (rightX - pk.x) * t;
      const ry = pk.y + (horizonY - pk.y) * Math.pow(t, 1.06) + (hash2d(pIdx + 17, s, seed + 5) - 0.5) * 18;
      ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    const shGrad = ctx.createLinearGradient(pk.x, pk.y, rightX, horizonY);
    shGrad.addColorStop(0, pk.shadeColor);
    shGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = shGrad;
    ctx.fill();

    // Fine rocky couloirs, snow ribs & glacial strata streaks
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.lineWidth = 2;
    for (let c = 0; c < 14; c++) {
      const ct = 0.14 + (c / 14) * 0.72;
      const cx0 = pk.x + (hash2d(c, pIdx, seed + 13) - 0.48) * pk.w * 0.18;
      const cy0 = pk.y + (horizonY - pk.y) * ct;
      const cx1 = cx0 + (hash2d(c, pIdx, seed + 19) > 0.35 ? 1 : -1) * (24 + hash2d(c, 3, seed) * 44);
      const cy1 = Math.min(horizonY - 4, cy0 + 26 + hash2d(c, 5, seed) * 40);
      ctx.beginPath();
      ctx.moveTo(cx0, cy0);
      ctx.lineTo(cx1, cy1);
      ctx.stroke();
    }

    // Golden alpenglow edge highlight along sunlit left crest
    ctx.strokeStyle = pk.warmRim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(leftX + pk.w * 0.06, horizonY - 12);
    for (let s = 2; s <= steps; s++) {
      const t = s / steps;
      const rx = leftX + (pk.x - leftX) * t;
      const ry = horizonY + (pk.y - horizonY) * Math.pow(t, 0.92) + (hash2d(pIdx, s, seed) - 0.5) * 18;
      ctx.lineTo(rx, ry);
    }
    ctx.stroke();
  }

  // Soft Himalayan valley mist layers along mountain base
  for (let m = 0; m < 4; m++) {
    const my = horizonY - 22 + m * 12;
    const mist = ctx.createLinearGradient(0, my - 18, 0, my + 24);
    mist.addColorStop(0, 'rgba(255, 244, 214, 0.0)');
    mist.addColorStop(0.5, 'rgba(255, 236, 198, 0.28)');
    mist.addColorStop(1, 'rgba(255, 244, 214, 0.0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, my - 18, w, 42);
  }
}

function paintConiferTreeLine(ctx: CanvasRenderingContext2D, w: number, baseY: number, color: string, seed: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 26);
  for (let x = 0; x <= w; x += 10) {
    const h = 14 + hash2d(x, 3, seed) * 28 + Math.sin(x * 0.015) * 8;
    ctx.lineTo(x + 5, baseY - h);
    ctx.lineTo(x + 10, baseY - h * 0.35);
  }
  ctx.lineTo(w, baseY + 26);
  ctx.closePath();
  ctx.fill();
}

function paintMandalaHalo(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, alpha: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(253, 224, 112, ${alpha})`;
  ctx.lineWidth = 2;
  for (const r of [radius, radius * 0.78, radius * 0.52]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * radius * 0.89, Math.sin(a) * radius * 0.89, radius * 0.14, radius * 0.055, a, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let r = 0; r < 32; r++) {
    const a = (r / 32) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 1.03, Math.sin(a) * radius * 1.03);
    ctx.lineTo(Math.cos(a) * radius * 1.18, Math.sin(a) * radius * 1.18);
    ctx.stroke();
  }
  ctx.restore();
}

function paintSacredLotusCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Dark jade lily pad
  ctx.fillStyle = '#064e3b';
  ctx.beginPath();
  ctx.ellipse(0, 12, 34, 9, 0, 0.15, Math.PI * 1.9);
  ctx.fill();
  // Pink-gold layered lotus petals
  const petalSpecs = [
    [-22, 6, -0.55, '#be185d'],
    [22, 6, 0.55, '#be185d'],
    [-13, 3, -0.32, '#f472b6'],
    [13, 3, 0.32, '#f472b6'],
    [0, 0, 0, '#fbcfe8'],
  ] as const;
  for (const [px, py, rot, col] of petalSpecs) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(-11, -4, 0, -18);
    ctx.quadraticCurveTo(11, -4, 0, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 112, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function paintMuralBorderAndWeave(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  // Subtle canvas linen weave & warm antique varnish glaze
  for (let i = 0; i < 2400; i++) {
    const wx = hash2d(i, 11, seed) * w;
    const wy = hash2d(i, 19, seed + 3) * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,225,0.035)' : 'rgba(28,18,8,0.045)';
    ctx.fillRect(wx, wy, 3, 1);
  }
  // Ornate triple filigree inner mat border
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, w - 22, h - 22);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, w - 64, h - 64);

  // Corner Newari lotus arabesques
  for (const [bx, by] of [
    [48, 48],
    [w - 48, 48],
    [48, h - 48],
    [w - 48, h - 48],
  ]) {
    paintMandalaHalo(ctx, bx, by, 14, 0.72);
  }
}

function buildSacredMuralTexture(variant: 0 | 1 | 2 | 3): THREE.CanvasTexture {
  return getCachedTexture(`pumdikot-kailash-mural-v3-${variant}`, () => {
    const w = 1024;
    const h = 768;
    const [c, ctx] = makeCanvas(w, h);

    if (variant === 0) {
      // 0: Sacred Mount Kailash & Lake Manasarovar at Golden Sunrise
      const sky = ctx.createLinearGradient(0, 0, 0, 520);
      sky.addColorStop(0, '#090d24');
      sky.addColorStop(0.32, '#1e3a8a');
      sky.addColorStop(0.66, '#b45309');
      sky.addColorStop(0.88, '#f59e0b');
      sky.addColorStop(1, '#fef08a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Twilight nebula & starry vault
      const sunGlow = ctx.createRadialGradient(512, 460, 20, 512, 420, 440);
      sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      sunGlow.addColorStop(0.45, 'rgba(251, 146, 60, 0.30)');
      sunGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, 540);

      for (let i = 0; i < 160; i++) {
        const sx = 40 + hash2d(i, 1, 311) * (w - 80);
        const sy = 36 + hash2d(i, 2, 313) * 260;
        const r = 0.8 + hash2d(i, 4, 317) * 1.6;
        ctx.fillStyle = `rgba(254, 249, 195, ${0.28 + hash2d(i, 7, 331) * 0.65})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sacred mandala halo behind Kailash crest
      paintMandalaHalo(ctx, 512, 240, 175, 0.32);

      // Far indigo alpine range + centerpiece Mount Kailash pyramid
      paintHimalayanPeaks(
        ctx,
        w,
        515,
        [
          { x: 180, y: 270, w: 380, snowColor: '#cbd5e1', shadeColor: '#334155', warmRim: '#fdba74' },
          { x: 844, y: 255, w: 380, snowColor: '#cbd5e1', shadeColor: '#334155', warmRim: '#fde68a' },
          { x: 512, y: 120, w: 620, snowColor: '#f8fafc', shadeColor: '#475569', warmRim: '#fef08a' },
        ],
        401,
      );

      paintConiferTreeLine(ctx, w, 518, '#0f2922', 419);

      // Lake Manasarovar rich water & golden sunrise ripples
      const lake = ctx.createLinearGradient(0, 515, 0, h);
      lake.addColorStop(0, '#075985');
      lake.addColorStop(0.45, '#0c4a6e');
      lake.addColorStop(1, '#082f49');
      ctx.fillStyle = lake;
      ctx.fillRect(0, 515, w, h - 515);

      for (let r = 0; r < 42; r++) {
        const ry = 524 + r * 5.2;
        const rw = 420 - r * 7.5 + Math.sin(r * 1.4) * 32;
        ctx.fillStyle = `rgba(253, 224, 112, ${0.42 - r * 0.008})`;
        ctx.fillRect(512 - rw * 0.5 + Math.sin(r * 2.1) * 14, ry, rw, 2.4);
      }

      // Sacred foreground lotus blossoms & subtle golden Om crest above Kailash
      paintSacredLotusCluster(ctx, 185, 650, 1.35);
      paintSacredLotusCluster(ctx, 835, 660, 1.25);
      paintSacredLotusCluster(ctx, 512, 688, 1.05);

      ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 56px Georgia, serif';
      ctx.fillText('ॐ', 512, 92);
    } else if (variant === 1) {
      // 1: Pashupatinath Bagmati Evening Maha-Aarti
      const sky = ctx.createLinearGradient(0, 0, 0, 490);
      sky.addColorStop(0, '#120824');
      sky.addColorStop(0.45, '#3b0764');
      sky.addColorStop(0.82, '#9a3412');
      sky.addColorStop(1, '#fb923c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 140; i++) {
        ctx.fillStyle = `rgba(254, 243, 199, ${0.35 + hash2d(i, 3, 503) * 0.55})`;
        ctx.beginPath();
        ctx.arc(40 + hash2d(i, 5, 509) * 944, 34 + hash2d(i, 7, 521) * 240, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      paintHimalayanPeaks(
        ctx,
        w,
        465,
        [
          { x: 250, y: 295, w: 460, snowColor: '#94a3b8', shadeColor: '#1e1b4b', warmRim: '#fb923c' },
          { x: 760, y: 280, w: 500, snowColor: '#cbd5e1', shadeColor: '#312e81', warmRim: '#fdba74' },
        ],
        541,
      );

      // Twin-tiered Golden Pashupatinath Pagoda Silhouette + Stone Riverside Ghats
      const drawPagoda = (px: number, py: number, s: number) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(s, s);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-75, -110, 150, 110);
        // Roof 1 & Roof 2
        for (const [ry, rw, rh] of [
          [-105, 118, 42],
          [-165, 86, 38],
        ]) {
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.moveTo(-rw, ry);
          ctx.quadraticCurveTo(-rw * 0.45, ry - rh * 0.45, 0, ry - rh);
          ctx.quadraticCurveTo(rw * 0.45, ry - rh * 0.45, rw, ry);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        // Gajur spire
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-10, -203);
        ctx.lineTo(0, -242);
        ctx.lineTo(10, -203);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawPagoda(512, 488, 1.08);
      drawPagoda(220, 495, 0.62);
      drawPagoda(805, 495, 0.62);

      // Stone Ghats & Bagmati Sacred River
      ctx.fillStyle = '#292524';
      ctx.fillRect(0, 488, w, 46);
      const river = ctx.createLinearGradient(0, 534, 0, h);
      river.addColorStop(0, '#1e3a8a');
      river.addColorStop(0.5, '#0f172a');
      river.addColorStop(1, '#090d16');
      ctx.fillStyle = river;
      ctx.fillRect(0, 534, w, h - 534);

      // Glowing Aarti brass lamps & reflections
      for (const ax of [180, 310, 440, 584, 714, 844]) {
        const glow = ctx.createRadialGradient(ax, 508, 2, ax, 508, 42);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        glow.addColorStop(0.4, 'rgba(249, 115, 22, 0.45)');
        glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(ax - 44, 464, 88, 88);

        for (let r = 0; r < 14; r++) {
          ctx.fillStyle = `rgba(253, 186, 116, ${0.46 - r * 0.03})`;
          ctx.fillRect(ax - 18 + r * 0.8, 542 + r * 11, 36 - r * 1.6, 3);
        }
      }
      paintSacredLotusCluster(ctx, 160, 675, 1.1);
      paintSacredLotusCluster(ctx, 864, 675, 1.1);
    } else if (variant === 2) {
      // 2: Cosmic Adiyogi / Mahadev Mandala & Silver-Crescent Peaks under Milky Way
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#030712');
      sky.addColorStop(0.55, '#0f172a');
      sky.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Milky Way cosmic nebula band
      const nebula = ctx.createRadialGradient(512, 260, 30, 512, 280, 420);
      nebula.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
      nebula.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
      nebula.addColorStop(1, 'rgba(3, 7, 18, 0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, w, 580);

      for (let i = 0; i < 240; i++) {
        const sx = 35 + hash2d(i, 9, 701) * 954;
        const sy = 35 + hash2d(i, 13, 709) * 440;
        ctx.fillStyle = `rgba(224, 242, 254, ${0.3 + hash2d(i, 17, 719) * 0.7})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.7 + hash2d(i, 21, 727) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      paintMandalaHalo(ctx, 512, 268, 195, 0.52);

      // Radiant Golden Trishul & Damaru Emblem with Crescent Moon
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(512, 465);
      ctx.lineTo(512, 145);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(512, 214, 52, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      // Silver crescent moon
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(620, 140, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#070b1a';
      ctx.beginPath();
      ctx.arc(632, 132, 26, 0, Math.PI * 2);
      ctx.fill();

      paintHimalayanPeaks(
        ctx,
        w,
        540,
        [
          { x: 220, y: 360, w: 460, snowColor: '#94a3b8', shadeColor: '#0f172a', warmRim: '#7dd3fc' },
          { x: 790, y: 345, w: 480, snowColor: '#94a3b8', shadeColor: '#0f172a', warmRim: '#7dd3fc' },
          { x: 512, y: 315, w: 540, snowColor: '#cbd5e1', shadeColor: '#1e293b', warmRim: '#bae6fd' },
        ],
        733,
      );

      paintConiferTreeLine(ctx, w, 542, '#020617', 743);
      const water = ctx.createLinearGradient(0, 540, 0, h);
      water.addColorStop(0, '#0f172a');
      water.addColorStop(1, '#020617');
      ctx.fillStyle = water;
      ctx.fillRect(0, 540, w, h - 540);
      paintSacredLotusCluster(ctx, 512, 650, 1.35);
    } else {
      // 3: Annapurna & Machhapuchhre (Fishtail) Sunrise Horizon from Pumdikot over Phewa Lake
      const sky = ctx.createLinearGradient(0, 0, 0, 500);
      sky.addColorStop(0, '#1e293b');
      sky.addColorStop(0.4, '#4338ca');
      sky.addColorStop(0.75, '#e11d48');
      sky.addColorStop(1, '#fde047');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(512, 460, 15, 512, 460, 390);
      glow.addColorStop(0, 'rgba(254, 249, 195, 0.8)');
      glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, 520);

      paintHimalayanPeaks(
        ctx,
        w,
        495,
        [
          { x: 165, y: 225, w: 360, snowColor: '#fce7f3', shadeColor: '#475569', warmRim: '#fda4af' },
          { x: 485, y: 148, w: 340, snowColor: '#fff1f2', shadeColor: '#334155', warmRim: '#fde047' },
          { x: 575, y: 175, w: 280, snowColor: '#fff1f2', shadeColor: '#334155', warmRim: '#fde047' },
          { x: 845, y: 210, w: 390, snowColor: '#fce7f3', shadeColor: '#475569', warmRim: '#fdba74' },
        ],
        809,
      );

      paintConiferTreeLine(ctx, w, 502, '#14532d', 823);

      const phewa = ctx.createLinearGradient(0, 500, 0, h);
      phewa.addColorStop(0, '#f59e0b');
      phewa.addColorStop(0.28, '#0284c7');
      phewa.addColorStop(1, '#082f49');
      ctx.fillStyle = phewa;
      ctx.fillRect(0, 500, w, h - 500);

      for (let r = 0; r < 34; r++) {
        ctx.fillStyle = `rgba(254, 240, 138, ${0.46 - r * 0.012})`;
        ctx.fillRect(280 + r * 6, 514 + r * 6, 464 - r * 12, 2.2);
      }

      paintSacredLotusCluster(ctx, 210, 662, 1.2);
      paintSacredLotusCluster(ctx, 814, 662, 1.2);
    }

    paintMuralBorderAndWeave(ctx, w, h, 907 + variant * 17);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

function buildDressedGraniteTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-dressed-granite-warm-map', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#ddd0ba';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 4;
    const rows = 4;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + stagger;
        const y = r * rh;
        const n = hash2d(col + 10, r + 10, 41) - 0.5;
        const base = Math.round(230 + n * 16);
        ctx.fillStyle = `rgb(${base},${base - 11},${base - 28})`;
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        ctx.strokeStyle = 'rgba(255,250,240,0.32)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 4, cw - 8, rh - 8);
      }
    }
    for (let i = 0; i < 3200; i++) {
      const sx = hash2d(i, 3, 61) * 512;
      const sy = hash2d(i, 7, 67) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,252,244,0.10)' : 'rgba(166,142,110,0.08)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-dressed-granite-normal', () => {
    const [hc, hCtx] = makeCanvas(512, 512);
    hCtx.fillStyle = '#707070';
    hCtx.fillRect(0, 0, 512, 512);
    const cw = 512 / 4;
    const rh = 512 / 4;
    for (let r = 0; r < 4; r++) {
      const stagger = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= 4; col++) {
        const x = col * cw + stagger;
        const y = r * rh;
        hCtx.fillStyle = '#d4d4d4';
        hCtx.fillRect(x + 3.5, y + 3.5, cw - 7, rh - 7);
      }
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 2.0));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const rough = getCachedTexture('pumdikot-dressed-granite-rough', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, 512, 512);
    const cw = 512 / 4;
    const rh = 512 / 4;
    for (let r = 0; r < 4; r++) {
      const stagger = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= 4; col++) {
        const x = col * cw + stagger;
        const y = r * rh;
        const v = Math.round(132 + hash2d(col + 5, r + 5, 83) * 28);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  return { map, normal, rough };
}

function buildWarmTeakTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-warm-teak-map', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#c88b4e';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 4) {
      const n = hash2d(y, 13, 37);
      const r = Math.round(196 + n * 34);
      const g = Math.round(134 + n * 28);
      const b = Math.round(74 + n * 22);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, y, 512, 4);
    }
    ctx.strokeStyle = 'rgba(138, 82, 34, 0.24)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 42; i++) {
      const y = hash2d(i, 5, 19) * 512;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + (hash2d(i, 7, 19) - 0.5) * 18, 340, y + (hash2d(i, 9, 19) - 0.5) * 18, 512, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });
}

function buildWarmBrassTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-warm-brass-map-v2', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#e6aa28');
    grad.addColorStop(0.5, '#ffd147');
    grad.addColorStop(1, '#d8981c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const n = hash2d(y, 2, 71);
      ctx.fillStyle = n > 0.5 ? 'rgba(255,244,185,0.14)' : 'rgba(176,118,22,0.10)';
      ctx.fillRect(0, y, 256, 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  });
}

function buildWarmPagodaRoofTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-warm-pagoda-roof-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#cf6d3a';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 20;
    const rows = 14;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const n = hash2d(col, r, 59);
        const n2 = hash2d(col * 3, r * 7, 101);
        const red = Math.round(202 + n * 30 - n2 * 10);
        const green = Math.round(104 + n * 24 - n2 * 8);
        const blue = Math.round(56 + n * 16);

        // Semi-cylindrical Jhingati tile cross-profile gradient across width
        const tileGrad = ctx.createLinearGradient(x, 0, x + cw, 0);
        tileGrad.addColorStop(0.0, `rgb(${Math.max(120, red - 42)},${Math.max(52, green - 28)},${Math.max(26, blue - 18)})`);
        tileGrad.addColorStop(0.28, `rgb(${red},${green},${blue})`);
        tileGrad.addColorStop(0.55, `rgb(${Math.min(248, red + 22)},${Math.min(186, green + 18)},${Math.min(120, blue + 14)})`);
        tileGrad.addColorStop(0.85, `rgb(${red - 14},${green - 10},${blue - 6})`);
        tileGrad.addColorStop(1.0, `rgb(${Math.max(115, red - 46)},${Math.max(48, green - 30)},${Math.max(24, blue - 20)})`);

        ctx.fillStyle = tileGrad;
        ctx.fillRect(x, y + 1, cw, rh - 1);

        // Subtle clay firing speckle
        if (n2 > 0.65) {
          ctx.fillStyle = 'rgba(255, 228, 186, 0.16)';
          ctx.fillRect(x + cw * 0.25, y + rh * 0.25, cw * 0.35, rh * 0.35);
        }
      }
      // Horizontal overlapping course lip shadow & warm terracotta edge highlight
      ctx.fillStyle = 'rgba(110, 42, 16, 0.36)';
      ctx.fillRect(0, y + rh - 3.5, 512, 3.5);
      ctx.fillStyle = 'rgba(255, 220, 178, 0.24)';
      ctx.fillRect(0, y, 512, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-warm-pagoda-roof-normal-v2', () => {
    const [hc, hCtx] = makeCanvas(512, 512);
    hCtx.fillStyle = '#7c7c7c';
    hCtx.fillRect(0, 0, 512, 512);
    const cols = 20;
    const rows = 14;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const hGrad = hCtx.createLinearGradient(x, 0, x + cw, 0);
        hGrad.addColorStop(0.0, '#444444');
        hGrad.addColorStop(0.25, '#bdbdbd');
        hGrad.addColorStop(0.5, '#f2f2f2');
        hGrad.addColorStop(0.75, '#bdbdbd');
        hGrad.addColorStop(1.0, '#444444');
        hCtx.fillStyle = hGrad;
        hCtx.fillRect(x, y + 1, cw, rh - 3);
      }
      // Steep course overlap drop
      hCtx.fillStyle = '#303030';
      hCtx.fillRect(0, y + rh - 3, 512, 3);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormal(hc, 2.8));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = 8;
    return tex;
  });

  return { map, normal };
}

export function getPumdikotMaterials(textures: ProceduralTextureSet): PumdikotPbrMaterials {
  const diamond = buildDiamondPlazaTextures();
  const dressedGranite = buildDressedGraniteTextures();
  const warmTeakMap = buildWarmTeakTexture();
  const warmBrassMap = buildWarmBrassTexture();
  const pagodaRoof = buildWarmPagodaRoofTextures();
  const mosaic = buildBlueMosaicTextures();
  const domeTex = buildRibbedDomeTextures();
  const shivaSkinTex = buildShivaSculptSkinTextures();
  const blushStuccoTex = buildBlushStuccoTextures();
  const emeraldRoofTex = buildEmeraldRoofTileTextures();
  const terracePavingTex = buildTerracePavingTextures();
  const stainedWindowTex = buildStainedWindowTexture();
  const signTex = buildSignboardTexture();
  const omTex = buildOmPedimentTexture();
  const muralTex0 = buildSacredMuralTexture(0);
  const muralTex1 = buildSacredMuralTexture(1);
  const muralTex2 = buildSacredMuralTexture(2);
  const muralTex3 = buildSacredMuralTexture(3);
  const kailashMuralMats = [muralTex0, muralTex1, muralTex2, muralTex3].map((tex, idx) =>
    getCachedMaterial(textures, `pumdikot-kailash-mural-v3-${idx}`, () =>
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.48,
        metalness: 0.04,
      }),
    ),
  );

  return {
    diamondPlazaMat: getCachedMaterial(textures, 'pumdikot-diamond-plaza', () =>
      new THREE.MeshStandardMaterial({
        map: diamond.map,
        normalMap: diamond.normal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: diamond.rough,
        roughness: 0.92,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
    blushRotundaMat: getCachedMaterial(textures, 'pumdikot-blush-rotunda-v2', () =>
      new THREE.MeshStandardMaterial({
        map: blushStuccoTex.map,
        normalMap: blushStuccoTex.normal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0xf6cdc0,
        roughness: 0.74,
        metalness: 0.02,
      }),
    ),
    whitePlasterMat: getCachedMaterial(textures, 'pumdikot-white-plaster', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        color: 0xfaf6ee,
        roughness: 0.66,
        metalness: 0.02,
      }),
    ),
    ribbedDomeMat: getCachedMaterial(textures, 'pumdikot-ribbed-dome-v2', () =>
      new THREE.MeshStandardMaterial({
        map: domeTex.map,
        normalMap: domeTex.normal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0xfcf9f2,
        roughness: 0.62,
        metalness: 0.03,
      }),
    ),
    blueMosaicMat: getCachedMaterial(textures, 'pumdikot-blue-mosaic', () =>
      new THREE.MeshStandardMaterial({
        map: mosaic.map,
        normalMap: mosaic.normal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.22,
        metalness: 0.08,
      }),
    ),
    emeraldRoofMat: getCachedMaterial(textures, 'pumdikot-emerald-roof-v2', () =>
      new THREE.MeshStandardMaterial({
        map: emeraldRoofTex.map,
        normalMap: emeraldRoofTex.normal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0x62d99d,
        emissive: 0x0a301e,
        emissiveIntensity: 0.12,
        roughness: 0.34,
        metalness: 0.12,
      }),
    ),
    crimsonGateMat: getCachedMaterial(textures, 'pumdikot-crimson-gate', () =>
      new THREE.MeshStandardMaterial({
        color: 0xc93b2b,
        emissive: 0x260604,
        emissiveIntensity: 0.10,
        roughness: 0.40,
        metalness: 0.14,
      }),
    ),
    dachiAppaBrickMat: getCachedMaterial(textures, 'pumdikot-brick', () =>
      new THREE.MeshStandardMaterial({
        map: textures.brickMap,
        normalMap: textures.brickNormal,
        normalScale: new THREE.Vector2(0.60, 0.60),
        roughnessMap: textures.brickRough,
        color: 0xffdac8,
        emissive: 0x240b04,
        emissiveIntensity: 0.10,
        roughness: 0.72,
      }),
    ),
    graniteCurbMat: getCachedMaterial(textures, 'pumdikot-granite-curb', () =>
      new THREE.MeshStandardMaterial({
        map: textures.sandstoneMap,
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xd6c3a5,
        roughness: 0.64,
        metalness: 0.04,
      }),
    ),
    greyPagodaStoneMat: getCachedMaterial(textures, 'pumdikot-grey-pagoda', () =>
      new THREE.MeshStandardMaterial({
        map: textures.sandstoneMap,
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0xf4e8d2,
        emissive: 0x241c12,
        emissiveIntensity: 0.06,
        roughness: 0.64,
        metalness: 0.03,
      }),
    ),
    carvedTimberMat: getCachedMaterial(textures, 'pumdikot-carved-timber', () =>
      new THREE.MeshStandardMaterial({
        map: warmTeakMap,
        normalMap: textures.woodNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0xffe4c4,
        emissive: 0x261204,
        emissiveIntensity: 0.08,
        roughness: 0.56,
        metalness: 0.03,
      }),
    ),
    wroughtIronMat: getCachedMaterial(textures, 'pumdikot-wrought-iron', () =>
      new THREE.MeshStandardMaterial({
        color: 0x4e4842,
        roughness: 0.42,
        metalness: 0.56,
      }),
    ),
    stainlessRailMat: getCachedMaterial(textures, 'pumdikot-stainless-rail', () =>
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.22,
        metalness: 0.78,
      }),
    ),
    polishedBrassMat: getCachedMaterial(textures, 'pumdikot-polished-brass', () =>
      new THREE.MeshStandardMaterial({
        map: warmBrassMap,
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.16, 0.16),
        color: 0xf6c238,
        roughness: 0.15,
        metalness: 0.94,
        envMapIntensity: 1.35,
      }),
    ),
    goldMat: getCachedMaterial(textures, 'pumdikot-gold', () =>
      new THREE.MeshStandardMaterial({
        map: warmBrassMap,
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.14, 0.14),
        color: 0xffcc40,
        roughness: 0.12,
        metalness: 0.96,
        envMapIntensity: 1.40,
      }),
    ),
    copperMat: getCachedMaterial(textures, 'pumdikot-copper', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.20, 0.20),
        color: 0xd97440,
        roughness: 0.18,
        metalness: 0.91,
        envMapIntensity: 1.28,
      }),
    ),
    shivaBlueMat: getCachedMaterial(textures, 'pumdikot-shiva-blue-v2', () =>
      new THREE.MeshStandardMaterial({
        map: shivaSkinTex.map,
        normalMap: shivaSkinTex.normal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        color: 0x8cc8f5,
        roughness: 0.36,
        metalness: 0.14,
        envMapIntensity: 0.95,
      }),
    ),
    shivaHairMat: getCachedMaterial(textures, 'pumdikot-shiva-hair', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.basaltCarvedNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        color: 0x1d2028,
        roughness: 0.72,
        metalness: 0.08,
      }),
    ),
    silverMoonMat: getCachedMaterial(textures, 'pumdikot-silver-moon', () =>
      new THREE.MeshStandardMaterial({
        color: 0xe6edf5,
        emissive: 0x64748b,
        emissiveIntensity: 0.14,
        roughness: 0.18,
        metalness: 0.94,
      }),
    ),
    tigerPeltMat: getCachedMaterial(textures, 'pumdikot-tiger-pelt', () =>
      new THREE.MeshStandardMaterial({
        map: textures.tigerPeltMap,
        normalMap: textures.basaltCarvedNormal,
        normalScale: new THREE.Vector2(0.36, 0.36),
        color: 0xebb048,
        roughness: 0.78,
      }),
    ),
    rudrakshaMat: getCachedMaterial(textures, 'pumdikot-rudraksha', () =>
      new THREE.MeshStandardMaterial({
        color: 0x6b3a1e,
        roughness: 0.82,
        metalness: 0.06,
      }),
    ),
    blackBasaltMat: getCachedMaterial(textures, 'pumdikot-black-basalt', () =>
      new THREE.MeshStandardMaterial({
        map: textures.basaltCarvedMap,
        normalMap: textures.basaltCarvedNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0x34302e,
        roughness: 0.34,
        metalness: 0.16,
      }),
    ),
    sphatikCrystalMat: getCachedMaterial(textures, 'pumdikot-sphatik-crystal', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.52,
        roughness: 0.1,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.86,
      }),
    ),
    garbhagrihaFloorMat: getCachedMaterial(textures, 'pumdikot-garbhagriha-floor', () =>
      new THREE.MeshStandardMaterial({
        map: textures.janaki.marbleAshlarMap,
        normalMap: textures.janaki.marbleAshlarNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xf2ece0,
        roughness: 0.34,
        metalness: 0.05,
      }),
    ),
    signboardMat: getCachedMaterial(textures, 'pumdikot-signboard', () =>
      new THREE.MeshStandardMaterial({
        map: signTex,
        roughness: 0.44,
        metalness: 0.14,
      }),
    ),
    omPedimentMat: getCachedMaterial(textures, 'pumdikot-om-pediment', () =>
      new THREE.MeshStandardMaterial({
        map: omTex,
        roughness: 0.45,
        metalness: 0.25,
      }),
    ),
    kailashMuralMat: kailashMuralMats[0],
    kailashMuralMats,
    skylightGlassMat: getCachedMaterial(textures, 'pumdikot-skylight-glass', () =>
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.35,
      }),
    ),
    warmLampMat: getCachedMaterial(textures, 'pumdikot-warm-lamp', () =>
      new THREE.MeshStandardMaterial({
        color: 0xffeba8,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.6,
        roughness: 0.22,
      }),
    ),
    saffronClothMat: getCachedMaterial(textures, 'pumdikot-saffron-cloth', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        roughness: 0.72,
        side: THREE.DoubleSide,
      }),
    ),
    marigoldMat: getCachedMaterial(textures, 'pumdikot-marigold', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.68,
      }),
    ),
    belLeafMat: getCachedMaterial(textures, 'pumdikot-bel-leaf', () =>
      new THREE.MeshStandardMaterial({
        color: 0x166534,
        roughness: 0.62,
      }),
    ),
    honedSandstoneMat: getCachedMaterial(textures, 'pumdikot-honed-sandstone', () =>
      new THREE.MeshStandardMaterial({
        map: textures.sandstoneMap,
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0xe8d5b8,
        roughness: 0.64,
        metalness: 0.03,
      }),
    ),
    nicheBackstoneMat: getCachedMaterial(textures, 'pumdikot-niche-backstone', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.22, 0.22),
        color: 0x9c6e4e,
        emissive: 0x1f1108,
        emissiveIntensity: 0.08,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    burnishedGoldMat: getCachedMaterial(textures, 'pumdikot-burnished-gold', () =>
      new THREE.MeshStandardMaterial({
        map: warmBrassMap,
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.08, 0.08),
        color: 0xffd24c,
        roughness: 0.10,
        metalness: 0.97,
        envMapIntensity: 1.45,
      }),
    ),
    ivoryMat: getCachedMaterial(textures, 'pumdikot-ivory', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf3ebd8,
        roughness: 0.54,
        metalness: 0.02,
      }),
    ),
    dressedGraniteMat: getCachedMaterial(textures, 'pumdikot-dressed-granite', () =>
      new THREE.MeshStandardMaterial({
        map: dressedGranite.map,
        normalMap: dressedGranite.normal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: dressedGranite.rough,
        roughness: 0.68,
        metalness: 0.03,
      }),
    ),
    agedBronzeMat: getCachedMaterial(textures, 'pumdikot-aged-bronze', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.22, 0.22),
        color: 0xc27b20,
        roughness: 0.22,
        metalness: 0.91,
        envMapIntensity: 1.28,
      }),
    ),
    cowBronzeMat: getCachedMaterial(textures, 'pumdikot-cow-bronze', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.26, 0.26),
        roughnessMap: textures.sandstoneRough,
        color: 0xcf852a,
        roughness: 0.18,
        metalness: 0.92,
        envMapIntensity: 1.30,
      }),
    ),
    terracottaUrnMat: getCachedMaterial(textures, 'pumdikot-terracotta-urn', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.40, 0.40),
        roughnessMap: textures.sandstoneRough,
        color: 0xd97652,
        roughness: 0.66,
        metalness: 0.03,
      }),
    ),
    pagodaRoofMat: getCachedMaterial(textures, 'pumdikot-pagoda-roof', () =>
      new THREE.MeshStandardMaterial({
        map: pagodaRoof.map,
        normalMap: pagodaRoof.normal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        color: 0xffebd6,
        emissive: 0x3b1806,
        emissiveIntensity: 0.12,
        roughness: 0.48,
        metalness: 0.08,
      }),
    ),
    warmSandstoneTrimMat: getCachedMaterial(textures, 'pumdikot-warm-sandstone-trim-v2', () =>
      new THREE.MeshStandardMaterial({
        map: textures.janaki.marbleAshlarMap,
        normalMap: textures.janaki.marbleAshlarNormal,
        normalScale: new THREE.Vector2(0.24, 0.24),
        color: 0xf4efe6,
        roughness: 0.46,
        metalness: 0.04,
      }),
    ),
    terracePavingMat: getCachedMaterial(textures, 'pumdikot-terrace-paving-v2', () =>
      new THREE.MeshStandardMaterial({
        map: terracePavingTex.map,
        normalMap: terracePavingTex.normal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        color: 0xf7f1e6,
        roughness: 0.62,
        metalness: 0.04,
      }),
    ),
    stainedWindowMat: getCachedMaterial(textures, 'pumdikot-stained-window-v2', () =>
      new THREE.MeshStandardMaterial({
        map: stainedWindowTex,
        emissiveMap: stainedWindowTex,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.52,
        roughness: 0.22,
        metalness: 0.18,
      }),
    ),
  };
}

function buildOriginalDressedGraniteMap(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-gf-dressed-granite-map', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#4f555e';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 4;
    const rows = 4;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + stagger;
        const y = r * rh;
        const n = hash2d(col + 10, r + 10, 41) - 0.5;
        const v = Math.round(92 + n * 18);
        ctx.fillStyle = `rgb(${v - 4},${v},${v + 7})`;
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        ctx.strokeStyle = 'rgba(230,236,245,0.14)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 4, cw - 8, rh - 8);
      }
    }
    for (let i = 0; i < 3600; i++) {
      const sx = hash2d(i, 3, 61) * 512;
      const sy = hash2d(i, 7, 67) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(18,22,28,0.09)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * Restores the original heritage color palette exclusively for the Pumdikot Grand South Gate,
 * perimeter fence, and courtyard stone furniture while keeping the temple shrines/brass warm.
 */
export function getPumdikotGateFenceMaterials(
  textures: ProceduralTextureSet,
  baseMats: PumdikotPbrMaterials,
): PumdikotPbrMaterials {
  const origGraniteMap = buildOriginalDressedGraniteMap();
  const dressedGranite = buildDressedGraniteTextures();
  return {
    ...baseMats,
    whitePlasterMat: getCachedMaterial(textures, 'pumdikot-gf-white-plaster', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        color: 0xf4efe6,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    crimsonGateMat: getCachedMaterial(textures, 'pumdikot-gf-crimson-gate', () =>
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.36,
        metalness: 0.42,
      }),
    ),
    dachiAppaBrickMat: getCachedMaterial(textures, 'pumdikot-gf-brick', () =>
      new THREE.MeshStandardMaterial({
        map: textures.brickMap,
        normalMap: textures.brickNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: textures.brickRough,
        color: 0x9f3f2d,
        roughness: 0.85,
      }),
    ),
    graniteCurbMat: getCachedMaterial(textures, 'pumdikot-gf-granite-curb', () =>
      new THREE.MeshStandardMaterial({
        map: textures.cobbleMap,
        normalMap: textures.cobbleNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0x6f747c,
        roughness: 0.62,
        metalness: 0.06,
      }),
    ),
    greyPagodaStoneMat: getCachedMaterial(textures, 'pumdikot-gf-grey-pagoda', () =>
      new THREE.MeshStandardMaterial({
        map: textures.basaltCarvedMap,
        normalMap: textures.basaltCarvedNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        color: 0x949188,
        roughness: 0.78,
        metalness: 0.05,
      }),
    ),
    carvedTimberMat: getCachedMaterial(textures, 'pumdikot-gf-carved-timber', () =>
      new THREE.MeshStandardMaterial({
        map: textures.woodMap,
        normalMap: textures.woodNormal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        color: 0x4c2b18,
        roughness: 0.64,
        metalness: 0.04,
      }),
    ),
    wroughtIronMat: getCachedMaterial(textures, 'pumdikot-gf-wrought-iron', () =>
      new THREE.MeshStandardMaterial({
        color: 0x20242a,
        roughness: 0.38,
        metalness: 0.82,
      }),
    ),
    polishedBrassMat: getCachedMaterial(textures, 'pumdikot-gf-polished-brass', () =>
      new THREE.MeshStandardMaterial({
        map: textures.agedBronzeMap,
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.4, 0.4),
        color: 0xe6b83c,
        roughness: 0.2,
        metalness: 0.9,
      }),
    ),
    goldMat: getCachedMaterial(textures, 'pumdikot-gf-gold', () =>
      new THREE.MeshStandardMaterial({
        map: textures.agedBronzeMap,
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.48, 0.48),
        color: 0xf4c44e,
        roughness: 0.24,
        metalness: 0.92,
      }),
    ),
    copperMat: getCachedMaterial(textures, 'pumdikot-gf-copper', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.36, 0.36),
        color: 0xc86b40,
        roughness: 0.28,
        metalness: 0.85,
      }),
    ),
    blackBasaltMat: getCachedMaterial(textures, 'pumdikot-gf-black-basalt', () =>
      new THREE.MeshStandardMaterial({
        map: textures.basaltCarvedMap,
        normalMap: textures.basaltCarvedNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0x1c2026,
        roughness: 0.28,
        metalness: 0.22,
      }),
    ),
    nicheBackstoneMat: getCachedMaterial(textures, 'pumdikot-gf-niche-backstone', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.22, 0.22),
        color: 0x3b2c25,
        roughness: 0.88,
        metalness: 0.02,
      }),
    ),
    burnishedGoldMat: getCachedMaterial(textures, 'pumdikot-gf-burnished-gold', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.14, 0.14),
        color: 0xf7ca54,
        roughness: 0.20,
        metalness: 0.93,
      }),
    ),
    ivoryMat: getCachedMaterial(textures, 'pumdikot-gf-ivory', () =>
      new THREE.MeshStandardMaterial({
        color: 0xdfd4bd,
        roughness: 0.58,
        metalness: 0.02,
      }),
    ),
    cowBronzeMat: getCachedMaterial(textures, 'pumdikot-gf-cow-bronze', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.46, 0.46),
        roughnessMap: textures.sandstoneRough,
        color: 0x753e16,
        roughness: 0.24,
        metalness: 0.87,
      }),
    ),
    dressedGraniteMat: getCachedMaterial(textures, 'pumdikot-gf-dressed-granite', () =>
      new THREE.MeshStandardMaterial({
        map: origGraniteMap,
        normalMap: dressedGranite.normal,
        normalScale: new THREE.Vector2(0.52, 0.52),
        roughnessMap: dressedGranite.rough,
        roughness: 0.78,
        metalness: 0.05,
      }),
    ),
    agedBronzeMat: getCachedMaterial(textures, 'pumdikot-gf-aged-bronze', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.agedBronzeNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0x7c5c2b,
        roughness: 0.34,
        metalness: 0.86,
      }),
    ),
    stainlessRailMat: getCachedMaterial(textures, 'pumdikot-gf-stainless-rail', () =>
      new THREE.MeshStandardMaterial({
        color: 0xd6dde6,
        roughness: 0.18,
        metalness: 0.92,
      }),
    ),
    terracottaUrnMat: getCachedMaterial(textures, 'pumdikot-gf-terracotta-urn', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughnessMap: textures.sandstoneRough,
        color: 0xa44a32,
        roughness: 0.74,
        metalness: 0.03,
      }),
    ),
  };
}

export interface PumdikotCobraRealisticMaterials {
  scaleMat: THREE.MeshStandardMaterial;
  hoodMat: THREE.MeshStandardMaterial;
  bellyMat: THREE.MeshStandardMaterial;
  headPlateMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshPhysicalMaterial;
  palateMat: THREE.MeshPhysicalMaterial;
  fangMat: THREE.MeshPhysicalMaterial;
  tongueMat: THREE.MeshPhysicalMaterial;
}

function buildPumdikotCobraScaleTextureSet(): {
  dorsalMap: THREE.CanvasTexture;
  dorsalNormal: THREE.CanvasTexture;
  dorsalRough: THREE.CanvasTexture;
  ventralMap: THREE.CanvasTexture;
  ventralNormal: THREE.CanvasTexture;
  eyeMap: THREE.CanvasTexture;
} {
  const dorsalMap = getCachedTexture('pumdikot-cobra-dorsal-map-v1', () => {
    const size = 512;
    const [c, ctx] = makeCanvas(size, size);
    const [hC, hCtx] = makeCanvas(size, size);
    const [rC, rCtx] = makeCanvas(size, size);

    ctx.fillStyle = '#472d0b';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#181818';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#888888';
    rCtx.fillRect(0, 0, size, size);

    const cols = 16;
    const rows = 20;
    const cw = size / cols;
    const rh = size / rows;

    for (let r = -1; r <= rows + 1; r++) {
      const xShift = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols + 1; col++) {
        const cx = col * cw + xShift;
        const cy = r * rh;
        const n = hash2d(col + 13, r + 29, 701);

        // Diamond-lanceolate keeled cobra scale path
        const drawScalePath = (tCtx: CanvasRenderingContext2D, inset = 0) => {
          const w = cw * 0.54 - inset;
          const h = rh * 0.72 - inset;
          tCtx.beginPath();
          tCtx.moveTo(cx, cy - h * 0.85);
          tCtx.quadraticCurveTo(cx + w, cy - h * 0.12, cx + w * 0.76, cy + h * 0.52);
          tCtx.quadraticCurveTo(cx, cy + h * 0.96, cx - w * 0.76, cy + h * 0.52);
          tCtx.quadraticCurveTo(cx - w, cy - h * 0.12, cx, cy - h * 0.85);
          tCtx.closePath();
        };

        const g = ctx.createRadialGradient(cx, cy - rh * 0.12, 2, cx, cy + rh * 0.1, cw * 0.62);
        const warmShift = Math.round((n - 0.5) * 26);
        g.addColorStop(0, `rgb(${232 + warmShift}, ${178 + Math.round(warmShift * 0.7)}, 58)`);
        g.addColorStop(0.58, `rgb(${176 + warmShift}, ${118 + Math.round(warmShift * 0.5)}, 28)`);
        g.addColorStop(1, '#4a2b09');
        drawScalePath(ctx, 0.5);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(34, 18, 4, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Central longitudinal keel ridge highlight
        ctx.strokeStyle = 'rgba(255, 228, 145, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy - rh * 0.44);
        ctx.lineTo(cx, cy + rh * 0.48);
        ctx.stroke();

        // Height map for convex scale dome + central keel
        const hg = hCtx.createRadialGradient(cx, cy, 1, cx, cy, cw * 0.58);
        hg.addColorStop(0, '#dcdcdc');
        hg.addColorStop(0.65, '#8a8a8a');
        hg.addColorStop(1, '#1e1e1e');
        drawScalePath(hCtx, 0.8);
        hCtx.fillStyle = hg;
        hCtx.fill();
        hCtx.strokeStyle = '#ffffff';
        hCtx.lineWidth = 2.0;
        hCtx.beginPath();
        hCtx.moveTo(cx, cy - rh * 0.42);
        hCtx.lineTo(cx, cy + rh * 0.44);
        hCtx.stroke();

        // Glossy center, rougher edges
        const rg = rCtx.createRadialGradient(cx, cy, 1, cx, cy, cw * 0.56);
        rg.addColorStop(0, '#363636');
        rg.addColorStop(0.7, '#585858');
        rg.addColorStop(1, '#b8b8b8');
        drawScalePath(rCtx, 0.6);
        rCtx.fillStyle = rg;
        rCtx.fill();
      }
    }

    // Cache derived normal & roughness canvases alongside
    const nCanvas = heightCanvasToNormal(hC, 3.4);
    const nTex = new THREE.CanvasTexture(nCanvas);
    nTex.wrapS = nTex.wrapT = THREE.RepeatWrapping;
    nTex.anisotropy = 4;
    getCachedTexture('pumdikot-cobra-dorsal-normal-v1', () => nTex);

    const rTex = new THREE.CanvasTexture(rC);
    rTex.wrapS = rTex.wrapT = THREE.RepeatWrapping;
    rTex.anisotropy = 4;
    getCachedTexture('pumdikot-cobra-dorsal-rough-v1', () => rTex);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const dorsalNormal = getCachedTexture('pumdikot-cobra-dorsal-normal-v1', () => {
    const [fallback] = makeCanvas(64, 64);
    return new THREE.CanvasTexture(fallback);
  });
  const dorsalRough = getCachedTexture('pumdikot-cobra-dorsal-rough-v1', () => {
    const [fallback] = makeCanvas(64, 64);
    return new THREE.CanvasTexture(fallback);
  });

  const ventralMap = getCachedTexture('pumdikot-cobra-ventral-map-v1', () => {
    const size = 512;
    const [c, ctx] = makeCanvas(size, size);
    const [hC, hCtx] = makeCanvas(size, size);

    ctx.fillStyle = '#b48a46';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#404040';
    hCtx.fillRect(0, 0, size, size);

    const bands = 22;
    const bh = size / bands;
    for (let i = 0; i < bands; i++) {
      const y = i * bh;
      const g = ctx.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, '#4d3210');
      g.addColorStop(0.14, '#ecd295');
      g.addColorStop(0.55, '#f5e2b3');
      g.addColorStop(0.88, '#cfa252');
      g.addColorStop(1, '#5d3c14');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, size, bh);

      // Subtle dark transverse scute crease & lateral specks
      ctx.fillStyle = 'rgba(65, 40, 12, 0.35)';
      ctx.fillRect(0, y + bh - 2, size, 2);

      const hg = hCtx.createLinearGradient(0, y, 0, y + bh);
      hg.addColorStop(0, '#222222');
      hg.addColorStop(0.2, '#b8b8b8');
      hg.addColorStop(0.75, '#e6e6e6');
      hg.addColorStop(1, '#2a2a2a');
      hCtx.fillStyle = hg;
      hCtx.fillRect(0, y, size, bh);
    }

    const vnTex = new THREE.CanvasTexture(heightCanvasToNormal(hC, 2.8));
    vnTex.wrapS = vnTex.wrapT = THREE.RepeatWrapping;
    vnTex.anisotropy = 4;
    getCachedTexture('pumdikot-cobra-ventral-normal-v1', () => vnTex);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const ventralNormal = getCachedTexture('pumdikot-cobra-ventral-normal-v1', () => {
    const [fallback] = makeCanvas(64, 64);
    return new THREE.CanvasTexture(fallback);
  });

  const eyeMap = getCachedTexture('pumdikot-cobra-eye-map-v1', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#120b04';
    ctx.fillRect(0, 0, s, s);

    // Outer dark limbal edge transitioning to fiery amber-gold iris
    const iris = ctx.createRadialGradient(128, 128, 28, 128, 128, 118);
    iris.addColorStop(0, '#fde047');
    iris.addColorStop(0.45, '#f59e0b');
    iris.addColorStop(0.82, '#92400e');
    iris.addColorStop(0.95, '#1f1104');
    iris.addColorStop(1, '#0c0703');
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();

    // Radial iris muscle fibers
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.35)' : 'rgba(120, 53, 15, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34);
      ctx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
      ctx.stroke();
    }

    // Crisp jet-black vertical-elliptical cobra pupil + warm iris collar ring
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(128, 128, 29, 44, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#050507';
    ctx.beginPath();
    ctx.ellipse(128, 128, 25, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wet corneal specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(108, 102, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(146, 152, 5, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });

  return { dorsalMap, dorsalNormal, dorsalRough, ventralMap, ventralNormal, eyeMap };
}

export function getPumdikotCobraRealisticMaterials(
  mats: PumdikotPbrMaterials,
): PumdikotCobraRealisticMaterials {
  const tex = buildPumdikotCobraScaleTextureSet();
  return {
    scaleMat: getCachedMaterial(mats, 'pumdikot-cobra-scale-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        map: tex.dorsalMap,
        normalMap: tex.dorsalNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: tex.dorsalRough,
        color: 0xf7cf68,
        roughness: 0.34,
        metalness: 0.78,
      }),
    ),
    hoodMat: getCachedMaterial(mats, 'pumdikot-cobra-hood-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        map: tex.dorsalMap,
        normalMap: tex.dorsalNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: tex.dorsalRough,
        color: 0xe6b64c,
        roughness: 0.30,
        metalness: 0.82,
      }),
    ),
    bellyMat: getCachedMaterial(mats, 'pumdikot-cobra-belly-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        map: tex.ventralMap,
        normalMap: tex.ventralNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0xf9e7bb,
        roughness: 0.32,
        metalness: 0.62,
      }),
    ),
    headPlateMat: getCachedMaterial(mats, 'pumdikot-cobra-headplate-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        normalMap: tex.dorsalNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0xd99b2a,
        roughness: 0.22,
        metalness: 0.90,
      }),
    ),
    eyeMat: getCachedMaterial(mats, 'pumdikot-cobra-eye-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        map: tex.eyeMap,
        roughness: 0.05,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
      }),
    ),
    palateMat: getCachedMaterial(mats, 'pumdikot-cobra-palate-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x6b101d,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.72,
        clearcoatRoughness: 0.14,
      }),
    ),
    fangMat: getCachedMaterial(mats, 'pumdikot-cobra-fang-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xfaf3e3,
        roughness: 0.14,
        metalness: 0.05,
        clearcoat: 0.88,
        clearcoatRoughness: 0.06,
      }),
    ),
    tongueMat: getCachedMaterial(mats, 'pumdikot-cobra-tongue-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xb91c2c,
        roughness: 0.22,
        metalness: 0.05,
        clearcoat: 0.75,
        clearcoatRoughness: 0.08,
      }),
    ),
  };
}


