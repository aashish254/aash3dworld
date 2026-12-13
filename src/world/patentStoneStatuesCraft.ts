import { mulberry32 } from './mathCraft';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { addGroundedLeafyShrub } from './botanicalCraft';
import { attachVirtualBeaconLight } from './heritageLanternCraft';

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

  // Refined creamy Statuario Carrara marble texture (soft mineral clouds, zero squiggle stripes)
  const carraraMarbleTex = getCachedTexture('patent-statue-statuario-marble-v5', () => {
    const size = 512;
    const [c, ctx] = makeCanvas(size, size);
    const rand = mulberry32(8841);
    const img = ctx.createImageData(size, size);
    const d = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * Math.PI * 2;
        const v = (y / size) * Math.PI * 2;
        // Soft multi-frequency isotropic marble clouds without repetitive dark lines
        const cloud =
          Math.sin(u * 2 + Math.cos(v * 2) * 0.7) * 2.2 +
          Math.cos(v * 3 + Math.sin(u * 3) * 0.6) * 1.6 +
          Math.sin(u * 5 - v * 4) * 0.9;
        const wisp = Math.pow(
          Math.max(0, Math.sin(u * 1.0 + v * 1.0 + Math.cos(u * 2 - v * 2) * 0.8 + cloud * 0.08)),
          6.0,
        );
        const fineGrain = (rand() - 0.5) * 2.4;

        const wispDip = wisp * 4.5;
        const baseR = 245 - wispDip + cloud + fineGrain;
        const baseG = 242 - wispDip * 1.03 + cloud + fineGrain;
        const baseB = 236 - wispDip * 0.98 + cloud + fineGrain;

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

  const carraraMarbleMat = getCachedMaterial(textures, 'patent-carrara-marble-mat-v5', () =>
    new THREE.MeshPhysicalMaterial({
      map: carraraMarbleTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.0016,
      roughness: 0.36,
      metalness: 0.02,
      clearcoat: 0.24,
      clearcoatRoughness: 0.38,
      sheen: 0.22,
      sheenRoughness: 0.54,
      sheenColor: new THREE.Color(0xfff6ea),
    }),
  );

  const sculptedMarbleMat = getCachedMaterial(textures, 'patent-sculpted-marble-vertex-mat-v5', () =>
    new THREE.MeshPhysicalMaterial({
      map: carraraMarbleTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.0014,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
      sheen: 0.24,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color(0xfff7ed),
      vertexColors: true,
    }),
  );

  const sculptedHairMarbleMat = getCachedMaterial(textures, 'patent-sculpted-hair-marble-mat-v5', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f0e8,
      map: carraraMarbleTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.0028,
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.14,
      clearcoatRoughness: 0.46,
      sheen: 0.16,
      sheenRoughness: 0.62,
      vertexColors: true,
    }),
  );

  const sculptedWindStoneMat = getCachedMaterial(textures, 'patent-sculpted-wind-stone-mat-v4', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      map: carraraMarbleTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.002,
      roughness: 0.26,
      metalness: 0.08,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.09,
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
    sculptedHairMarbleMat,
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

  // Vertical corner granite pilasters spanning full pedH height flush from stepCornice to pedCap
  for (const px of [-pedW * 0.5 + 0.06, pedW * 0.5 - 0.06]) {
    for (const pz of [-pedD * 0.5 + 0.04, pedD * 0.5 - 0.04]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, pedH, 0.14),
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
    attachVirtualBeaconLight(root, ux, 0.56, 1.22, {
      color: 0xffc66e,
      distance: 12,
      decay: 1.55,
      intensityScale: 1.9,
      warmFlicker: false,
      flickerAmp: 0,
    });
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
 *  - Left: Exact Sculpted Statuario Carrara Marble Speaking-Head Silhouette Statue facing +X
 *          (precision pixel-profiled cranium, nose, lips, open mouth cavity, jawline & cylindrical neck)
 *  - Center: 3 crisp capsule-ended radiating breath rays matching the reference angles + drifting VOC biomarker orbs
 *  - Right: Flared Brushed-Titanium Intake Funnel -> Secured 6-Channel Breath Sensor Array Analyzer
 *           with cryptographic padlock shield & Front/Rear live OLED diagnostic displays
 *  - Crown: Architectural Cryptographic Gateway Arch + Fiber-Optic Conduit -> Animated GenAI Diagnostic Crystal
 */

function evalPchipProfile(
  pts: ReadonlyArray<readonly [number, number]>,
  v: number,
  zeroEndTangent = false,
): number {
  const n = pts.length;
  if (v <= pts[0][0]) return pts[0][1];
  if (v >= pts[n - 1][0]) return pts[n - 1][1];

  const d: number[] = new Array(n - 1);
  const h: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = pts[i + 1][0] - pts[i][0];
    d[i] = (pts[i + 1][1] - pts[i][1]) / Math.max(1e-6, h[i]);
  }

  const m: number[] = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = zeroEndTangent ? 0 : d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }

  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    if (v >= pts[i][0] && v <= pts[i + 1][0]) {
      idx = i;
      break;
    }
  }

  const span = Math.max(1e-6, h[idx]);
  const t = (v - pts[idx][0]) / span;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * pts[idx][1] +
    (t3 - 2 * t2 + t) * span * m[idx] +
    (-2 * t3 + 3 * t2) * pts[idx + 1][1] +
    (t3 - t2) * span * m[idx + 1]
  );
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function gBell(x: number, center: number, sigma: number): number {
  const d = (x - center) / sigma;
  return Math.exp(-(d * d));
}

/**
 * Exact 120-point arc-length-sampled normalized boundary contour `(xN, yN in [0..1])` traced directly
 * from `image_c4a22801.png` (`aspect = 384 / 474 = 0.81013`) with subtle anti-staircase smoothing
 * and sharp bottom neck corners preserved at `yN = 0`.
 */
const SPEAK_HEAD_HEIGHT = 0.78;
const SPEAK_HEAD_WIDTH = SPEAK_HEAD_HEIGHT * (384 / 474); // ~0.6319m
const SPEAK_NECK_CENTER_NORM = 0.5095; // midpoint of neck base [0.313, 0.706]

const SPEAK_CONTOUR_NORM: ReadonlyArray<readonly [number, number]> = [
  [0.4557, 0.9992], [0.4850, 0.9985], [0.5144, 0.9979], [0.5437, 0.9951], [0.5728, 0.9913],
  [0.6018, 0.9859], [0.6305, 0.9793], [0.6587, 0.9710], [0.6864, 0.9609], [0.7135, 0.9494],
  [0.7397, 0.9359], [0.7649, 0.9206], [0.7886, 0.9033], [0.8106, 0.8837], [0.8309, 0.8624],
  [0.8487, 0.8390], [0.8642, 0.8139], [0.8773, 0.7875], [0.8870, 0.7597], [0.8934, 0.7311],
  [0.8958, 0.7020], [0.8957, 0.6725], [0.8932, 0.6433], [0.8967, 0.6144], [0.9149, 0.5916],
  [0.9381, 0.5735], [0.9628, 0.5574], [0.9859, 0.5394], [0.9998, 0.5142], [0.9868, 0.4882],
  [0.9636, 0.4702], [0.9542, 0.4449], [0.9661, 0.4183], [0.9540, 0.3937], [0.9266, 0.3831],
  [0.8981, 0.3757], [0.8693, 0.3693], [0.8414, 0.3605], [0.8517, 0.3413], [0.8810, 0.3397],
  [0.9104, 0.3399], [0.9397, 0.3418], [0.9624, 0.3273], [0.9527, 0.3000], [0.9453, 0.2724],
  [0.9479, 0.2432], [0.9477, 0.2144], [0.9346, 0.1884], [0.9118, 0.1705], [0.8833, 0.1633],
  [0.8541, 0.1603], [0.8249, 0.1573], [0.7957, 0.1542], [0.7665, 0.1503], [0.7381, 0.1428],
  [0.7173, 0.1228], [0.7087, 0.0947], [0.7057, 0.0656], [0.7057, 0.0361], [0.7057, 0.0066],
  [0.6829, 0.0000], [0.6534, 0.0000], [0.6240, 0.0000], [0.5945, 0.0000], [0.5650, 0.0000],
  [0.5356, 0.0000], [0.5061, 0.0000], [0.4766, 0.0000], [0.4472, 0.0000], [0.4177, 0.0000],
  [0.3882, 0.0000], [0.3588, 0.0000], [0.3293, 0.0000], [0.3146, 0.0124], [0.3172, 0.0415],
  [0.3177, 0.0710], [0.3177, 0.1004], [0.3149, 0.1296], [0.3048, 0.1570], [0.2877, 0.1809],
  [0.2680, 0.2028], [0.2468, 0.2232], [0.2252, 0.2431], [0.2031, 0.2626], [0.1811, 0.2822],
  [0.1600, 0.3027], [0.1388, 0.3230], [0.1184, 0.3443], [0.0988, 0.3663], [0.0805, 0.3893],
  [0.0633, 0.4133], [0.0478, 0.4383], [0.0338, 0.4642], [0.0226, 0.4914], [0.0130, 0.5192],
  [0.0058, 0.5477], [0.0026, 0.5768], [0.0000, 0.6060], [0.0010, 0.6353], [0.0051, 0.6643],
  [0.0102, 0.6931], [0.0167, 0.7218], [0.0263, 0.7496], [0.0375, 0.7768], [0.0509, 0.8030],
  [0.0664, 0.8280], [0.0843, 0.8514], [0.1041, 0.8732], [0.1258, 0.8931], [0.1497, 0.9103],
  [0.1746, 0.9260], [0.2001, 0.9407], [0.2264, 0.9540], [0.2537, 0.9651], [0.2815, 0.9748],
  [0.3099, 0.9824], [0.3388, 0.9882], [0.3679, 0.9925], [0.3971, 0.9958], [0.4264, 0.9979],
];

