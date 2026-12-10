import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { addGroundedLeafyShrub } from './botanicalCraft';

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

function paintChiselledGranite(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  darkTone = false,
): void {
  const rand = mulberry32(seed);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (darkTone) {
    g.addColorStop(0, '#5a616b');
    g.addColorStop(0.55, '#4b515a');
    g.addColorStop(1, '#3e434b');
  } else {
    g.addColorStop(0, '#dcdee1');
    g.addColorStop(0.55, '#ced1d5');
    g.addColorStop(1, '#bfc3c8');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 280; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 10 + rand() * 32;
    const base = darkTone ? 72 : 194;
    const v = Math.floor(base + (rand() - 0.5) * 30);
    ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 3}, 0.13)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const count = Math.floor((w * h) / 34);
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const sz = 1 + rand() * 2;
    const pick = rand();
    if (pick < 0.36) {
      const v = Math.floor((darkTone ? 22 : 54) + rand() * 42);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 4}, 0.44)`;
    } else if (pick < 0.72) {
      const v = Math.floor((darkTone ? 126 : 230) + rand() * 24);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v - 2}, 0.36)`;
    } else {
      const v = Math.floor((darkTone ? 88 : 158) + rand() * 34);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.28)`;
    }
    ctx.fillRect(x, y, sz, sz);
  }
}

function fitTextCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  weight: string,
  sizePx: number,
  family: string,
  fillHex: string,
  bumpCtx?: CanvasRenderingContext2D,
): void {
  let sz = sizePx;
  ctx.font = `${weight} ${sz}px ${family}`;
  while (sz > 18 && ctx.measureText(text).width > maxW) {
    sz -= 2;
    ctx.font = `${weight} ${sz}px ${family}`;
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(18, 22, 28, 0.46)';
  ctx.fillText(text, x + 3, y + 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.40)';
  ctx.fillText(text, x - 1, y - 1);
  ctx.fillStyle = fillHex;
  ctx.fillText(text, x, y);
  ctx.restore();

  if (bumpCtx) {
    bumpCtx.save();
    bumpCtx.font = `${weight} ${sz}px ${family}`;
    bumpCtx.textAlign = 'center';
    bumpCtx.textBaseline = 'middle';
    bumpCtx.fillStyle = '#f2f2f2';
    bumpCtx.fillText(text, x, y);
    bumpCtx.restore();
  }
}

interface CarvedPlaqueSpec {
  key: string;
  seed: number;
  accentHex: string;
  eyebrow: string;
  title1: string;
  title2: string;
  subtitle: string;
  footer: string;
}

function createCarvedGranitePlaqueMaterial(
  textures: ProceduralTextureSet,
  spec: CarvedPlaqueSpec,
): THREE.MeshStandardMaterial {
  const w = 1280;
  const h = 448;
  const bumpKey = `${spec.key}-bump`;

  const colorTex = getCachedTexture(`${spec.key}-color`, () => {
    const [c, ctx] = makeCanvas(w, h);
    const [bc, bCtx] = makeCanvas(w, h);
    paintChiselledGranite(ctx, w, h, spec.seed, false);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(38, 42, 48, 0.62)';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = spec.accentHex;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    bCtx.strokeStyle = '#2d2d2d';
    bCtx.lineWidth = 6;
    bCtx.strokeRect(20, 20, w - 40, h - 40);
    bCtx.strokeStyle = '#bcbcbc';
    bCtx.lineWidth = 2.5;
    bCtx.strokeRect(32, 32, w - 64, h - 64);

    for (const [rx, ry] of [
      [48, 48],
      [w - 48, 48],
      [48, h - 48],
      [w - 48, h - 48],
    ]) {
      ctx.fillStyle = spec.accentHex;
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.fill();
      bCtx.fillStyle = '#e5e5e5';
      bCtx.beginPath();
      bCtx.arc(rx, ry, 7, 0, Math.PI * 2);
      bCtx.fill();
    }

    const maxW = w - 120;
    fitTextCentered(ctx, spec.eyebrow, w / 2, 76, maxW, 'bold', 28, 'monospace', '#0f4c5c', bCtx);
    fitTextCentered(
      ctx,
      spec.title1,
      w / 2,
      152,
      maxW,
      'bold',
      58,
      '"Arial Narrow", Impact, sans-serif',
      spec.accentHex,
      bCtx,
    );
    fitTextCentered(
      ctx,
      spec.title2,
      w / 2,
      224,
      maxW,
      'bold',
      54,
      '"Arial Narrow", Impact, sans-serif',
      spec.accentHex,
      bCtx,
    );
    fitTextCentered(ctx, spec.subtitle, w / 2, 304, maxW, 'bold', 30, 'sans-serif', '#1e293b', bCtx);
    fitTextCentered(ctx, spec.footer, w / 2, 370, maxW, 'bold', 25, 'monospace', '#334155', bCtx);

    getCachedTexture(bumpKey, () => {
      const bt = new THREE.CanvasTexture(bc);
      bt.anisotropy = 8;
      bt.needsUpdate = true;
      return bt;
    });

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const bumpTex = getCachedTexture(bumpKey, () => {
    const [bc, bCtx] = makeCanvas(w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);
    const bt = new THREE.CanvasTexture(bc);
    bt.anisotropy = 8;
    bt.needsUpdate = true;
    return bt;
  });

  return getCachedMaterial(textures, `${spec.key}-mat`, () =>
    new THREE.MeshStandardMaterial({
      map: colorTex,
      bumpMap: bumpTex,
      bumpScale: 0.045,
      roughness: 0.72,
      metalness: 0.09,
    }),
  );
}

/**
 * Generates a 1536x1152 photorealistic golden-hour alpine valley, stone arch bridge,
 * and lakeside observatory photograph texture with subtle forensic Grad-CAM localization
 * over an AI-manipulated spire region in the upper right.
 */
function createForensicImagePlateMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const w = 1536;
  const h = 1152;

  const colorTex = getCachedTexture('originlayer-forensic-photo-plate-v3-color', () => {
    const [c, ctx] = makeCanvas(w, h);
    const [bc, bCtx] = makeCanvas(w, h);
    const rand = mulberry32(8841);

    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, w, h);

    // 1. Rich Photographic Golden-Hour Alpine Sky
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#0f2342');
    sky.addColorStop(0.32, '#224973');
    sky.addColorStop(0.64, '#5a82a6');
    sky.addColorStop(0.86, '#c79a74');
    sky.addColorStop(1, '#f4c78c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.64);

    // Atmospheric radial solar glow + warm crepuscular shafts
    const sunX = 390;
    const sunY = 445;
    const solarGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 460);
    solarGlow.addColorStop(0, 'rgba(255, 250, 224, 0.98)');
    solarGlow.addColorStop(0.11, 'rgba(254, 215, 136, 0.72)');
    solarGlow.addColorStop(0.4, 'rgba(244, 162, 97, 0.24)');
    solarGlow.addColorStop(1, 'rgba(244, 162, 97, 0)');
    ctx.fillStyle = solarGlow;
    ctx.fillRect(0, 0, w, h * 0.72);

    // Soft layered volumetric cumulus & high cirrus clouds with warm sunlit undersides
    for (let cl = 0; cl < 18; cl++) {
      const cx = 110 + (cl * 92 + rand() * 55) % (w - 160);
      const cy = 110 + rand() * 240;
      const rx = 70 + rand() * 115;
      const ry = 18 + rand() * 28;
      const cg = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      cg.addColorStop(0, 'rgba(235, 242, 250, 0.34)');
      cg.addColorStop(0.6, 'rgba(250, 228, 198, 0.26)');
      cg.addColorStop(1, 'rgba(245, 178, 120, 0.16)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (rand() - 0.5) * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helper for realistic fractal ridgeline mountains with sunlit/shadowed geological facets
    const drawAlpineRange = (
      baseY: number,
      amp: number,
      freq: number,
      phase: number,
      litColor: string,
      shadowColor: string,
      snowThreshold: number,
      bumpVal: string,
    ) => {
      const ridgePts: Array<[number, number]> = [];
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * w;
        const n1 = Math.sin(t * Math.PI * freq + phase);
        const n2 = 0.48 * Math.sin(t * Math.PI * freq * 2.3 + phase * 1.7);
        const n3 = 0.22 * Math.cos(t * Math.PI * freq * 5.1 + phase * 0.9);
        const n4 = 0.08 * Math.sin(t * Math.PI * freq * 11.4 + phase * 2.3);
        const ridge = Math.abs(n1 + n2 + n3 + n4);
        const y = baseY - ridge * amp;
        ridgePts.push([x, y]);
      }

      // Base mountain fill
      const mGrad = ctx.createLinearGradient(0, baseY - amp * 1.4, 0, h * 0.65);
      mGrad.addColorStop(0, litColor);
      mGrad.addColorStop(1, shadowColor);
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.65);
      for (const [mx, my] of ridgePts) ctx.lineTo(mx, my);
      ctx.lineTo(w, h * 0.65);
      ctx.closePath();
      ctx.fill();

      bCtx.fillStyle = bumpVal;
      bCtx.beginPath();
      bCtx.moveTo(0, h * 0.65);
      for (const [mx, my] of ridgePts) bCtx.lineTo(mx, my);
      bCtx.lineTo(w, h * 0.65);
      bCtx.closePath();
      bCtx.fill();

      // Geological shadow gullies & sunlit eastern/western facets
      for (let i = 2; i < ridgePts.length - 2; i += 3) {
        const [x0, y0] = ridgePts[i];
        const dy = ridgePts[i + 1][1] - ridgePts[i - 1][1];
        const gullyX = x0 + (dy > 0 ? 34 : -26);
        const gullyY = Math.min(h * 0.63, y0 + 90 + (i % 5) * 24);
        ctx.fillStyle = dy > 0 ? 'rgba(15, 23, 42, 0.28)' : 'rgba(255, 224, 182, 0.18)';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(gullyX, gullyY);
        ctx.lineTo(x0 + 18, gullyY);
        ctx.closePath();
        ctx.fill();

        if (y0 < snowThreshold) {
          ctx.fillStyle = dy < 0 ? 'rgba(254, 243, 226, 0.78)' : 'rgba(203, 213, 225, 0.56)';
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + 20, y0 + 28);
          ctx.lineTo(x0 - 16, y0 + 34);
          ctx.closePath();
          ctx.fill();
        }
      }
    };

    // Far misty peaks, mid granite peaks, foreground alpine ridge
    drawAlpineRange(490, 195, 2.7, 0.4, '#6b8299', '#384c66', 320, '#8d8d8d');

    // Atmospheric valley mist between far and mid mountain ranges
    const mist1 = ctx.createLinearGradient(0, 410, 0, 560);
    mist1.addColorStop(0, 'rgba(243, 206, 170, 0)');
    mist1.addColorStop(0.5, 'rgba(243, 214, 184, 0.34)');
    mist1.addColorStop(1, 'rgba(186, 204, 222, 0.08)');
    ctx.fillStyle = mist1;
    ctx.fillRect(0, 410, w, 150);

    drawAlpineRange(555, 170, 3.3, 2.1, '#4b5c6f', '#243242', 405, '#a2a2a2');
    drawAlpineRange(625, 125, 4.1, 4.4, '#36414b', '#1b262e', 515, '#b8b8b8');

    // 2. Alpine Lake Reflection (bottom 38% of frame)
    const waterTop = Math.round(h * 0.62);
    const waterGrad = ctx.createLinearGradient(0, waterTop, 0, h);
    waterGrad.addColorStop(0, '#3a5875');
    waterGrad.addColorStop(0.32, '#243d57');
    waterGrad.addColorStop(0.72, '#132438');
    waterGrad.addColorStop(1, '#0b1420');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterTop, w, h - waterTop);

    // Inverted mountain reflections + warm golden solar shimmer path on lake
    ctx.fillStyle = 'rgba(22, 34, 48, 0.42)';
    for (let x = 0; x < w; x += 28) {
      const refH = 75 + Math.sin(x * 0.012) * 55 + Math.cos(x * 0.025) * 30;
      ctx.beginPath();
      ctx.moveTo(x, waterTop);
      ctx.lineTo(x + 14, waterTop + refH);
      ctx.lineTo(x + 28, waterTop);
      ctx.closePath();
      ctx.fill();
    }

    for (let i = 0; i < 42; i++) {
      const ry = waterTop + 10 + i * 9.5;
      const spread = 180 - i * 2.2;
      const offset = Math.sin(i * 1.9) * 18;
      const alpha = Math.max(0.06, 0.56 - i * 0.011);
      ctx.fillStyle = `rgba(253, 214, 146, ${alpha})`;
      ctx.fillRect(sunX - spread * 0.5 + offset, ry, spread * (0.45 + rand() * 0.55), 3.2);
    }
    // Crisp horizontal ripple micro-highlights across entire lake
    for (let i = 0; i < 340; i++) {
      const rx = rand() * w;
      const ry = waterTop + 8 + rand() * (h - waterTop - 16);
      const rw = 14 + rand() * 48;
      ctx.fillStyle = `rgba(186, 214, 238, ${0.05 + rand() * 0.1})`;
      ctx.fillRect(rx, ry, rw, 1.8);
    }

    // 3. Detailed Layered Shoreline Pine Forest & Lakeside Granite Boulders
    const shoreY = waterTop + 6;
    for (let x = 10; x < w - 10; x += 14) {
      const treeH = 26 + ((x * 29) % 48) + Math.sin(x * 0.03) * 14;
      const tierCount = 3;
      for (let t = 0; t < tierCount; t++) {
        const ty = shoreY - (t * treeH) / 3.4;
        const tw = 11 - t * 2.2;
        const th = treeH * 0.48;
        ctx.fillStyle = t === 0 ? '#12261c' : t === 1 ? '#183326' : '#204231';
        ctx.beginPath();
        ctx.moveTo(x - tw, ty);
        ctx.lineTo(x, ty - th);
        ctx.lineTo(x + tw, ty);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Historic Stone Arch Bridge spanning the lower-left cove
    ctx.fillStyle = '#4a4e54';
    ctx.fillRect(60, shoreY - 34, 440, 38);
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(58, shoreY - 38, 444, 7);
    ctx.fillStyle = '#182b3e';
    for (const ax of [165, 290, 415]) {
      ctx.beginPath();
      ctx.arc(ax, shoreY + 4, 34, Math.PI, 0);
      ctx.fill();
    }

    // 4. Historic Lakeside Observatory Pavilion (Upper-Right Region Under Inspection)
    // Crisp stone base & twin arched gallery + anomalous AI-spliced futuristic dome/spire!
    const obsX = 1135;
    const obsBaseY = shoreY - 10;
    // Stone terrace & columns
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(obsX - 130, obsBaseY - 72, 260, 74);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(obsX - 142, obsBaseY - 18, 284, 22);
    for (let c = -3; c <= 3; c++) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(obsX + c * 34 - 5, obsBaseY - 68, 10, 50);
    }
    // Warm lit arched windows
    ctx.fillStyle = '#f59e0b';
    for (let c = -2; c <= 2; c++) {
      ctx.beginPath();
      ctx.arc(obsX + c * 34 + 17, obsBaseY - 46, 8, Math.PI, 0);
      ctx.fillRect(obsX + c * 34 + 9, obsBaseY - 46, 16, 22);
      ctx.fill();
    }
    // Anomalous AI-synthesized crystalline spire & floating ring above observatory (the tampered artifact!)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(obsX, obsBaseY - 74, 76, Math.PI, 0);
    ctx.fill();
    const anomGrad = ctx.createLinearGradient(obsX - 40, obsBaseY - 260, obsX + 40, obsBaseY - 80);
    anomGrad.addColorStop(0, '#f43f5e');
    anomGrad.addColorStop(0.5, '#fb923c');
    anomGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = anomGrad;
    ctx.beginPath();
    ctx.moveTo(obsX, obsBaseY - 270);
    ctx.lineTo(obsX + 36, obsBaseY - 126);
    ctx.lineTo(obsX, obsBaseY - 96);
    ctx.lineTo(obsX - 36, obsBaseY - 126);
    ctx.closePath();
    ctx.fill();

    // Lake reflection of the observatory & warm window glow
    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
    for (let r = 0; r < 14; r++) {
      ctx.fillRect(obsX - 75 + (r % 3) * 10, shoreY + 12 + r * 11, 140 - r * 4, 3);
    }

    // Subtle photographic film grain & optical lens vignette
    for (let i = 0; i < 14000; i++) {
      const gx = rand() * w;
      const gy = rand() * h;
      const v = rand() > 0.5 ? 245 : 22;
      ctx.fillStyle = `rgba(${v},${v},${v},0.045)`;
      ctx.fillRect(gx, gy, 2, 2);
    }
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,10,18,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 5. Fine Forensic 16x12 Frequency Grid + Translucent Localized AI Heatmap (No Obscuring Blocks!)
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
    ctx.lineWidth = 1.5;
    const cols = 16;
    const rows = 12;
    const cellW = w / cols;
    const cellH = h / rows;
    for (let ci = 1; ci < cols; ci++) {
      ctx.beginPath();
      ctx.moveTo(ci * cellW, 0);
      ctx.lineTo(ci * cellW, h);
      ctx.stroke();
    }
    for (let ri = 1; ri < rows; ri++) {
      ctx.beginPath();
      ctx.moveTo(0, ri * cellH);
      ctx.lineTo(w, ri * cellH);
      ctx.stroke();
    }

    // Tightly localized Grad-CAM PRNU anomaly heatmap over the upper-right spliced spire
    const rx = cellW * 9.8;
    const ry = cellH * 1.8;
    const rw = cellW * 4.2;
    const rh = cellH * 4.4;
    const cxH = rx + rw * 0.5;
    const cyH = ry + rh * 0.5;

    const heat = ctx.createRadialGradient(cxH, cyH, 24, cxH, cyH, rw * 0.62);
    heat.addColorStop(0, 'rgba(239, 68, 68, 0.44)');
    heat.addColorStop(0.5, 'rgba(245, 158, 11, 0.28)');
    heat.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = heat;
    ctx.fillRect(rx - 20, ry - 20, rw + 40, rh + 40);

    // Sub-pixel forensic contour rings & dashed detection brackets
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cxH, cyH, rw * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp HUD pill badges
    ctx.fillStyle = 'rgba(10, 18, 32, 0.84)';
    ctx.fillRect(28, 28, 430, 56);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 430, 56);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 25px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ORIGINLAYER · DCT + PRNU SCAN', 46, 56);

    ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
    ctx.fillRect(rx + 18, ry + rh - 52, rw - 36, 42);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 18, ry + rh - 52, rw - 36, 42);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AI SPLICE DETECTED · 98.4%', cxH, ry + rh - 31);

    bCtx.strokeStyle = '#d4d4d4';
    bCtx.lineWidth = 5;
    bCtx.strokeRect(rx, ry, rw, rh);

    getCachedTexture('originlayer-forensic-photo-plate-v3-bump', () => {
      const bt = new THREE.CanvasTexture(bc);
      bt.anisotropy = 8;
      bt.needsUpdate = true;
      return bt;
    });

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const bumpTex = getCachedTexture('originlayer-forensic-photo-plate-v3-bump', () => {
    const [bc, bCtx] = makeCanvas(w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);
    const bt = new THREE.CanvasTexture(bc);
    bt.anisotropy = 8;
    bt.needsUpdate = true;
    return bt;
  });

  return getCachedMaterial(textures, 'originlayer-forensic-photo-plate-v3-mat', () =>
    new THREE.MeshStandardMaterial({
      map: colorTex,
      bumpMap: bumpTex,
      bumpScale: 0.022,
      roughness: 0.36,
      metalness: 0.08,
    }),
  );
}

/**
 * Generates an engraved DSLR Prime Lens Barrel markings texture
 * (focus distance scale in meters/feet, depth-of-field marks, and red index ticks).
 */
function createLensBarrelTelemetryMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const w = 1024;
  const h = 256;
  const tex = getCachedTexture('originlayer-lens-telemetry-ring-v1', () => {
    const [c, ctx] = makeCanvas(w, h);
    ctx.fillStyle = '#1e242d';
    ctx.fillRect(0, 0, w, h);

    // Brushed metallic grooves
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, w, 1);
    }

    // Subtle top/bottom anodized trim borders
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 10, w, 6);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, h - 14, w, 5);

    // Distance scale ticks & crisp markings around circumference
    const marks = ['0.85m', '1.0', '1.2', '1.5', '2.0', '3.0', '5.0', '10', '∞', 'AUTO', 'PRNU', '85mm 1:1.4'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 48; i++) {
      const x = (i / 48) * w + 10;
      const major = i % 4 === 0;
      ctx.fillStyle = i % 8 === 0 ? '#f59e0b' : '#e2e8f0';
      ctx.fillRect(x, 128, 3, major ? 28 : 14);
      if (major) {
        const label = marks[(i / 4) % marks.length];
        ctx.font = 'bold 26px monospace';
        ctx.fillStyle = label.includes('85mm') ? '#fbbf24' : '#f8fafc';
        ctx.fillText(label, x, 86);
      }
    }

    // Red bayonet alignment index stripe & text
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(w * 0.485, 178, 32, 46);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('ORIGINLAYER APO-FORENSIC 85mm 1:1.4 ED · Ø86mm', w * 0.25, 206);
    ctx.fillText('AF · MF · 5-AXIS OPTICAL STABILIZER · PRNU READY', w * 0.76, 206);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-lens-telemetry-ring-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.36,
      metalness: 0.42,
    }),
  );
}

/**
 * Generates an engraved circular Mode Dial top plate texture (M / Av / Tv / P / AI / DCT / PRNU).
 */
function createModeDialCapMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const s = 512;
  const tex = getCachedTexture('originlayer-camera-mode-dial-v1', () => {
    const [c, ctx] = makeCanvas(s, s);
    const cx = s / 2;
    const cy = s / 2;

    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, s * 0.5);
    grad.addColorStop(0, '#333b48');
    grad.addColorStop(0.75, '#1e242c');
    grad.addColorStop(1, '#475569');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.19, 0, Math.PI * 2);
    ctx.stroke();

    const modes = ['M', 'Av', 'Tv', 'P', 'AI', 'DCT', 'PRNU', 'RAW'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    modes.forEach((m, i) => {
      const a = (i / modes.length) * Math.PI * 2 - Math.PI / 2;
      const rx = cx + Math.cos(a) * 165;
      const ry = cy + Math.sin(a) * 165;
      ctx.font = m.length > 2 ? 'bold 30px monospace' : 'bold 38px sans-serif';
      ctx.fillStyle = m === 'AI' || m === 'PRNU' ? '#fbbf24' : '#f8fafc';
      ctx.fillText(m, rx, ry);
    });

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-camera-mode-dial-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.48,
    }),
  );
}

/**
 * Generates the top-right DSLR monochrome OLED shoulder status display texture.
 */
function createTopOledStatusMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const w = 512;
  const h = 256;
  const tex = getCachedTexture('originlayer-camera-top-oled-v1', () => {
    const [c, ctx] = makeCanvas(w, h);
    ctx.fillStyle = '#09131f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('1/500   F1.4', 32, 68);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('ISO 100 · RAW16', 32, 134);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('PRNU LOCK · [9984]', 32, 198);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-camera-top-oled-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.2,
      metalness: 0.08,
    }),
  );
}

/**
 * Generates the engraved front ORIGINLAYER pentaprism nameplate texture.
 */
function createPrismBrandBadgeMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const w = 512;
  const h = 128;
  const tex = getCachedTexture('originlayer-prism-badge-v1', () => {
    const [c, ctx] = makeCanvas(w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#333b46');
    g.addColorStop(0.5, '#1e2530');
    g.addColorStop(1, '#141920');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#dcb45c';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 52px "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ORIGINLAYER', w / 2, h / 2);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-prism-badge-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.45,
    }),
  );
}

/**
 * Generates the engraved brass front optic ring around the front lens element.
 */
function createLensFrontBezelRingMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const s = 512;
  const tex = getCachedTexture('originlayer-lens-front-ring-v1', () => {
    const [c, ctx] = makeCanvas(s, s);
    const cx = s / 2;
    const cy = s / 2;

    ctx.fillStyle = '#191e26';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.37, 0, Math.PI * 2);
    ctx.stroke();

    const text = 'ORIGINLAYER APO-FORENSIC 85mm 1:1.4 ED · Ø86mm · ';
    ctx.font = 'bold 21px monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const r = s * 0.415;
    for (let i = 0; i < text.length; i++) {
      const a = (i / text.length) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-lens-front-ring-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.32,
      metalness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
}

/**
 * Generates the rear DSLR Camera Live Forensic Telemetry LCD screen texture.
 */
function createCameraRearLcdMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const w = 768;
  const h = 512;
  const tex = getCachedTexture('originlayer-camera-lcd-screen-v2', () => {
    const [c, ctx] = makeCanvas(w, h);
    ctx.fillStyle = '#07111e';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    // Header bar
    ctx.fillStyle = '#0f2744';
    ctx.fillRect(16, 16, w - 32, 62);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 25px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ORIGINLAYER · FORENSIC RAW', 36, 47);
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'right';
    ctx.fillText('ISO 100 · f/1.4 · 1/500', w - 36, 47);

    // Left waveform/DCT spectrum bars + histogram curve
    for (let i = 0; i < 18; i++) {
      const bx = 42 + i * 22;
      const bh = 62 + Math.sin(i * 0.65) * 45 + (i > 11 ? 64 : 0);
      ctx.fillStyle = i > 11 ? '#ef4444' : '#0ea5e9';
      ctx.fillRect(bx, 372 - bh, 14, bh);
    }

    // Right source attribution readout
    ctx.fillStyle = '#112238';
    ctx.fillRect(462, 108, 270, 265);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(462, 108, 270, 265);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ATTRIBUTION CONFIDENCE', 597, 148);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 54px monospace';
    ctx.fillText('98.4%', 597, 214);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('LOCALIZED: [+X, +Y]', 597, 278);
    ctx.fillStyle = '#5eead4';
    ctx.fillText('PRNU TRACE LOCKED', 597, 326);

    // Footer status bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 420, w - 32, 68);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('PATENT IN202641117426 · DET · LOC · SOURCE ATTR', w / 2, 454);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-camera-lcd-screen-v2-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.34,
      roughness: 0.2,
      metalness: 0.08,
    }),
  );
}

/**
 * Generates a live-updating B-SAFE.AI Secured Breath Sensor Array diagnostic OLED display
 * embedded on the front and rear faces of the analyzer stanchion.
 */
function createLiveBsafeDiagnosticScreen(
  textures: ProceduralTextureSet,
): { material: THREE.MeshStandardMaterial; update: (elapsed: number) => void } {
  const w = 768;
  const h = 512;

  const drawFrame = (ctx: CanvasRenderingContext2D, elapsed: number): void => {
    ctx.fillStyle = '#05121b';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Header bar
    ctx.fillStyle = '#092634';
    ctx.fillRect(14, 14, w - 28, 62);
    ctx.fillStyle = '#2dd4bf';
    ctx.font = 'bold 25px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('B-SAFE.AI · BREATH ARRAY', 30, 45);

    const livePulse = 0.55 + 0.45 * Math.sin(elapsed * 4.5);
    ctx.fillStyle = `rgba(52, 211, 153, ${livePulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(468, 45, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('LIVE', 484, 45);

    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('AES-256', w - 28, 45);

    // Left 6-Channel Live Fluctuating VOC Biomarker Spectrum Bars
    const biomarkers: ReadonlyArray<readonly [string, number, number, string]> = [
      ['ACE', 0.78, 1.3, '#f59e0b'],
      ['ISO', 0.64, 1.7, '#2dd4bf'],
      ['NO ', 0.86, 1.1, '#38bdf8'],
      ['CO ', 0.46, 2.1, '#34d399'],
      ['NH3', 0.71, 1.5, '#a78bfa'],
      ['ETH', 0.39, 2.4, '#fb7185'],
    ];
    ctx.font = 'bold 19px monospace';
    biomarkers.forEach(([label, base, freq, hex], idx) => {
      const y = 96 + idx * 38;
      const breathWave = 0.5 - 0.5 * Math.cos(elapsed * 1.45);
      const level = Math.min(
        0.96,
        Math.max(
          0.18,
          base + Math.sin(elapsed * freq + idx * 1.1) * 0.11 + breathWave * 0.09,
        ),
      );
      const ppm = (level * 48.5).toFixed(1);

      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'left';
      ctx.fillText(label, 28, y + 12);

      ctx.fillStyle = '#122938';
      ctx.fillRect(82, y, 252, 22);
      ctx.fillStyle = hex;
      ctx.fillRect(82, y, Math.round(252 * level), 22);

      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(`${ppm}`, 402, y + 12);
      ctx.font = 'bold 19px monospace';
    });

    // Bottom-Left Live Scrolling Breath Airflow Oscilloscope
    ctx.fillStyle = '#071b27';
    ctx.fillRect(28, 330, 376, 74);
    ctx.strokeStyle = '#164e63';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 330, 376, 74);

    ctx.strokeStyle = 'rgba(45, 212, 191, 0.18)';
    ctx.beginPath();
    ctx.moveTo(28, 367);
    ctx.lineTo(404, 367);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let sx = 0; sx <= 372; sx += 6) {
      const phase = sx * 0.055 - elapsed * 4.2;
      const envAmp = 0.55 + 0.45 * Math.sin(elapsed * 1.45 - sx * 0.01);
      const sy = 367 + Math.sin(phase) * 18 * envAmp + Math.sin(phase * 2.3) * 6;
      if (sx === 0) ctx.moveTo(30 + sx, sy);
      else ctx.lineTo(30 + sx, sy);
    }
    ctx.stroke();

    // Right Generative AI Diagnosis Panel with Live Telemetry Counter
    ctx.fillStyle = '#0a202e';
    ctx.fillRect(426, 94, 312, 310);
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 2;
    ctx.strokeRect(426, 94, 312, 310);

    const sampleNum = 412 + Math.floor(elapsed / 4.3);
    const conf = (99.1 + Math.sin(elapsed * 0.9) * 0.4).toFixed(1);
    const phaseIdx = Math.floor(elapsed / 2.15) % 3;
    const phaseText =
      phaseIdx === 0
        ? 'EXHALE CAPTURE'
        : phaseIdx === 1
          ? 'VOC TOKENIZED'
          : 'GEN-AI VERIFIED';

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('GEN-AI DIAGNOSIS', 582, 132);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 56px monospace';
    ctx.fillText(`${conf}%`, 582, 202);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(phaseText, 582, 266);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`SAMPLE #0${sampleNum}`, 582, 314);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('ZERO-TRUST ENCLAVE', 582, 360);

    // Footer status bar
    ctx.fillStyle = '#102232';
    ctx.fillRect(14, 420, w - 28, 72);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PATENT IN202641010439 · 6-CELL MOX + GEN-AI', w / 2, 456);
  };

  const tex = getCachedTexture('bsafe-live-oled-screen-v3', () => {
    const [c, ctx] = makeCanvas(w, h);
    drawFrame(ctx, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    t.userData.liveCtx = ctx;
    return t;
  });

  const material = getCachedMaterial(textures, 'bsafe-live-oled-screen-v3-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.2,
      metalness: 0.08,
    }),
  );

  let lastTick = -1;
  const update = (elapsed: number) => {
    const tick = Math.floor(elapsed * 6);
    if (tick === lastTick) return;
    lastTick = tick;
    const ctx = tex.userData.liveCtx as CanvasRenderingContext2D | undefined;
    if (!ctx) return;
    drawFrame(ctx, elapsed);
    tex.needsUpdate = true;
  };

  return { material, update };
}

