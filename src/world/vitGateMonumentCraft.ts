import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import {
  addDetailedHibiscusBlossom,
  addDetailedPalmTree,
  addGroundedLeafyShrub,
  buildBaseAnchoredCurvedSprayPlane,
  buildTaperedBranchGeometry,
  getBotanicalMaterialBundle,
  toCleanNonIndexed,
} from './botanicalCraft';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Headless-safe canvas factory so worldLogic.test.ts runs cleanly under Node without DOM.
 */
function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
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
      fillRect: noop,
      clearRect: noop,
      strokeRect: noop,
      fillText: noop,
      strokeText: noop,
      measureText: (txt: string) => ({ width: txt.length * 14 }),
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
      getImageData: getLazyData,
      createImageData: getLazyData,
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

/**
 * Paints fine photographic pale salt-and-pepper Vellore granite grain
 * without chunky/polka-dot spotting up close.
 */
function paintSpeckledGraniteBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  weatherBottomStrength = 0.08,
): void {
  const rand = mulberry32(seed);

  // Subtle vertical mineral tone gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#d2d4d7');
  bg.addColorStop(0.55, '#c8cacd');
  bg.addColorStop(1, '#bec1c4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft natural mineral feldspar clouds
  for (let i = 0; i < 380; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 14 + rand() * 44;
    const shade = Math.floor(188 + rand() * 32);
    ctx.fillStyle = `rgba(${shade}, ${shade + 1}, ${shade + 2}, 0.11)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ultra-fine salt-and-pepper biotite, quartz & feldspar crystal micro-grains
  const crystalCount = Math.min(28000, Math.floor((w * h) / 48));
  for (let i = 0; i < crystalCount; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const sz = 0.9 + rand() * 1.45;
    const pick = rand();
    if (pick < 0.34) {
      const v = Math.floor(68 + rand() * 54);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, ${0.18 + rand() * 0.22})`;
    } else if (pick < 0.68) {
      const v = Math.floor(230 + rand() * 24);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v - 2}, ${0.22 + rand() * 0.24})`;
    } else {
      const v = Math.floor(156 + rand() * 38);
      ctx.fillStyle = `rgba(${v}, ${v - 1}, ${v - 3}, 0.20)`;
    }
    ctx.fillRect(x, y, sz, sz);
  }

  // Subtle damp/moss stone weathering near base edge
  if (weatherBottomStrength > 0) {
    const wGrad = ctx.createLinearGradient(0, h * 0.8, 0, h);
    wGrad.addColorStop(0, 'rgba(62, 70, 58, 0)');
    wGrad.addColorStop(1, `rgba(62, 70, 58, ${weatherBottomStrength})`);
    ctx.fillStyle = wGrad;
    ctx.fillRect(0, h * 0.8, w, h * 0.2);
  }
}

function paintAshlarGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cols: number,
  rows: number,
  seed: number,
  jointW = 5,
): void {
  const rand = mulberry32(seed + 77);
  const cellW = w / cols;
  const cellH = h / rows;

  // Per-slab natural quarry block tonal variance
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const delta = (rand() - 0.5) * 14;
      ctx.fillStyle =
        delta >= 0
          ? `rgba(246, 248, 250, ${(delta / 255).toFixed(3)})`
          : `rgba(74, 78, 84, ${(-delta / 255).toFixed(3)})`;
      ctx.fillRect(c * cellW, r * cellH, cellW, cellH);
    }
  }

  // Recessed shadow mortar seams + sunlit bevel edge highlight
  for (let c = 1; c < cols; c++) {
    const x = Math.round(c * cellW);
    ctx.fillStyle = 'rgba(48, 52, 58, 0.55)';
    ctx.fillRect(x - jointW * 0.5, 0, jointW, h);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.36)';
    ctx.fillRect(x + jointW * 0.5, 0, 2, h);
  }
  for (let r = 1; r < rows; r++) {
    const y = Math.round(r * cellH);
    ctx.fillStyle = 'rgba(44, 48, 54, 0.58)';
    ctx.fillRect(0, y - jointW * 0.5, w, jointW);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.40)';
    ctx.fillRect(0, y + jointW * 0.5, w, 2);
  }
}

function paintAshlarBumpGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cols: number,
  rows: number,
  seed: number,
  jointW = 6,
): void {
  const rand = mulberry32(seed + 19);
  ctx.fillStyle = '#848484';
  ctx.fillRect(0, 0, w, h);

  const specks = Math.min(18000, Math.floor((w * h) / 72));
  for (let i = 0; i < specks; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = Math.floor(114 + rand() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#222222';
  for (let c = 1; c < cols; c++) {
    const x = Math.round((c * w) / cols);
    ctx.fillRect(x - jointW * 0.5, 0, jointW, h);
  }
  for (let r = 1; r < rows; r++) {
    const y = Math.round((r * h) / rows);
    ctx.fillRect(0, y - jointW * 0.5, w, jointW);
  }
}

function drawReliefTextLine(
  colorCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D | null,
  roughCtx: CanvasRenderingContext2D | null,
  text: string,
  cx: number,
  cy: number,
  font: string,
  scale = 1,
): void {
  colorCtx.save();
  colorCtx.font = font;
  colorCtx.textAlign = 'center';
  colorCtx.textBaseline = 'middle';

  // Soft cast drop shadow beneath raised cast-metal letters
  colorCtx.fillStyle = 'rgba(14, 17, 22, 0.42)';
  colorCtx.fillText(text, cx + 5 * scale, cy + 7 * scale);
  colorCtx.fillStyle = 'rgba(14, 17, 22, 0.25)';
  colorCtx.fillText(text, cx + 8 * scale, cy + 10 * scale);

  // Top-left bevel specular gleam
  colorCtx.fillStyle = 'rgba(236, 240, 245, 0.48)';
  colorCtx.fillText(text, cx - 2 * scale, cy - 2 * scale);

  // Dark brushed anodized cast-bronze letter face
  colorCtx.fillStyle = '#20242a';
  colorCtx.fillText(text, cx, cy);
  colorCtx.restore();

  if (bumpCtx) {
    bumpCtx.save();
    bumpCtx.font = font;
    bumpCtx.textAlign = 'center';
    bumpCtx.textBaseline = 'middle';
    bumpCtx.fillStyle = '#fcfcfc';
    bumpCtx.fillText(text, cx, cy);
    bumpCtx.restore();
  }

  if (roughCtx) {
    roughCtx.save();
    roughCtx.font = font;
    roughCtx.textAlign = 'center';
    roughCtx.textBaseline = 'middle';
    // Satin dark bronze letters (low roughness ~0.32) vs matte granite (0.85)
    roughCtx.fillStyle = '#525252';
    roughCtx.fillText(text, cx, cy);
    roughCtx.restore();
  }
}



function createVitMonumentMaterialBundle(textures: ProceduralTextureSet) {
  // 1. General Tiled Speckled Granite
  const graniteTileColor = getCachedTexture('vit-gate-granite-tile-color-v2', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    paintSpeckledGraniteBase(ctx, 1024, 1024, 1042, 0.04);
    paintAshlarGrid(ctx, 1024, 1024, 2, 3, 1042, 4);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.2, 1.4);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const graniteTileBump = getCachedTexture('vit-gate-granite-tile-bump-v2', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    paintAshlarBumpGrid(ctx, 1024, 1024, 2, 3, 1042, 5);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.2, 1.4);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const graniteTrimColor = getCachedTexture('vit-gate-granite-trim-color-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintSpeckledGraniteBase(ctx, 512, 512, 2099, 0.05);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const graniteMat = getCachedMaterial(textures, 'vit-gate-granite-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: graniteTileColor,
      bumpMap: graniteTileBump,
      bumpScale: 0.024,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );

  const graniteCorniceMat = getCachedMaterial(textures, 'vit-gate-granite-cornice-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: graniteTrimColor,
      bumpMap: graniteTileBump,
      bumpScale: 0.016,
      color: 0xe4e6e8,
      roughness: 0.78,
      metalness: 0.07,
    }),
  );

  // 2. Planter Vertically Ribbed Granite Curb Stone Slat Material
  const planterSlatColor = getCachedTexture('vit-gate-planter-slat-color-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintSpeckledGraniteBase(ctx, 512, 512, 3311, 0.26);
    // Subtle dark vertical chamfer border on each stone slat
    ctx.fillStyle = 'rgba(42, 46, 52, 0.28)';
    ctx.fillRect(0, 0, 12, 512);
    ctx.fillRect(500, 0, 12, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const planterSlatMat = getCachedMaterial(textures, 'vit-gate-planter-slat-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: planterSlatColor,
      bumpMap: graniteTileBump,
      bumpScale: 0.018,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );

  // 3. High-DPI 2048x1536 Lower Tier Front Relief Facade
  // Lettering lifted cleanly so "TECHNOLOGY" sits clearly ABOVE the manicured hedge line!
  const lowerFrontBump = getCachedTexture('vit-gate-lower-front-bump-v2', () => {
    const [bc, bCtx] = makeCanvas(2048, 1536);
    paintAshlarBumpGrid(bCtx, 2048, 1536, 5, 4, 4412, 8);
    const [, dummyCtx] = makeCanvas(4, 4);
    drawReliefTextLine(dummyCtx, bCtx, null, 'VELLORE', 1024, 348, 'bold 148px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, bCtx, null, 'INSTITUTE', 1024, 584, 'bold 148px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, bCtx, null, 'OF', 1024, 814, 'bold 142px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, bCtx, null, 'TECHNOLOGY', 1024, 1054, 'bold 148px Georgia, "Times New Roman", serif', 2);
    const bt = new THREE.CanvasTexture(bc);
    bt.anisotropy = 8;
    bt.needsUpdate = true;
    return bt;
  });

  const lowerFrontRough = getCachedTexture('vit-gate-lower-front-rough-v2', () => {
    const [rc, rCtx] = makeCanvas(2048, 1536);
    rCtx.fillStyle = '#dadada';
    rCtx.fillRect(0, 0, 2048, 1536);
    const [, dummyCtx] = makeCanvas(4, 4);
    drawReliefTextLine(dummyCtx, null, rCtx, 'VELLORE', 1024, 348, 'bold 148px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, null, rCtx, 'INSTITUTE', 1024, 584, 'bold 148px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, null, rCtx, 'OF', 1024, 814, 'bold 142px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, null, rCtx, 'TECHNOLOGY', 1024, 1054, 'bold 148px Georgia, "Times New Roman", serif', 2);
    const rt = new THREE.CanvasTexture(rc);
    rt.anisotropy = 8;
    rt.needsUpdate = true;
    return rt;
  });

  const lowerFrontColor = getCachedTexture('vit-gate-lower-front-color-v2', () => {
    const [c, ctx] = makeCanvas(2048, 1536);
    paintSpeckledGraniteBase(ctx, 2048, 1536, 4412, 0.14);
    paintAshlarGrid(ctx, 2048, 1536, 5, 4, 4412, 7);

    const topSh = ctx.createLinearGradient(0, 0, 0, 105);
    topSh.addColorStop(0, 'rgba(32, 36, 42, 0.28)');
    topSh.addColorStop(1, 'rgba(32, 36, 42, 0)');
    ctx.fillStyle = topSh;
    ctx.fillRect(0, 0, 2048, 105);

    drawReliefTextLine(ctx, null, null, 'VELLORE', 1024, 348, 'bold 148px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(ctx, null, null, 'INSTITUTE', 1024, 584, 'bold 148px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(ctx, null, null, 'OF', 1024, 814, 'bold 142px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(ctx, null, null, 'TECHNOLOGY', 1024, 1054, 'bold 148px Georgia, "Times New Roman", serif', 2);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const lowerFrontMat = getCachedMaterial(textures, 'vit-gate-lower-front-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: lowerFrontColor,
      bumpMap: lowerFrontBump,
      bumpScale: 0.055,
      roughnessMap: lowerFrontRough,
      roughness: 0.88,
      metalness: 0.14,
    }),
  );

  // 4. High-DPI 2048x2048 Upper Tower Front Relief Facade
  const upperFrontBump = getCachedTexture('vit-gate-upper-front-bump-v2', () => {
    const [bc, bCtx] = makeCanvas(2048, 2048);
    paintAshlarBumpGrid(bCtx, 2048, 2048, 3, 5, 5588, 8);
    const [, dummyCtx] = makeCanvas(4, 4);
    drawReliefTextLine(dummyCtx, bCtx, null, 'VIT', 1024, 1176, 'bold 292px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, bCtx, null, 'UNIVERSITY', 1024, 1484, 'bold 144px Georgia, "Times New Roman", serif', 2);
    const bt = new THREE.CanvasTexture(bc);
    bt.anisotropy = 8;
    bt.needsUpdate = true;
    return bt;
  });

  const upperFrontRough = getCachedTexture('vit-gate-upper-front-rough-v2', () => {
    const [rc, rCtx] = makeCanvas(2048, 2048);
    rCtx.fillStyle = '#dadada';
    rCtx.fillRect(0, 0, 2048, 2048);
    const [, dummyCtx] = makeCanvas(4, 4);
    drawReliefTextLine(dummyCtx, null, rCtx, 'VIT', 1024, 1176, 'bold 292px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(dummyCtx, null, rCtx, 'UNIVERSITY', 1024, 1484, 'bold 144px Georgia, "Times New Roman", serif', 2);
    const rt = new THREE.CanvasTexture(rc);
    rt.anisotropy = 8;
    rt.needsUpdate = true;
    return rt;
  });

  const upperFrontColor = getCachedTexture('vit-gate-upper-front-color-v2', () => {
    const [c, ctx] = makeCanvas(2048, 2048);
    paintSpeckledGraniteBase(ctx, 2048, 2048, 5588, 0.28);
    paintAshlarGrid(ctx, 2048, 2048, 3, 5, 5588, 7);

    const ledgePatina = ctx.createLinearGradient(0, 1820, 0, 2048);
    ledgePatina.addColorStop(0, 'rgba(60, 72, 56, 0)');
    ledgePatina.addColorStop(1, 'rgba(54, 66, 48, 0.36)');
    ctx.fillStyle = ledgePatina;
    ctx.fillRect(0, 1820, 2048, 228);

    drawReliefTextLine(ctx, null, null, 'VIT', 1024, 1176, 'bold 292px Georgia, "Times New Roman", serif', 2);
    drawReliefTextLine(ctx, null, null, 'UNIVERSITY', 1024, 1484, 'bold 144px Georgia, "Times New Roman", serif', 2);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const upperFrontMat = getCachedMaterial(textures, 'vit-gate-upper-front-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: upperFrontColor,
      bumpMap: upperFrontBump,
      bumpScale: 0.055,
      roughnessMap: upperFrontRough,
      roughness: 0.88,
      metalness: 0.14,
    }),
  );

  // 5. Official VIT University Crest Emblem loaded from /assets/aistudio/image_9c45a66e.png
  //    Recolored cleanly to crisp architectural black & processed into a porcelain-backed cutout.
  const sealTex = getCachedTexture('vit-gate-seal-emblem-v4', () => {
    const w = 1024;
    const h = 1080;
    const [c, ctx] = makeCanvas(w, h);
    ctx.clearRect(0, 0, w, h);

    // Crisp charcoal-black baseline crest while browser decodes /assets/aistudio/image_9c45a66e.png (or in headless tests)
    ctx.fillStyle = '#f6f8fc';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.461, w * 0.478, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#16181c';
    ctx.lineWidth = 14;
    ctx.stroke();

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;

    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        const pad = 8;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, pad, pad, w - pad * 2, h - pad * 2);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;

        // BFS from corner across transparent pixels to distinguish exterior vs closed crest/ribbon interior
        const ext = new Uint8Array(w * h);
        const q = new Int32Array(w * h);
        let head = 0;
        let tail = 0;
        const push = (px: number, py: number) => {
          const idx = py * w + px;
          if (!ext[idx] && d[idx * 4 + 3] < 48) {
            ext[idx] = 1;
            q[tail++] = idx;
          }
        };
        push(0, 0);
        while (head < tail) {
          const idx = q[head++];
          const px = idx % w;
          const py = (idx / w) | 0;
          if (px > 0) push(px - 1, py);
          if (px < w - 1) push(px + 1, py);
          if (py > 0) push(px, py - 1);
          if (py < h - 1) push(px, py + 1);
        }

        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          if (ext[i]) {
            d[p + 3] = 0;
          } else {
            // Replace navy blue ink with deep crisp charcoal-black (#16181c) over porcelain alabaster white
            const a = Math.min(1, (d[p + 3] / 255) * 1.15);
            d[p] = Math.round(22 * a + 246 * (1 - a));
            d[p + 1] = Math.round(24 * a + 248 * (1 - a));
            d[p + 2] = Math.round(28 * a + 252 * (1 - a));
            d[p + 3] = 255;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        t.needsUpdate = true;
      };
      img.src = '/assets/aistudio/image_9c45a66e.png';
    }

    return t;
  });

  const sealMat = getCachedMaterial(textures, 'vit-gate-seal-mat-v4', () =>
    new THREE.MeshStandardMaterial({
      map: sealTex,
      alphaTest: 0.45,
      roughness: 0.34,
      metalness: 0.08,
    }),
  );

  const sealPlaqueMat = getCachedMaterial(textures, 'vit-gate-seal-plaque-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0xeef2f7,
      roughness: 0.42,
      metalness: 0.06,
    }),
  );

  // 6. Signature Warm Golden-Ochre Inner Reveals
  const ochreRevealMat = getCachedMaterial(textures, 'vit-gate-ochre-reveal-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc98536,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );

  // 7. Cast Bronze Letter/Bezel/Fixture Material
  const darkBronzeMat = getCachedMaterial(textures, 'vit-gate-dark-bronze-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x24272d,
      roughness: 0.36,
      metalness: 0.72,
    }),
  );

  // 8. Rich Dark Garden Mulch / Loam Topsoil Texture & Material
  const soilMulchTex = getCachedTexture('vit-gate-soil-mulch-tex', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(8831);
    ctx.fillStyle = '#3b291c';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const pick = rand();
      ctx.fillStyle =
        pick < 0.4
          ? '#271a11'
          : pick < 0.75
            ? '#4f3826'
            : '#634932';
      ctx.fillRect(x, y, 2 + rand() * 4, 1.5 + rand() * 3);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });

  const soilMulchMat = getCachedMaterial(textures, 'vit-gate-soil-mulch-mat', () =>
    new THREE.MeshStandardMaterial({
      map: soilMulchTex,
      bumpMap: soilMulchTex,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0.01,
    }),
  );

  return {
    graniteMat,
    graniteCorniceMat,
    planterSlatMat,
    lowerFrontMat,
    upperFrontMat,
    sealMat,
    sealPlaqueMat,
    ochreRevealMat,
    darkBronzeMat,
    soilMulchMat,
  };
}

/**
 * Converts an XZ polygon into a THREE.Shape so that rotating by -PI/2 around X
 * extrudes cleanly upward along +Y while preserving exact (x, z) coordinates.
 */
function makeShapeFromXZ(pts: ReadonlyArray<[number, number]>): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i][0], -pts[i][1]);
  }
  s.closePath();
  return s;
}

/**
 * Adds a real-3D beveled vertical masonry slat curtain + mortar wall core along an XZ polyline.
 */
function addDetailedRibbedPlanterWall(
  parent: THREE.Group,
  pts: ReadonlyArray<[number, number]>,
  height: number,
  slatMat: THREE.Material,
  mortarMat: THREE.Material,
): void {
  const slatW = 0.165;
  const slatStep = 0.188;
  const slatD = 0.055;

  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;

    const angle = Math.atan2(dx, dz);
    // Outward normal pointing exterior to the clockwise/front path
    const nx = -dz / len;
    const nz = dx / len;

    // Continuous dark granite mortar core wall behind slats
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, height, len + 0.08),
      mortarMat,
    );
    core.position.set((x0 + x1) * 0.5, height * 0.5, (z0 + z1) * 0.5);
    core.rotation.y = angle;
    core.castShadow = true;
    core.receiveShadow = true;
    parent.add(core);

    // Individual vertical stone cladding slats separated by real 3D recessed joints
    const count = Math.max(2, Math.floor(len / slatStep));
    for (let s = 0; s < count; s++) {
      const t = (s + 0.5) / count;
      const sx = x0 + dx * t + nx * 0.072;
      const sz = z0 + dz * t + nz * 0.072;
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(slatD, height - 0.02, slatW),
        slatMat,
      );
      slat.position.set(sx, height * 0.5 + 0.01, sz);
      slat.rotation.y = angle;
      slat.castShadow = true;
      slat.receiveShadow = true;
      parent.add(slat);
    }
  }
}

/**
 * Builds a multi-part architectural die-cast bronze ground uplight fixture with U-yoke,
 * finned housing, angled glare hood, lens bezel & warm glowing glass lens.
 */
function addArchitecturalUplight(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  bronzeMat: THREE.Material,
  lampMat: THREE.Material,
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.16), bronzeMat);
  basePlate.position.y = 0.012;
  basePlate.castShadow = true;

  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.036), bronzeMat);
  yokeBar.position.y = 0.034;
  for (const ax of [-0.072, 0.072]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.034), bronzeMat);
    arm.position.set(ax, 0.088, 0);
    g.add(arm);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.125, 0);
  head.rotation.x = -0.44;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.15, 14), bronzeMat);
  body.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.01, 8, 16), bronzeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.072;
  // Glare shield hood above lens
  const cowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.066, 0.066, 0.06, 14, 1, true, -Math.PI * 0.55, Math.PI * 1.1),
    bronzeMat,
  );
  cowl.position.y = 0.095;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.054, 14), lampMat);
  lens.rotation.x = -Math.PI / 2;
  lens.position.y = 0.076;

  head.add(body, collar, cowl, lens);
  g.add(basePlate, yokeBar, head);
  parent.add(g);
}

/**
 * Builds the highly detailed VIT University Main Gate Granite Monolith:
 *  - Two-tier stepped pale-grey Vellore granite main monolith with 2048px ashlar relief lettering,
 *    3D sculpted circular VIT seal medallion, true open square sky cutout with warm golden-ochre
 *    inner reveals & bronze lip trim, chamfered cornices & crown coping
 *  - Seamless contoured planter bed with 60+ 3D vertical granite masonry slats, beveled coping rim,
 *    zero-clipping contoured lawn pillow, organic mulch bed, arched grass tufts, borderless cupped
 *    botanical leaf sprays, 3D hibiscus blossoms, and dual bronze architectural uplights
 *  - Curved ringed campus palms & lush grounded tropical shrub framing
 */
export function buildVitMainGateMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): THREE.Group {
  const vitMats = createVitMonumentMaterialBundle(textures);
  const botMats = getBotanicalMaterialBundle(textures);
  const root = new THREE.Group();
  root.position.set(-14.0, 0.1, -16.2);
  root.rotation.y = 0.22;

  // ---------------------------------------------------------------------------
  // 1. MAIN TWO-TIER STEPPED GRANITE MONOLITH (centered at local 0, 0)
  // ---------------------------------------------------------------------------
  const mainW = 5.4;
  const mainD = 1.42;
  const lowerH = 3.65;

  // Recessed dark granite base plinth kick strip
  const plinthKick = new THREE.Mesh(
    new THREE.BoxGeometry(mainW - 0.14, 0.24, mainD - 0.08),
    vitMats.darkBronzeMat,
  );
  plinthKick.position.set(0, 0.12, 0);
  plinthKick.receiveShadow = true;
  root.add(plinthKick);

  // Lower tier structural granite core
  const lowerCore = new THREE.Mesh(
    new THREE.BoxGeometry(mainW, lowerH, mainD),
    vitMats.graniteMat,
  );
  lowerCore.position.set(0, 0.24 + lowerH * 0.5, 0);
  lowerCore.castShadow = true;
  lowerCore.receiveShadow = true;
  root.add(lowerCore);

  // Lower tier crisp 2048x1536 ashlar front relief plaque
  const lowerFrontFace = new THREE.Mesh(
    new THREE.PlaneGeometry(mainW - 0.06, lowerH - 0.04),
    vitMats.lowerFrontMat,
  );
  lowerFrontFace.position.set(0, 0.24 + lowerH * 0.5, mainD * 0.5 + 0.008);
  lowerFrontFace.receiveShadow = true;
  root.add(lowerFrontFace);

  // 3D corner granite edge pilasters framing lower tier flanks
  for (const sx of [-mainW * 0.5, mainW * 0.5]) {
    const edgeReveal = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, lowerH, mainD + 0.03),
      vitMats.graniteCorniceMat,
    );
    edgeReveal.position.set(sx, 0.24 + lowerH * 0.5, 0);
    edgeReveal.castShadow = true;
    root.add(edgeReveal);
  }

  // Stepped overhanging chamfered granite belt-course cornice + dark flashing ledge
  const beltFlashing = new THREE.Mesh(
    new THREE.BoxGeometry(mainW + 0.12, 0.06, mainD + 0.12),
    vitMats.darkBronzeMat,
  );
  beltFlashing.position.set(0, 0.24 + lowerH + 0.03, 0);
  const beltCornice = new THREE.Mesh(
    new THREE.BoxGeometry(mainW + 0.2, 0.13, mainD + 0.2),
    vitMats.graniteCorniceMat,
  );
  beltCornice.position.set(0, 0.24 + lowerH + 0.11, 0);
  beltCornice.castShadow = true;
  beltCornice.receiveShadow = true;
  root.add(beltFlashing, beltCornice);

  // Upper stepped tower dimensions
  const upperBaseY = 0.24 + lowerH + 0.175; // 4.065m
  const upperW = 3.56;
  const upperD = 0.98;
  const bodyBelowCutoutH = 4.28; // y = 4.065 .. 8.345

  const upperLowerCore = new THREE.Mesh(
    new THREE.BoxGeometry(upperW, bodyBelowCutoutH, upperD),
    vitMats.graniteMat,
  );
  upperLowerCore.position.set(0, upperBaseY + bodyBelowCutoutH * 0.5, 0);
  upperLowerCore.castShadow = true;
  upperLowerCore.receiveShadow = true;
  root.add(upperLowerCore);

  // Upper front relief facade (2048x2048 VIT / UNIVERSITY)
  const upperFrontFace = new THREE.Mesh(
    new THREE.PlaneGeometry(upperW - 0.04, bodyBelowCutoutH - 0.04),
    vitMats.upperFrontMat,
  );
  upperFrontFace.position.set(0, upperBaseY + bodyBelowCutoutH * 0.5, upperD * 0.5 + 0.008);
  upperFrontFace.receiveShadow = true;
  root.add(upperFrontFace);

  // 3D Official VIT University Crest Plaque (/assets/aistudio/image_9c45a66e.png)
  const sealW = 1.06;
  const sealH = sealW * (1080 / 1024);
  const sealGroup = new THREE.Group();
  sealGroup.position.set(0, upperBaseY + 3.08, upperD * 0.5 + 0.01);

  const sealBacking = new THREE.Mesh(
    new THREE.CylinderGeometry(0.495, 0.506, 0.016, 48),
    vitMats.sealPlaqueMat,
  );
  sealBacking.rotation.x = Math.PI / 2;
  sealBacking.position.set(0, 0.044, 0.008);
  sealBacking.castShadow = true;

  const sealFace = new THREE.Mesh(
    new THREE.PlaneGeometry(sealW, sealH),
    vitMats.sealMat,
  );
  sealFace.position.z = 0.019;

  sealGroup.add(sealBacking, sealFace);
  root.add(sealGroup);

  // Upper tower crown section built around a TRUE SEE-THROUGH SQUARE SKY CUTOUT
  const cutoutBottomY = upperBaseY + bodyBelowCutoutH; // 8.345m
  const cutoutW = 0.96;
  const cutoutH = 0.96;
  const jambW = (upperW - cutoutW) * 0.5; // 1.30m
  const lintelH = 0.88;
  const crownSideH = cutoutH + lintelH; // 1.84m

  for (const side of [-1, 1]) {
    const jambPier = new THREE.Mesh(
      new THREE.BoxGeometry(jambW, crownSideH, upperD),
      vitMats.graniteMat,
    );
    jambPier.position.set(
      side * (cutoutW * 0.5 + jambW * 0.5),
      cutoutBottomY + crownSideH * 0.5,
      0,
    );
    jambPier.castShadow = true;
    jambPier.receiveShadow = true;
    root.add(jambPier);
  }

  const topLintel = new THREE.Mesh(
    new THREE.BoxGeometry(cutoutW, lintelH, upperD),
    vitMats.graniteMat,
  );
  topLintel.position.set(0, cutoutBottomY + cutoutH + lintelH * 0.5, 0);
  topLintel.castShadow = true;
  topLintel.receiveShadow = true;
  root.add(topLintel);

  // Warm Golden-Ochre Inner Reveals inside the square sky cutout + thin bronze drip trim
  const revealThick = 0.034;
  const sillReveal = new THREE.Mesh(
    new THREE.BoxGeometry(cutoutW, revealThick, upperD + 0.014),
    vitMats.ochreRevealMat,
  );
  sillReveal.position.set(0, cutoutBottomY + revealThick * 0.5, 0);

  const soffitReveal = new THREE.Mesh(
    new THREE.BoxGeometry(cutoutW, revealThick, upperD + 0.014),
    vitMats.ochreRevealMat,
  );
  soffitReveal.position.set(0, cutoutBottomY + cutoutH - revealThick * 0.5, 0);

  for (const side of [-1, 1]) {
    const jambReveal = new THREE.Mesh(
      new THREE.BoxGeometry(revealThick, cutoutH, upperD + 0.014),
      vitMats.ochreRevealMat,
    );
    jambReveal.position.set(
      side * (cutoutW * 0.5 - revealThick * 0.5),
      cutoutBottomY + cutoutH * 0.5,
      0,
    );
    root.add(jambReveal);
  }
  root.add(sillReveal, soffitReveal);

  // Top chamfered stepped granite crown coping cap atop main monolith
  const topY = cutoutBottomY + crownSideH; // 10.185m
  const crownSub = new THREE.Mesh(
    new THREE.BoxGeometry(upperW + 0.08, 0.06, upperD + 0.08),
    vitMats.darkBronzeMat,
  );
  crownSub.position.set(0, topY + 0.03, 0);
  const crownCap = new THREE.Mesh(
    new THREE.BoxGeometry(upperW + 0.16, 0.12, upperD + 0.16),
    vitMats.graniteCorniceMat,
  );
  crownCap.position.set(0, topY + 0.11, 0);
  crownCap.castShadow = true;
  root.add(crownSub, crownCap);

  // ---------------------------------------------------------------------------
  // 2. SEAMLESS CONTOURED 3D-SLATTED GRANITE PLANTER BED & BOTANICAL FLORA
  // ---------------------------------------------------------------------------
  const planterWallPts: Array<[number, number]> = [
    [-3.26, 0.22],
    [-3.26, 1.38],
    [-1.35, 1.42],
    [0.15, 1.62],
    [1.95, 1.78],
    [3.22, 1.66],
    [3.22, 0.22],
  ];
  const curbH = 0.39;
  addDetailedRibbedPlanterWall(
    root,
    planterWallPts,
    curbH,
    vitMats.planterSlatMat,
    vitMats.darkBronzeMat,
  );

  // Continuous seamless mitered granite coping rim using ExtrudeGeometry ring shape
  const copingOuterPts: Array<[number, number]> = [
    [-3.37, 0.18],
    [-3.37, 1.49],
    [-1.37, 1.53],
    [0.14, 1.73],
    [1.96, 1.89],
    [3.33, 1.77],
    [3.33, 0.18],
  ];
  const copingHolePts: Array<[number, number]> = [
    [-3.13, 0.32],
    [-3.13, 1.25],
    [-1.33, 1.29],
    [0.16, 1.49],
    [1.94, 1.65],
    [3.09, 1.53],
    [3.09, 0.32],
  ];
  const copingShape = makeShapeFromXZ(copingOuterPts);
  const copingHole = makeShapeFromXZ(copingHolePts);
  copingShape.holes.push(copingHole);
  const copingGeo = new THREE.ExtrudeGeometry(copingShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  const copingMesh = new THREE.Mesh(copingGeo, vitMats.graniteCorniceMat);
  copingMesh.rotation.x = -Math.PI / 2;
  copingMesh.position.y = curbH;
  copingMesh.castShadow = true;
  copingMesh.receiveShadow = true;
  root.add(copingMesh);

  // Zero-clipping contoured green lawn turf pillow cleanly fitted INSIDE the coping hole
  const turfInsetPts: Array<[number, number]> = [
    [-3.11, 0.34],
    [-3.11, 1.23],
    [-1.33, 1.27],
    [0.16, 1.47],
    [1.94, 1.63],
    [3.07, 1.51],
    [3.07, 0.34],
  ];
  const turfShape = makeShapeFromXZ(turfInsetPts);
  const turfGeo = new THREE.ExtrudeGeometry(turfShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  const turfPillow = new THREE.Mesh(turfGeo, mats.quadLawnMat);
  turfPillow.rotation.x = -Math.PI / 2;
  turfPillow.position.y = 0.07;
  turfPillow.receiveShadow = true;
  root.add(turfPillow);

  // Raised rich organic garden mulch / loam bed tucked against monolith foot
  const mulchPts: Array<[number, number]> = [
    [-2.78, 0.68],
    [-2.78, 1.06],
    [0.15, 1.12],
    [2.78, 1.1],
    [2.78, 0.68],
  ];
  const mulchGeo = new THREE.ExtrudeGeometry(makeShapeFromXZ(mulchPts), {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  const mulchBed = new THREE.Mesh(mulchGeo, vitMats.soilMulchMat);
  mulchBed.rotation.x = -Math.PI / 2;
  mulchBed.position.y = 0.39;
  mulchBed.receiveShadow = true;
  root.add(mulchBed);

  // 210+ Slender curved botanical turf blades across the contoured lawn strip (pre-merged for GPU wind sway)
  const grassRand = mulberry32(9201);
  const sunBladeGeos: THREE.BufferGeometry[] = [];
  const deepBladeGeos: THREE.BufferGeometry[] = [];
  const gEuler = new THREE.Euler();
  const gQuat = new THREE.Quaternion();
  const gPos = new THREE.Vector3();
  const gScale = new THREE.Vector3(1, 1, 1);
  const gMat4 = new THREE.Matrix4();

  for (let i = 0; i < 210; i++) {
    const gx = THREE.MathUtils.lerp(-2.98, 2.98, grassRand());
    const t = (gx + 3.0) / 6.0;
    const frontLimit = THREE.MathUtils.lerp(1.22, 1.54, t);
    const gz = THREE.MathUtils.lerp(0.95, frontLimit - 0.07, grassRand());
    const h = 0.065 + grassRand() * 0.075;
    const bladeGeo = new THREE.PlaneGeometry(0.018, h, 1, 3);
    const bPos = bladeGeo.attributes.position;
    for (let vi = 0; vi < bPos.count; vi++) {
      const py = bPos.getY(vi) + h * 0.5;
      const bt = py / h;
      bPos.setX(vi, bPos.getX(vi) * (1 - bt * 0.88));
      bPos.setY(vi, py);
      bPos.setZ(vi, bt * bt * 0.026);
    }
    bladeGeo.computeVertexNormals();
    const cleanBlade = toCleanNonIndexed(bladeGeo);
    gEuler.set((grassRand() - 0.35) * 0.38, grassRand() * Math.PI * 2, 0, 'YXZ');
    gQuat.setFromEuler(gEuler);
    gPos.set(gx, 0.415, gz);
    gMat4.compose(gPos, gQuat, gScale);
    cleanBlade.applyMatrix4(gMat4);
    if (i % 3 === 0) deepBladeGeos.push(cleanBlade);
    else sunBladeGeos.push(cleanBlade);
  }
  if (deepBladeGeos.length > 0) {
    const mergedDeepGrass = mergeGeometries(deepBladeGeos, false)!;
    for (const bg of deepBladeGeos) bg.dispose();
    const deepGrass = new THREE.Mesh(mergedDeepGrass, botMats.grassBladeDeepMat);
    deepGrass.userData.nonCollidable = true;
    root.add(deepGrass);
  }
  if (sunBladeGeos.length > 0) {
    const mergedSunGrass = mergeGeometries(sunBladeGeos, false)!;
    for (const sg of sunBladeGeos) sg.dispose();
    const sunGrass = new THREE.Mesh(mergedSunGrass, botMats.grassBladeSunMat);
    sunGrass.userData.nonCollidable = true;
    root.add(sunGrass);
  }

  // Hyper-detailed multi-layered borderless botanical flowering hedge (ZERO black outlines / hexagon blooms!)
  // Kept neatly low (y_top <= 0.86m) so "TECHNOLOGY" stays 100% clear & crisp above!
  const hedgeRand = mulberry32(9904);
  const shrubCount = 28;
  const hedgeTwigGeos: THREE.BufferGeometry[] = [];
  const hedgeDeepGeos: THREE.BufferGeometry[] = [];
  const hedgeSunGeos: THREE.BufferGeometry[] = [];
  const hUp = new THREE.Vector3(0, 1, 0);
  const hDir = new THREE.Vector3();
  const hAlign = new THREE.Quaternion();
  const hRoll = new THREE.Quaternion();
  const hMat4 = new THREE.Matrix4();

  for (let i = 0; i < shrubCount; i++) {
    const hx = THREE.MathUtils.lerp(-2.62, 2.62, i / (shrubCount - 1)) + (hedgeRand() - 0.5) * 0.08;
    const hz = 0.88 + (hedgeRand() - 0.5) * 0.14;
    const baseY = 0.43;
    const stemNodes: Array<{ pos: THREE.Vector3; dir: THREE.Vector3 }> = [];

    // 2 forked crooked dark-bark twig stems per shrub whose nodes anchor the leaf sprays
    for (let s = 0; s < 2; s++) {
      const stemH = 0.18 + hedgeRand() * 0.11;
      const sxOff = s === 0 ? -0.04 : 0.04;
      const p0 = new THREE.Vector3(hx + sxOff * 0.4, baseY, hz);
      const p1 = new THREE.Vector3(
        hx + sxOff * 1.1,
        baseY + stemH * 0.55,
        hz + (hedgeRand() - 0.5) * 0.04,
      );
      const p2 = new THREE.Vector3(
        hx + sxOff * 1.6,
        baseY + stemH,
        hz + (hedgeRand() - 0.5) * 0.05,
      );
      hedgeTwigGeos.push(
        toCleanNonIndexed(
          buildTaperedBranchGeometry(
            [
              [p0.x, p0.y, p0.z],
              [p1.x, p1.y, p1.z],
              [p2.x, p2.y, p2.z],
            ],
            0.011,
            0.004,
            5,
            5,
          ),
        ),
      );
      stemNodes.push(
        { pos: p1.clone().lerp(p2, 0.35), dir: p2.clone().sub(p1).normalize() },
        { pos: p2.clone(), dir: new THREE.Vector3(sxOff * 6, 0.85, (hedgeRand() - 0.5) * 0.6).normalize() },
      );
    }

    // 8 cupped multi-tiered botanical leaf sprays physically rooted onto the twig nodes
    for (let c = 0; c < 8; c++) {
      const isCore = c < 3;
      const anc = stemNodes[c % stemNodes.length];
      const az = c * 2.39996 + hedgeRand() * 0.45;
      const radSpread = isCore ? 0.44 : 0.74;
      hDir
        .set(
          anc.dir.x * 0.48 + Math.cos(az) * radSpread,
          Math.max(0.18, anc.dir.y * (isCore ? 0.72 : 0.42) + (hedgeRand() - 0.35) * 0.32),
          anc.dir.z * 0.48 + Math.sin(az) * radSpread,
        )
        .normalize();
      const cardW = (isCore ? 0.25 : 0.3) + hedgeRand() * 0.1;
      const cardH = cardW * (0.9 + hedgeRand() * 0.12);
      const cardGeo = buildBaseAnchoredCurvedSprayPlane(cardW, cardH, 0.1, 0.08);
      hAlign.setFromUnitVectors(hUp, hDir);
      hRoll.setFromAxisAngle(hDir, (hedgeRand() - 0.5) * 1.4);
      hAlign.premultiply(hRoll);
      const pos = anc.pos.clone().addScaledVector(hDir, -0.012);
      hMat4.compose(pos, hAlign, gScale);
      cardGeo.applyMatrix4(hMat4);

      if (isCore) hedgeDeepGeos.push(cardGeo);
      else hedgeSunGeos.push(cardGeo);
    }

    // Photorealistic 3D cupped hibiscus/ixora blooms perched among outer sunlit foliage tips
    if (i % 2 === 0 || i > 13) {
      const flowerCount = i > 14 ? 2 : 1;
      for (let f = 0; f < flowerCount; f++) {
        addDetailedHibiscusBlossom(
          root,
          hx + (hedgeRand() - 0.5) * 0.18,
          baseY + 0.25 + hedgeRand() * 0.11,
          hz + 0.08 + hedgeRand() * 0.09,
          0.9 + hedgeRand() * 0.35,
          botMats,
          1200 + i * 17 + f,
        );
      }
    }
  }

  if (hedgeTwigGeos.length > 0) {
    const mergedTwigs = mergeGeometries(hedgeTwigGeos, false)!;
    for (const tg of hedgeTwigGeos) tg.dispose();
    const twigsMesh = new THREE.Mesh(mergedTwigs, botMats.barkMat);
    twigsMesh.userData.nonCollidable = true;
    root.add(twigsMesh);
  }
  if (hedgeDeepGeos.length > 0) {
    const mergedHedgeDeep = mergeGeometries(hedgeDeepGeos, false)!;
    for (const dg of hedgeDeepGeos) dg.dispose();
    const hedgeDeepMesh = new THREE.Mesh(mergedHedgeDeep, botMats.leafSprayDeepMat);
    hedgeDeepMesh.receiveShadow = true;
    hedgeDeepMesh.userData.nonCollidable = true;
    root.add(hedgeDeepMesh);
  }
  if (hedgeSunGeos.length > 0) {
    const mergedHedgeSun = mergeGeometries(hedgeSunGeos, false)!;
    for (const sg of hedgeSunGeos) sg.dispose();
    const hedgeSunMesh = new THREE.Mesh(mergedHedgeSun, botMats.leafSpraySunMat);
    hedgeSunMesh.castShadow = true;
    hedgeSunMesh.receiveShadow = true;
    hedgeSunMesh.userData.nonCollidable = true;
    root.add(hedgeSunMesh);
  }

  // 2 Multi-Part Architectural Die-Cast Bronze Ground Uplight Fixtures on left & right turf corners
  addArchitecturalUplight(root, -2.86, 0.42, 1.05, 0.25, vitMats.darkBronzeMat, mats.warmLampMat);
  addArchitecturalUplight(root, 2.74, 0.42, 1.36, -0.25, vitMats.darkBronzeMat, mats.warmLampMat);

  // ---------------------------------------------------------------------------
  // 3. CAMPUS PALM TREES & GROUNDED LUSH TROPICAL SHRUB BACKDROP
  // ---------------------------------------------------------------------------
  addDetailedPalmTree(root, 3.65, 0.055, -1.95, 4.75, 0.28, 0.14, botMats, 701);
  addDetailedPalmTree(root, 4.45, 0.055, -1.25, 5.55, 0.38, -0.18, botMats, 702);

  // Grounded campus background greenery framing the monolith (mulch mounds, rocks, ferns, forked stems & blooms)
  const bgSpots: Array<[number, number, number, number]> = [
    [3.25, -1.55, 1.35, 7311],
    [3.95, -2.05, 1.65, 7357],
    [-3.15, -1.65, 1.25, 7411],
  ];
  bgSpots.forEach(([bx, bz, scale, seed]) => {
    addGroundedLeafyShrub(root, bx, 0.055, bz, scale, botMats, seed, {
      withMulchMound: true,
      withRocks: true,
      withBorderFerns: true,
      flowerKind: 'hibiscus',
      flowerCount: 9,
      cardCount: 28,
    });
  });

  return root;
}