/**
 * Sculpts a silky-smooth, museum-grade 3D Statuario Carrara marble Speaking-Head Sculpture:
 *  - Exact silhouette (`100%` matching `image_c4a22801.png`) extracted via boundary-conforming
 *    Marching Triangles along the zero-SDF contour (zero pixel stairs, zero mouth slit tears).
 *  - Smooth 3D thickness `z(x, y) = sqrt(h(x, y))` solved via Shortley-Weller curved-boundary
 *    Poisson SOR (`∇²h = -C`), giving C∞-smooth rounded cranium, cheeks, nose, lips & cylindrical neck
 *    with G1 tangent continuity across the perimeter (zero crown rings, zero cheek creases!).
 */
function sculptExactSpeakingHeadStatueGeometry(): THREE.BufferGeometry {
  const poly = SPEAK_CONTOUR_NORM.map(([xN, yN]) => [
    (xN - SPEAK_NECK_CENTER_NORM) * SPEAK_HEAD_WIDTH,
    yN * SPEAK_HEAD_HEIGHT,
  ] as const);
  const nPoly = poly.length;

  // Grid spans bounding box of head with 1-cell margin on sides & top, exact y = 0 at iy = 0
  const nx = 108;
  const ny = 132;
  const xMin = -0.336;
  const xMax = 0.324;
  const yMin = 0.0;
  const yMax = SPEAK_HEAD_HEIGHT + 0.012;
  const dx = (xMax - xMin) / nx;
  const dy = (yMax - yMin) / ny;
  const cols = nx + 1;

  const isInsidePoly = (px: number, py: number): boolean => {
    const testY = py <= 0.0004 ? 0.0004 : py;
    let inside = false;
    for (let i = 0, j = nPoly - 1; i < nPoly; j = i++) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      const intersect =
        yi > testY !== yj > testY &&
        px < ((xj - xi) * (testY - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const distToBoundary = (px: number, py: number, excludeNeckFloor: boolean): number => {
    let minD2 = Infinity;
    for (let i = 0; i < nPoly; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % nPoly];
      if (excludeNeckFloor && a[1] < 0.0005 && b[1] < 0.0005) continue;
      const vx = b[0] - a[0];
      const vy = b[1] - a[1];
      const wx = px - a[0];
      const wy = py - a[1];
      const len2 = vx * vx + vy * vy;
      const t = len2 > 1e-12 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
      const cx = a[0] + vx * t - px;
      const cy = a[1] + vy * t - py;
      const d2 = cx * cx + cy * cy;
      if (d2 < minD2) minD2 = d2;
    }
    return Math.sqrt(minD2);
  };

  const sdf = new Float64Array(cols * (ny + 1));
  const hField = new Float64Array(cols * (ny + 1));
  for (let iy = 0; iy <= ny; iy++) {
    const gy = yMin + iy * dy;
    for (let ix = 0; ix <= nx; ix++) {
      const gx = xMin + ix * dx;
      const idx = iy * cols + ix;
      const inside = isInsidePoly(gx, gy);
      const dist = distToBoundary(gx, gy, inside);
      // Avoid exact 0 on grid nodes so crossing interpolation is unambiguous
      let s = inside ? Math.max(1e-5, dist) : -Math.max(1e-5, dist);
      if (iy === 0 && !inside) s = -Math.max(0.002, dist);
      sdf[idx] = s;
      hField[idx] = s > 0 ? s * 0.12 : 0;
    }
  }

  // Shortley-Weller Poisson SOR (`∇²h = -C`) with vertical Neumann symmetry at neck base `iy = 0`
  const invDx2 = 1 / (dx * dx);
  const invDy2 = 1 / (dy * dy);
  const omega = 1.66;
  const maxIter = 120;

  for (let iter = 0; iter < maxIter; iter++) {
    for (let iy = 0; iy <= ny; iy++) {
      for (let ix = 1; ix < nx; ix++) {
        const idx = iy * cols + ix;
        const s = sdf[idx];
        if (s <= 0) continue;

        let rhs = 1.0;
        let denom = 0;

        // Left & Right
        for (const nIdx of [idx - 1, idx + 1]) {
          const sN = sdf[nIdx];
          if (sN > 0) {
            rhs += hField[nIdx] * invDx2;
            denom += invDx2;
          } else {
            const theta = Math.max(0.08, s / (s - sN));
            denom += invDx2 / theta;
          }
        }

        // Down (`iy === 0` mirrors `iy === 1` so neck rises cleanly as a vertical column!)
        if (iy === 0) {
          const nIdx = cols + ix;
          if (sdf[nIdx] > 0) {
            rhs += hField[nIdx] * invDy2;
          }
          denom += invDy2;
        } else {
          const nIdx = idx - cols;
          const sN = sdf[nIdx];
          if (sN > 0) {
            rhs += hField[nIdx] * invDy2;
            denom += invDy2;
          } else {
            const theta = Math.max(0.08, s / (s - sN));
            denom += invDy2 / theta;
          }
        }

        // Up
        if (iy < ny) {
          const nIdx = idx + cols;
          const sN = sdf[nIdx];
          if (sN > 0) {
            rhs += hField[nIdx] * invDy2;
            denom += invDy2;
          } else {
            const theta = Math.max(0.08, s / (s - sN));
            denom += invDy2 / theta;
          }
        } else {
          denom += invDy2;
        }

        const target = rhs / denom;
        hField[idx] = Math.max(0, hField[idx] + omega * (target - hField[idx]));
      }
    }
  }

  let maxH = 0;
  for (let i = 0; i < hField.length; i++) {
    if (hField[i] > maxH) maxH = hField[i];
  }
  const targetMaxZ = 0.172;
  const hScale = maxH > 1e-9 ? (targetMaxZ * targetMaxZ) / maxH : 1;

  // Build deduplicated boundary-conforming Marching Triangles mesh for `+Z` & `-Z`
  const frontPos: number[] = [];
  const frontIdxMap = new Map<string, number>();
  const isBoundaryVert: boolean[] = [];
  const bottomBoundaryPair = new Map<number, number>(); // key = ix*1000+iy -> vertIndex

  const addFrontVert = (
    key: string,
    x: number,
    y: number,
    z: number,
    isBound: boolean,
    neckBottomXSort?: number,
  ): number => {
    const existing = frontIdxMap.get(key);
    if (existing !== undefined) return existing;
    const idx = frontPos.length / 3;
    frontPos.push(x, y, z);
    isBoundaryVert.push(isBound);
    frontIdxMap.set(key, idx);
    if (neckBottomXSort !== undefined) {
      bottomBoundaryPair.set(Math.round(neckBottomXSort * 100000), idx);
    }
    return idx;
  };

  const getNodeVert = (ix: number, iy: number): number => {
    const idx = iy * cols + ix;
    const z = Math.sqrt(Math.max(0, hField[idx] * hScale));
    const gx = xMin + ix * dx;
    const gy = yMin + iy * dy;
    return addFrontVert(`N_${ix}_${iy}`, gx, gy, z, false, iy === 0 ? gx : undefined);
  };

  const getEdgeVert = (
    ix0: number,
    iy0: number,
    ix1: number,
    iy1: number,
  ): number => {
    const aIsMin = ix0 < ix1 || (ix0 === ix1 && iy0 < iy1);
    const ax = aIsMin ? ix0 : ix1;
    const ay = aIsMin ? iy0 : iy1;
    const bx = aIsMin ? ix1 : ix0;
    const by = aIsMin ? iy1 : iy0;
    const key = `E_${ax}_${ay}_${bx}_${by}`;
    const existing = frontIdxMap.get(key);
    if (existing !== undefined) return existing;

    const sA = sdf[ay * cols + ax];
    const sB = sdf[by * cols + bx];
    const t = Math.max(0, Math.min(1, sA / (sA - sB)));
    const vx = xMin + (ax + (bx - ax) * t) * dx;
    const vy = yMin + (ay + (by - ay) * t) * dy;
    return addFrontVert(key, vx, vy, 0, true, ay === 0 && by === 0 ? vx : undefined);
  };

  const frontTris: number[] = [];

  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const c: ReadonlyArray<readonly [number, number]> = [
        [ix, iy],
        [ix + 1, iy],
        [ix + 1, iy + 1],
        [ix, iy + 1],
      ];
      const s = c.map(([cx, cy]) => sdf[cy * cols + cx]);
      const polyIds: number[] = [];

      for (let e = 0; e < 4; e++) {
        const [ax, ay] = c[e];
        const [bx, by] = c[(e + 1) % 4];
        const sA = s[e];
        const sB = s[(e + 1) % 4];
        if (sA >= 0) polyIds.push(getNodeVert(ax, ay));
        if ((sA >= 0) !== (sB >= 0)) polyIds.push(getEdgeVert(ax, ay, bx, by));
      }

      if (polyIds.length >= 3) {
        for (let k = 1; k < polyIds.length - 1; k++) {
          frontTris.push(polyIds[0], polyIds[k], polyIds[k + 1]);
        }
      }
    }
  }

  // Assemble unified vertex buffer:
  //   - Boundary `z = 0` vertices are SHARED between `+Z` and `-Z` shells for seamless G1 normals!
  //   - Interior `z > 0` vertices get `-Z` mirrored twins (`backVertMap`)
  //   - Plus 1 solid neck base center vertex `(0, 0, 0)`
  const allPos: number[] = [...frontPos];
  const backVertMap = new Array<number>(frontPos.length / 3);
  for (let i = 0; i < isBoundaryVert.length; i++) {
    if (isBoundaryVert[i]) {
      backVertMap[i] = i;
    } else {
      const bIdx = allPos.length / 3;
      allPos.push(frontPos[i * 3], frontPos[i * 3 + 1], -frontPos[i * 3 + 2]);
      backVertMap[i] = bIdx;
    }
  }

  const indices: number[] = [...frontTris];
  for (let i = 0; i < frontTris.length; i += 3) {
    indices.push(
      backVertMap[frontTris[i]],
      backVertMap[frontTris[i + 2]],
      backVertMap[frontTris[i + 1]],
    );
  }

  // Solid flat bottom cap at y = 0 connecting neck base ring to (0, 0, 0)
  const neckCenterIdx = allPos.length / 3;
  allPos.push(0, 0, 0);
  const bottomSorted = Array.from(bottomBoundaryPair.entries())
    .sort((a, b) => a[0] - b[0])
    .map((e) => e[1]);
  if (bottomSorted.length >= 2) {
    // Walk around neck ellipse: left -> +Z -> right -> -Z -> left
    for (let i = 0; i < bottomSorted.length - 1; i++) {
      const a = bottomSorted[i];
      const b = bottomSorted[i + 1];
      indices.push(neckCenterIdx, b, a);
      const aBack = backVertMap[a];
      const bBack = backVertMap[b];
      if (aBack !== a || bBack !== b) {
        indices.push(neckCenterIdx, aBack, bBack);
      }
    }
  }

  const vCount = allPos.length / 3;
  const colors = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  for (let i = 0; i < vCount; i++) {
    const vx = allPos[i * 3];
    const vy = allPos[i * 3 + 1];
    const vz = allPos[i * 3 + 2];

    let shade = 0.985;
    // Soft ambient marble recess only inside the deep mouth pocket (between lips)
    const mouthProx =
      Math.exp(-Math.pow((vy - 0.278) / 0.024, 2)) *
      smoothstep01(0.28, 0.20, vx) *
      smoothstep01(0.15, 0.22, vx);
    const frontRimFade = 1 - Math.min(1, Math.abs(vz) / 0.075);
    shade -= mouthProx * frontRimFade * 0.085;

    // Gentle grounding tone right along neck base collar
    shade -= smoothstep01(0.035, 0.0, vy) * 0.02;

    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade * 0.994;

    uvs[i * 2] = (vx / SPEAK_HEAD_WIDTH + 0.5) * 1.6;
    uvs[i * 2 + 1] = (vy / SPEAK_HEAD_HEIGHT) * 1.6;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(allPos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Enforce razor-clean zero-Z outward tangent normals along the shared perimeter seam
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < isBoundaryVert.length; i++) {
    if (!isBoundaryVert[i]) continue;
    const nx0 = norm.getX(i);
    const ny0 = norm.getY(i);
    const len = Math.hypot(nx0, ny0);
    if (len > 1e-6) {
      norm.setXYZ(i, nx0 / len, ny0 / len, 0);
    }
  }
  norm.needsUpdate = true;
  return geo;
}

/**
 * Adds a uniform vertex-color attribute onto standard Three.js BufferGeometries
 * so capsule breath rays render cleanly under `sculptedWindStoneMat` (`vertexColors: true`).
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
 * High-detail silicon & gold MEMS interdigitated-electrode sensor die texture
 * recessed behind sapphire glass in each of the 6 B-SAFE.AI VOC gas channels.
 */
function createBsafeSensorDieMaterial(
  textures: ProceduralTextureSet,
  spec: {
    key: string;
    channelCode: string;
    analyte: string;
    accentHex: string;
    glowHex: string;
  },
): THREE.MeshStandardMaterial {
  const s = 256;
  const tex = getCachedTexture(spec.key, () => {
    const [c, ctx] = makeCanvas(s, s);
    const cx = s / 2;
    const cy = s / 2;

    ctx.fillStyle = '#0c1118';
    ctx.fillRect(0, 0, s, s);

    const waferGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, s * 0.48);
    waferGrad.addColorStop(0, '#1e293b');
    waferGrad.addColorStop(0.68, '#0f172a');
    waferGrad.addColorStop(1, '#070b11');
    ctx.fillStyle = waferGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.47, 0, Math.PI * 2);
    ctx.fill();

    // Outer gold ceramic package ring & micro bond pads
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.43, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = cx + Math.cos(a) * 96;
      const py = cy + Math.sin(a) * 96;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = '#e2b857';
      ctx.fillRect(-5, -3, 10, 6);
      ctx.strokeStyle = 'rgba(248, 214, 126, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(-28, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Active metal-oxide sensing substrate glow well
    const coreGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 66);
    coreGrad.addColorStop(0, spec.glowHex);
    coreGrad.addColorStop(0.55, spec.accentHex);
    coreGrad.addColorStop(1, '#111827');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp interdigitated gold comb micro-electrodes across the MOX film
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.82)';
    ctx.lineWidth = 2.2;
    for (let k = -4; k <= 4; k++) {
      const y = cy + k * 10;
      const halfSpan = Math.sqrt(Math.max(0, 52 * 52 - (k * 10) * (k * 10)));
      if (halfSpan > 12) {
        ctx.beginPath();
        if (k % 2 === 0) {
          ctx.moveTo(cx - halfSpan, y);
          ctx.lineTo(cx + halfSpan * 0.72, y);
        } else {
          ctx.moveTo(cx - halfSpan * 0.72, y);
          ctx.lineTo(cx + halfSpan, y);
        }
        ctx.stroke();
      }
    }

    // Center micro-heater ring
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Channel code & biomarker label along bezel track
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px monospace';
    ctx.fillText(spec.channelCode, cx, cy - 82);
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(spec.analyte, cx, cy + 82);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `${spec.key}-mat`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(spec.glowHex),
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.52,
    }),
  );
}