function createPatentStatueMaterials(textures: ProceduralTextureSet) {
  const stoneBumpTex = getCachedTexture('patent-statue-stone-bump-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(7402);
    ctx.fillStyle = '#828282';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7200; i++) {
      const v = Math.floor(100 + rand() * 60);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  });

  // Pebbled real DSLR camera leatherette color & bump maps
  const leatheretteColorTex = getCachedTexture('patent-camera-leatherette-color-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const [bc, bCtx] = makeCanvas(512, 512);
    const rand = mulberry32(9901);

    ctx.fillStyle = '#2d3440';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#606060';
    bCtx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 8) {
      for (let x = 0; x < 512; x += 8) {
        const ox = ((y / 8) % 2) * 4;
        const px = (x + ox + (rand() - 0.5) * 2) % 512;
        const py = (y + (rand() - 0.5) * 2) % 512;
        const r = 2.6 + rand() * 1.4;
        const shade = Math.floor(54 + rand() * 26);
        ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 9})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        const bVal = Math.floor(165 + rand() * 60);
        bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
        bCtx.beginPath();
        bCtx.arc(px, py, r, 0, Math.PI * 2);
        bCtx.fill();
      }
    }

    getCachedTexture('patent-camera-leatherette-bump-v1', () => {
      const bt = new THREE.CanvasTexture(bc);
      bt.wrapS = THREE.RepeatWrapping;
      bt.wrapT = THREE.RepeatWrapping;
      bt.repeat.set(3, 3);
      bt.needsUpdate = true;
      return bt;
    });

    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const leatheretteBumpTex = getCachedTexture('patent-camera-leatherette-bump-v1', () => {
    const [bc, bCtx] = makeCanvas(512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);
    const bt = new THREE.CanvasTexture(bc);
    bt.wrapS = THREE.RepeatWrapping;
    bt.wrapT = THREE.RepeatWrapping;
    bt.needsUpdate = true;
    return bt;
  });

  const lightGraniteTex = getCachedTexture('patent-statue-light-granite-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintChiselledGranite(ctx, 512, 512, 7401, false);
    ctx.fillStyle = 'rgba(54, 58, 64, 0.44)';
    ctx.fillRect(0, 254, 512, 4);
    ctx.fillRect(254, 0, 4, 254);
    ctx.fillRect(126, 258, 4, 254);
    ctx.fillRect(382, 258, 4, 254);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const darkGraniteTex = getCachedTexture('patent-statue-dark-granite-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintChiselledGranite(ctx, 512, 512, 7403, true);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  // Seamless fine museum limestone/Carrara marble & frosted alabaster wind-stone (zero zebra stripes)
  const carraraMarbleTex = getCachedTexture('patent-statue-carrara-marble-v3', () => {
    const size = 512;
    const [c, ctx] = makeCanvas(size, size);
    const rand = mulberry32(8839);
    const img = ctx.createImageData(size, size);
    const d = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * Math.PI * 2;
        const v = (y / size) * Math.PI * 2;
        const cloud =
          Math.sin(u * 2 + Math.cos(v * 2) * 0.9) * 3.5 +
          Math.cos(v * 3 - Math.sin(u * 2) * 0.7) * 2.5;
        const faintVein = Math.pow(
          Math.max(0, 1 - Math.abs(Math.sin(u + v * 2 + cloud * 0.08))),
          7.0,
        );
        const fineGrain = (rand() - 0.5) * 4.5;

        const baseR = 232 - faintVein * 14 + cloud + fineGrain;
        const baseG = 230 - faintVein * 14 + cloud + fineGrain;
        const baseB = 226 - faintVein * 13 + cloud + fineGrain;

        const idx = (y * size + x) * 4;
        d[idx] = Math.max(0, Math.min(255, baseR));
        d[idx + 1] = Math.max(0, Math.min(255, baseG));
        d[idx + 2] = Math.max(0, Math.min(255, baseB));
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const carraraMarbleMat = getCachedMaterial(textures, 'patent-carrara-marble-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      map: carraraMarbleTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.005,
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.52,
    }),
  );

  const sculptedMarbleMat = getCachedMaterial(textures, 'patent-sculpted-marble-vertex-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      map: carraraMarbleTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.004,
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.5,
      vertexColors: true,
    }),
  );

  const sculptedHairStoneMat = getCachedMaterial(textures, 'patent-sculpted-hair-stone-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x3b424d,
      bumpMap: stoneBumpTex,
      bumpScale: 0.01,
      roughness: 0.62,
      metalness: 0.06,
      clearcoat: 0.06,
      clearcoatRoughness: 0.65,
      vertexColors: true,
    }),
  );

  const sculptedWindStoneMat = getCachedMaterial(textures, 'patent-sculpted-wind-stone-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      map: carraraMarbleTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.004,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.32,
      clearcoatRoughness: 0.32,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.08,
      vertexColors: true,
    }),
  );

  const lightGraniteMat = getCachedMaterial(textures, 'patent-light-granite-mat', () =>
    new THREE.MeshStandardMaterial({
      map: lightGraniteTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.025,
      roughness: 0.78,
      metalness: 0.07,
    }),
  );

  const darkGraniteMat = getCachedMaterial(textures, 'patent-dark-granite-mat', () =>
    new THREE.MeshStandardMaterial({
      map: darkGraniteTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.028,
      roughness: 0.72,
      metalness: 0.1,
    }),
  );

  const matteBasaltGripMat = getCachedMaterial(textures, 'patent-basalt-leatherette-grip-mat', () =>
    new THREE.MeshStandardMaterial({
      map: leatheretteColorTex,
      bumpMap: leatheretteBumpTex,
      bumpScale: 0.042,
      roughness: 0.68,
      metalness: 0.08,
    }),
  );

  const satinBrassMat = getCachedMaterial(textures, 'patent-satin-champagne-brass-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      bumpMap: stoneBumpTex,
      bumpScale: 0.006,
      roughness: 0.34,
      metalness: 0.56,
    }),
  );

  const brushedTitaniumMat = getCachedMaterial(textures, 'patent-brushed-titanium-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd0d7e2,
      bumpMap: stoneBumpTex,
      bumpScale: 0.005,
      roughness: 0.28,
      metalness: 0.62,
    }),
  );

  const darkChamberMat = getCachedMaterial(textures, 'patent-optical-dark-chamber-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x0b0e14,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );

  const makeMineralStoneMat = (key: string, hex: number, emissiveIntensity = 0) =>
    getCachedMaterial(textures, key, () =>
      new THREE.MeshStandardMaterial({
        color: hex,
        bumpMap: stoneBumpTex,
        bumpScale: 0.014,
        roughness: 0.44,
        metalness: 0.16,
        emissive: emissiveIntensity > 0 ? hex : 0x000000,
        emissiveIntensity,
      }),
    );

  const jadeStoneMat = makeMineralStoneMat('patent-jade-stone-mat', 0x0d9488);
  const cyanStoneMat = makeMineralStoneMat('patent-cyan-stone-mat', 0x009cb3);
  const amberStoneMat = makeMineralStoneMat('patent-amber-stone-mat', 0xe88816);
  const cobaltStoneMat = makeMineralStoneMat('patent-cobalt-stone-mat', 0x0b4a8c);
  const slateBlueStoneMat = makeMineralStoneMat('patent-slateblue-stone-mat', 0x3b6e8c);
  const crimsonStoneMat = makeMineralStoneMat('patent-crimson-stone-mat', 0xdc2626, 0.14);
  const violetCrystalMat = makeMineralStoneMat('patent-violet-crystal-mat', 0x7c3aed, 0.22);
  const cyanCrystalMat = makeMineralStoneMat('patent-cyan-crystal-mat', 0x0ea5e9, 0.22);

  const lensGlassMat = getCachedMaterial(textures, 'patent-optical-lens-glass-mat', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xe6f8ff,
      roughness: 0.04,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.54,
      depthWrite: false,
    }),
  );

  const innerOpticGlassMat = getCachedMaterial(textures, 'patent-inner-emerald-optic-mat', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      roughness: 0.05,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.66,
      depthWrite: false,
    }),
  );

  const cameraObjectiveGlassMat = getCachedMaterial(textures, 'patent-camera-objective-glass-mat', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.04,
      metalness: 0.14,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      ior: 1.62,
      depthWrite: false,
    }),
  );

  const heatmapOverlayGlassMat = getCachedMaterial(textures, 'patent-heatmap-tile-glass-mat', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0xef4444,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.26,
      clearcoat: 0.85,
      depthWrite: false,
    }),
  );

  return {
    carraraMarbleMat,
    sculptedMarbleMat,
    sculptedHairStoneMat,
    sculptedWindStoneMat,
    lightGraniteMat,
    darkGraniteMat,
    matteBasaltGripMat,
    satinBrassMat,
    brushedTitaniumMat,
    darkChamberMat,
    jadeStoneMat,
    cyanStoneMat,
    amberStoneMat,
    cobaltStoneMat,
    slateBlueStoneMat,
    crimsonStoneMat,
    violetCrystalMat,
    cyanCrystalMat,
    lensGlassMat,
    innerOpticGlassMat,
    cameraObjectiveGlassMat,
    heatmapOverlayGlassMat,
  };
}

