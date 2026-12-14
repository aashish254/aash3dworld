import * as THREE from 'three';
import {
  OPEN_SOURCE_MONUMENTS,
  OPEN_SOURCE_MONUMENTS_BY_ID,
  OPEN_SOURCE_SNAPSHOT,
  OpenSourceMonumentEntry,
} from '../data/openSourceData';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { ProceduralTextureSet } from './proceduralTextures';

export interface OpenSourcePlazaBuilt {
  group: THREE.Group;
  animatedNodes: THREE.Object3D[];
  hitTargets: THREE.Mesh[];
}

function drawRoundedPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topHex: string,
  botHex: string,
  borderHex: string,
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topHex);
  grad.addColorStop(1, botHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = Math.max(4, w * 0.008);
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, w - 44, h - 44);
}

function fitCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  fontFamily: string,
  startPx: number,
  weight = 'bold',
): void {
  let px = startPx;
  while (px > 12) {
    ctx.font = `${weight} ${px}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxW) break;
    px -= 2;
  }
  ctx.fillText(text, x, y, maxW);
}

function createFingerprintTextures(textures: ProceduralTextureSet, accentHex: string): {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
} {
  const safeAccent = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  const map = getCachedTexture(`oss-fingerprint-map-${safeAccent}-v1`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#0a121c';
    ctx.fillRect(0, 0, 512, 512);

    const radial = ctx.createRadialGradient(256, 256, 24, 256, 256, 236);
    radial.addColorStop(0, `${accentHex}55`);
    radial.addColorStop(0.55, `${accentHex}24`);
    radial.addColorStop(1, 'rgba(6, 12, 20, 0)');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.fill();

    // Concentric biometric fingerprint arches & whorl ridges
    ctx.lineCap = 'round';
    for (let ring = 0; ring < 14; ring++) {
      const rx = 18 + ring * 13.5;
      const ry = 24 + ring * 15.2;
      const segs = 3 + (ring % 3);
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2 + ring * 0.42;
        const span = (Math.PI * 2) / segs - 0.24;
        ctx.strokeStyle = ring % 2 === 0 ? accentHex : '#e2e8f0';
        ctx.globalAlpha = ring % 2 === 0 ? 0.86 : 0.42;
        ctx.lineWidth = ring < 5 ? 5.2 : 4.2;
        ctx.beginPath();
        ctx.ellipse(256, 256, rx, ry, 0.14, a0, a0 + span);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Outer verification calibration ring ticks
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 226 : 234;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(ang) * r0, 256 + Math.sin(ang) * r0);
      ctx.lineTo(256 + Math.cos(ang) * 244, 256 + Math.sin(ang) * 244);
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

  const bumpMap = getCachedTexture('oss-fingerprint-bump-v1', () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#404040';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ececec';
    ctx.lineWidth = 3.2;
    for (let ring = 0; ring < 14; ring++) {
      ctx.beginPath();
      ctx.ellipse(128, 128, 9 + ring * 6.8, 12 + ring * 7.6, 0.14, 0, Math.PI * 2);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  });
  void textures;
  return { map, bumpMap };
}

function getFingerprintPadMaterial(
  textures: ProceduralTextureSet,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const safe = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(textures, `oss-fp-pad-${safe}-v1`, () => {
    const { map, bumpMap } = createFingerprintTextures(textures, accentHex);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.03,
      emissive: new THREE.Color(accentHex),
      emissiveMap: map,
      emissiveIntensity: 0.72,
      roughness: 0.28,
      metalness: 0.35,
    });
  });
}

function getHeroPlaqueMaterial(
  textures: ProceduralTextureSet,
  key: string,
  eyebrow: string,
  title: string,
  statLine: string,
  detailLine: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-hero-plaque-${key}-v2`, () => {
    const [c, ctx] = makeCanvas(1024, 512);
    drawRoundedPanel(ctx, 1024, 512, '#0b1623', '#050a12', accentHex);
    ctx.textAlign = 'center';
    ctx.fillStyle = accentHex;
    fitCenterText(ctx, eyebrow, 512, 86, 910, 'monospace', 26, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, title, 512, 184, 910, 'Georgia, serif', 52, 'bold');
    ctx.fillStyle = '#e2e8f0';
    fitCenterText(ctx, statLine, 512, 272, 910, 'monospace', 31, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, detailLine, 512, 354, 910, 'sans-serif', 25, 'normal');
    ctx.fillStyle = accentHex;
    fitCenterText(ctx, 'CLICK SCULPTURE OR TOUCH FINGERPRINT STONE TO INSPECT MERGED PRs', 512, 444, 910, 'monospace', 21, 'bold');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.25,
    });
  });
}

function drawPyCQALogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const half = size * 0.5;
  const x0 = cx - half;
  const y0 = cy - half;
  const cr = size * 0.125;

  ctx.save();
  // Crisp rounded-square pearl-white badge backdrop matching official PyCQA mark
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + size - cr, y0);
  ctx.quadraticCurveTo(x0 + size, y0, x0 + size, y0 + cr);
  ctx.lineTo(x0 + size, y0 + size - cr);
  ctx.quadraticCurveTo(x0 + size, y0 + size, x0 + size - cr, y0 + size);
  ctx.lineTo(x0 + cr, y0 + size);
  ctx.quadraticCurveTo(x0, y0 + size, x0, y0 + size - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = Math.max(1.5, size * 0.022);
  ctx.stroke();

  const qR = size * 0.195;
  const qOffX = size * 0.215;
  const qOffY = size * 0.21;

  // Quadrant 1 (Top-Left): Bold Serif Italic "Py" with curled ball-terminal swash
  const pyCx = cx - qOffX;
  const pyCy = cy - qOffY;
  const s = size * 0.0044;
  ctx.save();
  ctx.translate(pyCx, pyCy);
  ctx.fillStyle = '#0b0d12';

  // "P" outer + counter
  ctx.beginPath();
  ctx.moveTo(-42 * s, 26 * s);
  ctx.lineTo(-15 * s, 26 * s);
  ctx.lineTo(-14 * s, 21 * s);
  ctx.lineTo(-22 * s, 19 * s);
  ctx.lineTo(-17 * s, 1 * s);
  ctx.lineTo(-7 * s, 1 * s);
  ctx.bezierCurveTo(10 * s, 1 * s, 18 * s, -12 * s, 18 * s, -24 * s);
  ctx.bezierCurveTo(18 * s, -35 * s, 9 * s, -41 * s, -4 * s, -41 * s);
  ctx.lineTo(-34 * s, -41 * s);
  ctx.lineTo(-35 * s, -36 * s);
  ctx.lineTo(-26 * s, -34 * s);
  ctx.lineTo(-35 * s, 19 * s);
  ctx.lineTo(-43 * s, 21 * s);
  ctx.closePath();
  // Counter hole for P bowl
  ctx.moveTo(-15 * s, -35 * s);
  ctx.lineTo(-5 * s, -35 * s);
  ctx.bezierCurveTo(3 * s, -35 * s, 6 * s, -28 * s, 5 * s, -19 * s);
  ctx.bezierCurveTo(4 * s, -10 * s, -2 * s, -5 * s, -11 * s, -5 * s);
  ctx.lineTo(-16 * s, -5 * s);
  ctx.closePath();
  ctx.fill('evenodd');

  // "y" with curled swash descender tail
  ctx.beginPath();
  ctx.moveTo(11 * s, -12 * s);
  ctx.bezierCurveTo(14 * s, -20 * s, 21 * s, -23 * s, 26 * s, -19 * s);
  ctx.bezierCurveTo(28 * s, -16 * s, 28 * s, -9 * s, 27 * s, 1 * s);
  ctx.bezierCurveTo(27 * s, 10 * s, 29 * s, 15 * s, 32 * s, 15 * s);
  ctx.bezierCurveTo(37 * s, 15 * s, 43 * s, 2 * s, 46 * s, -19 * s);
  ctx.lineTo(54 * s, -19 * s);
  ctx.bezierCurveTo(50 * s, 14 * s, 42 * s, 32 * s, 29 * s, 40 * s);
  ctx.bezierCurveTo(15 * s, 49 * s, -6 * s, 49 * s, -14 * s, 41 * s);
  ctx.bezierCurveTo(-18 * s, 37 * s, -18 * s, 29 * s, -12 * s, 26 * s);
  ctx.bezierCurveTo(-6 * s, 24 * s, -2 * s, 28 * s, -4 * s, 34 * s);
  ctx.bezierCurveTo(-5 * s, 37 * s, -1 * s, 40 * s, 6 * s, 39 * s);
  ctx.bezierCurveTo(16 * s, 38 * s, 25 * s, 29 * s, 29 * s, 19 * s);
  ctx.bezierCurveTo(22 * s, 24 * s, 17 * s, 20 * s, 17 * s, 9 * s);
  ctx.bezierCurveTo(17 * s, -1 * s, 19 * s, -10 * s, 16 * s, -12 * s);
  ctx.bezierCurveTo(15 * s, -13 * s, 13 * s, -11 * s, 11 * s, -12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Quadrant 2 (Top-Right): Midnight-Indigo Circle with Lavender-Grey Diagonal Chord Slice
  const q2x = cx + qOffX;
  const q2y = cy - qOffY;
  ctx.save();
  ctx.beginPath();
  ctx.arc(q2x, q2y, qR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#262452';
  ctx.fillRect(q2x - qR, q2y - qR, qR * 2, qR * 2);
  ctx.fillStyle = '#d0cfdc';
  ctx.beginPath();
  ctx.moveTo(q2x - qR * 0.14, q2y - qR * 1.05);
  ctx.lineTo(q2x + qR * 1.15, q2y - qR * 1.05);
  ctx.lineTo(q2x + qR * 1.15, q2y + qR * 1.05);
  ctx.lineTo(q2x + qR * 0.68, q2y + qR * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Quadrant 3 (Bottom-Left): Turquoise Circle overlapped by Jade-Emerald Triangle ("Q")
  const q3x = cx - qOffX;
  const q3y = cy + qOffY;
  ctx.fillStyle = '#1da4ab';
  ctx.beginPath();
  ctx.arc(q3x, q3y, qR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(q3x, q3y, qR, 0, Math.PI * 2);
  ctx.moveTo(q3x + qR * 0.42, q3y + qR * 0.04);
  ctx.lineTo(q3x + qR * 1.02, q3y + qR * 1.0);
  ctx.lineTo(q3x - qR * 0.08, q3y + qR * 1.0);
  ctx.closePath();
  ctx.fillStyle = '#069d7c';
  ctx.fill();
  // Crisp outer lower-right emerald Q-tail protrusion outside circle rim
  ctx.beginPath();
  ctx.moveTo(q3x + qR * 0.42, q3y + qR * 0.04);
  ctx.lineTo(q3x + qR * 1.02, q3y + qR * 1.0);
  ctx.lineTo(q3x + qR * 0.25, q3y + qR * 1.0);
  ctx.closePath();
  ctx.fillStyle = '#0bb88f';
  ctx.fill();
  ctx.restore();

  // Quadrant 4 (Bottom-Right): Scarlet-Crimson Triangle pierced by Black Bar + Mint Orb ("A")
  const q4x = cx + qOffX;
  const q4y = cy + qOffY;
  const triW = qR * 1.06;
  ctx.fillStyle = '#ea1d19';
  ctx.beginPath();
  ctx.moveTo(q4x, q4y - qR);
  ctx.lineTo(q4x + triW, q4y + qR);
  ctx.lineTo(q4x - triW, q4y + qR);
  ctx.closePath();
  ctx.fill();

  // Black horizontal piercing bar
  const barH = qR * 0.22;
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(q4x - qR * 0.04, q4y - barH * 0.5, qR * 0.88, barH);

  // Mint-green terminal circle on right tip of black bar
  ctx.fillStyle = '#14c38e';
  ctx.beginPath();
  ctx.arc(q4x + qR * 0.88, q4y, qR * 0.23, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the exact official MDN Web Docs Rounded-Square Charcoal Badge with White `/|/| ` M Monogram (`image_77f697fb.png`)
 */
function drawMDNLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.14;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + size - cr, y0);
  ctx.quadraticCurveTo(x0 + size, y0, x0 + size, y0 + cr);
  ctx.lineTo(x0 + size, y0 + size - cr);
  ctx.quadraticCurveTo(x0 + size, y0 + size, x0 + size - cr, y0 + size);
  ctx.lineTo(x0 + cr, y0 + size);
  ctx.quadraticCurveTo(x0, y0 + size, x0, y0 + size - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#191a1f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = Math.max(1.5, size * 0.022);
  ctx.stroke();

  const h = size * 0.56;
  const yTop = cy - h * 0.5;
  const yBot = cy + h * 0.5;
  const drawQuad = (bx0: number, bx1: number, tx0: number, tx1: number) => {
    ctx.beginPath();
    ctx.moveTo(cx + bx0 * h, yBot);
    ctx.lineTo(cx + bx1 * h, yBot);
    ctx.lineTo(cx + tx1 * h, yTop);
    ctx.lineTo(cx + tx0 * h, yTop);
    ctx.closePath();
    ctx.fill();
  };

  ctx.fillStyle = '#ffffff';
  drawQuad(-0.545, -0.409, -0.300, -0.164); // Bar 1: slanted /
  drawQuad(-0.140, -0.012, -0.140, -0.012); // Bar 2: vertical |
  drawQuad(0.012, 0.148, 0.257, 0.393);    // Bar 3: slanted /
  drawQuad(0.417, 0.545, 0.417, 0.545);    // Bar 4: vertical |
  ctx.restore();
}

/**
 * Draws the exact official StablyAI Rounded-Square Pitch-Black Badge with Luminous White
 * Central Nucleus, Broken Orbital C-Arc, and Top-Left Satellite Orb (`image_06445309.png`)
 */
function drawStablyAILogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.14;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + size - cr, y0);
  ctx.quadraticCurveTo(x0 + size, y0, x0 + size, y0 + cr);
  ctx.lineTo(x0 + size, y0 + size - cr);
  ctx.quadraticCurveTo(x0 + size, y0 + size, x0 + size - cr, y0 + size);
  ctx.lineTo(x0 + cr, y0 + size);
  ctx.quadraticCurveTo(x0, y0 + size, x0, y0 + size - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#050608';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = Math.max(1.5, size * 0.022);
  ctx.stroke();

  // Central luminous white core orb
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.232, 0, Math.PI * 2);
  ctx.fill();

  // Broken white orbital C-arc leaving a clean top-left notch centered at -135 deg
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = size * 0.078;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.415, -1.798, Math.PI * 2 - 2.915, false);
  ctx.stroke();

  // Top-left satellite orb nestled cleanly in the gap
  const satDist = size * 0.402;
  const satAng = -Math.PI * 0.75;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(satAng) * satDist, cy + Math.sin(satAng) * satDist, size * 0.106, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getOrgPlaqueMaterial(
  textures: ProceduralTextureSet,
  entry: OpenSourceMonumentEntry,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-org-monument-plaque-${entry.id}-v4`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0a1420', '#050a10', entry.accent);

    if (entry.id === 'pycqa') {
      // Bespoke exhibition plaque featuring the full 2x2 PyCQA emblem
      drawPyCQALogo2D(ctx, 256, 128, 152);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      fitCenterText(ctx, 'PYTHON CODE QUALITY AUTHORITY', 256, 238, 440, 'monospace', 19, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'PyCQA', 256, 294, 440, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#38bdf8';
      fitCenterText(ctx, '1 Merged PR · flake8-bugbear (#581)', 256, 344, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'B020 Nested Destructuring Scope Fix', 256, 386, 440, 'sans-serif', 20, 'normal');
      ctx.fillStyle = '#4ade80';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'mdn') {
      drawMDNLogo2D(ctx, 256, 124, 146);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c084fc';
      fitCenterText(ctx, 'MOZILLA DEVELOPER NETWORK · DOCS', 256, 234, 440, 'monospace', 19, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'MDN Web Docs', 256, 290, 440, 'Georgia, serif', 42, 'bold');
      ctx.fillStyle = '#e879f9';
      fitCenterText(ctx, '4 Merged PRs · content (3) · BCD (1)', 256, 342, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'HTML/CSS Reference & Safari 27 Compat', 256, 386, 440, 'sans-serif', 20, 'normal');
      ctx.fillStyle = '#c084fc';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'stablyai') {
      drawStablyAILogo2D(ctx, 256, 124, 146);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fb7185';
      fitCenterText(ctx, 'STABLYAI · FLEET RUNTIME ENGINE', 256, 234, 440, 'monospace', 19, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'StablyAI (orca)', 256, 290, 440, 'Georgia, serif', 42, 'bold');
      ctx.fillStyle = '#fda4af';
      fitCenterText(ctx, '3 Merged PRs · stablyai/orca', 256, 342, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'Env Seeding · macOS TTY · Forge CLI Recovery', 256, 386, 440, 'sans-serif', 19, 'normal');
      ctx.fillStyle = '#f43f5e';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = entry.accent;
      fitCenterText(
        ctx,
        entry.kind === 'joined-org' ? entry.roleLabel.toUpperCase() : 'UPSTREAM OPEN SOURCE',
        256,
        78,
        440,
        'monospace',
        21,
        'bold',
      );

      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, entry.owner, 256, 152, 440, 'Georgia, serif', 44, 'bold');

      ctx.fillStyle = entry.accent;
      fitCenterText(
        ctx,
        `${entry.mergedPRs} Merged PR${entry.mergedPRs === 1 ? '' : 's'}`,
        256,
        252,
        440,
        'Georgia, serif',
        48,
        'bold',
      );

      const repoNames = entry.repos.map((r) => r.shortName).join(' · ') || '@aashish254';
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, repoNames, 256, 324, 430, 'monospace', 23, 'normal');

      ctx.fillStyle = '#94a3b8';
      fitCenterText(ctx, `${entry.commits} commit${entry.commits === 1 ? '' : 's'} · ${entry.repos.length} repo${entry.repos.length === 1 ? '' : 's'}`, 256, 376, 430, 'sans-serif', 21, 'normal');

      ctx.fillStyle = entry.accent;
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 448, 440, 'monospace', 18, 'bold');
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.36,
      roughness: 0.35,
      metalness: 0.25,
    });
  });
}

function getSectionBannerMaterial(
  textures: ProceduralTextureSet,
  entry: OpenSourceMonumentEntry,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-section-banner-${entry.id}-v4`, () => {
    const [c, ctx] = makeCanvas(768, 224);
    drawRoundedPanel(ctx, 768, 224, '#09131f', '#040910', entry.accent);

    const hasFlankBadge =
      entry.id === 'nandhakishorm' ||
      entry.id === 'code-charity' ||
      entry.id === 'pycqa' ||
      entry.id === 'mdn' ||
      entry.id === 'stablyai';
    const textMaxW = hasFlankBadge ? 488 : 690;

    ctx.textAlign = 'center';
    ctx.fillStyle = entry.accent;
    const tag =
      entry.kind === 'joined-org'
        ? `JOINED ORG WING · ${entry.roleLabel.split('(')[0].trim().toUpperCase()}`
        : entry.kind === 'hero-owner'
          ? 'FLAGSHIP SANCTUARY WING'
          : `DEDICATED SECTION · ${entry.repos.length} REPO${entry.repos.length === 1 ? '' : 'S'}`;
    fitCenterText(ctx, tag, 384, 58, textMaxW, 'monospace', 21, 'bold');

    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      `${entry.owner.toUpperCase()} COURT`,
      384,
      126,
      textMaxW,
      'Georgia, serif',
      44,
      'bold',
    );

    ctx.fillStyle = '#cbd5e1';
    fitCenterText(
      ctx,
      `${entry.mergedPRs} MERGED PR${entry.mergedPRs === 1 ? '' : 's'} · ${entry.commits} COMMIT${entry.commits === 1 ? '' : 's'}`,
      384,
      180,
      textMaxW,
      'monospace',
      23,
      'bold',
    );

    if (entry.id === 'nandhakishorm') {
      drawLayaSpiralLogo2D(ctx, 76, 112, 28);
      drawLayaSpiralLogo2D(ctx, 692, 112, 28);
    } else if (entry.id === 'code-charity') {
      for (const bx of [76, 692]) {
        drawCodeCharityCrowdLogo2D(ctx, bx, 112, 40);
        ctx.strokeStyle = entry.accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, 112, 40, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (entry.id === 'pycqa') {
      for (const bx of [82, 686]) {
        drawPyCQALogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'mdn') {
      for (const bx of [82, 686]) {
        drawMDNLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'stablyai') {
      for (const bx of [82, 686]) {
        drawStablyAILogo2D(ctx, bx, 112, 86);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.38,
      roughness: 0.3,
      metalness: 0.25,
    });
  });
}

function getAccentMat(
  textures: ProceduralTextureSet,
  hex: string,
  emissiveIntensity = 0.78,
  metalness = 0.25,
  roughness = 0.22,
): THREE.MeshStandardMaterial {
  const safe = hex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(
    textures,
    `oss-accent-${safe}-${Math.round(emissiveIntensity * 100)}-${Math.round(metalness * 100)}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity,
        metalness,
        roughness,
      }),
  );
}

function getPolishedBrassMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-polished-champagne-brass-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd8aa52,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );
}

function getHonedBasaltMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-honed-obsidian-basalt-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x161d27,
      roughness: 0.48,
      metalness: 0.42,
    }),
  );
}

function getSoftGalleryBulbMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-soft-gallery-bulb-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffe4ad,
      emissive: new THREE.Color(0xffc76b),
      emissiveIntensity: 0.92,
      roughness: 0.24,
      metalness: 0.0,
    }),
  );
}

function getSculptedHandSlateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-hand-slate-silver-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x748091,
      roughness: 0.35,
      metalness: 0.42,
    }),
  );
}

function getShiningCrystalShellMat(
  textures: ProceduralTextureSet,
  hex: string,
): THREE.MeshPhysicalMaterial {
  const safe = hex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(textures, `oss-crystal-shell-${safe}-v2`, () => {
    const tint = new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.34);
    return new THREE.MeshPhysicalMaterial({
      color: tint,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 1.72,
      roughness: 0.05,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      flatShading: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
  });
}

function getShiningCrystalHeartMat(
  textures: ProceduralTextureSet,
  hex: string,
): THREE.MeshStandardMaterial {
  const safe = hex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(textures, `oss-crystal-heart-${safe}-v1`, () => {
    const hot = new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.58);
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: hot,
      emissiveIntensity: 3.1,
      roughness: 0.08,
      metalness: 0.0,
    });
  });
}

function getShiningCrystalAuraMat(
  textures: ProceduralTextureSet,
  hex: string,
  opacity: number,
): THREE.MeshBasicMaterial {
  const safe = hex.replace(/[^a-zA-Z0-9]/g, '');
  const tag = Math.round(opacity * 100);
  return getCachedMaterial(textures, `oss-crystal-aura-${safe}-${tag}-v1`, () =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.25),
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}

function addBeaconLightAnchor(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  colorHex: string | number,
  distance: number,
  intensityScale: number,
): THREE.Object3D {
  const anchor = new THREE.Object3D();
  anchor.position.set(x, y, z);
  anchor.userData.noMerge = true;
  anchor.userData.nonCollidable = true;
  anchor.userData.virtualBeaconLight = {
    color: new THREE.Color(colorHex).getHex(),
    distance,
    decay: 1.55,
    intensityScale,
    warmFlicker: false,
    flickerAmp: 0.025,
    interiorSanctum: true,
  };
  parent.add(anchor);
  return anchor;
}

function addShiningCrystalCore(
  parent: THREE.Object3D,
  textures: ProceduralTextureSet,
  accentHex: string,
  radius: number,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  yOffset = 0,
): THREE.Group {
  const crystalGroup = new THREE.Group();
  crystalGroup.position.y = yOffset;

  const heart = new THREE.Mesh(
    new THREE.OctahedronGeometry(radius * 0.56, 0),
    getShiningCrystalHeartMat(textures, accentHex),
  );
  heart.scale.set(scaleX, scaleY, scaleZ);

  const shell = new THREE.Mesh(
    new THREE.OctahedronGeometry(radius, 0),
    getShiningCrystalShellMat(textures, accentHex),
  );
  shell.scale.set(scaleX, scaleY, scaleZ);
  shell.renderOrder = 2;

  const auraInner = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.18, 12, 10),
    getShiningCrystalAuraMat(textures, accentHex, 0.22),
  );
  auraInner.scale.set(scaleX, scaleY * 0.88, scaleZ);
  auraInner.renderOrder = 3;

  const auraOuter = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.62, 12, 10),
    getShiningCrystalAuraMat(textures, accentHex, 0.09),
  );
  auraOuter.scale.set(scaleX, scaleY * 0.88, scaleZ);
  auraOuter.renderOrder = 3;

  crystalGroup.add(heart, shell, auraInner, auraOuter);
  parent.add(crystalGroup);
  return crystalGroup;
}

function getOpticalBeamMat(textures: ProceduralTextureSet, accentHex: string): THREE.MeshBasicMaterial {
  const safe = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(textures, `oss-fp-beam-soft-${safe}-v2`, () => {
    const tex = getCachedTexture(`oss-fp-beam-grad-${safe}-v2`, () => {
      const [c, ctx] = makeCanvas(64, 128);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.22, 'rgba(255,255,255,0.45)');
      grad.addColorStop(0.65, 'rgba(255,255,255,0.82)');
      grad.addColorStop(0.92, 'rgba(255,255,255,0.28)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: accentHex,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });
}

function getMuseumGlassMat(textures: ProceduralTextureSet, tintHex = 0xe0f2fe): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, `oss-museum-glass-${tintHex.toString(16)}-v1`, () =>
    new THREE.MeshPhysicalMaterial({
      color: tintHex,
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

/**
 * Ornate Caged Crystal Lantern Finial with multi-layered shining diamond core,
 * 4-prong brass lotus cradle, and top pendant tip.
 */
function buildCagedCrystalLantern(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  accentMat: THREE.Material,
  scale = 1.0,
  withGlass = true,
  withPointLight = scale >= 0.72,
): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const brass = getPolishedBrassMat(textures);
  const dark = getHonedBasaltMat(textures);
  const accentCol = (accentMat as THREE.MeshStandardMaterial)?.color;
  const accentHex = accentCol ? `#${accentCol.getHexString()}` : '#f59e0b';

  // Turned base gallery saucer + recessed floor brass mount
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.05, 12), brass);
  baseDisc.position.y = 0.025;
  const subRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.014, 8, 20), dark);
  subRing.rotation.x = Math.PI / 2;
  subRing.position.y = 0.052;
  const cradleCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.028, 12), brass);
  cradleCup.position.y = 0.062;
  g.add(baseDisc, subRing, cradleCup);

  // 4 delicate brass lotus prongs cradling the lower crystal tip cleanly from below
  for (let i = 0; i < 4; i++) {
    const pa = (i / 4) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.044, 0.014), brass);
    prong.position.set(Math.cos(pa) * 0.036, 0.088, Math.sin(pa) * 0.036);
    prong.rotation.y = -pa;
    prong.rotation.z = 0.28;
    g.add(prong);
  }

  // 4 slender curved lantern cage mullions
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.15, 0.045, sa * 0.15),
      new THREE.Vector3(ca * 0.185, 0.185, sa * 0.185),
      new THREE.Vector3(ca * 0.145, 0.31, sa * 0.145),
    ]);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 10, 0.012, 6, false), brass);
    g.add(rib);
  }

  // Single sleek equatorial compression ring + upper rim ring flush under cupola
  const eqRing = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.010, 8, 24), brass);
  eqRing.rotation.x = Math.PI / 2;
  eqRing.position.y = 0.185;
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.012, 8, 24), brass);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.305;
  g.add(eqRing, topRing);

  // Multi-layer Shining Crystal Core (faceted clearcoat gem + blazing heart + additive aura)
  addShiningCrystalCore(g, textures, accentHex, 0.084, 0.85, 1.18, 0.85, 0.185);

  // Delicate downward pendant finial cone meeting top apex cleanly without clipping
  const topPendant = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.036, 8), brass);
  topPendant.rotation.x = Math.PI;
  topPendant.position.y = 0.296;
  g.add(topPendant);

  if (withPointLight) {
    addBeaconLightAnchor(g, 0, 0.185, 0, accentHex, 7.5 * Math.max(1, scale), 1.55);
  }

  if (withGlass) {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.145, 0.24, 14, 1, true),
      getMuseumGlassMat(textures, 0xfef3c7),
    );
    glass.position.y = 0.185;
    g.add(glass);
  }

  // Stepped cupola roof cap + turned finial needle
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.11, 8), dark);
  roof.position.y = 0.36;
  const roofRim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.185, 0.025, 8), brass);
  roofRim.position.y = 0.312;
  const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), brass);
  finialBall.position.y = 0.425;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.085, 8), brass);
  spire.position.y = 0.48;
  g.add(roof, roofRim, finialBall, spire);

  void mats;
  return g;
}

/**
 * Museum-grade Turned Stanchion Bollards + Real Articulated Interlocking Chain Links.
 */
