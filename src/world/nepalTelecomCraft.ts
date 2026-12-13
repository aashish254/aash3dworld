import * as THREE from 'three';
import { mulberry32 } from './mathCraft';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import type { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { attachVirtualBeaconLight } from './heritageLanternCraft';

function paintChiselledGranite(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  darkTone = false,
): void {
  const rand = mulberry32(seed);
  // Seamless flat base stone tone (no top-to-bottom linear gradient so ExtrudeGeometry UVs never show horizontal seams)
  ctx.fillStyle = darkTone ? '#373d46' : '#d5d9df';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 420; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 2.5 + rand() * 6.5;
    const base = darkTone ? 58 : 208;
    const v = Math.floor(base + (rand() - 0.5) * 20);
    ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 3}, 0.12)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const count = Math.floor((w * h) / 22);
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const sz = 1 + rand() * 1.4;
    const pick = rand();
    if (pick < 0.36) {
      const v = Math.floor((darkTone ? 20 : 62) + rand() * 34);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 4}, 0.42)`;
    } else if (pick < 0.72) {
      const v = Math.floor((darkTone ? 118 : 234) + rand() * 18);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v - 2}, 0.34)`;
    } else {
      const v = Math.floor((darkTone ? 80 : 164) + rand() * 26);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.26)`;
    }
    ctx.fillRect(x, y, sz, sz);
  }
}

/**
 * Draws the exact Nepal Telecom (NTC) golden emblem onto a 2D canvas:
 * central Namaste lattice tower + 3 rising signal crescents/orb + left & right sweeping arcs.
 */
export function drawNepalTelecomLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  goldHex = '#dbb04a',
  bgCutoutHex = '#0f1722',
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, -scale); // +Y up matching logo math

  ctx.fillStyle = goldHex;

  // 1. Left outer crescent arc
  ctx.beginPath();
  ctx.moveTo(-0.45, 0.18);
  ctx.bezierCurveTo(-0.92, 0.56, -0.96, 1.24, -0.60, 1.70);
  ctx.bezierCurveTo(-0.90, 1.22, -0.82, 0.62, -0.36, 0.27);
  ctx.arc(-0.405, 0.225, 0.065, 0.75, Math.PI * 1.35, true);
  ctx.closePath();
  ctx.fill();

  // 2. Right outer teardrop swoosh tail
  ctx.beginPath();
  ctx.moveTo(0.46, 1.62);
  ctx.bezierCurveTo(0.92, 1.28, 0.96, 0.48, 0.54, -0.02);
  ctx.bezierCurveTo(0.28, -0.32, 0.04, -0.52, -0.14, -0.72);
  ctx.bezierCurveTo(0.06, -0.46, 0.32, -0.22, 0.58, 0.12);
  ctx.bezierCurveTo(0.86, 0.50, 0.78, 1.18, 0.38, 1.50);
  ctx.arc(0.42, 1.56, 0.072, Math.PI * 1.3, Math.PI * 0.25, true);
  ctx.closePath();
  ctx.fill();

  // 3. Center Namaste / lattice tower silhouette
  ctx.beginPath();
  ctx.moveTo(-0.015, 0.04);
  ctx.lineTo(-0.18, -0.05);
  ctx.quadraticCurveTo(-0.28, -0.09, -0.32, 0.01);
  ctx.lineTo(-0.20, 0.26);
  ctx.lineTo(-0.20, 0.48);
  ctx.lineTo(-0.012, 1.54);
  ctx.lineTo(0.012, 1.54);
  ctx.lineTo(0.20, 0.48);
  ctx.lineTo(0.20, 0.26);
  ctx.lineTo(0.32, 0.01);
  ctx.quadraticCurveTo(0.28, -0.09, 0.18, -0.05);
  ctx.lineTo(0.015, 0.04);
  ctx.lineTo(0.015, 0.46);
  ctx.lineTo(-0.015, 0.46);
  ctx.closePath();
  ctx.fill();

  // Punch crisp lattice truss cutouts in the tower upper body
  ctx.strokeStyle = bgCutoutHex;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.028;
  ctx.beginPath();
  ctx.moveTo(0, 0.0);
  ctx.lineTo(0, 1.50);
  const tiers: Array<[number, number, number, number]> = [
    [0.48, 0.20, 0.76, 0.145],
    [0.76, 0.145, 1.04, 0.095],
    [1.04, 0.095, 1.30, 0.052],
  ];
  for (const [y0, w0, y1, w1] of tiers) {
    ctx.moveTo(-w0, y0);
    ctx.lineTo(w1, y1);
    ctx.moveTo(w0, y0);
    ctx.lineTo(-w1, y1);
    ctx.moveTo(-w1, y1);
    ctx.lineTo(w1, y1);
  }
  ctx.stroke();

  // 4. Lower signal crescent
  ctx.beginPath();
  ctx.moveTo(-0.42, 1.72);
  ctx.bezierCurveTo(-0.24, 1.52, 0.14, 1.52, 0.40, 1.76);
  ctx.bezierCurveTo(0.16, 1.62, -0.14, 1.62, -0.34, 1.81);
  ctx.arc(-0.38, 1.765, 0.06, 0.8, Math.PI * 1.4, true);
  ctx.closePath();
  ctx.fill();

  // 5. Middle signal crescent
  ctx.beginPath();
  ctx.moveTo(-0.23, 1.98);
  ctx.bezierCurveTo(-0.10, 1.84, 0.10, 1.85, 0.25, 2.02);
  ctx.bezierCurveTo(0.10, 1.92, -0.06, 1.92, -0.17, 2.04);
  ctx.arc(-0.20, 2.01, 0.045, 0.75, Math.PI * 1.4, true);
  ctx.closePath();
  ctx.fill();

  // 6. Top golden sphere
  ctx.beginPath();
  ctx.arc(0.01, 2.18, 0.10, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function createNepalTelecomMaterials(textures: ProceduralTextureSet) {
  const lightGraniteTex = getCachedTexture('ntc-statue-light-granite-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintChiselledGranite(ctx, 512, 512, 7401, false);
    ctx.fillStyle = 'rgba(54, 58, 66, 0.36)';
    ctx.fillRect(0, 254, 512, 3);
    ctx.fillRect(254, 0, 3, 254);
    ctx.fillRect(126, 257, 3, 255);
    ctx.fillRect(382, 257, 3, 255);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const carvedGraniteSmoothTex = getCachedTexture('ntc-statue-smooth-granite-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintChiselledGranite(ctx, 512, 512, 7411, false);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const darkBasaltTex = getCachedTexture('ntc-statue-dark-basalt-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintChiselledGranite(ctx, 512, 512, 7402, true);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const stoneBumpTex = getCachedTexture('ntc-statue-stone-bump-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(7403);
    ctx.fillStyle = '#848484';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7200; i++) {
      const v = Math.floor(102 + rand() * 60);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  });

  const lightGraniteMat = getCachedMaterial(textures, 'ntc-light-granite-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: lightGraniteTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.025,
      roughness: 0.78,
      metalness: 0.06,
    }),
  );

  const carvedGraniteMat = getCachedMaterial(textures, 'ntc-carved-granite-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: carvedGraniteSmoothTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.022,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  const darkBasaltMat = getCachedMaterial(textures, 'ntc-dark-basalt-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: darkBasaltTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.026,
      roughness: 0.74,
      metalness: 0.09,
    }),
  );

  const royalBlueTex = getCachedTexture('ntc-royal-blue-tex-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(7419);
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 360);
    grad.addColorStop(0, '#0049b8');
    grad.addColorStop(0.55, '#003893');
    grad.addColorStop(1, '#00276b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4800; i++) {
      const pick = rand();
      ctx.fillStyle = pick > 0.5 ? 'rgba(96, 165, 250, 0.08)' : 'rgba(2, 12, 36, 0.14)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const ntcRoyalBlueMat = getCachedMaterial(textures, 'ntc-royal-blue-mat-v1', () =>
    new THREE.MeshPhysicalMaterial({
      map: royalBlueTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.012,
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      emissive: new THREE.Color(0x001b52),
      emissiveIntensity: 0.24,
    }),
  );

  const ntcGoldMat = getCachedMaterial(textures, 'ntc-brushed-gold-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe6bc53,
      roughness: 0.22,
      metalness: 0.89,
      emissive: new THREE.Color(0x5c4210),
      emissiveIntensity: 0.24,
    }),
  );

  const galvSteelMat = getCachedMaterial(textures, 'ntc-galvanized-steel-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc1cad4,
      roughness: 0.34,
      metalness: 0.85,
    }),
  );

  const darkSteelMat = getCachedMaterial(textures, 'ntc-dark-structural-steel-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x313a46,
      roughness: 0.42,
      metalness: 0.78,
    }),
  );

  const acpCladMat = getCachedMaterial(textures, 'ntc-acp-panel-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd8dfe8,
      roughness: 0.38,
      metalness: 0.34,
    }),
  );

  const radomeWhiteMat = getCachedMaterial(textures, 'ntc-radome-white-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.32,
      metalness: 0.08,
    }),
  );

  const copperEarthMat = getCachedMaterial(textures, 'ntc-copper-earth-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xce793f,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const coaxBlackMat = getCachedMaterial(textures, 'ntc-coax-black-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x161a20,
      roughness: 0.62,
      metalness: 0.14,
    }),
  );

  const fiberYellowMat = getCachedMaterial(textures, 'ntc-fiber-yellow-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.36,
      metalness: 0.14,
    }),
  );

  const safetyOrangeMat = getCachedMaterial(textures, 'ntc-safety-orange-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.36,
      metalness: 0.18,
    }),
  );

  const safetyYellowMat = getCachedMaterial(textures, 'ntc-safety-yellow-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.34,
      metalness: 0.22,
    }),
  );

  const ntcLogoBannerMat = getCachedMaterial(textures, 'ntc-tower-banner-mat-v2', () => {
    const tex = getCachedTexture('ntc-tower-banner-tex-v2', () => {
      const [c, ctx] = makeCanvas(1024, 512);
      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, '#0c1524');
      grad.addColorStop(0.55, '#132238');
      grad.addColorStop(1, '#0c1524');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      ctx.strokeStyle = '#dbb04a';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, 988, 476);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(32, 32, 960, 448);

      ctx.fillStyle = '#003893';
      ctx.fillRect(46, 46, 266, 420);
      ctx.strokeStyle = '#f6c844';
      ctx.lineWidth = 3;
      ctx.strokeRect(46, 46, 266, 420);

      drawNepalTelecomLogo2D(ctx, 179, 396, 128, '#f6c844', '#003893');

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('NEPAL DOORSANCHAR COMPANY LTD.', 340, 134);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.fillText('Nepal Telecom', 340, 218);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('राष्ट्रको सञ्चार  ·  CHHAUNI TOWER', 340, 286);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '26px monospace';
      ctx.fillText('5G / 4G LTE · FTTH ODN · MICROWAVE BACKHAUL', 340, 362);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '22px sans-serif';
      ctx.fillText('Wire Line & Customer Service Directorate · Kathmandu', 340, 424);

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.18,
      emissive: new THREE.Color(0x0b1628),
      emissiveIntensity: 0.48,
    });
  });

  const mwDrumFaceMat = getCachedMaterial(textures, 'ntc-mw-drum-face-mat-v2', () => {
    const tex = getCachedTexture('ntc-mw-drum-face-tex-v2', () => {
      const [c, ctx] = makeCanvas(512, 512);
      const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 248);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.7, '#e6ecf3');
      g.addColorStop(1, '#cfd9e3');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = 'rgba(30, 58, 138, 0.36)';
      ctx.lineWidth = 6;
      for (const r of [224, 178, 128]) {
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(256, 256, 240, 0, Math.PI * 2);
      ctx.stroke();

      drawNepalTelecomLogo2D(ctx, 256, 365, 86, '#c89a34', '#eef2f7');

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NTC MW-LINK', 256, 434);

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.12,
    });
  });

  const statuePlaqueMat = getCachedMaterial(textures, 'ntc-statue-plaque-mat-v2', () => {
    const tex = getCachedTexture('ntc-statue-plaque-tex-v2', () => {
      const w = 1280;
      const h = 448;
      const [c, ctx] = makeCanvas(w, h);
      paintChiselledGranite(ctx, w, h, 7409, true);

      ctx.strokeStyle = '#dbb04a';
      ctx.lineWidth = 7;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(34, 34, w - 68, h - 68);

      for (const [rx, ry] of [
        [52, 52],
        [w - 52, 52],
        [52, h - 52],
        [w - 52, h - 52],
      ]) {
        ctx.fillStyle = '#dbb04a';
        ctx.beginPath();
        ctx.arc(rx, ry, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('NEPAL DOORSANCHAR COMPANY  ·  CHHAUNI, KATHMANDU', w / 2, 86);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 56px Georgia, serif';
      ctx.fillText('NEPAL TELECOM', w / 2, 174);

      ctx.fillStyle = '#f5d06e';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('राष्ट्रको सञ्चार  ·  Wire Line & Wireless Heritage', w / 2, 250);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '26px sans-serif';
      ctx.fillText('FTTH / ODN Optical Distribution · Transmission Mux · DC/UPS Core', w / 2, 324);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('INTERNSHIP RECORD · REF NO. 203 · MAY – JUN 2025', w / 2, 386);

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.015,
      roughness: 0.54,
      metalness: 0.16,
    });
  });

  const rearSchematicMat = getCachedMaterial(textures, 'ntc-rear-schematic-mat-v2', () => {
    const tex = getCachedTexture('ntc-rear-schematic-tex-v2', () => {
      const w = 1024;
      const h = 512;
      const [c, ctx] = makeCanvas(w, h);
      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, '#091522');
      grad.addColorStop(1, '#102438');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.strokeStyle = '#dbb04a';
      ctx.lineWidth = 2;
      ctx.strokeRect(30, 30, w - 60, h - 60);

      ctx.fillStyle = '#003893';
      ctx.fillRect(42, 54, 152, 404);
      ctx.strokeStyle = '#dbb04a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(42, 54, 152, 404);

      drawNepalTelecomLogo2D(ctx, 118, 354, 68, '#f6c844', '#003893');

      const tx = 216;
      const maxW = 740;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 21px monospace';
      ctx.fillText('CHHAUNI WIRE LINE EXCHANGE · FTTH / ODN BACKBONE', tx, 86, maxW);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('Optical Distribution & Microwave Node', tx, 144, maxW);

      // Draw crisp schematic block diagram of OLT -> ODF -> Splitter -> Tower well inside margins
      const nodes: Array<[number, number, string, string]> = [
        [218, 206, 'OLT / MUX', '#22d3ee'],
        [402, 206, 'ODF SPLICE', '#facc15'],
        [586, 206, '1:32 SPLITTER', '#34d399'],
        [770, 206, 'MW / 5G MAST', '#f59e0b'],
      ];
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(290, 248);
      ctx.lineTo(840, 248);
      ctx.stroke();

      for (const [nx, ny, label, col] of nodes) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(nx, ny, 148, 84);
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.strokeRect(nx, ny, 148, 84);
        ctx.fillStyle = col;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, nx + 74, ny + 48, 136);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '19px monospace';
      ctx.fillText('DC/UPS -48V REDUNDANT BUS  ·  10G GPON / XGS-PON  ·  CHHAUNI NODE', tx, 364, maxW);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '18px sans-serif';
      ctx.fillText('Armored Single-Mode Trunk Conduits · Copper Grounding Ring · 24/7 Telemetry', tx, 418, maxW);

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.16,
      emissive: new THREE.Color(0x091624),
      emissiveIntensity: 0.42,
    });
  });

  const warningSignMat = getCachedMaterial(textures, 'ntc-warning-sign-mat-v1', () => {
    const tex = getCachedTexture('ntc-warning-sign-tex-v1', () => {
      const [c, ctx] = makeCanvas(512, 256);
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(14, 14, 484, 72);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HIGH VOLTAGE · 48V DC', 256, 62);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('NEPAL TELECOM SUBSTATION', 256, 142);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '22px monospace';
      ctx.fillText('AUTHORIZED ENGINEERS ONLY', 256, 202);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.4,
      metalness: 0.15,
    });
  });

  const pureBlackPlinthMat = getCachedMaterial(textures, 'ntc-pure-black-plinth-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x050608,
      roughness: 0.72,
      metalness: 0.14,
    }),
  );

  return {
    lightGraniteMat,
    carvedGraniteMat,
    darkBasaltMat,
    pureBlackPlinthMat,
    ntcRoyalBlueMat,
    ntcGoldMat,
    galvSteelMat,
    darkSteelMat,
    acpCladMat,
    radomeWhiteMat,
    copperEarthMat,
    coaxBlackMat,
    fiberYellowMat,
    safetyOrangeMat,
    safetyYellowMat,
    ntcLogoBannerMat,
    mwDrumFaceMat,
    statuePlaqueMat,
    rearSchematicMat,
    warningSignMat,
  };
}

/**
 * Places a structural cylinder strut cleanly between two 3D points.
 */
function addStrutBetween(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  rTop: number,
  rBot: number,
  mat: THREE.Material,
  radialSegments = 8,
  castShadow = true,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, radialSegments);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds the 3D sculpted Nepal Telecom (NTC) golden emblem assembly in local coords
 * (width ~2.2u, height ~3.0u, centered at x=0, tail at y=-0.72, top orb at y=2.18).
 */
function buildSculptedNtcEmblem3D(
  goldMat: THREE.Material,
  darkBackdropMat: THREE.Material | null,
  extrudeDepth: number,
  bevelSize: number,
): THREE.Group {
  const g = new THREE.Group();
  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 5,
    curveSegments: 48,
  };

  const makeCenteredExtrude = (shape: THREE.Shape, mat: THREE.Material) => {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeOpts);
    geo.translate(0, 0, -extrudeDepth * 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // 1. Left outer crescent arc
  const leftArc = new THREE.Shape();
  leftArc.moveTo(-0.45, 0.18);
  leftArc.bezierCurveTo(-0.92, 0.56, -0.96, 1.24, -0.60, 1.70);
  leftArc.bezierCurveTo(-0.90, 1.22, -0.82, 0.62, -0.36, 0.27);
  leftArc.absarc(-0.405, 0.225, 0.064, 0.75, Math.PI * 1.35, true);
  leftArc.closePath();
  g.add(makeCenteredExtrude(leftArc, goldMat));

  // 2. Right outer teardrop/swoosh tail arc (smooth rounded micro-tip so bevel never kinks)
  const rightArc = new THREE.Shape();
  rightArc.moveTo(0.46, 1.62);
  rightArc.bezierCurveTo(0.92, 1.28, 0.96, 0.48, 0.54, -0.02);
  rightArc.bezierCurveTo(0.28, -0.32, 0.05, -0.50, -0.11, -0.69);
  rightArc.quadraticCurveTo(-0.145, -0.715, -0.10, -0.66);
  rightArc.bezierCurveTo(0.08, -0.44, 0.33, -0.21, 0.58, 0.12);
  rightArc.bezierCurveTo(0.86, 0.50, 0.78, 1.18, 0.38, 1.50);
  rightArc.absarc(0.42, 1.56, 0.072, Math.PI * 1.3, Math.PI * 0.25, true);
  rightArc.closePath();
  g.add(makeCenteredExtrude(rightArc, goldMat));

  // 3. Center Namaste base feet (left & right symmetrical boots)
  for (const side of [-1, 1]) {
    const boot = new THREE.Shape();
    boot.moveTo(side * 0.018, 0.04);
    boot.lineTo(side * 0.18, -0.05);
    boot.quadraticCurveTo(side * 0.28, -0.09, side * 0.32, 0.01);
    boot.lineTo(side * 0.20, 0.26);
    boot.lineTo(side * 0.20, 0.50);
    boot.lineTo(side * 0.018, 0.50);
    boot.closePath();
    if (side < 0) {
      const pts = boot.getPoints(24).reverse();
      g.add(makeCenteredExtrude(new THREE.Shape(pts), goldMat));
    } else {
      g.add(makeCenteredExtrude(boot, goldMat));
    }
  }

  // 4. Central pierced lattice tower spire (true open 3D truss chords & diagonals)
  const chordThick = Math.max(0.022, extrudeDepth * 0.42);
  const legL0 = new THREE.Vector3(-0.185, 0.46, 0);
  const legR0 = new THREE.Vector3(0.185, 0.46, 0);
  const apex = new THREE.Vector3(0, 1.55, 0);
  const spineBot = new THREE.Vector3(0, 0.48, 0);

  addStrutBetween(g, legL0, apex, chordThick * 0.7, chordThick * 1.05, goldMat, 8);
  addStrutBetween(g, legR0, apex, chordThick * 0.7, chordThick * 1.05, goldMat, 8);
  addStrutBetween(g, spineBot, apex, chordThick * 0.65, chordThick * 0.85, goldMat, 8);

  const tierHeights = [0.48, 0.76, 1.04, 1.30];
  const tierHalfW = [0.185, 0.135, 0.088, 0.045];
  for (let i = 0; i < tierHeights.length; i++) {
    const y = tierHeights[i];
    const hw = tierHalfW[i];
    addStrutBetween(
      g,
      new THREE.Vector3(-hw, y, 0),
      new THREE.Vector3(hw, y, 0),
      chordThick * 0.62,
      chordThick * 0.62,
      goldMat,
      6,
    );
    if (i < tierHeights.length - 1) {
      const yNext = tierHeights[i + 1];
      const hwNext = tierHalfW[i + 1];
      addStrutBetween(
        g,
        new THREE.Vector3(-hw, y, 0),
        new THREE.Vector3(hwNext, yNext, 0),
        chordThick * 0.54,
        chordThick * 0.54,
        goldMat,
        6,
      );
      addStrutBetween(
        g,
        new THREE.Vector3(hw, y, 0),
        new THREE.Vector3(-hwNext, yNext, 0),
        chordThick * 0.54,
        chordThick * 0.54,
        goldMat,
        6,
      );
    }
  }

  // 5. Lower rising signal crescent
  const wave1 = new THREE.Shape();
  wave1.moveTo(-0.42, 1.72);
  wave1.bezierCurveTo(-0.24, 1.52, 0.14, 1.52, 0.40, 1.76);
  wave1.bezierCurveTo(0.16, 1.62, -0.14, 1.62, -0.34, 1.81);
  wave1.absarc(-0.38, 1.765, 0.06, 0.8, Math.PI * 1.4, true);
  wave1.closePath();
  g.add(makeCenteredExtrude(wave1, goldMat));

  // 6. Middle rising signal crescent
  const wave2 = new THREE.Shape();
  wave2.moveTo(-0.23, 1.98);
  wave2.bezierCurveTo(-0.10, 1.84, 0.10, 1.85, 0.25, 2.02);
  wave2.bezierCurveTo(0.10, 1.92, -0.06, 1.92, -0.17, 2.04);
  wave2.absarc(-0.20, 2.01, 0.045, 0.75, Math.PI * 1.4, true);
  wave2.closePath();
  g.add(makeCenteredExtrude(wave2, goldMat));

  // 7. Top golden sphere
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24), goldMat);
  orb.position.set(0.01, 2.18, 0);
  orb.castShadow = true;
  g.add(orb);

  if (darkBackdropMat) {
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.036, 10, 48),
      darkBackdropMat,
    );
    haloRing.position.set(0, 0.92, 0);
    haloRing.scale.set(0.86, 1.24, 1);
    haloRing.castShadow = true;
    g.add(haloRing);
  }

  return g;
}

/**
 * Builds the Museum-Grade Carved Granite, Dark-Basalt & Brushed-Gold Nepal Telecom Logo Stone Statue.
 * Zero bushes, zero coplanar Z-fighting, multi-tier lotus pedestal, draped brass stanchion chains,
 * fluted corner columns, twin stone buttresses, and proud 3D golden emblem on both faces.
 */
export function buildNepalTelecomLogoStoneStatue(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  lx: number,
  lz: number,
  rotY = 0,
): { root: THREE.Group; animatedNodes: THREE.Object3D[] } {
  const ntcMats = createNepalTelecomMaterials(textures);
  const root = new THREE.Group();
  root.position.set(lx, 0.1, lz);
  root.rotation.y = rotY;

  const animatedNodes: THREE.Object3D[] = [];

  // ---------------------------------------------------------------------------
  // 1. MULTI-TIERED CHISELLED GRANITE & BASALT PODIUM APRON (3.26m x 2.66m)
  // ---------------------------------------------------------------------------
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(3.26, 0.14, 2.66),
    ntcMats.lightGraniteMat,
  );
  apron.position.y = 0.07;
  apron.castShadow = true;
  apron.receiveShadow = true;

  const revealCourse = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 0.09, 2.36),
    ntcMats.darkBasaltMat,
  );
  revealCourse.position.y = 0.185;
  revealCourse.receiveShadow = true;

  const podiumStep = new THREE.Mesh(
    new THREE.BoxGeometry(2.78, 0.22, 2.18),
    ntcMats.lightGraniteMat,
  );
  podiumStep.position.y = 0.34;
  podiumStep.castShadow = true;
  podiumStep.receiveShadow = true;

  const brassPlinthBand = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 0.055, 1.84),
    ntcMats.ntcGoldMat,
  );
  brassPlinthBand.position.y = 0.475;
  brassPlinthBand.castShadow = true;

  root.add(apron, revealCourse, podiumStep, brassPlinthBand);

  // ---------------------------------------------------------------------------
  // 2. 4 TURNED STONE BOLLARDS WITH CARVED LOTUS PETALS + INTERLOCKED BRASS CHAINS
  // ---------------------------------------------------------------------------
  const bolX = 1.26;
  const bolZ = 0.96;
  const bollardTops: THREE.Vector3[] = [];
  const bollardCoords: Array<[number, number]> = [
    [-bolX, bolZ],
    [bolX, bolZ],
    [bolX, -bolZ],
    [-bolX, -bolZ],
  ];

  // Turned dark-basalt entasis bollard shaft (36 radial segments)
  const bollardProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.148, 0.0),
    new THREE.Vector2(0.148, 0.04),
    new THREE.Vector2(0.132, 0.07),
    new THREE.Vector2(0.128, 0.22),
    new THREE.Vector2(0.114, 0.40),
    new THREE.Vector2(0.100, 0.47),
    new THREE.Vector2(0.116, 0.50),
    new THREE.Vector2(0.001, 0.50),
  ];
  const bollardLatheGeo = new THREE.LatheGeometry(bollardProfile, 36);

  // Turned kalasha brass finial geometry (32 radial segments)
  const kalashaProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.068, 0.025),
    new THREE.Vector2(0.095, 0.065),
    new THREE.Vector2(0.076, 0.110),
    new THREE.Vector2(0.042, 0.135),
    new THREE.Vector2(0.056, 0.155),
    new THREE.Vector2(0.022, 0.185),
    new THREE.Vector2(0.001, 0.205),
  ];
  const kalashaGeo = new THREE.LatheGeometry(kalashaProfile, 32);

  for (const [bx, bz] of bollardCoords) {
    const bPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.08, 0.34),
      ntcMats.carvedGraniteMat,
    );
    bPlinth.position.set(bx, 0.18, bz);
    bPlinth.castShadow = true;

    const bPlinthBevel = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.045, 0.30),
      ntcMats.darkBasaltMat,
    );
    bPlinthBevel.position.set(bx, 0.24, bz);

    const bShaft = new THREE.Mesh(bollardLatheGeo, ntcMats.darkBasaltMat);
    bShaft.position.set(bx, 0.26, bz);
    bShaft.castShadow = true;

    // Double turned brass neck collar rings (32 segments)
    const bRingLow = new THREE.Mesh(
      new THREE.TorusGeometry(0.106, 0.014, 12, 32),
      ntcMats.ntcGoldMat,
    );
    bRingLow.rotation.x = Math.PI / 2;
    bRingLow.position.set(bx, 0.72, bz);

    const bRingHigh = new THREE.Mesh(
      new THREE.TorusGeometry(0.114, 0.015, 12, 32),
      ntcMats.ntcGoldMat,
    );
    bRingHigh.rotation.x = Math.PI / 2;
    bRingHigh.position.set(bx, 0.76, bz);

    // Carved 36-segment granite lotus capital + 12 sculpted relief petals around rim
    const bLotusCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.148, 0.104, 0.09, 36),
      ntcMats.carvedGraniteMat,
    );
    bLotusCap.position.set(bx, 0.81, bz);
    bLotusCap.castShadow = true;

    for (let p = 0; p < 12; p++) {
      const ang = (p / 12) * Math.PI * 2;
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 10, 8),
        ntcMats.carvedGraniteMat,
      );
      petal.scale.set(0.85, 1.45, 0.55);
      petal.position.set(bx + Math.cos(ang) * 0.125, 0.805, bz + Math.sin(ang) * 0.125);
      petal.rotation.y = -ang + Math.PI / 2;
      petal.rotation.x = -0.35;
      root.add(petal);
    }

    const bFinial = new THREE.Mesh(kalashaGeo, ntcMats.ntcGoldMat);
    bFinial.position.set(bx, 0.855, bz);
    bFinial.castShadow = true;

    bollardTops.push(new THREE.Vector3(bx, 0.72, bz));
    root.add(bPlinth, bPlinthBevel, bShaft, bRingLow, bRingHigh, bLotusCap, bFinial);
  }

  // Articulated 3D Interlocking Oval Brass Chain Links along catenary curves
  const chainLinkGeo = new THREE.TorusGeometry(0.032, 0.0095, 10, 22);
  chainLinkGeo.scale(1.55, 0.86, 1.0);
  for (let i = 0; i < 4; i++) {
    const pA = bollardTops[i];
    const pB = bollardTops[(i + 1) % 4];
    const dirVec = new THREE.Vector3().subVectors(pB, pA);
    const spanLen = dirVec.length();
    const linkStart = pA.clone().addScaledVector(dirVec.clone().normalize(), 0.12);
    const linkEnd = pB.clone().addScaledVector(dirVec.clone().normalize(), -0.12);
    const mid = new THREE.Vector3().addVectors(linkStart, linkEnd).multiplyScalar(0.5);
    mid.y -= 0.18;
    const chainCurve = new THREE.QuadraticBezierCurve3(linkStart, mid, linkEnd);

    // Anchor brass eye-clevises protruding smoothly from bollard ring
    for (const endPt of [linkStart, linkEnd]) {
      const clevis = new THREE.Mesh(
        new THREE.TorusGeometry(0.024, 0.008, 8, 16),
        ntcMats.ntcGoldMat,
      );
      clevis.position.copy(endPt);
      clevis.lookAt(mid);
      root.add(clevis);
    }

    const linkCount = Math.max(14, Math.round(spanLen * 11));
    for (let li = 0; li <= linkCount; li++) {
      const t = li / linkCount;
      const pt = chainCurve.getPoint(t);
      const tan = chainCurve.getTangent(t);
      const link = new THREE.Mesh(chainLinkGeo, ntcMats.ntcGoldMat);
      link.position.copy(pt);
      // Orient link X-axis along curve tangent, then alternate roll by 90 deg so consecutive links interlock!
      const qAlign = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), tan);
      const qRoll = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(1, 0, 0),
        li % 2 === 0 ? 0.25 : Math.PI / 2 + 0.25,
      );
      link.quaternion.multiplyQuaternions(qAlign, qRoll);
      link.castShadow = true;
      root.add(link);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. ARCHITECTURAL DADO PEDESTAL, FLUTED COLUMNS, SIDE MEDALLIONS & PLAQUES
  // ---------------------------------------------------------------------------
  const dadoCore = new THREE.Mesh(
    new THREE.BoxGeometry(2.16, 0.94, 1.56),
    ntcMats.darkBasaltMat,
  );
  dadoCore.position.y = 0.97;
  dadoCore.castShadow = true;
  dadoCore.receiveShadow = true;
  root.add(dadoCore);

  // Carved Corner Columns with plinth bases, 32-seg fluted shafts & capitals
  for (const sx of [-1.05, 1.05]) {
    for (const sz of [-0.75, 0.75]) {
      const colBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, 0.28),
        ntcMats.carvedGraniteMat,
      );
      colBase.position.set(sx, 0.56, sz);
      const colShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.125, 0.72, 32),
        ntcMats.carvedGraniteMat,
      );
      colShaft.position.set(sx, 0.97, sz);
      colShaft.castShadow = true;
      const colNeck = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.016, 12, 32),
        ntcMats.ntcGoldMat,
      );
      colNeck.rotation.x = Math.PI / 2;
      colNeck.position.set(sx, 1.32, sz);
      const colCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, 0.28),
        ntcMats.carvedGraniteMat,
      );
      colCap.position.set(sx, 1.39, sz);
      root.add(colBase, colShaft, colNeck, colCap);
    }
  }

  // Front & Rear Brass-Framed Dedication Plaques + Overhead Miniature Spot Hoods
  for (const sideSign of [-1, 1]) {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 0.70, 0.045),
      ntcMats.ntcGoldMat,
    );
    bezel.position.set(0, 0.97, sideSign * 0.79);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.76, 0.62),
      ntcMats.statuePlaqueMat,
    );
    plaque.position.set(0, 0.97, sideSign * 0.816);
    if (sideSign < 0) plaque.rotation.y = Math.PI;
    root.add(bezel, plaque);

    // 4 Brass Corner Rosettes on plaque frame
    for (const rx of [-0.88, 0.88]) {
      for (const ry of [0.66, 1.28]) {
        const stud = new THREE.Mesh(
          new THREE.SphereGeometry(0.028, 8, 8),
          ntcMats.ntcGoldMat,
        );
        stud.position.set(rx, ry, sideSign * 0.815);
        root.add(stud);
      }
    }
  }

  // East & West Side Bas-Relief Stone Medallions
  for (const sideX of [-1, 1]) {
    const medBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.05, 24),
      ntcMats.carvedGraniteMat,
    );
    medBack.rotation.z = Math.PI / 2;
    medBack.position.set(sideX * 1.09, 0.97, 0);
    const medRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.022, 8, 24),
      ntcMats.ntcGoldMat,
    );
    medRing.rotation.y = Math.PI / 2;
    medRing.position.set(sideX * 1.115, 0.97, 0);
    const medCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 1),
      ntcMats.ntcGoldMat,
    );
    medCore.position.set(sideX * 1.12, 0.97, 0);
    root.add(medBack, medRing, medCore);
  }

  // Multi-stepped Carved Cornice Cap & Lotus Pedestal Cradle
  const corniceLow = new THREE.Mesh(
    new THREE.BoxGeometry(2.88, 0.12, 1.92),
    ntcMats.carvedGraniteMat,
  );
  corniceLow.position.y = 1.50;
  corniceLow.castShadow = true;

  const corniceBrass = new THREE.Mesh(
    new THREE.BoxGeometry(2.80, 0.045, 1.80),
    ntcMats.ntcGoldMat,
  );
  corniceBrass.position.y = 1.58;

  const corniceTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.76, 0.14, 1.70),
    ntcMats.darkBasaltMat,
  );
  corniceTop.position.y = 1.67;
  corniceTop.castShadow = true;

  // Wide Carved Lotus Cradle Base seated flush atop corniceTop (y = 1.74..1.88)
  const lotusDeck = new THREE.Mesh(
    new THREE.BoxGeometry(2.72, 0.14, 0.94),
    ntcMats.carvedGraniteMat,
  );
  lotusDeck.position.y = 1.81;
  lotusDeck.castShadow = true;
  lotusDeck.receiveShadow = true;

  const lotusBrassTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.60, 0.04, 0.84),
    ntcMats.ntcGoldMat,
  );
  lotusBrassTrim.position.y = 1.895;

  // Sculpted front & rear lotus-petal frieze along the lotusDeck edge
  for (const lzSide of [-0.47, 0.47]) {
    for (let px = -0.88; px <= 0.881; px += 0.16) {
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        ntcMats.carvedGraniteMat,
      );
      petal.scale.set(1.15, 1.35, 0.45);
      petal.position.set(px, 1.81, lzSide);
      root.add(petal);
    }
  }

  root.add(corniceLow, corniceBrass, corniceTop, lotusDeck, lotusBrassTrim);

  // Corner Machined Recessed Uplight Fixtures (32-segment heatsink, brass bezel & glass dome)
  for (const lxOff of [-0.98, 0.98]) {
    for (const lzOff of [-0.66, 0.66]) {
      const mountFlange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.094, 0.024, 32),
        ntcMats.darkSteelMat,
      );
      mountFlange.position.set(lxOff, 1.752, lzOff);
      root.add(mountFlange);

      // 4 hex mounting bolts on flange rim
      for (let bi = 0; bi < 4; bi++) {
        const ba = (bi / 4) * Math.PI * 2 + Math.PI / 4;
        const hexBolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.016, 6),
          ntcMats.galvSteelMat,
        );
        hexBolt.position.set(lxOff + Math.cos(ba) * 0.078, 1.766, lzOff + Math.sin(ba) * 0.078);
        root.add(hexBolt);
      }

      // Ribbed anodized heatsink body + brushed-brass shroud + smooth glass dome lens
      const heatsink = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.074, 0.065, 32),
        ntcMats.darkSteelMat,
      );
      heatsink.position.set(lxOff, 1.79, lzOff);
      for (const fy of [1.775, 1.795, 1.815]) {
        const fin = new THREE.Mesh(
          new THREE.TorusGeometry(0.072, 0.005, 8, 32),
          ntcMats.darkSteelMat,
        );
        fin.rotation.x = Math.PI / 2;
        fin.position.set(lxOff, fy, lzOff);
        root.add(fin);
      }

      const brassBezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.072, 0.042, 32),
        ntcMats.ntcGoldMat,
      );
      brassBezel.position.set(lxOff, 1.835, lzOff);

      const bezelLip = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.010, 12, 32),
        ntcMats.ntcGoldMat,
      );
      bezelLip.rotation.x = Math.PI / 2;
      bezelLip.position.set(lxOff, 1.856, lzOff);

      const glassDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.050, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mats.warmLampMat,
      );
      glassDome.position.set(lxOff, 1.842, lzOff);
      root.add(heatsink, brassBezel, bezelLip, glassDome);
    }
  }

  // Twin Carved Double-Scroll Nepali Console Buttresses seated on lotusDeck (x = ±1.20)
  // Built from 3 bundled round stone columns + carved horizontal stone volute scrolls + turned kalasha finials
  const buttressFinialGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.072, 0.028),
      new THREE.Vector2(0.098, 0.068),
      new THREE.Vector2(0.048, 0.115),
      new THREE.Vector2(0.064, 0.135),
      new THREE.Vector2(0.001, 0.175),
    ],
    28,
  );

  for (const bx of [-1.20, 1.20]) {
    const pBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.62),
      ntcMats.darkBasaltMat,
    );
    pBase.position.set(bx, 1.90, 0);
    pBase.castShadow = true;

    const pBaseTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.05, 0.56),
      ntcMats.carvedGraniteMat,
    );
    pBaseTrim.position.set(bx, 1.98, 0);

    // Core dark basalt pier spine + 3 bundled carved cylindrical granite pilasters along Z
    const pierCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.42, 0.44),
      ntcMats.darkBasaltMat,
    );
    pierCore.position.set(bx, 2.21, 0);
    pierCore.castShadow = true;

    for (const pz of [-0.15, 0, 0.15]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.074, 0.42, 24),
        ntcMats.carvedGraniteMat,
      );
      col.position.set(bx, 2.21, pz);
      col.castShadow = true;
      root.add(col);
    }

    const bBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.04, 0.52),
      ntcMats.ntcGoldMat,
    );
    bBand.position.set(bx, 2.21, 0);

    const bCollar = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.54),
      ntcMats.carvedGraniteMat,
    );
    bCollar.position.set(bx, 2.45, 0);
    bCollar.castShadow = true;

    // Carved twin horizontal volute scroll cylinders (Ionic/Nepali stone scroll console cap!)
    for (const vz of [-0.18, 0.18]) {
      const scrollDrum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.22, 28),
        ntcMats.carvedGraniteMat,
      );
      scrollDrum.rotation.z = Math.PI / 2;
      scrollDrum.position.set(bx, 2.53, vz);
      scrollDrum.castShadow = true;

      for (const sideSign of [-1, 1]) {
        const scrollEye = new THREE.Mesh(
          new THREE.TorusGeometry(0.042, 0.012, 10, 24),
          ntcMats.ntcGoldMat,
        );
        scrollEye.rotation.y = Math.PI / 2;
        scrollEye.position.set(bx + sideSign * 0.112, 2.53, vz);
        root.add(scrollEye);
      }
      root.add(scrollDrum);
    }

    const bFinial = new THREE.Mesh(buttressFinialGeo, ntcMats.ntcGoldMat);
    bFinial.position.set(bx, 2.48, 0);
    bFinial.castShadow = true;

    root.add(pBase, pBaseTrim, pierCore, bBand, bCollar, bFinial);
  }

  // ---------------------------------------------------------------------------
  // 4. ZERO-Z-FIGHTING SCULPTED GRANITE & DARK-BASALT TEARDROP MONOLITH
  // ---------------------------------------------------------------------------
  const steleShape = new THREE.Shape();
  steleShape.moveTo(0, -0.05);
  steleShape.bezierCurveTo(-1.18, 0.15, -1.42, 1.42, -1.04, 2.38);
  steleShape.bezierCurveTo(-0.74, 3.12, -0.28, 3.44, 0.0, 3.46);
  steleShape.bezierCurveTo(0.32, 3.44, 0.80, 3.08, 1.08, 2.36);
  steleShape.bezierCurveTo(1.42, 1.42, 1.18, 0.15, 0, -0.05);
  steleShape.closePath();

  const steleBaseY = 1.92;

  // Outer carved light-granite surround: front/back surfaces at z = ±(0.11 + 0.035) = ±0.145
  const frameGeo = new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.045,
    bevelSegments: 5,
    curveSegments: 64,
  });
  frameGeo.translate(0, 0, -0.11);
  const steleFrame = new THREE.Mesh(frameGeo, ntcMats.carvedGraniteMat);
  steleFrame.position.y = steleBaseY;
  steleFrame.castShadow = true;
  steleFrame.receiveShadow = true;
  root.add(steleFrame);

  // Inner dark-basalt relief slab: front/back surfaces at z = ±(0.16 + 0.025) = ±0.185
  const basaltGeo = new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 5,
    curveSegments: 64,
  });
  basaltGeo.translate(0, 0, -0.16);
  const steleCore = new THREE.Mesh(basaltGeo, ntcMats.ntcRoyalBlueMat);
  steleCore.scale.set(0.89, 0.91, 1.0);
  steleCore.position.y = steleBaseY + 0.15;
  steleCore.castShadow = true;
  steleCore.receiveShadow = true;
  root.add(steleCore);

  // Silky 144-segment teardrop-contour brushed-gold perimeter bezel tracing steleCore
  const rawPts = steleShape.getSpacedPoints(144);
  const bezelPts = rawPts
    .slice(0, -1)
    .map((pt) => new THREE.Vector3(pt.x * 0.892, steleBaseY + 0.15 + pt.y * 0.912, 0));
  const bezelCurve = new THREE.CatmullRomCurve3(bezelPts, true);
  const bezelGeo = new THREE.TubeGeometry(bezelCurve, 160, 0.019, 14, true);
  for (const zSide of [-1, 1]) {
    const outerGoldTrim = new THREE.Mesh(bezelGeo, ntcMats.ntcGoldMat);
    outerGoldTrim.position.z = zSide * 0.186;
    root.add(outerGoldTrim);
  }

  // ---------------------------------------------------------------------------
  // 5. PROUD 3D BRUSHED-GOLD NEPAL TELECOM EMBLEM (CLEAR OF ALL BEZELS!)
  // ---------------------------------------------------------------------------
  const emblemScale = 0.94;
  for (const zSide of [-1, 1]) {
    const emblem = buildSculptedNtcEmblem3D(ntcMats.ntcGoldMat, null, 0.11, 0.018);
    emblem.scale.setScalar(emblemScale);
    emblem.position.set(0, steleBaseY + 1.00, zSide * 0.242);
    if (zSide < 0) emblem.rotation.y = Math.PI;
    root.add(emblem);
  }

  // Sculpted 32-segment Stone & Gold Kalasha Finial crowning the monolith apex
  const apexBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.28, 0.10, 32),
    ntcMats.carvedGraniteMat,
  );
  apexBase.position.y = steleBaseY + 3.50;
  const apexRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.020, 12, 32),
    ntcMats.ntcGoldMat,
  );
  apexRing.rotation.x = Math.PI / 2;
  apexRing.position.y = steleBaseY + 3.56;
  const apexUrn = new THREE.Mesh(
    new THREE.LatheGeometry(kalashaProfile, 32),
    ntcMats.ntcGoldMat,
  );
  apexUrn.scale.setScalar(1.38);
  apexUrn.position.y = steleBaseY + 3.57;
  const apexOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 24, 18),
    ntcMats.ntcGoldMat,
  );
  apexOrb.position.y = steleBaseY + 3.86;
  root.add(apexBase, apexRing, apexUrn, apexOrb);

  // Virtual museum uplights illuminating both front & rear golden emblem reliefs
  attachVirtualBeaconLight(root, 0, 2.05, 1.05, {
    color: 0xf5c451,
    distance: 11,
    decay: 1.5,
    intensityScale: 1.25,
    warmFlicker: false,
  });
  attachVirtualBeaconLight(root, 0, 2.05, -1.05, {
    color: 0xf5c451,
    distance: 10,
    decay: 1.5,
    intensityScale: 1.05,
    warmFlicker: false,
  });

  return { root, animatedNodes };
}

/**
 * Builds the ultra-detailed Nepal Telecom Wire Line Directorate Exchange Building,
 * FTTH/ODN Fiber Yard, and 21m Lattice Cellphone & Microwave Relay Tower
 * with integrated Nepal Telecom Golden Emblem Crest.
 */
export function buildNepalTelecomComplex(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  lx: number,
  lz: number,
): { group: THREE.Group; animatedNodes: THREE.Object3D[] } {
  const ntcMats = createNepalTelecomMaterials(textures);
  const telecom = new THREE.Group();
  telecom.position.set(lx, 0.1, lz);

  const animatedNodes: THREE.Object3D[] = [];

  // ---------------------------------------------------------------------------
  // 1. ARCHITECTURAL TELECOM EXCHANGE BUILDING (12.2m x 9.8m footprint)
  // ---------------------------------------------------------------------------
  const tBase = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.65, 9.8),
    ntcMats.pureBlackPlinthMat,
  );
  tBase.position.y = 0.325;
  tBase.castShadow = true;
  tBase.receiveShadow = true;

  // Front granite entry apron steps along South wall
  for (let st = 0; st < 2; st++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(5.6 - st * 0.4, 0.18, 0.46),
      ntcMats.lightGraniteMat,
    );
    step.position.set(0, 0.09 + st * 0.18, 5.10 - st * 0.22);
    step.receiveShadow = true;
    telecom.add(step);
  }

  const tPlinthStep = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 0.14, 8.6),
    ntcMats.darkBasaltMat,
  );
  tPlinthStep.position.y = 0.72;
  tPlinthStep.receiveShadow = true;

  // Main insulated exchange wall envelope
  const tShelter = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.10, 7.8), mats.whitePlasterMat);
  tShelter.position.y = 2.84;
  tShelter.castShadow = true;
  tShelter.receiveShadow = true;

  // Lower architectural dark-basalt dado / wainscot band around all 4 walls
  const dadoBand = new THREE.Mesh(
    new THREE.BoxGeometry(10.72, 1.05, 7.92),
    ntcMats.darkBasaltMat,
  );
  dadoBand.position.y = 1.315;
  dadoBand.receiveShadow = true;

  const waterTableTrim = new THREE.Mesh(
    new THREE.BoxGeometry(10.82, 0.09, 8.02),
    ntcMats.galvSteelMat,
  );
  waterTableTrim.position.y = 1.86;

  // Upper horizontal architectural reveal molding
  const upperBand = new THREE.Mesh(
    new THREE.BoxGeometry(10.76, 0.10, 7.96),
    ntcMats.acpCladMat,
  );
  upperBand.position.y = 4.62;

  // Corner dark-steel architectural pilasters with brass cap trims
  for (const sx of [-5.28, 5.28]) {
    for (const sz of [-3.88, 3.88]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 4.24, 0.46),
        ntcMats.darkSteelMat,
      );
      pilaster.position.set(sx, 2.86, sz);
      pilaster.castShadow = true;
      const pilCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.08, 0.52),
        ntcMats.ntcGoldMat,
      );
      pilCap.position.set(sx, 4.92, sz);
      telecom.add(pilaster, pilCap);
    }
  }

  // Vertical ACP cladding seam mullions on North/South & East/West walls
  for (const mx of [-4.45, -2.95, 2.95, 4.45]) {
    for (const sideZ of [-3.92, 3.92]) {
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 3.05, 0.06),
        ntcMats.darkSteelMat,
      );
      mullion.position.set(mx, 3.38, sideZ);
      telecom.add(mullion);
    }
  }
  for (const sideX of [-5.32, 5.32]) {
    const zPositions = sideX > 0 ? [-2.85, -1.52, 0.32, 3.12] : [-2.85, -0.95, 0.95, 2.85];
    for (const mz of zPositions) {
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 3.05, 0.10),
        ntcMats.darkSteelMat,
      );
      mullion.position.set(sideX, 3.38, mz);
      telecom.add(mullion);
    }
  }

  // 3-Layer Overhanging Architectural Parapet Cornice (replaces plain cyan block!)
  const soffitCornice = new THREE.Mesh(
    new THREE.BoxGeometry(11.15, 0.14, 8.35),
    ntcMats.darkSteelMat,
  );
  soffitCornice.position.y = 4.96;

  const cyanCoveReveal = new THREE.Mesh(
    new THREE.BoxGeometry(10.98, 0.08, 8.18),
    mats.cyanAccentMat,
  );
  cyanCoveReveal.position.y = 5.06;

  const fasciaCap = new THREE.Mesh(
    new THREE.BoxGeometry(11.24, 0.18, 8.44),
    ntcMats.acpCladMat,
  );
  fasciaCap.position.y = 5.19;
  fasciaCap.castShadow = true;

  const tRoofSlab = new THREE.Mesh(
    new THREE.BoxGeometry(10.96, 0.14, 8.16),
    ntcMats.darkBasaltMat,
  );
  tRoofSlab.position.y = 5.32;
  tRoofSlab.receiveShadow = true;

  telecom.add(
    tBase,
    tPlinthStep,
    tShelter,
    dadoBand,
    waterTableTrim,
    upperBand,
    soffitCornice,
    cyanCoveReveal,
    fasciaCap,
    tRoofSlab,
  );

  // ---------------------------------------------------------------------------
  // 2. SOUTH FRONT FACADE: FRAMED SIGNBOARD + GOOSENECK LIGHTS + UPLIGHTS
  // ---------------------------------------------------------------------------
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 2.95, 3.96);
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(7.92, 4.10, 0.16),
    mats.obsidianSteelMat,
  );
  backing.castShadow = true;
  backing.receiveShadow = true;
  const trimBezel = new THREE.Mesh(
    new THREE.BoxGeometry(7.76, 3.94, 0.04),
    ntcMats.ntcGoldMat,
  );
  trimBezel.position.z = 0.068;
  const frontBoard = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.8), mats.nepalTelecomMat);
  frontBoard.position.z = 0.092;
  boardGroup.add(backing, trimBezel, frontBoard);

  for (const bx of [-3.74, 3.74]) {
    for (const by of [-1.84, 1.84]) {
      const rivet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8),
        ntcMats.ntcGoldMat,
      );
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(bx, by, 0.04);
      boardGroup.add(rivet);
    }
  }
  for (const gx of [-2.4, 0, 2.4]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.56), ntcMats.darkSteelMat);
    arm.position.set(gx, 2.12, 0.25);
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.18, 16, 1, true),
      ntcMats.darkSteelMat,
    );
    hood.position.set(gx, 2.06, 0.52);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mats.warmLampMat);
    bulb.position.set(gx, 1.94, 0.52);
    boardGroup.add(arm, hood, bulb);
  }
  telecom.add(boardGroup);

  // Shared hollow angled louver baffle ring geometry (inner clear hole r=0.074 >> opticCore r=0.042 -> ZERO collision!)
  const hollowLouverProfile = [
    new THREE.Vector2(0.074, 0.005),
    new THREE.Vector2(0.074, -0.002),
    new THREE.Vector2(0.106, -0.015),
    new THREE.Vector2(0.106, -0.008),
    new THREE.Vector2(0.074, 0.005),
  ];
  const hollowLouverGeo = new THREE.LatheGeometry(hollowLouverProfile, 28);

  // Flanking Ultra-Detailed Architectural Louvered Bollard Lights on South Basalt Apron
  for (const sx of [-4.58, 4.58]) {
    const bLight = new THREE.Group();
    bLight.position.set(sx, 0.79, 4.15);

    // Chamfered bolted cast-iron base flange + 4 stainless hex anchor bolts
    const basePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.140, 0.155, 0.036, 20),
      ntcMats.darkSteelMat,
    );
    basePlate.position.y = 0.018;
    const baseCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104, 0.128, 0.048, 20),
      ntcMats.darkSteelMat,
    );
    baseCollar.position.y = 0.06;
    bLight.add(basePlate, baseCollar);
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2 + Math.PI / 4;
      const anchor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.028, 6),
        ntcMats.galvSteelMat,
      );
      anchor.position.set(Math.cos(ba) * 0.122, 0.042, Math.sin(ba) * 0.122);
      bLight.add(anchor);
    }

    // Tapered extruded dark-anodized shaft + stepped neck seat + gold trim ring
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.098, 0.56, 20),
      ntcMats.darkSteelMat,
    );
    shaft.position.y = 0.36;
    shaft.castShadow = true;
    const neckDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.108, 0.094, 0.024, 24),
      ntcMats.darkSteelMat,
    );
    neckDeck.position.y = 0.642;
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.096, 0.009, 8, 24),
      ntcMats.ntcGoldMat,
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.652;
    const emitterSocket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.054, 0.022, 16),
      ntcMats.darkSteelMat,
    );
    emitterSocket.position.y = 0.664;
    bLight.add(shaft, neckDeck, trimRing, emitterSocket);

    // Narrow frosted warm glass optic capsule strictly centered inside hollow cage (r=0.042, clear gap=0.032)
    const opticCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.165, 24),
      mats.warmLampMat,
    );
    opticCore.position.y = 0.752;
    const opticDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.warmLampMat,
    );
    opticDome.position.y = 0.834;
    bLight.add(opticCore, opticDome);

    // 4 True Hollow Angled Anti-Glare Louver Baffles + 3 Outer Vertical Guard Struts (ZERO mesh overlap!)
    for (let li = 0; li < 4; li++) {
      const louverRing = new THREE.Mesh(hollowLouverGeo, ntcMats.darkSteelMat);
      louverRing.position.y = 0.70 + li * 0.048;
      bLight.add(louverRing);
    }
    for (let ri = 0; ri < 3; ri++) {
      const ra = (ri / 3) * Math.PI * 2;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0075, 0.0075, 0.245, 6),
        ntcMats.galvSteelMat,
      );
      rod.position.set(Math.cos(ra) * 0.104, 0.772, Math.sin(ra) * 0.104);
      bLight.add(rod);
    }

    // Sculpted stepped spun-metal roof cap seated cleanly above optic dome + brass finial stud
    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.108, 0.132, 0.028, 24),
      ntcMats.darkSteelMat,
    );
    capBrim.position.y = 0.906;
    const capDome = new THREE.Mesh(
      new THREE.ConeGeometry(0.112, 0.075, 24),
      ntcMats.darkSteelMat,
    );
    capDome.position.y = 0.956;
    const capFinial = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 8),
      ntcMats.ntcGoldMat,
    );
    capFinial.position.y = 0.996;
    bLight.add(capBrim, capDome, capFinial);

    telecom.add(bLight);
  }

  // ---------------------------------------------------------------------------
  // 3. EAST SIDE WALL (+X): ARMORED SECURITY DOOR, KEYPAD & TWIN HVAC CONDENSERS
  // ---------------------------------------------------------------------------
  // Armored Double-Leaf Telecom Security Door cleanly proud of waterTableTrim (x = +5.42)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(5.42, 0.79, 1.75);

  const doorThreshold = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 1.88),
    ntcMats.galvSteelMat,
  );
  doorThreshold.position.set(0.02, 0.02, 0);
  const doorBackPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 2.54, 1.74),
    ntcMats.darkSteelMat,
  );
  doorBackPlate.position.set(-0.04, 1.29, 0);
  // 3-sided heavy mitered steel casing jambs & header
  for (const jz of [-0.84, 0.84]) {
    const jamb = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.56, 0.12),
      ntcMats.darkSteelMat,
    );
    jamb.position.set(0.03, 1.28, jz);
    doorGroup.add(jamb);
  }
  const headerJamb = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.14, 1.80),
    ntcMats.darkSteelMat,
  );
  headerJamb.position.set(0.03, 2.52, 0);

  // Twin recessed steel doors + center astragal mullion + brass bottom kickplates
  for (const dSign of [-1, 1]) {
    const dz = dSign * 0.39;
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 2.40, 0.75),
      ntcMats.acpCladMat,
    );
    leaf.position.set(0.035, 1.24, dz);
    const kickPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.24, 0.70),
      ntcMats.galvSteelMat,
    );
    kickPlate.position.set(0.072, 0.18, dz);
    const glassBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.72, 0.30),
      ntcMats.darkSteelMat,
    );
    glassBezel.position.set(0.068, 1.68, dz);
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.62, 0.22),
      mats.windowBayMat,
    );
    slit.position.set(0.072, 1.68, dz);
    // Horizontal stainless push bar + handle escutcheon
    const pushBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.05, 0.54),
      ntcMats.galvSteelMat,
    );
    pushBar.position.set(0.095, 1.06, dz);
    const leverHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.22, 0.04),
      ntcMats.ntcGoldMat,
    );
    leverHandle.position.set(0.09, 1.12, dSign * 0.10);
    doorGroup.add(leaf, kickPlate, glassBezel, slit, pushBar, leverHandle);

    // 3 Barrel hinges per outer edge
    for (const hy of [0.44, 1.24, 2.04]) {
      const hinge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8),
        ntcMats.darkSteelMat,
      );
      hinge.position.set(0.075, hy, dSign * 0.78);
      doorGroup.add(hinge);
    }
  }
  const doorAstragal = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 2.40, 0.04),
    ntcMats.darkSteelMat,
  );
  doorAstragal.position.set(0.072, 1.24, 0);

  // Cantilevered Steel Entry Canopy with Angled Tension Tie-Rods + Recessed LED Bulkhead
  const doorCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.09, 1.98),
    ntcMats.darkSteelMat,
  );
  doorCanopy.position.set(0.36, 2.68, 0);
  doorCanopy.rotation.z = -0.08;
  doorCanopy.castShadow = true;
  for (const cz of [-0.82, 0.82]) {
    addStrutBetween(
      doorGroup,
      new THREE.Vector3(-0.02, 3.18, cz),
      new THREE.Vector3(0.62, 2.68, cz),
      0.016,
      0.016,
      ntcMats.galvSteelMat,
      6,
      false,
    );
  }
  const doorLightTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.04, 0.62),
    ntcMats.darkSteelMat,
  );
  doorLightTrim.position.set(0.34, 2.61, 0);
  const doorLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.04, 0.54),
    mats.warmLampMat,
  );
  doorLight.position.set(0.34, 2.595, 0);

  // Detailed RFID Biometric Keypad Reader + Armored Conduit
  const keypadBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.28, 0.18),
    ntcMats.darkSteelMat,
  );
  keypadBox.position.set(0.04, 1.38, -1.06);
  const keypadScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.07, 0.11),
    mats.cyanAccentMat,
  );
  keypadScreen.position.set(0.042, 1.44, -1.06);
  const keypadLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.082, 0.022, 0.04),
    mats.emeraldAccentMat,
  );
  keypadLed.position.set(0.042, 1.36, -1.06);
  doorGroup.add(
    doorThreshold,
    doorBackPlate,
    headerJamb,
    doorAstragal,
    doorCanopy,
    doorLightTrim,
    doorLight,
    keypadBox,
    keypadScreen,
    keypadLed,
  );
  telecom.add(doorGroup);

  // Twin Industrial Split HVAC Condenser Units with Recessed Louvers, Wire Fan Grilles & Copper Lines
  for (let hi = 0; hi < 2; hi++) {
    const hz = -2.28 + hi * 1.50;
    const hvac = new THREE.Group();
    hvac.position.set(5.68, 0.79, hz);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.14, 1.18),
      ntcMats.darkBasaltMat,
    );
    pad.position.y = 0.07;
    pad.receiveShadow = true;

    for (const fz of [-0.42, 0.42]) {
      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.60, 0.07, 0.09),
        ntcMats.galvSteelMat,
      );
      foot.position.set(0, 0.175, fz);
      hvac.add(foot);
    }

    // Main powder-coated condenser casing + dark top louvered grille cap
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 1.06, 1.04),
      ntcMats.acpCladMat,
    );
    body.position.y = 0.74;
    body.castShadow = true;
    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.60, 0.06, 1.08),
      ntcMats.darkSteelMat,
    );
    topCap.position.y = 1.29;
    hvac.add(pad, body, topCap);

    // Side louvered coil intake slots & NEMA disconnect switch box
    for (let li = 0; li < 6; li++) {
      const sideLouver = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.03, 0.04),
        ntcMats.darkSteelMat,
      );
      sideLouver.position.set(0, 0.42 + li * 0.13, 0.53);
      sideLouver.rotation.x = 0.35;
      hvac.add(sideLouver);
    }
    const discBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.24, 0.18),
      ntcMats.galvSteelMat,
    );
    discBox.position.set(-0.28, 1.08, -0.68);
    const discHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.06, 0.04),
      ntcMats.safetyOrangeMat,
    );
    discHandle.position.set(-0.22, 1.08, -0.68);
    hvac.add(discBox, discHandle);

    // Deep Recessed Dark Fan Well + Protective Concentric & Cross Wire Fan Guard
    const fanWell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24),
      ntcMats.coaxBlackMat,
    );
    fanWell.rotation.z = Math.PI / 2;
    fanWell.position.set(0.27, 0.76, 0);
    const shroudRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.028, 10, 24),
      ntcMats.darkSteelMat,
    );
    shroudRing.rotation.y = Math.PI / 2;
    shroudRing.position.set(0.285, 0.76, 0);
    hvac.add(fanWell, shroudRing);

    // Concentric protective wire grille rings & radial ribs in front of spinning blades
    for (const gr of [0.11, 0.20, 0.28]) {
      const gRing = new THREE.Mesh(
        new THREE.TorusGeometry(gr, 0.007, 6, 20),
        ntcMats.galvSteelMat,
      );
      gRing.rotation.y = Math.PI / 2;
      gRing.position.set(0.315, 0.76, 0);
      hvac.add(gRing);
    }
    for (let si = 0; si < 4; si++) {
      const wireBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.64, 6),
        ntcMats.galvSteelMat,
      );
      wireBar.rotation.x = (si / 4) * Math.PI;
      wireBar.position.set(0.315, 0.76, 0);
      hvac.add(wireBar);
    }

    // 5 Swept Condenser Blades Spinning Inside Recessed Shroud
    const fanRotor = new THREE.Group();
    fanRotor.position.set(0.295, 0.76, 0);
    fanRotor.userData.noMerge = true;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.04, 14),
      ntcMats.darkSteelMat,
    );
    hub.rotation.z = Math.PI / 2;
    fanRotor.add(hub);
    for (let b = 0; b < 5; b++) {
      const ba = (b / 5) * Math.PI * 2;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.24, 0.075),
        ntcMats.galvSteelMat,
      );
      blade.rotation.x = ba;
      blade.rotation.z = 0.22;
      blade.position.set(0, Math.cos(ba) * 0.145, Math.sin(ba) * 0.145);
      fanRotor.add(blade);
    }
    const phase = hi * 1.7;
    fanRotor.userData.onFlickerUpdate = (elapsed: number) => {
      fanRotor.rotation.x = elapsed * 7.5 + phase;
    };
    animatedNodes.push(fanRotor);

    // Insulated Copper Suction + Liquid Conduits Sweeping into Wall Boot
    for (const pzOff of [0.22, 0.34]) {
      const conduitCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.52, pzOff),
        new THREE.Vector3(-0.22, 0.92, pzOff),
        new THREE.Vector3(-0.34, 1.38, pzOff),
      ]);
      const conduitMesh = new THREE.Mesh(
        new THREE.TubeGeometry(conduitCurve, 10, 0.022, 8, false),
        pzOff < 0.28 ? ntcMats.copperEarthMat : ntcMats.coaxBlackMat,
      );
      hvac.add(conduitMesh);
    }

    hvac.add(fanRotor);
    telecom.add(hvac);
  }

  // East upper rain-baffled intake louvers centered above twin HVAC bay (clear of security door canopy)
  for (const lzOff of [-2.28, -0.78]) {
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.08, 1.16), ntcMats.darkSteelMat);
    lBox.position.set(5.36, 3.68, lzOff);
    const lHood = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 1.24), ntcMats.galvSteelMat);
    lHood.position.set(5.46, 4.24, lzOff);
    lHood.rotation.z = -0.22;
    telecom.add(lBox, lHood);
    for (let s = 0; s < 5; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 1.02), ntcMats.galvSteelMat);
      slat.position.set(5.42, 3.26 + s * 0.19, lzOff);
      slat.rotation.z = 0.36;
      telecom.add(slat);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. WEST SIDE WALL (-X): 3-PHASE ATS POWER CABINET, EARTH PIT & SAFETY BOLLARDS
  // ---------------------------------------------------------------------------
  // Dual-bay Outdoor Rectifier / 3-Phase ATS Power Enclosure (x = -5.66, z = 0)
  const atsCabinet = new THREE.Group();
  atsCabinet.position.set(-5.66, 0.79, 0);
  const atsPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.10, 2.28),
    ntcMats.darkBasaltMat,
  );
  atsPad.position.y = 0.05;
  const atsBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 2.02, 2.15),
    ntcMats.galvSteelMat,
  );
  atsBody.position.y = 1.11;
  atsBody.castShadow = true;
  const atsRoof = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.10, 2.28),
    ntcMats.darkSteelMat,
  );
  atsRoof.position.y = 2.15;
  atsRoof.rotation.z = 0.08;
  atsCabinet.add(atsPad, atsBody, atsRoof);

  for (const dz of [-0.52, 0.52]) {
    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 1.80, 0.92),
      ntcMats.darkSteelMat,
    );
    doorPanel.position.set(-0.37, 1.10, dz);
    const meterBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.28, 0.38),
      ntcMats.galvSteelMat,
    );
    meterBezel.position.set(-0.375, 1.56, dz);
    const meterWin = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.22, 0.32),
      mats.cyanAccentMat,
    );
    meterWin.position.set(-0.38, 1.56, dz);
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.22, 0.05),
      ntcMats.ntcGoldMat,
    );
    latch.position.set(-0.39, 1.10, dz * 0.45);
    atsCabinet.add(doorPanel, meterBezel, meterWin, latch);
    for (let li = 0; li < 4; li++) {
      const ventSlat = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.035, 0.62),
        ntcMats.galvSteelMat,
      );
      ventSlat.position.set(-0.38, 0.34 + li * 0.08, dz);
      atsCabinet.add(ventSlat);
    }
  }
  const warnPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.43),
    ntcMats.warningSignMat,
  );
  warnPlaque.rotation.y = -Math.PI / 2;
  warnPlaque.position.set(-0.40, 0.76, 0);
  atsCabinet.add(warnPlaque);

  // Heavy Flanged Industrial Steel Safety Crash Bollards (Zero Z-Fighting Cap!)
  for (const bz of [-1.28, 1.28]) {
    const bol = new THREE.Group();
    bol.position.set(-0.38, 0, bz);
    const bPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.025, 0.24),
      ntcMats.darkSteelMat,
    );
    bPlate.position.y = 0.0125;
    bol.add(bPlate);
    for (const hx of [-0.08, 0.08]) {
      for (const hz of [-0.08, 0.08]) {
        const hb = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6),
          ntcMats.galvSteelMat,
        );
        hb.position.set(hx, 0.03, hz);
        bol.add(hb);
      }
    }
    const baseSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.076, 0.07, 18),
      ntcMats.darkSteelMat,
    );
    baseSleeve.position.y = 0.06;
    const sBollard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.064, 0.80, 20),
      ntcMats.safetyYellowMat,
    );
    sBollard.position.y = 0.495;
    sBollard.castShadow = true;
    // Dual recessed hazard rings
    for (const ry of [0.68, 0.79]) {
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.066, 0.066, 0.045, 20),
        ntcMats.darkSteelMat,
      );
      stripe.position.y = ry;
      bol.add(stripe);
    }
    // Clean stepped dark collar above cylinder shaft (zero Z-fighting!)
    const collarStep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.068, 0.035, 20),
      ntcMats.darkSteelMat,
    );
    collarStep.position.y = 0.912;
    const sCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      ntcMats.darkSteelMat,
    );
    sCap.position.y = 0.928;
    bol.add(baseSleeve, sBollard, collarStep, sCap);
    atsCabinet.add(bol);
  }
  telecom.add(atsCabinet);

  // West Upper Acoustic Exhaust Louvers
  for (const lzOff of [-1.75, 1.75]) {
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.32, 1.55), ntcMats.darkSteelMat);
    lBox.position.set(-5.36, 3.55, lzOff);
    const lHood = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 1.64), ntcMats.galvSteelMat);
    lHood.position.set(-5.46, 4.22, lzOff);
    lHood.rotation.z = 0.22;
    telecom.add(lBox, lHood);
    for (let s = 0; s < 5; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.38), ntcMats.galvSteelMat);
      slat.position.set(-5.42, 3.06 + s * 0.22, lzOff);
      slat.rotation.z = -0.35;
      telecom.add(slat);
    }
  }

  // Exposed Copper Grounding Busbar + Clean Grounded Copper Earth Inspection Pit on West Apron
  addStrutBetween(
    telecom,
    new THREE.Vector3(-5.39, 0.85, -2.55),
    new THREE.Vector3(-5.39, 5.28, -2.55),
    0.022,
    0.022,
    ntcMats.copperEarthMat,
    6,
    false,
  );
  // Wall equipotential bonding bar + curved copper down-strap into earth inspection pit
  const bondBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.14, 0.34),
    ntcMats.copperEarthMat,
  );
  bondBar.position.set(-5.41, 1.04, -2.55);
  const pitApron = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.64, 0.92),
    ntcMats.pureBlackPlinthMat,
  );
  pitApron.position.set(-5.88, 0.32, -2.55);
  pitApron.receiveShadow = true;
  const earthPitCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.12, 0.72),
    ntcMats.darkBasaltMat,
  );
  earthPitCurb.position.set(-5.88, 0.71, -2.55);
  const earthLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.036, 0.54),
    ntcMats.ntcGoldMat,
  );
  earthLid.position.set(-5.88, 0.775, -2.55);
  const earthBarTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.025, 0.06),
    ntcMats.copperEarthMat,
  );
  earthBarTop.position.set(-5.88, 0.798, -2.55);
  const pitLeadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.41, 1.02, -2.55),
    new THREE.Vector3(-5.58, 0.90, -2.55),
    new THREE.Vector3(-5.68, 0.78, -2.55),
  ]);
  const pitLead = new THREE.Mesh(
    new THREE.TubeGeometry(pitLeadCurve, 8, 0.018, 6, false),
    ntcMats.copperEarthMat,
  );
  telecom.add(bondBar, pitApron, earthPitCurb, earthLid, earthBarTop, pitLead);
  for (const bx of [-0.21, 0.21]) {
    for (const bz of [-0.21, 0.21]) {
      const pBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.026, 6),
        ntcMats.darkSteelMat,
      );
      pBolt.position.set(-5.88 + bx, 0.796, -2.55 + bz);
      telecom.add(pBolt);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. NORTH REAR WALL (-Z): FTTH DIAGRAM BOARD, ODF EXCHANGE, CABLE RISER & REELS
  // ---------------------------------------------------------------------------
  // Rear Illuminated FTTH / ODN Backbone Schematic Board (centered on North wall)
  const rearBoardGroup = new THREE.Group();
  rearBoardGroup.position.set(-0.35, 3.18, -3.96);
  const rearBack = new THREE.Mesh(
    new THREE.BoxGeometry(5.76, 2.94, 0.14),
    ntcMats.darkSteelMat,
  );
  const rearGoldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(5.58, 2.78, 0.04),
    ntcMats.ntcGoldMat,
  );
  rearGoldTrim.position.z = -0.058;
  const rearFace = new THREE.Mesh(
    new THREE.PlaneGeometry(5.46, 2.70),
    ntcMats.rearSchematicMat,
  );
  rearFace.position.z = -0.082;
  rearFace.rotation.y = Math.PI;
  rearBoardGroup.add(rearBack, rearGoldTrim, rearFace);
  for (const gx of [-1.7, 0, 1.7]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.46), ntcMats.darkSteelMat);
    arm.position.set(gx, 1.54, -0.24);
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.15, 16, 1, true),
      ntcMats.darkSteelMat,
    );
    hood.position.set(gx, 1.49, -0.45);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mats.warmLampMat);
    bulb.position.set(gx, 1.38, -0.45);
    rearBoardGroup.add(arm, hood, bulb);
  }
  telecom.add(rearBoardGroup);

  // Ultra-Detailed Dual-Door FTTH / ODN Fiber Splice Cabinet (x = +3.35, z = -4.34)
  const odfGroup = new THREE.Group();
  odfGroup.position.set(3.35, 0.79, -4.34);
  const odfBase = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.86), ntcMats.darkBasaltMat);
  odfBase.position.y = 0.08;
  const odfCab = new THREE.Mesh(new THREE.BoxGeometry(1.82, 2.16, 0.74), ntcMats.galvSteelMat);
  odfCab.position.y = 1.24;
  odfCab.castShadow = true;
  const odfHood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 0.92), ntcMats.darkSteelMat);
  odfHood.position.set(0, 2.38, -0.04);
  odfHood.rotation.x = 0.14;
  odfGroup.add(odfBase, odfCab, odfHood);

  // Corner L-anchor feet + roof lifting eye-lugs
  for (const ax of [-0.88, 0.88]) {
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.12, 0.10),
      ntcMats.darkSteelMat,
    );
    bracket.position.set(ax, 0.22, -0.36);
    const eye = new THREE.Mesh(
      new THREE.TorusGeometry(0.045, 0.012, 6, 12),
      ntcMats.galvSteelMat,
    );
    eye.position.set(ax * 0.9, 2.46, 0.04);
    odfGroup.add(bracket, eye);
  }

  for (const dx of [-0.44, 0.44]) {
    const doorTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.80, 1.92, 0.04),
      ntcMats.darkSteelMat,
    );
    doorTrim.position.set(dx, 1.24, -0.38);
    // Stainless piano hinge bar on outer edge + Recessed louvered intake vents
    const hingeStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 1.84, 0.03),
      ntcMats.galvSteelMat,
    );
    hingeStrip.position.set(dx + Math.sign(dx) * 0.39, 1.24, -0.39);
    const ventBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.36, 0.03),
      ntcMats.coaxBlackMat,
    );
    ventBox.position.set(dx, 0.56, -0.395);
    odfGroup.add(doorTrim, hingeStrip, ventBox);
    for (let li = 0; li < 5; li++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.50, 0.028, 0.045),
        ntcMats.galvSteelMat,
      );
      slat.position.set(dx, 0.44 + li * 0.06, -0.405);
      slat.rotation.x = 0.42;
      odfGroup.add(slat);
    }

    // 3-point stainless swing handle with gold lock cylinder
    const handleEsc = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.28, 0.035),
      ntcMats.galvSteelMat,
    );
    handleEsc.position.set(dx * 0.24, 1.24, -0.405);
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.18, 0.05),
      ntcMats.ntcGoldMat,
    );
    latch.position.set(dx * 0.24, 1.24, -0.425);
    odfGroup.add(handleEsc, latch);
  }
  // Matching symmetric framed blue telemetry LCD screens & emerald status circles on both ODF doors
  for (const dx of [-0.44, 0.44]) {
    const odfScreenBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.20, 0.04),
      ntcMats.galvSteelMat,
    );
    odfScreenBezel.position.set(dx, 1.88, -0.395);
    const odfLed = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.045), mats.cyanAccentMat);
    odfLed.position.set(dx, 1.88, -0.405);
    const odfStatusDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 14, 12),
      mats.emeraldAccentMat,
    );
    odfStatusDot.position.set(dx * 0.5, 1.73, -0.41);
    odfGroup.add(odfScreenBezel, odfLed, odfStatusDot);
  }
  // Dual curved armored fiber trunk conduits from ODF cabinet top up to Wall Feeder Riser
  for (const cx of [-0.14, -0.26]) {
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 2.38, 0.12),
      new THREE.Vector3(cx - 0.04, 2.86, 0.20),
      new THREE.Vector3(-0.20 + (cx + 0.20) * 0.4, 3.15, 0.26),
    ]);
    odfGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(trunkCurve, 8, 0.025, 6, false),
        cx < -0.20 ? ntcMats.fiberYellowMat : ntcMats.coaxBlackMat,
      ),
    );
  }
  telecom.add(odfGroup);

  // Vertical Galvanized Steel Waveguide Ladder Riser carrying 6 armored fiber & coax conduits up the North wall
  const riserX = 3.15;
  const riserZ = -4.08;
  for (const rx of [riserX - 0.28, riserX + 0.28]) {
    addStrutBetween(
      telecom,
      new THREE.Vector3(rx, 2.95, riserZ),
      new THREE.Vector3(rx, 5.56, riserZ),
      0.025,
      0.025,
      ntcMats.darkSteelMat,
      6,
      false,
    );
  }
  for (let ry = 3.2; ry <= 5.5; ry += 0.45) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.06), ntcMats.galvSteelMat);
    rung.position.set(riserX, ry, riserZ);
    telecom.add(rung);
  }
  for (let ci = 0; ci < 6; ci++) {
    const cx = riserX - 0.20 + ci * 0.08;
    const mat = ci < 3 ? ntcMats.fiberYellowMat : ntcMats.coaxBlackMat;
    addStrutBetween(
      telecom,
      new THREE.Vector3(cx, 2.95, riserZ + 0.03),
      new THREE.Vector3(cx, 5.56, riserZ + 0.03),
      0.022,
      0.022,
      mat,
      6,
      false,
    );
  }

  // 3 Detailed FTTH Fiber Optic Cable Spools with Spoked Flanges & Roller A-Frames
  const spoolMats = [ntcMats.fiberYellowMat, mats.cyanAccentMat, ntcMats.safetyOrangeMat];
  for (let si = 0; si < 3; si++) {
    const sx = -3.85 + si * 1.72;
    const sz = -4.38;
    const spoolGroup = new THREE.Group();
    spoolGroup.position.set(sx, 0.65, sz);

    for (const fx of [-0.44, 0.44]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.80, 0.74), ntcMats.darkSteelMat);
      stand.position.set(fx, 0.40, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.84), ntcMats.galvSteelMat);
      foot.position.set(fx, 0.04, 0);
      spoolGroup.add(stand, foot);
    }
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.08, 10),
      ntcMats.galvSteelMat,
    );
    axle.rotation.z = Math.PI / 2;
    axle.position.y = 0.66;

    for (const fx of [-0.30, 0.30]) {
      const flange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.58, 0.06, 20),
        mats.brassMat,
      );
      flange.rotation.z = Math.PI / 2;
      flange.position.set(fx, 0.66, 0);
      flange.castShadow = true;
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.09, 12),
        ntcMats.darkSteelMat,
      );
      hub.rotation.z = Math.PI / 2;
      hub.position.set(fx, 0.66, 0);
      spoolGroup.add(flange, hub);
    }
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.47, 0.54, 20),
      spoolMats[si],
    );
    core.rotation.z = Math.PI / 2;
    core.position.y = 0.66;
    // Helical outer coil rings on spool drum
    for (let ri = -2; ri <= 2; ri++) {
      const wrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.475, 0.025, 6, 20),
        spoolMats[si],
      );
      wrap.rotation.y = Math.PI / 2;
      wrap.position.set(ri * 0.10, 0.66, 0);
      spoolGroup.add(wrap);
    }
    spoolGroup.add(axle, core);
    telecom.add(spoolGroup);
  }

  // ---------------------------------------------------------------------------
  // 6. ROOFTOP SAFETY GUARDRAILS, HVAC SKIDS, ICE BRIDGE, GROUNDING & HATCH
  // ---------------------------------------------------------------------------
  const roofY = 5.39;
  const railSpanX = 5.28;
  const railSpanZ = 3.92;
  const railCorners: Array<[number, number]> = [
    [-railSpanX, -railSpanZ],
    [railSpanX, -railSpanZ],
    [railSpanX, railSpanZ],
    [-railSpanX, railSpanZ],
  ];
  for (let i = 0; i < 4; i++) {
    const [x1, z1] = railCorners[i];
    const [x2, z2] = railCorners[(i + 1) % 4];
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      const px = THREE.MathUtils.lerp(x1, x2, s / steps);
      const pz = THREE.MathUtils.lerp(z1, z2, s / steps);
      const postPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.025, 0.11),
        ntcMats.darkSteelMat,
      );
      postPad.position.set(px, roofY + 0.012, pz);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 1.0, 8),
        ntcMats.galvSteelMat,
      );
      post.position.set(px, roofY + 0.50, pz);
      telecom.add(postPad, post);
    }
    for (const ry of [roofY + 0.52, roofY + 0.98]) {
      addStrutBetween(
        telecom,
        new THREE.Vector3(x1, ry, z1),
        new THREE.Vector3(x2, ry, z2),
        0.028,
        0.028,
        ntcMats.galvSteelMat,
        6,
        false,
      );
    }
    // Yellow safety kick-plate along perimeter
    addStrutBetween(
      telecom,
      new THREE.Vector3(x1, roofY + 0.08, z1),
      new THREE.Vector3(x2, roofY + 0.08, z2),
      0.034,
      0.034,
      ntcMats.safetyYellowMat,
      6,
      false,
    );
  }

  // Rooftop RF Hazard Caution Plaque mounted at SW handrail
  const roofWarn = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.34),
    ntcMats.warningSignMat,
  );
  roofWarn.position.set(-4.35, roofY + 0.72, railSpanZ + 0.035);
  telecom.add(roofWarn);

  // Rooftop Copper Halo Grounding Busbar bonded to tower piers
  const groundLoopSpanX = 2.45;
  const groundLoopSpanZ = 2.45;
  const gCorners: Array<[number, number]> = [
    [-groundLoopSpanX, -groundLoopSpanZ],
    [groundLoopSpanX, -groundLoopSpanZ],
    [groundLoopSpanX, groundLoopSpanZ],
    [-groundLoopSpanX, groundLoopSpanZ],
  ];
  for (let i = 0; i < 4; i++) {
    const [gx1, gz1] = gCorners[i];
    const [gx2, gz2] = gCorners[(i + 1) % 4];
    addStrutBetween(
      telecom,
      new THREE.Vector3(gx1, roofY + 0.03, gz1),
      new THREE.Vector3(gx2, roofY + 0.03, gz2),
      0.015,
      0.015,
      ntcMats.copperEarthMat,
      6,
      false,
    );
  }

  // Heavy Galvanized Waveguide Ice Bridge with V-Hood Snow Shield + Smooth Curved Sweep Cables
  const bridgeP1 = new THREE.Vector3(riserX, roofY + 0.36, riserZ);
  const bridgeP2 = new THREE.Vector3(0.44, roofY + 0.36, 0.48);
  const bridgeDir = new THREE.Vector3().subVectors(bridgeP2, bridgeP1);
  const bridgeLen = bridgeDir.length();
  const bridgeAngleY = Math.atan2(bridgeDir.x, bridgeDir.z);

  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.copy(bridgeP1).add(bridgeP2).multiplyScalar(0.5);
  bridgeGroup.rotation.y = bridgeAngleY;

  // Dual steel channel side rails & cross-trapeze rungs
  for (const bxOff of [-0.28, 0.28]) {
    const sideRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.09, bridgeLen),
      ntcMats.darkSteelMat,
    );
    sideRail.position.set(bxOff, 0, 0);
    sideRail.castShadow = true;
    bridgeGroup.add(sideRail);
  }
  const bridgeRungs = Math.max(8, Math.floor(bridgeLen / 0.36));
  for (let ri = 0; ri <= bridgeRungs; ri++) {
    const rz = THREE.MathUtils.lerp(-bridgeLen * 0.47, bridgeLen * 0.47, ri / bridgeRungs);
    const rung = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.035, 0.055),
      ntcMats.galvSteelMat,
    );
    rung.position.set(0, -0.02, rz);
    bridgeGroup.add(rung);
  }
  // Pitched Galvanized V-Hood Ice Canopy over cables + H-Frame support stanchions
  for (const hoodTilt of [-0.32, 0.32]) {
    const hoodWing = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.025, bridgeLen + 0.14),
      ntcMats.galvSteelMat,
    );
    hoodWing.position.set(hoodTilt > 0 ? 0.16 : -0.16, 0.24, 0);
    hoodWing.rotation.z = hoodTilt;
    hoodWing.castShadow = true;
    bridgeGroup.add(hoodWing);
  }
  for (const t of [-0.42, -0.12, 0.18, 0.45]) {
    const sz = t * bridgeLen;
    for (const bxOff of [-0.31, 0.31]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.62, 6),
        ntcMats.darkSteelMat,
      );
      post.position.set(bxOff, -0.05, sz);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.03, 0.14),
        ntcMats.darkBasaltMat,
      );
      pad.position.set(bxOff, -0.345, sz);
      bridgeGroup.add(post, pad);
    }
  }
  telecom.add(bridgeGroup);

  // Smooth Curved Sweep Tubes running from North Wall Riser -> Ice Bridge -> Tower Feeder Rack
  const bridgeRight = new THREE.Vector3(Math.cos(bridgeAngleY), 0, -Math.sin(bridgeAngleY));
  for (let ci = 0; ci < 8; ci++) {
    const off = -0.21 + ci * 0.06;
    const mat = ci % 2 === 0 ? ntcMats.coaxBlackMat : ntcMats.fiberYellowMat;
    const riserXPos = riserX - 0.21 + ci * 0.06;
    const feedXPos = 0.44 + (ci - 3.5) * 0.052;
    const sweepPts = [
      new THREE.Vector3(riserXPos, roofY + 0.04, riserZ + 0.03),
      new THREE.Vector3(riserXPos, roofY + 0.34, riserZ + 0.12),
      new THREE.Vector3(
        bridgeP1.x + bridgeRight.x * off,
        roofY + 0.40,
        bridgeP1.z + bridgeRight.z * off,
      ),
      new THREE.Vector3(
        bridgeP2.x + bridgeRight.x * off,
        roofY + 0.40,
        bridgeP2.z + bridgeRight.z * off,
      ),
      new THREE.Vector3(feedXPos, roofY + 0.42, 1.05),
      new THREE.Vector3(feedXPos, roofY + 0.65, 1.14),
    ];
    const sweepCurve = new THREE.CatmullRomCurve3(sweepPts);
    const sweepMesh = new THREE.Mesh(
      new THREE.TubeGeometry(sweepCurve, 18, 0.017, 6, false),
      mat,
    );
    telecom.add(sweepMesh);
  }

  // Rooftop Access Hatch with Pitched Curb, Hinges, Grab Rail & OSHA Guard Frame
  const hatchGroup = new THREE.Group();
  hatchGroup.position.set(-3.65, roofY, 2.25);
  const hatchCurb = new THREE.Mesh(
    new THREE.BoxGeometry(1.20, 0.34, 1.20),
    ntcMats.darkSteelMat,
  );
  hatchCurb.position.y = 0.17;
  hatchCurb.castShadow = true;
  const hatchLid = new THREE.Mesh(
    new THREE.BoxGeometry(1.30, 0.07, 1.30),
    ntcMats.galvSteelMat,
  );
  hatchLid.position.y = 0.37;
  hatchLid.rotation.x = 0.04;
  hatchLid.castShadow = true;
  const hatchHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.05, 0.06),
    ntcMats.safetyYellowMat,
  );
  hatchHandle.position.set(0, 0.42, 0.52);
  hatchGroup.add(hatchCurb, hatchLid, hatchHandle);
  // 2 Heavy strap hinges & 3-sided yellow OSHA safety handrail around hatch opening
  for (const hx of [-0.42, 0.42]) {
    const hinge = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.05, 0.24),
      ntcMats.darkSteelMat,
    );
    hinge.position.set(hx, 0.41, -0.56);
    hatchGroup.add(hinge);
  }
  const hGuardCorners: Array<[number, number]> = [
    [-0.72, -0.72],
    [0.72, -0.72],
    [0.72, 0.72],
    [-0.72, 0.72],
  ];
  for (const [gx, gz] of hGuardCorners) {
    const gp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6),
      ntcMats.safetyYellowMat,
    );
    gp.position.set(gx, 0.525, gz);
    hatchGroup.add(gp);
  }
  for (let i = 0; i < 3; i++) {
    const [x1, z1] = hGuardCorners[i];
    const [x2, z2] = hGuardCorners[i + 1];
    for (const gy of [0.55, 1.02]) {
      addStrutBetween(
        hatchGroup,
        new THREE.Vector3(x1, gy, z1),
        new THREE.Vector3(x2, gy, z2),
        0.022,
        0.022,
        ntcMats.safetyYellowMat,
        6,
        false,
      );
    }
  }
  telecom.add(hatchGroup);

  // Twin Industrial Rooftop Precision HVAC / Heat-Exchanger Skids with Louvers, Fan Guards & Piping
  for (let ri = 0; ri < 2; ri++) {
    const rz = -1.92 + ri * 1.48;
    const skidGroup = new THREE.Group();
    skidGroup.position.set(-3.85, roofY, rz);

    // C-channel steel dunnage rails & 4 spring vibration isolators
    for (const dz of [-0.42, 0.42]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(1.64, 0.09, 0.11),
        ntcMats.darkSteelMat,
      );
      rail.position.set(0, 0.045, dz);
      skidGroup.add(rail);
      for (const dx of [-0.66, 0.66]) {
        const springIso = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.065, 0.08, 8),
          ntcMats.safetyYellowMat,
        );
        springIso.position.set(dx, 0.12, dz);
        skidGroup.add(springIso);
      }
    }

    // Main insulated sheet-metal condenser cabinet + top sloped bezel
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.68, 1.02),
      ntcMats.acpCladMat,
    );
    body.position.set(0, 0.49, 0);
    body.castShadow = true;
    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(1.54, 0.06, 1.08),
      ntcMats.darkSteelMat,
    );
    topCap.position.set(0, 0.85, 0);
    skidGroup.add(body, topCap);

    // Front & back louvered condenser coil grilles
    for (const sideX of [-0.745, 0.745]) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.52, 0.84),
        ntcMats.darkSteelMat,
      );
      frame.position.set(sideX, 0.50, 0);
      skidGroup.add(frame);
      for (let li = 0; li < 5; li++) {
        const louver = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.035, 0.78),
          ntcMats.galvSteelMat,
        );
        louver.position.set(sideX + Math.sign(sideX) * 0.012, 0.32 + li * 0.09, 0);
        louver.rotation.z = Math.sign(sideX) * 0.35;
        skidGroup.add(louver);
      }
    }

    // Side electrical disconnect box + telemetry LED + copper refrigerant lines
    const elecBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.36, 0.10),
      ntcMats.galvSteelMat,
    );
    elecBox.position.set(0.38, 0.52, 0.54);
    const elecLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.03, 0.02),
      mats.emeraldAccentMat,
    );
    elecLed.position.set(0.46, 0.62, 0.595);
    skidGroup.add(elecBox, elecLed);

    for (const pzOff of [-0.14, 0.14]) {
      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.72, 0.34, pzOff),
        new THREE.Vector3(0.92, 0.34, pzOff),
        new THREE.Vector3(0.96, 0.12, pzOff),
        new THREE.Vector3(0.96, 0.02, pzOff),
      ]);
      const pipeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(pipeCurve, 8, 0.022, 6, false),
        pzOff < 0 ? ntcMats.copperEarthMat : ntcMats.coaxBlackMat,
      );
      const boot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.065, 0.08, 8),
        ntcMats.darkSteelMat,
      );
      boot.position.set(0.96, 0.04, pzOff);
      skidGroup.add(pipeMesh, boot);
    }

    // Dual Top Recessed Condenser Fan Cowlings + Concentric Wire Fan Guards + Spinning Blades
    for (const fx of [-0.36, 0.36]) {
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16),
        ntcMats.coaxBlackMat,
      );
      well.position.set(fx, 0.885, 0);
      const cowling = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.025, 8, 18),
        ntcMats.galvSteelMat,
      );
      cowling.rotation.x = Math.PI / 2;
      cowling.position.set(fx, 0.92, 0);
      skidGroup.add(well, cowling);

      // Protective concentric grille rings over fan
      for (const gr of [0.11, 0.20]) {
        const guardRing = new THREE.Mesh(
          new THREE.TorusGeometry(gr, 0.009, 6, 14),
          ntcMats.darkSteelMat,
        );
        guardRing.rotation.x = Math.PI / 2;
        guardRing.position.set(fx, 0.945, 0);
        skidGroup.add(guardRing);
      }

      const roofFanRotor = new THREE.Group();
      roofFanRotor.position.set(fx, 0.91, 0);
      roofFanRotor.userData.noMerge = true;
      const fHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10),
        ntcMats.darkSteelMat,
      );
      roofFanRotor.add(fHub);
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.21, 0.012, 0.065),
          ntcMats.galvSteelMat,
        );
        blade.rotation.y = ang;
        blade.rotation.x = 0.25;
        blade.position.set(Math.cos(ang) * 0.12, 0, -Math.sin(ang) * 0.12);
        roofFanRotor.add(blade);
      }
      const fanPhase = ri * 1.3 + (fx > 0 ? 0.8 : 0);
      roofFanRotor.userData.onFlickerUpdate = (elapsed: number) => {
        roofFanRotor.rotation.y = elapsed * 8.4 + fanPhase;
      };
      skidGroup.add(roofFanRotor);
      animatedNodes.push(roofFanRotor);
    }

    telecom.add(skidGroup);
  }

  // Precision GPS / GNSS 5G Synchronization Receiver Mushroom Dome on East Roof Stand
  const gpsGroup = new THREE.Group();
  gpsGroup.position.set(4.88, roofY, 2.85);
  const gpsPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.04, 0.24),
    ntcMats.darkSteelMat,
  );
  gpsPad.position.y = 0.02;
  const gpsPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.034, 1.48, 8),
    ntcMats.galvSteelMat,
  );
  gpsPole.position.y = 0.74;
  const gpsCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.05, 0.08, 10),
    ntcMats.darkSteelMat,
  );
  gpsCollar.position.y = 1.45;
  const gpsDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    ntcMats.radomeWhiteMat,
  );
  gpsDome.position.y = 1.48;
  gpsGroup.add(gpsPad, gpsPole, gpsCollar, gpsDome);
  telecom.add(gpsGroup);

  // ---------------------------------------------------------------------------
  // 7. ULTRA-DETAILED SELF-SUPPORTING K-DIAMOND STEEL LATTICE CELL/MICROWAVE TOWER
  // ---------------------------------------------------------------------------
  const tower = new THREE.Group();
  const baseY = roofY; // 5.39m
  const towerTopY = 17.6; // 12.21m tall 8-bay self-supporting truss above roof
  const bayCount = 8;
  const halfBase = 1.84;
  const halfTop = 0.60;

  const legPosAt = (t: number, sx: number, sz: number) => {
    const hSpan = THREE.MathUtils.lerp(halfBase, halfTop, t);
    const y = THREE.MathUtils.lerp(baseY + 0.28, towerTopY, t);
    return new THREE.Vector3(sx * hSpan, y, sz * hSpan);
  };

  // Heavy Rooftop Steel Grillage I-Beams (Top/Bottom Flanges + Central Webs)
  for (const sx of [-1, 1]) {
    // X-spanning I-beam
    const webX = new THREE.Mesh(
      new THREE.BoxGeometry(4.45, 0.16, 0.06),
      ntcMats.darkSteelMat,
    );
    webX.position.set(0, baseY + 0.10, sx * halfBase);
    const topFlX = new THREE.Mesh(
      new THREE.BoxGeometry(4.48, 0.04, 0.28),
      ntcMats.darkSteelMat,
    );
    topFlX.position.set(0, baseY + 0.19, sx * halfBase);
    const botFlX = topFlX.clone();
    botFlX.position.y = baseY + 0.02;
    botFlX.castShadow = true;

    // Z-spanning I-beam
    const webZ = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.16, 4.45),
      ntcMats.darkSteelMat,
    );
    webZ.position.set(sx * halfBase, baseY + 0.10, 0);
    const topFlZ = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.04, 4.48),
      ntcMats.darkSteelMat,
    );
    topFlZ.position.set(sx * halfBase, baseY + 0.19, 0);
    const botFlZ = topFlZ.clone();
    botFlZ.position.y = baseY + 0.02;
    botFlZ.castShadow = true;

    tower.add(webX, topFlX, botFlX, webZ, topFlZ, botFlZ);
  }

  const cornerSigns: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  // Triangle Gusset Stiffener Geometry for Tower Base Piers
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0, 0);
  gussetShape.lineTo(0.24, 0);
  gussetShape.lineTo(0, 0.34);
  gussetShape.closePath();
  const baseGussetGeo = new THREE.ExtrudeGeometry(gussetShape, {
    depth: 0.036,
    bevelEnabled: false,
  });
  baseGussetGeo.translate(0, 0, -0.018);

  // 4 Tapered Tubular Steel Legs + Concrete Piers + Gusset Stiffeners + 8 Anchor Bolts + Bolted Splice Flanges
  for (const [sx, sz] of cornerSigns) {
    const pBot = legPosAt(0, sx, sz);

    const pierPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.24, 0.76),
      ntcMats.darkBasaltMat,
    );
    pierPedestal.position.set(pBot.x, baseY + 0.12, pBot.z);
    pierPedestal.castShadow = true;
    tower.add(pierPedestal);

    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.055, 0.62),
      ntcMats.darkSteelMat,
    );
    basePlate.position.set(pBot.x, baseY + 0.265, pBot.z);
    tower.add(basePlate);

    // 4 Radial Triangular Welded Gusset Stiffener Fins around each tower leg shoe
    for (let gi = 0; gi < 4; gi++) {
      const fin = new THREE.Mesh(baseGussetGeo, ntcMats.darkSteelMat);
      fin.position.set(pBot.x, baseY + 0.29, pBot.z);
      fin.rotation.y = (gi / 4) * Math.PI * 2;
      tower.add(fin);
    }

    // 8 Hex Anchor Bolt & Double-Nut Studs per pier
    const boltOffsets: Array<[number, number]> = [
      [-0.24, -0.24],
      [0, -0.25],
      [0.24, -0.24],
      [0.25, 0],
      [0.24, 0.24],
      [0, 0.25],
      [-0.24, 0.24],
      [-0.25, 0],
    ];
    for (const [bx, bz] of boltOffsets) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.12, 6),
        ntcMats.galvSteelMat,
      );
      bolt.position.set(pBot.x + bx, baseY + 0.33, pBot.z + bz);
      tower.add(bolt);
    }

    // Copper ground bond strap from pier baseplate outward to rooftop ground halo
    addStrutBetween(
      tower,
      new THREE.Vector3(pBot.x, baseY + 0.26, pBot.z),
      new THREE.Vector3(sx * groundLoopSpanX, baseY + 0.04, sz * groundLoopSpanZ),
      0.014,
      0.014,
      ntcMats.copperEarthMat,
      6,
      false,
    );

    // 8 Leg Sections + Bolted Square Splice Flange Collars
    for (let b = 0; b < bayCount; b++) {
      const t0 = b / bayCount;
      const t1 = (b + 1) / bayCount;
      const a0 = legPosAt(t0, sx, sz);
      const a1 = legPosAt(t1, sx, sz);
      const rBot = THREE.MathUtils.lerp(0.145, 0.074, t0);
      const rTop = THREE.MathUtils.lerp(0.145, 0.074, t1);
      addStrutBetween(tower, a0, a1, rTop, rBot, ntcMats.galvSteelMat, 12, true);

      // Bolted flange splice junction (2 stacked octagonal flange plates + 4 perimeter bolt studs)
      const flangeR = rTop + 0.075;
      const flangeRing = new THREE.Mesh(
        new THREE.CylinderGeometry(flangeR, flangeR, 0.08, 8),
        ntcMats.darkSteelMat,
      );
      flangeRing.position.copy(a1);
      tower.add(flangeRing);
      for (let bi = 0; bi < 4; bi++) {
        const ba = (bi / 4) * Math.PI * 2 + Math.PI / 4;
        const stud = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.13, 6),
          ntcMats.galvSteelMat,
        );
        stud.position.set(
          a1.x + Math.cos(ba) * (flangeR - 0.022),
          a1.y,
          a1.z + Math.sin(ba) * (flangeR - 0.022),
        );
        tower.add(stud);
      }
    }
  }

  // 8 Bays of Full 3D K-Diamond Sub-Truss Bracing, Riveted Gussets & Internal Plan Diaphragms
  for (let b = 0; b < bayCount; b++) {
    const t0 = b / bayCount;
    const t1 = (b + 1) / bayCount;
    const tMid = (t0 + t1) * 0.5;
    const strutR = THREE.MathUtils.lerp(0.044, 0.024, t0);

    for (let f = 0; f < 4; f++) {
      const [sx0, sz0] = cornerSigns[f];
      const [sx1, sz1] = cornerSigns[(f + 1) % 4];
      const c00 = legPosAt(t0, sx0, sz0);
      const c10 = legPosAt(t0, sx1, sz1);
      const c01 = legPosAt(t1, sx0, sz0);
      const c11 = legPosAt(t1, sx1, sz1);
      const mL = legPosAt(tMid, sx0, sz0);
      const mR = legPosAt(tMid, sx1, sz1);

      const botCenter = new THREE.Vector3().addVectors(c00, c10).multiplyScalar(0.5);
      const topCenter = new THREE.Vector3().addVectors(c01, c11).multiplyScalar(0.5);
      const midCenter = new THREE.Vector3()
        .add(c00)
        .add(c11)
        .add(c10)
        .add(c01)
        .multiplyScalar(0.25);

      // Primary Horizontal Top Girt (+ Bottom Girt on Bay 0)
      addStrutBetween(tower, c01, c11, strutR, strutR, ntcMats.galvSteelMat, 6, true);
      if (b === 0) {
        addStrutBetween(tower, c00, c10, strutR * 1.12, strutR * 1.12, ntcMats.darkSteelMat, 6, true);
      }

      // Primary Cross-X Diagonals
      addStrutBetween(tower, c00, c11, strutR * 0.80, strutR * 0.80, ntcMats.galvSteelMat, 6, true);
      addStrutBetween(tower, c10, c01, strutR * 0.80, strutR * 0.80, ntcMats.galvSteelMat, 6, true);

      // Riveted Dark-Steel Central Gusset Plate + Center Bolt Boss
      const gusset = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, 0.045),
        ntcMats.darkSteelMat,
      );
      gusset.position.copy(midCenter);
      if (f === 1 || f === 3) gusset.rotation.y = Math.PI / 2;
      tower.add(gusset);

      // Sub-Horizontal Mid-Bay Girt & K-Diamond Secondary Hip Diagonals (Bays 0–5)
      if (b < 6) {
        addStrutBetween(tower, mL, mR, strutR * 0.60, strutR * 0.60, ntcMats.darkSteelMat, 6, false);
      }
      if (b < 5) {
        // K-diamond V-ties from mid-girt ends to bottom & top center nodes
        addStrutBetween(tower, botCenter, mL, strutR * 0.54, strutR * 0.54, ntcMats.galvSteelMat, 5, false);
        addStrutBetween(tower, botCenter, mR, strutR * 0.54, strutR * 0.54, ntcMats.galvSteelMat, 5, false);
        addStrutBetween(tower, topCenter, mL, strutR * 0.50, strutR * 0.50, ntcMats.galvSteelMat, 5, false);
        addStrutBetween(tower, topCenter, mR, strutR * 0.50, strutR * 0.50, ntcMats.galvSteelMat, 5, false);
      }
      if (b < 4) {
        // Central vertical spine tie connecting bottom-center through X-gusset to top-center
        addStrutBetween(tower, botCenter, topCenter, strutR * 0.52, strutR * 0.52, ntcMats.darkSteelMat, 5, false);
      }
    }

    // Internal Horizontal Plan-Brace Diagonals + Inner Diamond Ring at every Bay Top
    const pNW = legPosAt(t1, -1, -1);
    const pSE = legPosAt(t1, 1, 1);
    const pNE = legPosAt(t1, 1, -1);
    const pSW = legPosAt(t1, -1, 1);
    addStrutBetween(tower, pNW, pSE, 0.025, 0.025, ntcMats.darkSteelMat, 6, false);
    addStrutBetween(tower, pNE, pSW, 0.025, 0.025, ntcMats.darkSteelMat, 6, false);

    if (b < 6) {
      const mN = new THREE.Vector3().addVectors(pNW, pNE).multiplyScalar(0.5);
      const mE = new THREE.Vector3().addVectors(pNE, pSE).multiplyScalar(0.5);
      const mS = new THREE.Vector3().addVectors(pSE, pSW).multiplyScalar(0.5);
      const mW = new THREE.Vector3().addVectors(pSW, pNW).multiplyScalar(0.5);
      addStrutBetween(tower, mN, mE, 0.020, 0.020, ntcMats.galvSteelMat, 5, false);
      addStrutBetween(tower, mE, mS, 0.020, 0.020, ntcMats.galvSteelMat, 5, false);
      addStrutBetween(tower, mS, mW, 0.020, 0.020, ntcMats.galvSteelMat, 5, false);
      addStrutBetween(tower, mW, mN, 0.020, 0.020, ntcMats.galvSteelMat, 5, false);
    }
  }

  // ---------------------------------------------------------------------------
  // 8. OSHA CAGED CLIMBING LADDER + ANTI-CLIMB GATE + 10-LINE RF/FIBER FEEDER
  // ---------------------------------------------------------------------------
  const ladderX = -0.36;
  const ladderZAt = (y: number) => {
    const t = THREE.MathUtils.clamp((y - baseY) / (towerTopY - baseY), 0, 1);
    return THREE.MathUtils.lerp(halfBase * 0.72, halfTop * 0.65, t);
  };

  const ladBotL = new THREE.Vector3(ladderX - 0.19, baseY + 0.08, ladderZAt(baseY));
  const ladTopL = new THREE.Vector3(ladderX - 0.19, towerTopY - 0.10, ladderZAt(towerTopY));
  const ladBotR = new THREE.Vector3(ladderX + 0.19, baseY + 0.08, ladderZAt(baseY));
  const ladTopR = new THREE.Vector3(ladderX + 0.19, towerTopY - 0.10, ladderZAt(towerTopY));
  addStrutBetween(tower, ladBotL, ladTopL, 0.026, 0.026, ntcMats.darkSteelMat, 6, false);
  addStrutBetween(tower, ladBotR, ladTopR, 0.026, 0.026, ntcMats.darkSteelMat, 6, false);

  // Central Fall-Arrest Safety Wire Rail down middle of ladder
  addStrutBetween(
    tower,
    new THREE.Vector3(ladderX, baseY + 0.30, ladderZAt(baseY) - 0.02),
    new THREE.Vector3(ladderX, towerTopY - 0.12, ladderZAt(towerTopY) - 0.02),
    0.010,
    0.010,
    ntcMats.galvSteelMat,
    5,
    false,
  );

  // Lockable Safety-Yellow Anti-Climb Security Shield at Base of Ladder
  const gateMidY = baseY + 1.25;
  const gateMidZ = ladderZAt(gateMidY) + 0.04;
  const antiClimbPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 1.48, 0.045),
    ntcMats.safetyYellowMat,
  );
  antiClimbPlate.position.set(ladderX, gateMidY, gateMidZ);
  antiClimbPlate.rotation.x = -0.095;
  tower.add(antiClimbPlate);

  const rungCount = 36;
  const hoopPositions: THREE.Vector3[] = [];
  for (let r = 0; r <= rungCount; r++) {
    const frac = r / rungCount;
    const ry = THREE.MathUtils.lerp(baseY + 0.35, towerTopY - 0.25, frac);
    const rz = ladderZAt(ry);
    const rung = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.38, 6),
      ntcMats.galvSteelMat,
    );
    rung.rotation.z = Math.PI / 2;
    rung.position.set(ladderX, ry, rz);
    tower.add(rung);

    if (r >= 7 && r % 4 === 0 && r < rungCount - 1) {
      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.017, 6, 16, Math.PI * 1.25),
        ntcMats.galvSteelMat,
      );
      hoop.rotation.x = Math.PI / 2;
      hoop.rotation.z = -Math.PI * 0.125;
      hoop.position.set(ladderX, ry, rz + 0.16);
      tower.add(hoop);
      hoopPositions.push(new THREE.Vector3(ladderX, ry, rz + 0.16));
    }
  }
  // 5 Vertical longitudinal safety-cage straps connecting all OSHA hoops
  if (hoopPositions.length >= 2) {
    const pFirst = hoopPositions[0];
    const pLast = hoopPositions[hoopPositions.length - 1];
    for (const ang of [-Math.PI * 0.35, -Math.PI * 0.18, 0, Math.PI * 0.18, Math.PI * 0.35]) {
      const dx = Math.sin(ang) * 0.34;
      const dz = Math.cos(ang) * 0.34;
      addStrutBetween(
        tower,
        new THREE.Vector3(pFirst.x + dx, pFirst.y, pFirst.z + dz),
        new THREE.Vector3(pLast.x + dx, pLast.y, pLast.z + dz),
        0.012,
        0.012,
        ntcMats.galvSteelMat,
        5,
        false,
      );
    }
  }

  // 10-Line Corrugated RF Coax + Armored Fiber/DC Vertical Feeder Ladder
  const feedX = 0.44;
  const feedZAt = (y: number) => ladderZAt(y) - 0.15;
  for (let ci = 0; ci < 10; ci++) {
    const cx = feedX + (ci - 4.5) * 0.048;
    const mat = ci % 3 === 1 ? ntcMats.fiberYellowMat : ntcMats.coaxBlackMat;
    addStrutBetween(
      tower,
      new THREE.Vector3(cx, baseY + 0.25, feedZAt(baseY)),
      new THREE.Vector3(cx, towerTopY - 0.20, feedZAt(towerTopY)),
      0.017,
      0.017,
      mat,
      6,
      false,
    );
  }
  for (let cy = baseY + 0.85; cy < towerTopY - 0.3; cy += 0.92) {
    const cleat = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.048, 0.085),
      ntcMats.darkSteelMat,
    );
    cleat.position.set(feedX, cy, feedZAt(cy));
    tower.add(cleat);
  }

  // Dedicated Copper Earthing Busbar down West leg into rooftop ground loop
  addStrutBetween(
    tower,
    legPosAt(0.01, -1, 1).add(new THREE.Vector3(-0.08, 0, 0.08)),
    legPosAt(0.98, -1, 1).add(new THREE.Vector3(-0.05, 0, 0.05)),
    0.018,
    0.018,
    ntcMats.copperEarthMat,
    6,
    false,
  );

  // ---------------------------------------------------------------------------
  // 9. TWO OPEN-BAR-GRATE SERVICE PLATFORMS, SWING GATES, WORK LIGHTS & FIBER BOXES
  // ---------------------------------------------------------------------------
  const addWorkPlatform = (tFrac: number, halfSpanExtra: number) => {
    const py = THREE.MathUtils.lerp(baseY + 0.28, towerTopY, tFrac);
    const legSpan = THREE.MathUtils.lerp(halfBase, halfTop, tFrac);
    const platHalf = legSpan + halfSpanExtra;

    const corners: Array<[number, number]> = [
      [-platHalf, -platHalf],
      [platHalf, -platHalf],
      [platHalf, platHalf],
      [-platHalf, platHalf],
    ];
    for (let i = 0; i < 4; i++) {
      const [x1, z1] = corners[i];
      const [x2, z2] = corners[(i + 1) % 4];
      addStrutBetween(
        tower,
        new THREE.Vector3(x1, py, z1),
        new THREE.Vector3(x2, py, z2),
        0.048,
        0.048,
        ntcMats.darkSteelMat,
        6,
        true,
      );
      addStrutBetween(
        tower,
        new THREE.Vector3(x1, py + 0.08, z1),
        new THREE.Vector3(x2, py + 0.08, z2),
        0.028,
        0.028,
        ntcMats.safetyYellowMat,
        6,
        false,
      );

      for (let s = 0; s < 3; s++) {
        const px = THREE.MathUtils.lerp(x1, x2, s / 3);
        const pz = THREE.MathUtils.lerp(z1, z2, s / 3);
        const st = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.026, 1.06, 6),
          ntcMats.galvSteelMat,
        );
        st.position.set(px, py + 0.53, pz);
        tower.add(st);
      }
      addStrutBetween(
        tower,
        new THREE.Vector3(x1, py + 1.06, z1),
        new THREE.Vector3(x2, py + 1.06, z2),
        0.026,
        0.026,
        ntcMats.galvSteelMat,
        6,
        false,
      );
      addStrutBetween(
        tower,
        new THREE.Vector3(x1, py + 0.54, z1),
        new THREE.Vector3(x2, py + 0.54, z2),
        0.020,
        0.020,
        ntcMats.galvSteelMat,
        6,
        false,
      );
    }

    // Open slatted galvanized bar-grate floor bars + structural cross joists
    const slatStep = 0.24;
    for (let sx = -platHalf + slatStep; sx < platHalf; sx += slatStep) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.06, platHalf * 1.96),
        ntcMats.galvSteelMat,
      );
      bar.position.set(sx, py, 0);
      tower.add(bar);
    }
    for (let sz = -platHalf + slatStep * 1.5; sz < platHalf; sz += slatStep * 1.5) {
      const crossJoist = new THREE.Mesh(
        new THREE.BoxGeometry(platHalf * 1.96, 0.05, 0.045),
        ntcMats.darkSteelMat,
      );
      crossJoist.position.set(0, py - 0.03, sz);
      tower.add(crossJoist);
    }

    // Diagonal knee-brace outriggers from tower legs up to cantilevered deck corners
    for (const [cx, cz] of corners) {
      addStrutBetween(
        tower,
        new THREE.Vector3(cx * (legSpan / platHalf), py - 0.65, cz * (legSpan / platHalf)),
        new THREE.Vector3(cx * 0.94, py - 0.02, cz * 0.94),
        0.032,
        0.032,
        ntcMats.darkSteelMat,
        6,
        false,
      );
    }

    // Self-closing Safety-Yellow OSHA Ladder Hatch Swing Gate on South deck
    const swingGate = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.035, 0.035),
      ntcMats.safetyYellowMat,
    );
    swingGate.position.set(ladderX, py + 0.96, platHalf * 0.72);
    swingGate.rotation.y = 0.25;
    tower.add(swingGate);

    // Weatherproof NEMA-4X Fiber/DC Surge Combiner Box + Coiled Fiber Slack Loop + Corner Work LED
    const jBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.40, 0.52, 0.24),
      ntcMats.acpCladMat,
    );
    jBox.position.set(-platHalf + 0.24, py + 0.58, platHalf - 0.16);
    const jLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.03, 0.02),
      mats.cyanAccentMat,
    );
    jLed.position.set(-platHalf + 0.24, py + 0.74, platHalf - 0.035);
    const slackCoil = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.018, 6, 18),
      ntcMats.fiberYellowMat,
    );
    slackCoil.position.set(-platHalf + 0.78, py + 0.58, platHalf - 0.12);
    tower.add(jBox, jLed, slackCoil);

    // Corner waterproof LED floodlight pod
    const podArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.26),
      ntcMats.darkSteelMat,
    );
    podArm.position.set(platHalf - 0.12, py + 1.12, platHalf - 0.08);
    const podLens = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.06, 0.10),
      mats.warmLampMat,
    );
    podLens.position.set(platHalf - 0.12, py + 1.08, platHalf + 0.04);
    tower.add(podArm, podLens);

    return { py, platHalf };
  };

  addWorkPlatform(0.42, 0.44); // Mid platform (~y = 10.6m)
  const upperPlat = addWorkPlatform(0.84, 0.54); // Upper sector platform (~y = 15.7m)

  // ---------------------------------------------------------------------------
  // 10. INTEGRATED NEPAL TELECOM TOWER CREST BANNERS (Bay 3 South & North Faces)
  // ---------------------------------------------------------------------------
  const bannerT = 0.28;
  const bannerY = THREE.MathUtils.lerp(baseY + 0.28, towerTopY, bannerT);
  const bannerZ = THREE.MathUtils.lerp(halfBase, halfTop, bannerT) + 0.14;
  for (const sideZ of [-1, 1]) {
    const signBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.74, 1.38, 0.11),
      ntcMats.darkSteelMat,
    );
    signBox.position.set(0, bannerY, sideZ * bannerZ);
    signBox.castShadow = true;
    const goldRim = new THREE.Mesh(
      new THREE.BoxGeometry(2.64, 1.28, 0.03),
      ntcMats.ntcGoldMat,
    );
    goldRim.position.set(0, bannerY, sideZ * (bannerZ + 0.048));
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.54, 1.22),
      ntcMats.ntcLogoBannerMat,
    );
    signFace.position.set(0, bannerY, sideZ * (bannerZ + 0.068));
    if (sideZ < 0) signFace.rotation.y = Math.PI;
    tower.add(signBox, goldRim, signFace);

    // Top twin floodlight arms illuminating the banner NTC crest
    for (const fx of [-0.85, 0.85]) {
      const fArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.05, 0.36),
        ntcMats.darkSteelMat,
      );
      fArm.position.set(fx, bannerY + 0.72, sideZ * (bannerZ + 0.18));
      const fLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        mats.warmLampMat,
      );
      fLamp.position.set(fx, bannerY + 0.67, sideZ * (bannerZ + 0.32));
      tower.add(fArm, fLamp);
    }
  }

  // ---------------------------------------------------------------------------
  // 11. 4 CARRIER-GRADE SHROUDED MICROWAVE BACKHAUL DRUM DISHES (WITH ODU & WAVEGUIDES)
  // ---------------------------------------------------------------------------
  const addMicrowaveDrumDish = (
    y: number,
    azimRad: number,
    radius: number,
    distFromCenter: number,
  ) => {
    const dishMount = new THREE.Group();
    dishMount.position.set(0, y, 0);
    dishMount.rotation.y = azimRad;

    // Vertical standoff pipe mast + collar clamping bracket
    const subMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.15, 8),
      ntcMats.galvSteelMat,
    );
    subMast.position.set(0, 0, distFromCenter - 0.38);
    const boom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.064, distFromCenter + 0.38, 10),
      ntcMats.galvSteelMat,
    );
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0, distFromCenter * 0.48);
    dishMount.add(subMast, boom);

    // Dual triangular stabilizer tie-backs + threaded azimuth/elevation turnbuckles
    for (const [tx, ty] of [
      [-0.52, -0.45],
      [0.52, -0.45],
      [0, 0.50],
    ] as Array<[number, number]>) {
      addStrutBetween(
        dishMount,
        new THREE.Vector3(tx, ty, 0.18),
        new THREE.Vector3(0, 0, distFromCenter - 0.28),
        0.024,
        0.024,
        ntcMats.galvSteelMat,
        6,
      );
    }
    // Diagonal sway-brace stabilizer pipe anchored out to parabolic drum rim collar
    addStrutBetween(
      dishMount,
      new THREE.Vector3(-0.56, 0.32, 0.14),
      new THREE.Vector3(-radius * 0.56, 0.08, distFromCenter + radius * 0.24),
      0.022,
      0.022,
      ntcMats.darkSteelMat,
      6,
    );
    // Azimuth & elevation turnbuckle fine-adjustment jack screw behind yoke
    addStrutBetween(
      dishMount,
      new THREE.Vector3(0.28, -0.18, distFromCenter - 0.38),
      new THREE.Vector3(0.18, 0.16, distFromCenter + 0.04),
      0.018,
      0.018,
      ntcMats.ntcGoldMat,
      6,
      false,
    );

    // Split-Mount Finned ODU Transceiver Chassis + Status LED + Elliptical Brass Waveguide Feed
    const odu = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.48, 0.24),
      ntcMats.darkSteelMat,
    );
    odu.position.set(0, -0.05, distFromCenter - 0.20);
    dishMount.add(odu);
    for (let fi = -2; fi <= 2; fi++) {
      const oFin = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.42, 0.06),
        ntcMats.galvSteelMat,
      );
      oFin.position.set(fi * 0.075, -0.05, distFromCenter - 0.34);
      dishMount.add(oFin);
    }
    const oduLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.025, 0.02),
      mats.emeraldAccentMat,
    );
    oduLed.position.set(0.14, 0.12, distFromCenter - 0.33);
    dishMount.add(oduLed);

    const flexCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, -0.04, distFromCenter - 0.12),
      new THREE.Vector3(0.20, 0.10, distFromCenter - 0.01),
      new THREE.Vector3(0.04, 0.03, distFromCenter + 0.10),
    ]);
    const flexFeed = new THREE.Mesh(
      new THREE.TubeGeometry(flexCurve, 12, 0.026, 8, false),
      ntcMats.copperEarthMat,
    );
    dishMount.add(flexFeed);

    // Parabolic Spun-Aluminum Reflector Bowl + Deep Radome Shroud + Bolted Rim Clamps + NTC MW-LINK Face
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.34, radius * 0.44, 28),
      ntcMats.galvSteelMat,
    );
    bowl.rotation.x = Math.PI / 2;
    bowl.position.set(0, 0, distFromCenter + radius * 0.16);
    bowl.castShadow = true;

    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, radius * 0.44, 28, 1, true),
      ntcMats.radomeWhiteMat,
    );
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(0, 0, distFromCenter + radius * 0.48);
    shroud.castShadow = true;

    const radomeFace = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 1.01, 28),
      ntcMats.mwDrumFaceMat,
    );
    radomeFace.position.set(0, 0, distFromCenter + radius * 0.70);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.01, 0.038, 8, 28),
      ntcMats.darkSteelMat,
    );
    rimRing.position.set(0, 0, distFromCenter + radius * 0.695);

    for (let ci = 0; ci < 8; ci++) {
      const ca = (ci / 8) * Math.PI * 2;
      const clamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.055, 0.08),
        ntcMats.galvSteelMat,
      );
      clamp.position.set(
        Math.cos(ca) * (radius * 1.03),
        Math.sin(ca) * (radius * 1.03),
        distFromCenter + radius * 0.68,
      );
      dishMount.add(clamp);
    }

    dishMount.add(bowl, shroud, radomeFace, rimRing);
    tower.add(dishMount);
  };

  addMicrowaveDrumDish(12.2, -0.34, 0.96, 1.62); // Primary South-West trunk dish
  addMicrowaveDrumDish(13.5, 1.48, 0.74, 1.42);  // Secondary East backhaul dish
  addMicrowaveDrumDish(14.5, -2.08, 0.56, 1.24); // Upper North-West E-band hop dish
  addMicrowaveDrumDish(11.6, 2.38, 0.46, 1.18);  // Lower North-East spur link dish

  // ---------------------------------------------------------------------------
  // 12. HEAVY TRIANGULAR 3-SECTOR 4G/5G HEADFRAME TRUSS + 9 MACRO/MIMO ANTENNAS + ANEMOMETER
  // ---------------------------------------------------------------------------
  const sectorY = upperPlat.py + 1.34;
  const triVertexR = upperPlat.platHalf + 0.64; // Triangular truss outer vertex radius (~1.98m)
  const faceDist = triVertexR * 0.5; // Normal distance from tower center to each triangle boom face
  const boomLen = triVertexR * Math.sqrt(3);
  const boomVerticalGap = 0.56; // Dual upper/lower chord truss spacing

  for (let s = 0; s < 3; s++) {
    const va = (s / 3) * Math.PI * 2 + 0.25 + Math.PI / 3;
    const vx = Math.sin(va) * triVertexR;
    const vz = Math.cos(va) * triVertexR;
    for (const dy of [-boomVerticalGap * 0.5, boomVerticalGap * 0.5]) {
      const cornerSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.14, 8),
        ntcMats.darkSteelMat,
      );
      cornerSleeve.position.set(vx, sectorY + dy, vz);
      tower.add(cornerSleeve);
    }
    addStrutBetween(
      tower,
      new THREE.Vector3(vx, sectorY - boomVerticalGap * 0.5, vz),
      new THREE.Vector3(vx, sectorY + boomVerticalGap * 0.5, vz),
      0.032,
      0.032,
      ntcMats.darkSteelMat,
      6,
      false,
    );
  }

  for (let s = 0; s < 3; s++) {
    const az = (s / 3) * Math.PI * 2 + 0.25;
    const sec = new THREE.Group();
    sec.position.y = sectorY;
    sec.rotation.y = az;

    // Dual Upper & Lower Horizontal Boom Chords + Lattice Truss Webbing + Diagonal Kicker Struts
    const vA = new THREE.Vector3(-boomLen * 0.5, 0, faceDist);
    const vB = new THREE.Vector3(boomLen * 0.5, 0, faceDist);
    for (const dy of [-boomVerticalGap * 0.5, boomVerticalGap * 0.5]) {
      addStrutBetween(
        sec,
        new THREE.Vector3(vA.x, dy, vA.z),
        new THREE.Vector3(vB.x, dy, vB.z),
        0.040,
        0.040,
        ntcMats.galvSteelMat,
        8,
        true,
      );
    }
    // Vertical & zig-zag lattice web struts joining top & bottom chords along face boom
    const webSteps = 4;
    for (let wi = 0; wi <= webSteps; wi++) {
      const wx = THREE.MathUtils.lerp(vA.x, vB.x, wi / webSteps);
      addStrutBetween(
        sec,
        new THREE.Vector3(wx, -boomVerticalGap * 0.5, faceDist),
        new THREE.Vector3(wx, boomVerticalGap * 0.5, faceDist),
        0.022,
        0.022,
        ntcMats.darkSteelMat,
        6,
        false,
      );
      if (wi < webSteps) {
        const wxNext = THREE.MathUtils.lerp(vA.x, vB.x, (wi + 1) / webSteps);
        addStrutBetween(
          sec,
          new THREE.Vector3(wx, wi % 2 === 0 ? -boomVerticalGap * 0.5 : boomVerticalGap * 0.5, faceDist),
          new THREE.Vector3(wxNext, wi % 2 === 0 ? boomVerticalGap * 0.5 : -boomVerticalGap * 0.5, faceDist),
          0.020,
          0.020,
          ntcMats.galvSteelMat,
          5,
          false,
        );
      }
    }
    // Heavy Horizontal Standoff Tie-Arms + Diagonal Lower Kicker Braces back to Tower Shaft
    for (const sxOff of [-0.52, 0.52]) {
      addStrutBetween(
        sec,
        new THREE.Vector3(sxOff * 0.55, 0, 0.42),
        new THREE.Vector3(sxOff, 0, faceDist),
        0.032,
        0.032,
        ntcMats.galvSteelMat,
        6,
      );
      addStrutBetween(
        sec,
        new THREE.Vector3(sxOff * 0.55, -0.78, 0.46),
        new THREE.Vector3(sxOff, -boomVerticalGap * 0.5, faceDist),
        0.028,
        0.028,
        ntcMats.darkSteelMat,
        6,
      );
    }

    // Helper: Build a detailed Dual-Band 4G/LTE Multi-Port Macro Panel Antenna with Scissor Downtilt & RF Ports
    const addMacroPanel = (px: number, height: number) => {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, height + 0.34, 8),
        ntcMats.darkSteelMat,
      );
      pipe.position.set(px, 0.14, faceDist + 0.06);
      sec.add(pipe);

      // Upper & lower horizontal clamp U-bolts & scissor downtilt brackets
      for (const cy of [-0.42, 0.52]) {
        const clampArm = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.07, 0.22),
          ntcMats.galvSteelMat,
        );
        clampArm.position.set(px, cy, faceDist + 0.14);
        sec.add(clampArm);
      }

      const antGroup = new THREE.Group();
      antGroup.position.set(px, 0.22, faceDist + 0.28);
      antGroup.rotation.x = 0.08; // Authentic ~4.5° electrical/mechanical downtilt

      const radome = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, height, 0.15),
        ntcMats.radomeWhiteMat,
      );
      radome.castShadow = true;
      // Front vertical dipole channel ridges for realistic ribbed fiberglass radome silhouette
      for (const rx of [-0.09, 0.09]) {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, height - 0.08, 0.025),
          ntcMats.acpCladMat,
        );
        rib.position.set(rx, 0, 0.075);
        antGroup.add(rib);
      }
      const topCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.055, 0.17),
        ntcMats.darkSteelMat,
      );
      topCap.position.y = height * 0.5 + 0.02;
      const botCap = topCap.clone();
      botCap.position.y = -height * 0.5 - 0.02;
      const rearSpine = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, height - 0.18, 0.06),
        ntcMats.galvSteelMat,
      );
      rearSpine.position.z = -0.095;
      antGroup.add(radome, topCap, botCap, rearSpine);

      // 4 Bottom 4.3-10 RF Port Collars + 2 Motorized RET Actuator Canisters
      for (let pi = 0; pi < 4; pi++) {
        const portX = -0.105 + pi * 0.07;
        const rfPort = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8),
          ntcMats.ntcGoldMat,
        );
        rfPort.position.set(portX, -height * 0.5 - 0.08, 0.01);
        antGroup.add(rfPort);
      }
      for (const retX of [-0.09, 0.09]) {
        const retCan = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8),
          ntcMats.darkSteelMat,
        );
        retCan.position.set(retX, -height * 0.5 - 0.09, -0.05);
        antGroup.add(retCan);
      }
      sec.add(antGroup);
    };

    // Left & Right Tall 4G/LTE Macro Panels
    addMacroPanel(-0.76, 1.82);
    addMacroPanel(0.76, 1.82);

    // Center: Wide 5G Massive MIMO 64T64R Active Antenna Unit (AAU) with Cast Cooling Fins
    {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.034, 1.48, 8),
        ntcMats.darkSteelMat,
      );
      pipe.position.set(0, 0.12, faceDist + 0.06);

      const aau = new THREE.Group();
      aau.position.set(0, 0.24, faceDist + 0.27);
      aau.rotation.x = 0.09;

      const aauRadome = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.96, 0.18),
        ntcMats.radomeWhiteMat,
      );
      aauRadome.castShadow = true;
      const aauTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.50, 0.06, 0.20),
        ntcMats.darkSteelMat,
      );
      aauTrim.position.y = 0.49;
      const aauBot = aauTrim.clone();
      aauBot.position.y = -0.49;
      aau.add(aauRadome, aauTrim, aauBot);

      // 7 Cast-aluminum vertical heatsink cooling fins on rear of 5G AAU
      for (let fi = -3; fi <= 3; fi++) {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.028, 0.84, 0.095),
          ntcMats.galvSteelMat,
        );
        fin.position.set(fi * 0.062, 0, -0.13);
        aau.add(fin);
      }
      sec.add(pipe, aau);
    }

    // Twin Finned Remote Radio Units (RRUs) + Central Raycap Surge Drum + 6 RF/Fiber Drip-Loop Jumpers
    for (const rruX of [-0.46, 0.46]) {
      const rru = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.50, 0.18),
        ntcMats.galvSteelMat,
      );
      rru.position.set(rruX, -0.14, faceDist - 0.18);
      const rruLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.028, 0.02),
        mats.emeraldAccentMat,
      );
      rruLed.position.set(rruX, -0.32, faceDist - 0.275);
      sec.add(rru, rruLed);

      for (let fi = -1; fi <= 1; fi++) {
        const rFin = new THREE.Mesh(
          new THREE.BoxGeometry(0.025, 0.44, 0.06),
          ntcMats.darkSteelMat,
        );
        rFin.position.set(rruX + fi * 0.075, -0.14, faceDist - 0.29);
        sec.add(rFin);
      }

      // Twin Coax RF Jumpers sweeping down from each RRU to outer Macro Panels
      const targetX = rruX < 0 ? -0.76 : 0.76;
      for (const jOff of [-0.04, 0.04]) {
        const jumpCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(rruX + jOff, -0.38, faceDist - 0.15),
          new THREE.Vector3((rruX + targetX) * 0.5, -0.84, faceDist + 0.02),
          new THREE.Vector3(targetX + jOff, -0.80, faceDist + 0.24),
          new THREE.Vector3(targetX + jOff, -0.66, faceDist + 0.28),
        ]);
        sec.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(jumpCurve, 12, 0.015, 6, false),
            ntcMats.coaxBlackMat,
          ),
        );
      }
    }

    // Raycap DC/Fiber Hybrid Surge Drum behind Center AAU + Yellow Optical Fiber Jumpers
    const raycap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.44, 12),
      ntcMats.acpCladMat,
    );
    raycap.position.set(0, 0.04, faceDist - 0.20);
    const raycapCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.05, 12),
      ntcMats.darkSteelMat,
    );
    raycapCap.position.set(0, 0.26, faceDist - 0.20);
    sec.add(raycap, raycapCap);

    for (const fxOff of [-0.05, 0.05]) {
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fxOff, -0.16, faceDist - 0.18),
        new THREE.Vector3(fxOff * 1.4, -0.50, faceDist + 0.04),
        new THREE.Vector3(fxOff, -0.26, faceDist + 0.22),
      ]);
      sec.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(fCurve, 10, 0.014, 6, false),
          ntcMats.fiberYellowMat,
        ),
      );
    }

    // Tall Fiberglass Telemetry/VHF Omni Whip Antennas on Sectors 0 & 1
    if (s === 0 || s === 1) {
      const whipX = s === 0 ? -boomLen * 0.43 : boomLen * 0.43;
      const whipBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.16, 8),
        ntcMats.darkSteelMat,
      );
      whipBase.position.set(whipX, 0.28, faceDist);
      const whip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.025, 1.92, 8),
        ntcMats.radomeWhiteMat,
      );
      whip.position.set(whipX, 1.28, faceDist);
      sec.add(whipBase, whip);
    }

    // Spinning 3-Cup Ultrasonic/Mechanical Anemometer Wind Sensor on Sector 1 Corner Boom
    if (s === 1) {
      const anemArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6),
        ntcMats.galvSteelMat,
      );
      anemArm.rotation.z = Math.PI / 2;
      anemArm.position.set(boomLen * 0.39 + 0.26, boomVerticalGap * 0.5, faceDist);
      const anemStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.022, 0.34, 8),
        ntcMats.darkSteelMat,
      );
      anemStem.position.set(boomLen * 0.39 + 0.52, boomVerticalGap * 0.5 + 0.16, faceDist);
      sec.add(anemArm, anemStem);

      const anemRotor = new THREE.Group();
      anemRotor.position.set(boomLen * 0.39 + 0.52, boomVerticalGap * 0.5 + 0.34, faceDist);
      anemRotor.userData.noMerge = true;
      const aHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.04, 10),
        ntcMats.darkSteelMat,
      );
      anemRotor.add(aHub);
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2;
        const arm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.19, 6),
          ntcMats.galvSteelMat,
        );
        arm.rotation.z = Math.PI / 2;
        arm.rotation.y = ca;
        arm.position.set(Math.cos(ca) * 0.095, 0, -Math.sin(ca) * 0.095);
        const cup = new THREE.Mesh(
          new THREE.ConeGeometry(0.036, 0.056, 10),
          ntcMats.safetyOrangeMat,
        );
        cup.rotation.order = 'YXZ';
        cup.rotation.y = ca;
        cup.rotation.x = Math.PI / 2;
        cup.position.set(Math.cos(ca) * 0.19, 0, -Math.sin(ca) * 0.19);
        anemRotor.add(arm, cup);
      }
      anemRotor.userData.onFlickerUpdate = (elapsed: number) => {
        anemRotor.rotation.y = elapsed * 5.2;
      };
      sec.add(anemRotor);
      animatedNodes.push(anemRotor);
    }

    tower.add(sec);
  }

  // ---------------------------------------------------------------------------
  // 13. MASTHEAD CROWN: BOLTED GUSSET ADAPTER, 3D GOLD NTC LOGO, CAGED BEACONS & LIGHTNING ROD
  // ---------------------------------------------------------------------------
  const topCollar = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.18, 1.32),
    ntcMats.darkSteelMat,
  );
  topCollar.position.y = towerTopY + 0.09;
  tower.add(topCollar);

  const mastFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.08, 12),
    ntcMats.darkSteelMat,
  );
  mastFlange.position.y = towerTopY + 0.21;
  tower.add(mastFlange);
  for (let gi = 0; gi < 4; gi++) {
    const fin = new THREE.Mesh(baseGussetGeo, ntcMats.darkSteelMat);
    fin.position.y = towerTopY + 0.24;
    fin.rotation.y = (gi / 4) * Math.PI * 2;
    tower.add(fin);
  }
  for (let bi = 0; bi < 8; bi++) {
    const ba = (bi / 8) * Math.PI * 2;
    const fBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.11, 6),
      ntcMats.galvSteelMat,
    );
    fBolt.position.set(Math.cos(ba) * 0.26, towerTopY + 0.24, Math.sin(ba) * 0.26);
    tower.add(fBolt);
  }

  // Lower Pinnacle Monopole terminating cleanly below the Rotary Emblem Deck (ZERO collision!)
  const lowerMastH = 1.72;
  const centralMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, lowerMastH, 14),
    ntcMats.galvSteelMat,
  );
  centralMast.position.y = towerTopY + 0.22 + lowerMastH * 0.5;
  centralMast.castShadow = true;
  tower.add(centralMast);

  const gantryRadius = 1.26; // Open 3-column architectural gantry clearly outside 0.72m logo radius!
  const gantryBotY = towerTopY + 1.86;
  const gantryTopY = towerTopY + 4.30;

  // Lower & Upper Octagonal Structural Gantry Ring Decks
  const lowerGantryRing = new THREE.Mesh(
    new THREE.TorusGeometry(gantryRadius, 0.048, 8, 24),
    ntcMats.darkSteelMat,
  );
  lowerGantryRing.rotation.x = Math.PI / 2;
  lowerGantryRing.position.y = gantryBotY;
  const upperGantryRing = new THREE.Mesh(
    new THREE.TorusGeometry(gantryRadius * 0.86, 0.044, 8, 24),
    ntcMats.darkSteelMat,
  );
  upperGantryRing.rotation.x = Math.PI / 2;
  upperGantryRing.position.y = gantryTopY;
  tower.add(lowerGantryRing, upperGantryRing);

  // Center Rotary Slip-Ring Hub Platform on Lower Gantry Deck
  const centerDeckPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.10, 16),
    ntcMats.darkSteelMat,
  );
  centerDeckPlate.position.y = gantryBotY;
  tower.add(centerDeckPlate);

  // 3 Open Outer Steel Gantry Columns + Radial Cantilever Struts + Down-Conductor
  const gantryCols: THREE.Vector3[] = [];
  const gantryTopCols: THREE.Vector3[] = [];
  for (let gi = 0; gi < 3; gi++) {
    const ga = (gi / 3) * Math.PI * 2 + 0.35;
    const pBot = new THREE.Vector3(Math.cos(ga) * gantryRadius, gantryBotY, Math.sin(ga) * gantryRadius);
    const pTop = new THREE.Vector3(Math.cos(ga) * (gantryRadius * 0.86), gantryTopY, Math.sin(ga) * (gantryRadius * 0.86));
    gantryCols.push(pBot);
    gantryTopCols.push(pTop);

    // Radial cantilever beam from center mast hub to outer gantry column base & top
    addStrutBetween(
      tower,
      new THREE.Vector3(0, gantryBotY, 0),
      pBot,
      0.036,
      0.036,
      ntcMats.darkSteelMat,
      8,
      false,
    );
    addStrutBetween(
      tower,
      new THREE.Vector3(0, gantryTopY, 0),
      pTop,
      0.032,
      0.032,
      ntcMats.darkSteelMat,
      8,
      false,
    );
    // Angled knee strut supporting gantry base deck from lower mast collar
    addStrutBetween(
      tower,
      new THREE.Vector3(Math.cos(ga) * 0.12, towerTopY + 0.65, Math.sin(ga) * 0.12),
      pBot,
      0.026,
      0.026,
      ntcMats.galvSteelMat,
      6,
      false,
    );
    // Outer vertical/tapered gantry column rising cleanly outside rotating golden emblem!
    addStrutBetween(tower, pBot, pTop, 0.036, 0.046, ntcMats.galvSteelMat, 10, true);
  }
  // Copper Lightning Down-Conductor routed cleanly down Column 0 (never crossing logo!)
  addStrutBetween(
    tower,
    new THREE.Vector3(-0.14, towerTopY + 0.22, 0.14),
    gantryCols[0].clone().add(new THREE.Vector3(0.05, 0, 0.05)),
    0.015,
    0.015,
    ntcMats.copperEarthMat,
    6,
    false,
  );
  addStrutBetween(
    tower,
    gantryCols[0].clone().add(new THREE.Vector3(0.05, 0, 0.05)),
    gantryTopCols[0].clone().add(new THREE.Vector3(0.04, 0, 0.04)),
    0.014,
    0.014,
    ntcMats.copperEarthMat,
    6,
    false,
  );
  addStrutBetween(
    tower,
    gantryTopCols[0].clone().add(new THREE.Vector3(0.04, 0, 0.04)),
    new THREE.Vector3(0, gantryTopY + 0.08, 0),
    0.014,
    0.014,
    ntcMats.copperEarthMat,
    6,
    false,
  );

  // Rotating 3D Golden Nepal Telecom Emblem Crown Seated Cleanly on Rotary Slip-Ring Turntable (ZERO Collisions!)
  const crownSpinner = new THREE.Group();
  crownSpinner.position.set(0, gantryBotY + 0.66, 0);
  crownSpinner.userData.noMerge = true;

  const crownHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.20, 0.16, 18),
    ntcMats.ntcGoldMat,
  );
  crownHub.position.y = -0.56;
  const turntableRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.022, 8, 32),
    ntcMats.ntcGoldMat,
  );
  turntableRing.rotation.x = Math.PI / 2;
  turntableRing.position.y = -0.52;
  crownSpinner.add(crownHub, turntableRing);

  const crownLogo = buildSculptedNtcEmblem3D(
    ntcMats.ntcGoldMat,
    ntcMats.ntcRoyalBlueMat,
    0.09,
    0.016,
  );
  crownLogo.scale.setScalar(0.68);
  crownLogo.position.y = 0.0;
  crownSpinner.add(crownLogo);

  tower.add(crownSpinner);
  animatedNodes.push(crownSpinner);

  // Twin Standoff Caged Aviation Obstruction Beacons with Junction Box on Upper Gantry Crown Deck
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b1f,
    emissive: new THREE.Color(0xff2a00),
    emissiveIntensity: 1.8,
    roughness: 0.18,
    metalness: 0.1,
  });

  const beaconStandoffs = new THREE.Group();
  beaconStandoffs.position.y = gantryTopY + 0.10;
  beaconStandoffs.userData.noMerge = true;

  const beaconJBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.22, 0.22),
    ntcMats.darkSteelMat,
  );
  beaconStandoffs.add(beaconJBox);

  for (const bx of [-0.56, 0.56]) {
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.56, 6),
      ntcMats.darkSteelMat,
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(bx * 0.5, 0, 0);
    const baseCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.105, 0.10, 10),
      ntcMats.darkSteelMat,
    );
    baseCap.position.set(bx, 0.04, 0);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.098, 12, 10),
      beaconMat,
    );
    dome.position.set(bx, 0.15, 0);
    beaconStandoffs.add(arm, baseCap, dome);

    // Wire bird-guard cage around each aviation Fresnel dome
    const cageRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.008, 6, 16),
      ntcMats.galvSteelMat,
    );
    cageRing.rotation.x = Math.PI / 2;
    cageRing.position.set(bx, 0.15, 0);
    beaconStandoffs.add(cageRing);
    for (let cr = 0; cr < 4; cr++) {
      const ca = (cr / 4) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.007, 5, 12, Math.PI),
        ntcMats.galvSteelMat,
      );
      rib.position.set(bx, 0.13, 0);
      rib.rotation.y = ca;
      beaconStandoffs.add(rib);
    }
  }

  beaconStandoffs.userData.onFlickerUpdate = (
    elapsed: number,
    _lanternIntensity: number,
    emissiveScale: number,
  ) => {
    const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 2.8));
    beaconMat.emissiveIntensity = (0.7 + pulse * 2.4) * Math.max(0.75, emissiveScale);
  };
  tower.add(beaconStandoffs);
  animatedNodes.push(beaconStandoffs);

  // Multi-Prong Copper Early-Streamer Lightning Arrestor Atop Upper Gantry Deck
  const lightningRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.036, 1.56, 8),
    ntcMats.copperEarthMat,
  );
  lightningRod.position.y = gantryTopY + 0.88;
  const coronaOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 12, 10),
    ntcMats.ntcGoldMat,
  );
  coronaOrb.position.y = gantryTopY + 1.24;
  tower.add(lightningRod, coronaOrb);
  for (let p = 0; p < 4; p++) {
    const pa = (p / 4) * Math.PI * 2 + Math.PI / 4;
    const prong = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.012, 0.38, 6),
      ntcMats.copperEarthMat,
    );
    prong.position.set(Math.cos(pa) * 0.12, gantryTopY + 1.38, Math.sin(pa) * 0.12);
    prong.rotation.z = -Math.cos(pa) * 0.48;
    prong.rotation.x = Math.sin(pa) * 0.48;
    tower.add(prong);
  }

  attachVirtualBeaconLight(tower, 0, gantryTopY + 0.25, 0, {
    color: 0xff5a2a,
    distance: 22,
    decay: 1.5,
    intensityScale: 1.35,
    warmFlicker: true,
    flickerAmp: 0.25,
  });

  telecom.add(tower);

  return { group: telecom, animatedNodes };
}