function addBeveledExtrusionWithCore(
  parent: THREE.Group,
  shape: THREE.Shape,
  coreDepth: number,
  faceDepth: number,
  darkStoneMat: THREE.Material,
  faceMat: THREE.Material,
  zOffset = 0,
): void {
  const coreGeo = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 24,
  });
  const coreMesh = new THREE.Mesh(coreGeo, darkStoneMat);
  coreMesh.position.z = zOffset - coreDepth * 0.5;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;

  const faceGeo = new THREE.ExtrudeGeometry(shape, {
    depth: faceDepth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 24,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = zOffset - faceDepth * 0.5;
  faceMesh.castShadow = true;
  faceMesh.receiveShadow = true;

  parent.add(coreMesh, faceMesh);
}

/**
 * Shared architectural granite terrace apron, landscaped floral bed,
 * 2-step memorial pedestal with carved plaques, turned brass urns,
 * and ground uplights (matching KMC Stone Statue craftsmanship).
 */
function buildPatentPedestalBase(
  root: THREE.Group,
  mats: PortfolioCampusMaterials,
  pMats: ReturnType<typeof createPatentStatueMaterials>,
  frontPlaqueMat: THREE.MeshStandardMaterial,
  rearPlaqueMat: THREE.MeshStandardMaterial,
  seed: number,
  flowerCycle: ReadonlyArray<'marigold' | 'hibiscus'>,
  pedHeight = 0.94,
): number {
  const outerApron = new THREE.Mesh(
    new THREE.BoxGeometry(5.55, 0.16, 4.05),
    pMats.lightGraniteMat,
  );
  outerApron.position.set(0, 0.08, 0.08);
  outerApron.castShadow = true;
  outerApron.receiveShadow = true;
  root.add(outerApron);

  const turfBed = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.14, 3.6),
    mats.quadLawnMat,
  );
  turfBed.position.set(0, 0.19, 0.08);
  turfBed.receiveShadow = true;
  root.add(turfBed);

  const shrubPositions: Array<[number, number]> = [
    [-2.14, 1.44],
    [-1.62, 1.54],
    [1.62, 1.54],
    [2.14, 1.44],
    [-2.22, -1.16],
    [2.22, -1.16],
  ];
  shrubPositions.forEach(([sx, sz], idx) => {
    addGroundedLeafyShrub(root, sx, 0.255, sz, 0.54, mats.botanical, seed + idx * 37, {
      withMulchMound: true,
      withRocks: false,
      withBorderFerns: true,
      flowerKind: flowerCycle[idx % flowerCycle.length],
      flowerCount: 5,
      cardCount: 16,
    });
  });

  const stepOne = new THREE.Mesh(
    new THREE.BoxGeometry(4.06, 0.38, 1.86),
    pMats.darkGraniteMat,
  );
  stepOne.position.set(0, 0.35, -0.05);
  stepOne.castShadow = true;
  stepOne.receiveShadow = true;

  const stepCornice = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.09, 1.98),
    pMats.lightGraniteMat,
  );
  stepCornice.position.set(0, 0.585, -0.05);
  stepCornice.castShadow = true;
  root.add(stepOne, stepCornice);

  const pedW = 3.42;
  const pedH = pedHeight;
  const pedD = 1.44;
  const upperPed = new THREE.Mesh(
    new THREE.BoxGeometry(pedW, pedH, pedD),
    pMats.lightGraniteMat,
  );
  upperPed.position.set(0, 0.63 + pedH * 0.5, -0.05);
  upperPed.castShadow = true;
  upperPed.receiveShadow = true;

  // Vertical corner granite pilasters slightly proud on X and Z (no coplanar Z-fighting)
  for (const px of [-pedW * 0.5 + 0.06, pedW * 0.5 - 0.06]) {
    for (const pz of [-pedD * 0.5 + 0.04, pedD * 0.5 - 0.04]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, pedH - 0.04, 0.14),
        pMats.darkGraniteMat,
      );
      pilaster.position.set(px, 0.63 + pedH * 0.5, -0.05 + pz);
      pilaster.castShadow = true;
      root.add(pilaster);
    }
  }

  const pedCap = new THREE.Mesh(
    new THREE.BoxGeometry(pedW + 0.18, 0.12, pedD + 0.18),
    pMats.darkGraniteMat,
  );
  pedCap.position.set(0, 0.63 + pedH + 0.06, -0.05);
  pedCap.castShadow = true;
  root.add(upperPed, pedCap);

  const frontPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, pedH * 0.84),
    frontPlaqueMat,
  );
  frontPlaque.position.set(0, 0.63 + pedH * 0.5, -0.05 + pedD * 0.5 + 0.015);
  frontPlaque.receiveShadow = true;

  const rearPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.58, pedH * 0.74),
    rearPlaqueMat,
  );
  rearPlaque.position.set(0, 0.63 + pedH * 0.5, -0.05 - pedD * 0.5 - 0.015);
  rearPlaque.rotation.y = Math.PI;
  root.add(frontPlaque, rearPlaque);

  const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.032, 8);
  boltGeo.rotateX(Math.PI / 2);
  for (const bx of [-1.4, 1.4]) {
    for (const by of [
      0.63 + pedH * 0.5 - pedH * 0.36,
      0.63 + pedH * 0.5 + pedH * 0.36,
    ]) {
      const fBolt = new THREE.Mesh(boltGeo, mats.brassMat);
      fBolt.position.set(bx, by, -0.05 + pedD * 0.5 + 0.018);
      root.add(fBolt);
    }
  }

  const urnProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.12, 0.04),
    new THREE.Vector2(0.06, 0.08),
    new THREE.Vector2(0.15, 0.18),
    new THREE.Vector2(0.19, 0.24),
    new THREE.Vector2(0.16, 0.25),
    new THREE.Vector2(0.09, 0.18),
    new THREE.Vector2(0.0, 0.16),
  ];
  const urnGeo = new THREE.LatheGeometry(urnProfile, 16);

  for (const bx of [-2.0, 2.0]) {
    const bolster = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.66, 1.12),
      pMats.lightGraniteMat,
    );
    bolster.position.set(bx, 0.63 + 0.33, -0.05);
    bolster.castShadow = true;
    const bCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.09, 1.18),
      pMats.darkGraniteMat,
    );
    bCap.position.set(bx, 0.63 + 0.705, -0.05);
    const urn = new THREE.Mesh(urnGeo, mats.brassMat);
    urn.position.set(bx, 0.63 + 0.75, -0.05);
    urn.castShadow = true;
    root.add(bolster, bCap, urn);
  }

  for (const ux of [-1.32, 1.32]) {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.105, 0.21, 10),
      pMats.darkGraniteMat,
    );
    can.position.set(ux, 0.32, 1.34);
    can.rotation.x = -0.35;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), mats.warmLampMat);
    lens.position.set(ux, 0.415, 1.3);
    lens.rotation.x = -Math.PI / 2 - 0.35;
    root.add(can, lens);
  }

  const saddleBaseY = 0.63 + pedH + 0.12;
  const saddle = new THREE.Mesh(
    new THREE.BoxGeometry(3.16, 0.18, 1.1),
    pMats.darkGraniteMat,
  );
  saddle.position.set(0, saddleBaseY + 0.09, -0.05);
  saddle.castShadow = true;
  saddle.receiveShadow = true;
  root.add(saddle);

  const saddleMolding = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 0.06, 0.96),
    pMats.lightGraniteMat,
  );
  saddleMolding.position.set(0, saddleBaseY + 0.21, -0.05);
  saddleMolding.castShadow = true;
  root.add(saddleMolding);

  return saddleBaseY + 0.24;
}

export interface PatentStatueBuildResult {
  root: THREE.Group;
  animatedNodes: THREE.Object3D[];
}

/**
 * PATENT I STONE STATUE MONUMENT (SW Quad, -14.5, +15.5):
 * B-SAFE.AI — Secured Breath Sensor Array Framework for Non-Invasive Disease Diagnosis Using Generative AI
 * Indian Patent Application No. 202641010439
 *
 * Composition:
 *  - Left: Sculpted 3D Classical Marble/Granite Human Profile Bust exhaling breath forward (+X)
 *  - Center: Sweeping multi-strand curling breath vapor plumes (cyan/amber/jade) with vortex rings & VOC biomarkers
 *  - Right: Flared Brushed-Titanium Intake Funnel -> Secured 6-Channel Breath Sensor Array Analyzer
 *           with cryptographic padlock shield & Front/Rear live OLED diagnostic displays
 *  - Crown: Architectural Cryptographic Gateway Arch + Fiber-Optic Conduit -> Animated GenAI Diagnostic Crystal
 */
function gBell(x: number, center: number, sigma: number): number {
  const d = (x - center) / sigma;
  return Math.exp(-(d * d));
}