function addDetailedStanchionRing(
  parent: THREE.Group,
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  positions: Array<{ x: number; z: number; accentMat: THREE.Material }>,
  baseY: number,
  closedLoop = false,
): void {
  const brass = getPolishedBrassMat(textures);
  const dark = getHonedBasaltMat(textures);
  const UP = new THREE.Vector3(0, 1, 0);

  // Turned lathe baluster profile for each stanchion shaft
  const postProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.115, 0.045),
    new THREE.Vector2(0.082, 0.085),
    new THREE.Vector2(0.072, 0.28),
    new THREE.Vector2(0.086, 0.35),
    new THREE.Vector2(0.068, 0.42),
    new THREE.Vector2(0.064, 0.62),
    new THREE.Vector2(0.095, 0.68),
    new THREE.Vector2(0.078, 0.72),
    new THREE.Vector2(0.001, 0.72),
  ];
  const postGeo = new THREE.LatheGeometry(postProfile, 18);
  const escutcheonGeo = new THREE.CylinderGeometry(0.155, 0.175, 0.045, 16);
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.025, 6);
  const midRingGeo = new THREE.TorusGeometry(0.088, 0.014, 8, 20);
  const eyeletGeo = new THREE.TorusGeometry(0.032, 0.009, 6, 14);
  const chainLinkGeo = new THREE.TorusGeometry(0.036, 0.0095, 6, 14);

  const eyePoints: THREE.Vector3[] = [];
  for (let i = 0; i < positions.length; i++) {
    const { x, z, accentMat } = positions[i];
    const esc = new THREE.Mesh(escutcheonGeo, brass);
    esc.position.set(x, baseY + 0.022, z);
    esc.castShadow = true;
    parent.add(esc);

    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2 + Math.PI / 4;
      const bolt = new THREE.Mesh(boltGeo, mats.brushedAluminumMat);
      bolt.position.set(x + Math.cos(ba) * 0.132, baseY + 0.048, z + Math.sin(ba) * 0.132);
      parent.add(bolt);
    }

    const post = new THREE.Mesh(postGeo, dark);
    post.position.set(x, baseY + 0.04, z);
    post.castShadow = true;
    parent.add(post);

    const midRing = new THREE.Mesh(midRingGeo, brass);
    midRing.rotation.x = Math.PI / 2;
    midRing.position.set(x, baseY + 0.39, z);
    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 20), brass);
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.set(x, baseY + 0.67, z);
    parent.add(midRing, neckRing);

    // Tangential chain eyelet lugs pointing toward adjacent bollards
    const prev = positions[(i - 1 + positions.length) % positions.length];
    const next = positions[(i + 1) % positions.length];
    const tangent = new THREE.Vector2(next.x - prev.x, next.z - prev.z).normalize();
    const eyeY = baseY + 0.68;
    for (const dirSign of [-1, 1] as const) {
      if (!closedLoop && ((i === 0 && dirSign === -1) || (i === positions.length - 1 && dirSign === 1))) {
        continue;
      }
      const ex = x + tangent.x * 0.105 * dirSign;
      const ez = z + tangent.y * 0.105 * dirSign;
      const eye = new THREE.Mesh(eyeletGeo, brass);
      eye.position.set(ex, eyeY, ez);
      eye.rotation.y = Math.atan2(tangent.x, tangent.y) + Math.PI / 2;
      parent.add(eye);
    }

    const lantern = buildCagedCrystalLantern(textures, mats, accentMat, 0.56, false, i % 2 === 0);
    lantern.position.set(x, baseY + 0.76, z);
    parent.add(lantern);

    eyePoints.push(new THREE.Vector3(x, eyeY, z));
  }

  // Real articulated alternating 0° / 90° interlocking oval brass chain links along each catenary span
  const spanCount = closedLoop ? eyePoints.length : eyePoints.length - 1;
  for (let i = 0; i < spanCount; i++) {
    const a = eyePoints[i].clone();
    const b = eyePoints[(i + 1) % eyePoints.length].clone();
    const spanDir = b.clone().sub(a);
    const dist = spanDir.length();
    if (dist < 0.3) continue;
    spanDir.normalize();
    a.addScaledVector(spanDir, 0.105);
    b.addScaledVector(spanDir, -0.105);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= Math.min(0.22, dist * 0.10);
    const curve = new THREE.CatmullRomCurve3([a, mid, b]);
    const approxLen = a.distanceTo(mid) + mid.distanceTo(b);
    // Oval link outer length = 2 * (0.036*1.40 + 0.0095) = 0.120m; inner eye = 0.082m -> 0.058m pitch physically interlocks
    const linkCount = Math.max(12, Math.round(approxLen / 0.056));

    for (let k = 0; k <= linkCount; k++) {
      const t = k / linkCount;
      const pt = curve.getPoint(t);
      const tang = curve.getTangent(t).normalize();
      const link = new THREE.Mesh(chainLinkGeo, brass);
      link.position.copy(pt);
      // Local Y of TorusGeometry (XY plane) aligns along tangent; twist 0° / 90° around tangent so links genuinely interlock
      const qAlign = new THREE.Quaternion().setFromUnitVectors(UP, tang);
      const qTwist = new THREE.Quaternion().setFromAxisAngle(UP, (k % 2) * (Math.PI / 2));
      link.quaternion.copy(qAlign).multiply(qTwist);
      link.scale.set(0.68, 1.40, 1.0);
      parent.add(link);
    }
  }
}

/**
 * True 4-bar mitered architectural picture frame with corner brass rosettes and recessed matte liner.
 * Eliminates stretched BoxGeometry UV artifacts completely.
 */
function addFramedBoardToGroup(
  parent: THREE.Group,
  w: number,
  h: number,
  boardMat: THREE.Material,
  frameMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  doubleSided = true,
  textures?: ProceduralTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const cleanBrass = textures ? getPolishedBrassMat(textures) : frameMat;
  const darkLiner = textures ? getHonedBasaltMat(textures) : frameMat;
  const isAluminumFrame = (frameMat as THREE.MeshStandardMaterial)?.color?.getHex?.() === 0xbac3cf;
  const railMat = isAluminumFrame ? frameMat : cleanBrass;

  // Recessed matte dark anodized backplate (cleanly contained inside outer brass rails)
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.085), darkLiner);
  backing.castShadow = true;
  g.add(backing);

  // 4-bar outer proud molding rails + recessed inner dark reveal liner
  const barT = 0.075;
  const barD = 0.145;
  for (const sy of [-1, 1] as const) {
    const hRail = new THREE.Mesh(new THREE.BoxGeometry(w + barT * 2, barT, barD), railMat);
    hRail.position.set(0, sy * (h * 0.5 + barT * 0.5), 0);
    hRail.castShadow = true;
    const hInner = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.022, barD - 0.03), darkLiner);
    hInner.position.set(0, sy * (h * 0.5 + 0.01), 0);
    g.add(hRail, hInner);
  }
  for (const sx of [-1, 1] as const) {
    const vRail = new THREE.Mesh(new THREE.BoxGeometry(barT, h + barT * 2, barD), railMat);
    vRail.position.set(sx * (w * 0.5 + barT * 0.5), 0, 0);
    vRail.castShadow = true;
    const vInner = new THREE.Mesh(new THREE.BoxGeometry(0.022, h + 0.02, barD - 0.03), darkLiner);
    vInner.position.set(sx * (w * 0.5 + 0.01), 0, 0);
    g.add(vRail, vInner);
  }

  // 4 corner machined brass rosette medallions + center rivet domes (neatly seated within barT corner)
  const rosetteGeo = new THREE.CylinderGeometry(0.048, 0.054, barD + 0.02, 8);
  const rivetGeo = new THREE.SphereGeometry(0.02, 8, 8);
  for (const sx of [-1, 1] as const) {
    for (const sy of [-1, 1] as const) {
      const rx = sx * (w * 0.5 + barT * 0.5);
      const ry = sy * (h * 0.5 + barT * 0.5);
      const ros = new THREE.Mesh(rosetteGeo, cleanBrass);
      ros.rotation.x = Math.PI / 2;
      ros.position.set(rx, ry, 0);
      g.add(ros);
      const rivF = new THREE.Mesh(rivetGeo, railMat);
      rivF.position.set(rx, ry, (barD + 0.024) * 0.5);
      g.add(rivF);
      if (doubleSided) {
        const rivB = new THREE.Mesh(rivetGeo, railMat);
        rivB.position.set(rx, ry, -(barD + 0.024) * 0.5);
        g.add(rivB);
      }
    }
  }

  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), boardMat);
  front.position.z = 0.048;
  g.add(front);
  if (doubleSided) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), boardMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.048;
    g.add(back);
  }
  parent.add(g);
  return g;
}

/**
 * Clean beveled extruded geometric hand silhouette matching the original biometric lectern relief.
 */
function buildGeometricExtrudedHand(
  textures: ProceduralTextureSet,
): THREE.Mesh {
  const handShape = new THREE.Shape();
  handShape.moveTo(-0.11, -0.13);
  handShape.lineTo(0.11, -0.13);
  handShape.lineTo(0.13, -0.02);
  handShape.lineTo(0.19, 0.03); // thumb
  handShape.lineTo(0.15, 0.08);
  handShape.lineTo(0.10, 0.02);
  handShape.lineTo(0.11, 0.16); // pinky
  handShape.lineTo(0.065, 0.16);
  handShape.lineTo(0.055, 0.04);
  handShape.lineTo(0.045, 0.20); // ring
  handShape.lineTo(0.0, 0.20);
  handShape.lineTo(-0.005, 0.05);
  handShape.lineTo(-0.015, 0.22); // middle
  handShape.lineTo(-0.06, 0.22);
  handShape.lineTo(-0.065, 0.05);
  handShape.lineTo(-0.08, 0.19); // index
  handShape.lineTo(-0.125, 0.19);
  handShape.lineTo(-0.12, -0.02);
  handShape.closePath();

  const handGeo = new THREE.ExtrudeGeometry(handShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  handGeo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(handGeo, getSculptedHandSlateMat(textures));
  mesh.castShadow = true;
  return mesh;
}

/**
 * Builds the signature Carved Basalt & Champagne-Brass Biometric Fingerprint Verification Lectern
 * with tiered bolted plinth, fluted inlaid shaft, scroll corbels, optical fingerprint well,
 * anatomically sculpted 3D hand, and 3-axis kinetic astrolabe verification beacon.
 */
function buildFingerprintVerificationPillar(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
  lx: number,
  lz: number,
  lookAtLx: number,
  lookAtLz: number,
  scale = 1.0,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTarget: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(lx, 0.1, lz);
  // Face OUTWARD away from the statue toward the approaching visitor
  group.rotation.y = Math.atan2(lx - lookAtLx, lz - lookAtLz);
  group.scale.setScalar(scale);

  const animatedNodes: THREE.Object3D[] = [];
  const accentMat = getAccentMat(textures, entry.accent, 0.85, 0.25, 0.18);
  const fpMat = getFingerprintPadMaterial(textures, entry.accent);
  const cleanBrass = getPolishedBrassMat(textures);
  const basalt = getHonedBasaltMat(textures);
  const glassMat = getMuseumGlassMat(textures, 0xfef3c7);

  // 1. Two-tier octagonal basalt base with octagonal glowing seam channel + 8 brass anchor gussets & bolts
  const lowerCurb = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.70, 0.13, 8), basalt);
  lowerCurb.position.y = 0.065;
  lowerCurb.castShadow = true;
  lowerCurb.receiveShadow = true;

  const accentSeam = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.014, 8, 8), accentMat);
  accentSeam.rotation.x = Math.PI / 2;
  accentSeam.position.y = 0.134;

  const upperStep = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.11, 8), basalt);
  upperStep.position.y = 0.19;
  upperStep.castShadow = true;

  const brassCollarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.065, 16), cleanBrass);
  brassCollarBase.position.y = 0.275;
  group.add(lowerCurb, accentSeam, upperStep, brassCollarBase);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.11), cleanBrass);
    gusset.position.set(Math.cos(a) * 0.385, 0.255, Math.sin(a) * 0.385);
    gusset.rotation.y = -a + Math.PI / 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(a) * 0.56, 0.138, Math.sin(a) * 0.56);
    group.add(gusset, bolt);
  }

  // 2. Fluted carved column shaft + contoured inlaid flutes + tight-fitting riveted clamping collars
  const shaftProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.235, 0.11),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.188, 0.64),
    new THREE.Vector2(0.185, 0.72),
    new THREE.Vector2(0.001, 0.72),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 24), basalt);
  shaft.position.y = 0.305;
  shaft.castShadow = true;
  const neckCap = new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.202, 0.032, 20), cleanBrass);
  neckCap.position.y = 1.025;
  const pivotNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.16, 18), basalt);
  pivotNeck.position.y = 1.11;
  group.add(shaft, neckCap, pivotNeck);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const isCardinalLight = i === 0 || i === 4;
    const fluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.234, 0.42, sa * 0.234),
      new THREE.Vector3(ca * 0.209, 0.745, sa * 0.209),
      new THREE.Vector3(ca * 0.185, 1.015, sa * 0.185),
    ]);
    const flute = new THREE.Mesh(
      new THREE.TubeGeometry(fluteCurve, 12, 0.011, 6, false),
      isCardinalLight ? accentMat : cleanBrass,
    );
    group.add(flute);
  }

  for (const [cy, collarR] of [
    [0.54, 0.226],
    [0.88, 0.198],
  ] as Array<[number, number]>) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(collarR, 0.018, 10, 28), cleanBrass);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = cy;
    group.add(collar);
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), mats.brushedAluminumMat);
      rivet.position.set(Math.cos(ra) * (collarR + 0.016), cy, Math.sin(ra) * (collarR + 0.016));
      group.add(rivet);
    }
  }

  // 3. Machined inclined biometric lectern console
  const cap = new THREE.Group();
  cap.position.set(0, 1.20, 0.02);
  cap.rotation.x = 0.45;
  cap.updateMatrix();

  // 4 cantilevered brass scroll corbels terminating flush into the exact tilted underside of the console
  for (const [cx, cz] of [
    [-0.23, 0.15],
    [0.23, 0.15],
    [-0.23, -0.15],
    [0.23, -0.15],
  ] as Array<[number, number]>) {
    const ang = Math.atan2(cz, cx);
    const startPt = new THREE.Vector3(Math.cos(ang) * 0.195, 0.88, Math.sin(ang) * 0.195);
    const endPt = new THREE.Vector3(cx, -0.048, cz).applyMatrix4(cap.matrix);
    const midPt = new THREE.Vector3(Math.cos(ang) * 0.27, (0.88 + endPt.y) * 0.48, Math.sin(ang) * 0.27);
    const curve = new THREE.CatmullRomCurve3([startPt, midPt, endPt]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.019, 8, false), cleanBrass));
  }

  const cw = 0.84;
  const cd = 0.72;
  const underCradle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.28), basalt);
  underCradle.position.set(0, -0.068, 0);
  const slateBlock = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.105, cd), basalt);
  slateBlock.castShadow = true;
  cap.add(underCradle, slateBlock);

  // Clean 4-bar beveled satin-brass perimeter frame + 4 corner hex rosettes
  const railW = 0.048;
  for (const sz of [-1, 1] as const) {
    const rFB = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.02, 0.036, railW), cleanBrass);
    rFB.position.set(0, 0.056, sz * (cd * 0.5 - railW * 0.4));
    cap.add(rFB);
  }
  for (const sx of [-1, 1] as const) {
    const rLR = new THREE.Mesh(new THREE.BoxGeometry(railW, 0.036, cd + 0.02), cleanBrass);
    rLR.position.set(sx * (cw * 0.5 - railW * 0.4), 0.056, 0);
    cap.add(rLR);
    // Glowing accent side ventilation slots
    for (const vz of [-0.14, 0, 0.14] as const) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.085), accentMat);
      vent.position.set(sx * (cw * 0.5 + 0.004), 0.0, vz);
      cap.add(vent);
    }
  }
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const ros = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.042, 6), cleanBrass);
      ros.position.set(sx * (cw * 0.5 - 0.02), 0.058, sz * (cd * 0.5 - 0.02));
      cap.add(ros);
    }
  }

  // Front chamfered engraved nameplate bar on lower console lip
  const nameBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.026, 0.034), cleanBrass);
  nameBar.position.set(0, 0.012, cd * 0.5 + 0.012);
  cap.add(nameBar);

  // Left: Optical Biometric Fingerprint Scanner Well + 12 calibration lugs + sapphire lens
  const fpWellRim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.018, 10, 32), cleanBrass);
  fpWellRim.rotation.x = Math.PI / 2;
  fpWellRim.position.set(-0.175, 0.068, -0.01);
  const fpDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.204, 0.022, 32), fpMat);
  fpDisc.position.set(-0.175, 0.064, -0.01);
  const fpHalo = new THREE.Mesh(new THREE.TorusGeometry(0.206, 0.011, 8, 32), accentMat);
  fpHalo.rotation.x = Math.PI / 2;
  fpHalo.position.set(-0.175, 0.078, -0.01);
  const fpLens = new THREE.Mesh(new THREE.CylinderGeometry(0.194, 0.194, 0.008, 32), glassMat);
  fpLens.position.set(-0.175, 0.082, -0.01);
  cap.add(fpWellRim, fpDisc, fpHalo, fpLens);

  for (let t = 0; t < 12; t++) {
    const ta = (t / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(t % 3 === 0 ? 0.013 : 0.009, 0.012, 0.016),
      t % 3 === 0 ? accentMat : cleanBrass,
    );
    tick.position.set(-0.175 + Math.cos(ta) * 0.244, 0.059, -0.01 + Math.sin(ta) * 0.244);
    tick.rotation.y = -ta + Math.PI / 2;
    cap.add(tick);
  }

  // Right: Original beveled extruded geometric hand seated cleanly on the dark lectern console
  const handSculpt = buildGeometricExtrudedHand(textures);
  handSculpt.scale.set(0.88, 0.74, 0.88);
  handSculpt.position.set(0.202, 0.054, 0.014);
  cap.add(handSculpt);

  // Soft vertically-feathered additive optical projection beam matched flush to the tilted scanner lens plane
  const beamSegs = 28;
  const beamPositions: number[] = [];
  const beamUvs: number[] = [];
  const beamIndices: number[] = [];
  const rBot = 0.19;
  const rTop = 0.056;
  const topCenter = new THREE.Vector3(0, 1.56, 0.03);
  for (let i = 0; i <= beamSegs; i++) {
    const u = i / beamSegs;
    const th = u * Math.PI * 2;
    const ct = Math.cos(th);
    const st = Math.sin(th);
    const pBot = new THREE.Vector3(-0.175 + ct * rBot, 0.083, -0.01 + st * rBot).applyMatrix4(cap.matrix);
    const pTop = new THREE.Vector3(topCenter.x + ct * rTop, topCenter.y, topCenter.z + st * rTop);
    beamPositions.push(pBot.x, pBot.y, pBot.z, pTop.x, pTop.y, pTop.z);
    beamUvs.push(u, 0, u, 1);
    if (i < beamSegs) {
      const a = i * 2;
      const b = a + 2;
      beamIndices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(beamPositions, 3));
  beamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(beamUvs, 2));
  beamGeo.setIndex(beamIndices);
  beamGeo.computeVertexNormals();
  const beamCone = new THREE.Mesh(beamGeo, getOpticalBeamMat(textures, entry.accent));
  group.add(cap, beamCone);

  // 4. 3-Axis Kinetic Astrolabe Verification Beacon hovering above lectern (zero z-fighting notches!)
  const beacon = new THREE.Group();
  beacon.position.set(0, 1.68, 0.03);
  beacon.userData.noMerge = true;
  beacon.userData.noSpin = true;

  const crystalCore = addShiningCrystalCore(beacon, textures, entry.accent, 0.105, 0.85, 1.42, 0.85, 0);
  addBeaconLightAnchor(beacon, 0, 0, 0, entry.accent, 6.2, 0.92);

  const outerGimbal = new THREE.Group();
  outerGimbal.rotation.set(0.55, 0.2, 0.25);
  const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.010, 10, 36), cleanBrass);
  outerGimbal.add(outerTorus);
  for (let k = 0; k < 2; k++) {
    const ka = k * Math.PI;
    const trunnion = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), cleanBrass);
    trunnion.position.set(Math.cos(ka) * 0.23, Math.sin(ka) * 0.23, 0);
    outerGimbal.add(trunnion);
  }

  const innerGimbal = new THREE.Group();
  innerGimbal.rotation.set(-0.68, 0.4, -0.3);
  const innerTorus = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.0085, 10, 32), accentMat);
  innerGimbal.add(innerTorus);
  for (let k = 0; k < 2; k++) {
    const ka = k * Math.PI + Math.PI / 2;
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), cleanBrass);
    node.position.set(Math.cos(ka) * 0.168, Math.sin(ka) * 0.168, 0);
    innerGimbal.add(node);
  }

  beacon.add(outerGimbal, innerGimbal);
  beacon.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    beacon.position.y = 1.66 + Math.sin(t * 2.1 + lx * 0.3) * 0.032;
    crystalCore.rotation.y = t * 1.1;
    outerGimbal.rotation.z = t * 0.78;
    outerGimbal.rotation.y = t * 0.42;
    innerGimbal.rotation.z = -t * 1.05;
    innerGimbal.rotation.x = -0.68 + Math.sin(t * 0.9) * 0.22;
  };
  animatedNodes.push(beacon);

  // Invisible Layer 2 interactive hit target
  const hitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.88, 2.4, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.y = 1.1;
  hitTarget.layers.set(2);
  hitTarget.userData.noMerge = true;
  hitTarget.userData.nonCollidable = true;
  hitTarget.userData.ossInspectId = entry.id;

  group.add(beacon, hitTarget);
  return { group, animatedNodes, hitTarget };
}

function attachMonumentHitVolume(
  parent: THREE.Group,
  entryId: string,
  w: number,
  h: number,
  d: number,
  centerY: number,
): THREE.Mesh {
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = centerY;
  hitMesh.layers.set(2);
  hitMesh.userData.noMerge = true;
  hitMesh.userData.nonCollidable = true;
  hitMesh.userData.ossInspectId = entryId;
  parent.add(hitMesh);
  return hitMesh;
}

/**
 * 3D Sculpted GitHub Crest Medallion (circular obsidian frame + brushed-chrome silhouette head/ears/tentacles)
 */
function buildGitHubCrestMedallion(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  radius: number,
): THREE.Group {
  const crest = new THREE.Group();
  const emeraldMat = getAccentMat(textures, '#10b981', 0.9, 0.2, 0.18);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius, radius * 0.09, 14, 36),
    mats.brushedAluminumMat,
  );
  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.91, radius * 0.032, 10, 36),
    emeraldMat,
  );
  const backingDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, radius * 0.12, 32),
    mats.obsidianSteelMat,
  );
  backingDisc.rotation.x = Math.PI / 2;

  // Stylized Octocat-inspired head + cat ears + shoulders + curved tentacle silhouette
  const silhouette = new THREE.Shape();
  silhouette.absarc(0, 0.14 * radius, radius * 0.34, Math.PI * 0.18, Math.PI * 0.82, false);
  // Left ear
  silhouette.lineTo(-radius * 0.34, radius * 0.56);
  silhouette.lineTo(-radius * 0.14, radius * 0.44);
  silhouette.lineTo(radius * 0.14, radius * 0.44);
  // Right ear
  silhouette.lineTo(radius * 0.34, radius * 0.56);
  silhouette.lineTo(radius * 0.31, radius * 0.24);
  // Torso taper into base
  silhouette.quadraticCurveTo(radius * 0.34, -radius * 0.25, radius * 0.22, -radius * 0.72);
  silhouette.lineTo(-radius * 0.22, -radius * 0.72);
  silhouette.quadraticCurveTo(-radius * 0.34, -radius * 0.25, -radius * 0.31, radius * 0.24);
  silhouette.closePath();

  const emblemGeo = new THREE.ExtrudeGeometry(silhouette, {
    depth: radius * 0.11,
    bevelEnabled: true,
    bevelThickness: radius * 0.025,
    bevelSize: radius * 0.02,
    bevelSegments: 2,
  });

  const frontEmblem = new THREE.Mesh(emblemGeo, mats.brushedAluminumMat);
  frontEmblem.position.z = radius * 0.04;
  const backEmblem = new THREE.Mesh(emblemGeo, mats.brushedAluminumMat);
  backEmblem.rotation.y = Math.PI;
  backEmblem.position.z = -radius * 0.04;

  // Sweeping coiled tail tentacle curve on both faces
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-radius * 0.2, -radius * 0.44, radius * 0.1),
    new THREE.Vector3(-radius * 0.48, -radius * 0.36, radius * 0.12),
    new THREE.Vector3(-radius * 0.58, -radius * 0.12, radius * 0.12),
    new THREE.Vector3(-radius * 0.42, -radius * 0.02, radius * 0.11),
  ]);
  const tailF = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 18, radius * 0.045, 8, false),
    mats.brushedAluminumMat,
  );
  const tailB = tailF.clone();
  tailB.rotation.y = Math.PI;

  // Glowing emerald cyber eyes
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.045, 10, 10),
        emeraldMat,
      );
      eye.position.set(sx * radius * 0.13, radius * 0.16, sz * radius * 0.17);
      crest.add(eye);
    }
  }

  crest.add(outerRing, innerRim, backingDisc, frontEmblem, backEmblem, tailF, tailB);
  return crest;
}

/**
 * CENTRAL MONUMENT (0, 0): GitHub Sovereign Platform & Commit-DAG Constellation
 */
function buildCentralGitHubMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const group = new THREE.Group();
  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];

  const emeraldMat = getAccentMat(textures, '#10b981', 0.85, 0.22, 0.2);
  const cyanMat = getAccentMat(textures, '#22d3ee', 0.85, 0.22, 0.2);

  // 1. Multi-tier chamfered octagonal obsidian & silver podium
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.65, 0.26, 8), mats.obsidianSteelMat);
  tier1.position.y = 0.23;
  tier1.castShadow = true;
  tier1.receiveShadow = true;

  const emeraldSeam = new THREE.Mesh(new THREE.CylinderGeometry(3.88, 3.92, 0.07, 8), emeraldMat);
  emeraldSeam.position.y = 0.39;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.62, 3.85, 0.32, 8), mats.sandstoneMat);
  tier2.position.y = 0.58;
  tier2.castShadow = true;
  tier2.receiveShadow = true;

  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.85, 0.38, 8), mats.obsidianSteelMat);
  tier3.position.y = 0.93;
  tier3.castShadow = true;

  group.add(tier1, emeraldSeam, tier2, tier3);

  // 8 detailed perimeter turned brass & obsidian stanchion bollards + real interlocking chains
  const bollardR = 4.05;
  const hubStanchions: Array<{ x: number; z: number; accentMat: THREE.Material }> = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    hubStanchions.push({
      x: Math.cos(ang) * bollardR,
      z: Math.sin(ang) * bollardR,
      accentMat: emeraldMat,
    });
  }
  addDetailedStanchionRing(group, textures, mats, hubStanchions, 0.36, true);

  // 2. Four swept architectural flying buttress arches converging at y = 10.6m
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(ang);
    const cz = Math.sin(ang);
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 2.35, 1.1, cz * 2.35),
      new THREE.Vector3(cx * 2.15, 4.4, cz * 2.15),
      new THREE.Vector3(cx * 1.45, 7.8, cz * 1.45),
      new THREE.Vector3(cx * 0.72, 10.6, cz * 0.72),
    ]);
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 28, 0.24, 10, false),
      mats.obsidianSteelMat,
    );
    rib.castShadow = true;
    const accentSpine = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 28, 0.06, 8, false),
      emeraldMat,
    );
    accentSpine.position.y = 0.08;
    group.add(rib, accentSpine);
  }

  // Central octagonal lantern core & crown collar
  const coreColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.92, 9.6, 8),
    mats.obsidianSteelMat,
  );
  coreColumn.position.y = 5.9;
  coreColumn.castShadow = true;

  const crownCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 0.96, 0.64, 16),
    mats.brassMat,
  );
  crownCollar.position.y = 10.75;
  group.add(coreColumn, crownCollar);

  // 3. Sculpted 3D GitHub Crest Medallions facing cardinal directions at y = 7.4m
  const crestEW = buildGitHubCrestMedallion(textures, mats, 1.55);
  crestEW.position.set(0, 7.4, 0);
  crestEW.rotation.y = Math.PI / 2;
  const crestNS = buildGitHubCrestMedallion(textures, mats, 1.55);
  crestNS.position.set(0, 7.4, 0);
  group.add(crestEW, crestNS);

  // Master Ledger plaques at pedestrian eye-height (3.0m) on West & North approaches
  const ledgerMat = getHeroPlaqueMaterial(
    textures,
    'github-hub-master',
    `GITHUB REST API SNAPSHOT · ${OPEN_SOURCE_SNAPSHOT.snapshotLabel.toUpperCase()}`,
    '434 Merged PRs · 400 External',
    '32 External Repos · 21 Owners · +57,873 / −4,536 Lines',
    '1,321 Files · code-charity Member · locvel Admin · NandhaKishorM/laya (322)',
    '#10b981',
  );
  addFramedBoardToGroup(group, 4.4, 2.2, ledgerMat, mats.brassMat, -2.55, 2.75, 0, -Math.PI / 2, true, textures);
  addFramedBoardToGroup(group, 4.4, 2.2, ledgerMat, mats.brassMat, 0, 2.75, -2.55, 0, true, textures);

  // 4. Animated Commit-DAG Constellation Orrery crowning the spire (y = 13.2m)
  const orrery = new THREE.Group();
  orrery.position.set(0, 13.3, 0);
  orrery.userData.noMerge = true;

  const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), mats.brushedAluminumMat);
  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), emeraldMat);
  orrery.add(crystalCore, innerCore);

  const ringSpecs: Array<{ r: number; tube: number; mat: THREE.Material; tiltX: number; tiltZ: number; nodes: number }> = [
    { r: 2.25, tube: 0.065, mat: emeraldMat, tiltX: 0.58, tiltZ: 0.25, nodes: 6 },
    { r: 1.85, tube: 0.052, mat: cyanMat, tiltX: -0.78, tiltZ: 0.62, nodes: 4 },
    { r: 1.45, tube: 0.045, mat: mats.brassMat, tiltX: 1.1, tiltZ: -0.45, nodes: 4 },
  ];
  for (const rs of ringSpecs) {
    const ringGrp = new THREE.Group();
    ringGrp.rotation.set(rs.tiltX, 0, rs.tiltZ);
    ringGrp.userData.noMerge = true;
    const torus = new THREE.Mesh(new THREE.TorusGeometry(rs.r, rs.tube, 10, 36), rs.mat);
    ringGrp.add(torus);
    for (let k = 0; k < rs.nodes; k++) {
      const a = (k / rs.nodes) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), k % 2 === 0 ? emeraldMat : cyanMat);
      node.position.set(Math.cos(a) * rs.r, Math.sin(a) * rs.r, 0);
      ringGrp.add(node);
    }
    orrery.add(ringGrp);
    animatedNodes.push(ringGrp);
  }
  animatedNodes.push(crystalCore);
  group.add(orrery);

  // Hit volume on central GitHub sculpture + dedicated Fingerprint Stone Pillar
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 6.2, 13.5, 6.2, 7.0));
  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    0,
    0,
    1.15,
  );
  group.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group, animatedNodes, hitTargets };
}

interface CodeCharityCrowdPoint {
  nx: number;
  ny: number;
  coatHex: string;
  headHex: string;
  scale: number;
}

const CODE_CHARITY_COAT_PALETTE = [
  '#b91c1c',
  '#1d4ed8',
  '#d97706',
  '#047857',
  '#7c3aed',
  '#be185d',
  '#0369a1',
  '#ea580c',
  '#334155',
  '#ca8a04',
  '#0f766e',
  '#1e293b',
  '#e2e8f0',
  '#dc2626',
] as const;

const CODE_CHARITY_HEAD_PALETTE = [
  '#f3d2b3',
  '#d2996c',
  '#8d5524',
  '#292524',
  '#44403c',
  '#57341b',
  '#e5b887',
] as const;

let cachedCodeCharityCrowd: CodeCharityCrowdPoint[] | null = null;

/**
 * Generates deterministic packed crowd coordinates forming the exact 3-part Code Charity
 * crowd-of-people lightbulb silhouette (`image_3d8c6539.png`):
 * - Upper pear bulb dome (with subtle sunlit filament clearing near upper center)
 * - Two crisp separated horizontal Edison screw bands
 * - Bottom inverted triangular contact cap
 * - ~36 scattered walking figures converging around the outer pearl-ivory stage
 */