/**
 * Generates the central circular optical grating & telemetry dial for the 6-channel drum hub.
 */
function createBsafeHubSpectrometerMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const s = 512;
  const tex = getCachedTexture('bsafe-hub-spectrometer-v1', () => {
    const [c, ctx] = makeCanvas(s, s);
    const cx = s / 2;
    const cy = s / 2;

    const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, s * 0.5);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(0.88, '#111827');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Concentric optical diffraction rings
    for (const r of [226, 206, 174, 146, 114]) {
      ctx.strokeStyle = r === 226 || r === 146 ? '#d4a64a' : 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = r === 226 ? 5 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 60 fine vernier ticks around perimeter
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const r1 = major ? 186 : 194;
      const r2 = 204;
      ctx.strokeStyle = major ? '#fbbf24' : '#94a3b8';
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    // 6 radial gold PCB trace pads pointing toward channels at 30 + k*60 deg
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
      ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('B-SAFE.AI', cx, cy - 126);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('6-CH VOC ARRAY', cx, cy + 126);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'bsafe-hub-spectrometer-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.3,
      metalness: 0.56,
    }),
  );
}

/**
 * Generates a stainless-steel micro-perforated HEPA / activated-carbon intake baffle texture.
 */
function createBsafeIntakeGrilleMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const s = 512;
  const tex = getCachedTexture('bsafe-intake-grille-v1', () => {
    const [c, ctx] = makeCanvas(s, s);
    const cx = s / 2;
    const cy = s / 2;

    const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, s * 0.5);
    bg.addColorStop(0, '#475569');
    bg.addColorStop(0.65, '#334155');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Micro-perforation holes arranged in concentric polar rings
    ctx.fillStyle = '#090d14';
    for (let ring = 26; ring <= 232; ring += 16) {
      const count = Math.max(8, Math.round((2 * Math.PI * ring) / 16));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (ring % 32 === 0 ? 0.1 : 0);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * ring, cy + Math.sin(a) * ring, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Concentric machined reinforcing ribs
    for (const r of [96, 172, 238]) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'bsafe-intake-grille-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
}

/**
 * Generates the CNC-engraved cryptographic HSM faceplate on the monument padlock.
 */
function createBsafePadlockShieldMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const s = 256;
  const tex = getCachedTexture('bsafe-padlock-hsm-plate-v1', () => {
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, s - 20, s - 20);

    // Corner Torx fasteners
    for (const [fx, fy] of [
      [26, 26],
      [s - 26, 26],
      [26, s - 26],
      [s - 26, s - 26],
    ]) {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(fx, fy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('AES-256-GCM', s / 2, 62);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ZERO-TRUST HSM', s / 2, 104);

    // Shield emblem
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s / 2, 132);
    ctx.lineTo(s / 2 + 34, 146);
    ctx.lineTo(s / 2 + 28, 188);
    ctx.lineTo(s / 2, 212);
    ctx.lineTo(s / 2 - 28, 188);
    ctx.lineTo(s / 2 - 34, 146);
    ctx.closePath();
    ctx.stroke();

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'bsafe-padlock-hsm-plate-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.45,
    }),
  );
}