function gBell2(x: number, y: number, cx: number, cy: number, sx: number, sy: number): number {
  const dx = (x - cx) / sx;
  const dy = (y - cy) / sy;
  return Math.exp(-(dx * dx + dy * dy));
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Sagittal-profile-driven 3D sculpted classical-realist speaking head (`🗣️`) facing +X:
 * Clean human profile (rounded occiput, natural forehead, brow, classic straight nose,
 * parted open speaking lips, rounded chin, jawline) + symmetrical 3D eye sockets,
 * almond eyelids, eyeballs, cheekbones, nostrils, and sculpted outer ears.
 */
function sculptSpeakingHeadGeometry(): THREE.BufferGeometry {
  const uSegs = 104;
  const vSegs = 80;
  const vCount = (vSegs + 1) * (uSegs + 1);
  const positions = new Float32Array(vCount * 3);
  const colors = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  const rx = 0.205;
  const ry = 0.245;
  const rz = 0.165;

  let ptr = 0;
  let uvPtr = 0;

  for (let iv = 0; iv <= vSegs; iv++) {
    const vFrac = iv / vSegs;
    const phi = vFrac * Math.PI; // 0 = crown (+Y), PI = base (-Y)
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const lat = Math.PI * 0.5 - phi; // +PI/2 crown .. -PI/2 neck junction

    for (let iu = 0; iu <= uSegs; iu++) {
      const uFrac = iu / uSegs;
      const theta = uFrac * Math.PI * 2; // 0 = +X centerline
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      const lon = Math.atan2(nz, nx);
      const absLon = Math.abs(lon);
      const poleFade = Math.min(1, sinPhi * 4.5);

      // Full human cranium proportions matching `🗣️` profile silhouette
      const jawNarrow =
        1 -
        0.16 *
          smoothstep01(-0.14, -1.02, lat) *
          Math.pow(Math.sin(Math.min(Math.PI * 0.5, absLon * 0.72)), 1.35);
      const occiput = 0.032 * smoothstep01(0.95, 2.2, absLon) * smoothstep01(-0.65, 0.45, lat);
      const lowerFaceProj =
        0.022 * smoothstep01(0.75, 0.0, absLon) * gBell(lat, -0.35, 0.58);

      let disp = 0;
      let ao = 1.0;

      // 1. Balanced forehead plane & superciliary brow arch
      disp += 0.012 * gBell2(absLon, lat, 0.0, 0.24, 0.62, 0.1);
      disp += 0.007 * gBell2(absLon, lat, 0.24, 0.18, 0.2, 0.05);

      // 2. Natural softly recessed orbital eye sockets, eyelids & carved eyeball
      const eyeSocket = gBell2(absLon, lat, 0.34, 0.075, 0.145, 0.095);
      const eyeBall = gBell2(absLon, lat, 0.335, 0.075, 0.078, 0.052);
      const upperLid = gBell2(absLon, lat, 0.335, 0.11, 0.1, 0.018);
      const lowerLid = gBell2(absLon, lat, 0.335, 0.038, 0.09, 0.016);
      const irisShadow = gBell2(absLon, lat, 0.335, 0.075, 0.032, 0.03);
      disp += -0.018 * eyeSocket + 0.015 * eyeBall + 0.007 * upperLid + 0.004 * lowerLid;
      ao -= 0.12 * eyeSocket + 0.1 * irisShadow;

      // 3. Well-proportioned nose (nasion -> smooth straight bridge -> natural rounded tip -> wings)
      const bridgeWidth = Math.exp(-(absLon * absLon) / (0.105 * 0.105));
      const bridgeRamp =
        smoothstep01(0.24, 0.1, lat) *
        smoothstep01(-0.23, -0.14, lat) *
        (0.016 + 0.026 * smoothstep01(0.14, -0.155, lat));
      const nasionDip = -0.006 * gBell2(absLon, lat, 0.0, 0.15, 0.11, 0.048);
      const noseTip = 0.017 * gBell2(absLon, lat, 0.0, -0.155, 0.085, 0.055);
      const alae = 0.012 * gBell2(absLon, lat, 0.095, -0.185, 0.052, 0.036);
      const nostrilRecess = gBell2(absLon, lat, 0.054, -0.215, 0.03, 0.02);
      disp += bridgeRamp * bridgeWidth + nasionDip + noseTip + alae - 0.008 * nostrilRecess;
      ao -= 0.18 * nostrilRecess;

      // 4. Cheekbones & natural jawline contour
      disp += 0.012 * gBell2(absLon, lat, 0.56, -0.09, 0.24, 0.12);
      disp += 0.01 * gBell2(absLon, lat, 0.9, -0.52, 0.24, 0.12);

      // 5. Crisp `🗣️` parted speaking/exhaling lips & firm rounded chin
      const philtrum = -0.005 * gBell2(absLon, lat, 0.0, -0.265, 0.036, 0.04);
      const lipWidth = smoothstep01(0.29, 0.04, absLon);
      const upperLip =
        0.024 * lipWidth * gBell(lat, -0.325, 0.032) * (1 - 0.14 * gBell(absLon, 0, 0.04));
      const mouthOpen = gBell2(absLon, lat, 0.0, -0.39, 0.165, 0.038);
      const lowerLip = 0.023 * lipWidth * gBell(lat, -0.455, 0.034);
      const mentolabial = -0.009 * gBell2(absLon, lat, 0.0, -0.54, 0.17, 0.042);
      const chin = 0.024 * gBell2(absLon, lat, 0.0, -0.68, 0.22, 0.12);
      const underChin = -0.014 * gBell2(absLon, lat, 0.0, -0.92, 0.44, 0.12);

      disp += philtrum + upperLip - 0.024 * mouthOpen + lowerLip + mentolabial + chin + underChin;
      ao -= 0.48 * mouthOpen + 0.07 * mentolabial + 0.09 * Math.max(0, -underChin / 0.014);

      // 6. Sculpted realistic anatomical ears (helix rim, concha hollow, lobe)
      const earBase = gBell2(absLon, lat, 1.5, -0.09, 0.15, 0.2);
      const earRingDist = Math.hypot(absLon - 1.5, lat + 0.085);
      const earHelix =
        gBell(earRingDist, 0.115, 0.048) * smoothstep01(1.26, 1.42, absLon);
      const earConcha = gBell2(absLon, lat, 1.48, -0.09, 0.072, 0.1);
      const earLobe = gBell2(absLon, lat, 1.49, -0.25, 0.07, 0.065);
      disp += 0.013 * earBase + 0.014 * earHelix - 0.014 * earConcha + 0.008 * earLobe;
      ao -= 0.18 * earConcha;

      const radX = rx * jawNarrow + occiput + lowerFaceProj;
      const radZ = rz * jawNarrow;

      positions[ptr] = nx * radX + nx * disp * poleFade;
      positions[ptr + 1] = ny * ry + ny * disp * poleFade * 0.72;
      positions[ptr + 2] = nz * radZ + nz * disp * poleFade;

      const shade = Math.max(0.46, Math.min(1.0, ao));
      colors[ptr] = shade;
      colors[ptr + 1] = shade * 0.99;
      colors[ptr + 2] = shade * 0.98;

      uvs[uvPtr] = uFrac * 2.0;
      uvs[uvPtr + 1] = vFrac * 2.0;

      ptr += 3;
      uvPtr += 2;
    }
  }

  const indices: number[] = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = (iv + 1) * (uSegs + 1) + iu;
      const c = (iv + 1) * (uSegs + 1) + iu + 1;
      const d = iv * (uSegs + 1) + iu + 1;
      if (iv > 0) indices.push(a, d, b);
      if (iv < vSegs - 1) indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth, cleanly fitted dark-granite sculpted hair cap hugging the `🗣️` cranium
 * with natural rounded forehead hairline, ear arches, sideburns, and tapered nape.
 */
function sculptSpeakingHairGeometry(): THREE.BufferGeometry {
  const uSegs = 88;
  const vSegs = 56;
  const vCount = (vSegs + 1) * (uSegs + 1);
  const positions = new Float32Array(vCount * 3);
  const colors = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  const rx = 0.22;
  const ry = 0.258;
  const rz = 0.175;

  let ptr = 0;
  let uvPtr = 0;

  for (let iv = 0; iv <= vSegs; iv++) {
    const vFrac = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const uFrac = iu / uSegs;
      const theta = uFrac * Math.PI * 2;
      const cT = Math.cos(theta);
      const sT = Math.sin(theta);
      const lon = Math.atan2(sT, cT);
      const absLon = Math.abs(lon);

      const earArch = 0.25 * gBell(absLon, 1.48, 0.22);
      const sideburnDip = -0.3 * gBell(absLon, 1.06, 0.16);
      const napeDrop = -0.92 * smoothstep01(1.75, 2.35, absLon);
      const latMin = 0.44 - 0.22 * smoothstep01(0.3, 0.9, absLon) + sideburnDip + earArch + napeDrop;

      const lat = Math.PI * 0.5 - vFrac * (Math.PI * 0.5 - latMin);
      const phi = Math.PI * 0.5 - lat;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);

      const nx = sinPhi * cT;
      const ny = cosPhi;
      const nz = sinPhi * sT;

      const edgeTaper = smoothstep01(1.0, 0.85, vFrac);
      const wave1 = Math.sin(absLon * 7.5 + lat * 11.0 + Math.sin(absLon * 2.5) * 0.9);
      const wave2 = Math.sin(absLon * 15.0 - lat * 9.0) * 0.35;
      const volume = 0.008 + 0.011 * smoothstep01(0.25, 1.05, lat) * edgeTaper;
      const waveDisp = (wave1 * 0.65 + wave2 * 0.35) * 0.006 * edgeTaper;

      const occiput = 0.032 * smoothstep01(0.95, 2.2, absLon) * smoothstep01(-0.65, 0.45, lat);
      const disp = volume + waveDisp - (1 - edgeTaper) * 0.008;

      positions[ptr] = nx * (rx + occiput + disp);
      positions[ptr + 1] = ny * (ry + disp * 0.8);
      positions[ptr + 2] = nz * (rz + disp);

      const grooveAo = 0.86 + 0.11 * wave1 - (1 - edgeTaper) * 0.08;
      const shade = Math.max(0.6, Math.min(1.0, grooveAo));
      colors[ptr] = shade;
      colors[ptr + 1] = shade;
      colors[ptr + 2] = shade * 1.02;

      uvs[uvPtr] = uFrac * 2.5;
      uvs[uvPtr + 1] = vFrac * 2.0;

      ptr += 3;
      uvPtr += 2;
    }
  }

  const indices: number[] = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = (iv + 1) * (uSegs + 1) + iu;
      const c = (iv + 1) * (uSegs + 1) + iu + 1;
      const d = iv * (uSegs + 1) + iu + 1;
      if (iv > 0) indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Proportional museum-bust torso (`y = 0.34` on plinth to `y = 1.22` inside head):
 * Broad sculpted shoulders & chest, integrated classical toga folds, collarbones,
 * suprasternal notch, and natural-length anatomical neck (no stretched giraffe neck!).
 */
function sculptSpeakingTorsoGeometry(): THREE.BufferGeometry {
  const uSegs = 96;
  const vSegs = 64;
  const vCount = (vSegs + 1) * (uSegs + 1) + 2;
  const positions = new Float32Array(vCount * 3);
  const colors = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  let ptr = 0;
  let uvPtr = 0;

  for (let iv = 0; iv <= vSegs; iv++) {
    const vFrac = iv / vSegs; // 0 = base (y=0.34), 1 = inside head (y=1.22)
    const y = 0.34 + vFrac * 0.88;

    // Classical museum bust proportions: flared shoulder swell -> clean neck
    const shoulderCurve = gBell(vFrac, 0.44, 0.28);
    const neckTaper = smoothstep01(0.62, 0.8, vFrac);
    const baseFoot = gBell(vFrac, 0.04, 0.09);

    const rxBase =
      0.175 + 0.045 * shoulderCurve + 0.025 * baseFoot - (0.078 + 0.045 * shoulderCurve) * neckTaper;
    const rzBase =
      0.195 + 0.115 * shoulderCurve + 0.03 * baseFoot - (0.105 + 0.112 * shoulderCurve) * neckTaper;
    const neckTiltX = -0.025 * smoothstep01(0.58, 0.86, vFrac) + 0.035 * smoothstep01(0.76, 1.0, vFrac);

    for (let iu = 0; iu <= uSegs; iu++) {
      const uFrac = iu / uSegs;
      const theta = uFrac * Math.PI * 2;
      const cx = Math.cos(theta);
      const sz = Math.sin(theta);

      let rx = rxBase;
      let rz = rzBase;
      let ao = 1.0;

      // Sculpted draped toga folds carved cleanly into chest & shoulders
      const drapeZone = smoothstep01(0.03, 0.14, vFrac) * (1 - smoothstep01(0.56, 0.72, vFrac));
      if (drapeZone > 0.01) {
        const diag = vFrac * 9.5 + sz * 2.1 + cx * 0.85;
        const foldRaw = Math.sin(diag * 2.0 + Math.sin(sz * 2.6) * 0.65);
        const sharpFold = foldRaw > 0 ? Math.pow(foldRaw, 0.78) : -Math.pow(-foldRaw, 1.3) * 0.6;
        const shawlMask = smoothstep01(-0.1, 0.55, 0.5 - vFrac + sz * 0.25 - cx * 0.1);
        const foldAmp = drapeZone * shawlMask * 0.017;
        rx += cx * foldAmp * sharpFold;
        rz += sz * foldAmp * sharpFold;
        ao -= drapeZone * shawlMask * Math.max(0, -sharpFold) * 0.16;

        // Collarbone ridges & suprasternal throat notch
        const chestFacing = smoothstep01(0.2, 0.8, cx);
        const clavicle = gBell2(vFrac, Math.abs(sz), 0.64, 0.36, 0.04, 0.22) * chestFacing;
        const notch = gBell2(vFrac, sz, 0.64, 0.0, 0.038, 0.11) * chestFacing;
        rx += 0.011 * clavicle - 0.012 * notch;
        ao -= 0.12 * notch;
      }

      // Sternocleidomastoid neck tendons
      if (vFrac > 0.65 && vFrac < 0.96) {
        const tendonOffset = 0.24 + (vFrac - 0.65) * 1.2;
        const signedTheta = theta > Math.PI ? theta - Math.PI * 2 : theta;
        const tendon = gBell(Math.abs(signedTheta), tendonOffset, 0.18);
        const neckEnv = Math.sin(((vFrac - 0.65) / 0.31) * Math.PI);
        rx += cx * 0.007 * tendon * neckEnv;
        rz += sz * 0.007 * tendon * neckEnv;
      }

      positions[ptr] = cx * rx + neckTiltX;
      positions[ptr + 1] = y;
      positions[ptr + 2] = sz * rz;

      const waistShadow = 0.09 * gBell(vFrac, 0.0, 0.06);
      const shade = Math.max(0.6, Math.min(1.0, ao - waistShadow));
      colors[ptr] = shade;
      colors[ptr + 1] = shade * 0.99;
      colors[ptr + 2] = shade * 0.98;

      uvs[uvPtr] = uFrac * 2.0;
      uvs[uvPtr + 1] = vFrac * 2.0;

      ptr += 3;
      uvPtr += 2;
    }
  }

  const botCenterIdx = (vSegs + 1) * (uSegs + 1);
  positions[ptr] = 0;
  positions[ptr + 1] = 0.34;
  positions[ptr + 2] = 0;
  colors[ptr] = 0.84;
  colors[ptr + 1] = 0.83;
  colors[ptr + 2] = 0.81;
  uvs[uvPtr] = 0.5;
  uvs[uvPtr + 1] = 0.5;
  ptr += 3;
  uvPtr += 2;

  const topCenterIdx = botCenterIdx + 1;
  positions[ptr] = 0.01;
  positions[ptr + 1] = 1.22;
  positions[ptr + 2] = 0;
  colors[ptr] = 0.95;
  colors[ptr + 1] = 0.94;
  colors[ptr + 2] = 0.92;
  uvs[uvPtr] = 0.5;
  uvs[uvPtr + 1] = 0.5;

  const indices: number[] = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = (iv + 1) * (uSegs + 1) + iu;
      const c = (iv + 1) * (uSegs + 1) + iu + 1;
      const d = iv * (uSegs + 1) + iu + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  for (let iu = 0; iu < uSegs; iu++) {
    indices.push(botCenterIdx, iu, iu + 1);
    const topRow = vSegs * (uSegs + 1);
    indices.push(topCenterIdx, topRow + iu + 1, topRow + iu);
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds a uniform vertex-color attribute onto standard Three.js BufferGeometries
 * so sculpted `💨` puff lobes merge seamlessly under `sculptedWindStoneMat` (`vertexColors: true`).
 */
function addUniformWindAoColor(
  geo: THREE.BufferGeometry,
  shadeFn?: (y: number, z: number) => number,
): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const shade = shadeFn ? shadeFn(pos.getY(i), pos.getZ(i)) : 0.95;
    cols[i * 3] = shade;
    cols[i * 3 + 1] = Math.min(1, shade * 1.02);
    cols[i * 3 + 2] = Math.min(1, shade * 1.04);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

/**
 * Twist-free parallel-transport fluted tapered scroll tube builder (speed streaks & wind wisps).
 */
function createTwistFreeTaperedScrollGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegs: number,
  radialSegs: number,
  radiusFn: (t: number) => number,
  fluteCount = 4,
): THREE.BufferGeometry {
  const vCount = (tubularSegs + 1) * (radialSegs + 1) + 2;
  const positions = new Float32Array(vCount * 3);
  const colors = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const refZ = new THREE.Vector3(0, 0, 1);
  const refX = new THREE.Vector3(1, 0, 0);

  let ptr = 0;
  let uvPtr = 0;

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = curve.getPointAt(t);
    curve.getTangentAt(t, T).normalize();

    B.copy(refZ);
    if (Math.abs(T.dot(B)) > 0.96) B.copy(refX);
    N.crossVectors(B, T).normalize();
    B.crossVectors(T, N).normalize();

    const baseR = radiusFn(t);

    for (let j = 0; j <= radialSegs; j++) {
      const s = j / radialSegs;
      const phi = s * Math.PI * 2;
      const fluteWave = Math.cos(phi * fluteCount);
      const r = baseR * (1 + 0.1 * fluteWave);

      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      positions[ptr] = center.x + r * (cosP * N.x + sinP * B.x);
      positions[ptr + 1] = center.y + r * (cosP * N.y + sinP * B.y);
      positions[ptr + 2] = center.z + r * (cosP * N.z + sinP * B.z);

      const ao = 0.92 + 0.06 * fluteWave;
      const shade = Math.max(0.75, Math.min(1.0, ao));
      colors[ptr] = shade;
      colors[ptr + 1] = shade;
      colors[ptr + 2] = Math.min(1.0, shade * 1.03);

      uvs[uvPtr] = t * 3.0;
      uvs[uvPtr + 1] = s;

      ptr += 3;
      uvPtr += 2;
    }
  }

  const startCapIdx = (tubularSegs + 1) * (radialSegs + 1);
  const p0 = curve.getPointAt(0);
  positions[ptr] = p0.x;
  positions[ptr + 1] = p0.y;
  positions[ptr + 2] = p0.z;
  colors[ptr] = 0.85;
  colors[ptr + 1] = 0.87;
  colors[ptr + 2] = 0.9;
  uvs[uvPtr] = 0;
  uvs[uvPtr + 1] = 0.5;
  ptr += 3;
  uvPtr += 2;

  const endCapIdx = startCapIdx + 1;
  const p1 = curve.getPointAt(1);
  positions[ptr] = p1.x;
  positions[ptr + 1] = p1.y;
  positions[ptr + 2] = p1.z;
  colors[ptr] = 0.95;
  colors[ptr + 1] = 0.97;
  colors[ptr + 2] = 0.99;
  uvs[uvPtr] = 3;
  uvs[uvPtr + 1] = 0.5;

  const indices: number[] = [];
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + j + 1;
      const d = i * (radialSegs + 1) + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  for (let j = 0; j < radialSegs; j++) {
    indices.push(startCapIdx, j, j + 1);
    const endRow = tubularSegs * (radialSegs + 1);
    indices.push(endCapIdx, endRow + j + 1, endRow + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildBsafeBreathPatentStoneStatue(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): PatentStatueBuildResult {
  const pMats = createPatentStatueMaterials(textures);
  const animatedNodes: THREE.Object3D[] = [];

  const frontPlaqueMat = createCarvedGranitePlaqueMaterial(textures, {
    key: 'bsafe-patent-front-plaque-v1',
    seed: 7511,
    accentHex: '#0f766e',
    eyebrow: 'INDIAN PATENT 202641010439  ·  BIO-MEDICAL ENGINEERING',
    title1: 'B-SAFE.AI · SECURED BREATH',
    title2: 'SENSOR ARRAY FRAMEWORK',
    subtitle: 'Non-Invasive Disease Diagnosis Using Generative AI',
    footer: 'VIT Vellore · Filed 1 Feb 2026 · Pub 13 Feb 2026 · Under Examination',
  });

  const rearPlaqueMat = createCarvedGranitePlaqueMaterial(textures, {
    key: 'bsafe-patent-rear-plaque-v1',
    seed: 7512,
    accentHex: '#b45309',
    eyebrow: 'B-SAFE.AI  ·  PATENT APPLICATION DETAILS',
    title1: 'APP. NO. 202641010439',
    title2: 'DR. YOKESH BABU SUNDARESAN',
    subtitle: 'Co-Inventor: Aashish Kumar Mahato · Applicant: VIT',
    footer: 'Ordinary Application · RFE: 12 Sep 2026 · 31-Page Spec',
  });

  const root = new THREE.Group();
  root.position.set(-14.5, 0.1, 15.5);
  root.rotation.y = Math.PI - 0.42;

  const statueBaseY = buildPatentPedestalBase(
    root,
    mats,
    pMats,
    frontPlaqueMat,
    rearPlaqueMat,
    9211,
    ['marigold', 'hibiscus', 'hibiscus', 'marigold'],
    0.96,
  );

  const statue = new THREE.Group();
  statue.position.set(0, statueBaseY, -0.05);
  root.add(statue);

  // -------------------------------------------------------------------------
  // 1. ARCHITECTURAL CRYPTOGRAPHIC GATEWAY ARCH (Framing Bust & Analyzer)
  // -------------------------------------------------------------------------
  const archOuter = new THREE.Shape();
  archOuter.moveTo(-1.38, 0.0);
  archOuter.lineTo(-1.14, 0.0);
  archOuter.lineTo(-1.14, 1.66);
  archOuter.quadraticCurveTo(-1.12, 2.28, 0.0, 2.52);
  archOuter.quadraticCurveTo(1.12, 2.28, 1.14, 1.66);
  archOuter.lineTo(1.14, 0.0);
  archOuter.lineTo(1.38, 0.0);
  archOuter.lineTo(1.38, 1.68);
  archOuter.quadraticCurveTo(1.34, 2.52, 0.0, 2.78);
  archOuter.quadraticCurveTo(-1.34, 2.52, -1.38, 1.68);
  archOuter.closePath();

  addBeveledExtrusionWithCore(
    statue,
    archOuter,
    0.22,
    0.26,
    pMats.darkGraniteMat,
    pMats.lightGraniteMat,
    0,
  );

  for (const sx of [-1, 1] as const) {
    for (const cy of [0.16, 0.92, 1.66]) {
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.075, 0.34),
        cy === 0.92 ? pMats.satinBrassMat : pMats.darkGraniteMat,
      );
      collar.position.set(sx * 1.26, cy, 0);
      collar.castShadow = true;
      statue.add(collar);
    }
  }

  const hexPinGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.34, 6);
  hexPinGeo.rotateX(Math.PI / 2);
  for (const [lx, ly] of [
    [-1.26, 0.52],
    [1.26, 0.52],
    [-1.26, 1.3],
    [1.26, 1.3],
    [-1.08, 2.08],
    [1.08, 2.08],
    [-0.56, 2.48],
    [0.56, 2.48],
    [0.0, 2.65],
  ]) {
    const pin = new THREE.Mesh(hexPinGeo, pMats.satinBrassMat);
    pin.position.set(lx, ly, 0);
    pin.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.365, 8),
      pMats.brushedTitaniumMat,
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.set(lx, ly, 0);
    statue.add(pin, cap);
  }

  // -------------------------------------------------------------------------
  // 2. LEFT SIDE: ULTRA-DETAILED SCULPTED `🗣️` SPEAKING/EXHALING BUST (+X)
  // -------------------------------------------------------------------------
  const bustGroup = new THREE.Group();
  bustGroup.position.set(-0.76, 0, 0);
  statue.add(bustGroup);

  // Dark granite sub-base + museum Carrara marble plinth + turned brass collar (`y = 0..0.36`)
  const bustBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.085, 0.54),
    pMats.darkGraniteMat,
  );
  bustBase.position.set(0, 0.0425, 0);
  bustBase.castShadow = true;
  bustBase.receiveShadow = true;

  const marblePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.24, 0.46),
    pMats.carraraMarbleMat,
  );
  marblePlinth.position.set(0, 0.205, 0);
  marblePlinth.castShadow = true;
  marblePlinth.receiveShadow = true;

  const plinthBrassTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.028, 0.48),
    pMats.satinBrassMat,
  );
  plinthBrassTrim.position.set(0, 0.339, 0);
  plinthBrassTrim.castShadow = true;
  bustGroup.add(bustBase, marblePlinth, plinthBrassTrim);

  // Breathing Pivot (`noMerge = true`, `noSpin = true` — NEVER rotates!)
  const bustBreathingGroup = new THREE.Group();
  bustBreathingGroup.position.set(0, 0.34, 0);
  bustBreathingGroup.userData.noMerge = true;
  bustBreathingGroup.userData.noSpin = true;
  bustGroup.add(bustBreathingGroup);

  const torsoGeo = sculptSpeakingTorsoGeometry();
  torsoGeo.translate(0, -0.34, 0);
  const torsoMesh = new THREE.Mesh(torsoGeo, pMats.sculptedMarbleMat);
  torsoMesh.name = 'bsafe-torso';
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bustBreathingGroup.add(torsoMesh);

  // Head Pivot locked strictly facing +X toward the `💨` gust & Titanium Funnel
  const bustHeadPivot = new THREE.Group();
  bustHeadPivot.position.set(0.01, 1.07, 0); // head center in statue space: (-0.75, 1.41, 0)
  bustHeadPivot.userData.noMerge = true;
  bustHeadPivot.userData.noSpin = true;
  bustBreathingGroup.add(bustHeadPivot);

  const headMesh = new THREE.Mesh(sculptSpeakingHeadGeometry(), pMats.sculptedMarbleMat);
  headMesh.name = 'bsafe-head';
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  bustHeadPivot.add(headMesh);

  // Chiseled Dark-Granite Short Wavy Hair Cap matching clean `🗣️` profile silhouette
  const hairMesh = new THREE.Mesh(sculptSpeakingHairGeometry(), pMats.sculptedHairStoneMat);
  hairMesh.name = 'bsafe-hair';
  hairMesh.castShadow = true;
  hairMesh.receiveShadow = true;
  bustHeadPivot.add(hairMesh);

  // Subtle glowing bio-breath accent inside the parted open lips (statue x ≈ -0.56, y ≈ 1.315)
  const breathMouthCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 12, 10),
    pMats.cyanCrystalMat,
  );
  breathMouthCore.position.set(0.19, -0.095, 0);
  bustHeadPivot.add(breathMouthCore);

  // -------------------------------------------------------------------------
  // 3. CENTER: ICONIC `🗣️💨` RADIATING SPEECH RAYS + SCULPTED `💨` CLOUD GUST
  //    Flows directly right (+X) from open lips (-0.53, 1.315) into Funnel (+0.19, 1.35)
  // -------------------------------------------------------------------------
  const plumeGroup = new THREE.Group();
  statue.add(plumeGroup);

  // 3 Crisp Radiating Breath/Voice Rays emerging right from the parted lips (just like `🗣️💨`)
  const raySpecs: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-0.51, 1.365, -0.37, 1.445, 0.014],
    [-0.5, 1.315, -0.35, 1.32, 0.015],
    [-0.51, 1.265, -0.37, 1.195, 0.014],
  ];
  for (const [x0, y0, x1, y1, rBase] of raySpecs) {
    const rayCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, 0),
      new THREE.Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0),
      new THREE.Vector3(x1, y1, 0),
    ]);
    const rayMesh = new THREE.Mesh(
      createTwistFreeTaperedScrollGeometry(
        rayCurve,
        14,
        10,
        (t) => rBase * (0.65 + 0.55 * Math.sin(t * Math.PI)),
        4,
      ),
      pMats.sculptedWindStoneMat,
    );
    rayMesh.castShadow = true;
    plumeGroup.add(rayMesh);
  }

  // Sculpted Volumetric `💨` Billowing Cloud Puff + Trailing Speed Streaks (`x = -0.33 .. +0.14`)
  const puffSpheres: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [-0.14, 1.43, 0.0, 0.115, 0.105, 0.085], // Upper puff lobe
    [-0.01, 1.355, 0.0, 0.135, 0.125, 0.098], // Front billowing main lobe entering funnel
    [-0.13, 1.255, 0.0, 0.11, 0.102, 0.082], // Lower puff lobe
    [-0.22, 1.34, 0.0, 0.095, 0.082, 0.072], // Inner neck connecting from rays
    [-0.29, 1.46, 0.0, 0.048, 0.046, 0.04], // Upper trailing puff droplet
    [-0.28, 1.21, 0.0, 0.046, 0.044, 0.038], // Lower trailing puff droplet
  ];
  for (const [px, py, pz, sx, sy, sz] of puffSpheres) {
    const puffGeo = addUniformWindAoColor(
      new THREE.SphereGeometry(1, 24, 18),
      (y, z) => 0.9 + 0.08 * y - 0.05 * Math.abs(z),
    );
    puffGeo.scale(sx, sy, sz);
    const puffMesh = new THREE.Mesh(puffGeo, pMats.sculptedWindStoneMat);
    puffMesh.position.set(px, py, pz);
    puffMesh.castShadow = true;
    puffMesh.receiveShadow = true;
    plumeGroup.add(puffMesh);
  }

  // Crisp Horizontal Wind-Gust Speed Streaks sweeping off the `💨` cloud into the funnel
  const streakSpecs: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-0.3, 1.525, 0.08, 1.505, 0.014],
    [-0.26, 1.35, 0.16, 1.35, 0.017],
    [-0.29, 1.165, 0.06, 1.185, 0.014],
  ];
  for (const [x0, y0, x1, y1, rBase] of streakSpecs) {
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, 0),
      new THREE.Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0),
      new THREE.Vector3(x1, y1, 0),
    ]);
    const sMesh = new THREE.Mesh(
      createTwistFreeTaperedScrollGeometry(
        sCurve,
        18,
        10,
        (t) => rBase * (0.4 + 0.75 * Math.sin(t * Math.PI)),
        4,
      ),
      pMats.sculptedWindStoneMat,
    );
    sMesh.castShadow = true;
    plumeGroup.add(sMesh);
  }

  // Subtle Glowing VOC Biomarker Particles drifting smoothly straight from lips into Funnel
  const breathStreamGroup = new THREE.Group();
  breathStreamGroup.userData.noMerge = true;
  breathStreamGroup.userData.noSpin = true;
  statue.add(breathStreamGroup);

  const vocOrbs: Array<{ mesh: THREE.Mesh; radius: number; phaseOffset: number; speedMult: number }> = [];
  const orbMats = [
    pMats.cyanCrystalMat,
    pMats.amberStoneMat,
    pMats.jadeStoneMat,
    pMats.violetCrystalMat,
  ];
  const orbGeo = new THREE.SphereGeometry(0.016, 10, 8);
  for (let i = 0; i < 10; i++) {
    const orb = new THREE.Mesh(orbGeo, orbMats[i % orbMats.length]);
    orb.castShadow = true;
    breathStreamGroup.add(orb);
    vocOrbs.push({
      mesh: orb,
      radius: 0.022 + (i % 3) * 0.018,
      phaseOffset: i / 10,
      speedMult: 0.85 + (i % 3) * 0.12,
    });
  }

  // -------------------------------------------------------------------------
  // 4. RIGHT SIDE: SECURED BREATH SENSOR ARRAY ANALYZER & INTAKE FUNNEL
  // -------------------------------------------------------------------------
  const analyzer = new THREE.Group();
  analyzer.position.set(0.7, 0, 0);
  statue.add(analyzer);

  const cabBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.12, 0.48),
    pMats.darkGraniteMat,
  );
  cabBase.position.set(0, 0.06, 0);
  cabBase.castShadow = true;
  cabBase.receiveShadow = true;

  const cabBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.72, 0.4),
    pMats.darkGraniteMat,
  );
  cabBody.position.set(0, 0.48, 0);
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;

  const cabCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.075, 0.44),
    pMats.brushedTitaniumMat,
  );
  cabCollar.position.set(0, 0.875, 0);
  cabCollar.castShadow = true;
  analyzer.add(cabBase, cabBody, cabCollar);

  for (const cx of [-0.28, 0.28]) {
    for (const cz of [-0.19, 0.19]) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.72, 0.055),
        pMats.brushedTitaniumMat,
      );
      rib.position.set(cx, 0.48, cz);
      analyzer.add(rib);
    }
  }

  // Front (+Z) & Rear (-Z) Live Updating Diagnostic OLED Telemetry Displays
  const liveScreen = createLiveBsafeDiagnosticScreen(textures);
  for (const zSign of [1, -1] as const) {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.34, 0.03),
      pMats.brushedTitaniumMat,
    );
    bezel.position.set(0, 0.48, zSign * 0.205);
    const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.29), liveScreen.material);
    oled.position.set(0, 0.48, zSign * 0.224);
    if (zSign < 0) oled.rotation.y = Math.PI;
    analyzer.add(bezel, oled);
  }

  // Sculpted Cryptographic Security Padlock Crest on Analyzer Collar (Front & Rear)
  for (const zSign of [1, -1] as const) {
    const shackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.013, 8, 18, Math.PI),
      pMats.brushedTitaniumMat,
    );
    shackle.position.set(0, 0.895, zSign * 0.232);
    const lockBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.095, 0.032),
      pMats.satinBrassMat,
    );
    lockBody.position.set(0, 0.835, zSign * 0.232);
    const keyhole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.038, 10),
      pMats.cyanCrystalMat,
    );
    keyhole.rotation.x = Math.PI / 2;
    keyhole.position.set(0, 0.835, zSign * 0.235);
    analyzer.add(shackle, lockBody, keyhole);
  }

  // Brushed-titanium breath intake funnel (aligned horizontally with mouth & `💨` cloud at y = 1.35)
  const funnelProfile = [
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.145, 0.14),
    new THREE.Vector2(0.185, 0.24),
    new THREE.Vector2(0.26, 0.33),
    new THREE.Vector2(0.24, 0.35),
    new THREE.Vector2(0.14, 0.22),
    new THREE.Vector2(0.105, 0.1),
    new THREE.Vector2(0.095, 0.0),
  ];
  const funnelGeo = new THREE.LatheGeometry(funnelProfile, 30);
  funnelGeo.rotateZ(Math.PI / 2);
  const funnelMesh = new THREE.Mesh(funnelGeo, pMats.brushedTitaniumMat);
  funnelMesh.position.set(-0.18, 1.35, 0);
  funnelMesh.castShadow = true;
  analyzer.add(funnelMesh);

  const funnelLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.022, 10, 28),
    pMats.satinBrassMat,
  );
  funnelLip.rotation.y = Math.PI / 2;
  funnelLip.position.set(-0.51, 1.35, 0);

  const uvSanitizeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.012, 8, 26),
    pMats.cyanCrystalMat,
  );
  uvSanitizeRing.rotation.y = Math.PI / 2;
  uvSanitizeRing.position.set(-0.47, 1.35, 0);
  analyzer.add(funnelLip, uvSanitizeRing);

  // Static 8-blade brushed-titanium breath intake impeller inside the funnel
  const turbineRotor = new THREE.Group();
  turbineRotor.position.set(-0.36, 1.35, 0);
  turbineRotor.userData.noMerge = true;
  turbineRotor.userData.noSpin = true;
  const turbineHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.044, 0.06, 12),
    pMats.satinBrassMat,
  );
  turbineHub.rotation.z = Math.PI / 2;
  turbineRotor.add(turbineHub);

  const bladeGeo = new THREE.BoxGeometry(0.012, 0.125, 0.032);
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.x = ba;
    const blade = new THREE.Mesh(bladeGeo, pMats.brushedTitaniumMat);
    blade.position.y = 0.082;
    blade.rotation.y = 0.42;
    bladeWrap.add(blade);
    turbineRotor.add(bladeWrap);
  }
  analyzer.add(turbineRotor);

  // Main Hexagonal 6-Channel Secured Breath Sensor Array Drum (centered at analyzer (0, 1.35, 0))
  const drumGroup = new THREE.Group();
  drumGroup.position.set(0.0, 1.35, 0);
  analyzer.add(drumGroup);

  const drumCradle = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.22, 0.34),
    pMats.darkGraniteMat,
  );
  drumCradle.position.set(0.0, 0.99, 0);
  drumCradle.castShadow = true;
  analyzer.add(drumCradle);

  for (const zSign of [1, -1] as const) {
    const brassOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.385, 0.026, 10, 32),
      pMats.satinBrassMat,
    );
    brassOuterRing.position.z = zSign * 0.175;
    drumGroup.add(brassOuterRing);
  }

  // Stationary Front/Rear-Aligned Circular 6-Channel Sensor Array (`drumRotor`, locked with noSpin = true)
  const drumRotor = new THREE.Group();
  drumRotor.userData.noMerge = true;
  drumRotor.userData.noSpin = true;
  drumGroup.add(drumRotor);

  const drumCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.355, 0.365, 0.31, 12),
    pMats.darkGraniteMat,
  );
  drumCore.rotation.x = Math.PI / 2;
  drumCore.castShadow = true;
  drumCore.receiveShadow = true;
  drumRotor.add(drumCore);

  for (const zSign of [1, -1] as const) {
    const innerTiRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.016, 8, 24),
      pMats.brushedTitaniumMat,
    );
    innerTiRing.position.z = zSign * 0.172;
    const centerHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.092, 0.04, 6),
      pMats.satinBrassMat,
    );
    centerHub.rotation.x = Math.PI / 2;
    centerHub.position.z = zSign * 0.168;
    const hubJewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.036, 0),
      pMats.cyanCrystalMat,
    );
    hubJewel.position.z = zSign * 0.195;
    drumRotor.add(innerTiRing, centerHub, hubJewel);
  }

  const podGeo = new THREE.CylinderGeometry(0.066, 0.072, 0.36, 14);
  podGeo.rotateX(Math.PI / 2);
  const podCollarGeo = new THREE.TorusGeometry(0.068, 0.01, 8, 18);
  const membraneGeo = new THREE.CircleGeometry(0.046, 16);
  const channelMats = [
    pMats.amberStoneMat,
    pMats.cyanCrystalMat,
    pMats.jadeStoneMat,
    pMats.amberStoneMat,
    pMats.cyanCrystalMat,
    pMats.violetCrystalMat,
  ];

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * 0.222;
    const py = Math.sin(a) * 0.222;

    const pod = new THREE.Mesh(podGeo, pMats.brushedTitaniumMat);
    pod.position.set(px, py, 0);
    pod.castShadow = true;

    const frontCollar = new THREE.Mesh(podCollarGeo, pMats.satinBrassMat);
    frontCollar.position.set(px, py, 0.18);
    const rearCollar = frontCollar.clone();
    rearCollar.position.z = -0.18;

    const frontMem = new THREE.Mesh(membraneGeo, channelMats[i]);
    frontMem.position.set(px, py, 0.188);

    const rearMem = frontMem.clone();
    rearMem.rotation.y = Math.PI;
    rearMem.position.z = -0.188;

    const traceLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.022, 0.28),
      pMats.satinBrassMat,
    );
    traceLine.position.set(px * 0.52, py * 0.52, 0);
    traceLine.rotation.z = a;

    drumRotor.add(pod, frontCollar, rearCollar, frontMem, rearMem, traceLine);
  }

  // -------------------------------------------------------------------------
  // 5. FIBER-OPTIC TELEMETRY CONDUIT & GENERATIVE AI DIAGNOSTIC CRYSTAL CROWN
  //    (Clean arch struts from drum & gateway pilaster — zero head intrusion!)
  // -------------------------------------------------------------------------
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.7, 1.78, 0),
    new THREE.Vector3(0.66, 2.14, 0),
    new THREE.Vector3(0.42, 2.36, 0),
    new THREE.Vector3(0.16, 2.42, 0),
  ]);
  const conduitArmor = new THREE.Mesh(
    new THREE.TubeGeometry(conduitCurve, 20, 0.042, 10, false),
    pMats.brushedTitaniumMat,
  );
  conduitArmor.castShadow = true;
  const conduitGlow = new THREE.Mesh(
    new THREE.TubeGeometry(conduitCurve, 20, 0.022, 8, false),
    pMats.cyanCrystalMat,
  );
  statue.add(conduitArmor, conduitGlow);

  const archTieCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.14, 2.02, 0),
    new THREE.Vector3(-0.74, 2.32, 0),
    new THREE.Vector3(-0.38, 2.4, 0),
    new THREE.Vector3(-0.16, 2.42, 0),
  ]);
  const leftStrut = new THREE.Mesh(
    new THREE.TubeGeometry(archTieCurve, 18, 0.032, 10, false),
    pMats.satinBrassMat,
  );
  leftStrut.castShadow = true;
  statue.add(leftStrut);

  const neuralArc = new THREE.Group();
  neuralArc.position.set(0, 2.42, 0);
  statue.add(neuralArc);

  const nodeGeo = new THREE.SphereGeometry(0.056, 12, 10);
  const strutGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.25, 8);
  const neuralNodes: Array<[number, number]> = [
    [-0.36, -0.06],
    [-0.2, 0.14],
    [0.0, 0.22],
    [0.2, 0.14],
    [0.36, -0.06],
  ];
  for (let i = 0; i < neuralNodes.length; i++) {
    const [nx, ny] = neuralNodes[i];
    const nodeMesh = new THREE.Mesh(
      nodeGeo,
      i === 2 ? pMats.satinBrassMat : pMats.brushedTitaniumMat,
    );
    nodeMesh.position.set(nx, ny, 0);
    nodeMesh.castShadow = true;
    neuralArc.add(nodeMesh);

    const ang = Math.atan2(ny, nx);
    const strut = new THREE.Mesh(strutGeo, pMats.darkGraniteMat);
    strut.position.set(nx * 0.55, ny * 0.55, 0);
    strut.rotation.z = ang - Math.PI / 2;
    neuralArc.add(strut);
  }

  const genAiRotor = new THREE.Group();
  genAiRotor.position.set(0, 2.38, 0);
  genAiRotor.userData.noMerge = true;
  genAiRotor.userData.noSpin = true;

  const crystalCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.175, 1),
    pMats.violetCrystalMat,
  );
  crystalCore.castShadow = true;

  const gyroOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.02, 8, 28),
    pMats.satinBrassMat,
  );
  gyroOuter.rotation.x = 0.6;
  const gyroInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.195, 0.016, 8, 24),
    pMats.cyanCrystalMat,
  );
  gyroInner.rotation.y = Math.PI / 3;

  genAiRotor.add(crystalCore, gyroOuter, gyroInner);
  statue.add(genAiRotor);

  // Subtle non-rotating breathing motion + drifting breath particles + live OLED telemetry
  bustBreathingGroup.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed;
    const breath = 0.5 - 0.5 * Math.cos(t * 1.45);

    bustBreathingGroup.scale.set(
      1 + breath * 0.012,
      1 + breath * 0.008,
      1 + breath * 0.014,
    );
    breathMouthCore.scale.setScalar(0.85 + (1 - breath) * 0.35);

    for (let i = 0; i < vocOrbs.length; i++) {
      const item = vocOrbs[i];
      const phase = (t * 0.45 * item.speedMult + item.phaseOffset) % 1;
      const spread = Math.sin(phase * Math.PI) * item.radius;
      const angle = phase * Math.PI * 3 + item.phaseOffset * Math.PI * 2;
      item.mesh.position.set(
        -0.5 + phase * 0.72,
        1.34 + Math.sin(angle) * spread,
        Math.cos(angle) * spread,
      );
      item.mesh.scale.setScalar(0.45 + Math.sin(phase * Math.PI) * 0.7);
    }

    liveScreen.update(t);
  };

  // Push ONLY `bustBreathingGroup` (with `onEnvironmentUpdate` + `noSpin`) so WorldEngine never rotates head/drum!
  animatedNodes.push(bustBreathingGroup);

  return { root, animatedNodes };
}