function getCodeCharityCrowdPoints(): CodeCharityCrowdPoint[] {
  if (cachedCodeCharityCrowd) return cachedCodeCharityCrowd;

  let seed = 20210212;
  const rand = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const isInsideBulbPart = (nx: number, ny: number): 'bulb' | 'band1' | 'band2' | 'tip' | null => {
    const ax = Math.abs(nx);
    // 1. Bold Pear Bulb Silhouette (ny in [-0.14, +0.76], exact fullness matching image_3d8c6539.png)
    if (ny >= -0.14 && ny <= 0.76) {
      let halfW = 0;
      if (ny >= 0.2) {
        const dy = ny - 0.32;
        const rMax = 0.44;
        if (Math.abs(dy) <= rMax) {
          halfW = Math.sqrt(Math.max(0, rMax * rMax - dy * dy));
        }
      } else {
        const t = (0.2 - ny) / 0.34;
        const smooth = t * t * (3 - 2 * t);
        halfW = 0.423 * (1 - smooth) + 0.255 * smooth;
      }
      if (ax <= halfW) return 'bulb';
    }
    // 2. First Horizontal Edison Screw Band (clean crisp gap below bulb cutoff)
    if (ny >= -0.305 && ny <= -0.22 && ax <= 0.245) return 'band1';
    // 3. Second Horizontal Edison Screw Band
    if (ny >= -0.43 && ny <= -0.345 && ax <= 0.225) return 'band2';
    // 4. Inverted Triangular Contact Tip
    if (ny >= -0.73 && ny <= -0.49) {
      const t = (-0.49 - ny) / 0.24;
      const halfW = 0.205 * (1 - 0.85 * t);
      if (ax <= halfW) return 'tip';
    }
    return null;
  };

  const pts: CodeCharityCrowdPoint[] = [];
  const step = 0.044;
  for (let gx = -0.46; gx <= 0.46; gx += step) {
    for (let gy = -0.74; gy <= 0.76; gy += step) {
      const nx = gx + (rand() - 0.5) * step * 0.65;
      const ny = gy + (rand() - 0.5) * step * 0.65;
      const zone = isInsideBulbPart(nx, ny);
      if (!zone) continue;
      pts.push({
        nx,
        ny,
        coatHex: CODE_CHARITY_COAT_PALETTE[Math.floor(rand() * CODE_CHARITY_COAT_PALETTE.length)],
        headHex: CODE_CHARITY_HEAD_PALETTE[Math.floor(rand() * CODE_CHARITY_HEAD_PALETTE.length)],
        scale: 0.92 + rand() * 0.28,
      });
    }
  }

  // Scattered walking/converging individuals around the outer pearl-ivory perimeter
  for (let w = 0; w < 42; w++) {
    const ang = (w / 42) * Math.PI * 2 + (rand() - 0.5) * 0.16;
    const rad = 0.68 + rand() * 0.22;
    const nx = Math.cos(ang) * rad * 0.96;
    const ny = Math.sin(ang) * rad * 0.94;
    if (ny > -0.86 && ny < 0.88 && Math.abs(nx) < 0.86 && !isInsideBulbPart(nx, ny)) {
      pts.push({
        nx,
        ny,
        coatHex: CODE_CHARITY_COAT_PALETTE[Math.floor(rand() * CODE_CHARITY_COAT_PALETTE.length)],
        headHex: CODE_CHARITY_HEAD_PALETTE[Math.floor(rand() * CODE_CHARITY_HEAD_PALETTE.length)],
        scale: 0.74 + rand() * 0.22,
      });
    }
  }

  cachedCodeCharityCrowd = pts;
  return pts;
}

/**
 * Renders the Real Code Charity Crowd-Lightbulb Logo (`image_3d8c6539.png`) onto any 2D Canvas,
 * complete with bright pearl-ivory radial backdrop, 10-o'clock directional ground shadows, and crowd figures.
 */
function drawCodeCharityCrowdLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  includePedestalShadows = true,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Studio luminous pearl-ivory backdrop matching image_3d8c6539.png
  const bg = ctx.createRadialGradient(cx, cy - radius * 0.08, radius * 0.08, cx, cy, radius);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.68, '#eef2f6');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  const pts = getCodeCharityCrowdPoints();
  const unit = radius * 0.96;

  // Pass 1: crisp angled cast shadows streaming toward bottom-right
  if (includePedestalShadows) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const px = cx + p.nx * unit;
      const py = cy - p.ny * unit;
      const figR = Math.max(1.2, unit * 0.015 * p.scale);
      ctx.beginPath();
      ctx.ellipse(px + figR * 1.15, py + figR * 1.35, figR * 1.35, figR * 0.65, 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pass 2: colorful jacket torsos + heads
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const px = cx + p.nx * unit;
    const py = cy - p.ny * unit;
    const figR = Math.max(1.3, unit * 0.016 * p.scale);

    ctx.fillStyle = p.coatHex;
    ctx.beginPath();
    ctx.ellipse(px, py + figR * 0.32, figR * 0.92, figR * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.headHex;
    ctx.beginPath();
    ctx.arc(px, py - figR * 0.48, figR * 0.66, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getCodeCharityHeroPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-codecharity-hero-plaque-v3', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    drawRoundedPanel(ctx, 1024, 512, '#161108', '#090603', '#f59e0b');

    // Left satin ivory medallion badge featuring the real Code Charity Crowd-Lightbulb
    drawCodeCharityCrowdLogo2D(ctx, 154, 214, 102);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(154, 214, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, 'JOINED ORG · PUBLIC MEMBER · EST. 2021-02-12', 292, 92, 680, 'monospace', 23, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'Code Charity (`code-charity`)', 292, 174, 680, 'Georgia, serif', 50, 'bold');
    ctx.fillStyle = '#fcd34d';
    fitCenterText(ctx, '1 Merged PR · code-charity/youtube (#4364)', 292, 246, 680, 'monospace', 28, 'bold');
    ctx.fillStyle = '#e2e8f0';
    fitCenterText(ctx, 'Fulfilling Global Wishes for 850,000+ FOSS Users Worldwide', 292, 314, 680, 'sans-serif', 24, 'normal');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'Blocked OPUS Audio Codec Toggle (#4363) · Top-1 FOSS Extension', 292, 360, 680, 'sans-serif', 22, 'normal');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, 'CLICK SCULPTURE OR TOUCH FINGERPRINT STONE TO INSPECT MERGED PRs', 512, 452, 920, 'monospace', 20, 'bold');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.3,
      metalness: 0.25,
    });
  });
}

function getCodeCharityWingSpecPlaqueMaterial(
  textures: ProceduralTextureSet,
  side: 'left' | 'right',
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-codecharity-spec-${side}-v1`, () => {
    const [c, ctx] = makeCanvas(768, 448);
    drawRoundedPanel(ctx, 768, 448, '#140f08', '#080503', side === 'left' ? '#f59e0b' : '#38bdf8');
    drawCodeCharityCrowdLogo2D(ctx, 96, 98, 46);
    ctx.strokeStyle = side === 'left' ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(96, 98, 46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = side === 'left' ? '#fbbf24' : '#38bdf8';
    fitCenterText(
      ctx,
      side === 'left' ? 'GLOBAL FOSS COMMUNITY' : 'YOUTUBE PLAYER CONTRIBUTION',
      168,
      86,
      550,
      'monospace',
      22,
      'bold',
    );
    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      side === 'left' ? '850,000+ Users · Member' : 'PR #4364 · OPUS Codec',
      168,
      142,
      550,
      'Georgia, serif',
      38,
      'bold',
    );

    ctx.textAlign = 'center';
    const lines =
      side === 'left'
        ? [
            '"Thinkers & Friends — Fulfill Global Community Wishes"',
            'Public Organization Member Joined on GitHub (Est. 2021)',
            'Top-1 FOSS Browser Extension · 4,717+ Stars on GitHub',
            'Collaborative Open-Source Accessibility & Choice',
          ]
        : [
            'feat(player): Add Option to Block the OPUS Audio Codec',
            'Merged Upstream into code-charity/youtube (#4364 / #4363)',
            'Pure Client-Side JavaScript Preference & Codec Filtering',
            'Empowering Viewer Audio Format Control Across Streams',
          ];
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#cbd5e1';
      fitCenterText(ctx, line, 384, 226 + idx * 48, 690, 'sans-serif', 22, idx === 0 ? 'bold' : 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.38,
      roughness: 0.32,
      metalness: 0.25,
    });
  });
}

/**
 * Sculpted Double-Sided 3D Crowd-of-People Code Charity Lightbulb Medallion (`image_3d8c6539.png`)
 * Features a luminous satin pearl-ivory studio plate with crisp directional shadow canvas,
 * surrounded by a turned obsidian & champagne-brass astrolabe bezel with 24 index lugs,
 * and ~800 instanced 3D miniature multi-colored figures standing out on BOTH front and rear faces
 * in the exact 3-tier lightbulb formation (pear bulb + 2 screw bands + base tip + walkers).
 */
function buildRealCodeCharityLogo3D(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  discR = 1.9,
): { medallion: THREE.Group } {
  const medallion = new THREE.Group();

  const ivoryPlateMat = getCachedMaterial(textures, 'oss-codecharity-ivory-plate-v2', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle studio pearl-silver gradient so cast shadows & multi-colored 3D figures contrast sharply
    const bg = ctx.createRadialGradient(512, 470, 50, 512, 512, 512);
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(0.7, '#e2e8f0');
    bg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    const pts = getCodeCharityCrowdPoints();
    const unit = 472;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const px = 512 + p.nx * unit;
      const py = 512 - p.ny * unit;
      const r = 9.2 * p.scale;
      ctx.beginPath();
      ctx.ellipse(px + r * 1.15, py + r * 1.25, r * 1.38, r * 0.68, 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color('#f8fafc'),
      emissiveMap: tex,
      emissiveIntensity: 0.14,
      roughness: 0.48,
      metalness: 0.06,
    });
  });

  const amberRimMat = getAccentMat(textures, '#f59e0b', 0.85, 0.22, 0.16);

  // 1. Structural Dark Obsidian Core + Double-Sided Pearl-Ivory Crowd Canvas Faces
  const discCore = new THREE.Mesh(
    new THREE.CylinderGeometry(discR, discR, 0.18, 56),
    mats.obsidianSteelMat,
  );
  discCore.rotation.x = Math.PI / 2;
  discCore.castShadow = true;
  discCore.receiveShadow = true;

  const frontPlate = new THREE.Mesh(new THREE.CircleGeometry(discR - 0.06, 56), ivoryPlateMat);
  frontPlate.position.z = 0.094;
  const backPlate = new THREE.Mesh(new THREE.CircleGeometry(discR - 0.06, 56), ivoryPlateMat);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -0.094;

  // Machined Champagne-Brass, Obsidian & Amber Astrolabe Bezel + 24 Radial Index Lugs + Gear Teeth + Cardinal Pointers
  const cleanBrass = getPolishedBrassMat(textures);
  const outerObsidianBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR + 0.05, 0.105, 16, 64),
    mats.obsidianSteelMat,
  );
  outerObsidianBezel.castShadow = true;

  const midBrassBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.055, 0.048, 12, 64),
    cleanBrass,
  );

  const outerBrassTrim = new THREE.Mesh(
    new THREE.TorusGeometry(discR + 0.155, 0.022, 10, 64),
    cleanBrass,
  );

  const innerAmberHalo = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.12, 0.02, 8, 64),
    amberRimMat,
  );

  medallion.add(discCore, frontPlate, backPlate, outerObsidianBezel, midBrassBezel, outerBrassTrim, innerAmberHalo);

  const lugGeo = new THREE.BoxGeometry(0.055, 0.16, 0.25);
  const rivetPinGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.27, 8);
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, i % 3 === 0 ? cleanBrass : mats.brushedAluminumMat);
    const rLug = discR + 0.06;
    lug.position.set(Math.cos(ang) * rLug, Math.sin(ang) * rLug, 0);
    lug.rotation.z = ang - Math.PI / 2;
    if (i % 3 === 0) lug.scale.set(1.25, 1.35, 1.08);
    medallion.add(lug);

    const pin = new THREE.Mesh(rivetPinGeo, cleanBrass);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(Math.cos(ang) * (discR - 0.055), Math.sin(ang) * (discR - 0.055), 0);
    medallion.add(pin);
  }
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2;
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 4), cleanBrass);
    arrow.position.set(Math.cos(ca) * (discR + 0.21), Math.sin(ca) * (discR + 0.21), 0);
    arrow.rotation.z = ca - Math.PI / 2;
    medallion.add(arrow);
  }

  // 2. Sculpted 3-Part Articulated 3D Relief Crowd (trousers + colored coat torso + head sphere) on BOTH faces
  const crowdPts = getCodeCharityCrowdPoints();
  const totalInstances = crowdPts.length * 2;
  const unitR = discR * 0.915;

  const legsGeo = new THREE.CylinderGeometry(0.02, 0.023, 0.04, 8);
  const bodyGeo = new THREE.CylinderGeometry(0.022, 0.03, 0.066, 8);
  const headGeo = new THREE.SphereGeometry(0.021, 8, 8);
  const crowdLegsMat = getCachedMaterial(textures, 'oss-codecharity-crowd-legs-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.08,
    }),
  );
  const crowdBodyMat = getCachedMaterial(textures, 'oss-codecharity-crowd-body-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.1,
    }),
  );
  const crowdHeadMat = getCachedMaterial(textures, 'oss-codecharity-crowd-head-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.05,
    }),
  );

  const legsInst = new THREE.InstancedMesh(legsGeo, crowdLegsMat, totalInstances);
  const bodyInst = new THREE.InstancedMesh(bodyGeo, crowdBodyMat, totalInstances);
  const headInst = new THREE.InstancedMesh(headGeo, crowdHeadMat, totalInstances);
  legsInst.userData.noMerge = true;
  bodyInst.userData.noMerge = true;
  headInst.userData.noMerge = true;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let idx = 0;

  for (const sideSign of [1, -1] as const) {
    for (let i = 0; i < crowdPts.length; i++) {
      const p = crowdPts[i];
      const px = sideSign * p.nx * unitR;
      const py = p.ny * unitR;
      const s = p.scale;

      // Dark trousers/base anchored cleanly onto the ivory plate
      dummy.position.set(px, py - 0.022 * s, sideSign * (0.094 + 0.018 * s));
      dummy.rotation.set(sideSign * 1.18, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      legsInst.setMatrixAt(idx, dummy.matrix);

      // Colored jacket/shirt torso emerging cleanly outward in 3D relief
      dummy.position.set(px, py - 0.004 * s, sideSign * (0.094 + 0.044 * s));
      dummy.rotation.set(sideSign * 1.18, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      bodyInst.setMatrixAt(idx, dummy.matrix);
      tmpColor.set(p.coatHex);
      bodyInst.setColorAt(idx, tmpColor);

      // Sculpted head sphere in natural hair/skin tones
      dummy.position.set(px, py + 0.018 * s, sideSign * (0.094 + 0.076 * s));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      headInst.setMatrixAt(idx, dummy.matrix);
      tmpColor.set(p.headHex);
      headInst.setColorAt(idx, tmpColor);

      idx++;
    }
  }
  legsInst.instanceMatrix.needsUpdate = true;
  bodyInst.instanceMatrix.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
  if (headInst.instanceColor) headInst.instanceColor.needsUpdate = true;
  legsInst.computeBoundingSphere();
  bodyInst.computeBoundingSphere();
  headInst.computeBoundingSphere();
  medallion.add(legsInst, bodyInst, headInst);

  return { medallion };
}

/**
 * NW HERO (-74.5, -64.5): `code-charity` Crowd-Lightbulb Sanctuary & Crystal Edison Citadel (1 Merged PR · 850k+ Users)
 */
function buildCodeCharityMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const amberMat = getAccentMat(textures, '#f59e0b', 0.9, 0.22, 0.16);
  const goldMat = getAccentMat(textures, '#fde047', 0.88, 0.25, 0.15);
  const skyMat = getAccentMat(textures, '#38bdf8', 0.85, 0.22, 0.18);
  const deg = Math.PI / 180;
  const UP = new THREE.Vector3(0, 1, 0);

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);

  // 1. Stepped Dodecagonal Obsidian, Champagne-Brass & Warm-Amber Sanctuary Terrace (r <= 4.35m)
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.14, 4.35, 0.28, 12),
    darkBasalt,
  );
  lowerPlinth.position.y = 0.14;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;

  const lowerRimBevel = new THREE.Mesh(
    new THREE.TorusGeometry(4.14, 0.026, 8, 48),
    cleanBrass,
  );
  lowerRimBevel.rotation.x = Math.PI / 2;
  lowerRimBevel.position.y = 0.285;

  const brassStepTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.68, 3.78, 0.08, 12),
    cleanBrass,
  );
  brassStepTrim.position.y = 0.32;

  const upperDais = new THREE.Mesh(
    new THREE.CylinderGeometry(3.44, 3.64, 0.28, 12),
    darkBasalt,
  );
  upperDais.position.y = 0.5;
  upperDais.castShadow = true;
  upperDais.receiveShadow = true;

  const amberStepStrip = new THREE.Mesh(
    new THREE.TorusGeometry(3.46, 0.036, 8, 48),
    amberMat,
  );
  amberStepStrip.rotation.x = Math.PI / 2;
  amberStepStrip.position.y = 0.65;

  group.add(lowerPlinth, lowerRimBevel, brassStepTrim, upperDais, amberStepStrip);

  // 12 Corner Brass Anchor Plates + Recessed Amber Light Slits along Lower Plinth Riser
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.06), cleanBrass);
    plate.position.set(Math.cos(a) * 4.24, 0.14, Math.sin(a) * 4.24);
    plate.rotation.y = -a + Math.PI / 2;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.04), amberMat);
    slit.position.set(Math.cos(a + Math.PI / 12) * 4.12, 0.14, Math.sin(a + Math.PI / 12) * 4.12);
    slit.rotation.y = -(a + Math.PI / 12) + Math.PI / 2;
    group.add(plate, slit);
  }

  // Flush Flat Brass Compass Floor Inlay + 36 Degree Ticks (strictly clearing walker promenade r = 2.71 .. 3.17m)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.006, 0.16), cleanBrass);
    spoke.position.set(Math.cos(a) * 2.58, 0.643, Math.sin(a) * 2.58);
    spoke.rotation.y = -a + Math.PI / 2;
    group.add(spoke);
  }
  for (let t = 0; t < 36; t++) {
    const ta = (t / 36) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.006, 0.10), cleanBrass);
    tick.position.set(Math.cos(ta) * 3.33, 0.643, Math.sin(ta) * 3.33);
    tick.rotation.y = -ta + Math.PI / 2;
    group.add(tick);
  }
  const floorInlayRing = new THREE.Mesh(new THREE.RingGeometry(2.47, 2.53, 48), cleanBrass);
  floorInlayRing.rotation.x = -Math.PI / 2;
  floorInlayRing.position.y = 0.643;
  const floorOuterRing = new THREE.Mesh(new THREE.RingGeometry(3.22, 3.27, 48), cleanBrass);
  floorOuterRing.rotation.x = -Math.PI / 2;
  floorOuterRing.position.y = 0.643;
  group.add(floorInlayRing, floorOuterRing);

  // 10 Sculpted Turned Stanchion Bollards + Real Interlocking Forged Chains + Caged Jewel Lanterns (r = 3.96m)
  const stanchions: Array<{ x: number; z: number; accentMat: THREE.Material }> = [];
  for (let i = 0; i < 10; i++) {
    const a = (132 + (i / 9) * 276) * deg;
    stanchions.push({
      x: Math.cos(a) * 3.96,
      z: Math.sin(a) * 3.96,
      accentMat: i % 2 === 0 ? amberMat : skyMat,
    });
  }
  addDetailedStanchionRing(group, textures, mats, stanchions, 0.28, false);

  // 14 Sculpted Multi-Part Articulated Community Walkers gathering cleanly in clear Terrace Promenade (r = 2.84 .. 3.04m)
  const walkerAnglesDeg = [184, 197, 210, 224, 238, 252, 265, 278, 292, 306, 320, 334, 346, 357];
  for (let w = 0; w < walkerAnglesDeg.length; w++) {
    const wa = walkerAnglesDeg[w] * deg;
    const wr = 2.86 + (w % 3) * 0.085;
    const wx = Math.cos(wa) * wr;
    const wz = Math.sin(wa) * wr;
    const coatColor = CODE_CHARITY_COAT_PALETTE[w % CODE_CHARITY_COAT_PALETTE.length];
    const headColor = CODE_CHARITY_HEAD_PALETTE[w % CODE_CHARITY_HEAD_PALETTE.length];
    const coatMat = getAccentMat(textures, coatColor, 0.18, 0.12, 0.45);
    const headMat = getAccentMat(textures, headColor, 0.08, 0.08, 0.5);

    const wGrp = new THREE.Group();
    wGrp.position.set(wx, 0.64, wz);
    wGrp.rotation.y = Math.atan2(-wx, -wz);

    const wPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.04, 14), cleanBrass);
    wPlinth.position.y = 0.02;

    // Paired boots & legs
    for (const sx of [-0.024, 0.024] as const) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.14, 8), darkBasalt);
      leg.position.set(sx, 0.11, sx > 0 ? 0.012 : -0.012);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.02, 0.042), cleanBrass);
      shoe.position.set(sx, 0.048, sx > 0 ? 0.02 : -0.004);
      wGrp.add(leg, shoe);
    }

    // Belted coat torso + smooth spherical shoulders + tapered arms + neck + natural hair
    const wTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.062, 0.17, 12), coatMat);
    wTorso.position.y = 0.255;
    wTorso.castShadow = true;
    const wBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.061, 0.024, 12), cleanBrass);
    wBelt.position.y = 0.225;
    const wNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.036, 8), headMat);
    wNeck.position.y = 0.348;
    wGrp.add(wPlinth, wTorso, wBelt, wNeck);

    for (const sx of [-1, 1] as const) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), coatMat);
      shoulder.position.set(sx * 0.05, 0.32, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.125, 8), coatMat);
      arm.position.set(sx * 0.064, 0.262, sx * 0.01);
      arm.rotation.z = sx * 0.22;
      arm.rotation.x = sx * -0.18;
      const handDot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), headMat);
      handDot.position.set(sx * 0.077, 0.205, sx * 0.022);
      wGrp.add(shoulder, arm, handDot);
    }

    const wHead = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), headMat);
    wHead.position.y = 0.392;
    const wHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.046, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      darkBasalt,
    );
    wHair.position.y = 0.396;
    wHair.rotation.x = -0.22;
    wGrp.add(wHead, wHair);

    group.add(wGrp);
  }

  // 2. Machined Fluted Titanium, Obsidian & Warm-Amber Pedestal Drum (y = 0.64 .. 2.78m)
  const drumLowerBrass = new THREE.Mesh(new THREE.CylinderGeometry(2.36, 2.42, 0.14, 32), cleanBrass);
  drumLowerBrass.position.y = 0.71;

  const drumCore = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.28, 1.64, 32), darkBasalt);
  drumCore.position.y = 1.6;
  drumCore.castShadow = true;
  drumCore.receiveShadow = true;

  const drumUpperBrass = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.22, 0.14, 32), cleanBrass);
  drumUpperBrass.position.y = 2.49;

  const drumCrownDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.44, 0.22, 32), darkBasalt);
  drumCrownDeck.position.y = 2.67;
  group.add(drumLowerBrass, drumCore, drumUpperBrass, drumCrownDeck);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * 2.24;
    const rz = Math.sin(a) * 2.24;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.54, 0.15), mats.brushedAluminumMat);
    rib.position.set(rx, 1.6, rz);
    rib.rotation.y = -a + Math.PI / 2;
    group.add(rib);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 8), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(a) * 2.31, 2.58, Math.sin(a) * 2.31);
    group.add(bolt);

    if (i % 2 === 0) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.38, 0.085), amberMat);
      fin.position.set(Math.cos(a + 0.13) * 2.22, 1.6, Math.sin(a + 0.13) * 2.22);
      fin.rotation.y = -(a + 0.13) + Math.PI / 2;
      group.add(fin);
    }
  }

  // 3. Three Museum Exhibition Plaques with Clean Mitered Frames, Rear Struts & Warm Brass Gooseneck Lamps
  const mainPlaqueMat = getCodeCharityHeroPlaqueMaterial(textures);
  const frontPlaque = addFramedBoardToGroup(
    group,
    3.04,
    1.46,
    mainPlaqueMat,
    cleanBrass,
    0,
    1.56,
    2.58,
    0,
    false,
    textures,
  );
  for (const sx of [-0.92, 0.92] as const) {
    for (const sy of [-0.34, 0.34] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.42), mats.brushedAluminumMat);
      strut.position.set(sx, sy, -0.24);
      frontPlaque.add(strut);
    }
  }
  for (const lx of [-0.72, 0.72] as const) {
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.045, 12), cleanBrass);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(lx, 2.66, 2.27);
    const lampCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 2.66, 2.25),
      new THREE.Vector3(lx, 2.69, 2.52),
      new THREE.Vector3(lx, 2.56, 2.76),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 12, 0.025, 8, false), cleanBrass);
    group.add(armMesh, rosette);
  }
  const lampHood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.14), cleanBrass);
  lampHood.position.set(0, 2.55, 2.76);
  const lampTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.74, 10), mats.warmLampMat);
  lampTube.rotation.z = Math.PI / 2;
  lampTube.position.set(0, 2.522, 2.76);
  group.add(lampHood, lampTube);
  for (const capX of [-0.91, 0.91] as const) {
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.15), cleanBrass);
    endCap.position.set(capX, 2.542, 2.76);
    group.add(endCap);
  }
  addBeaconLightAnchor(group, 0, 2.36, 2.95, 0xffd28a, 8.5, 1.65);

  const leftSpecMat = getCodeCharityWingSpecPlaqueMaterial(textures, 'left');
  const rightSpecMat = getCodeCharityWingSpecPlaqueMaterial(textures, 'right');
  const wingSpecs: Array<{ sign: -1 | 1; mat: THREE.Material }> = [
    { sign: -1, mat: leftSpecMat },
    { sign: 1, mat: rightSpecMat },
  ];
  for (const { sign, mat } of wingSpecs) {
    const az = 65 * deg;
    const wx = sign * Math.sin(az) * 2.62;
    const wz = Math.cos(az) * 2.62;
    const wingBoard = addFramedBoardToGroup(
      group,
      1.9,
      1.16,
      mat,
      mats.brushedAluminumMat,
      wx,
      1.56,
      wz,
      sign * az,
      false,
      textures,
    );
    for (const sx of [-0.56, 0.56] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), darkBasalt);
      strut.position.set(sx, 0, -0.24);
      wingBoard.add(strut);
    }
    const wingLampArm = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.042, 0.24), cleanBrass);
    wingLampArm.position.set(0, 0.655, 0.11);
    const wingLampGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8), mats.warmLampMat);
    wingLampGlow.rotation.z = Math.PI / 2;
    wingLampGlow.position.set(0, 0.628, 0.19);
    wingBoard.add(wingLampArm, wingLampGlow);
  }

  // 4. Three Exterior Cathedral-Truss Buttress Pylons (-90° Rear, -6° Right, 186° Left)
  const centerY = 6.28;
  const pylonAnglesDeg = [-90, -6, 186];
  const projectorNodes: THREE.Group[] = [];

  for (let p = 0; p < pylonAnglesDeg.length; p++) {
    const ang = pylonAnglesDeg[p] * deg;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.68), darkBasalt);
    shoe.position.set(cosA * 1.98, 3.0, sinA * 1.98);
    shoe.rotation.y = -ang;
    shoe.castShadow = true;
    const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), cleanBrass);
    shoeCap.position.set(cosA * 1.98, 3.25, sinA * 1.98);
    shoeCap.rotation.y = -ang;
    group.add(shoe, shoeCap);

    const innerRadii: Array<[number, number]> = [
      [1.84, 2.86],
      [3.32, 4.65],
      [3.68, centerY],
      [3.24, 8.05],
      [2.04, 9.44],
      [0.64, 9.96],
    ];
    const outerRadii: Array<[number, number]> = [
      [2.2, 2.86],
      [3.8, 4.65],
      [4.16, centerY],
      [3.72, 8.05],
      [2.44, 9.48],
      [0.82, 9.98],
    ];

    const innerPts = innerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const outerPts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const spinePts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * (r + 0.13), y, sinA * (r + 0.13)));
    const midPts = innerPts.map((pt, idx) => pt.clone().lerp(outerPts[idx], 0.5));

    const innerCurve = new THREE.CatmullRomCurve3(innerPts);
    const outerCurve = new THREE.CatmullRomCurve3(outerPts);
    const midCurve = new THREE.CatmullRomCurve3(midPts);
    const spineCurve = new THREE.CatmullRomCurve3(spinePts);

    const outerChord = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 36, 0.125, 10, false), darkBasalt);
    outerChord.castShadow = true;
    const innerChord = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 36, 0.088, 10, false), mats.brushedAluminumMat);
    innerChord.castShadow = true;
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(midCurve, 32, 0.036, 8, false),
      p === 0 ? skyMat : amberMat,
    );
    const brassSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 36, 0.036, 8, false), cleanBrass);
    // Machined brass truss receiver collars under the crown pedestal
    const crownInSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.14, 12), cleanBrass);
    crownInSocket.position.set(cosA * 0.64, 9.93, sinA * 0.64);
    const crownOutSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.14, 12), cleanBrass);
    crownOutSocket.position.set(cosA * 0.82, 9.94, sinA * 0.82);
    group.add(outerChord, innerChord, conduit, brassSpine, crownInSocket, crownOutSocket);

    for (let b = 1; b <= 7; b++) {
      const t = b / 8;
      const pOut = outerCurve.getPoint(t);
      const pIn = innerCurve.getPoint(t);
      const dir = pOut.clone().sub(pIn);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());

      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, len, 8),
        b % 2 === 0 ? cleanBrass : mats.brushedAluminumMat,
      );
      brace.position.copy(pIn).lerp(pOut, 0.5);
      brace.quaternion.copy(quat);
      group.add(brace);

      const collarIn = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10), cleanBrass);
      collarIn.position.copy(pIn);
      collarIn.quaternion.setFromUnitVectors(UP, innerCurve.getTangent(t).normalize());

      const collarOut = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.12, 10), cleanBrass);
      collarOut.position.copy(pOut);
      collarOut.quaternion.setFromUnitVectors(UP, outerCurve.getTangent(t).normalize());
      group.add(collarIn, collarOut);
    }

    const tieStart = new THREE.Vector3(cosA * 2.98, centerY, sinA * 2.98);
    const tieEnd = new THREE.Vector3(cosA * 3.68, centerY, sinA * 3.68);
    const tieDir = tieEnd.clone().sub(tieStart);
    const tieStrut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, tieDir.length(), 10),
      cleanBrass,
    );
    tieStrut.position.copy(tieStart).lerp(tieEnd, 0.5);
    tieStrut.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
    group.add(tieStrut);

    for (const endPt of [tieStart, tieEnd]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 10), darkBasalt);
      cap.position.copy(endPt);
      cap.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
      group.add(cap);
    }

    if (p > 0) {
      const tProj = 0.36;
      const mountPt = outerCurve.getPoint(tProj);
      const outPos = new THREE.Vector3(mountPt.x + cosA * 0.56, mountPt.y + 0.06, mountPt.z + sinA * 0.56);
      const armVec = outPos.clone().sub(mountPt);
      const armBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.072, armVec.length(), 10),
        cleanBrass,
      );
      armBeam.position.copy(mountPt).lerp(outPos, 0.5);
      armBeam.quaternion.setFromUnitVectors(UP, armVec.clone().normalize());
      group.add(armBeam);

      const podGrp = new THREE.Group();
      podGrp.position.copy(outPos);
      podGrp.lookAt(0, centerY, 0);

      const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.52, 20), mats.brushedAluminumMat);
      podBody.rotation.x = Math.PI / 2;
      podBody.castShadow = true;

      // Stepped cooling heatsink fins + brass yoke trunnions + telephoto hood
      for (const fz of [-0.14, -0.05, 0.04, 0.13] as const) {
        const finRing = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.015, 8, 24), darkBasalt);
        finRing.position.z = fz;
        podGrp.add(finRing);
      }
      const podCollarF = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 24), cleanBrass);
      podCollarF.position.z = 0.22;
      const podCollarB = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), darkBasalt);
      podCollarB.position.z = -0.22;
      const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.10, 16), cleanBrass);
      rearCap.rotation.x = Math.PI / 2;
      rearCap.position.z = -0.28;

      const lensDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12),
        p === 1 ? amberMat : goldMat,
      );
      lensDome.position.z = 0.25;
      lensDome.scale.set(1, 1, 0.55);

      const lensHood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.235, 0.205, 0.12, 20, 1, true),
        darkBasalt,
      );
      lensHood.rotation.x = Math.PI / 2;
      lensHood.position.z = 0.29;

      const rotorRing = new THREE.Group();
      rotorRing.userData.noMerge = true;
      rotorRing.userData.noSpin = true;
      const rotorTorus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 28), cleanBrass);
      rotorRing.add(rotorTorus);
      for (let rn = 0; rn < 3; rn++) {
        const ra = (rn / 3) * Math.PI * 2;
        const rFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.08), amberMat);
        rFin.position.set(Math.cos(ra) * 0.32, Math.sin(ra) * 0.32, 0);
        rotorRing.add(rFin);
      }
      podGrp.add(podBody, podCollarF, podCollarB, rearCap, lensDome, lensHood, rotorRing);
      group.add(podGrp);
      projectorNodes.push(rotorRing);
    }
  }

  // 5. Outer Stationary Astrolabe Meridian Ring (R = 2.92m around y = 6.28m) + Vertical Stems & Rear Spider Yoke
  const outerFrameRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.095, 16, 64), darkBasalt);
  outerFrameRing.position.set(0, centerY, 0);
  outerFrameRing.castShadow = true;

  const outerFrameBrass = new THREE.Mesh(new THREE.TorusGeometry(2.79, 0.036, 10, 64), cleanBrass);
  outerFrameBrass.position.set(0, centerY, 0);
  group.add(outerFrameRing, outerFrameBrass);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.22), cleanBrass);
    clamp.position.set(Math.cos(a) * 2.86, centerY + Math.sin(a) * 2.86, 0);
    clamp.rotation.z = a - Math.PI / 2;
    group.add(clamp);
  }

  const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.62, 16), darkBasalt);
  lowerStem.position.set(0, 3.07, 0);
  const lowerBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), cleanBrass);
  lowerBaseCollar.position.set(0, 2.82, 0);
  const lowerSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.12, 16), cleanBrass);
  lowerSaddle.position.set(0, 3.34, 0);

  const upperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.78, 16), darkBasalt);
  upperStem.position.set(0, 9.58, 0);
  const upperSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.14, 16), cleanBrass);
  upperSaddle.position.set(0, 9.21, 0);
  const upperCrownCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.12, 16), cleanBrass);
  upperCrownCollar.position.set(0, 9.93, 0);
  group.add(lowerStem, lowerBaseCollar, lowerSaddle, upperStem, upperSaddle, upperCrownCollar);

  const rearBearing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.36, 20), cleanBrass);
  rearBearing.rotation.x = Math.PI / 2;
  rearBearing.position.set(0, centerY, -0.28);
  group.add(rearBearing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const spiderCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.34, centerY + sa * 0.34, -0.42),
      new THREE.Vector3(ca * 1.65, centerY + sa * 1.65, -0.44),
      new THREE.Vector3(ca * 2.86, centerY + sa * 2.86, -0.34),
      new THREE.Vector3(ca * 2.92, centerY + sa * 2.92, 0),
    ]);
    const spiderArm = new THREE.Mesh(new THREE.TubeGeometry(spiderCurve, 18, 0.055, 10, false), cleanBrass);
    group.add(spiderArm);
  }

  // 6. CENTERPIECE: Sculpted 3D Real Crowd-of-People Lightbulb Medallion (`image_3d8c6539.png`)
  const { medallion } = buildRealCodeCharityLogo3D(textures, mats, 1.9);
  medallion.position.set(0, centerY, 0);
  group.add(medallion);

  // 7. Coplanar Concentric Counter-Rotating Warm-Amber & Sky Gimbal Rings (R=2.24m & R=2.56m, zero crossing/collision)
  const gimbalAnchor = new THREE.Group();
  gimbalAnchor.position.set(0, centerY, 0);
  gimbalAnchor.userData.noMerge = true;
  gimbalAnchor.userData.noSpin = true;

  const gimbalRingA = new THREE.Group();
  gimbalRingA.userData.noMerge = true;
  const torusA = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.032, 10, 56), amberMat);
  gimbalRingA.add(torusA);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), cleanBrass);
    node.position.set(Math.cos(a) * 2.24, Math.sin(a) * 2.24, 0);
    gimbalRingA.add(node);
  }

  const gimbalRingB = new THREE.Group();
  gimbalRingB.userData.noMerge = true;
  const torusB = new THREE.Mesh(new THREE.TorusGeometry(2.56, 0.032, 10, 60), skyMat);
  gimbalRingB.add(torusB);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), i % 2 === 0 ? goldMat : skyMat);
    node.position.set(Math.cos(a) * 2.56, Math.sin(a) * 2.56, 0);
    gimbalRingB.add(node);
  }
  gimbalAnchor.add(gimbalRingA, gimbalRingB);
  group.add(gimbalAnchor);

  // 8. Crowning High-Resolution Smooth Crystal Edison Bulb, Ceramic Insulator & Double-Helix Filament (y = 9.96 .. 12.25m)
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.0, 0.34, 24), darkBasalt);
  crownBase.position.y = 10.12;
  const ceramicCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.72, 0.14, 24), cleanBrass);
  ceramicCollar.position.y = 10.31;
  group.add(crownBase, ceramicCollar);

  // Turned 48-segment ribbed Satin-Brass Edison Screw Socket + 16 knurled rivets
  const screwPts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = t * 0.56;
    const wave = Math.sin(t * Math.PI * 7) * 0.032;
    screwPts.push(new THREE.Vector2(0.46 + wave, y));
  }
  screwPts.push(new THREE.Vector2(0.5, 0.58), new THREE.Vector2(0.001, 0.58));
  const crownEdison = new THREE.Mesh(new THREE.LatheGeometry(screwPts, 48), cleanBrass);
  crownEdison.position.y = 10.32;
  crownEdison.castShadow = true;
  group.add(crownEdison);
  for (let r = 0; r < 16; r++) {
    const ra = (r / 16) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ra) * 0.505, 10.86, Math.sin(ra) * 0.505);
    group.add(stud);
  }

  // Smooth 64-radial x 22-vertical Crystal Glass Lightbulb Crown (zero facets!)
  const crownBulbPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const y = t * 1.48;
    let r = 0.48;
    if (t < 0.25) {
      const k = t / 0.25;
      r = 0.46 + 0.14 * (k * k);
    } else if (t < 0.65) {
      const k = (t - 0.25) / 0.4;
      r = 0.6 + 0.24 * Math.sin(k * Math.PI * 0.55);
    } else {
      const k = (t - 0.65) / 0.35;
      r = Math.max(0.001, 0.84 * Math.cos(k * Math.PI * 0.5));
    }
    crownBulbPts.push(new THREE.Vector2(r, y));
  }
  const crownGlassMat = getCachedMaterial(textures, 'oss-codecharity-bulb-glass-smooth-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.26,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const crownBulb = new THREE.Mesh(new THREE.LatheGeometry(crownBulbPts, 64), crownGlassMat);
  crownBulb.position.y = 10.86;
  crownBulb.userData.noMerge = true;
  group.add(crownBulb);

  // Internal glass stem pinch mount, 5 radial molybdenum anchor hooks & double-helix tungsten filament
  const glassStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.42, 12), mats.brushedAluminumMat);
  glassStem.position.y = 11.06;
  const stemBead = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 12), cleanBrass);
  stemBead.position.y = 11.26;
  group.add(glassStem, stemBead);

  for (const sx of [-1, 1] as const) {
    const leadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.04, 11.27, 0),
      new THREE.Vector3(sx * 0.16, 11.38, 0),
      new THREE.Vector3(sx * 0.26, 11.06, 0),
    ]);
    const leadWire = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 12, 0.014, 6, false), mats.brushedAluminumMat);
    group.add(leadWire);
  }
  for (let h = 0; h < 5; h++) {
    const ht = 0.16 + (h / 4) * 0.68;
    const archY = 11.06 + Math.sin(ht * Math.PI) * 0.86;
    const spanX = -0.26 + ht * 0.52;
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 11.26, 0),
      new THREE.Vector3(spanX * 0.55, 11.42, (h % 2 === 0 ? 1 : -1) * 0.05),
      new THREE.Vector3(spanX, archY, 0),
    ]);
    const hook = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 10, 0.008, 6, false), mats.brushedAluminumMat);
    group.add(hook);
  }

  const coreGlowOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  coreGlowOrb.position.y = 11.66;
  group.add(coreGlowOrb);

  const filPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const a = t * Math.PI * 6;
    const archY = 11.06 + Math.sin(t * Math.PI) * 0.86;
    const spanX = -0.26 + t * 0.52;
    filPts.push(new THREE.Vector3(spanX + Math.cos(a) * 0.045, archY, Math.sin(a) * 0.055));
  }
  const filament = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(filPts), 72, 0.022, 8, false),
    goldMat,
  );
  group.add(filament);

  // Dual-Ring Astronomical Armillary Halo orbiting the Crown Bulb
  const crownHalo = new THREE.Group();
  crownHalo.position.y = 11.72;
  crownHalo.userData.noMerge = true;
  crownHalo.userData.noSpin = true;
  const crownHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.024, 10, 56), cleanBrass);
  crownHaloRing.rotation.x = 0.62;
  const crownHaloInner = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.014, 8, 48), amberMat);
  crownHaloInner.rotation.x = -0.58;
  crownHalo.add(crownHaloRing, crownHaloInner);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.068, 0),
      k % 2 === 0 ? amberMat : skyMat,
    );
    spark.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18 * Math.sin(0.62), Math.sin(a) * 1.18 * Math.cos(0.62));
    crownHalo.add(spark);
  }
  group.add(crownHalo);

  gimbalAnchor.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    gimbalRingA.rotation.z = t * 0.4;
    gimbalRingB.rotation.z = -t * 0.28;
    crownHalo.rotation.y = t * 0.72;
    for (let s = 0; s < projectorNodes.length; s++) {
      projectorNodes[s].rotation.z = t * (s === 0 ? 0.95 : -0.95);
    }
  };
  animatedNodes.push(gimbalAnchor, crownHalo, ...projectorNodes);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 7.2, 12.2, 7.2, 6.1));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * SW GUARDIAN (-18.5, 17.0): `locvel` Sovereign Shield & Cyan Veil Statue
 */
function buildLocvelMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const cyanMat = getAccentMat(textures, '#22d3ee', 0.85, 0.25, 0.18);
  const tealMat = getAccentMat(textures, '#06b6d4', 0.6, 0.35, 0.22);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.85, 0.42, 8), mats.obsidianSteelMat);
  pedestal.position.y = 0.21;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;

  const cyanStep = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.1, 0.28, 8), mats.brushedAluminumMat);
  cyanStep.position.y = 0.56;

  const plinthDrum = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.32, 2.2), mats.obsidianSteelMat);
  plinthDrum.position.y = 1.36;
  plinthDrum.castShadow = true;

  // Sculpted Heraldic Knight Shield Silhouette (matching image_23a00898.png!)
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 1.95);
  shieldShape.lineTo(1.52, 1.68);
  shieldShape.quadraticCurveTo(1.54, -0.35, 0, -1.78);
  shieldShape.quadraticCurveTo(-1.54, -0.35, -1.52, 1.68);
  shieldShape.closePath();

  const innerShield = new THREE.Shape();
  innerShield.moveTo(0, 1.66);
  innerShield.lineTo(1.24, 1.44);
  innerShield.quadraticCurveTo(1.26, -0.25, 0, -1.48);
  innerShield.quadraticCurveTo(-1.26, -0.25, -1.24, 1.44);
  innerShield.closePath();

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 4.18, 0);

  const outerShieldMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
    mats.brushedAluminumMat,
  );
  outerShieldMesh.position.z = -0.18;
  outerShieldMesh.castShadow = true;

  const coreShieldMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(innerShield, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
    mats.obsidianSteelMat,
  );
  coreShieldMesh.position.z = -0.22;

  // Stylized Silver-Cyan 'L' Monolith inside Shield
  const lShape = new THREE.Shape();
  lShape.moveTo(-0.72, 1.05);
  lShape.lineTo(-0.34, 1.05);
  lShape.lineTo(-0.34, -0.62);
  lShape.lineTo(0.68, -0.62);
  lShape.lineTo(0.68, -0.98);
  lShape.lineTo(-0.72, -0.98);
  lShape.closePath();
  const lGeo = new THREE.ExtrudeGeometry(lShape, {
    depth: 0.54,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  const lMesh = new THREE.Mesh(lGeo, mats.brushedAluminumMat);
  lMesh.position.z = -0.27;

  // Flowing Cyan-Teal 'Vel' Veil Cloak sweeping across the shield (visible on both faces)
  const veilShape = new THREE.Shape();
  veilShape.moveTo(-0.32, 0.92);
  veilShape.quadraticCurveTo(0.45, 0.85, 0.95, 0.12);
  veilShape.quadraticCurveTo(0.45, -0.32, 0.82, -0.82);
  veilShape.quadraticCurveTo(0.15, -0.58, -0.28, -0.54);
  veilShape.quadraticCurveTo(-0.18, 0.25, -0.32, 0.92);
  veilShape.closePath();
  const veilMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(veilShape, {
      depth: 0.58,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 2,
    }),
    tealMat,
  );
  veilMesh.position.z = -0.29;

  // Orbiting Acoustic Voice-Wave Ring (representing Voite local-first voice diary)
  const waveRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.055, 10, 40), cyanMat);
  waveRing.rotation.x = 0.68;
  waveRing.userData.noMerge = true;
  animatedNodes.push(waveRing);

  shieldGroup.add(outerShieldMesh, coreShieldMesh, lMesh, veilMesh, waveRing);

  const plaqueMat = getHeroPlaqueMaterial(
    textures,
    'locvel-hero',
    'JOINED ORGANIZATION · ADMIN · EST. 2026-11-15',
    'Locvel (`locvel`)',
    '7 Merged PRs · locvel/voite (4) · locvel/.github (3)',
    'Privacy-first, local-first software · 34 Commits · Governance & Role Ladder',
    '#22d3ee',
  );
  addFramedBoardToGroup(group, 3.0, 1.5, plaqueMat, mats.brushedAluminumMat, 0, 1.38, 1.18, 0, false, textures);

  group.add(pedestal, cyanStep, plinthDrum, shieldGroup);
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 4.4, 7.2, 4.4, 3.6));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

const LAYA_BEAD_SPECS: ReadonlyArray<{
  angDeg: number;
  orbitFrac: number;
  radFrac: number;
  colorHex: number;
  emissiveHex: number;
  emissiveIntensity: number;
  alpha2d: number;
}> = [
  { angDeg: -29.5, orbitFrac: 0.988, radFrac: 0.147, colorHex: 0x3b76d4, emissiveHex: 0x1d4ea3, emissiveIntensity: 0.72, alpha2d: 1.0 },
  { angDeg: -3.2,  orbitFrac: 0.928, radFrac: 0.136, colorHex: 0x3870cb, emissiveHex: 0x1b499c, emissiveIntensity: 0.65, alpha2d: 0.95 },
  { angDeg: 22.2,  orbitFrac: 0.848, radFrac: 0.123, colorHex: 0x3569be, emissiveHex: 0x184390, emissiveIntensity: 0.58, alpha2d: 0.90 },
  { angDeg: 46.9,  orbitFrac: 0.758, radFrac: 0.109, colorHex: 0x3262b0, emissiveHex: 0x163d82, emissiveIntensity: 0.52, alpha2d: 0.85 },
  { angDeg: 71.0,  orbitFrac: 0.650, radFrac: 0.101, colorHex: 0x2f59a0, emissiveHex: 0x143572, emissiveIntensity: 0.45, alpha2d: 0.78 },
  { angDeg: 94.7,  orbitFrac: 0.530, radFrac: 0.090, colorHex: 0x2b4f8c, emissiveHex: 0x122d61, emissiveIntensity: 0.38, alpha2d: 0.70 },
  { angDeg: 118.1, orbitFrac: 0.401, radFrac: 0.081, colorHex: 0x274578, emissiveHex: 0x0f2652, emissiveIntensity: 0.31, alpha2d: 0.60 },
  { angDeg: 140.8, orbitFrac: 0.271, radFrac: 0.065, colorHex: 0x233d68, emissiveHex: 0x0d2045, emissiveIntensity: 0.25, alpha2d: 0.50 },
  { angDeg: 163.0, orbitFrac: 0.145, radFrac: 0.050, colorHex: 0x1f3559, emissiveHex: 0x0a1936, emissiveIntensity: 0.19, alpha2d: 0.40 },
];

/**
 * Draws the exact Real Laya Spiral Logo (outer thick cobalt C-arc + 9 graduated inward spiral beads + central eye dot)
 */
function drawLayaSpiralLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  ctx.save();
  const arcWidth = radius * 0.242;
  const deg = Math.PI / 180;

  // 1. Thick rounded outer C-arc (115° counter-clockwise through 180°/270° to 305°, flipped for canvas Y-down)
  ctx.strokeStyle = '#3b76d4';
  ctx.lineWidth = arcWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -115 * deg, -305 * deg, true);
  ctx.stroke();

  // 2. 9 Graduated Spiral Beads matching exact measured spiral geometry
  for (let k = 0; k < LAYA_BEAD_SPECS.length; k++) {
    const spec = LAYA_BEAD_SPECS[k];
    const a = spec.angDeg * deg;
    const rOrbit = radius * spec.orbitFrac;
    const bx = cx + Math.cos(a) * rOrbit;
    const by = cy - Math.sin(a) * rOrbit;
    const br = radius * spec.radFrac;
    ctx.fillStyle = `rgba(59, 118, 212, ${spec.alpha2d.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Solid Central Cobalt-Azure Seed/Eye Sphere
  ctx.fillStyle = '#3b78d8';
  ctx.beginPath();
  ctx.arc(cx + radius * 0.061, cy - radius * 0.044, radius * 0.132, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getLayaHeroPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-laya-hero-plaque-real-v3', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    drawRoundedPanel(ctx, 1024, 512, '#09131f', '#040911', '#3882f6');

    // Left dark medallion badge containing the real Laya spiral emblem
    ctx.fillStyle = '#0c1218';
    ctx.beginPath();
    ctx.arc(154, 214, 104, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3882f6';
    ctx.lineWidth = 4;
    ctx.stroke();
    drawLayaSpiralLogo2D(ctx, 154, 214, 62);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, 'LEAD OUTSIDE CONTRIBUTOR · 533 COMMITS', 292, 92, 680, 'monospace', 24, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'NandhaKishorM / laya', 292, 174, 680, 'Georgia, serif', 54, 'bold');
    ctx.fillStyle = '#34d399';
    fitCenterText(ctx, '322 Merged PRs (laya) + 1 PR (vegaml)', 292, 246, 680, 'monospace', 30, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'Non-Autoregressive System 1 Decision Engine · 100+ Languages', 292, 314, 680, 'sans-serif', 24, 'normal');
    ctx.fillStyle = '#94a3b8';
    fitCenterText(ctx, 'Fail-Closed Abstention · Evals · TypeScript Batch Parity · MCP · Router', 292, 360, 680, 'sans-serif', 22, 'normal');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, 'CLICK SCULPTURE OR TOUCH FINGERPRINT STONE TO INSPECT ALL MERGED PRs', 512, 452, 920, 'monospace', 20, 'bold');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.44,
      roughness: 0.3,
      metalness: 0.25,
    });
  });
}