/**
 * Generates the side analog Bourdon breath-flow / differential-pressure gauge dial.
 */
function createBsafeGaugeDialMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const s = 256;
  const tex = getCachedTexture('bsafe-flow-gauge-dial-v1', () => {
    const [c, ctx] = makeCanvas(s, s);
    const cx = s / 2;
    const cy = s / 2;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Nominal green breath-flow zone + high red zone arcs
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, Math.PI * 0.92, Math.PI * 1.65);
    ctx.stroke();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, Math.PI * 1.68, Math.PI * 2.15);
    ctx.stroke();

    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * 0.78 + (i / 12) * Math.PI * 1.44;
      const major = i % 2 === 0;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = major ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (major ? 74 : 82), cy + Math.sin(a) * (major ? 74 : 82));
      ctx.lineTo(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98);
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('FLOW', cx, cy + 36);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#0369a1';
    ctx.fillText('L/min', cx, cy + 58);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'bsafe-flow-gauge-dial-v1-mat', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.25,
      metalness: 0.08,
    }),
  );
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

  const flangeWasherGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.315, 18);
  flangeWasherGeo.rotateX(Math.PI / 2);
  const hexPinGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.342, 6);
  hexPinGeo.rotateX(Math.PI / 2);
  const socketCapGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.365, 14);
  socketCapGeo.rotateX(Math.PI / 2);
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
    const washer = new THREE.Mesh(flangeWasherGeo, pMats.brushedTitaniumMat);
    washer.position.set(lx, ly, 0);
    const pin = new THREE.Mesh(hexPinGeo, pMats.satinBrassMat);
    pin.position.set(lx, ly, 0);
    pin.castShadow = true;
    const cap = new THREE.Mesh(socketCapGeo, pMats.darkGraniteMat);
    cap.position.set(lx, ly, 0);
    statue.add(washer, pin, cap);
  }

  // Carved Arch Keystone Mount Escutcheon (inner apex ceiling y = 2.52)
  const keystoneCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.055, 0.28),
    pMats.brushedTitaniumMat,
  );
  keystoneCap.position.set(0, 2.525, 0);
  keystoneCap.castShadow = true;
  const keystoneTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.025, 0.23),
    pMats.satinBrassMat,
  );
  keystoneTrim.position.set(0, 2.49, 0);
  statue.add(keystoneCap, keystoneTrim);

  // -------------------------------------------------------------------------
  // 2. LEFT SIDE: EXACT SPEAKING-HEAD STATUARIO MARBLE SILHOUETTE STATUE (+X)
  // -------------------------------------------------------------------------
  const bustGroup = new THREE.Group();
  bustGroup.position.set(-0.74, 0, 0);
  statue.add(bustGroup);

  const bustSourcePlaqueMat = createCarvedGranitePlaqueMaterial(textures, {
    key: 'bsafe-breath-source-plaque-v1',
    seed: 7519,
    accentHex: '#0284c7',
    eyebrow: 'B-SAFE.AI  ·  HUMAN INPUT',
    title1: 'EXHALED BREATH',
    title2: 'VOC BIOMARKER FLOW',
    subtitle: 'Non-Invasive · Real-Time Capture',
    footer: '+X Airflow -> 6-Channel Array',
  });

  // Dark granite stepped base + Carrara marble dado + titanium pilasters (`y = 0..1.03`)
  const bustBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.08, 0.50),
    pMats.darkGraniteMat,
  );
  bustBase.position.set(0, 0.04, 0);
  bustBase.castShadow = true;
  bustBase.receiveShadow = true;

  const bustSubStep = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.04, 0.44),
    pMats.lightGraniteMat,
  );
  bustSubStep.position.set(0, 0.10, 0);
  bustSubStep.castShadow = true;

  const marblePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.76, 0.38),
    pMats.carraraMarbleMat,
  );
  marblePlinth.position.set(0, 0.50, 0);
  marblePlinth.castShadow = true;
  marblePlinth.receiveShadow = true;

  for (const px of [-0.228, 0.228]) {
    for (const pz of [-0.178, 0.178]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.76, 0.044),
        pMats.brushedTitaniumMat,
      );
      pilaster.position.set(px, 0.50, pz);
      pilaster.castShadow = true;
      bustGroup.add(pilaster);
    }
  }

  const plinthCornice = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.06, 0.44),
    pMats.brushedTitaniumMat,
  );
  plinthCornice.position.set(0, 0.91, 0);
  plinthCornice.castShadow = true;

  for (const zSign of [1, -1] as const) {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.21, 0.022),
      pMats.satinBrassMat,
    );
    bezel.position.set(0, 0.50, zSign * 0.194);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.33, 0.18),
      bustSourcePlaqueMat,
    );
    plaque.position.set(0, 0.50, zSign * 0.207);
    if (zSign < 0) plaque.rotation.y = Math.PI;
    bustGroup.add(bezel, plaque);
  }

  // Clean chamfered circular marble collar cap meeting the statue neck base flush at `y = 1.03`
  const collarProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.165, 0.025),
    new THREE.Vector2(0.140, 0.055),
    new THREE.Vector2(0.132, 0.090),
    new THREE.Vector2(0.0, 0.090),
  ];
  const collarGeo = new THREE.LatheGeometry(collarProfile, 40);
  const collarMesh = new THREE.Mesh(collarGeo, pMats.carraraMarbleMat);
  collarMesh.position.set(0, 0.94, 0);
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;

  const socleBrassRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.134, 0.011, 10, 36),
    pMats.satinBrassMat,
  );
  socleBrassRing.rotation.x = Math.PI / 2;
  socleBrassRing.position.set(0, 1.028, 0);

  bustGroup.add(
    bustBase,
    bustSubStep,
    marblePlinth,
    plinthCornice,
    collarMesh,
    socleBrassRing,
  );

  // Breathing Pivot (`noMerge = true`, `noSpin = true` — NEVER rotates!)
  const bustBreathingGroup = new THREE.Group();
  bustBreathingGroup.position.set(0, 1.03, 0);
  bustBreathingGroup.userData.noMerge = true;
  bustBreathingGroup.userData.noSpin = true;
  bustGroup.add(bustBreathingGroup);

  const headMesh = new THREE.Mesh(
    sculptExactSpeakingHeadStatueGeometry(),
    pMats.sculptedMarbleMat,
  );
  headMesh.name = 'bsafe-head';
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  bustBreathingGroup.add(headMesh);

  // -------------------------------------------------------------------------
  // 3. CENTER: 3 RADIATING BREATH RAYS (Exact Reference Angles) + LAMINAR VOC STREAM
  //    Aligned cleanly from open mouth (`x = -0.427`, `y = 1.31..1.33`) into Funnel (`y = 1.35`)
  // -------------------------------------------------------------------------
  const plumeGroup = new THREE.Group();
  statue.add(plumeGroup);

  const breathRayMat = getCachedMaterial(textures, 'patent-bsafe-breath-ray-slate-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xa2b6c8,
      roughness: 0.28,
      metalness: 0.14,
      clearcoat: 0.38,
      clearcoatRoughness: 0.24,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.06,
      vertexColors: true,
    }),
  );

  const makeCapsuleRayGeo = (len: number, rad: number) => {
    const profile: THREE.Vector2[] = [];
    const half = len * 0.5;
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * (Math.PI * 0.5);
      profile.push(new THREE.Vector2(Math.sin(a) * rad, -half - Math.cos(a) * rad));
    }
    profile.push(new THREE.Vector2(rad * 1.04, 0));
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * (Math.PI * 0.5);
      profile.push(new THREE.Vector2(Math.cos(a) * rad, half + Math.sin(a) * rad));
    }
    const geo = new THREE.LatheGeometry(profile, 22);
    geo.rotateZ(-Math.PI / 2);
    return addUniformWindAoColor(geo, (y, z) => 0.94 + 0.06 * y - 0.03 * Math.abs(z));
  };

  const rayConfigs: ReadonlyArray<{ x: number; y: number; len: number; rad: number; rotZ: number }> = [
    { x: -0.350, y: 1.420, len: 0.136, rad: 0.0185, rotZ: 0.53 },
    { x: -0.358, y: 1.332, len: 0.126, rad: 0.0185, rotZ: 0.01 },
    { x: -0.352, y: 1.236, len: 0.132, rad: 0.0185, rotZ: -0.53 },
  ];
  for (const cfg of rayConfigs) {
    const rayMesh = new THREE.Mesh(
      makeCapsuleRayGeo(cfg.len, cfg.rad),
      breathRayMat,
    );
    rayMesh.position.set(cfg.x, cfg.y, 0);
    rayMesh.rotation.z = cfg.rotZ;
    rayMesh.castShadow = true;
    plumeGroup.add(rayMesh);
  }

  // Vivid 3D multi-atom VOC breath biomarker molecules converging from rays into the Titanium Funnel
  const breathStreamGroup = new THREE.Group();
  breathStreamGroup.userData.noMerge = true;
  breathStreamGroup.userData.noSpin = true;
  statue.add(breathStreamGroup);

  const makeMolAtomMat = (key: string, hex: number, emissiveHex = hex, emissiveIntensity = 0.28) =>
    getCachedMaterial(textures, key, () =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: emissiveHex,
        emissiveIntensity,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      }),
    );

  const molCyanMat = makeMolAtomMat('bsafe-mol-cyan-v2', 0x38bdf8, 0x0ea5e9, 0.34);
  const molEmeraldMat = makeMolAtomMat('bsafe-mol-emerald-v2', 0x10b981, 0x059669, 0.32);
  const molAmberMat = makeMolAtomMat('bsafe-mol-amber-v2', 0xfbbf24, 0xd97706, 0.32);
  const molCrimsonMat = makeMolAtomMat('bsafe-mol-crimson-v2', 0xf43f5e, 0xe11d48, 0.3);
  const molVioletMat = makeMolAtomMat('bsafe-mol-violet-v2', 0xa78bfa, 0x7c3aed, 0.32);
  const molHydrogenMat = makeMolAtomMat('bsafe-mol-hydrogen-v2', 0xf1f5f9, 0xe2e8f0, 0.14);
  const molBondMat = makeMolAtomMat('bsafe-mol-bond-v2', 0xcbd5e1, 0x94a3b8, 0.1);

  const atomCoreGeo = new THREE.SphereGeometry(0.0115, 14, 10);
  const atomSatGeo = new THREE.SphereGeometry(0.0072, 12, 8);
  const atomHaloGeo = new THREE.TorusGeometry(0.023, 0.0022, 8, 22);

  const addMolBond = (
    molGroup: THREE.Group,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    rad = 0.0026,
  ) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-4) return;
    const bond = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad, len, 8),
      molBondMat,
    );
    bond.position.copy(p1).addScaledVector(dir, 0.5);
    bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    molGroup.add(bond);
  };

  const createVocMoleculeMesh = (kind: number): THREE.Group => {
    const g = new THREE.Group();
    const specs: Array<{ pos: [number, number, number]; mat: THREE.Material; isCore?: boolean }> = [];
    const bonds: Array<[number, number]> = [];

    if (kind === 0) {
      // Acetone (CH3-CO-CH3)
      specs.push(
        { pos: [0, 0.004, 0], mat: molAmberMat, isCore: true },
        { pos: [0, 0.024, 0], mat: molCrimsonMat, isCore: true },
        { pos: [-0.019, -0.008, 0.005], mat: molAmberMat, isCore: true },
        { pos: [0.019, -0.008, -0.005], mat: molAmberMat, isCore: true },
        { pos: [-0.031, -0.002, 0.014], mat: molHydrogenMat },
        { pos: [-0.023, -0.021, -0.004], mat: molHydrogenMat },
        { pos: [0.031, -0.002, -0.014], mat: molHydrogenMat },
        { pos: [0.023, -0.021, 0.004], mat: molHydrogenMat },
      );
      bonds.push([0, 1], [0, 2], [0, 3], [2, 4], [2, 5], [3, 6], [3, 7]);
    } else if (kind === 1) {
      // Nitric Oxide (NO) with luminous orbital ring
      specs.push(
        { pos: [-0.012, 0, 0], mat: molCyanMat, isCore: true },
        { pos: [0.012, 0, 0], mat: molCrimsonMat, isCore: true },
      );
      bonds.push([0, 1]);
      const halo = new THREE.Mesh(atomHaloGeo, molCyanMat);
      halo.rotation.x = Math.PI / 3;
      g.add(halo);
    } else if (kind === 2) {
      // Isoprene (C5H8) emerald chain
      specs.push(
        { pos: [-0.022, -0.006, 0.004], mat: molEmeraldMat, isCore: true },
        { pos: [-0.007, 0.009, -0.003], mat: molEmeraldMat, isCore: true },
        { pos: [0.010, -0.005, 0.003], mat: molEmeraldMat, isCore: true },
        { pos: [0.024, 0.010, -0.004], mat: molEmeraldMat, isCore: true },
        { pos: [-0.009, 0.024, 0.007], mat: molHydrogenMat },
        { pos: [0.012, -0.020, -0.006], mat: molHydrogenMat },
      );
      bonds.push([0, 1], [1, 2], [2, 3], [1, 4], [2, 5]);
    } else if (kind === 3) {
      // Ammonia (NH3) trigonal pyramid
      specs.push(
        { pos: [0, 0.008, 0], mat: molVioletMat, isCore: true },
        { pos: [0.018, -0.009, 0], mat: molHydrogenMat },
        { pos: [-0.009, -0.009, 0.016], mat: molHydrogenMat },
        { pos: [-0.009, -0.009, -0.016], mat: molHydrogenMat },
      );
      bonds.push([0, 1], [0, 2], [0, 3]);
    } else {
      // Ethanol (C2H5OH)
      specs.push(
        { pos: [-0.020, -0.006, 0], mat: molCyanMat, isCore: true },
        { pos: [0.0, 0.008, 0.004], mat: molCyanMat, isCore: true },
        { pos: [0.019, -0.004, -0.003], mat: molCrimsonMat, isCore: true },
        { pos: [0.029, 0.007, 0.004], mat: molHydrogenMat },
        { pos: [-0.030, 0.006, 0.008], mat: molHydrogenMat },
        { pos: [-0.023, -0.020, -0.006], mat: molHydrogenMat },
      );
      bonds.push([0, 1], [1, 2], [2, 3], [0, 4], [0, 5]);
    }

    const pts = specs.map((s) => new THREE.Vector3(...s.pos));
    for (let s = 0; s < specs.length; s++) {
      const atom = new THREE.Mesh(specs[s].isCore ? atomCoreGeo : atomSatGeo, specs[s].mat);
      atom.position.copy(pts[s]);
      atom.castShadow = true;
      g.add(atom);
    }
    for (const [a, b] of bonds) {
      addMolBond(g, pts[a], pts[b]);
    }
    return g;
  };

  const vocMolecules: Array<{
    group: THREE.Group;
    laneY: number;
    radius: number;
    phaseOffset: number;
    speedMult: number;
    spinAxis: THREE.Vector3;
  }> = [];

  for (let i = 0; i < 18; i++) {
    const mol = createVocMoleculeMesh(i % 5);
    breathStreamGroup.add(mol);
    // Align molecules across upper (+0.055), center (0.0), and lower (-0.055) lanes from the 3 breath rays
    const laneIdx = i % 3;
    const laneY = laneIdx === 0 ? 0.056 : laneIdx === 1 ? 0.0 : -0.056;
    vocMolecules.push({
      group: mol,
      laneY,
      radius: 0.018 + (i % 4) * 0.0085,
      phaseOffset: i / 18,
      speedMult: 0.86 + (i % 5) * 0.065,
      spinAxis: new THREE.Vector3(
        ((i * 7) % 11) - 5,
        ((i * 5) % 9) - 4,
        ((i * 3) % 7) - 3,
      ).normalize(),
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

  const cabPlinthTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.63, 0.028, 0.43),
    pMats.satinBrassMat,
  );
  cabPlinthTrim.position.set(0, 0.132, 0);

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

  const cabTopFillet = new THREE.Mesh(
    new THREE.BoxGeometry(0.60, 0.022, 0.40),
    pMats.satinBrassMat,
  );
  cabTopFillet.position.set(0, 0.922, 0);
  analyzer.add(cabBase, cabPlinthTrim, cabBody, cabCollar, cabTopFillet);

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

  // Side thermal louver exhaust bays on Analyzer cabinet (±X)
  for (const sx of [-1, 1] as const) {
    const louverRecess = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.26, 0.22),
      pMats.darkChamberMat,
    );
    louverRecess.position.set(sx * 0.292, 0.34, 0);
    analyzer.add(louverRecess);
    for (let s = 0; s < 6; s++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.014, 0.19),
        pMats.brushedTitaniumMat,
      );
      slat.position.set(sx * 0.296, 0.24 + s * 0.04, 0);
      slat.rotation.z = sx * 0.22;
      analyzer.add(slat);
    }
  }

  // Front (+Z) & Rear (-Z) Live Updating Diagnostic OLED Telemetry Displays with Bezel Screws & Glass
  const liveScreen = createLiveBsafeDiagnosticScreen(textures);
  const microScrewGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8);
  microScrewGeo.rotateX(Math.PI / 2);
  for (const zSign of [1, -1] as const) {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.47, 0.35, 0.032),
      pMats.brushedTitaniumMat,
    );
    bezel.position.set(0, 0.48, zSign * 0.205);
    const brassInnerTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.32, 0.014),
      pMats.satinBrassMat,
    );
    brassInnerTrim.position.set(0, 0.48, zSign * 0.217);
    const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.285), liveScreen.material);
    oled.position.set(0, 0.48, zSign * 0.226);
    if (zSign < 0) oled.rotation.y = Math.PI;
    const screenGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.415, 0.29),
      pMats.lensGlassMat,
    );
    screenGlass.position.set(0, 0.48, zSign * 0.231);
    if (zSign < 0) screenGlass.rotation.y = Math.PI;
    analyzer.add(bezel, brassInnerTrim, oled, screenGlass);

    for (const bx of [-0.218, 0.218]) {
      for (const by of [0.325, 0.635]) {
        const screw = new THREE.Mesh(microScrewGeo, pMats.satinBrassMat);
        screw.position.set(bx, by, zSign * 0.223);
        analyzer.add(screw);
      }
    }
  }

  // Hyper-Detailed CNC Cryptographic Security HSM Padlock Crest (Front & Rear)
  const padlockPlateMat = createBsafePadlockShieldMaterial(textures);
  const lockShape = new THREE.Shape();
  const lw = 0.062;
  const lh = 0.052;
  const lr = 0.014;
  lockShape.moveTo(-lw + lr, -lh);
  lockShape.lineTo(lw - lr, -lh);
  lockShape.quadraticCurveTo(lw, -lh, lw, -lh + lr);
  lockShape.lineTo(lw, lh - lr);
  lockShape.quadraticCurveTo(lw, lh, lw - lr, lh);
  lockShape.lineTo(-lw + lr, lh);
  lockShape.quadraticCurveTo(-lw, lh, -lw, lh - lr);
  lockShape.lineTo(-lw, -lh + lr);
  lockShape.quadraticCurveTo(-lw, -lh, -lw + lr, -lh);
  const lockBodyGeo = new THREE.ExtrudeGeometry(lockShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 12,
  });
  lockBodyGeo.center();

  for (const zSign of [1, -1] as const) {
    const lockGroup = new THREE.Group();
    lockGroup.position.set(0, 0.84, zSign * 0.236);
    if (zSign < 0) lockGroup.rotation.y = Math.PI;

    const shackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.012, 12, 26, Math.PI),
      pMats.brushedTitaniumMat,
    );
    shackle.position.set(0, 0.052, 0);

    for (const sx of [-0.044, 0.044]) {
      const shacklePost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.022, 12),
        pMats.brushedTitaniumMat,
      );
      shacklePost.position.set(sx, 0.045, 0);
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.014, 14),
        pMats.darkGraniteMat,
      );
      collar.position.set(sx, 0.054, 0);
      lockGroup.add(shacklePost, collar);
    }

    const lockBody = new THREE.Mesh(lockBodyGeo, pMats.satinBrassMat);
    lockBody.castShadow = true;

    const hsmFacePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.096, 0.082),
      padlockPlateMat,
    );
    hsmFacePlate.position.set(0, 0.004, 0.021);

    const statusLed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.01, 14),
      pMats.cyanCrystalMat,
    );
    statusLed.rotation.x = Math.PI / 2;
    statusLed.position.set(0, -0.028, 0.021);

    lockGroup.add(shackle, lockBody, hsmFacePlate, statusLed);
    analyzer.add(lockGroup);
  }

  // Hyper-Detailed Brushed-Titanium Breath Intake Funnel & Filtration Conditioning Bell (y = 1.35)
  const funnelProfile = [
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.156, 0.0),
    new THREE.Vector2(0.156, 0.145),
    new THREE.Vector2(0.195, 0.235),
    new THREE.Vector2(0.268, 0.335),
    new THREE.Vector2(0.244, 0.352),
    new THREE.Vector2(0.142, 0.22),
    new THREE.Vector2(0.105, 0.1),
    new THREE.Vector2(0.095, 0.0),
  ];
  const funnelGeo = new THREE.LatheGeometry(funnelProfile, 48);
  funnelGeo.rotateZ(Math.PI / 2);
  const funnelMesh = new THREE.Mesh(funnelGeo, pMats.brushedTitaniumMat);
  funnelMesh.position.set(-0.18, 1.35, 0);
  funnelMesh.castShadow = true;
  analyzer.add(funnelMesh);

  const funnelLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.256, 0.022, 14, 48),
    pMats.satinBrassMat,
  );
  funnelLip.rotation.y = Math.PI / 2;
  funnelLip.position.set(-0.515, 1.35, 0);

  const uvSanitizeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.212, 0.011, 12, 40),
    pMats.cyanCrystalMat,
  );
  uvSanitizeRing.rotation.y = Math.PI / 2;
  uvSanitizeRing.position.set(-0.478, 1.35, 0);
  analyzer.add(funnelLip, uvSanitizeRing);

  // 12 perimeter satin-brass hex socket rivets around flared intake bell rim
  const rimRivetGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 6);
  rimRivetGeo.rotateZ(Math.PI / 2);
  for (let r = 0; r < 12; r++) {
    const a = (r / 12) * Math.PI * 2;
    const rivet = new THREE.Mesh(rimRivetGeo, pMats.brushedTitaniumMat);
    rivet.position.set(-0.529, 1.35 + Math.sin(a) * 0.256, Math.cos(a) * 0.256);
    analyzer.add(rivet);
  }

  // Micro-perforated HEPA / Activated Carbon filter screen + laminar flow-straightener vane rings
  const grilleDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.154, 36),
    createBsafeIntakeGrilleMaterial(textures),
  );
  grilleDisc.rotation.y = Math.PI / 2;
  grilleDisc.position.set(-0.31, 1.35, 0);
  analyzer.add(grilleDisc);

  for (const [vr, vx] of [
    [0.165, -0.455],
    [0.125, -0.445],
  ]) {
    const vaneRing = new THREE.Mesh(
      new THREE.TorusGeometry(vr, 0.0045, 8, 32),
      pMats.satinBrassMat,
    );
    vaneRing.rotation.y = Math.PI / 2;
    vaneRing.position.set(vx, 1.35, 0);
    analyzer.add(vaneRing);
  }

  // Static 8-blade brushed-titanium breath intake impeller + stepped brass nose-cone spinner
  const turbineRotor = new THREE.Group();
  turbineRotor.position.set(-0.37, 1.35, 0);
  turbineRotor.userData.noMerge = true;
  turbineRotor.userData.noSpin = true;
  const turbineHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.048, 0.068, 20),
    pMats.satinBrassMat,
  );
  turbineHub.rotation.z = Math.PI / 2;
  const spinnerCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.034, 0.056, 20),
    pMats.brushedTitaniumMat,
  );
  spinnerCone.rotation.z = Math.PI / 2;
  spinnerCone.position.set(-0.058, 0, 0);
  const spinnerTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 12, 10),
    pMats.cyanCrystalMat,
  );
  spinnerTip.position.set(-0.082, 0, 0);
  turbineRotor.add(turbineHub, spinnerCone, spinnerTip);

  const bladeGeo = new THREE.BoxGeometry(0.01, 0.13, 0.034);
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.x = ba;
    const blade = new THREE.Mesh(bladeGeo, pMats.brushedTitaniumMat);
    blade.position.y = 0.088;
    blade.rotation.y = 0.44;
    bladeWrap.add(blade);
    turbineRotor.add(bladeWrap);
  }
  analyzer.add(turbineRotor);

  // Machined Throat Cooling Manifold Fins positioned cleanly OUTSIDE drumCore (x = -0.375..-0.425)
  for (let f = 0; f < 3; f++) {
    const fin = new THREE.Mesh(
      new THREE.TorusGeometry(0.188 + f * 0.01, 0.0085, 10, 32),
      pMats.satinBrassMat,
    );
    fin.rotation.y = Math.PI / 2;
    fin.position.set(-0.382 - f * 0.022, 1.35, 0);
    analyzer.add(fin);
  }
  for (const railAngle of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
    const clampRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.016, 0.016),
      pMats.brushedTitaniumMat,
    );
    clampRail.position.set(
      -0.404,
      1.35 + Math.sin(railAngle) * 0.205,
      Math.cos(railAngle) * 0.205,
    );
    analyzer.add(clampRail);
  }

  // Main 40-Segment Circular 6-Channel Secured Breath Sensor Array Drum (centered at analyzer (0, 1.35, 0))
  const drumGroup = new THREE.Group();
  drumGroup.position.set(0.0, 1.35, 0);
  analyzer.add(drumGroup);

  const drumCradle = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.34),
    pMats.darkGraniteMat,
  );
  drumCradle.position.set(0.0, 0.99, 0);
  drumCradle.castShadow = true;
  const cradleClampTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.032, 0.36),
    pMats.brushedTitaniumMat,
  );
  cradleClampTrim.position.set(0.0, 1.07, 0);
  analyzer.add(drumCradle, cradleClampTrim);

  for (const zSign of [1, -1] as const) {
    const brassOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.392, 0.025, 14, 48),
      pMats.satinBrassMat,
    );
    brassOuterRing.position.z = zSign * 0.168;
    drumGroup.add(brassOuterRing);
  }

  // 6 machined radial titanium standoff brackets tying the twin outer brass hoops to the drum chassis
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.074, 0.036, 0.365),
      pMats.brushedTitaniumMat,
    );
    bracket.position.set(Math.cos(ba) * 0.366, Math.sin(ba) * 0.366, 0);
    bracket.rotation.z = ba;
    bracket.castShadow = true;
    drumGroup.add(bracket);
  }

  // Stationary Front/Rear-Aligned Circular 6-Channel Sensor Array (`drumRotor`, locked with noSpin = true)
  const drumRotor = new THREE.Group();
  drumRotor.userData.noMerge = true;
  drumRotor.userData.noSpin = true;
  drumGroup.add(drumRotor);

  const drumCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.356, 0.362, 0.29, 40),
    pMats.darkGraniteMat,
  );
  drumCore.rotation.x = Math.PI / 2;
  drumCore.castShadow = true;
  drumCore.receiveShadow = true;
  drumRotor.add(drumCore);

  // Dual stepped titanium face bezels + 12 perimeter socket bolts (Front & Rear)
  const bezelBoltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.018, 6);
  bezelBoltGeo.rotateX(Math.PI / 2);
  const hubSpectrometerMat = createBsafeHubSpectrometerMaterial(textures);

  for (const zSign of [1, -1] as const) {
    const chassisRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.346, 0.015, 10, 48),
      pMats.brushedTitaniumMat,
    );
    chassisRim.position.z = zSign * 0.146;
    drumRotor.add(chassisRim);

    for (let k = 0; k < 12; k++) {
      const ka = (k / 12) * Math.PI * 2;
      const bolt = new THREE.Mesh(bezelBoltGeo, pMats.satinBrassMat);
      bolt.position.set(Math.cos(ka) * 0.324, Math.sin(ka) * 0.324, zSign * 0.152);
      drumRotor.add(bolt);
    }

    const innerTiRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.016, 12, 36),
      pMats.brushedTitaniumMat,
    );
    innerTiRing.position.z = zSign * 0.158;

    const hubBrassFrame = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104, 0.112, 0.032, 32),
      pMats.satinBrassMat,
    );
    hubBrassFrame.rotation.x = Math.PI / 2;
    hubBrassFrame.position.z = zSign * 0.152;

    const hubDial = new THREE.Mesh(
      new THREE.CircleGeometry(0.094, 32),
      hubSpectrometerMat,
    );
    hubDial.position.z = zSign * 0.171;
    if (zSign < 0) hubDial.rotation.y = Math.PI;

    const hubCollet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.044, 0.018, 6),
      pMats.satinBrassMat,
    );
    hubCollet.rotation.x = Math.PI / 2;
    hubCollet.position.z = zSign * 0.178;

    const hubJewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.03, 1),
      pMats.cyanCrystalMat,
    );
    hubJewel.position.z = zSign * 0.194;

    const hubGlassDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 20, 14),
      pMats.lensGlassMat,
    );
    hubGlassDome.scale.set(1, 1, 0.36);
    hubGlassDome.position.z = zSign * 0.178;

    drumRotor.add(
      innerTiRing,
      hubBrassFrame,
      hubDial,
      hubCollet,
      hubJewel,
      hubGlassDome,
    );
  }

  // 6 Hyper-Detailed Textured MEMS VOC Sensor Channels (CH-01..CH-06)
  const podOuterGeo = new THREE.CylinderGeometry(0.068, 0.072, 0.34, 24);
  podOuterGeo.rotateX(Math.PI / 2);
  const podStepRingGeo = new THREE.TorusGeometry(0.071, 0.0085, 10, 24);
  const podBrassCollarGeo = new THREE.TorusGeometry(0.064, 0.0105, 10, 24);
  const sensorDieGeo = new THREE.CircleGeometry(0.052, 24);
  const sensorGlassGeo = new THREE.CircleGeometry(0.054, 24);
  const podScrewGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.01, 6);
  podScrewGeo.rotateX(Math.PI / 2);

  const channelSpecs = [
    { key: 'bsafe-voc-ch01-no-v1', channelCode: 'CH-01', analyte: 'NITRIC OX', accentHex: '#0284c7', glowHex: '#38bdf8' },
    { key: 'bsafe-voc-ch02-ace-v1', channelCode: 'CH-02', analyte: 'ACETONE', accentHex: '#d97706', glowHex: '#fbbf24' },
    { key: 'bsafe-voc-ch03-iso-v1', channelCode: 'CH-03', analyte: 'ISOPRENE', accentHex: '#059669', glowHex: '#34d399' },
    { key: 'bsafe-voc-ch04-nh3-v1', channelCode: 'CH-04', analyte: 'AMMONIA', accentHex: '#ea580c', glowHex: '#fb923c' },
    { key: 'bsafe-voc-ch05-eth-v1', channelCode: 'CH-05', analyte: 'ETHANOL', accentHex: '#0891b2', glowHex: '#22d3ee' },
    { key: 'bsafe-voc-ch06-ald-v1', channelCode: 'CH-06', analyte: 'ALDEHYDE', accentHex: '#7c3aed', glowHex: '#a78bfa' },
  ];
  // Match top (90deg) = CH-01 cyan/NO, upper-right (30deg) = CH-02 amber, upper-left (150deg) = CH-03 emerald, etc.
  const channelAngles = [
    Math.PI / 2,
    Math.PI / 6,
    (5 * Math.PI) / 6,
    (7 * Math.PI) / 6,
    (3 * Math.PI) / 2,
    (11 * Math.PI) / 6,
  ];

  for (let i = 0; i < 6; i++) {
    const a = channelAngles[i];
    const px = Math.cos(a) * 0.222;
    const py = Math.sin(a) * 0.222;
    const dieMat = createBsafeSensorDieMaterial(textures, channelSpecs[i]);

    const pod = new THREE.Mesh(podOuterGeo, pMats.brushedTitaniumMat);
    pod.position.set(px, py, 0);
    pod.castShadow = true;
    drumRotor.add(pod);

    for (const zSign of [1, -1] as const) {
      const stepRing = new THREE.Mesh(podStepRingGeo, pMats.brushedTitaniumMat);
      stepRing.position.set(px, py, zSign * 0.158);
      const collar = new THREE.Mesh(podBrassCollarGeo, pMats.satinBrassMat);
      collar.position.set(px, py, zSign * 0.172);

      const dieMesh = new THREE.Mesh(sensorDieGeo, dieMat);
      dieMesh.position.set(px, py, zSign * 0.175);
      if (zSign < 0) dieMesh.rotation.y = Math.PI;

      const lensCover = new THREE.Mesh(sensorGlassGeo, pMats.lensGlassMat);
      lensCover.position.set(px, py, zSign * 0.181);
      if (zSign < 0) lensCover.rotation.y = Math.PI;

      const busTrace = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.018, 0.012),
        pMats.satinBrassMat,
      );
      busTrace.position.set(px * 0.56, py * 0.56, zSign * 0.151);
      busTrace.rotation.z = a;

      const statusBead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10),
        i % 2 === 0 ? pMats.cyanCrystalMat : pMats.amberStoneMat,
      );
      statusBead.rotation.x = Math.PI / 2;
      statusBead.position.set(Math.cos(a) * 0.304, Math.sin(a) * 0.304, zSign * 0.153);

      drumRotor.add(stepRing, collar, dieMesh, lensCover, busTrace, statusBead);

      for (let m = 0; m < 4; m++) {
        const ma = (m / 4) * Math.PI * 2 + Math.PI / 4;
        const microScrew = new THREE.Mesh(podScrewGeo, pMats.brushedTitaniumMat);
        microScrew.position.set(
          px + Math.cos(ma) * 0.064,
          py + Math.sin(ma) * 0.064,
          zSign * 0.178,
        );
        drumRotor.add(microScrew);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. FIBER-OPTIC TELEMETRY CONDUIT & SUSPENDED GENAI DIAGNOSTIC CRYSTAL CROWN
  //    (Cleanly suspended at y = 2.14 inside 2.52m arch apex — ZERO clipping!)
  // -------------------------------------------------------------------------
  const crownCenterY = 2.14;

  // Top drum bulkhead coupling socket at (0.70, 1.74, 0)
  const drumBulkhead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.078, 0.056, 20),
    pMats.satinBrassMat,
  );
  drumBulkhead.position.set(0.70, 1.74, 0);
  drumBulkhead.castShadow = true;
  const drumBulkheadNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.056, 0.048, 16),
    pMats.brushedTitaniumMat,
  );
  drumBulkheadNeck.position.set(0.70, 1.78, 0);
  statue.add(drumBulkhead, drumBulkheadNeck);

  // Armored fiber-optic telemetry conduit sweeping cleanly to right cradle journal (0.205, 2.14, 0)
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.70, 1.78, 0),
    new THREE.Vector3(0.69, 1.98, 0),
    new THREE.Vector3(0.50, 2.12, 0),
    new THREE.Vector3(0.205, crownCenterY, 0),
  ]);
  const conduitArmor = new THREE.Mesh(
    new THREE.TubeGeometry(conduitCurve, 28, 0.034, 14, false),
    pMats.brushedTitaniumMat,
  );
  conduitArmor.castShadow = true;
  const conduitGlow = new THREE.Mesh(
    new THREE.TubeGeometry(conduitCurve, 28, 0.018, 10, false),
    pMats.cyanCrystalMat,
  );
  statue.add(conduitArmor, conduitGlow);

  for (const t of [0.16, 0.38, 0.62, 0.84]) {
    const pt = conduitCurve.getPoint(t);
    const tan = conduitCurve.getTangent(t);
    const gland = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.046, 0.032, 16),
      pMats.satinBrassMat,
    );
    gland.position.copy(pt);
    gland.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    statue.add(gland);
  }

  // Left flush 4-bolt arch anchor flange & curved brass structural truss arm (-1.07, 1.88 -> -0.205, 2.14)
  const leftAnchorGroup = new THREE.Group();
  leftAnchorGroup.position.set(-1.075, 1.88, 0);
  leftAnchorGroup.rotation.z = -0.32;
  const anchorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, 0.16, 0.16),
    pMats.brushedTitaniumMat,
  );
  anchorPlate.castShadow = true;
  const anchorBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.052, 0.045, 16),
    pMats.satinBrassMat,
  );
  anchorBoss.rotation.z = Math.PI / 2;
  anchorBoss.position.set(0.025, 0, 0);
  leftAnchorGroup.add(anchorPlate, anchorBoss);
  for (const ay of [-0.052, 0.052]) {
    for (const az of [-0.052, 0.052]) {
      const aBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, 0.046, 8),
        pMats.satinBrassMat,
      );
      aBolt.rotation.z = Math.PI / 2;
      aBolt.position.set(0.008, ay, az);
      leftAnchorGroup.add(aBolt);
    }
  }
  statue.add(leftAnchorGroup);

  const archTieCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, 1.89, 0),
    new THREE.Vector3(-0.78, 2.04, 0),
    new THREE.Vector3(-0.48, 2.12, 0),
    new THREE.Vector3(-0.205, crownCenterY, 0),
  ]);
  const leftStrut = new THREE.Mesh(
    new THREE.TubeGeometry(archTieCurve, 24, 0.028, 12, false),
    pMats.satinBrassMat,
  );
  leftStrut.castShadow = true;
  statue.add(leftStrut);
  for (const t of [0.28, 0.65]) {
    const pt = archTieCurve.getPoint(t);
    const tan = archTieCurve.getTangent(t);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.03, 14),
      pMats.brushedTitaniumMat,
    );
    sleeve.position.copy(pt);
    sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    statue.add(sleeve);
  }

  // Apex Keystone Suspension Hanger Strut (connects keystone at y = 2.49 cleanly down to y = 2.34)
  const apexHanger = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.16, 16),
    pMats.brushedTitaniumMat,
  );
  apexHanger.position.set(0, 2.415, 0);
  apexHanger.castShadow = true;
  const apexClevis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.042, 16),
    pMats.satinBrassMat,
  );
  apexClevis.position.set(0, 2.34, 0);
  statue.add(apexHanger, apexClevis);

  // Stationary Outer Precision Gimbal Cradle Ring (r = 0.20m centered at (0, 2.14, 0))
  const crownCradle = new THREE.Group();
  crownCradle.position.set(0, crownCenterY, 0);
  statue.add(crownCradle);

  const outerCradleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.20, 0.017, 14, 48),
    pMats.brushedTitaniumMat,
  );
  outerCradleRing.castShadow = true;
  const outerCradleTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.20, 0.008, 10, 48),
    pMats.satinBrassMat,
  );
  outerCradleTrim.position.z = 0.014;
  const outerCradleTrimRear = outerCradleTrim.clone();
  outerCradleTrimRear.position.z = -0.014;
  crownCradle.add(outerCradleRing, outerCradleTrim, outerCradleTrimRear);

  // Cardinal Bearing Journals (top/bottom/left/right) & 4 Diagonal Optical Telemetry Nodes
  for (const [jx, jy, rotZ] of [
    [-0.20, 0, Math.PI / 2],
    [0.20, 0, Math.PI / 2],
    [0, 0.20, 0],
    [0, -0.20, 0],
  ]) {
    const journal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.046, 16),
      pMats.satinBrassMat,
    );
    journal.position.set(jx, jy, 0);
    journal.rotation.z = rotZ;
    crownCradle.add(journal);
  }
  for (const diagAngle of [
    Math.PI / 4,
    (3 * Math.PI) / 4,
    (5 * Math.PI) / 4,
    (7 * Math.PI) / 4,
  ]) {
    const dx = Math.cos(diagAngle) * 0.20;
    const dy = Math.sin(diagAngle) * 0.20;
    const lug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.024, 0.036, 12),
      pMats.brushedTitaniumMat,
    );
    lug.position.set(dx, dy, 0);
    lug.rotation.z = diagAngle - Math.PI / 2;
    const opticPip = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 12, 10),
      pMats.cyanCrystalMat,
    );
    opticPip.position.set(Math.cos(diagAngle) * 0.172, Math.sin(diagAngle) * 0.172, 0);
    crownCradle.add(lug, opticPip);
  }

  // Animated Multi-Layer GenAI Diagnostic Prism Core inside the Cradle
  const genAiRotor = new THREE.Group();
  genAiRotor.position.set(0, crownCenterY, 0);
  genAiRotor.userData.noMerge = true;
  genAiRotor.userData.noSpin = true;

  const gyroOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.162, 0.011, 12, 40),
    pMats.satinBrassMat,
  );
  gyroOuter.rotation.x = 0.55;

  const gyroInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.128, 0.0085, 10, 36),
    pMats.cyanCrystalMat,
  );
  gyroInner.rotation.y = Math.PI / 3;

  const crystalCore = new THREE.Group();
  const prismGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.088, 1),
    pMats.violetCrystalMat,
  );
  prismGem.castShadow = true;
  const sapphireShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.104, 1),
    pMats.lensGlassMat,
  );
  const neuralWireMat = getCachedMaterial(textures, 'bsafe-genai-neural-wire-v1', () =>
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
    }),
  );
  const neuralLattice = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.107, 1),
    neuralWireMat,
  );
  for (const pySign of [1, -1] as const) {
    const spindleCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.036, 16),
      pMats.satinBrassMat,
    );
    spindleCap.position.y = pySign * 0.098;
    if (pySign < 0) spindleCap.rotation.x = Math.PI;
    crystalCore.add(spindleCap);
  }
  crystalCore.add(prismGem, sapphireShell, neuralLattice);

  genAiRotor.add(gyroOuter, gyroInner, crystalCore);
  statue.add(genAiRotor);

  // Side Analog Bourdon Breath-Flow / Pressure Gauge with Graduated Dial & Glass Lens
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(0.305, 0.62, 0);
  const gaugeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.078, 0.038, 28),
    pMats.satinBrassMat,
  );
  gaugeBody.rotation.z = Math.PI / 2;
  const gaugeBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.008, 10, 28),
    pMats.brushedTitaniumMat,
  );
  gaugeBezel.rotation.y = Math.PI / 2;
  gaugeBezel.position.x = 0.019;
  const gaugeDial = new THREE.Mesh(
    new THREE.CircleGeometry(0.062, 28),
    createBsafeGaugeDialMaterial(textures),
  );
  gaugeDial.rotation.y = Math.PI / 2;
  gaugeDial.position.x = 0.021;
  const gaugeNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.004, 0.044, 0.006),
    pMats.crimsonStoneMat,
  );
  gaugeNeedle.position.set(0.024, 0.012, 0.008);
  gaugeNeedle.rotation.x = 0.55;
  const gaugePivot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.008, 12),
    pMats.satinBrassMat,
  );
  gaugePivot.rotation.z = Math.PI / 2;
  gaugePivot.position.x = 0.024;
  const gaugeGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.064, 28),
    pMats.lensGlassMat,
  );
  gaugeGlass.rotation.y = Math.PI / 2;
  gaugeGlass.position.x = 0.028;
  gaugeGroup.add(gaugeBody, gaugeBezel, gaugeDial, gaugeNeedle, gaugePivot, gaugeGlass);
  analyzer.add(gaugeGroup);

  // Subtle non-rotating breathing motion + drifting breath particles + live OLED telemetry + GenAI crystal precession
  bustBreathingGroup.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed;
    const breath = 0.5 - 0.5 * Math.cos(t * 1.45);

    bustBreathingGroup.scale.set(
      1 + breath * 0.008,
      1 + breath * 0.005,
      1 + breath * 0.010,
    );

    for (let i = 0; i < vocMolecules.length; i++) {
      const item = vocMolecules[i];
      const phase = (t * 0.36 * item.speedMult + item.phaseOffset) % 1;
      const funnelTaper = 1 - phase * 0.72;
      const swirl = Math.sin(phase * Math.PI) * item.radius * funnelTaper;
      const angle = phase * Math.PI * 2.4 + item.phaseOffset * Math.PI * 2;
      item.group.position.set(
        -0.25 + phase * 0.45,
        1.342 + item.laneY * funnelTaper + Math.sin(angle) * swirl,
        Math.cos(angle) * (swirl + 0.014 * funnelTaper),
      );
      const pop = 0.62 + Math.sin(phase * Math.PI) * 0.56;
      item.group.scale.setScalar(pop);
      item.group.setRotationFromAxisAngle(
        item.spinAxis,
        t * (0.9 + (i % 3) * 0.25) + item.phaseOffset * Math.PI * 2,
      );
    }

    crystalCore.rotation.y = t * 0.62;
    gyroOuter.rotation.y = t * 0.34;
    gyroInner.rotation.x = 0.4 + Math.sin(t * 0.55) * 0.35;
    gyroInner.rotation.y = Math.PI / 3 - t * 0.48;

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