/**
 * Builds the ultra-detailed Sculpted Stone, Pebbled Leatherette, Brushed Titanium & Brass
 * DSLR Forensic Camera forming the monumental lower base of the OriginLayer Patent Statue.
 */
function buildSculptedForensicCamera(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  pMats: ReturnType<typeof createPatentStatueMaterials>,
): THREE.Group {
  const cam = new THREE.Group();

  // 1. Arca-Swiss Quick-Release Tripod Head + Twin Knurled Locking Knobs
  for (const fx of [-0.66, 0.66]) {
    const footPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.055, 0.56),
      pMats.darkGraniteMat,
    );
    footPad.position.set(fx, 0.0275, 0);
    footPad.castShadow = true;
    footPad.receiveShadow = true;
    cam.add(footPad);

    const lockKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.08, 14),
      pMats.satinBrassMat,
    );
    lockKnob.rotation.z = Math.PI / 2;
    lockKnob.position.set(fx + (fx < 0 ? -0.22 : 0.22), 0.03, 0);
    cam.add(lockKnob);
  }
  const tripodPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.045, 0.44),
    pMats.brushedTitaniumMat,
  );
  tripodPlate.position.set(0, 0.042, 0);
  tripodPlate.castShadow = true;
  cam.add(tripodPlate);

  // 2. Sculpted Contoured Camera Chassis (Clean non-overlapping Y spans!)
  //    Chassis spans y = 0.135..0.784; Top titanium deck sits strictly above (y = 0.785..0.885).
  const bodyW = 2.02;
  const hw = bodyW * 0.5;
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-hw + 0.1, 0.14);
  bodyShape.lineTo(hw - 0.1, 0.14);
  bodyShape.quadraticCurveTo(hw, 0.14, hw, 0.24);
  bodyShape.lineTo(hw, 0.66);
  bodyShape.quadraticCurveTo(hw, 0.76, hw - 0.1, 0.76);
  bodyShape.lineTo(-hw + 0.1, 0.76);
  bodyShape.quadraticCurveTo(-hw, 0.76, -hw, 0.66);
  bodyShape.lineTo(-hw, 0.24);
  bodyShape.quadraticCurveTo(-hw, 0.14, -hw + 0.1, 0.14);
  bodyShape.closePath();

  addBeveledExtrusionWithCore(
    cam,
    bodyShape,
    0.44,
    0.46,
    pMats.darkGraniteMat,
    pMats.matteBasaltGripMat,
    0,
  );

  // Brushed Titanium Top & Bottom Deck Plates (overhanging leatherette cleanly like a real DSLR!)
  const bottomDeckPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 0.075, 0.51),
    pMats.brushedTitaniumMat,
  );
  bottomDeckPlate.position.set(0, 0.098, 0);
  bottomDeckPlate.castShadow = true;

  const topDeckPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 0.1, 0.51),
    pMats.brushedTitaniumMat,
  );
  topDeckPlate.position.set(0, 0.835, 0);
  topDeckPlate.castShadow = true;
  topDeckPlate.receiveShadow = true;
  cam.add(bottomDeckPlate, topDeckPlate);

  // Side Sculpted I/O Port Hatch Door (Left Side -X) & Strap Eyelets
  const portHatch = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.42, 0.28),
    pMats.darkGraniteMat,
  );
  portHatch.position.set(-1.038, 0.45, 0.0);
  const portSeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.024, 0.18),
    pMats.satinBrassMat,
  );
  portSeam.position.set(-1.052, 0.45, 0.0);
  cam.add(portHatch, portSeam);

  for (const sx of [-1.03, 1.03]) {
    const lugPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.075, 12),
      pMats.brushedTitaniumMat,
    );
    lugPost.rotation.z = Math.PI / 2;
    lugPost.position.set(sx, 0.68, 0);
    const lugRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.013, 8, 18),
      pMats.satinBrassMat,
    );
    lugRing.position.set(sx + (sx < 0 ? -0.05 : 0.05), 0.635, 0);
    lugRing.rotation.y = Math.PI / 2;
    cam.add(lugPost, lugRing);
  }

  // 3. Sculpted Ergonomic Right-Hand Shutter Grip (+X, +Z) with Finger Notch & Leatherette Wrap
  const gripShape = new THREE.Shape();
  gripShape.moveTo(0.55, 0.02);
  gripShape.lineTo(0.95, 0.02);
  gripShape.quadraticCurveTo(1.06, 0.14, 1.03, 0.34);
  gripShape.quadraticCurveTo(0.9, 0.44, 0.64, 0.36);
  gripShape.quadraticCurveTo(0.53, 0.22, 0.55, 0.02);
  gripShape.closePath();

  const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
    depth: 0.58,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 3,
    curveSegments: 18,
  });
  gripGeo.rotateX(Math.PI / 2);
  const gripMesh = new THREE.Mesh(gripGeo, pMats.matteBasaltGripMat);
  gripMesh.position.set(0, 0.745, 0.02);
  gripMesh.castShadow = true;
  gripMesh.receiveShadow = true;
  cam.add(gripMesh);

  // Brushed Titanium Grip Trim Collar + Carved Index Finger Rest Ridge
  const gripTrimRing = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.035, 0.34),
    pMats.brushedTitaniumMat,
  );
  gripTrimRing.position.set(0.79, 0.768, 0.21);
  cam.add(gripTrimRing);

  // Angled Right-Shoulder Shutter Deck + Power Collar + Chrome Shutter Button + Top OLED Screen
  const shutterDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.08, 0.34),
    pMats.darkGraniteMat,
  );
  shutterDeck.position.set(0.77, 0.895, 0.16);
  shutterDeck.rotation.x = 0.24;
  shutterDeck.castShadow = true;

  const powerLever = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.024, 0.05),
    pMats.satinBrassMat,
  );
  powerLever.position.set(0.84, 0.935, 0.22);
  powerLever.rotation.set(0.24, -0.4, 0);

  const shutterCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.096, 0.045, 18),
    pMats.satinBrassMat,
  );
  shutterCollar.position.set(0.77, 0.942, 0.24);
  shutterCollar.rotation.x = 0.24;

  const shutterButton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.058, 0.048, 18),
    pMats.brushedTitaniumMat,
  );
  shutterButton.position.set(0.77, 0.972, 0.248);
  shutterButton.rotation.x = 0.24;
  cam.add(shutterDeck, powerLever, shutterCollar, shutterButton);

  // Top-Right Monochrome Shoulder OLED Status Screen
  const topOledBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.025, 0.2),
    pMats.darkGraniteMat,
  );
  topOledBezel.position.set(0.44, 0.89, 0.03);
  const topOled = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.16),
    createTopOledStatusMaterial(textures),
  );
  topOled.rotation.x = -Math.PI / 2;
  topOled.position.set(0.44, 0.905, 0.03);
  cam.add(topOledBezel, topOled);

  // Front Knurled Sub-Command Wheel + AF-Assist Ruby Lamp + Lens Release Pin + Fn Buttons
  const frontCommandDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.048, 20),
    pMats.satinBrassMat,
  );
  frontCommandDial.rotation.x = Math.PI / 2;
  frontCommandDial.position.set(0.78, 0.69, 0.388);

  const afWindowRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.056, 0.032, 16),
    pMats.brushedTitaniumMat,
  );
  afWindowRing.rotation.x = Math.PI / 2;
  afWindowRing.position.set(0.48, 0.65, 0.255);
  const afWindowLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 12, 10),
    pMats.crimsonStoneMat,
  );
  afWindowLens.scale.set(1, 1, 0.45);
  afWindowLens.position.set(0.48, 0.65, 0.27);

  // Bayonet Lens Release Chrome Button + Dual Programmable Fn Buttons
  const lensReleaseBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.038, 0.045, 14),
    pMats.brushedTitaniumMat,
  );
  lensReleaseBtn.rotation.x = Math.PI / 2;
  lensReleaseBtn.position.set(-0.56, 0.42, 0.265);
  cam.add(frontCommandDial, afWindowRing, afWindowLens, lensReleaseBtn);

  for (const fy of [0.34, 0.48]) {
    const fnBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.028, 0.04, 12),
      pMats.satinBrassMat,
    );
    fnBtn.rotation.x = Math.PI / 2;
    fnBtn.position.set(0.48, fy, 0.262);
    cam.add(fnBtn);
  }

  // 4. Left Knurled Mode Dial Stack with Engraved Mode Cap
  const modeCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.175, 0.04, 24),
    pMats.brushedTitaniumMat,
  );
  modeCollar.position.set(-0.68, 0.905, 0.02);
  const modeDialBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.145, 0.085, 24),
    pMats.darkGraniteMat,
  );
  modeDialBody.position.set(-0.68, 0.96, 0.02);
  modeDialBody.castShadow = true;

  const modeDialCap = new THREE.Mesh(
    new THREE.CircleGeometry(0.136, 28),
    createModeDialCapMaterial(textures),
  );
  modeDialCap.rotation.x = -Math.PI / 2;
  modeDialCap.position.set(-0.68, 1.005, 0.02);
  cam.add(modeCollar, modeDialBody, modeDialCap);

  for (let k = 0; k < 20; k++) {
    const ka = (k / 20) * Math.PI * 2;
    const knurl = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.075, 0.018),
      k % 2 === 0 ? pMats.satinBrassMat : pMats.brushedTitaniumMat,
    );
    knurl.position.set(
      -0.68 + Math.cos(ka) * 0.143,
      0.96,
      0.02 + Math.sin(ka) * 0.143,
    );
    knurl.rotation.y = -ka;
    cam.add(knurl);
  }

  // 5. Sculpted Pentaprism / EVF Viewfinder Housing + 5-Pin Hot-Shoe + Front Badge + Eyecup
  const prismShape = new THREE.Shape();
  prismShape.moveTo(-0.44, 0);
  prismShape.lineTo(0.44, 0);
  prismShape.lineTo(0.28, 0.29);
  prismShape.lineTo(-0.28, 0.29);
  prismShape.closePath();

  const prismGeo = new THREE.ExtrudeGeometry(prismShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const prismCore = new THREE.Mesh(prismGeo, pMats.darkGraniteMat);
  prismCore.position.set(-0.04, 0.885, -0.24);
  prismCore.castShadow = true;
  cam.add(prismCore);

  // Hot-Shoe Brushed Titanium Rails + Center Brass Flash Pin + 4 Data Pins
  const hotShoePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.026, 0.3),
    pMats.brushedTitaniumMat,
  );
  hotShoePlate.position.set(-0.04, 1.198, -0.01);
  cam.add(hotShoePlate);
  for (const hx of [-0.14, 0.06]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.024, 0.28),
      pMats.satinBrassMat,
    );
    rail.position.set(hx, 1.218, -0.01);
    cam.add(rail);
  }
  for (const [px, pz] of [
    [-0.04, 0.0],
    [-0.08, -0.07],
    [0.0, -0.07],
    [-0.04, -0.11],
  ]) {
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.018, 10),
      pMats.satinBrassMat,
    );
    pin.position.set(px, 1.214, pz);
    cam.add(pin);
  }

  // Engraved "ORIGINLAYER" Nameplate on Front Pentaprism Brow
  const browFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.095, 0.03),
    pMats.brushedTitaniumMat,
  );
  browFrame.position.set(-0.04, 1.02, 0.268);
  const browBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.075),
    createPrismBrandBadgeMaterial(textures),
  );
  browBadge.position.set(-0.04, 1.02, 0.286);
  cam.add(browFrame, browBadge);

  // Rear Rubberized Eyecup + Sapphire EVF Optic + Diopter Wheel (-Z)
  const eyecup = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.032, 12, 22),
    pMats.matteBasaltGripMat,
  );
  eyecup.position.set(-0.04, 0.99, -0.285);
  const eyecupTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.012, 8, 20),
    pMats.brushedTitaniumMat,
  );
  eyecupTrim.position.set(-0.04, 0.99, -0.292);
  const vfGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.082, 18),
    pMats.cameraObjectiveGlassMat,
  );
  vfGlass.rotation.y = Math.PI;
  vfGlass.position.set(-0.04, 0.99, -0.282);
  vfGlass.renderOrder = 3;

  const diopterWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 0.04, 14),
    pMats.satinBrassMat,
  );
  diopterWheel.rotation.x = Math.PI / 2;
  diopterWheel.position.set(0.15, 0.98, -0.275);
  cam.add(eyecup, eyecupTrim, vfGlass, diopterWheel);

  // 6. Rear Forensic Articulated LCD Monitor + Precision D-Pad & Controls (-Z)
  const lcdHinge = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.42, 0.04),
    pMats.brushedTitaniumMat,
  );
  lcdHinge.position.set(-0.62, 0.44, -0.252);
  const lcdBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.54, 0.054),
    pMats.darkGraniteMat,
  );
  lcdBezel.position.set(-0.14, 0.44, -0.264);
  const lcdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.45),
    createCameraRearLcdMaterial(textures),
  );
  lcdScreen.rotation.y = Math.PI;
  lcdScreen.position.set(-0.14, 0.44, -0.296);
  cam.add(lcdHinge, lcdBezel, lcdScreen);

  // Rear Multi-Selector D-Pad Wheel (Brushed Titanium + Satin Brass Ring + Central SET Button)
  const dPadOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.142, 0.036, 24),
    pMats.brushedTitaniumMat,
  );
  dPadOuter.rotation.x = Math.PI / 2;
  dPadOuter.position.set(0.6, 0.42, -0.262);
  const dPadInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.044, 20),
    pMats.darkGraniteMat,
  );
  dPadInner.rotation.x = Math.PI / 2;
  dPadInner.position.set(0.6, 0.42, -0.266);
  const dPadCenterBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.044, 0.056, 16),
    pMats.satinBrassMat,
  );
  dPadCenterBtn.rotation.x = Math.PI / 2;
  dPadCenterBtn.position.set(0.6, 0.42, -0.27);
  cam.add(dPadOuter, dPadInner, dPadCenterBtn);

  // Cardinal D-Pad directional ticks
  for (let d = 0; d < 4; d++) {
    const da = (d * Math.PI) / 2;
    const pip = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.02, 0.02),
      pMats.satinBrassMat,
    );
    pip.position.set(0.6 + Math.cos(da) * 0.112, 0.42 + Math.sin(da) * 0.112, -0.285);
    cam.add(pip);
  }

  // Rear Top-Right Thumb Wheel + AF-ON Button + Left Function Column
  const rearThumbWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.035, 18),
    pMats.satinBrassMat,
  );
  rearThumbWheel.rotation.z = Math.PI / 2;
  rearThumbWheel.position.set(0.64, 0.85, -0.245);
  const afOnBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 0.042, 14),
    pMats.brushedTitaniumMat,
  );
  afOnBtn.rotation.x = Math.PI / 2;
  afOnBtn.position.set(0.46, 0.69, -0.266);
  const thumbRest = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.24, 0.045),
    pMats.matteBasaltGripMat,
  );
  thumbRest.position.set(0.84, 0.56, -0.262);
  cam.add(rearThumbWheel, afOnBtn, thumbRest);

  for (let b = 0; b < 4; b++) {
    const btnBezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.042, 0.034, 14),
      pMats.brushedTitaniumMat,
    );
    btnBezel.rotation.x = Math.PI / 2;
    btnBezel.position.set(-0.77, 0.26 + b * 0.12, -0.264);
    const btnCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.044, 12),
      b === 0 ? pMats.crimsonStoneMat : pMats.satinBrassMat,
    );
    btnCore.rotation.x = Math.PI / 2;
    btnCore.position.set(-0.77, 0.26 + b * 0.12, -0.268);
    cam.add(btnBezel, btnCore);
  }

  // 7. HUGE ULTRA-DETAILED MULTI-ELEMENT TELEPHOTO PRIME LENS (85mm f/1.4 APO FORENSIC)
  const lensGroup = new THREE.Group();
  lensGroup.position.set(-0.04, 0.45, 0.24);
  cam.add(lensGroup);

  // Brushed Titanium Bayonet Mount Flange + Crimson Alignment Dot + 4 Micro-Screws
  const mountRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.455, 0.075, 32),
    pMats.brushedTitaniumMat,
  );
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.z = 0.032;
  mountRing.castShadow = true;
  lensGroup.add(mountRing);

  const redMountDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    pMats.crimsonStoneMat,
  );
  redMountDot.position.set(0, 0.445, 0.055);
  lensGroup.add(redMountDot);

  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2 + Math.PI / 4;
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.02, 8),
      pMats.satinBrassMat,
    );
    screw.rotation.x = Math.PI / 2;
    screw.position.set(Math.cos(sa) * 0.432, Math.sin(sa) * 0.432, 0.07);
    lensGroup.add(screw);
  }

  // Hollow Multi-Stage Sculpted LatheGeometry Lens Barrel (with Deep Baffled Optical Throat!)
  const barrelProfile = [
    new THREE.Vector2(0.0, 0.22),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.38, 0.72),
    new THREE.Vector2(0.445, 0.8),
    new THREE.Vector2(0.465, 0.8),
    new THREE.Vector2(0.465, 0.72),
    new THREE.Vector2(0.42, 0.64),
    new THREE.Vector2(0.42, 0.52),
    new THREE.Vector2(0.44, 0.5),
    new THREE.Vector2(0.44, 0.3),
    new THREE.Vector2(0.395, 0.28),
    new THREE.Vector2(0.395, 0.14),
    new THREE.Vector2(0.425, 0.11),
    new THREE.Vector2(0.425, 0.04),
    new THREE.Vector2(0.0, 0.04),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelProfile, 36);
  barrelGeo.rotateX(Math.PI / 2);
  const barrelMesh = new THREE.Mesh(barrelGeo, pMats.darkGraniteMat);
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  lensGroup.add(barrelMesh);

  // Engraved Lens Telemetry Markings Ring (Distance Scale & APO Markings)
  const telemetrySleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.402, 0.402, 0.14, 36, 1, true),
    createLensBarrelTelemetryMaterial(textures),
  );
  telemetrySleeve.rotation.x = Math.PI / 2;
  telemetrySleeve.position.z = 0.21;
  lensGroup.add(telemetrySleeve);

  // Glass-Covered Top Distance Scale Window Frame
  const scaleFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.032, 0.105),
    pMats.brushedTitaniumMat,
  );
  scaleFrame.position.set(0, 0.405, 0.21);
  const scaleGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.018, 0.08),
    pMats.lensGlassMat,
  );
  scaleGlass.position.set(0, 0.422, 0.21);
  scaleGlass.renderOrder = 3;
  lensGroup.add(scaleFrame, scaleGlass);

  // Left-Side AF/MF & OIS Switch Plate Housing
  const switchBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.18, 0.16),
    pMats.darkGraniteMat,
  );
  switchBox.position.set(-0.415, 0.04, 0.2);
  const afSwitchTab = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.042, 0.048),
    pMats.brushedTitaniumMat,
  );
  afSwitchTab.position.set(-0.442, 0.08, 0.19);
  const oisSwitchTab = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.042, 0.048),
    pMats.satinBrassMat,
  );
  oisSwitchTab.position.set(-0.442, 0.0, 0.19);
  lensGroup.add(switchBox, afSwitchTab, oisSwitchTab);

  // Iconic Crimson Anodized L-Series Ring + Champagne Brass Trim Rings
  const primeStripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.425, 0.016, 10, 36),
    pMats.crimsonStoneMat,
  );
  primeStripe.position.z = 0.53;
  const brassMidRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.405, 0.012, 8, 36),
    pMats.satinBrassMat,
  );
  brassMidRing.position.z = 0.29;
  const frontTitaniumBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.455, 0.018, 10, 36),
    pMats.brushedTitaniumMat,
  );
  frontTitaniumBezel.position.z = 0.795;
  lensGroup.add(primeStripe, brassMidRing, frontTitaniumBezel);

  // 32 Precision-Machined Axial Focus Knurl Flutes + 24 Secondary Aperture Ridges
  const fluteGeo = new THREE.BoxGeometry(0.018, 0.022, 0.185);
  for (let f = 0; f < 32; f++) {
    const fa = (f / 32) * Math.PI * 2;
    const flute = new THREE.Mesh(fluteGeo, pMats.matteBasaltGripMat);
    flute.position.set(Math.cos(fa) * 0.442, Math.sin(fa) * 0.442, 0.4);
    flute.rotation.z = fa;
    lensGroup.add(flute);
  }
  const apFluteGeo = new THREE.BoxGeometry(0.014, 0.016, 0.095);
  for (let f = 0; f < 24; f++) {
    const fa = (f / 24) * Math.PI * 2;
    const apFlute = new THREE.Mesh(apFluteGeo, pMats.brushedTitaniumMat);
    apFlute.position.set(Math.cos(fa) * 0.422, Math.sin(fa) * 0.422, 0.59);
    apFlute.rotation.z = fa;
    lensGroup.add(apFlute);
  }

  // Deep Matte Anti-Reflective Optical Chamber + 3 Concentric Baffle Light-Trap Rings
  const chamberBack = new THREE.Mesh(
    new THREE.CircleGeometry(0.31, 24),
    pMats.darkChamberMat,
  );
  chamberBack.position.z = 0.25;
  lensGroup.add(chamberBack);

  for (const [bz, br] of [
    [0.32, 0.305],
    [0.39, 0.295],
    [0.46, 0.285],
  ]) {
    const baffle = new THREE.Mesh(
      new THREE.TorusGeometry(br, 0.014, 8, 28),
      pMats.darkChamberMat,
    );
    baffle.position.z = bz;
    lensGroup.add(baffle);
  }

  // 9-Blade Overlapping Curved Mechanical Iris Diaphragm Deep Inside Lens Throat
  const innerBladeGeo = new THREE.BoxGeometry(0.18, 0.068, 0.022);
  for (let b = 0; b < 9; b++) {
    const ba = (b / 9) * Math.PI * 2;
    const blade = new THREE.Mesh(
      innerBladeGeo,
      b % 3 === 0 ? pMats.satinBrassMat : pMats.matteBasaltGripMat,
    );
    blade.position.set(Math.cos(ba) * 0.2, Math.sin(ba) * 0.2, 0.49);
    blade.rotation.z = ba + 0.56;
    lensGroup.add(blade);
  }

  // Inner Multi-Coated Emerald Optical Meniscus Element
  const innerGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 24, 16),
    pMats.innerOpticGlassMat,
  );
  innerGlass.scale.set(1, 1, 0.16);
  innerGlass.position.z = 0.56;
  innerGlass.renderOrder = 2;
  innerGlass.userData.nonCollidable = true;
  lensGroup.add(innerGlass);

  // Front Engraved Retaining Ring & Multi-Coated Sapphire Convex Objective Lens Element
  const frontEngravedRing = new THREE.Mesh(
    new THREE.RingGeometry(0.368, 0.452, 36),
    createLensFrontBezelRingMaterial(textures),
  );
  frontEngravedRing.position.z = 0.806;
  lensGroup.add(frontEngravedRing);

  const objectiveDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 26, 18),
    pMats.cameraObjectiveGlassMat,
  );
  objectiveDome.scale.set(1, 1, 0.22);
  objectiveDome.position.z = 0.67;
  objectiveDome.renderOrder = 3;
  objectiveDome.userData.nonCollidable = true;
  lensGroup.add(objectiveDome);

  // Sculpted 4-Petal Scalloped Tulip Lens Hood Rim (framing the front without hiding the optics!)
  for (let p = 0; p < 4; p++) {
    const pAngle = (p * Math.PI) / 2;
    const isVertical = p % 2 === 0;
    const arcSpan = isVertical ? Math.PI * 0.28 : Math.PI * 0.16;
    const hoodPetal = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.475,
        0.455,
        isVertical ? 0.14 : 0.08,
        16,
        1,
        true,
        pAngle - arcSpan * 0.5,
        arcSpan,
      ),
      pMats.darkGraniteMat,
    );
    hoodPetal.rotation.x = Math.PI / 2;
    hoodPetal.position.z = isVertical ? 0.85 : 0.82;
    lensGroup.add(hoodPetal);
  }

  // Bottom Carved Stone Tripod Lens Support Collar & Granite Cradle (strictly under front barrel!)
  const lensSupportCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.456, 0.456, 0.11, 20, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
    pMats.brushedTitaniumMat,
  );
  lensSupportCollar.rotation.x = Math.PI / 2;
  lensSupportCollar.position.z = 0.38;
  const lensFootStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.18),
    pMats.darkGraniteMat,
  );
  lensFootStem.position.set(-0.04, 0.07, 0.62);
  lensFootStem.castShadow = true;
  cam.add(lensFootStem);
  lensGroup.add(lensSupportCollar);

  return cam;
}

