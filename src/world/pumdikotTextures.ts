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

function buildRibbedDomeTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-ribbed-dome-map', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 28;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const shade = 238 + Math.round(hash2d(r, 3, 21) * 12);
      ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 6})`;
      ctx.fillRect(0, y + 1, 512, rowH - 2);
      ctx.fillStyle = 'rgba(130, 125, 118, 0.35)';
      ctx.fillRect(0, y, 512, 1.5);
      const blocks = 14;
      const bw = 512 / blocks;
      const offset = (r % 2) * (bw * 0.5);
      for (let b = 0; b <= blocks; b++) {
        const bx = (b * bw + offset) % 512;
        ctx.fillStyle = 'rgba(145, 140, 132, 0.25)';
        ctx.fillRect(bx, y, 1.2, rowH);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    tex.anisotropy = 8;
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
  return getCachedTexture('pumdikot-om-pediment-map', () => {
    const [c, ctx] = makeCanvas(512, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(1, '#f3c37a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = '#b45309';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 116px Georgia, serif';
    ctx.fillText('ॐ', 256, 132);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function buildKailashMuralTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-kailash-mural-map', () => {
    const [c, ctx] = makeCanvas(512, 384);
    const sky = ctx.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, '#1e3a8a');
    sky.addColorStop(0.65, '#3b82f6');
    sky.addColorStop(1, '#fed7aa');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 384);

    // Mount Kailash peaks
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(40, 270);
    ctx.lineTo(155, 118);
    ctx.lineTo(256, 56);
    ctx.lineTo(364, 126);
    ctx.lineTo(474, 270);
    ctx.closePath();
    ctx.fill();

    // Lake Manasarovar reflection
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 270, 512, 114);

    // Golden Crescent & Trishul silhouette in foreground
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(256, 330);
    ctx.lineTo(256, 178);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 198, 26, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Ornamental frame
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 370);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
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
  const domeTex = buildRibbedDomeTexture();
  const signTex = buildSignboardTexture();
  const omTex = buildOmPedimentTexture();
  const muralTex = buildKailashMuralTexture();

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
    blushRotundaMat: getCachedMaterial(textures, 'pumdikot-blush-rotunda', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughnessMap: textures.sandstoneRough,
        color: 0xf4c7b5,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    whitePlasterMat: getCachedMaterial(textures, 'pumdikot-white-plaster', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.24, 0.24),
        color: 0xfaf5ec,
        roughness: 0.72,
        metalness: 0.02,
      }),
    ),
    ribbedDomeMat: getCachedMaterial(textures, 'pumdikot-ribbed-dome', () =>
      new THREE.MeshStandardMaterial({
        map: domeTex,
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.35, 0.35),
        color: 0xfcf9f2,
        roughness: 0.65,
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
    emeraldRoofMat: getCachedMaterial(textures, 'pumdikot-emerald-roof', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.36, 0.36),
        color: 0x34b378,
        emissive: 0x0b3320,
        emissiveIntensity: 0.16,
        roughness: 0.42,
        metalness: 0.08,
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
    shivaBlueMat: getCachedMaterial(textures, 'pumdikot-shiva-blue', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0x5aa6df,
        roughness: 0.42,
        metalness: 0.12,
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
    kailashMuralMat: getCachedMaterial(textures, 'pumdikot-kailash-mural', () =>
      new THREE.MeshStandardMaterial({
        map: muralTex,
        roughness: 0.55,
      }),
    ),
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
    warmSandstoneTrimMat: getCachedMaterial(textures, 'pumdikot-warm-sandstone-trim', () =>
      new THREE.MeshStandardMaterial({
        map: textures.sandstoneMap,
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        color: 0xe6cfa8,
        emissive: 0x21170b,
        emissiveIntensity: 0.06,
        roughness: 0.64,
        metalness: 0.03,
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