function getLayaWingSpecPlaqueMaterial(
  textures: ProceduralTextureSet,
  side: 'left' | 'right',
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-laya-spec-${side}-v1`, () => {
    const [c, ctx] = makeCanvas(768, 448);
    drawRoundedPanel(ctx, 768, 448, '#08111c', '#04080f', side === 'left' ? '#3882f6' : '#10b981');
    drawLayaSpiralLogo2D(ctx, 96, 98, 42);

    ctx.textAlign = 'left';
    ctx.fillStyle = side === 'left' ? '#60a5fa' : '#34d399';
    fitCenterText(
      ctx,
      side === 'left' ? 'SYSTEM 1 DECISION ARCHITECTURE' : 'PRODUCTION ENGINE & MCP TOOLING',
      168,
      86,
      550,
      'monospace',
      22,
      'bold',
    );
    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      side === 'left' ? 'Choice · Score · Yes/No' : 'laya-ts · MCP · vegaml',
      168,
      142,
      550,
      'Georgia, serif',
      38,
      'bold',
    );

    ctx.textAlign = 'center';
    const lines =
      side === 'left'
        ? [
            'Single Forward-Pass Typed Decisions Across 100+ Languages',
            'Fail-Closed Refusal on Malformed Questions (#1476)',
            'Engine Choice-Label Reverse Translation (#1519)',
            'Calibration Hooks · Evals · Video Evidence Verification',
          ]
        : [
            'laya-ts Structured Decisions & Batch Parity (#339, #520)',
            'MCP Tools: laya_predict_batch & laya_route_batch (#513)',
            'predict_long Windowed State Router Scanning (#497)',
            'vegaml CLI Prose-Safe `=` Instruction Parsing (#41)',
          ];
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#e2e8f0' : '#94a3b8';
      fitCenterText(ctx, line, 384, 226 + idx * 48, 690, 'sans-serif', 22, idx === 0 ? 'bold' : 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.36,
      roughness: 0.32,
      metalness: 0.25,
    });
  });
}

/**
 * Sculpted Double-Sided 3D Real Laya Spiral Medallion (`image_7ae107dc.png`)
 * Features matte obsidian-slate backing disc, multi-tier machined titanium/brass chronograph bezel
 * with 24 degree index lugs, and exact sculpted cobalt-azure 3D C-arc (115°–305°),
 * 9 graduated spiral cabochon orbs, and central cobalt seed sphere.
 */
function buildRealLayaLogo3D(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  arcRadius = 1.24,
): { medallion: THREE.Group } {
  const medallion = new THREE.Group();
  const deg = Math.PI / 180;

  // Glossy Laya Cobalt-Azure materials matching image_7ae107dc.png (#3b76d4)
  const layaBluePrimary = getCachedMaterial(textures, 'oss-laya-cobalt-primary-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x3b76d4,
      emissive: new THREE.Color(0x1d4ea3),
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
  );
  const darkSlateMat = getCachedMaterial(textures, 'oss-laya-slate-disc-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x0c1218,
      roughness: 0.45,
      metalness: 0.28,
    }),
  );
  const recessedCradleMat = getCachedMaterial(textures, 'oss-laya-recessed-collar-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x111a26,
      roughness: 0.4,
      metalness: 0.55,
    }),
  );
  const highlightFiberMat = getAccentMat(textures, '#5b9bff', 0.85, 0.2, 0.16);

  // 1. Machined Dark Obsidian-Slate Medallion Disc & Stepped Titanium/Brass Astrolabe Bezel
  const discR = arcRadius * 1.56;
  const discCore = new THREE.Mesh(
    new THREE.CylinderGeometry(discR, discR, 0.2, 48),
    darkSlateMat,
  );
  discCore.rotation.x = Math.PI / 2;
  discCore.castShadow = true;
  discCore.receiveShadow = true;

  const outerTitaniumBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR + 0.05, 0.11, 14, 56),
    mats.brushedAluminumMat,
  );
  outerTitaniumBezel.castShadow = true;

  const midBrassBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.06, 0.048, 12, 56),
    mats.brassMat,
  );

  const innerCobaltRim = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.13, 0.02, 8, 56),
    highlightFiberMat,
  );

  medallion.add(discCore, outerTitaniumBezel, midBrassBezel, innerCobaltRim);

  // 24 Machined Radial Brass & Titanium Degree Index Lugs around perimeter
  const lugGeo = new THREE.BoxGeometry(0.055, 0.16, 0.26);
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, i % 3 === 0 ? mats.brassMat : mats.brushedAluminumMat);
    const rLug = discR + 0.06;
    lug.position.set(Math.cos(ang) * rLug, Math.sin(ang) * rLug, 0);
    lug.rotation.z = ang - Math.PI / 2;
    if (i % 3 === 0) lug.scale.set(1.25, 1.35, 1.08);
    medallion.add(lug);
  }

  // 2. Exact C-Arc Geometry (115° counter-clockwise to 305°, exact stroke radius 0.121 * R)
  const arcTubeR = arcRadius * 0.121;
  const startTheta = 115 * deg;
  const endTheta = 305 * deg;
  const arcPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const th = startTheta + (endTheta - startTheta) * (i / 36);
    arcPts.push(new THREE.Vector3(Math.cos(th) * arcRadius, Math.sin(th) * arcRadius, 0));
  }
  const arcCurve = new THREE.CatmullRomCurve3(arcPts, false);
  const arcBodyGeo = new THREE.TubeGeometry(arcCurve, 64, arcTubeR, 20, false);
  const endCapGeo = new THREE.SphereGeometry(arcTubeR, 20, 16);

  const beadMaterials = LAYA_BEAD_SPECS.map((spec, k) =>
    getCachedMaterial(textures, `oss-laya-bead-mat-v2-${k}`, () =>
      new THREE.MeshPhysicalMaterial({
        color: spec.colorHex,
        emissive: new THREE.Color(spec.emissiveHex),
        emissiveIntensity: spec.emissiveIntensity,
        roughness: 0.16 + k * 0.02,
        metalness: 0.18,
        clearcoat: 0.9 - k * 0.04,
      }),
    ),
  );

  // Build one face relief group & clone onto opposite side so logo is razor-sharp 360°
  const buildReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Ultra-subtle dark reticle rings etched flush into slate plate (never competing with blue spiral)
    for (const frac of [0.55, 1.0, 1.28]) {
      const reticle = new THREE.Mesh(
        new THREE.TorusGeometry(arcRadius * frac, 0.006, 6, 48),
        recessedCradleMat,
      );
      reticle.position.z = 0.004;
      face.add(reticle);
    }

    // Primary Laya Cobalt-Azure Thick Swept C-Arc + Exact Rounded Hemispherical End Caps (proud at z = +0.045)
    const arcMesh = new THREE.Mesh(arcBodyGeo, layaBluePrimary);
    arcMesh.position.z = 0.045;
    arcMesh.scale.set(1, 1, 0.72);
    arcMesh.castShadow = true;
    face.add(arcMesh);

    for (const th of [startTheta, endTheta]) {
      const tip = new THREE.Mesh(endCapGeo, layaBluePrimary);
      tip.position.set(Math.cos(th) * arcRadius, Math.sin(th) * arcRadius, 0.045);
      tip.scale.set(1, 1, 0.72);
      tip.castShadow = true;
      face.add(tip);
    }

    // 9 Graduated Sculpted Cobalt Spiral Cabochon Orbs (exact pixel-matched positions, sizes, and fade)
    for (let k = 0; k < LAYA_BEAD_SPECS.length; k++) {
      const spec = LAYA_BEAD_SPECS[k];
      const a = spec.angDeg * deg;
      const rOrbit = arcRadius * spec.orbitFrac;
      const bx = Math.cos(a) * rOrbit;
      const by = Math.sin(a) * rOrbit;
      const br = arcRadius * spec.radFrac;

      const bead = new THREE.Mesh(new THREE.SphereGeometry(br, 22, 16), beadMaterials[k]);
      bead.position.set(bx, by, 0.045);
      bead.scale.set(1, 1, 0.72);
      bead.castShadow = true;
      face.add(bead);
    }

    // Central Solid Laya Cobalt Seed / Eye Orb (clean, exact match to image_7ae107dc.png)
    const eyeX = arcRadius * 0.061;
    const eyeY = arcRadius * 0.044;
    const eyeR = arcRadius * 0.132;

    const eyeOrb = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 24, 18), layaBluePrimary);
    eyeOrb.position.set(eyeX, eyeY, 0.052);
    eyeOrb.scale.set(1, 1, 0.76);
    eyeOrb.castShadow = true;
    face.add(eyeOrb);

    return face;
  };

  const frontFace = buildReliefFace();
  frontFace.position.z = 0.098;
  medallion.add(frontFace);

  const backFace = buildReliefFace();
  backFace.rotation.y = Math.PI;
  backFace.position.z = -0.098;
  medallion.add(backFace);

  return { medallion };
}

/**
 * NE HERO (74.5, -64.5): `NandhaKishorM / laya` Real Laya Spiral Observatory & Decision Citadel (323 Merged PRs)
 */
function buildLayaNeuralRouterMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const emeraldMat = getAccentMat(textures, '#10b981', 0.85, 0.25, 0.18);
  const cobaltMat = getAccentMat(textures, '#3b82f6', 0.9, 0.24, 0.16);
  const deg = Math.PI / 180;
  const UP = new THREE.Vector3(0, 1, 0);

  // 1. Stepped Dodecagonal Obsidian, Brass & Cobalt-Lit Observatory Terrace (r <= 4.35m)
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.14, 4.35, 0.28, 12),
    mats.obsidianSteelMat,
  );
  lowerPlinth.position.y = 0.14;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;

  const brassStepTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.68, 3.78, 0.08, 12),
    mats.brassMat,
  );
  brassStepTrim.position.y = 0.32;

  const upperDais = new THREE.Mesh(
    new THREE.CylinderGeometry(3.44, 3.64, 0.28, 12),
    mats.obsidianSteelMat,
  );
  upperDais.position.y = 0.5;
  upperDais.castShadow = true;
  upperDais.receiveShadow = true;

  const cobaltStepStrip = new THREE.Mesh(
    new THREE.TorusGeometry(3.46, 0.036, 8, 48),
    cobaltMat,
  );
  cobaltStepStrip.rotation.x = Math.PI / 2;
  cobaltStepStrip.position.y = 0.65;

  group.add(lowerPlinth, brassStepTrim, upperDais, cobaltStepStrip);

  // Flush Brass Compass Floor Inlay around the dais deck (y = 0.646m)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.86), mats.brassMat);
    spoke.position.set(Math.cos(a) * 2.9, 0.646, Math.sin(a) * 2.9);
    spoke.rotation.y = -a + Math.PI / 2;
    group.add(spoke);
  }
  const floorInlayRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.66, 0.03, 8, 48),
    mats.brassMat,
  );
  floorInlayRing.rotation.x = Math.PI / 2;
  floorInlayRing.position.y = 0.65;
  group.add(floorInlayRing);

  // 10 Sculpted Perimeter Stanchion Bollards + Brass Guard Chains cleanly seated on lowerPlinth rim (r = 3.96m)
  const bollardCoords: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    // Spread from 132° around the back to 48° (leaving front +90° ±42° viewing bay wide open)
    const a = (132 + (i / 9) * 276) * deg;
    const bx = Math.cos(a) * 3.96;
    const bz = Math.sin(a) * 3.96;

    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.06, 8), mats.brassMat);
    footPad.position.set(bx, 0.31, bz);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.68, 10), mats.obsidianSteelMat);
    post.position.set(bx, 0.68, bz);
    post.castShadow = true;

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10), mats.brassMat);
    collar.position.set(bx, 1.055, bz);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), i % 2 === 0 ? cobaltMat : emeraldMat);
    orb.position.set(bx, 1.2, bz);

    group.add(footPad, post, collar, orb);
    bollardCoords.push(new THREE.Vector3(bx, 0.99, bz));
  }
  for (let i = 0; i < bollardCoords.length - 1; i++) {
    const a = bollardCoords[i];
    const b = bollardCoords[i + 1];
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.14;
    const chain = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 10, 0.02, 6, false),
      mats.brassMat,
    );
    group.add(chain);
  }

  // 2. Machined Fluted Titanium & Cobalt-Lit Pedestal Drum (y = 0.64 .. 2.78m, r <= 2.38m)
  const drumLowerBrass = new THREE.Mesh(
    new THREE.CylinderGeometry(2.36, 2.42, 0.14, 24),
    mats.brassMat,
  );
  drumLowerBrass.position.y = 0.71;

  const drumCore = new THREE.Mesh(
    new THREE.CylinderGeometry(2.16, 2.28, 1.64, 24),
    mats.obsidianSteelMat,
  );
  drumCore.position.y = 1.6;
  drumCore.castShadow = true;
  drumCore.receiveShadow = true;

  const drumUpperBrass = new THREE.Mesh(
    new THREE.CylinderGeometry(2.34, 2.22, 0.14, 24),
    mats.brassMat,
  );
  drumUpperBrass.position.y = 2.49;

  const drumCrownDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.38, 2.44, 0.22, 24),
    mats.obsidianSteelMat,
  );
  drumCrownDeck.position.y = 2.67;
  group.add(drumLowerBrass, drumCore, drumUpperBrass, drumCrownDeck);

  // 24 Fluted Vertical Titanium Pilasters + 12 Glowing Cobalt Optical Fins + Flange Bolts
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * 2.24;
    const rz = Math.sin(a) * 2.24;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.54, 0.15), mats.brushedAluminumMat);
    rib.position.set(rx, 1.6, rz);
    rib.rotation.y = -a + Math.PI / 2;
    group.add(rib);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 8), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(a) * 2.31, 2.58, Math.sin(a) * 2.31);
    group.add(bolt);

    if (i % 2 === 0) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.38, 0.085), cobaltMat);
      fin.position.set(Math.cos(a + 0.13) * 2.22, 1.6, Math.sin(a + 0.13) * 2.22);
      fin.rotation.y = -(a + 0.13) + Math.PI / 2;
      group.add(fin);
    }
  }

  // 3. Three Museum Exhibition Plaques cleanly recessed below drumUpperBrass with Rear Struts & Gooseneck Gallery Lights
  const mainPlaqueMat = getLayaHeroPlaqueMaterial(textures);
  const frontPlaque = addFramedBoardToGroup(
    group,
    3.04,
    1.46,
    mainPlaqueMat,
    mats.brassMat,
    0,
    1.56,
    2.58,
    0,
    false,
    textures,
  );
  // Twin machined titanium mounting struts bolting frontPlaque into drumCore
  for (const sx of [-0.92, 0.92] as const) {
    for (const sy of [-0.34, 0.34] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.42), mats.brushedAluminumMat);
      strut.position.set(sx, sy, -0.24);
      frontPlaque.add(strut);
    }
  }
  // Twin arched brass gallery lamp arms projecting forward from drumCrownDeck above frontPlaque
  for (const lx of [-0.72, 0.72] as const) {
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.045, 12), mats.brassMat);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(lx, 2.66, 2.27);
    const lampCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 2.66, 2.25),
      new THREE.Vector3(lx, 2.69, 2.52),
      new THREE.Vector3(lx, 2.56, 2.76),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 12, 0.025, 8, false), mats.brassMat);
    group.add(armMesh, rosette);
  }
  const lampHood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.14), mats.brassMat);
  lampHood.position.set(0, 2.55, 2.76);
  const lampTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.74, 10), mats.warmLampMat);
  lampTube.rotation.z = Math.PI / 2;
  lampTube.position.set(0, 2.522, 2.76);
  group.add(lampHood, lampTube);
  addBeaconLightAnchor(group, 0, 2.36, 2.95, 0xffd28a, 8.5, 1.65);

  const leftSpecMat = getLayaWingSpecPlaqueMaterial(textures, 'left');
  const rightSpecMat = getLayaWingSpecPlaqueMaterial(textures, 'right');
  const wingSpecs: Array<{ sign: -1 | 1; mat: THREE.Material }> = [
    { sign: -1, mat: leftSpecMat },
    { sign: 1, mat: rightSpecMat },
  ];
  for (const { sign, mat } of wingSpecs) {
    const az = 65 * deg;
    const wx = sign * Math.sin(az) * 2.62;
    const wz = Math.cos(az) * 2.62;
    const wingBoard = addFramedBoardToGroup(
      group,
      1.9,
      1.16,
      mat,
      mats.brushedAluminumMat,
      wx,
      1.56,
      wz,
      sign * az,
      false,
      textures,
    );
    for (const sx of [-0.56, 0.56] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), mats.obsidianSteelMat);
      strut.position.set(sx, 0, -0.24);
      wingBoard.add(strut);
    }
    const wingLampArm = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.042, 0.24), mats.brassMat);
    wingLampArm.position.set(0, 0.655, 0.11);
    const wingLampGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8), mats.warmLampMat);
    wingLampGlow.rotation.z = Math.PI / 2;
    wingLampGlow.position.set(0, 0.628, 0.19);
    wingBoard.add(wingLampArm, wingLampGlow);
  }

  // 4. Three Exterior Cathedral-Truss Buttress Pylons (-90° Rear, -6° Right, 186° Left)
  // Every curve point remains >= 3.64m from (0, 6.28, 0), guaranteeing zero intersection with the R=3.02m Meridian Frame!
  const centerY = 6.28;
  const pylonAnglesDeg = [-90, -6, 186];
  const projectorNodes: THREE.Group[] = [];

  for (let p = 0; p < pylonAnglesDeg.length; p++) {
    const ang = pylonAnglesDeg[p] * deg;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    // Bolted Obsidian Base Shoe & Brass Collar squarely inside Drum Crown Deck (r = 1.98m)
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.68), mats.obsidianSteelMat);
    shoe.position.set(cosA * 1.98, 3.0, sinA * 1.98);
    shoe.rotation.y = -ang;
    shoe.castShadow = true;
    const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), mats.brassMat);
    shoeCap.position.set(cosA * 1.98, 3.25, sinA * 1.98);
    shoeCap.rotation.y = -ang;
    group.add(shoe, shoeCap);

    const innerRadii: Array<[number, number]> = [
      [1.84, 2.86],
      [3.32, 4.65],
      [3.68, centerY],
      [3.24, 8.05],
      [1.98, 9.48],
      [0.62, 10.02],
    ];
    const outerRadii: Array<[number, number]> = [
      [2.2, 2.86],
      [3.8, 4.65],
      [4.16, centerY],
      [3.72, 8.05],
      [2.4, 9.52],
      [0.78, 10.06],
    ];

    const innerPts = innerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const outerPts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const spinePts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * (r + 0.13), y, sinA * (r + 0.13)));
    const midPts = innerPts.map((pt, idx) => pt.clone().lerp(outerPts[idx], 0.5));

    const innerCurve = new THREE.CatmullRomCurve3(innerPts);
    const outerCurve = new THREE.CatmullRomCurve3(outerPts);
    const midCurve = new THREE.CatmullRomCurve3(midPts);
    const spineCurve = new THREE.CatmullRomCurve3(spinePts);

    const outerChord = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 36, 0.125, 10, false), mats.obsidianSteelMat);
    outerChord.castShadow = true;
    const innerChord = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 36, 0.088, 10, false), mats.brushedAluminumMat);
    innerChord.castShadow = true;
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(midCurve, 32, 0.036, 8, false),
      p === 0 ? emeraldMat : cobaltMat,
    );
    const brassSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 36, 0.036, 8, false), mats.brassMat);
    group.add(outerChord, innerChord, conduit, brassSpine);

    // 7 Precision Radial Lattice Cross-Braces + Forged Brass Node Sleeves
    for (let b = 1; b <= 7; b++) {
      const t = b / 8;
      const pOut = outerCurve.getPoint(t);
      const pIn = innerCurve.getPoint(t);
      const dir = pOut.clone().sub(pIn);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());

      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, len, 8),
        b % 2 === 0 ? mats.brassMat : mats.brushedAluminumMat,
      );
      brace.position.copy(pIn).lerp(pOut, 0.5);
      brace.quaternion.copy(quat);
      group.add(brace);

      const collarIn = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10), mats.brassMat);
      collarIn.position.copy(pIn);
      collarIn.quaternion.setFromUnitVectors(UP, innerCurve.getTangent(t).normalize());

      const collarOut = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.12, 10), mats.brassMat);
      collarOut.position.copy(pOut);
      collarOut.quaternion.setFromUnitVectors(UP, outerCurve.getTangent(t).normalize());
      group.add(collarIn, collarOut);
    }

    // Horizontal Equatorial Truss-to-Meridian Stabilizer Strut (y = centerY, r = 2.98 .. 3.68m)
    const tieStart = new THREE.Vector3(cosA * 2.98, centerY, sinA * 2.98);
    const tieEnd = new THREE.Vector3(cosA * 3.68, centerY, sinA * 3.68);
    const tieDir = tieEnd.clone().sub(tieStart);
    const tieStrut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, tieDir.length(), 10),
      mats.brassMat,
    );
    tieStrut.position.copy(tieStart).lerp(tieEnd, 0.5);
    tieStrut.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
    group.add(tieStrut);

    for (const endPt of [tieStart, tieEnd]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 10), mats.obsidianSteelMat);
      cap.position.copy(endPt);
      cap.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
      group.add(cap);
    }

    // Twin Outrigger Aerospace Optical Projectors mounted cleanly OUTSIDE Left & Right Outer Truss Arches
    if (p > 0) {
      const tProj = 0.36;
      const mountPt = outerCurve.getPoint(tProj);
      const outPos = new THREE.Vector3(mountPt.x + cosA * 0.56, mountPt.y + 0.06, mountPt.z + sinA * 0.56);
      const armVec = outPos.clone().sub(mountPt);
      const armBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.072, armVec.length(), 10),
        mats.brassMat,
      );
      armBeam.position.copy(mountPt).lerp(outPos, 0.5);
      armBeam.quaternion.setFromUnitVectors(UP, armVec.clone().normalize());
      group.add(armBeam);

      const podGrp = new THREE.Group();
      podGrp.position.copy(outPos);
      podGrp.lookAt(0, centerY, 0);

      const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.52, 16), mats.brushedAluminumMat);
      podBody.rotation.x = Math.PI / 2;
      podBody.castShadow = true;

      const podCollarF = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 24), mats.brassMat);
      podCollarF.position.z = 0.22;
      const podCollarB = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), mats.obsidianSteelMat);
      podCollarB.position.z = -0.22;

      const lensDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12),
        p === 1 ? cobaltMat : emeraldMat,
      );
      lensDome.position.z = 0.25;
      lensDome.scale.set(1, 1, 0.55);

      const rotorRing = new THREE.Group();
      rotorRing.userData.noMerge = true;
      rotorRing.userData.noSpin = true;
      const rotorTorus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), mats.brassMat);
      rotorRing.add(rotorTorus);
      for (let rn = 0; rn < 3; rn++) {
        const ra = (rn / 3) * Math.PI * 2;
        const rFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.08), cobaltMat);
        rFin.position.set(Math.cos(ra) * 0.32, Math.sin(ra) * 0.32, 0);
        rotorRing.add(rFin);
      }
      podGrp.add(podBody, podCollarF, podCollarB, lensDome, rotorRing);
      group.add(podGrp);
      projectorNodes.push(rotorRing);
    }
  }

  // 5. Outer Stationary Astrolabe Meridian Ring (R = 2.92m around y = 6.28m) + Vertical Stems & Rear Spider Yoke
  const outerFrameRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.095, 14, 64), mats.obsidianSteelMat);
  outerFrameRing.position.set(0, centerY, 0);
  outerFrameRing.castShadow = true;

  const outerFrameBrass = new THREE.Mesh(new THREE.TorusGeometry(2.79, 0.036, 10, 64), mats.brassMat);
  outerFrameBrass.position.set(0, centerY, 0);
  group.add(outerFrameRing, outerFrameBrass);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.22), mats.brassMat);
    clamp.position.set(Math.cos(a) * 2.86, centerY + Math.sin(a) * 2.86, 0);
    clamp.rotation.z = a - Math.PI / 2;
    group.add(clamp);
  }

  // Lower & Upper Vertical Meridian Anchor Columns (cleanly spanning Pedestal -> Meridian Ring -> Crown Hub)
  const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.56, 12), mats.obsidianSteelMat);
  lowerStem.position.set(0, 3.04, 0);
  const lowerBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 12), mats.brassMat);
  lowerBaseCollar.position.set(0, 2.82, 0);
  const lowerSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.12, 12), mats.brassMat);
  lowerSaddle.position.set(0, 3.3, 0);

  const upperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.74, 12), mats.obsidianSteelMat);
  upperStem.position.set(0, 9.6, 0);
  const upperSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 12), mats.brassMat);
  upperSaddle.position.set(0, 9.26, 0);
  group.add(lowerStem, lowerBaseCollar, lowerSaddle, upperStem, upperSaddle);

  // Precision 4-Arm Rear Astrolabe Spider Yoke (z = -0.44m, cleanly behind GimbalRingB z = -0.27m)
  const rearBearing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.36, 16), mats.brassMat);
  rearBearing.rotation.x = Math.PI / 2;
  rearBearing.position.set(0, centerY, -0.28);
  group.add(rearBearing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const spiderCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.34, centerY + sa * 0.34, -0.42),
      new THREE.Vector3(ca * 1.65, centerY + sa * 1.65, -0.44),
      new THREE.Vector3(ca * 2.86, centerY + sa * 2.86, -0.34),
      new THREE.Vector3(ca * 2.92, centerY + sa * 2.92, 0),
    ]);
    const spiderArm = new THREE.Mesh(
      new THREE.TubeGeometry(spiderCurve, 18, 0.055, 8, false),
      mats.brassMat,
    );
    group.add(spiderArm);
  }

  // 6. CENTERPIECE: Sculpted 3D Real Laya Spiral Medallion (r <= 2.09m, |z| <= 0.145m)
  const { medallion } = buildRealLayaLogo3D(textures, mats, 1.22);
  medallion.position.set(0, centerY, 0);
  group.add(medallion);

  // 7. Counter-Rotating Kinetic Gimbal Rings in Exclusive Radial Shells & Z-Layers (zero collisions!)
  const gimbalAnchor = new THREE.Group();
  gimbalAnchor.position.set(0, centerY, 0);
  gimbalAnchor.userData.noMerge = true;
  gimbalAnchor.userData.noSpin = true;

  const gimbalRingA = new THREE.Group();
  gimbalRingA.position.z = 0.18;
  gimbalRingA.userData.noMerge = true;
  const torusA = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.032, 10, 56), cobaltMat);
  gimbalRingA.add(torusA);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), mats.brassMat);
    node.position.set(Math.cos(a) * 2.34, Math.sin(a) * 2.34, 0);
    gimbalRingA.add(node);
  }

  const gimbalRingB = new THREE.Group();
  gimbalRingB.position.z = -0.18;
  gimbalRingB.userData.noMerge = true;
  const torusB = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.032, 10, 60), emeraldMat);
  gimbalRingB.add(torusB);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.088, 0),
      i % 2 === 0 ? cobaltMat : emeraldMat,
    );
    node.position.set(Math.cos(a) * 2.58, Math.sin(a) * 2.58, 0);
    gimbalRingB.add(node);
  }
  gimbalAnchor.add(gimbalRingA, gimbalRingB);
  group.add(gimbalAnchor);

  // 8. Crowning Observatory Spire Finial cleanly elevated above Meridian Frame (y = 9.96 .. 11.75m)
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.0, 0.42, 12), mats.obsidianSteelMat);
  crownBase.position.y = 10.16;
  const crownCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.74, 0.24, 12), mats.brassMat);
  crownCollar.position.y = 10.48;
  const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.72, 10), mats.brushedAluminumMat);
  spireShaft.position.y = 10.94;
  group.add(crownBase, crownCollar, spireShaft);

  const spireBeacon = new THREE.Group();
  spireBeacon.position.y = 11.52;
  spireBeacon.userData.noMerge = true;
  spireBeacon.userData.noSpin = true;
  const spireDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), cobaltMat);
  spireDiamond.scale.set(0.85, 1.35, 0.85);
  const spireRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 28), mats.brassMat);
  spireRing.rotation.x = 0.72;
  spireBeacon.add(spireDiamond, spireRing);
  group.add(spireBeacon);

  // Frame-rate independent deterministic choreography via onEnvironmentUpdate
  gimbalAnchor.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    gimbalRingA.rotation.z = t * 0.42;
    gimbalRingB.rotation.z = -t * 0.3;
    spireBeacon.rotation.y = t * 0.9;
    spireBeacon.position.y = 11.52 + Math.sin(t * 1.9) * 0.06;
    for (let s = 0; s < projectorNodes.length; s++) {
      projectorNodes[s].rotation.z = t * (s === 0 ? 0.95 : -0.95);
    }
  };
  animatedNodes.push(gimbalAnchor, spireBeacon, ...projectorNodes);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 7.2, 11.8, 7.2, 5.9));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * SE HERO (18.5, 17.0): `Meta` Sculpted Chrome & Sapphire Infinity Ribbon (18 Merged PRs)
 */
function buildMetaInfinityMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const blueMat = getAccentMat(textures, '#3b82f6', 0.88, 0.28, 0.18);

  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.95, 0.44, 16), mats.obsidianSteelMat);
  terrace.position.y = 0.22;
  terrace.castShadow = true;
  terrace.receiveShadow = true;

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.38, 2.0), mats.obsidianSteelMat);
  pedestal.position.y = 1.13;
  pedestal.castShadow = true;

  const blueTrim = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.12, 2.12), blueMat);
  blueTrim.position.y = 1.85;

  // Twin brushed-chrome cradle pylons
  for (const sx of [-1.0, 1.0]) {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.25, 12), mats.brushedAluminumMat);
    pylon.position.set(sx, 2.48, 0);
    pylon.castShadow = true;
    group.add(pylon);
  }

  // Smooth Lemniscate Infinity Ribbon Curve (TubeGeometry)
  const infPts: THREE.Vector3[] = [];
  const segs = 72;
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    const denom = 1 + Math.sin(t) * Math.sin(t);
    const x = (2.15 * Math.cos(t)) / denom;
    const y = (1.55 * Math.sin(t) * Math.cos(t)) / denom;
    const z = 0.28 * Math.sin(t);
    infPts.push(new THREE.Vector3(x, 3.95 + y, z));
  }
  const infCurve = new THREE.CatmullRomCurve3(infPts, true);
  const infinityMesh = new THREE.Mesh(
    new THREE.TubeGeometry(infCurve, 80, 0.24, 14, true),
    mats.brushedAluminumMat,
  );
  infinityMesh.castShadow = true;

  const infinityGlow = new THREE.Mesh(
    new THREE.TubeGeometry(infCurve, 80, 0.085, 8, true),
    blueMat,
  );
  infinityGlow.position.z = 0.16;

  // Orbiting Astryx node ring
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.045, 8, 40), blueMat);
  orbitRing.position.y = 3.95;
  orbitRing.rotation.x = 0.92;
  orbitRing.userData.noMerge = true;
  animatedNodes.push(orbitRing);

  const plaqueMat = getHeroPlaqueMaterial(
    textures,
    'meta-hero',
    'UPSTREAM ORGANIZATION · 4 REPOSITORIES',
    'Meta (`meta`)',
    '18 Merged PRs · astryx (13) · lexical (3)',
    'Plus meta/jscodeshift (1) & meta/prophet (1) · Core Parsing, A11y & AST',
    '#3b82f6',
  );
  addFramedBoardToGroup(group, 3.0, 1.5, plaqueMat, mats.brushedAluminumMat, 0, 1.15, 1.08, 0, false, textures);

  group.add(terrace, pedestal, blueTrim, infinityMesh, infinityGlow, orbitRing);
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 4.6, 6.2, 4.4, 3.1));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * Custom 3D Brand-Logo Sculpture crowned atop each of the 16 radial Org Monuments
 */
function buildOrgLogoSculpture(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): THREE.Group {
  const g = new THREE.Group();
  const accentMat = getAccentMat(textures, entry.accent, 0.85, 0.25, 0.2);
  const chrome = mats.brushedAluminumMat;
  const brass = mats.brassMat;
  const obsidian = mats.obsidianSteelMat;

  switch (entry.sculptureStyle) {
    case 'apple': {
      // Sculpted bitten-apple silhouette + tilted detached leaf
      const s = new THREE.Shape();
      s.moveTo(0, -0.58);
      s.bezierCurveTo(-0.22, -0.66, -0.52, -0.44, -0.56, -0.02);
      s.bezierCurveTo(-0.6, 0.42, -0.34, 0.62, -0.1, 0.56);
      s.lineTo(0, 0.48);
      s.lineTo(0.1, 0.56);
      s.bezierCurveTo(0.32, 0.62, 0.52, 0.46, 0.54, 0.3);
      // Iconic bite cutout on right flank
      s.bezierCurveTo(0.34, 0.22, 0.34, -0.12, 0.55, -0.18);
      s.bezierCurveTo(0.48, -0.46, 0.22, -0.66, 0, -0.58);
      const appleGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.045,
        bevelSegments: 3,
      });
      const appleMesh = new THREE.Mesh(appleGeo, chrome);
      appleMesh.position.z = -0.11;
      appleMesh.castShadow = true;

      const leaf = new THREE.Shape();
      leaf.moveTo(0, 0);
      leaf.quadraticCurveTo(0.04, 0.24, 0.26, 0.28);
      leaf.quadraticCurveTo(0.22, 0.04, 0, 0);
      const leafMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(leaf, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015 }),
        chrome,
      );
      leafMesh.position.set(0.02, 0.56, -0.03);
      g.add(appleMesh, leafMesh);
      break;
    }

    case 'microsoft': {
      // 4-Pane Luminous Kinetic Window Quad
      const colors = ['#f25022', '#7fba00', '#00a4ef', '#ffb900'];
      const offsets: Array<[number, number]> = [
        [-0.27, 0.27],
        [0.27, 0.27],
        [-0.27, -0.27],
        [0.27, -0.27],
      ];
      offsets.forEach(([ox, oy], idx) => {
        const paneMat = getAccentMat(textures, colors[idx], 0.78, 0.22, 0.16);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.14), paneMat);
        pane.position.set(ox, oy, 0);
        pane.castShadow = true;
        g.add(pane);
      });
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 8, 24), obsidian);
      g.add(frame);
      break;
    }

    case 'freecodecamp': {
      // Twin angle brackets < > flanking a layered campfire flame
      for (const sx of [-1, 1]) {
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.12), chrome);
        upper.position.set(sx * 0.48, 0.18, 0);
        upper.rotation.z = sx * 0.55;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.12), chrome);
        lower.position.set(sx * 0.48, -0.18, 0);
        lower.rotation.z = -sx * 0.55;
        g.add(upper, lower);
      }
      const flamePts = [
        new THREE.Vector2(0.001, -0.35),
        new THREE.Vector2(0.28, -0.25),
        new THREE.Vector2(0.32, 0.02),
        new THREE.Vector2(0.16, 0.34),
        new THREE.Vector2(0.001, 0.58),
      ];
      const flame = new THREE.Mesh(new THREE.LatheGeometry(flamePts, 18), accentMat);
      g.add(flame);
      break;
    }

    case 'public-apis': {
      // Globe wireframe icosphere + orbiting amber API nodes
      const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 1), accentMat);
      globe.scale.setScalar(0.85);
      const equator = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 28), brass);
      equator.rotation.x = Math.PI / 2.4;
      const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 28), chrome);
      meridian.rotation.y = Math.PI / 3;
      g.add(globe, equator, meridian);
      break;
    }

    case 'mdn': {
      // Faithful upright rounded-square charcoal MDN Web Docs badge with luminous white `/|/| ` strokes
      const badgeShape = makeRoundedSquareShape(0.54, 0.14);
      const badgeGeo = new THREE.ExtrudeGeometry(badgeShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.014,
        bevelSegments: 2,
      });
      badgeGeo.translate(0, 0, -0.08);
      const backing = new THREE.Mesh(badgeGeo, obsidian);
      g.add(backing);
      const whiteMonogramMat = getAccentMat(textures, '#ffffff', 0.25, 0.1, 0.2);
      const h = 0.60;
      for (const [bx0, bx1, tx0, tx1] of [
        [-0.545, -0.409, -0.300, -0.164],
        [-0.140, -0.012, -0.140, -0.012],
        [0.012, 0.148, 0.257, 0.393],
        [0.417, 0.545, 0.417, 0.545],
      ] as Array<[number, number, number, number]>) {
        const s = new THREE.Shape();
        s.moveTo(bx0 * h, -h * 0.5);
        s.lineTo(bx1 * h, -h * 0.5);
        s.lineTo(tx1 * h, h * 0.5);
        s.lineTo(tx0 * h, h * 0.5);
        s.closePath();
        const barGeo = new THREE.ExtrudeGeometry(s, { depth: 0.23, bevelEnabled: false });
        barGeo.translate(0, 0, -0.115);
        g.add(new THREE.Mesh(barGeo, whiteMonogramMat));
      }
      break;
    }

    case 'odysseus': {
      // Fail-closed Vault Shield + Interlocking Lock Bar
      const vault = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), accentMat);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 24), obsidian);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.22), brass);
      g.add(vault, collar, bar);
      break;
    }

    case 'stablyai': {
      // StablyAI Official Nucleus Core + Broken Orbital C-Arc + Top-Left Satellite Orb
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 20), chrome);
      const orbitArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.50, 0.068, 12, 36, Math.PI * 1.63),
        chrome,
      );
      orbitArc.rotation.z = 2.915;
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), accentMat);
      sat.position.set(-0.345, 0.345, 0);
      g.add(core, orbitArc, sat);
      break;
    }

    case 'openclaw': {
      // Twin curved robotic pincher claws
      for (const sx of [-1, 1]) {
        const claw = new THREE.Mesh(
          new THREE.TorusGeometry(0.46, 0.095, 10, 20, Math.PI * 1.15),
          accentMat,
        );
        claw.position.set(sx * 0.16, 0.05, 0);
        claw.rotation.z = sx === -1 ? 0.65 : Math.PI - 0.65;
        if (sx === 1) claw.scale.x = -1;
        g.add(claw);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), chrome);
      core.position.y = -0.34;
      g.add(core);
      break;
    }

    case 'openworker': {
      // Concentric Deep-Learning Neural Ring + Glowing Spark Core
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.075, 10, 32), accentMat);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 24), brass);
      inner.rotation.x = Math.PI / 3;
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), accentMat);
      g.add(outer, inner, spark);
      break;
    }

    case 'mempalace': {
      // Miniature Knowledge-Graph Palace Columns + Lintel + Graph Triplet Nodes
      for (const sx of [-0.36, 0, 0.36]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.72, 10), chrome);
        col.position.set(sx, -0.08, 0);
        g.add(col);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.36, 4), accentMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.44;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.46), obsidian);
      base.position.y = -0.48;
      g.add(roof, base);
      break;
    }

    case 'headroom': {
      // Compressed Token Stepped Pyramid Prism
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.85, 4), accentMat);
      pyr.rotation.y = Math.PI / 4;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.75), chrome);
      cap.position.y = 0.48;
      g.add(pyr, cap);
      break;
    }

    case 'paperclipai': {
      // Continuous Looped Chrome Paperclip TubeGeometry
      const clipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, -0.45, 0),
        new THREE.Vector3(-0.22, 0.42, 0),
        new THREE.Vector3(0.0, 0.62, 0),
        new THREE.Vector3(0.24, 0.42, 0),
        new THREE.Vector3(0.24, -0.48, 0),
        new THREE.Vector3(0.04, -0.62, 0),
        new THREE.Vector3(-0.12, -0.44, 0),
        new THREE.Vector3(-0.12, 0.25, 0),
        new THREE.Vector3(0.0, 0.36, 0),
        new THREE.Vector3(0.12, 0.25, 0),
        new THREE.Vector3(0.12, -0.25, 0),
      ]);
      const clipMesh = new THREE.Mesh(
        new THREE.TubeGeometry(clipCurve, 56, 0.065, 10, false),
        accentMat,
      );
      g.add(clipMesh);
      break;
    }

    case 'pycqa': {
      // Sculpted 3D PyCQA Quad-Glyph Orrery Crest (used if called standalone)
      const built = buildPyCQAKineticAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'stellarcanary': {
      // Sculpted 5-Pointed Star Emblem
      const star = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 0.62 : 0.26;
        if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      star.closePath();
      const starMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(star, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025 }),
        accentMat,
      );
      starMesh.position.z = -0.08;
      g.add(starMesh);
      break;
    }

    case 'tt-a1i': {
      // Architectural Solver Wireframe Lattice Cube
      const boxEdges = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.76, 0.76),
        new THREE.MeshStandardMaterial({ color: entry.accent, wireframe: true, emissive: entry.accent, emissiveIntensity: 0.7 }),
      );
      const innerNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brass);
      g.add(boxEdges, innerNode);
      break;
    }

    default: {
      // bureado & chuckwondo: Dual Security Shield + Geo Polyhedron
      const gem = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), accentMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 28), brass);
      halo.rotation.x = Math.PI / 3;
      g.add(gem, halo);
      break;
    }
  }
  return g;
}

/**
 * Generates an accurate machined spur gear ring with trapezoidal clockwork teeth and hollowed inner bore.
 */
function createSpurGearGeometry(
  innerR: number,
  rootR: number,
  tipR: number,
  toothCount: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / toothCount;
  for (let i = 0; i < toothCount; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.64;
    if (i === 0) {
      shape.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    } else {
      shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    }
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 28,
  });
}

function makeRoundedSquareShape(halfSize: number, cornerR: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -halfSize;
  const y = -halfSize;
  const w = halfSize * 2;
  const r = cornerR;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + w - r);
  s.quadraticCurveTo(x + w, y + w, x + w - r, y + w);
  s.lineTo(x + r, y + w);
  s.quadraticCurveTo(x, y + w, x, y + w - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  s.closePath();
  return s;
}

function getPyCQABugbearAstPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-pycqa-ast-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#09131d', '#040910', '#1da4ab');

    drawPyCQALogo2D(ctx, 92, 92, 84);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4ade80';
    fitCenterText(ctx, 'AST LINT VERIFICATION', 152, 76, 320, 'monospace', 19, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'flake8-bugbear · B020', 152, 114, 320, 'Georgia, serif', 26, 'bold');

    // Stylized Python AST Node Diagram
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 178);
    ctx.lineTo(148, 250);
    ctx.moveTo(256, 178);
    ctx.lineTo(364, 250);
    ctx.moveTo(364, 250);
    ctx.lineTo(364, 322);
    ctx.stroke();

    const drawNode = (nx: number, ny: number, label: string, fillHex: string, borderHex: string) => {
      ctx.fillStyle = fillHex;
      ctx.fillRect(nx - 88, ny - 22, 176, 44);
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(nx - 88, ny - 22, 176, 44);
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(label, nx, ny + 6);
    };
    drawNode(256, 172, 'For(target)', '#1e1b4b', '#818cf8');
    drawNode(148, 260, 'Tuple([a, ...])', '#0f3d42', '#1da4ab');
    drawNode(364, 260, 'NestedTarget', '#450a0a', '#ef4444');
    drawNode(364, 336, 'B020 Safe Scope', '#052e16', '#4ade80');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'PR #581 · Merged Upstream', 256, 412, 430, 'monospace', 20, 'bold');
    ctx.fillStyle = '#4ade80';
    fitCenterText(ctx, 'Excludes Nested Destructuring False Positives', 256, 452, 430, 'sans-serif', 18, 'normal');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.36,
      roughness: 0.34,
      metalness: 0.22,
    });
  });
}

/**
 * Creative, museum-grade 3D Kinetic PyCQA Quad-Glyph Orrery & Astrolabe Sculpture:
 * Features the exact double-sided 2x2 PyCQA emblem (`Py` serif-italic swash, Indigo/Silver eclipse,
 * Turquoise `Q` wedge, Crimson `A` pierced by black pin + mint orb) framed in porcelain-ivory & brass,
 * suspended inside counter-rotating clockwork spur gears, dual oblique calibration gimbals,
 * and a glazed emerald lantern crown.
 */
function buildPyCQAKineticAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const mintAccent = getAccentMat(textures, '#14c38e', 0.85, 0.24, 0.18);
  const emeraldLight = getAccentMat(textures, entry.accent, 0.9, 0.22, 0.16);
  const tealMat = getCachedMaterial(textures, 'oss-pycqa-teal-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x1da4ab,
      emissive: 0x0b4f54,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );
  const jadeMat = getCachedMaterial(textures, 'oss-pycqa-jade-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x06a882,
      emissive: 0x044b3a,
      emissiveIntensity: 0.32,
      roughness: 0.2,
      metalness: 0.2,
      clearcoat: 0.9,
    }),
  );
  const indigoMat = getCachedMaterial(textures, 'oss-pycqa-indigo-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x262452,
      emissive: 0x13112d,
      emissiveIntensity: 0.26,
      roughness: 0.24,
      metalness: 0.32,
      clearcoat: 0.85,
    }),
  );
  const lavenderMat = getCachedMaterial(textures, 'oss-pycqa-lavender-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xd5d4e2,
      emissive: 0x3b3a54,
      emissiveIntensity: 0.14,
      roughness: 0.22,
      metalness: 0.45,
      clearcoat: 0.75,
    }),
  );
  const crimsonMat = getCachedMaterial(textures, 'oss-pycqa-crimson-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xea1d19,
      emissive: 0x6b0b09,
      emissiveIntensity: 0.3,
      roughness: 0.2,
      metalness: 0.16,
      clearcoat: 0.95,
    }),
  );
  const pearlMat = getCachedMaterial(textures, 'oss-pycqa-pearl-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.14,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.78,
    }),
  );
  const blackLacquerMat = getCachedMaterial(textures, 'oss-pycqa-black-lacquer-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0e14,
      emissive: 0x05070b,
      emissiveIntensity: 0.18,
      roughness: 0.14,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  // 1. Outer Honed-Basalt & Brass Meridian Astrolabe Ring (R = 1.62m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.082, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.505, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.022, 10, 72), cleanBrass);
  const midBezelRingF = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.015, 8, 72), cleanBrass);
  midBezelRingF.position.z = 0.082;
  const midBezelRingB = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.015, 8, 72), cleanBrass);
  midBezelRingB.position.z = -0.082;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelRingF, midBezelRingB);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const isMedium = i % 3 === 0;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.085 : isMedium ? 0.046 : 0.024, isMajor ? 0.15 : isMedium ? 0.095 : 0.055, isMajor ? 0.20 : 0.15),
      isMajor ? cleanBrass : mats.brushedAluminumMat,
    );
    lug.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
    lug.rotation.z = a - Math.PI / 2;
    crestGroup.add(lug);

    // East/West horizontal cardinal astrolabe pointers (skip North/South where crown lantern & base stem attach)
    if (i === 0 || i === 18) {
      const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.16, 4), emeraldLight);
      pointer.position.set(Math.cos(a) * 1.79, Math.sin(a) * 1.79, 0);
      pointer.rotation.z = a - Math.PI / 2;
      const trunnionCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.08, 12), cleanBrass);
      trunnionCap.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0);
      trunnionCap.rotation.z = a - Math.PI / 2;
      crestGroup.add(pointer, trunnionCap);
    }
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.23m) anchoring corner bezel hubs to outerRing with zero ring clipping
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.99, sa * 0.99, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.56, sa * 1.56, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.99, sa * 0.99, sz * 0.09),
        new THREE.Vector3(ca * 1.24, sa * 1.24, sz * 0.23),
        new THREE.Vector3(ca * 1.56, sa * 1.56, sz * 0.07),
      ]);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass);
      crestGroup.add(rib);
    }
  }

  // 2. Twin Counter-Rotating Precision Spur Clockwork Gear Rings (r = 1.07..1.25m, z = ±0.13m) + 4 Idler Pinions
  const outerGearGeo = createSpurGearGeometry(1.07, 1.17, 1.25, 36, 0.036);
  outerGearGeo.translate(0, 0, -0.018);
  const outerGear = new THREE.Mesh(outerGearGeo, cleanBrass);
  outerGear.position.z = -0.13;

  const innerGearGeo = createSpurGearGeometry(1.07, 1.15, 1.22, 28, 0.036);
  innerGearGeo.translate(0, 0, -0.018);
  const innerGear = new THREE.Mesh(innerGearGeo, mats.brushedAluminumMat);
  innerGear.position.z = 0.13;
  crestGroup.add(outerGear, innerGear);

  const idlerPinionGeo = createSpurGearGeometry(0.03, 0.095, 0.128, 12, 0.032);
  idlerPinionGeo.translate(0, 0, -0.016);
  const idlerPinions: THREE.Mesh[] = [];
  for (let p = 0; p < 4; p++) {
    const pa = (p / 4) * Math.PI * 2;
    for (const sz of [-1, 1] as const) {
      const pinion = new THREE.Mesh(idlerPinionGeo, sz < 0 ? mats.brushedAluminumMat : cleanBrass);
      pinion.position.set(Math.cos(pa) * 1.36, Math.sin(pa) * 1.36, sz * 0.13);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.08, 8), darkBasalt);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(Math.cos(pa) * 1.36, Math.sin(pa) * 1.36, sz * 0.13);
      crestGroup.add(pinion, axle);
      idlerPinions.push(pinion);
    }
  }

  // 3. Concentric Coplanar Kinetic Vernier & Quad-Color Gem Rings (r = 1.34m & r = 1.43m at z = ±0.03m — ZERO clipping!)
  const gimbalA = new THREE.Group();
  gimbalA.position.z = 0.035;
  const gimbalATorus = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.020, 10, 64), emeraldLight);
  gimbalA.add(gimbalATorus);
  const quadColors = [pearlMat, indigoMat, tealMat, crimsonMat];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), quadColors[k]);
    gem.position.set(Math.cos(ka) * 1.34, Math.sin(ka) * 1.34, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 18), cleanBrass);
    bezel.position.copy(gem.position);
    gimbalA.add(gem, bezel);
  }

  const gimbalB = new THREE.Group();
  gimbalB.position.z = -0.035;
  const gimbalBTorus = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.018, 10, 64), mats.brushedAluminumMat);
  gimbalB.add(gimbalBTorus);
  for (let k = 0; k < 12; k++) {
    const ka = (k / 12) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(k % 3 === 0 ? 0.034 : 0.022, 10, 10), k % 3 === 0 ? cleanBrass : mintAccent);
    bead.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    gimbalB.add(bead);
  }
  crestGroup.add(gimbalA, gimbalB);

  // 4. Centerpiece: Double-Sided Sculpted Rounded-Square Porcelain & Brass 3D PyCQA Emblem (1.44m x 1.44m)
  const chassisGroup = new THREE.Group();
  const halfCard = 0.72;
  const cornerR = 0.17;

  // Pearl-ivory extruded core slab
  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, pearlMat);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  chassisGroup.add(cardMesh);

  // Stepped satin-brass perimeter bezel frame around the rounded-square slab
  const frameOuter = makeRoundedSquareShape(halfCard + 0.065, cornerR + 0.04);
  const frameHole = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  frameOuter.holes.push(frameHole);
  const frameGeo = new THREE.ExtrudeGeometry(frameOuter, {
    depth: 0.175,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 18,
  });
  frameGeo.translate(0, 0, -0.0875);
  const frameMesh = new THREE.Mesh(frameGeo, cleanBrass);
  frameMesh.castShadow = true;
  chassisGroup.add(frameMesh);

  // Subtle recessed inner dark shadow border ring framing the white porcelain card cleanly
  const linerOuter = makeRoundedSquareShape(halfCard - 0.006, cornerR - 0.005);
  const linerHole = makeRoundedSquareShape(halfCard - 0.028, cornerR - 0.02);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.15, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.075);
  chassisGroup.add(new THREE.Mesh(linerGeo, darkBasalt));

  // Helper to construct one ultra-clean, faithful 3D PyCQA 4-Quadrant Face (+Z)
  const buildQuadFace = (): THREE.Group => {
    const face = new THREE.Group();
    const qOff = 0.285;
    const qR = 0.222;

    // --- Quadrant 1 (Top-Left): Faithful 3D Serif Italic "Py" Monogram cleanly proportioned with open negative space ---
    const pyGroup = new THREE.Group();
    pyGroup.position.set(-qOff - 0.015, qOff + 0.01, 0);
    const s = 0.0044;

    const pShape = new THREE.Shape();
    pShape.moveTo(-48 * s, -24 * s);
    pShape.lineTo(-19 * s, -24 * s);
    pShape.lineTo(-18 * s, -19 * s);
    pShape.lineTo(-27 * s, -17 * s);
    pShape.lineTo(-22 * s, 2 * s);
    pShape.lineTo(-10 * s, 2 * s);
    pShape.bezierCurveTo(6 * s, 2 * s, 14 * s, 14 * s, 14 * s, 26 * s);
    pShape.bezierCurveTo(14 * s, 37 * s, 5 * s, 43 * s, -8 * s, 43 * s);
    pShape.lineTo(-39 * s, 43 * s);
    pShape.lineTo(-40 * s, 38 * s);
    pShape.lineTo(-31 * s, 36 * s);
    pShape.lineTo(-40 * s, -17 * s);
    pShape.lineTo(-49 * s, -19 * s);
    pShape.closePath();

    const pHole = new THREE.Path();
    pHole.moveTo(-20 * s, 37 * s);
    pHole.lineTo(-21 * s, 8 * s);
    pHole.lineTo(-15 * s, 8 * s);
    pHole.bezierCurveTo(-5 * s, 8 * s, 1 * s, 13 * s, 2 * s, 22 * s);
    pHole.bezierCurveTo(3 * s, 30 * s, 0 * s, 37 * s, -9 * s, 37 * s);
    pHole.closePath();
    pShape.holes.push(pHole);

    const pGeo = new THREE.ExtrudeGeometry(pShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 14,
    });
    const pMesh = new THREE.Mesh(pGeo, blackLacquerMat);
    pMesh.castShadow = true;

    const yShape = new THREE.Shape();
    yShape.moveTo(15 * s, 14 * s);
    yShape.bezierCurveTo(18 * s, 23 * s, 26 * s, 25 * s, 30 * s, 21 * s);
    yShape.bezierCurveTo(32 * s, 18 * s, 32 * s, 11 * s, 31 * s, 1 * s);
    yShape.bezierCurveTo(31 * s, -8 * s, 33 * s, -13 * s, 36 * s, -13 * s);
    yShape.bezierCurveTo(41 * s, -13 * s, 46 * s, 0 * s, 49 * s, 21 * s);
    yShape.lineTo(57 * s, 21 * s);
    yShape.bezierCurveTo(53 * s, -12 * s, 45 * s, -30 * s, 32 * s, -39 * s);
    yShape.bezierCurveTo(18 * s, -48 * s, -3 * s, -48 * s, -11 * s, -40 * s);
    yShape.bezierCurveTo(-15 * s, -36 * s, -14 * s, -28 * s, -8 * s, -25 * s);
    yShape.bezierCurveTo(-2 * s, -23 * s, 1 * s, -27 * s, -1 * s, -33 * s);
    yShape.bezierCurveTo(-2 * s, -36 * s, 2 * s, -39 * s, 9 * s, -38 * s);
    yShape.bezierCurveTo(19 * s, -37 * s, 28 * s, -28 * s, 32 * s, -17 * s);
    yShape.bezierCurveTo(25 * s, -22 * s, 21 * s, -18 * s, 21 * s, -7 * s);
    yShape.bezierCurveTo(21 * s, 3 * s, 23 * s, 12 * s, 20 * s, 14 * s);
    yShape.bezierCurveTo(19 * s, 15 * s, 17 * s, 13 * s, 15 * s, 14 * s);
    yShape.closePath();

    const yGeo = new THREE.ExtrudeGeometry(yShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 14,
    });
    const yMesh = new THREE.Mesh(yGeo, blackLacquerMat);
    yMesh.castShadow = true;

    const swirlJewel = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), blackLacquerMat);
    swirlJewel.position.set(-5 * s, -31 * s, 0.048);
    pyGroup.add(pMesh, yMesh, swirlJewel);
    face.add(pyGroup);

    // --- Quadrant 2 (Top-Right): Seamless Midnight-Indigo Eclipse Disc + Silver-Lavender Chord Wedge ---
    const moonGroup = new THREE.Group();
    moonGroup.position.set(qOff, qOff, 0);
    const aTop = 1.66; // ~95°
    const aBot = -0.80; // ~-46°

    const indigoShape = new THREE.Shape();
    indigoShape.moveTo(Math.cos(aTop) * qR, Math.sin(aTop) * qR);
    indigoShape.absarc(0, 0, qR, aTop, Math.PI * 2 + aBot, false);
    indigoShape.closePath();
    const indigoGeo = new THREE.ExtrudeGeometry(indigoShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 32,
    });
    const indigoMesh = new THREE.Mesh(indigoGeo, indigoMat);
    indigoMesh.castShadow = true;

    const sliceShape = new THREE.Shape();
    sliceShape.moveTo(Math.cos(aBot) * qR, Math.sin(aBot) * qR);
    sliceShape.absarc(0, 0, qR, aBot, aTop, false);
    sliceShape.closePath();
    const sliceGeo = new THREE.ExtrudeGeometry(sliceShape, {
      depth: 0.058,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 24,
    });
    const sliceMesh = new THREE.Mesh(sliceGeo, lavenderMat);
    sliceMesh.castShadow = true;
    moonGroup.add(indigoMesh, sliceMesh);
    face.add(moonGroup);

    // --- Quadrant 3 (Bottom-Left): Turquoise Circle + Collinear Emerald-Jade Geometric "Q" Tail ---
    const qGroup = new THREE.Group();
    qGroup.position.set(-qOff, -qOff, 0);

    const tealShape = new THREE.Shape();
    tealShape.absarc(0, 0, qR, 0, Math.PI * 2, false);
    const tealGeo = new THREE.ExtrudeGeometry(tealShape, {
      depth: 0.054,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 36,
    });
    const tealDisc = new THREE.Mesh(tealGeo, tealMat);
    tealDisc.castShadow = true;

    const qWedge = new THREE.Shape();
    qWedge.moveTo(qR * 0.44, -qR * 0.05);
    qWedge.lineTo(qR * 1.12, -qR);
    qWedge.lineTo(-qR * 0.06, -qR);
    qWedge.closePath();
    const qWedgeGeo = new THREE.ExtrudeGeometry(qWedge, {
      depth: 0.062,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    const qWedgeMesh = new THREE.Mesh(qWedgeGeo, jadeMat);
    qWedgeMesh.castShadow = true;
    qGroup.add(tealDisc, qWedgeMesh);
    face.add(qGroup);

    // --- Quadrant 4 (Bottom-Right): Scarlet Delta Aligned with Q Baseline + Black Crossbar & Mint Jewel Pin ("A") ---
    const aGroup = new THREE.Group();
    aGroup.position.set(qOff, -qOff, 0);

    const triShape = new THREE.Shape();
    triShape.moveTo(0, qR);
    triShape.lineTo(qR * 1.08, -qR);
    triShape.lineTo(-qR * 1.08, -qR);
    triShape.closePath();
    const triGeo = new THREE.ExtrudeGeometry(triShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    const triMesh = new THREE.Mesh(triGeo, crimsonMat);
    triMesh.castShadow = true;

    // Inlaid jet-black horizontal crossbar exiting cleanly right into the glowing mint-emerald orb
    const barW = qR * 0.90;
    const pierceBar = new THREE.Mesh(new THREE.BoxGeometry(barW, qR * 0.21, 0.028), blackLacquerMat);
    pierceBar.position.set(qR * 0.44, -qR * 0.04, 0.064);

    const mintOrb = new THREE.Mesh(new THREE.CylinderGeometry(qR * 0.22, qR * 0.22, 0.032, 20), mintAccent);
    mintOrb.rotation.x = Math.PI / 2;
    mintOrb.position.set(qR * 0.92, -qR * 0.04, 0.065);

    aGroup.add(triMesh, pierceBar, mintOrb);
    face.add(aGroup);

    // 4 subtle recessed brass corner rivets neatly tucked inside rounded porcelain corners
    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.02, 8), cleanBrass);
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(sx * (halfCard - 0.11), sy * (halfCard - 0.11), 0.016);
        face.add(rivet);
      }
    }

    return face;
  };

  const frontFace = buildQuadFace();
  frontFace.position.z = 0.084;
  const backFace = buildQuadFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Mint-Emerald Quality-Lint Lantern Finial + Twin Volute Brackets atop North Pole
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.14, 12), cleanBrass);
  crownCap.position.y = 1.74;
  for (const sx of [-1, 1] as const) {
    const voluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.34, 1.66, 0),
      new THREE.Vector3(sx * 0.26, 1.78, 0),
      new THREE.Vector3(sx * 0.16, 1.76, 0),
    ]);
    crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(voluteCurve, 10, 0.022, 8, false), cleanBrass));
  }
  const lanternFinial = buildCagedCrystalLantern(textures, mats, emeraldLight, 0.88, true, true);
  lanternFinial.position.y = 1.81;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.18;
    innerGear.rotation.z = -t * 0.25;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.54;
    }
    gimbalA.rotation.z = t * 0.34;
    gimbalB.rotation.z = -t * 0.44;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `pycqa` (PyCQA / flake8-bugbear):
 * Replaces simple radial stele box with a multi-tiered octagonal dais, 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with PyCQA-quad color louver bays, twin gallery lamps,
 * rear AST verification plaque, and the crowning double-sided 3D Kinetic PyCQA Quad-Glyph Orrery.
 */
function buildPyCQASovereignMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const softBulbMat = getSoftGalleryBulbMat(textures);
  const emeraldAccent = getAccentMat(textures, entry.accent, 0.85, 0.24, 0.18);
  const tealAccent = getAccentMat(textures, '#1da4ab', 0.8, 0.24, 0.18);
  const indigoAccent = getAccentMat(textures, '#4f46e5', 0.78, 0.26, 0.2);
  const crimsonAccent = getAccentMat(textures, '#ea1d19', 0.8, 0.22, 0.2);
  const pearlAccent = getAccentMat(textures, '#f8fafc', 0.45, 0.12, 0.25);

  // 1. Stepped Octagonal Obsidian, Satin-Brass & Mint-Emerald Sanctuary Dais (r <= 2.34m)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.34, 0.20, 8), darkBasalt);
  tier1.position.y = 0.10;
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  const tier1Rim = new THREE.Mesh(new THREE.CylinderGeometry(2.10, 2.18, 0.05, 8), darkBasalt);
  tier1Rim.position.y = 0.22;
  const tier1RimTrim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.018, 8, 8), cleanBrass);
  tier1RimTrim.rotation.x = Math.PI / 2;
  tier1RimTrim.position.y = 0.245;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.76, 0.18, 8), darkBasalt);
  tier2.position.y = 0.32;
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  const tier2Glow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), emeraldAccent);
  tier2Glow.rotation.x = Math.PI / 2;
  tier2Glow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2Glow, tier3Plate, tier3Rim, tier3Inlay);

  // 8 flat-face gussets/bolts + 8 axis-aligned radial brass inlay spokes + 4 symmetrical diagonal corner bollards
  for (let i = 0; i < 8; i++) {
    const aFlat = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.16), cleanBrass);
    gusset.position.set(Math.cos(aFlat) * 1.72, 0.26, Math.sin(aFlat) * 1.72);
    gusset.rotation.y = -aFlat + Math.PI / 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 6), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(aFlat) * 1.94, 0.25, Math.sin(aFlat) * 1.94);

    const aAxis = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.40), cleanBrass);
    spoke.position.set(Math.cos(aAxis) * 1.15, 0.463, Math.sin(aAxis) * 1.15);
    spoke.rotation.y = -aAxis + Math.PI / 2;
    group.add(gusset, bolt, spoke);
  }

  for (let c = 0; c < 4; c++) {
    const ba = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(ba) * 1.94;
    const bz = Math.sin(ba) * 1.94;
    const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.04, 8), cleanBrass);
    bFoot.position.set(bx, 0.22, bz);
    const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.34, 8), darkBasalt);
    bPed.position.set(bx, 0.38, bz);
    const bCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 8, 16), cleanBrass);
    bCollar.rotation.x = Math.PI / 2;
    bCollar.position.set(bx, 0.40, bz);
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.05, 8), cleanBrass);
    bCap.position.set(bx, 0.57, bz);
    const bollardLantern = buildCagedCrystalLantern(
      textures,
      mats,
      c % 2 === 0 ? emeraldAccent : tealAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + Diagnostic PyCQA-Color Louver Bays (y = 0.46 .. 2.74m)
  const steleCore = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.98, 0.84), darkBasalt);
  steleCore.position.y = 1.45;
  steleCore.castShadow = true;
  steleCore.receiveShadow = true;
  group.add(steleCore);

  // 4 Vertical Chamfered Satin-Brass & Titanium Buttress Pilasters at Stele Corners
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.02, 0.16), cleanBrass);
      pilaster.position.set(sx * 0.68, 1.45, sz * 0.42);
      pilaster.castShadow = true;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.88, 0.22), mats.brushedAluminumMat);
      fin.position.set(sx * 0.74, 1.45, sz * 0.44);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), darkBasalt);
      boot.position.set(sx * 0.68, 0.54, sz * 0.42);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.20), cleanBrass);
      cap.position.set(sx * 0.68, 2.40, sz * 0.42);
      group.add(pilaster, fin, boot, cap);
    }

    // Side Diagnostic Instrument Panel displaying the 4 PyCQA Logo Colors with brass bezel & dividers
    const louverHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    louverHousing.position.set(sx * 0.72, 1.45, 0);
    const louverFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    louverFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(louverHousing, louverFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const louverMats = [pearlAccent, indigoAccent, tealAccent, crimsonAccent];
    louverMats.forEach((lMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), lMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Exhibition Plaque + Twin Brass Gooseneck Gallery Lamps
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);

  // Rear AST Scope Diagram Plaque
  const astMat = getPyCQABugbearAstPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, astMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Brass Gallery Lamp Bars illuminating both plaques
  for (const sz of [-1, 1] as const) {
    for (const lx of [-0.36, 0.36] as const) {
      const wallFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.03, 10), cleanBrass);
      wallFlange.rotation.x = Math.PI / 2;
      wallFlange.position.set(lx, 2.38, sz * 0.40);
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 2.38, sz * 0.39),
        new THREE.Vector3(lx, 2.40, sz * 0.58),
        new THREE.Vector3(lx, 2.26, sz * 0.68),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.018, 8, false), cleanBrass);
      group.add(arm, wallFlange);
    }
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.10), cleanBrass);
    hood.position.set(0, 2.25, sz * 0.68);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8), softBulbMat);
    bulb.rotation.z = Math.PI / 2;
    bulb.position.set(0, 2.225, sz * 0.68);
    for (const capX of [-0.46, 0.46] as const) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.11), cleanBrass);
      endCap.position.set(capX, 2.24, sz * 0.68);
      group.add(endCap);
    }
    group.add(hood, bulb);
    addBeaconLightAnchor(group, 0, 2.04, sz * 0.96, 0xffd28a, 5.2, 0.56);
  }

  // 3. Stepped Capital Entablature & 4-Prong Brass Suspension Cradle (y = 2.44 .. 3.04m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.06), darkBasalt);
  capLower.position.y = 2.51;
  const capLowerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.042, 1.10), cleanBrass);
  capLowerTrim.position.y = 2.46;
  const capMid = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 1.16), darkBasalt);
  capMid.position.y = 2.66;
  capMid.castShadow = true;
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.18, 16), darkBasalt);
  capCrown.position.y = 2.83;
  const capCrownRim = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.79, 0.038, 16), cleanBrass);
  capCrownRim.position.y = 2.905;
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), emeraldAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

  // 4 Sweeping Brass Cradle Struts rising cleanly into outerRing at centerY = 4.62m
  const centerY = 4.62;
  for (const [cx, cz] of [
    [-0.58, 0.16],
    [0.58, 0.16],
    [-0.58, -0.16],
    [0.58, -0.16],
  ] as Array<[number, number]>) {
    const cradleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 2.86, cz),
      new THREE.Vector3(cx * 1.44, 3.12, cz * 0.55),
      new THREE.Vector3(cx * 1.74, 3.365, 0),
    ]);
    const strut = new THREE.Mesh(new THREE.TubeGeometry(cradleCurve, 12, 0.036, 8, false), cleanBrass);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.10, 10), darkBasalt);
    socket.position.set(cx, 2.88, cz);
    const ringCuff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), cleanBrass);
    ringCuff.position.set(cx * 1.74, 3.365, 0);
    group.add(strut, socket, ringCuff);
  }
  const centerPedestalStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.24, 14), darkBasalt);
  centerPedestalStem.position.y = 2.96;
  const stemCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.07, 14), cleanBrass);
  stemCollar.position.y = 3.04;
  group.add(centerPedestalStem, stemCollar);

  // 4. Crowning Double-Sided 3D Kinetic PyCQA Quad-Glyph Orrery & Astrolabe
  const { crestGroup, onUpdate } = buildPyCQAKineticAstrolabe(textures, mats, entry);
  crestGroup.position.set(0, centerY, 0);
  crestGroup.userData.onEnvironmentUpdate = onUpdate;
  animatedNodes.push(crestGroup);
  group.add(crestGroup);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 2.5, 6.8, 2.5, 3.4));
  root.add(group);

  // Interactive Fingerprint Verification Stone Pillar standing cleanly in front aligned to court gate axis
  const fpPillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.pillarLx,
    entry.lz,
    0.94,
  );
  root.add(fpPillar.group);
  animatedNodes.push(...fpPillar.animatedNodes);
  hitTargets.push(fpPillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * Bespoke Rear Exhibition Plaque for `mdn`: Web Docs Reference Fixes & Browser Compatibility Matrix
 */
function getMDNWebCompatPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-mdn-bcd-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0c101b', '#05070e', '#a855f7');

    drawMDNLogo2D(ctx, 88, 88, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c084fc';
    fitCenterText(ctx, 'WEB STANDARDS ARCHIVE', 148, 74, 324, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'content & browser-compat', 148, 112, 324, 'Georgia, serif', 24, 'bold');

    // Browser Compatibility Matrix Card (`<img sizes="auto">` Safari 27 PR #30629)
    ctx.fillStyle = '#141826';
    ctx.fillRect(46, 152, 420, 128);
    ctx.strokeStyle = '#7e22ce';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 152, 420, 128);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('BCD FEATURE · html.elements.img.sizes="auto"', 256, 178);

    const browsers: Array<[string, string, string]> = [
      ['CHROME', '126+', '#22c55e'],
      ['FIREFOX', '132+', '#22c55e'],
      ['SAFARI', '27', '#c084fc'],
      ['EDGE', '126+', '#22c55e'],
    ];
    browsers.forEach(([name, ver, col], i) => {
      const bx = 62 + i * 98;
      ctx.fillStyle = '#1e2436';
      ctx.fillRect(bx, 196, 86, 66);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 196, 86, 66);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(name, bx + 43, 220);
      ctx.fillStyle = col;
      ctx.font = 'bold 20px monospace';
      ctx.fillText(ver, bx + 43, 248);
    });

    // Upstream PR ledger
    ctx.textAlign = 'left';
    const prLines: Array<[string, string]> = [
      ['#30629', 'Safari 27 sizes="auto" for <img> (BCD)'],
      ['#45816', 'Fix getElementByID in HTMLArea/Anchor'],
      ['#45786', 'CSS animation shorthand reference'],
      ['#45778', 'Fix setAttributes() -> setAttribute()'],
    ];
    prLines.forEach(([num, desc], i) => {
      const py = 322 + i * 36;
      ctx.fillStyle = '#c084fc';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(num, 48, py);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '16px sans-serif';
      ctx.fillText(desc, 124, py);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a855f7';
    fitCenterText(ctx, '4 MERGED PRs · 100% UPSTREAM VERIFIED', 256, 466, 420, 'monospace', 17, 'bold');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.36,
      roughness: 0.34,
      metalness: 0.22,
    });
  });
}

/**
 * Creative, ultra-detailed 3D Kinetic MDN Web Standards Astrolabe Sculpture:
 * Features the exact double-sided rounded-square charcoal-obsidian MDN badge (`image_77f697fb.png`)
 * with high-relief beveled pearl-white `/|/| ` monogram, flanked by sculpted `</>` code-bracket
 * meridian wings, counter-rotating spur gears + 4 meshing pinions, concentric coplanar Web-Standards
 * orbital rings carrying HTML/CSS/JS/BCD crystal beacons, twin arched brass suspension bridges,
 * and a crowning caged royal-amethyst lantern finial.
 */
function buildMDNKineticAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const amethystLight = getAccentMat(textures, entry.accent, 0.9, 0.22, 0.16);
  const violetGlow = getAccentMat(textures, '#c084fc', 0.85, 0.24, 0.18);
  const htmlAmber = getAccentMat(textures, '#f97316', 0.78, 0.24, 0.18);
  const cssSky = getAccentMat(textures, '#38bdf8', 0.78, 0.24, 0.18);
  const jsGold = getAccentMat(textures, '#facc15', 0.78, 0.24, 0.18);

  const mdnObsidianTileMat = getCachedMaterial(textures, 'oss-mdn-obsidian-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x18191e,
      emissive: 0x090a0e,
      emissiveIntensity: 0.18,
      roughness: 0.22,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
  );
  const mdnWhiteMonogramMat = getCachedMaterial(textures, 'oss-mdn-white-monogram-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xede9fe,
      emissiveIntensity: 0.26,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Web-Compass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelRingF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelRingF.position.z = 0.084;
  const midBezelRingB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelRingB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelRingF, midBezelRingB);

  // 36 Precision Degree Index Lugs around meridian perimeter
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const isMedium = i % 3 === 0;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.088 : isMedium ? 0.048 : 0.024, isMajor ? 0.155 : isMedium ? 0.095 : 0.055, isMajor ? 0.20 : 0.15),
      isMajor ? cleanBrass : mats.brushedAluminumMat,
    );
    lug.position.set(Math.cos(a) * 1.66, Math.sin(a) * 1.66, 0);
    lug.rotation.z = a - Math.PI / 2;
    crestGroup.add(lug);
  }

  // Sculpted Architectural `<` & `>` Code-Bracket Wings flanking East/West Poles (3 o'clock & 9 o'clock)
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(-0.08, 0.34);
  chevronShape.lineTo(0.05, 0.34);
  chevronShape.lineTo(0.24, 0);
  chevronShape.lineTo(0.05, -0.34);
  chevronShape.lineTo(-0.08, -0.34);
  chevronShape.lineTo(0.11, 0);
  chevronShape.closePath();
  const chevronGeo = new THREE.ExtrudeGeometry(chevronShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  chevronGeo.translate(0, 0, -0.06);

  const innerChevronGeo = new THREE.ExtrudeGeometry(chevronShape, {
    depth: 0.14,
    bevelEnabled: false,
  });
  innerChevronGeo.scale(0.68, 0.68, 1);
  innerChevronGeo.translate(0, 0, -0.07);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.08, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const wingBridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.065, 0.068), cleanBrass);
    wingBridge.position.set(sx * 1.94, 0, 0);

    const chevron = new THREE.Mesh(chevronGeo, mats.brushedAluminumMat);
    chevron.position.set(sx * 1.98, 0, 0);
    if (sx < 0) chevron.rotation.y = Math.PI;
    chevron.castShadow = true;

    const chevronInlay = new THREE.Mesh(innerChevronGeo, violetGlow);
    chevronInlay.position.set(sx * 1.99, 0, 0);
    if (sx < 0) chevronInlay.rotation.y = Math.PI;

    const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topCap.position.set(sx * 1.965, 0.34, 0);
    const botCap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botCap.position.set(sx * 1.965, -0.34, 0);

    crestGroup.add(trunnion, wingBridge, chevron, chevronInlay, topCap, botCap);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m) connecting badge corners to outerRing with zero clipping
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.955, sa * 0.955, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.955, sa * 0.955, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Gear Rings (r = 1.05..1.21m, z = ±0.11m) + 4 Cardinal Idler Pinions
  const outerGearGeo = createSpurGearGeometry(1.05, 1.14, 1.21, 40, 0.032);
  outerGearGeo.translate(0, 0, -0.016);
  const outerGear = new THREE.Mesh(outerGearGeo, cleanBrass);
  outerGear.position.z = -0.11;

  const innerGearGeo = createSpurGearGeometry(1.05, 1.13, 1.19, 32, 0.032);
  innerGearGeo.translate(0, 0, -0.016);
  const innerGear = new THREE.Mesh(innerGearGeo, mats.brushedAluminumMat);
  innerGear.position.z = 0.11;
  crestGroup.add(outerGear, innerGear);

  const idlerPinionGeo = createSpurGearGeometry(0.028, 0.088, 0.118, 12, 0.03);
  idlerPinionGeo.translate(0, 0, -0.015);
  const idlerPinions: THREE.Mesh[] = [];
  for (let p = 0; p < 4; p++) {
    const pa = (p / 4) * Math.PI * 2;
    for (const sz of [-1, 1] as const) {
      const pinion = new THREE.Mesh(idlerPinionGeo, sz < 0 ? mats.brushedAluminumMat : cleanBrass);
      pinion.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), darkBasalt);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      crestGroup.add(pinion, axle);
      idlerPinions.push(pinion);
    }
  }

  // 3. Concentric Coplanar Kinetic Web-Engine Orbital Rings (r = 1.32m & r = 1.43m at z = ±0.035m — zero clipping!)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), amethystLight));
  const webSpecMats = [htmlAmber, cssSky, jsGold, violetGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), webSpecMats[k]);
    gem.position.set(Math.cos(ka) * 1.32, Math.sin(ka) * 1.32, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 18), cleanBrass);
    bezel.position.copy(gem.position);
    ringA.add(gem, bezel);
  }

  const ringB = new THREE.Group();
  ringB.position.z = -0.035;
  ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.018, 10, 64), mats.brushedAluminumMat));
  for (let k = 0; k < 12; k++) {
    const ka = (k / 12) * Math.PI * 2;
    const node = new THREE.Mesh(
      k % 3 === 0 ? new THREE.CylinderGeometry(0.026, 0.026, 0.075, 8) : new THREE.SphereGeometry(0.024, 10, 10),
      k % 3 === 0 ? cleanBrass : violetGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Official Rounded-Square Charcoal & Luminous-White 3D MDN `/|/| ` Badge (1.38m x 1.38m)
  const chassisGroup = new THREE.Group();
  const halfCard = 0.69;
  const cornerR = 0.18;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, mdnObsidianTileMat);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  chassisGroup.add(cardMesh);

  // Stepped brushed-titanium & champagne-brass outer bezel frame
  const frameOuter = makeRoundedSquareShape(halfCard + 0.06, cornerR + 0.03);
  const frameHole = makeRoundedSquareShape(halfCard - 0.01, cornerR - 0.01);
  frameOuter.holes.push(frameHole);
  const frameGeo = new THREE.ExtrudeGeometry(frameOuter, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 18,
  });
  frameGeo.translate(0, 0, -0.085);
  const frameMesh = new THREE.Mesh(frameGeo, cleanBrass);
  frameMesh.castShadow = true;
  chassisGroup.add(frameMesh);

  // Subtle recessed metallic-slate hairline reveal around the charcoal square (matches border in image_77f697fb.png)
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Helper building one high-relief beveled pearl-white `/|/| ` MDN monogram face (+Z)
  const buildMDNReliefFace = (): THREE.Group => {
    const face = new THREE.Group();
    const h = 0.78;
    const strokes: Array<[number, number, number, number]> = [
      [-0.545, -0.409, -0.300, -0.164], // Bar 1: slanted /
      [-0.140, -0.012, -0.140, -0.012], // Bar 2: vertical |
      [0.012, 0.148, 0.257, 0.393],     // Bar 3: slanted /
      [0.417, 0.545, 0.417, 0.545],     // Bar 4: vertical |
    ];
    for (const [bx0, bx1, tx0, tx1] of strokes) {
      const strokeShape = new THREE.Shape();
      strokeShape.moveTo(bx0 * h, -h * 0.5);
      strokeShape.lineTo(bx1 * h, -h * 0.5);
      strokeShape.lineTo(tx1 * h, h * 0.5);
      strokeShape.lineTo(tx0 * h, h * 0.5);
      strokeShape.closePath();

      const strokeGeo = new THREE.ExtrudeGeometry(strokeShape, {
        depth: 0.044,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.003,
        bevelSegments: 2,
      });
      const strokeMesh = new THREE.Mesh(strokeGeo, mdnWhiteMonogramMat);
      strokeMesh.castShadow = true;
      face.add(strokeMesh);
    }

    // 4 tiny machined titanium hex pins neatly seated in the rounded corners
    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(sx * (halfCard - 0.105), sy * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }
    return face;
  };

  const frontFace = buildMDNReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildMDNReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Royal-Amethyst Web Standards Lantern Finial + Twin Volute Brackets atop North Pole
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.14, 12), cleanBrass);
  crownCap.position.y = 1.78;
  for (const sx of [-1, 1] as const) {
    const voluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.34, 1.70, 0),
      new THREE.Vector3(sx * 0.26, 1.82, 0),
      new THREE.Vector3(sx * 0.16, 1.80, 0),
    ]);
    crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(voluteCurve, 10, 0.022, 8, false), cleanBrass));
  }
  const lanternFinial = buildCagedCrystalLantern(textures, mats, amethystLight, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.16;
    innerGear.rotation.z = -t * 0.22;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `mdn` (MDN Web Docs):
 * Stepped octagonal basalt/brass/amethyst dais with 4 corner caged crystal bollards, chamfered brass-buttressed
 * exhibition stele with HTML/CSS/JS/BCD louver instrument bays, front MDN plaque + rear Browser-Compat Matrix,
 * twin gooseneck gallery lamps, and the crowning 3D Kinetic MDN `/|/| ` Web-Standards Astrolabe.
 */
function buildMDNSovereignMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const softBulbMat = getSoftGalleryBulbMat(textures);
  const amethystAccent = getAccentMat(textures, entry.accent, 0.85, 0.24, 0.18);
  const htmlAccent = getAccentMat(textures, '#f97316', 0.78, 0.24, 0.18);
  const cssAccent = getAccentMat(textures, '#38bdf8', 0.78, 0.24, 0.18);
  const jsAccent = getAccentMat(textures, '#facc15', 0.78, 0.24, 0.18);

  // 1. Stepped Octagonal Obsidian, Champagne-Brass & Royal-Amethyst Sanctuary Dais (r <= 2.34m)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.34, 0.20, 8), darkBasalt);
  tier1.position.y = 0.10;
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  const tier1Rim = new THREE.Mesh(new THREE.CylinderGeometry(2.10, 2.18, 0.05, 8), darkBasalt);
  tier1Rim.position.y = 0.22;
  const tier1RimTrim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.018, 8, 8), cleanBrass);
  tier1RimTrim.rotation.x = Math.PI / 2;
  tier1RimTrim.position.y = 0.245;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.76, 0.18, 8), darkBasalt);
  tier2.position.y = 0.32;
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  const tier2Glow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), amethystAccent);
  tier2Glow.rotation.x = Math.PI / 2;
  tier2Glow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2Glow, tier3Plate, tier3Rim, tier3Inlay);

  for (let i = 0; i < 8; i++) {
    const aFlat = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.16), cleanBrass);
    gusset.position.set(Math.cos(aFlat) * 1.72, 0.26, Math.sin(aFlat) * 1.72);
    gusset.rotation.y = -aFlat + Math.PI / 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 6), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(aFlat) * 1.94, 0.25, Math.sin(aFlat) * 1.94);

    const aAxis = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.40), cleanBrass);
    spoke.position.set(Math.cos(aAxis) * 1.15, 0.463, Math.sin(aAxis) * 1.15);
    spoke.rotation.y = -aAxis + Math.PI / 2;
    group.add(gusset, bolt, spoke);
  }

  for (let c = 0; c < 4; c++) {
    const ba = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(ba) * 1.94;
    const bz = Math.sin(ba) * 1.94;
    const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.04, 8), cleanBrass);
    bFoot.position.set(bx, 0.22, bz);
    const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.34, 8), darkBasalt);
    bPed.position.set(bx, 0.38, bz);
    const bCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 8, 16), cleanBrass);
    bCollar.rotation.x = Math.PI / 2;
    bCollar.position.set(bx, 0.40, bz);
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.05, 8), cleanBrass);
    bCap.position.set(bx, 0.57, bz);
    const bollardLantern = buildCagedCrystalLantern(
      textures,
      mats,
      c % 2 === 0 ? amethystAccent : cssAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + HTML / CSS / JS / BCD Specification Bays (y = 0.46 .. 2.74m)
  const steleCore = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.98, 0.84), darkBasalt);
  steleCore.position.y = 1.45;
  steleCore.castShadow = true;
  steleCore.receiveShadow = true;
  group.add(steleCore);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.02, 0.16), cleanBrass);
      pilaster.position.set(sx * 0.68, 1.45, sz * 0.42);
      pilaster.castShadow = true;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.88, 0.22), mats.brushedAluminumMat);
      fin.position.set(sx * 0.74, 1.45, sz * 0.44);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), darkBasalt);
      boot.position.set(sx * 0.68, 0.54, sz * 0.42);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.20), cleanBrass);
      cap.position.set(sx * 0.68, 2.40, sz * 0.42);
      group.add(pilaster, fin, boot, cap);
    }

    // Side Web-Standards Telemetry Cartridge Bays (HTML, CSS, JS, Browser-Compat)
    const louverHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    louverHousing.position.set(sx * 0.72, 1.45, 0);
    const louverFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    louverFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(louverHousing, louverFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const techMats = [htmlAccent, cssAccent, jsAccent, amethystAccent];
    techMats.forEach((tMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), tMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main MDN Plaque & Rear Browser-Compat Matrix Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const bcdMat = getMDNWebCompatPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, bcdMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Brass Gooseneck Gallery Lamps
  for (const sz of [-1, 1] as const) {
    for (const lx of [-0.36, 0.36] as const) {
      const wallFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.03, 10), cleanBrass);
      wallFlange.rotation.x = Math.PI / 2;
      wallFlange.position.set(lx, 2.38, sz * 0.40);
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 2.38, sz * 0.39),
        new THREE.Vector3(lx, 2.40, sz * 0.58),
        new THREE.Vector3(lx, 2.26, sz * 0.68),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.018, 8, false), cleanBrass);
      group.add(arm, wallFlange);
    }
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.10), cleanBrass);
    hood.position.set(0, 2.25, sz * 0.68);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8), softBulbMat);
    bulb.rotation.z = Math.PI / 2;
    bulb.position.set(0, 2.225, sz * 0.68);
    for (const capX of [-0.46, 0.46] as const) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.11), cleanBrass);
      endCap.position.set(capX, 2.24, sz * 0.68);
      group.add(endCap);
    }
    group.add(hood, bulb);
    addBeaconLightAnchor(group, 0, 2.04, sz * 0.96, 0xffd28a, 5.2, 0.56);
  }

  // 3. Stepped Capital Entablature & 4-Prong Brass Suspension Cradle (y = 2.44 .. 3.04m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.06), darkBasalt);
  capLower.position.y = 2.51;
  const capLowerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.042, 1.10), cleanBrass);
  capLowerTrim.position.y = 2.46;
  const capMid = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 1.16), darkBasalt);
  capMid.position.y = 2.66;
  capMid.castShadow = true;
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.18, 16), darkBasalt);
  capCrown.position.y = 2.83;
  const capCrownRim = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.79, 0.038, 16), cleanBrass);
  capCrownRim.position.y = 2.905;
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), amethystAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

  // 4 Sweeping Brass Cradle Struts rising cleanly into outerRing (R = 1.66m around centerY = 4.66m)
  const centerY = 4.66;
  for (const [cx, cz] of [
    [-0.58, 0.16],
    [0.58, 0.16],
    [-0.58, -0.16],
    [0.58, -0.16],
  ] as Array<[number, number]>) {
    const cradleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 2.86, cz),
      new THREE.Vector3(cx * 1.48, 3.12, cz * 0.55),
      new THREE.Vector3(cx * 1.82, 3.38, 0),
    ]);
    const strut = new THREE.Mesh(new THREE.TubeGeometry(cradleCurve, 12, 0.036, 8, false), cleanBrass);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.10, 10), darkBasalt);
    socket.position.set(cx, 2.88, cz);
    const ringCuff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), cleanBrass);
    ringCuff.position.set(cx * 1.82, 3.38, 0);
    group.add(strut, socket, ringCuff);
  }
  const centerPedestalStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.24, 14), darkBasalt);
  centerPedestalStem.position.y = 2.96;
  const stemCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.07, 14), cleanBrass);
  stemCollar.position.y = 3.04;
  group.add(centerPedestalStem, stemCollar);

  // 4. Crowning Double-Sided 3D Kinetic MDN Web Standards Astrolabe
  const { crestGroup, onUpdate } = buildMDNKineticAstrolabe(textures, mats, entry);
  crestGroup.position.set(0, centerY, 0);
  crestGroup.userData.onEnvironmentUpdate = onUpdate;
  animatedNodes.push(crestGroup);
  group.add(crestGroup);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 2.5, 6.8, 2.5, 3.4));
  root.add(group);

  // Interactive Fingerprint Verification Stone Pillar standing cleanly in front aligned to court gate axis
  const fpPillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.pillarLx,
    entry.lz,
    0.94,
  );
  root.add(fpPillar.group);
  animatedNodes.push(...fpPillar.animatedNodes);
  hitTargets.push(fpPillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * Bespoke Rear Exhibition Plaque for `stablyai`: Orca Fleet Preflight, macOS TTY & Forge CLI Recovery Diagram
 */
function getStablyAIOrcaPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-stablyai-orca-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#140a10', '#070408', '#f43f5e');

    drawStablyAILogo2D(ctx, 88, 88, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fb7185';
    fitCenterText(ctx, 'ORCA FLEET RUNTIME', 148, 74, 324, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'stablyai/orca · 3 PRs', 148, 112, 324, 'Georgia, serif', 24, 'bold');

    // Runtime Preflight Pipeline Card
    ctx.fillStyle = '#1d1018';
    ctx.fillRect(46, 152, 420, 128);
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 152, 420, 128);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fda4af';
    fitCenterText(ctx, 'PACKAGED LAUNCH & TTY RECOVERY FLOW', 256, 178, 396, 'monospace', 14, 'bold');

    const stages: Array<[string, string, number, string]> = [
      ['ENV SEED', '#23285', 112, '#f43f5e'],
      ['TTY GUARD', '#23251', 256, '#38bdf8'],
      ['FORGE CLI', '#23275', 400, '#34d399'],
    ];
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(168, 224);
    ctx.lineTo(200, 224);
    ctx.moveTo(312, 224);
    ctx.lineTo(344, 224);
    ctx.stroke();

    for (const [label, pr, x, col] of stages) {
      ctx.fillStyle = '#0c080d';
      ctx.fillRect(x - 56, 194, 112, 62);
      ctx.strokeStyle = col;
      ctx.strokeRect(x - 56, 194, 112, 62);
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, label, x, 218, 100, 'monospace', 14, 'bold');
      ctx.fillStyle = col;
      fitCenterText(ctx, pr, x, 242, 100, 'monospace', 13, 'bold');
    }

    const rows: Array<[string, string, string]> = [
      ['#23285', 'Seed HOME & distro bins in packaged env', '#fb7185'],
      ['#23251', "Treat macOS '??' tty as non-terminal safely", '#38bdf8'],
      ['#23275', 'Recover local forge CLIs under PATH shims', '#34d399'],
    ];
    rows.forEach(([prNum, desc, col], idx) => {
      const y = 326 + idx * 52;
      ctx.fillStyle = '#181016';
      ctx.fillRect(46, y - 24, 420, 40);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.strokeRect(46, y - 24, 420, 40);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, prNum, 60, y + 2, 80, 'monospace', 15, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 142, y + 2, 312, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.34,
      roughness: 0.35,
      metalness: 0.25,
    });
  });
}

/**
 * Crowning Double-Sided 3D Kinetic Astrolabe & Planetary Fleet Crest for `stablyai`:
 * - Outer honed-basalt & champagne-brass orbital meridian ring (R = 1.66m) with 36 precision degree index lugs
 *   plus East/West satellite wing thrusters & twin-arched brass suspension bridges (z = +/- 0.235m)
 * - Twin counter-rotating 40T brass & 32T titanium clockwork gears + 4 pairs of meshed 12T idler pinions
 * - Coplanar counter-rotating fleet-runtime orbital rings with faceted runtime gems & brass collar nodes
 * - Centerpiece: Double-sided rounded-square pitch-obsidian 3D StablyAI relief emblem featuring the luminous
 *   central pearl-white spherical nucleus, 294-deg broken orbital C-arc, and top-left orbiting satellite orb
 * - Crowning caged crimson-rose fleet beacon lantern finial + twin brass volute scroll brackets
 */
function buildStablyAIKineticAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const roseGlow = getAccentMat(textures, entry.accent, 0.92, 0.22, 0.16);
  const roseLight = getAccentMat(textures, '#fb7185', 1.25, 0.16, 0.14);
  const cyanGem = getAccentMat(textures, '#38bdf8', 0.88, 0.22, 0.18);
  const amberGem = getAccentMat(textures, '#f59e0b', 0.88, 0.22, 0.18);
  const emeraldGem = getAccentMat(textures, '#34d399', 0.88, 0.22, 0.18);

  const stablyObsidianMat = getCachedMaterial(textures, 'oss-stablyai-obsidian-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x07080c,
      emissive: 0x050307,
      emissiveIntensity: 0.18,
      roughness: 0.18,
      metalness: 0.24,
      clearcoat: 0.92,
      clearcoatRoughness: 0.10,
    }),
  );
  const stablyWhitePearlMat = getCachedMaterial(textures, 'oss-stablyai-white-pearl-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xffe4e6,
      emissiveIntensity: 0.24,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Planetary Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

  // 36 Precision Degree Index Lugs around meridian perimeter
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const isMedium = i % 3 === 0;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.088 : isMedium ? 0.048 : 0.024, isMajor ? 0.155 : isMedium ? 0.095 : 0.055, isMajor ? 0.20 : 0.15),
      isMajor ? cleanBrass : mats.brushedAluminumMat,
    );
    lug.position.set(Math.cos(a) * 1.66, Math.sin(a) * 1.66, 0);
    lug.rotation.z = a - Math.PI / 2;
    crestGroup.add(lug);
  }

  // East/West Orbital Telemetry Fin Stabilizers flanking 3 o'clock & 9 o'clock
  const finWingShape = new THREE.Shape();
  finWingShape.moveTo(-0.04, 0.30);
  finWingShape.lineTo(0.14, 0.22);
  finWingShape.lineTo(0.24, 0);
  finWingShape.lineTo(0.14, -0.22);
  finWingShape.lineTo(-0.04, -0.30);
  finWingShape.lineTo(0.06, 0);
  finWingShape.closePath();
  const finWingGeo = new THREE.ExtrudeGeometry(finWingShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  finWingGeo.translate(0, 0, -0.055);

  const finCoreGeo = new THREE.ExtrudeGeometry(finWingShape, {
    depth: 0.13,
    bevelEnabled: false,
  });
  finCoreGeo.scale(0.62, 0.62, 1);
  finCoreGeo.translate(0, 0, -0.065);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);
    const wingBridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    wingBridge.position.set(sx * 1.92, 0, 0);
    const wing = new THREE.Mesh(finWingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 1.98, 0, 0);
    if (sx < 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;
    const wingGlow = new THREE.Mesh(finCoreGeo, roseGlow);
    wingGlow.position.set(sx * 1.98, 0, 0);
    if (sx < 0) wingGlow.rotation.y = Math.PI;
    const tipOrb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), roseLight);
    tipOrb.position.set(sx * 2.24, 0, 0);
    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.96, 0.30, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.96, -0.30, 0);
    crestGroup.add(trunnion, wingBridge, wing, wingGlow, tipOrb, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m) connecting emblem corners cleanly to outerRing
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.955, sa * 0.955, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.955, sa * 0.955, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gear Rings (r = 1.05..1.21m, z = ±0.11m) + 4 Idler Pinions
  const outerGearGeo = createSpurGearGeometry(1.05, 1.14, 1.21, 40, 0.032);
  outerGearGeo.translate(0, 0, -0.016);
  const outerGear = new THREE.Mesh(outerGearGeo, cleanBrass);
  outerGear.position.z = -0.11;

  const innerGearGeo = createSpurGearGeometry(1.05, 1.13, 1.19, 32, 0.032);
  innerGearGeo.translate(0, 0, -0.016);
  const innerGear = new THREE.Mesh(innerGearGeo, mats.brushedAluminumMat);
  innerGear.position.z = 0.11;
  crestGroup.add(outerGear, innerGear);

  const idlerPinionGeo = createSpurGearGeometry(0.028, 0.088, 0.118, 12, 0.03);
  idlerPinionGeo.translate(0, 0, -0.015);
  const idlerPinions: THREE.Mesh[] = [];
  for (let p = 0; p < 4; p++) {
    const pa = (p / 4) * Math.PI * 2;
    for (const sz of [-1, 1] as const) {
      const pinion = new THREE.Mesh(idlerPinionGeo, sz < 0 ? mats.brushedAluminumMat : cleanBrass);
      pinion.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), darkBasalt);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      crestGroup.add(pinion, axle);
      idlerPinions.push(pinion);
    }
  }

  // 3. Concentric Coplanar Kinetic Fleet Orbital Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), roseLight));
  const fleetGems = [roseGlow, cyanGem, amberGem, emeraldGem];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), fleetGems[k]);
    gem.position.set(Math.cos(ka) * 1.32, Math.sin(ka) * 1.32, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 18), cleanBrass);
    bezel.position.copy(gem.position);
    ringA.add(gem, bezel);
  }

  const ringB = new THREE.Group();
  ringB.position.z = -0.035;
  ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.018, 10, 64), mats.brushedAluminumMat));
  for (let k = 0; k < 12; k++) {
    const ka = (k / 12) * Math.PI * 2;
    const node = new THREE.Mesh(
      k % 3 === 0 ? new THREE.CylinderGeometry(0.026, 0.026, 0.075, 8) : new THREE.SphereGeometry(0.024, 10, 10),
      k % 3 === 0 ? cleanBrass : roseGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Official Rounded-Square Obsidian & Luminous-White 3D StablyAI Relief Emblem
  const chassisGroup = new THREE.Group();
  const halfCard = 0.69;
  const cornerR = 0.18;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, stablyObsidianMat);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  chassisGroup.add(cardMesh);

  // Stepped satin-brass outer bezel frame
  const frameOuter = makeRoundedSquareShape(halfCard + 0.06, cornerR + 0.03);
  const frameHole = makeRoundedSquareShape(halfCard - 0.01, cornerR - 0.01);
  frameOuter.holes.push(frameHole);
  const frameGeo = new THREE.ExtrudeGeometry(frameOuter, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 18,
  });
  frameGeo.translate(0, 0, -0.085);
  const frameMesh = new THREE.Mesh(frameGeo, cleanBrass);
  frameMesh.castShadow = true;
  chassisGroup.add(frameMesh);

  // Recessed brushed-titanium hairline reveal framing the dark obsidian face
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Pre-build 3D relief geometries matching image_06445309.png proportions (tile size S = 1.24m)
  const S = 1.22;
  const rCore = S * 0.232;
  const rArcIn = S * 0.376;
  const rArcOut = S * 0.454;
  const rSatDist = S * 0.402;
  const rSatOrb = S * 0.106;

  const coreDiscShape = new THREE.Shape();
  coreDiscShape.absarc(0, 0, rCore, 0, Math.PI * 2, false);
  const coreDiscGeo = new THREE.ExtrudeGeometry(coreDiscShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 40,
  });

  // 294-deg broken orbital C-arc (gap centered at +135 deg top-left: 103 deg .. 167 deg)
  const aStart = 2.915; // 167 deg
  const aEnd = Math.PI * 2 + 1.798; // 360 + 103 deg
  const arcShape = new THREE.Shape();
  arcShape.moveTo(Math.cos(aStart) * rArcOut, Math.sin(aStart) * rArcOut);
  arcShape.absarc(0, 0, rArcOut, aStart, aEnd, false);
  arcShape.lineTo(Math.cos(aEnd) * rArcIn, Math.sin(aEnd) * rArcIn);
  arcShape.absarc(0, 0, rArcIn, aEnd, aStart, true);
  arcShape.closePath();
  const arcGeo = new THREE.ExtrudeGeometry(arcShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 48,
  });

  // Top-left satellite disc
  const satShape = new THREE.Shape();
  satShape.absarc(0, 0, rSatOrb, 0, Math.PI * 2, false);
  const satGeo = new THREE.ExtrudeGeometry(satShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 28,
  });

  const buildStablyAIReliefFace = (): { face: THREE.Group; satRing: THREE.Mesh } => {
    const face = new THREE.Group();

    // Central luminous white nucleus + subtle crimson-rose & satin-brass precision telemetry ring recess
    const coreMesh = new THREE.Mesh(coreDiscGeo, stablyWhitePearlMat);
    coreMesh.castShadow = true;
    const coreCollar = new THREE.Mesh(new THREE.TorusGeometry(rCore + 0.022, 0.007, 8, 40), cleanBrass);
    coreCollar.position.z = 0.014;
    const coreGlowRing = new THREE.Mesh(new THREE.TorusGeometry(rCore + 0.045, 0.0055, 8, 40), roseGlow);
    coreGlowRing.position.z = 0.008;

    // Outer broken C-arc + delicate inner titanium vernier inlay track beneath the channel
    const arcMesh = new THREE.Mesh(arcGeo, stablyWhitePearlMat);
    arcMesh.castShadow = true;
    const trackRing = new THREE.Mesh(new THREE.TorusGeometry(rArcIn - 0.024, 0.005, 6, 48), mats.brushedAluminumMat);
    trackRing.position.z = 0.006;

    // Top-left satellite orb + delicate brass gimbal bezel
    const satAng = Math.PI * 0.75; // +135 deg (top-left)
    const sx = Math.cos(satAng) * rSatDist;
    const sy = Math.sin(satAng) * rSatDist;
    const satMesh = new THREE.Mesh(satGeo, stablyWhitePearlMat);
    satMesh.position.set(sx, sy, 0);
    satMesh.castShadow = true;
    const satRing = new THREE.Mesh(new THREE.TorusGeometry(rSatOrb + 0.020, 0.0065, 8, 28), roseLight);
    satRing.position.set(sx, sy, 0.022);

    // 4 machined titanium hex pins tucked neatly into the corners (avoiding top-left satellite area nicely)
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.085), py * (halfCard - 0.085), 0.01);
        face.add(pin);
      }
    }

    face.add(coreMesh, coreCollar, coreGlowRing, arcMesh, trackRing, satMesh, satRing);
    return { face, satRing };
  };

  const frontBuilt = buildStablyAIReliefFace();
  frontBuilt.face.position.z = 0.084;
  const backBuilt = buildStablyAIReliefFace();
  backBuilt.face.position.z = -0.084;
  backBuilt.face.rotation.y = Math.PI;
  chassisGroup.add(frontBuilt.face, backBuilt.face);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Crimson-Rose Fleet Beacon Finial + Twin Brass Volute Scroll Brackets atop North Pole
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.14, 12), cleanBrass);
  crownCap.position.y = 1.78;
  for (const sx of [-1, 1] as const) {
    const voluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.34, 1.70, 0),
      new THREE.Vector3(sx * 0.26, 1.82, 0),
      new THREE.Vector3(sx * 0.16, 1.76, 0),
    ]);
    crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(voluteCurve, 10, 0.022, 8, false), cleanBrass));
  }
  const lanternFinial = buildCagedCrystalLantern(textures, mats, roseLight, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.18;
    innerGear.rotation.z = -t * 0.24;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.52;
    }
    ringA.rotation.z = t * 0.32;
    ringB.rotation.z = -t * 0.40;
    frontBuilt.satRing.rotation.x = Math.sin(t * 1.4) * 0.28;
    frontBuilt.satRing.rotation.y = Math.cos(t * 1.1) * 0.28;
    backBuilt.satRing.rotation.x = Math.sin(t * 1.4) * 0.28;
    backBuilt.satRing.rotation.y = Math.cos(t * 1.1) * 0.28;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `stablyai` (StablyAI / Orca):
 * Stepped octagonal obsidian/brass/crimson-rose dais with 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with Desktop/Mobile/Remote/ForgeCLI telemetry bays,
 * front StablyAI plaque + rear Orca Fleet Preflight diagram, twin gooseneck gallery lamps,
 * crowning 3D Kinetic StablyAI Orbital-Core Astrolabe, and gate-aligned Fingerprint Verification Lectern.
 */
function buildStablyAISovereignMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const softBulbMat = getSoftGalleryBulbMat(textures);
  const roseAccent = getAccentMat(textures, entry.accent, 0.85, 0.24, 0.18);
  const cyanAccent = getAccentMat(textures, '#38bdf8', 0.78, 0.24, 0.18);
  const amberAccent = getAccentMat(textures, '#f59e0b', 0.78, 0.24, 0.18);
  const emeraldAccent = getAccentMat(textures, '#34d399', 0.78, 0.24, 0.18);

  // 1. Stepped Octagonal Obsidian, Champagne-Brass & Crimson-Rose Sanctuary Dais (r <= 2.34m)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.34, 0.20, 8), darkBasalt);
  tier1.position.y = 0.10;
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  const tier1Rim = new THREE.Mesh(new THREE.CylinderGeometry(2.10, 2.18, 0.05, 8), darkBasalt);
  tier1Rim.position.y = 0.22;
  const tier1RimTrim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.018, 8, 8), cleanBrass);
  tier1RimTrim.rotation.x = Math.PI / 2;
  tier1RimTrim.position.y = 0.245;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.76, 0.18, 8), darkBasalt);
  tier2.position.y = 0.32;
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  const tier2Glow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), roseAccent);
  tier2Glow.rotation.x = Math.PI / 2;
  tier2Glow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2Glow, tier3Plate, tier3Rim, tier3Inlay);

  for (let i = 0; i < 8; i++) {
    const aFlat = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.16), cleanBrass);
    gusset.position.set(Math.cos(aFlat) * 1.72, 0.26, Math.sin(aFlat) * 1.72);
    gusset.rotation.y = -aFlat + Math.PI / 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 6), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(aFlat) * 1.94, 0.25, Math.sin(aFlat) * 1.94);

    const aAxis = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.40), cleanBrass);
    spoke.position.set(Math.cos(aAxis) * 1.15, 0.463, Math.sin(aAxis) * 1.15);
    spoke.rotation.y = -aAxis + Math.PI / 2;
    group.add(gusset, bolt, spoke);
  }

  for (let c = 0; c < 4; c++) {
    const ba = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(ba) * 1.94;
    const bz = Math.sin(ba) * 1.94;
    const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.04, 8), cleanBrass);
    bFoot.position.set(bx, 0.22, bz);
    const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.34, 8), darkBasalt);
    bPed.position.set(bx, 0.38, bz);
    const bCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 8, 16), cleanBrass);
    bCollar.rotation.x = Math.PI / 2;
    bCollar.position.set(bx, 0.40, bz);
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.05, 8), cleanBrass);
    bCap.position.set(bx, 0.57, bz);
    const bollardLantern = buildCagedCrystalLantern(
      textures,
      mats,
      c % 2 === 0 ? roseAccent : cyanAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + Desktop/Mobile/Remote/ForgeCLI Cartridge Bays (y = 0.46 .. 2.74m)
  const steleCore = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.98, 0.84), darkBasalt);
  steleCore.position.y = 1.45;
  steleCore.castShadow = true;
  steleCore.receiveShadow = true;
  group.add(steleCore);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.02, 0.16), cleanBrass);
      pilaster.position.set(sx * 0.68, 1.45, sz * 0.42);
      pilaster.castShadow = true;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.88, 0.22), mats.brushedAluminumMat);
      fin.position.set(sx * 0.74, 1.45, sz * 0.44);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), darkBasalt);
      boot.position.set(sx * 0.68, 0.54, sz * 0.42);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.20), cleanBrass);
      cap.position.set(sx * 0.68, 2.40, sz * 0.42);
      group.add(pilaster, fin, boot, cap);
    }

    const louverHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    louverHousing.position.set(sx * 0.72, 1.45, 0);
    const louverFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    louverFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(louverHousing, louverFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const fleetMats = [roseAccent, amberAccent, cyanAccent, emeraldAccent];
    fleetMats.forEach((fMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), fMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main StablyAI Plaque & Rear Orca Fleet Runtime Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const orcaMat = getStablyAIOrcaPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, orcaMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Brass Gooseneck Gallery Lamps
  for (const sz of [-1, 1] as const) {
    for (const lx of [-0.36, 0.36] as const) {
      const wallFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.03, 10), cleanBrass);
      wallFlange.rotation.x = Math.PI / 2;
      wallFlange.position.set(lx, 2.38, sz * 0.40);
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 2.38, sz * 0.39),
        new THREE.Vector3(lx, 2.40, sz * 0.58),
        new THREE.Vector3(lx, 2.26, sz * 0.68),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.018, 8, false), cleanBrass);
      group.add(arm, wallFlange);
    }
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.10), cleanBrass);
    hood.position.set(0, 2.25, sz * 0.68);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8), softBulbMat);
    bulb.rotation.z = Math.PI / 2;
    bulb.position.set(0, 2.225, sz * 0.68);
    for (const capX of [-0.46, 0.46] as const) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.11), cleanBrass);
      endCap.position.set(capX, 2.24, sz * 0.68);
      group.add(endCap);
    }
    group.add(hood, bulb);
    addBeaconLightAnchor(group, 0, 2.04, sz * 0.96, 0xffd28a, 5.2, 0.56);
  }

  // 3. Stepped Capital Entablature & 4-Prong Brass Suspension Cradle (y = 2.44 .. 3.04m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.06), darkBasalt);
  capLower.position.y = 2.51;
  const capLowerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.042, 1.10), cleanBrass);
  capLowerTrim.position.y = 2.46;
  const capMid = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 1.16), darkBasalt);
  capMid.position.y = 2.66;
  capMid.castShadow = true;
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.18, 16), darkBasalt);
  capCrown.position.y = 2.83;
  const capCrownRim = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.79, 0.038, 16), cleanBrass);
  capCrownRim.position.y = 2.905;
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), roseAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

  // 4 Sweeping Brass Cradle Struts rising cleanly into outerRing (R = 1.66m around centerY = 4.66m)
  const centerY = 4.66;
  for (const [cx, cz] of [
    [-0.58, 0.16],
    [0.58, 0.16],
    [-0.58, -0.16],
    [0.58, -0.16],
  ] as Array<[number, number]>) {
    const cradleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 2.86, cz),
      new THREE.Vector3(cx * 1.48, 3.12, cz * 0.55),
      new THREE.Vector3(cx * 1.82, 3.38, 0),
    ]);
    const strut = new THREE.Mesh(new THREE.TubeGeometry(cradleCurve, 12, 0.036, 8, false), cleanBrass);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.10, 10), darkBasalt);
    socket.position.set(cx, 2.88, cz);
    const ringCuff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), cleanBrass);
    ringCuff.position.set(cx * 1.82, 3.38, 0);
    group.add(strut, socket, ringCuff);
  }
  const centerPedestalStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.24, 14), darkBasalt);
  centerPedestalStem.position.y = 2.96;
  const stemCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.07, 14), cleanBrass);
  stemCollar.position.y = 3.04;
  group.add(centerPedestalStem, stemCollar);

  // 4. Crowning Double-Sided 3D Kinetic StablyAI Orbital-Core Astrolabe
  const { crestGroup, onUpdate } = buildStablyAIKineticAstrolabe(textures, mats, entry);
  crestGroup.position.set(0, centerY, 0);
  crestGroup.userData.onEnvironmentUpdate = onUpdate;
  animatedNodes.push(crestGroup);
  group.add(crestGroup);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 2.5, 6.8, 2.5, 3.4));
  root.add(group);

  // Interactive Fingerprint Verification Stone Pillar standing cleanly in front aligned to court gate axis
  const fpPillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.pillarLx,
    entry.lz,
    0.94,
  );
  root.add(fpPillar.group);
  animatedNodes.push(...fpPillar.animatedNodes);
  hitTargets.push(fpPillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * Builds one of the 16 radial Sculpted Organization Logo Monuments + integrated front Fingerprint Stone Pillar
 */
function buildRadialOrgSculptureMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  if (entry.id === 'pycqa') {
    return buildPyCQASovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'mdn') {
    return buildMDNSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'stablyai') {
    return buildStablyAISovereignMonument(textures, mats, entry);
  }

  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const accentMat = getAccentMat(textures, entry.accent, 0.78, 0.25, 0.2);
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);

  // Turned 8-sided stepped basalt & clean satin-brass podium
  const plinthA = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.18, 0.24, 8), darkBasalt);
  plinthA.position.y = 0.12;
  plinthA.castShadow = true;
  plinthA.receiveShadow = true;

  const brassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.08, 8), cleanBrass);
  brassCollar.position.y = 0.28;

  const pedestalShaft = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.72, 0.62), darkBasalt);
  pedestalShaft.position.y = 1.18;
  pedestalShaft.castShadow = true;

  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.82), cleanBrass);
  topCrown.position.y = 2.11;

  // Front crisp plaque board on the pedestal shaft
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.12, 1.12, pMat, cleanBrass, 0, 1.24, 0.34, 0, false, textures);

  // Bespoke animated 3D Brand-Logo Sculpture floating proudly on top of the stone crown
  const crest = buildOrgLogoSculpture(textures, mats, entry);
  crest.position.set(0, 3.05, 0);
  crest.userData.noMerge = true;
  animatedNodes.push(crest);

  // Glowing halo ring beneath crest
  const baseHalo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.025, 8, 28), accentMat);
  baseHalo.rotation.x = Math.PI / 2;
  baseHalo.position.y = 2.22;

  group.add(plinthA, brassCollar, pedestalShaft, topCrown, baseHalo, crest);
  // Scale org-stele monument proudly inside its dedicated 17m x 15m section (stays well within r <= 1.55m)
  group.scale.setScalar(1.26);
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 1.9, 4.1, 1.9, 2.05));
  root.add(group);

  // Interactive Fingerprint Verification Stone Pillar standing cleanly in front aligned to court gate axis
  const fpPillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.pillarLx,
    entry.lz,
    0.94,
  );
  root.add(fpPillar.group);
  animatedNodes.push(...fpPillar.animatedNodes);
  hitTargets.push(fpPillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * Secondary stone gallery walkways connecting all 21 individual sections cleanly across the 188m x 156m sanctuary
 */
function buildSecondaryGalleryPromenades(mats: PortfolioCampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const walkY = 0.106;

  // North-South secondary gallery avenues (at lx = ±35.0 and lx = ±58.5)
  for (const gx of [-35.0, 35.0, -58.5, 58.5]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.022, 148.0),
      mats.sandstoneMat,
    );
    strip.position.set(gx, walkY, 0);
    strip.receiveShadow = true;
    g.add(strip);
  }

  // East-West secondary gallery avenues (at lz = ±30.5 and lz = ±51.5)
  for (const [gz, width] of [
    [-30.5, 3.8],
    [30.5, 3.8],
    [-51.5, 3.4],
    [51.5, 3.4],
  ] as Array<[number, number]>) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(178.0, 0.024, width),
      mats.sandstoneMat,
    );
    strip.position.set(0, walkY + 0.002, gz);
    strip.receiveShadow = true;
    g.add(strip);
  }

  // Outer perimeter internal ring garden walkways (at lx = ±89.5 and lz = ±74.5 inside fence)
  for (const gx of [-89.5, 89.5]) {
    const ringNS = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 150.0), mats.sandstoneMat);
    ringNS.position.set(gx, walkY, 0);
    ringNS.receiveShadow = true;
    g.add(ringNS);
  }

  return g;
}

/**
 * Ornate Fluted Heritage-Tech Portal Obelisk (zero base clipping, fluted brass inlays, banded collars,
 * cantilevered corbel capital, and glazed caged crystal lantern crown).
 */
function buildPortalLanternObelisk(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  accentMat: THREE.Material,
  obeliskH: number,
): THREE.Group {
  const ob = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const dark = getHonedBasaltMat(textures);

  // 1. Wide stepped square-to-octagonal stone & brass plinth (replaces clipping doorway jamb cleanly)
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.88), dark);
  foot.position.y = 0.12;
  foot.castShadow = true;
  foot.receiveShadow = true;
  const footTrim = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.94), cleanBrass);
  footTrim.position.y = 0.26;
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.64, 0.70), dark);
  pedestal.position.y = 0.60;
  pedestal.castShadow = true;
  const pedCap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.085, 0.78), cleanBrass);
  pedCap.position.y = 0.95;
  ob.add(foot, footTrim, pedestal, pedCap);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.62, 0.10), cleanBrass);
    const pa = a + Math.PI / 4;
    pil.position.set(Math.cos(pa) * 0.44, 0.60, Math.sin(pa) * 0.44);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.03), accentMat);
    slit.position.set(Math.cos(a) * 0.355, 0.60, Math.sin(a) * 0.355);
    slit.rotation.y = -a + Math.PI / 2;
    ob.add(pil, slit);
  }

  // 2. Attic base molding + tapered fluted column shaft
  const shaftStartY = 0.99;
  const shaftH = Math.max(2.2, obeliskH - shaftStartY - 0.16);
  const atticBase = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.34, 0.14, 24), cleanBrass);
  atticBase.position.y = shaftStartY + 0.07;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.265, shaftH, 24),
    dark,
  );
  shaft.position.y = shaftStartY + 0.14 + shaftH * 0.5;
  shaft.castShadow = true;
  ob.add(atticBase, shaft);

  // 8 vertical satin-brass inlay flutes + 2 glowing vertical front/back light channels (radial tilt in YXZ order!)
  const midShaftY = shaftStartY + 0.14 + shaftH * 0.5;
  const tiltRad = Math.atan2(0.265 - 0.185, shaftH);
  for (let f = 0; f < 8; f++) {
    const fa = (f / 8) * Math.PI * 2;
    const isLight = f === 2 || f === 6;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, shaftH - 0.06, 0.028),
      isLight ? accentMat : cleanBrass,
    );
    rib.position.set(Math.cos(fa) * 0.229, midShaftY, Math.sin(fa) * 0.229);
    rib.rotation.order = 'YXZ';
    rib.rotation.y = -fa + Math.PI / 2;
    rib.rotation.x = -tiltRad;
    ob.add(rib);
  }

  // 3 decorative horizontal brass banding rings with rivet studs
  for (const frac of [0.28, 0.62, 0.92]) {
    const ry = shaftStartY + 0.14 + shaftH * frac;
    const rr = 0.265 + (0.185 - 0.265) * frac + 0.015;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.02, 8, 24), cleanBrass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    ob.add(ring);
  }

  // 3. Flared architectural capital + 4 diagonal brass corbel brackets + octagonal gallery deck
  const capY = shaftStartY + 0.14 + shaftH;
  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.20, 0.22, 16), dark);
  capital.position.y = capY + 0.11;
  const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.09, 8), cleanBrass);
  galleryDeck.position.y = capY + 0.26;
  ob.add(capital, galleryDeck);

  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.10), cleanBrass);
    corbel.position.set(Math.cos(ca) * 0.26, capY + 0.10, Math.sin(ca) * 0.26);
    corbel.rotation.order = 'YXZ';
    corbel.rotation.y = -ca + Math.PI / 2;
    corbel.rotation.x = 0.42;
    const miniFinial = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 6), cleanBrass);
    miniFinial.position.set(Math.cos(ca) * 0.36, capY + 0.345, Math.sin(ca) * 0.36);
    ob.add(corbel, miniFinial);
  }

  // 4. Ornate Glazed Caged Crystal Lantern Crown
  const lantern = buildCagedCrystalLantern(textures, mats, accentMat, 1.58, true);
  lantern.position.y = capY + 0.305;
  ob.add(lantern);

  return ob;
}

/**
 * Architectural court dividers, stepped accent-trimmed courtyard pads, paneled stone-and-brass parapet walls,
 * bastion corner piers with caged crystal lanterns, fluted portal obelisks, and mitered section nameplates.
 */
function buildIndividualSectionEnclosure(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): THREE.Group {
  const g = new THREE.Group();
  const accentMat = getAccentMat(textures, entry.accent, 0.72, 0.25, 0.22);
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);

  if (entry.kind === 'github-hub') {
    // Octagonal Sovereign Rotunda border ring around central (0,0) GitHub monument
    const rotundaPad = new THREE.Mesh(
      new THREE.CylinderGeometry(10.4, 10.6, 0.04, 16),
      darkBasalt,
    );
    rotundaPad.position.set(0, 0.115, 0);
    rotundaPad.receiveShadow = true;

    const ringBorder = new THREE.Mesh(
      new THREE.TorusGeometry(10.2, 0.09, 10, 48),
      accentMat,
    );
    ringBorder.rotation.x = Math.PI / 2;
    ringBorder.position.set(0, 0.145, 0);
    g.add(rotundaPad, ringBorder);

    // 8 Rotunda bastion corner piers with pilasters & caged crystal lanterns
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * 10.1;
      const pz = Math.sin(a) * 10.1;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.78), darkBasalt);
      foot.position.set(px, 0.20, pz);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.24, 0.62), darkBasalt);
      pier.position.set(px, 0.88, pz);
      pier.castShadow = true;
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.65), accentMat);
      frieze.position.set(px, 1.38, pz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.76), cleanBrass);
      cap.position.set(px, 1.54, pz);
      const lantern = buildCagedCrystalLantern(textures, mats, accentMat, 1.08, true);
      lantern.position.set(px, 1.60, pz);
      g.add(foot, pier, frieze, cap, lantern);
    }
    return g;
  }

  g.position.set(entry.lx, 0.1, entry.lz);
  const hx = entry.courtHalfX;
  const hz = entry.courtHalfZ;
  const isHero = entry.kind !== 'org-stele';
  const doorHalfX = isHero ? 3.6 : 2.8;
  const doorHalfZ = isHero ? 3.2 : 2.6;

  // 1. Stepped individual basalt floor deck + inner accent inlay seam
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(hx * 2, 0.045, hz * 2),
    darkBasalt,
  );
  floorDeck.position.y = 0.022;
  floorDeck.receiveShadow = true;
  g.add(floorDeck);

  const nsTrimW = hx * 2 - 0.18;
  const ewTrimD = hz * 2 - 0.18;
  for (const sz of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(nsTrimW, 0.018, 0.12), accentMat);
    seam.position.set(0, 0.048, sz * (hz - 0.55));
    g.add(seam);
  }
  for (const sx of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, ewTrimD), accentMat);
    seam.position.set(sx * (hx - 0.55), 0.048, 0);
    g.add(seam);
  }

  // 2. Four Corner L-Shaped Paneled Granite, Satin-Brass & Glowing-Frieze Parapet Walls
  const armLenX = hx - doorHalfX;
  const armMidX = (doorHalfX + hx) * 0.5;
  const armLenZ = hz - doorHalfZ;
  const armMidZ = (doorHalfZ + hz) * 0.5;
  const wallH = isHero ? 0.88 : 0.72;
  const portalSideZ = entry.lz > 0 ? -1 : 1;
  const portalZ = portalSideZ * hz;

  const buildDetailedParapetRun = (
    cx: number,
    cz: number,
    len: number,
    alongZ: boolean,
  ) => {
    const run = new THREE.Group();
    run.position.set(cx, 0.02, cz);
    if (alongZ) run.rotation.y = Math.PI / 2;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(len + 0.14, 0.16, 0.52), darkBasalt);
    plinth.position.y = 0.08;
    plinth.receiveShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(len + 0.08, wallH - 0.14, 0.38), darkBasalt);
    body.position.y = 0.16 + (wallH - 0.14) * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;

    // Glowing recessed dado accent band along upper frieze
    const dado = new THREE.Mesh(new THREE.BoxGeometry(len + 0.10, 0.042, 0.41), accentMat);
    dado.position.y = wallH - 0.09;

    // 2-tier stepped chamfered coping cap in clean satin brass
    const lowerCap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.22, 0.055, 0.50), cleanBrass);
    lowerCap.position.y = wallH + 0.028;
    const upperCap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.16, 0.045, 0.40), darkBasalt);
    upperCap.position.y = wallH + 0.078;
    run.add(plinth, body, dado, lowerCap, upperCap);

    // Rhythmic vertical architectural brass pilasters dividing wall into recessed bays
    const bayCount = Math.max(2, Math.floor(len / 1.55));
    for (let b = 1; b < bayCount; b++) {
      const bx = -len * 0.5 + (b / bayCount) * len;
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.085, wallH - 0.14, 0.44), cleanBrass);
      pilaster.position.set(bx, 0.16 + (wallH - 0.14) * 0.5, 0);
      run.add(pilaster);
    }
    g.add(run);
  };

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      buildDetailedParapetRun(sx * armMidX, sz * hz, armLenX, false);
      buildDetailedParapetRun(sx * hx, sz * armMidZ, armLenZ, true);

      // Outer Corner Stone Bastion Pier + Pilasters + Cornice + Caged Crystal Lantern Finial
      const pierFoot = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.20, 0.90), darkBasalt);
      pierFoot.position.set(sx * hx, 0.12, sz * hz);
      const cornerPier = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, wallH + 0.34, 0.74),
        darkBasalt,
      );
      cornerPier.position.set(sx * hx, 0.22 + (wallH + 0.34) * 0.5, sz * hz);
      cornerPier.castShadow = true;

      for (const px of [-1, 1] as const) {
        for (const pz of [-1, 1] as const) {
          const cPil = new THREE.Mesh(new THREE.BoxGeometry(0.11, wallH + 0.32, 0.11), cleanBrass);
          cPil.position.set(sx * hx + px * 0.34, 0.22 + (wallH + 0.32) * 0.5, sz * hz + pz * 0.34);
          g.add(cPil);
        }
      }

      const cornerFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.78), accentMat);
      cornerFrieze.position.set(sx * hx, wallH + 0.44, sz * hz);
      const cornerCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.095, 0.88), cleanBrass);
      cornerCap.position.set(sx * hx, wallH + 0.52, sz * hz);
      const cornerLantern = buildCagedCrystalLantern(textures, mats, accentMat, 1.05, true);
      cornerLantern.position.set(sx * hx, wallH + 0.568, sz * hz);
      g.add(pierFoot, cornerPier, cornerFrieze, cornerCap, cornerLantern);

      // Doorway jamb bollards (skip on front portal side where full Portal Obelisk/Arch post anchors cleanly)
      const isFrontPortalCorner = sz === portalSideZ;
      if (!isFrontPortalCorner) {
        const jambFoot = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 0.66), darkBasalt);
        jambFoot.position.set(sx * doorHalfX, 0.11, sz * hz);
        const jambBody = new THREE.Mesh(new THREE.BoxGeometry(0.50, wallH + 0.16, 0.50), darkBasalt);
        jambBody.position.set(sx * doorHalfX, 0.20 + (wallH + 0.16) * 0.5, sz * hz);
        const jambCap = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.08, 0.60), cleanBrass);
        jambCap.position.set(sx * doorHalfX, wallH + 0.38, sz * hz);
        const jambLantern = buildCagedCrystalLantern(textures, mats, accentMat, 0.78, true);
        jambLantern.position.set(sx * doorHalfX, wallH + 0.42, sz * hz);
        g.add(jambFoot, jambBody, jambCap, jambLantern);
      }
    }
  }

  // 3. Dedicated Front Section Portal
  const bannerMat = getSectionBannerMaterial(textures, entry);

  if (isHero) {
    const obeliskH = 4.65;
    for (const sx of [-1, 1] as const) {
      const obelisk = buildPortalLanternObelisk(textures, mats, accentMat, obeliskH);
      obelisk.position.set(sx * doorHalfX, 0.02, portalZ);
      g.add(obelisk);

      // Illuminated court nameplate resting cleanly on twin fluted brass stanchions over each flanking parapet wing
      const signX = sx * armMidX;
      for (const legOff of [-1.45, 1.45] as const) {
        const legBase = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.06, 12), cleanBrass);
        legBase.position.set(signX + legOff, wallH + 0.13, portalZ);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.66, 12), cleanBrass);
        leg.position.set(signX + legOff, wallH + 0.45, portalZ);
        g.add(legBase, leg);
      }
      addFramedBoardToGroup(
        g,
        4.6,
        1.34,
        bannerMat,
        cleanBrass,
        signX,
        wallH + 1.32,
        portalZ,
        portalSideZ > 0 ? 0 : Math.PI,
        true,
        textures,
      );
      // Overhead gallery light bar crowning each wing signboard
      const signLampBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.055, 0.24), cleanBrass);
      signLampBar.position.set(signX, wallH + 2.08, portalZ);
      g.add(signLampBar);
    }

    const thresholdTrim = new THREE.Mesh(
      new THREE.BoxGeometry(doorHalfX * 2 - 0.3, 0.022, 0.28),
      accentMat,
    );
    thresholdTrim.position.set(0, 0.052, portalZ);
    g.add(thresholdTrim);
  } else {
    const archH = 3.75;
    const spanW = doorHalfX * 2;

    for (const sx of [-1, 1] as const) {
      const obelisk = buildPortalLanternObelisk(textures, mats, accentMat, archH);
      obelisk.position.set(sx * doorHalfX, 0.02, portalZ);
      g.add(obelisk);
    }

    const headerBeam = new THREE.Mesh(
      new THREE.BoxGeometry(spanW + 0.65, 0.26, 0.42),
      darkBasalt,
    );
    headerBeam.position.set(0, archH + 0.08, portalZ);
    headerBeam.castShadow = true;
    const headerTrim = new THREE.Mesh(
      new THREE.BoxGeometry(spanW + 0.72, 0.08, 0.48),
      accentMat,
    );
    headerTrim.position.set(0, archH + 0.24, portalZ);
    g.add(headerBeam, headerTrim);

    addFramedBoardToGroup(
      g,
      4.6,
      1.32,
      bannerMat,
      cleanBrass,
      0,
      archH + 1.32 * 0.5 + 0.34,
      portalZ,
      portalSideZ > 0 ? 0 : Math.PI,
      true,
      textures,
    );
  }

  return g;
}

/**
 * Builds the entire Relocated & Expanded 188m x 156m Open Source Sanctuary:
 * - Central GitHub Sovereign Rotunda & Commit-DAG Constellation
 * - 4 Dedicated Corner Hero Sanctuary Courts (`code-charity`, `locvel`, `NandhaKishorM/laya`, `Meta`)
 * - 16 Individual Upstream Organization Courts + Arch Gateways + Interactive Fingerprint Stone Pillars
 */
export function buildOpenSourceCommonsMonuments(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): OpenSourcePlazaBuilt {
  const group = new THREE.Group();
  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];

  // Interconnecting secondary sandstone gallery avenues across the 188m x 156m park
  group.add(buildSecondaryGalleryPromenades(mats));

  // Individual bordered architectural section courts + gateways for all 21 monuments
  for (const entry of OPEN_SOURCE_MONUMENTS) {
    group.add(buildIndividualSectionEnclosure(textures, mats, entry));
  }

  const hub = OPEN_SOURCE_MONUMENTS_BY_ID['github-hub'];
  if (hub) {
    const built = buildCentralGitHubMonument(textures, mats, hub);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const codeCharity = OPEN_SOURCE_MONUMENTS_BY_ID['code-charity'];
  if (codeCharity) {
    const built = buildCodeCharityMonument(textures, mats, codeCharity);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const locvel = OPEN_SOURCE_MONUMENTS_BY_ID['locvel'];
  if (locvel) {
    const built = buildLocvelMonument(textures, mats, locvel);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const laya = OPEN_SOURCE_MONUMENTS_BY_ID['nandhakishorm'];
  if (laya) {
    const built = buildLayaNeuralRouterMonument(textures, mats, laya);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const meta = OPEN_SOURCE_MONUMENTS_BY_ID['meta'];
  if (meta) {
    const built = buildMetaInfinityMonument(textures, mats, meta);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  for (const entry of OPEN_SOURCE_MONUMENTS) {
    if (entry.kind !== 'org-stele') continue;
    const built = buildRadialOrgSculptureMonument(textures, mats, entry);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  return { group, animatedNodes, hitTargets };
}