/**
 * PATENT II STONE STATUE MONUMENT (SE Quad, +14.5, +15.5):
 * OriginLayer — A Forensic Image Analysis System for Detection, Localization
 * and Source Attribution of AI-Generated or AI-Manipulated Content in a Digital Image
 * Indian Patent Application No. 202641117426
 */
export function buildOriginLayerForensicPatentStoneStatue(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): PatentStatueBuildResult {
  const pMats = createPatentStatueMaterials(textures);
  const animatedNodes: THREE.Object3D[] = [];

  const frontPlaqueMat = createCarvedGranitePlaqueMaterial(textures, {
    key: 'originlayer-patent-front-plaque-v1',
    seed: 7611,
    accentHex: '#0b4a8c',
    eyebrow: 'INDIAN PATENT 202641117426  ·  COMPUTER SCIENCE',
    title1: 'ORIGINLAYER · FORENSIC',
    title2: 'IMAGE ANALYSIS SYSTEM',
    subtitle: 'Detection, Localization & Source Attribution of AI Content',
    footer: 'VIT Vellore · Filed 30 Sep 2026 · Pub 9 Oct 2026 · Published (U/S 11A)',
  });

  const rearPlaqueMat = createCarvedGranitePlaqueMaterial(textures, {
    key: 'originlayer-patent-rear-plaque-v1',
    seed: 7612,
    accentHex: '#b45309',
    eyebrow: 'ORIGINLAYER  ·  PATENT APPLICATION DETAILS',
    title1: 'APP. NO. 202641117426',
    title2: 'DR. E S MADHAN · GUIDE',
    subtitle: 'Co-Inventor: Aashish Kumar Mahato · Applicant: VIT',
    footer: 'Ordinary Application · Awaiting Examination · 40-Page Spec',
  });

  const root = new THREE.Group();
  root.position.set(14.5, 0.1, 15.5);
  root.rotation.y = -Math.PI + 0.42;

  const statueBaseY = buildPatentPedestalBase(
    root,
    mats,
    pMats,
    frontPlaqueMat,
    rearPlaqueMat,
    9311,
    ['hibiscus', 'marigold', 'marigold', 'hibiscus'],
    0.88,
  );

  const statue = new THREE.Group();
  statue.position.set(0, statueBaseY, -0.05);
  root.add(statue);

  // -------------------------------------------------------------------------
  // 1. LOWER TIER: BIG SCULPTED STONE, LEATHERETTE & TITANIUM FORENSIC CAMERA
  // -------------------------------------------------------------------------
  const cameraAssembly = buildSculptedForensicCamera(textures, mats, pMats);
  statue.add(cameraAssembly);

  // -------------------------------------------------------------------------
  // 2. DUAL FLANKING PROVENANCE LAYER GANTRY PILLARS (Anchoring Frame & Magnifier)
  // -------------------------------------------------------------------------
  for (const sx of [-1, 1] as const) {
    const gantry = new THREE.Group();
    gantry.position.set(sx * 1.18, 0, 0);

    const baseAnchor = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.88, 0.46),
      pMats.darkGraniteMat,
    );
    baseAnchor.position.set(0, 0.44, 0);
    baseAnchor.castShadow = true;
    baseAnchor.receiveShadow = true;
    gantry.add(baseAnchor);

    for (let tier = 0; tier < 3; tier++) {
      const tw = 0.34 - tier * 0.03;
      const th = 0.36;
      const td = 0.42 - tier * 0.03;
      const layerBlock = new THREE.Mesh(
        new THREE.BoxGeometry(tw, th, td),
        tier === 1 ? pMats.cobaltStoneMat : pMats.lightGraniteMat,
      );
      layerBlock.position.set(0, 1.06 + tier * 0.38, 0);
      layerBlock.castShadow = true;
      layerBlock.receiveShadow = true;

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(tw + 0.05, 0.05, td + 0.05),
        pMats.satinBrassMat,
      );
      cap.position.set(0, 1.26 + tier * 0.38, 0);
      gantry.add(layerBlock, cap);
    }

    const bridgeArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.16, 0.32),
      pMats.darkGraniteMat,
    );
    bridgeArm.position.set(-sx * 0.16, 1.62, 0);
    bridgeArm.castShadow = true;
    gantry.add(bridgeArm);

    statue.add(gantry);
  }

  // Central riser column above camera pentaprism hot-shoe supporting upper image frame
  const frameStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.24, 0.32),
    pMats.darkGraniteMat,
  );
  frameStem.position.set(0, 1.24, 0);
  frameStem.castShadow = true;
  statue.add(frameStem);

  // -------------------------------------------------------------------------
  // 3. UPPER TIER: PHOTOREALISTIC DIGITAL PHOTOGRAPH & FORENSIC LOCALIZATION
  // -------------------------------------------------------------------------
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0, 1.28, 0);
  statue.add(frameGroup);

  const frameOuter = new THREE.Shape();
  frameOuter.moveTo(-1.04, 0.0);
  frameOuter.lineTo(1.04, 0.0);
  frameOuter.lineTo(1.04, 1.28);
  frameOuter.quadraticCurveTo(1.04, 1.44, 0.88, 1.44);
  frameOuter.lineTo(-0.88, 1.44);
  frameOuter.quadraticCurveTo(-1.04, 1.44, -1.04, 1.28);
  frameOuter.closePath();

  const frameWindow = new THREE.Path();
  frameWindow.moveTo(-0.82, 0.18);
  frameWindow.lineTo(0.82, 0.18);
  frameWindow.lineTo(0.82, 1.26);
  frameWindow.lineTo(-0.82, 1.26);
  frameWindow.closePath();
  frameOuter.holes.push(frameWindow);

  addBeveledExtrusionWithCore(
    frameGroup,
    frameOuter,
    0.22,
    0.26,
    pMats.darkGraniteMat,
    pMats.lightGraniteMat,
    0,
  );

  // Recessed backing slab inside frame window
  const photoBacking = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 1.08, 0.14),
    pMats.darkGraniteMat,
  );
  photoBacking.position.set(0, 0.72, 0);
  photoBacking.castShadow = true;
  photoBacking.receiveShadow = true;
  frameGroup.add(photoBacking);

  // Photorealistic Golden-Hour Alpine & Observatory Forensic Relief Plates (Front & Back)
  const photoPlateMat = createForensicImagePlateMaterial(textures);
  const frontPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.04), photoPlateMat);
  frontPhoto.position.set(0, 0.72, 0.078);
  frontPhoto.receiveShadow = true;

  const rearPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.04), photoPlateMat);
  rearPhoto.rotation.y = Math.PI;
  rearPhoto.position.set(0, 0.72, -0.078);
  frameGroup.add(frontPhoto, rearPhoto);

  // Translucent 3D Forensic Heatmap Wafers + Precision Brass Corner Reticle Brackets
  // (Lets the realistic photograph shine cleanly through the localization region!)
  const glassTileGeo = new THREE.BoxGeometry(0.19, 0.16, 0.016);
  for (let tr = 0; tr < 2; tr++) {
    for (let tc = 0; tc < 2; tc++) {
      const tx = 0.28 + tc * 0.21;
      const ty = 0.86 + tr * 0.18;
      const fTile = new THREE.Mesh(glassTileGeo, pMats.heatmapOverlayGlassMat);
      fTile.position.set(tx, ty, 0.09);
      fTile.renderOrder = 2;

      const rTile = new THREE.Mesh(glassTileGeo, pMats.heatmapOverlayGlassMat);
      rTile.position.set(-tx, ty, -0.09);
      rTile.renderOrder = 2;
      frameGroup.add(fTile, rTile);
    }
  }

  // 3D Brass & Amber Targeting Reticle Corner L-Brackets around Localized Zone (Front & Back)
  for (const zSign of [1, -1] as const) {
    const cx = zSign * 0.385;
    const cy = 0.95;
    for (const bxSign of [-1, 1] as const) {
      for (const bySign of [-1, 1] as const) {
        const hBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.018, 0.022),
          pMats.amberStoneMat,
        );
        hBar.position.set(cx + bxSign * 0.21, cy + bySign * 0.21, zSign * 0.096);
        const vBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.09, 0.022),
          pMats.amberStoneMat,
        );
        vBar.position.set(cx + bxSign * 0.246, cy + bySign * 0.174, zSign * 0.096);
        frameGroup.add(hBar, vBar);
      }
    }
  }

  // Sculpted Machined Satin-Brass Corner Gussets + Brushed Titanium Hex Rivets (Zero Z-fighting!)
  for (const sx of [-1, 1] as const) {
    for (const sy of [-1, 1] as const) {
      const cx = sx * 0.84;
      const cy = sy < 0 ? 0.16 : 1.28;
      const hArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.075, 0.35),
        pMats.satinBrassMat,
      );
      hArm.position.set(cx - sx * 0.04, cy, 0);
      hArm.castShadow = true;

      const vArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.22, 0.35),
        pMats.satinBrassMat,
      );
      vArm.position.set(cx, cy - sy * 0.04, 0);
      vArm.castShadow = true;

      const cornerRivet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.375, 6),
        pMats.brushedTitaniumMat,
      );
      cornerRivet.rotation.x = Math.PI / 2;
      cornerRivet.position.set(cx, cy, 0);
      frameGroup.add(hArm, vArm, cornerRivet);
    }
  }

  // -------------------------------------------------------------------------
  // 4. SCULPTED 3D ARTICULATED BRASS & STONE FORENSIC MAGNIFYING GLASS
  //    Cleanly anchored onto the Gantry Shoulder Boss (x = ±1.18, y = 1.06)!
  // -------------------------------------------------------------------------
  for (const sideSign of [1, -1] as const) {
    const loupeGroup = new THREE.Group();
    loupeGroup.position.set(sideSign * 0.36, 2.22, sideSign * 0.22);
    if (sideSign < 0) {
      loupeGroup.rotation.y = Math.PI;
    }

    // Lathe-Turned Multi-Step Brass & Dark-Granite Optical Loupe Bezel
    const bezelProfile = [
      new THREE.Vector2(0.32, -0.05),
      new THREE.Vector2(0.39, -0.04),
      new THREE.Vector2(0.415, 0.0),
      new THREE.Vector2(0.395, 0.05),
      new THREE.Vector2(0.325, 0.06),
      new THREE.Vector2(0.32, -0.05),
    ];
    const bezelGeo = new THREE.LatheGeometry(bezelProfile, 32);
    bezelGeo.rotateX(Math.PI / 2);
    const bezelMesh = new THREE.Mesh(bezelGeo, pMats.darkGraniteMat);
    bezelMesh.castShadow = true;

    const brassRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.378, 0.022, 10, 32),
      pMats.satinBrassMat,
    );
    brassRim.position.z = 0.048;

    const titaniumInnerBezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.335, 0.012, 8, 32),
      pMats.brushedTitaniumMat,
    );
    titaniumInnerBezel.position.z = 0.042;

    const scanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.318, 0.008, 8, 32),
      pMats.cyanStoneMat,
    );
    scanRing.position.z = 0.032;

    // 24 Knurled Perimeter Micro-Ticks + 4 Cardinal Brass Sighting Markers
    for (let k = 0; k < 24; k++) {
      const ka = (k / 24) * Math.PI * 2;
      const major = k % 6 === 0;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(major ? 0.026 : 0.014, major ? 0.062 : 0.032, 0.026),
        major ? pMats.satinBrassMat : pMats.brushedTitaniumMat,
      );
      tick.position.set(Math.cos(ka) * 0.378, Math.sin(ka) * 0.378, 0.062);
      tick.rotation.z = ka - Math.PI / 2;
      loupeGroup.add(tick);
    }

    // Crystal-Clear Optical Magnifier Lens + Subtle Etched Crosshair Hairlines
    const lensMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.31, 24, 16),
      pMats.lensGlassMat,
    );
    lensMesh.scale.set(1, 1, 0.16);
    lensMesh.renderOrder = 4;
    lensMesh.userData.nonCollidable = true;

    const reticleRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.005, 6, 28),
      pMats.cyanCrystalMat,
    );
    reticleRing.position.z = 0.025;
    loupeGroup.add(reticleRing);

    // Articulated Brass Gooseneck Arm + Machined Knuckle Hinge -> Gantry Shoulder Boss (x = +0.82, y = -1.16, z = -0.22 in loupeGroup space!)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, -0.28, 0.0),
      new THREE.Vector3(0.54, -0.58, -0.06),
      new THREE.Vector3(0.76, -0.88, -0.14),
      new THREE.Vector3(0.82, -1.16, -0.22),
    ]);
    const handleRod = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 18, 0.044, 12, false),
      pMats.satinBrassMat,
    );
    handleRod.castShadow = true;

    const collarSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.07, 0.14, 14),
      pMats.darkGraniteMat,
    );
    collarSleeve.position.set(0.35, -0.36, -0.015);
    collarSleeve.rotation.z = 0.68;

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 14, 12),
      pMats.brushedTitaniumMat,
    );
    elbowJoint.position.set(0.56, -0.61, -0.065);
    const elbowThumbScrew = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.09, 12),
      pMats.satinBrassMat,
    );
    elbowThumbScrew.rotation.x = Math.PI / 2;
    elbowThumbScrew.position.set(0.56, -0.61, -0.065);

    const gantryShoulderBoss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.14, 14),
      pMats.brushedTitaniumMat,
    );
    gantryShoulderBoss.rotation.z = Math.PI / 2;
    gantryShoulderBoss.position.set(0.82, -1.16, -0.22);
    gantryShoulderBoss.castShadow = true;

    loupeGroup.add(
      bezelMesh,
      brassRim,
      titaniumInnerBezel,
      scanRing,
      lensMesh,
      handleRod,
      collarSleeve,
      elbowJoint,
      elbowThumbScrew,
      gantryShoulderBoss,
    );
    statue.add(loupeGroup);
  }

  // -------------------------------------------------------------------------
  // 5. SWEEPING PROVENANCE RIBBONS & CROWN APERTURE SEAL
  // -------------------------------------------------------------------------
  for (const side of [-1, 1] as const) {
    const outerRibbon = new THREE.Shape();
    outerRibbon.moveTo(side * 1.18, 1.98);
    outerRibbon.lineTo(side * 1.0, 1.98);
    outerRibbon.bezierCurveTo(side * 0.98, 2.38, side * 0.68, 2.74, side * 0.24, 2.9);
    outerRibbon.lineTo(side * 0.34, 3.02);
    outerRibbon.bezierCurveTo(side * 0.86, 2.82, side * 1.18, 2.42, side * 1.18, 1.98);

    addBeveledExtrusionWithCore(
      statue,
      outerRibbon,
      0.14,
      0.18,
      pMats.darkGraniteMat,
      side < 0 ? pMats.cobaltStoneMat : pMats.cyanStoneMat,
      0,
    );

    const innerRibbon = new THREE.Shape();
    innerRibbon.moveTo(side * 0.84, 2.71);
    innerRibbon.lineTo(side * 0.66, 2.71);
    innerRibbon.bezierCurveTo(side * 0.48, 2.8, side * 0.34, 2.86, side * 0.18, 2.9);
    innerRibbon.lineTo(side * 0.25, 2.99);
    innerRibbon.bezierCurveTo(side * 0.5, 2.92, side * 0.68, 2.84, side * 0.84, 2.71);

    addBeveledExtrusionWithCore(
      statue,
      innerRibbon,
      0.1,
      0.16,
      pMats.darkGraniteMat,
      pMats.amberStoneMat,
      0,
    );
  }

  const apertureCollar = new THREE.Group();
  apertureCollar.position.set(0, 2.94, 0);
  statue.add(apertureCollar);

  const outerIrisRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.05, 10, 28),
    pMats.darkGraniteMat,
  );
  outerIrisRing.castShadow = true;
  apertureCollar.add(outerIrisRing);

  const irisBrassTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.016, 8, 28),
    pMats.satinBrassMat,
  );
  irisBrassTrim.position.z = 0.046;
  const irisBrassTrimBack = irisBrassTrim.clone();
  irisBrassTrimBack.position.z = -0.046;
  apertureCollar.add(irisBrassTrim, irisBrassTrimBack);

  const bladeGeo = new THREE.BoxGeometry(0.13, 0.052, 0.026);
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const blade = new THREE.Mesh(
      bladeGeo,
      b % 2 === 0 ? pMats.brushedTitaniumMat : pMats.satinBrassMat,
    );
    blade.position.set(Math.cos(ba) * 0.2, Math.sin(ba) * 0.2, 0);
    blade.rotation.z = ba + 0.52;
    apertureCollar.add(blade);
  }

  const prismRotor = new THREE.Group();
  prismRotor.position.set(0, 2.94, 0);
  prismRotor.userData.noMerge = true;

  const sourcePrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.135, 0),
    pMats.cyanCrystalMat,
  );
  sourcePrism.scale.set(0.9, 1.25, 0.9);
  sourcePrism.castShadow = true;

  const scanCrownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.015, 8, 24),
    pMats.satinBrassMat,
  );
  scanCrownRing.rotation.x = Math.PI / 3;

  prismRotor.add(sourcePrism, scanCrownRing);
  prismRotor.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed;
    sourcePrism.rotation.y = t * 0.9;
    scanCrownRing.rotation.y = -t * 0.65;
    scanCrownRing.rotation.z = Math.sin(t * 0.8) * 0.22;
  };
  statue.add(prismRotor);
  animatedNodes.push(prismRotor);

  return { root, animatedNodes };
}
