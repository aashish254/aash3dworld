import * as THREE from 'three';
import {
  OPEN_SOURCE_MONUMENTS,
  OPEN_SOURCE_MONUMENTS_BY_ID,
  OPEN_SOURCE_SNAPSHOT,
  OpenSourceMonumentEntry,
} from '../data/openSourceData';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { OPENCLAW_CARD_VECTORS, OPENCLAW_FULL_VECTORS } from './openclawVectors';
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

/**
 * Draws the official Archify 3-Node Architecture Diagram Mark inside a dark obsidian rounded-square badge
 * (Electric Royal Blue #085bff top & bottom-left nodes + seamless left elbow arm, Vibrant Cyan-Teal #0dc2b5
 * bottom-right node + crisp-gapped right elbow arm — matching image__98__b19575e7.png).
 */
function drawArchifyMarkVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  iconSize: number,
): void {
  const S = iconSize;
  const blue = '#085bff';
  const teal = '#0dc2b5';
  const nodeSize = S * 0.305;
  const nodeHalf = nodeSize * 0.5;
  const nodeR = S * 0.068;

  const drawRoundedNode = (nx: number, ny: number, color: string) => {
    const x0 = nx - nodeHalf;
    const y0 = ny - nodeHalf;
    ctx.beginPath();
    ctx.moveTo(x0 + nodeR, y0);
    ctx.lineTo(x0 + nodeSize - nodeR, y0);
    ctx.quadraticCurveTo(x0 + nodeSize, y0, x0 + nodeSize, y0 + nodeR);
    ctx.lineTo(x0 + nodeSize, y0 + nodeSize - nodeR);
    ctx.quadraticCurveTo(x0 + nodeSize, y0 + nodeSize, x0 + nodeSize - nodeR, y0 + nodeSize);
    ctx.lineTo(x0 + nodeR, y0 + nodeSize);
    ctx.quadraticCurveTo(x0, y0 + nodeSize, x0, y0 + nodeSize - nodeR);
    ctx.lineTo(x0, y0 + nodeR);
    ctx.quadraticCurveTo(x0, y0, x0 + nodeR, y0);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = S * 0.095;

  // Left arm (Electric Royal Blue): seamless from top-node underside -> 45-deg diagonal -> rounded elbow -> vertical into bottom-left node
  ctx.strokeStyle = blue;
  ctx.beginPath();
  ctx.moveTo(cx - S * 0.088, cy - S * 0.195);
  ctx.lineTo(cx - S * 0.255, cy - S * 0.028);
  ctx.quadraticCurveTo(cx - S * 0.295, cy + S * 0.012, cx - S * 0.295, cy + S * 0.068);
  ctx.lineTo(cx - S * 0.295, cy + S * 0.205);
  ctx.stroke();

  // Right arm (Vibrant Cyan-Teal): crisp rounded start cap below top-right edge -> 45-deg diagonal -> rounded elbow -> vertical into bottom-right node
  ctx.strokeStyle = teal;
  ctx.beginPath();
  ctx.moveTo(cx + S * 0.172, cy - S * 0.101);
  ctx.lineTo(cx + S * 0.255, cy - S * 0.018);
  ctx.quadraticCurveTo(cx + S * 0.295, cy + S * 0.022, cx + S * 0.295, cy + S * 0.078);
  ctx.lineTo(cx + S * 0.295, cy + S * 0.205);
  ctx.stroke();

  // 3 Rounded Square Nodes
  drawRoundedNode(cx, cy - S * 0.295, blue);
  drawRoundedNode(cx - S * 0.295, cy + S * 0.295, blue);
  drawRoundedNode(cx + S * 0.295, cy + S * 0.295, teal);
  ctx.restore();
}

function drawArchifyLogo2D(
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
  ctx.fillStyle = '#0b0f17';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = Math.max(1.5, size * 0.022);
  ctx.stroke();

  drawArchifyMarkVector2D(ctx, cx, cy, size * 0.78);
  ctx.restore();
}

function drawArchifyLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#0b0f17';
  ctx.fill();
  ctx.strokeStyle = 'rgba(13, 194, 181, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + w * 0.22;
  drawArchifyMarkVector2D(ctx, iconCx, cy, iconSize);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const textX = x0 + w * 0.38;
  const maxTextW = x0 + w - textX - 18;
  fitCenterText(ctx, 'Archify', textX, cy + 2, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.46), '600');
  ctx.restore();
}

/**
 * Draws the official Headroom (`headroomlabs-ai`) Bracket & Stepped-Bar Compression Mark
 * (Vibrant Emerald-Mint #00e599 crisp square `[ ... ]` brackets + wide upper bar & narrower lower bar
 * centered inside a dark charcoal-slate rounded-square badge — matching image_3b5ea472.png).
 */
function drawHeadroomMarkVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  iconSize: number,
): void {
  const S = iconSize;
  const mint = '#00e599';
  const t = S * 0.088;
  const outerX = S * 0.365;
  const innerSpineX = outerX - t;
  const serifTipX = S * 0.140;
  const halfH = S * 0.355;

  ctx.save();
  ctx.fillStyle = mint;

  // Left bracket `[`
  ctx.beginPath();
  ctx.moveTo(cx - serifTipX, cy - halfH);
  ctx.lineTo(cx - outerX, cy - halfH);
  ctx.lineTo(cx - outerX, cy + halfH);
  ctx.lineTo(cx - serifTipX, cy + halfH);
  ctx.lineTo(cx - serifTipX, cy + halfH - t);
  ctx.lineTo(cx - innerSpineX, cy + halfH - t);
  ctx.lineTo(cx - innerSpineX, cy - halfH + t);
  ctx.lineTo(cx - serifTipX, cy - halfH + t);
  ctx.closePath();
  ctx.fill();

  // Right bracket `]`
  ctx.beginPath();
  ctx.moveTo(cx + serifTipX, cy - halfH);
  ctx.lineTo(cx + outerX, cy - halfH);
  ctx.lineTo(cx + outerX, cy + halfH);
  ctx.lineTo(cx + serifTipX, cy + halfH);
  ctx.lineTo(cx + serifTipX, cy + halfH - t);
  ctx.lineTo(cx + innerSpineX, cy + halfH - t);
  ctx.lineTo(cx + innerSpineX, cy - halfH + t);
  ctx.lineTo(cx + serifTipX, cy - halfH + t);
  ctx.closePath();
  ctx.fill();

  // Upper horizontal compression bar (wider)
  const topW = S * 0.456;
  ctx.fillRect(cx - topW * 0.5, cy - S * 0.095 - t * 0.5, topW, t);

  // Lower horizontal compression bar (narrower)
  const botW = S * 0.340;
  ctx.fillRect(cx - botW * 0.5, cy + S * 0.115 - t * 0.5, botW, t);

  ctx.restore();
}

function drawHeadroomLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.125;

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
  ctx.fillStyle = '#23262c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 229, 153, 0.44)';
  ctx.lineWidth = Math.max(1.5, size * 0.024);
  ctx.stroke();

  drawHeadroomMarkVector2D(ctx, cx, cy, size * 0.84);
  ctx.restore();
}

function drawHeadroomLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#14181e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 229, 153, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.72;
  const iconCx = x0 + w * 0.19;
  drawHeadroomLogo2D(ctx, iconCx, cy, iconSize);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const textX = x0 + w * 0.34;
  const maxTextW = x0 + w - textX - 18;
  fitCenterText(ctx, 'Headroom', textX, cy - h * 0.06, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.40), '600');

  ctx.fillStyle = '#00e599';
  fitCenterText(ctx, 'CONTEXT COMPRESSION', textX + 2, cy + h * 0.25, maxTextW - 2, 'monospace', Math.round(h * 0.14), '700');
  ctx.restore();
}

/**
 * Draws the official freeCodeCamp `( 🔥 )` emblem (Pure Brilliant White #ffffff campfire flame
 * flanked by smooth rounded-cap parentheses on deep midnight-indigo #0a0a23 — matching image_f7ceec3e.png).
 */
function drawFreeCodeCampMarkVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  iconSize: number,
): void {
  const S = iconSize;
  ctx.save();

  // Left & Right smooth rounded-cap parentheses `( ... )`
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, S * 0.044);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(cx - 0.220 * S, cy - 0.235 * S);
  ctx.quadraticCurveTo(cx - 0.425 * S, cy, cx - 0.220 * S, cy + 0.235 * S);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + 0.220 * S, cy - 0.235 * S);
  ctx.quadraticCurveTo(cx + 0.425 * S, cy, cx + 0.220 * S, cy + 0.235 * S);
  ctx.stroke();

  // Iconic freeCodeCamp campfire flame silhouette (2D Y-down transform of exact Bezier contour)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 0.026 * S, cy - 0.308 * S);
  ctx.bezierCurveTo(cx - 0.048 * S, cy - 0.205 * S, cx - 0.184 * S, cy - 0.085 * S, cx - 0.174 * S, cy + 0.045 * S);
  ctx.bezierCurveTo(cx - 0.166 * S, cy + 0.158 * S, cx - 0.118 * S, cy + 0.224 * S, cx - 0.068 * S, cy + 0.260 * S);
  ctx.bezierCurveTo(cx - 0.072 * S, cy + 0.202 * S, cx - 0.036 * S, cy + 0.162 * S, cx - 0.004 * S, cy + 0.162 * S);
  ctx.bezierCurveTo(cx + 0.032 * S, cy + 0.162 * S, cx + 0.064 * S, cy + 0.202 * S, cx + 0.056 * S, cy + 0.260 * S);
  ctx.bezierCurveTo(cx + 0.125 * S, cy + 0.224 * S, cx + 0.186 * S, cy + 0.145 * S, cx + 0.184 * S, cy + 0.035 * S);
  ctx.bezierCurveTo(cx + 0.182 * S, cy - 0.025 * S, cx + 0.146 * S, cy - 0.062 * S, cx + 0.105 * S, cy - 0.082 * S);
  ctx.bezierCurveTo(cx + 0.084 * S, cy - 0.024 * S, cx + 0.055 * S, cy + 0.018 * S, cx + 0.032 * S, cy + 0.012 * S);
  ctx.bezierCurveTo(cx + 0.012 * S, cy + 0.005 * S, cx + 0.042 * S, cy - 0.048 * S, cx + 0.058 * S, cy - 0.112 * S);
  ctx.bezierCurveTo(cx + 0.075 * S, cy - 0.185 * S, cx + 0.022 * S, cy - 0.255 * S, cx - 0.026 * S, cy - 0.308 * S);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFreeCodeCampLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.125;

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
  ctx.fillStyle = '#0a0a23';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.lineWidth = Math.max(1.5, size * 0.024);
  ctx.stroke();

  drawFreeCodeCampMarkVector2D(ctx, cx, cy, size * 0.88);
  ctx.restore();
}

function drawFreeCodeCampLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#0a0a23';
  ctx.fill();
  ctx.strokeStyle = 'rgba(238, 242, 255, 0.52)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawFreeCodeCampLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 16;
  const maxTextW = x0 + w - textX - 18;

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitCenterText(ctx, 'freeCodeCamp', textX, cy - h * 0.08, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.30), '700');

  ctx.fillStyle = '#c7d2fe';
  fitCenterText(ctx, 'OPEN SOURCE CURRICULUM', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.13), '700');
  ctx.restore();
}

/**
 * Draws the crisp jet-black bitten Apple silhouette + detached tilted leaf (`image_250ddfce.png`)
 * centered inside a `S x S` bounding square using smooth cubic Beziers (no sharp V-notch).
 */
function drawAppleMarkVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number,
  fill = '#0b0d12',
): void {
  ctx.save();
  ctx.fillStyle = fill;

  // Main bitten Apple body (2D Canvas Y-down -> negate Y-up silhouette coords)
  ctx.beginPath();
  ctx.moveTo(cx, cy + 0.330 * S);
  // Left bottom & lower flank
  ctx.bezierCurveTo(
    cx - 0.085 * S, cy + 0.375 * S,
    cx - 0.175 * S, cy + 0.380 * S,
    cx - 0.245 * S, cy + 0.265 * S,
  );
  // Left curved outer flank & shoulder
  ctx.bezierCurveTo(
    cx - 0.340 * S, cy + 0.110 * S,
    cx - 0.365 * S, cy - 0.105 * S,
    cx - 0.245 * S, cy - 0.205 * S,
  );
  // Smooth curved top saddle dip
  ctx.bezierCurveTo(
    cx - 0.165 * S, cy - 0.270 * S,
    cx - 0.070 * S, cy - 0.245 * S,
    cx, cy - 0.215 * S,
  );
  // Right top lobe approaching bite
  ctx.bezierCurveTo(
    cx + 0.072 * S, cy - 0.245 * S,
    cx + 0.175 * S, cy - 0.275 * S,
    cx + 0.272 * S, cy - 0.168 * S,
  );
  // Iconic circular bite arc on right flank
  ctx.bezierCurveTo(
    cx + 0.158 * S, cy - 0.112 * S,
    cx + 0.155 * S, cy + 0.068 * S,
    cx + 0.295 * S, cy + 0.132 * S,
  );
  // Right lower hip & bottom lobe back to center dip
  ctx.bezierCurveTo(
    cx + 0.255 * S, cy + 0.245 * S,
    cx + 0.178 * S, cy + 0.375 * S,
    cx + 0.095 * S, cy + 0.370 * S,
  );
  ctx.bezierCurveTo(
    cx + 0.048 * S, cy + 0.365 * S,
    cx + 0.025 * S, cy + 0.330 * S,
    cx, cy + 0.330 * S,
  );
  ctx.closePath();
  ctx.fill();

  // Detached tilted leaf cleanly above top saddle
  ctx.beginPath();
  ctx.moveTo(cx - 0.008 * S, cy - 0.252 * S);
  ctx.bezierCurveTo(
    cx - 0.022 * S, cy - 0.352 * S,
    cx + 0.055 * S, cy - 0.432 * S,
    cx + 0.165 * S, cy - 0.445 * S,
  );
  ctx.bezierCurveTo(
    cx + 0.180 * S, cy - 0.345 * S,
    cx + 0.105 * S, cy - 0.262 * S,
    cx - 0.008 * S, cy - 0.252 * S,
  );
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Official Apple white rounded-square tile badge matching image_250ddfce.png.
 */
function drawAppleLogo2D(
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
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();

  drawAppleMarkVector2D(ctx, cx, cy + size * 0.02, size * 0.84, '#0b0d12');
  ctx.restore();
}

function drawAppleLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#0c1018';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawAppleLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 18;
  const maxTextW = x0 + w - textX - 18;

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitCenterText(ctx, 'Apple Open Source', textX, cy - h * 0.09, maxTextW, 'system-ui, -apple-system, "SF Pro Display", "Segoe UI", sans-serif', Math.round(h * 0.30), '700');

  ctx.fillStyle = '#cbd5e1';
  fitCenterText(ctx, 'SWIFT-COLLECTIONS · PKL', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.13), '700');
  ctx.restore();
}

/**
 * Draws the vivid cobalt-blue 6-pointed sharp OpenWorker star (`image_b979696b.png`)
 * with horizontal left/right needle tips and tight inner waist radius.
 */
function drawOpenWorkerStarVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  fill = '#0068ec',
): void {
  const rInner = R * 0.255;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = i % 2 === 0 ? R : rInner;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/**
 * Official OpenWorker white rounded-square badge featuring the cobalt-blue 6-pointed star (`image_b979696b.png`).
 */
function drawOpenWorkerLogo2D(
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
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();

  drawOpenWorkerStarVector2D(ctx, cx, cy, size * 0.41, '#0068ec');
  ctx.restore();
}

function drawOpenWorkerLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#071224';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawOpenWorkerLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 18;
  const maxTextW = x0 + w - textX - 18;

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitCenterText(ctx, 'OpenWorker', textX, cy - h * 0.09, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.30), '700');

  ctx.fillStyle = '#60a5fa';
  fitCenterText(ctx, 'ANDREWYNG · AGENT TOOLING', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.13), '700');
  ctx.restore();
}

/**
 * Draws the radiant crystalline ice-cyan 4-sided MemPalace Crystal Pyramid + glowing apex light spire (`image_ed4bbddd.png`).
 */
function drawMemPalacePrismVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number,
): void {
  ctx.save();

  // Subtle icy-cyan radial aura behind crystal core
  const aura = ctx.createRadialGradient(cx, cy + 0.04 * S, 0.02 * S, cx, cy + 0.04 * S, 0.48 * S);
  aura.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
  aura.addColorStop(0.45, 'rgba(56, 189, 248, 0.18)');
  aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy + 0.04 * S, 0.48 * S, 0, Math.PI * 2);
  ctx.fill();

  const apexX = cx;
  const apexY = cy - 0.17 * S;
  const leftX = cx - 0.34 * S;
  const leftY = cy + 0.24 * S;
  const rightX = cx + 0.34 * S;
  const rightY = cy + 0.24 * S;
  const frontX = cx;
  const frontY = cy + 0.33 * S;
  const backX = cx;
  const backY = cy + 0.17 * S;

  // Vertical cyan-white apex light spire
  const beamGrad = ctx.createLinearGradient(apexX, apexY, apexX, cy - 0.48 * S);
  beamGrad.addColorStop(0, 'rgba(224, 242, 254, 0.98)');
  beamGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.55)');
  beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(apexX - 0.026 * S, apexY + 0.02 * S);
  ctx.lineTo(apexX, cy - 0.48 * S);
  ctx.lineTo(apexX + 0.026 * S, apexY + 0.02 * S);
  ctx.closePath();
  ctx.fill();

  // Translucent left & right crystal pyramid faces
  const leftGrad = ctx.createLinearGradient(leftX, leftY, apexX, apexY);
  leftGrad.addColorStop(0, 'rgba(14, 116, 144, 0.42)');
  leftGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.68)');
  leftGrad.addColorStop(1, 'rgba(224, 242, 254, 0.88)');
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.lineTo(leftX, leftY);
  ctx.lineTo(frontX, frontY);
  ctx.closePath();
  ctx.fill();

  const rightGrad = ctx.createLinearGradient(rightX, rightY, apexX, apexY);
  rightGrad.addColorStop(0, 'rgba(12, 74, 110, 0.52)');
  rightGrad.addColorStop(0.55, 'rgba(2, 132, 199, 0.65)');
  rightGrad.addColorStop(1, 'rgba(186, 230, 253, 0.85)');
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.lineTo(frontX, frontY);
  ctx.lineTo(rightX, rightY);
  ctx.closePath();
  ctx.fill();

  // Subtle internal square lattice plane inside the crystal
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.lineWidth = Math.max(1.2, S * 0.015);
  ctx.beginPath();
  ctx.moveTo(cx - 0.19 * S, cy + 0.14 * S);
  ctx.lineTo(cx, cy + 0.09 * S);
  ctx.lineTo(cx + 0.19 * S, cy + 0.14 * S);
  ctx.lineTo(cx, cy + 0.21 * S);
  ctx.closePath();
  ctx.stroke();

  // Glowing crystal slant ridges & square plinth edge
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = Math.max(1.5, S * 0.02);
  ctx.beginPath();
  ctx.moveTo(leftX, leftY);
  ctx.lineTo(apexX, apexY);
  ctx.lineTo(rightX, rightY);
  ctx.moveTo(apexX, apexY);
  ctx.lineTo(frontX, frontY);
  ctx.moveTo(leftX, leftY);
  ctx.lineTo(frontX, frontY);
  ctx.lineTo(rightX, rightY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
  ctx.lineWidth = Math.max(1, S * 0.012);
  ctx.beginPath();
  ctx.moveTo(leftX, leftY);
  ctx.lineTo(backX, backY);
  ctx.lineTo(rightX, rightY);
  ctx.moveTo(apexX, apexY);
  ctx.lineTo(backX, backY);
  ctx.stroke();

  // Brilliant inner white-cyan core star
  const coreY = cy + 0.10 * S;
  const coreGrad = ctx.createRadialGradient(cx, coreY, 0, cx, coreY, 0.15 * S);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.35, 'rgba(125, 211, 252, 0.92)');
  coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, coreY, 0.15 * S, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Official MemPalace dark obsidian rounded-square badge featuring the radiant Crystal Pyramid (`image_ed4bbddd.png`).
 */
function drawMemPalaceLogo2D(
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
  ctx.fillStyle = '#090d14';
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.60)';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();

  drawMemPalacePrismVector2D(ctx, cx, cy + size * 0.04, size * 0.88);
  ctx.restore();
}

function drawMemPalaceLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#090d18';
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawMemPalaceLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 18;
  const maxTextW = x0 + w - textX - 18;

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitCenterText(ctx, 'MemPalace', textX, cy - h * 0.09, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.30), '700');

  ctx.fillStyle = '#7dd3fc';
  fitCenterText(ctx, 'AI MEMORY · KNOWLEDGE GRAPH', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.13), '700');
  ctx.restore();
}

/**
 * Draws the official Microsoft 4-pane 2x2 square grid (`image_518751bb.png`):
 * Top-Left: #f25022 (Orange-Red), Top-Right: #7fba00 (Leaf Green),
 * Bottom-Left: #00a4ef (Azure Blue), Bottom-Right: #ffb900 (Amber Yellow).
 */
function drawMicrosoftGridVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number,
): void {
  const gap = S * 0.08;
  const pane = (S - gap) * 0.5;
  ctx.save();
  ctx.fillStyle = '#f25022';
  ctx.fillRect(cx - gap * 0.5 - pane, cy - gap * 0.5 - pane, pane, pane);
  ctx.fillStyle = '#7fba00';
  ctx.fillRect(cx + gap * 0.5, cy - gap * 0.5 - pane, pane, pane);
  ctx.fillStyle = '#00a4ef';
  ctx.fillRect(cx - gap * 0.5 - pane, cy + gap * 0.5, pane, pane);
  ctx.fillStyle = '#ffb900';
  ctx.fillRect(cx + gap * 0.5, cy + gap * 0.5, pane, pane);
  ctx.restore();
}

/**
 * Official Microsoft light-porcelain (#f3f3f3) rounded-square badge featuring the 4-pane grid (`image_518751bb.png`).
 */
function drawMicrosoftLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.12;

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
  ctx.fillStyle = '#f3f3f3';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 164, 239, 0.58)';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();

  drawMicrosoftGridVector2D(ctx, cx, cy, size * 0.78);
  ctx.restore();
}

function drawMicrosoftLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#09121e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.62)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawMicrosoftLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 18;
  const maxTextW = x0 + w - textX - 18;

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitCenterText(ctx, 'Microsoft', textX, cy - h * 0.09, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.30), '700');

  ctx.fillStyle = '#38bdf8';
  fitCenterText(ctx, 'AI · ML · AGENTS · WEB CURRICULA', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.125), '700');
  ctx.restore();
}

/**
 * Draws the official Odysseus-Dev 2-tone terracotta sailboat & rounded ocean wave crest (`image_0b40d477.png`):
 * - Tall coral-terracotta (#e16b6d) left mainsail
 * - Shaded burgundy-terracotta (#9c4648) right foresail
 * - Smooth rounded-cap coral-terracotta (#e16b6d) ocean wave sweeping underneath
 */
function drawOdysseusSailVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number,
): void {
  ctx.save();

  // 1. Bright Coral-Terracotta Left Mainsail
  ctx.fillStyle = '#e16b6d';
  ctx.beginPath();
  ctx.moveTo(cx + 0.08 * S, cy - 0.39 * S);
  ctx.lineTo(cx - 0.32 * S, cy + 0.12 * S);
  ctx.lineTo(cx + 0.08 * S, cy + 0.12 * S);
  ctx.closePath();
  ctx.fill();

  // 2. Shaded Deep Burgundy-Terracotta Right Foresail
  ctx.fillStyle = '#9c4648';
  ctx.beginPath();
  ctx.moveTo(cx + 0.08 * S, cy - 0.20 * S);
  ctx.lineTo(cx + 0.38 * S, cy + 0.12 * S);
  ctx.lineTo(cx + 0.08 * S, cy + 0.12 * S);
  ctx.closePath();
  ctx.fill();

  // 3. Smooth Rounded-Cap Coral-Terracotta Ocean Wave Swoosh
  ctx.strokeStyle = '#e16b6d';
  ctx.lineWidth = Math.max(3, 0.092 * S);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 0.42 * S, cy + 0.22 * S);
  ctx.bezierCurveTo(
    cx - 0.26 * S,
    cy + 0.11 * S,
    cx - 0.09 * S,
    cy + 0.21 * S,
    cx + 0.14 * S,
    cy + 0.275 * S,
  );
  ctx.bezierCurveTo(
    cx + 0.28 * S,
    cy + 0.305 * S,
    cx + 0.37 * S,
    cy + 0.24 * S,
    cx + 0.44 * S,
    cy + 0.195 * S,
  );
  ctx.stroke();

  ctx.restore();
}

/**
 * Official Odysseus dark-obsidian rounded-square emblem featuring the coral-terracotta sailboat (`image_0b40d477.png`).
 */
function drawOdysseusLogo2D(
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
  ctx.fillStyle = '#0d1117';
  ctx.fill();
  ctx.strokeStyle = 'rgba(225, 107, 109, 0.65)';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();

  drawOdysseusSailVector2D(ctx, cx, cy + size * 0.03, size * 0.86);
  ctx.restore();
}

function drawOdysseusLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#140c10';
  ctx.fill();
  ctx.strokeStyle = 'rgba(225, 107, 109, 0.68)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawOdysseusLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 18;
  const maxTextW = x0 + w - textX - 18;

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitCenterText(ctx, 'odysseus-dev', textX, cy - h * 0.09, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.28), '700');

  ctx.fillStyle = '#fca5a5';
  fitCenterText(ctx, 'SELF-HOSTED AI WORKSPACE · 96.4k ★', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.125), '700');
  ctx.restore();
}

/**
 * Draws the official StellarCanary Canary + Tapered Planetary Orbit + Concave 4-Point Star + Checkmark emblem (`image_bfdc57ef.png`).
 */
function drawStellarCanaryEmblemVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number,
): void {
  ctx.save();

  // 1. Subtle golden-amber nebula glow behind the canary on cosmic slate
  const glow = ctx.createRadialGradient(cx + 0.02 * S, cy, 0.03 * S, cx + 0.02 * S, cy, 0.46 * S);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.30)');
  glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.09)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 0.46 * S, 0, Math.PI * 2);
  ctx.fill();

  // 2. White outer planetary horizon dome arc (upper sweeping dome stopping cleanly behind crown + subtle bottom arc)
  const domeCx = cx - 0.025 * S;
  const domeCy = cy + 0.015 * S;
  const domeR = 0.345 * S;
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = Math.max(1.8, 0.022 * S);
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Canvas Y-down: PI*0.96 (just above 9 o'clock gap) sweeping clockwise across top (1.5*PI) to 1.78*PI (behind crown)
  ctx.arc(domeCx, domeCy, domeR, Math.PI * 0.96, Math.PI * 1.78, false);
  ctx.stroke();

  ctx.beginPath();
  // Subtle bottom horizon arc tucked between tail and checkmark badge
  ctx.arc(domeCx, domeCy, domeR, Math.PI * 0.47, Math.PI * 0.61, false);
  ctx.stroke();

  // 3. Tapered comet-swoosh planetary orbit wings (`rot = -0.41 rad` in canvas Y-down)
  const drawTaperedOrbitCrescent = (aStart: number, aEnd: number, maxHalfW: number, tipHalfW: number) => {
    const segs = 32;
    const rot = -0.41;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const ocx = cx + 0.015 * S;
    const ocy = cy + 0.04 * S;
    const rx = 0.445 * S;
    const ry = 0.118 * S;
    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = aStart + t * (aEnd - aStart);
      const halfW = tipHalfW + (maxHalfW - tipHalfW) * Math.pow(Math.sin(t * Math.PI), 0.78);
      const ex = Math.cos(a) * rx;
      const ey = Math.sin(a) * ry;
      // Local outward normal along ellipse
      const nxRaw = Math.cos(a) / rx;
      const nyRaw = Math.sin(a) / ry;
      const nLen = Math.hypot(nxRaw, nyRaw) || 1;
      const nx = nxRaw / nLen;
      const ny = nyRaw / nLen;
      const ox = ex + nx * halfW;
      const oy = ey + ny * halfW;
      const ix = ex - nx * halfW;
      const iy = ey - ny * halfW;
      outerPts.push([ocx + ox * cosR - oy * sinR, ocy + ox * sinR + oy * cosR]);
      innerPts.push([ocx + ix * cosR - iy * sinR, ocy + ix * sinR + iy * cosR]);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(outerPts[0][0], outerPts[0][1]);
    for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i][0], outerPts[i][1]);
    for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i][0], innerPts[i][1]);
    ctx.closePath();
    ctx.fill();
  };
  // Left sweeping wing (behind bird's back around left apsis and curving under toward tail)
  drawTaperedOrbitCrescent(Math.PI * 0.62, Math.PI * 1.48, 0.020 * S, 0.002 * S);
  // Right crescent wing (curving cleanly behind cheek/throat out to right tip and tapering near breast)
  drawTaperedOrbitCrescent(-Math.PI * 0.34, Math.PI * 0.34, 0.020 * S, 0.002 * S);

  // 4. Concave 4-pointed white starburst (`✦`) in upper-left sky
  const sx = cx - 0.195 * S;
  const sy = cy - 0.135 * S;
  const rOuter = 0.088 * S;
  const rCtrl = 0.020 * S;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sx, sy - rOuter);
  ctx.quadraticCurveTo(sx + rCtrl, sy - rCtrl, sx + rOuter, sy);
  ctx.quadraticCurveTo(sx + rCtrl, sy + rCtrl, sx, sy + rOuter);
  ctx.quadraticCurveTo(sx - rCtrl, sy + rCtrl, sx - rOuter, sy);
  ctx.quadraticCurveTo(sx - rCtrl, sy - rCtrl, sx, sy - rOuter);
  ctx.closePath();
  ctx.fill();

  // 5. High-detail Golden Canary silhouette with carved folded wing & curved beak (`#ffb800` / `#fbbf24`)
  ctx.fillStyle = '#ffb800';
  ctx.beginPath();
  ctx.moveTo(cx - 0.218 * S, cy + 0.192 * S); // pointed folded wingtip above tail
  ctx.bezierCurveTo(cx - 0.165 * S, cy + 0.075 * S, cx - 0.090 * S, cy - 0.045 * S, cx - 0.025 * S, cy - 0.135 * S); // wing back to nape
  ctx.bezierCurveTo(cx + 0.030 * S, cy - 0.228 * S, cx + 0.138 * S, cy - 0.242 * S, cx + 0.195 * S, cy - 0.172 * S); // rounded crown to forehead
  ctx.quadraticCurveTo(cx + 0.245 * S, cy - 0.164 * S, cx + 0.282 * S, cy - 0.140 * S); // curved upper beak tip
  ctx.quadraticCurveTo(cx + 0.240 * S, cy - 0.118 * S, cx + 0.202 * S, cy - 0.112 * S); // lower beak chin
  ctx.bezierCurveTo(cx + 0.218 * S, cy - 0.015 * S, cx + 0.180 * S, cy + 0.115 * S, cx + 0.060 * S, cy + 0.195 * S); // breast & upper belly
  ctx.bezierCurveTo(cx - 0.015 * S, cy + 0.238 * S, cx - 0.095 * S, cy + 0.242 * S, cx - 0.135 * S, cy + 0.245 * S); // lower belly to tail
  ctx.quadraticCurveTo(cx - 0.178 * S, cy + 0.282 * S, cx - 0.208 * S, cy + 0.312 * S); // under-tail curve
  ctx.lineTo(cx - 0.258 * S, cy + 0.312 * S); // tail tip
  ctx.quadraticCurveTo(cx - 0.205 * S, cy + 0.255 * S, cx - 0.165 * S, cy + 0.215 * S); // upper tail to wing cutout
  // Carved dark wing-fold cutout channel separating folded wing from body/tail
  ctx.bezierCurveTo(cx - 0.075 * S, cy + 0.155 * S, cx + 0.015 * S, cy + 0.085 * S, cx + 0.068 * S, cy - 0.008 * S);
  ctx.bezierCurveTo(cx + 0.078 * S, cy - 0.028 * S, cx + 0.056 * S, cy - 0.042 * S, cx + 0.042 * S, cy - 0.022 * S);
  ctx.bezierCurveTo(cx - 0.022 * S, cy + 0.065 * S, cx - 0.105 * S, cy + 0.145 * S, cx - 0.218 * S, cy + 0.192 * S);
  ctx.closePath();
  ctx.fill();

  // Dark eye dot
  ctx.fillStyle = '#141820';
  ctx.beginPath();
  ctx.arc(cx + 0.135 * S, cy - 0.155 * S, Math.max(1.5, 0.023 * S), 0, Math.PI * 2);
  ctx.fill();

  // 6. Lower-right verification checkmark badge (`✓`) with dark slate halo separation buffer
  const bx = cx + 0.140 * S;
  const by = cy + 0.162 * S;
  const br = 0.116 * S;
  ctx.fillStyle = '#141820';
  ctx.beginPath();
  ctx.arc(bx, by, br + 0.020 * S, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.8, 0.022 * S);
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, 0.026 * S);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 0.052 * S, by + 0.004 * S);
  ctx.lineTo(bx - 0.014 * S, by + 0.042 * S);
  ctx.lineTo(bx + 0.056 * S, by - 0.038 * S);
  ctx.stroke();

  ctx.restore();
}

/**
 * Official StellarCanary dark-cosmic-slate rounded-square badge (`image_3a496ab1.png`).
 */
function drawStellarCanaryLogo2D(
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
  const bg = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.72);
  bg.addColorStop(0, '#1e2534');
  bg.addColorStop(1, '#10141c');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();

  drawStellarCanaryEmblemVector2D(ctx, cx, cy, size * 0.90);
  ctx.restore();
}

function drawStellarCanaryLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#141820';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawStellarCanaryLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 16;
  const maxTextW = x0 + w - textX - 16;

  // Two-tone STELLAR (white) + CANARY (canary gold) lockup matching image_3a496ab1.png
  ctx.font = `800 ${Math.round(h * 0.25)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const stellarW = ctx.measureText('STELLAR').width;
  const canaryW = ctx.measureText('CANARY').width;
  const scale = Math.min(1, maxTextW / Math.max(1, stellarW + canaryW));
  const fontSize = Math.max(12, Math.floor(h * 0.25 * scale));
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const fittedStellarW = ctx.measureText('STELLAR').width;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('STELLAR', textX, cy - h * 0.09);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('CANARY', textX + fittedStellarW, cy - h * 0.09);

  ctx.fillStyle = '#94a3b8';
  fitCenterText(ctx, 'PROTOCOL COMPATIBILITY CHECKER', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.115), '700');
  ctx.restore();
}

/**
 * Draws the official public-apis 3x5 Identicon pixel glyph (`#6bc1d8` on `#f2f2f2`) matching image_dde4192d.png.
 */
function drawPublicApisIdenticonVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number,
): void {
  ctx.save();
  const u = 0.155 * S; // 3u wide x 5u tall centered inside tile
  const r = (gx: number, gy: number, gw: number, gh: number) => {
    ctx.fillRect(cx + gx * u, cy + gy * u, gw * u, gh * u);
  };
  ctx.fillStyle = '#6bc1d8';
  // Row 0: top center cube
  r(-0.5, -2.5, 1, 1);
  // Row 1-2: U-arch (left column, right column, full mid bar)
  r(-1.5, -1.5, 1, 1);
  r(0.5, -1.5, 1, 1);
  r(-1.5, -0.5, 3, 1);
  // Row 4: bottom horizon bar
  r(-1.5, 1.5, 3, 1);
  ctx.restore();
}

/**
 * Official public-apis porcelain off-white (`#f2f2f2`) rounded-square Identicon card (`image_dde4192d.png`).
 */
function drawPublicApisLogo2D(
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
  const bg = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.72);
  bg.addColorStop(0, '#f7f8f9');
  bg.addColorStop(1, '#eaecef');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1.5, size * 0.028);
  ctx.stroke();

  drawPublicApisIdenticonVector2D(ctx, cx, cy, size * 0.94);
  ctx.restore();
}

function drawPublicApisLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#0a1622';
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 194, 218, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawPublicApisLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 16;
  const maxTextW = x0 + w - textX - 16;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitCenterText(ctx, 'public-apis', textX + 1, cy - h * 0.10, maxTextW - 2, 'Georgia, serif', Math.round(h * 0.28), '700');

  ctx.fillStyle = '#6bc1d8';
  fitCenterText(ctx, '504.7k ★ · COLLECTIVE FREE APIS', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.118), '700');
  ctx.restore();
}

/**
 * Draws the exact 1:1 carbon-copy OpenClaw grinning crimson lobster mascot & comic-inked claw (`image_b8919c33.png`).
 * Mapped across `[cx - 0.5*S .. cx + 0.5*S]` x `[cy - 0.5*S .. cy + 0.5*S]`.
 */
function drawOpenClawMascotVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number,
): void {
  const x0 = cx - S * 0.5;
  const y0 = cy - S * 0.5;

  const traceRing = (pts: ReadonlyArray<readonly [number, number]>) => {
    if (pts.length < 3) return;
    ctx.moveTo(x0 + pts[0][0] * S, y0 + pts[0][1] * S);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(x0 + pts[i][0] * S, y0 + pts[i][1] * S);
    }
    ctx.closePath();
  };

  ctx.save();
  // Layer 1: Crisp Sticker-White outer silhouette halo
  ctx.fillStyle = '#ffffff';
  for (const poly of OPENCLAW_FULL_VECTORS.whiteOuter) {
    ctx.beginPath();
    traceRing(poly);
    ctx.fill();
  }

  // Layer 2: Solid Comic Jet-Black ink underlayer
  ctx.fillStyle = '#08080a';
  for (const poly of OPENCLAW_FULL_VECTORS.blackBase) {
    ctx.beginPath();
    traceRing(poly);
    ctx.fill();
  }

  // Layer 3: Official Scarlet Crimson (#f70515) shell plates with carved ink holes
  ctx.fillStyle = '#f70515';
  for (const plate of OPENCLAW_FULL_VECTORS.crimsonPlates) {
    ctx.beginPath();
    traceRing(plate.outer);
    for (const hole of plate.holes) {
      traceRing(hole);
    }
    ctx.fill('evenodd');
  }

  // Layer 4: Crisp pure-white comic specular highlights & eye sparkle
  ctx.fillStyle = '#ffffff';
  for (const poly of OPENCLAW_FULL_VECTORS.whiteInner) {
    ctx.beginPath();
    traceRing(poly);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Official OpenClaw crimson-red rounded-square mascot badge (`image_b8919c33.png`).
 */
function drawOpenClawLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.085;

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

  ctx.fillStyle = '#f70515';
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawOpenClawMascotVector2D(ctx, cx, cy, size);
  ctx.restore();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();
  ctx.restore();
}

function drawOpenClawLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#1b0709';
  ctx.fill();
  ctx.strokeStyle = 'rgba(239, 29, 36, 0.84)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.68;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawOpenClawLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 16;
  const maxTextW = x0 + w - textX - 16;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitCenterText(ctx, 'OpenClaw', textX + 1, cy - h * 0.10, maxTextW - 2, 'Georgia, serif', Math.round(h * 0.28), '700');

  ctx.fillStyle = '#f87171';
  fitCenterText(ctx, '396.1k ★ · ANY OS · ANY PLATFORM', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.115), '700');
  ctx.restore();
}

/**
 * Custom Creative Emblem for `bureado · chuckwondo`:
 * "Sentinel Vault & CovJSON Geodesic Orrery" — Armored cobalt-brass security escutcheon shield,
 * glowing geodesic latitude-longitude sphere core, vault shackle crown, and assertion checkmark.
 */
function drawBureadoChuckwondoLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.12;

  ctx.save();
  // Dark midnight-cobalt rounded tile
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

  const bg = ctx.createRadialGradient(cx, cy - size * 0.08, size * 0.04, cx, cy, size * 0.72);
  bg.addColorStop(0, '#102447');
  bg.addColorStop(0.65, '#091428');
  bg.addColorStop(1, '#040914');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = Math.max(1.5, size * 0.028);
  ctx.stroke();

  // Clip inner telemetry grid
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = Math.max(0.75, size * 0.008);
  const step = size * 0.18;
  for (let gx = x0 + step; gx < x0 + size; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, y0);
    ctx.lineTo(gx, y0 + size);
    ctx.stroke();
  }
  for (let gy = y0 + step; gy < y0 + size; gy += step) {
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x0 + size, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Outer brass orbital meridian ring
  ctx.strokeStyle = '#d8aa52';
  ctx.lineWidth = Math.max(1.2, size * 0.022);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  // Armored Hexagonal Vault Escutcheon Shield
  const rSh = size * 0.31;
  ctx.beginPath();
  ctx.moveTo(cx, cy - rSh * 1.04);
  ctx.lineTo(cx + rSh * 0.94, cy - rSh * 0.56);
  ctx.lineTo(cx + rSh * 0.88, cy + rSh * 0.36);
  ctx.lineTo(cx, cy + rSh * 1.06);
  ctx.lineTo(cx - rSh * 0.88, cy + rSh * 0.36);
  ctx.lineTo(cx - rSh * 0.94, cy - rSh * 0.56);
  ctx.closePath();
  const shGrad = ctx.createLinearGradient(cx, cy - rSh, cx, cy + rSh);
  shGrad.addColorStop(0, '#1e3a6e');
  shGrad.addColorStop(1, '#0b1830');
  ctx.fillStyle = shGrad;
  ctx.fill();
  ctx.strokeStyle = '#d8aa52';
  ctx.lineWidth = Math.max(1.4, size * 0.026);
  ctx.stroke();

  // Inner Arctic-Cyan Shield Border
  const rIn = rSh * 0.82;
  ctx.beginPath();
  ctx.moveTo(cx, cy - rIn * 1.04);
  ctx.lineTo(cx + rIn * 0.94, cy - rIn * 0.56);
  ctx.lineTo(cx + rIn * 0.88, cy + rIn * 0.36);
  ctx.lineTo(cx, cy + rIn * 1.06);
  ctx.lineTo(cx - rIn * 0.88, cy + rIn * 0.36);
  ctx.lineTo(cx - rIn * 0.94, cy - rIn * 0.56);
  ctx.closePath();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = Math.max(1.0, size * 0.015);
  ctx.stroke();

  // Geodesic CovJSON Sphere Core in Center
  const globeR = size * 0.145;
  const globeGrad = ctx.createRadialGradient(cx - globeR * 0.25, cy - globeR * 0.25, globeR * 0.1, cx, cy, globeR);
  globeGrad.addColorStop(0, '#bae6fd');
  globeGrad.addColorStop(0.55, '#38bdf8');
  globeGrad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = globeGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, globeR, 0, Math.PI * 2);
  ctx.fill();

  // Geodesic meridian & tilted orbit arcs
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = Math.max(0.9, size * 0.012);
  ctx.beginPath();
  ctx.ellipse(cx, cy, globeR * 0.48, globeR, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, globeR * 1.38, globeR * 0.42, -0.35, 0, Math.PI * 2);
  ctx.strokeStyle = '#22d3ee';
  ctx.stroke();

  // Padlock Vault Shackle crowning shield top
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(1.4, size * 0.025);
  ctx.beginPath();
  ctx.arc(cx, cy - rSh * 0.78, size * 0.075, Math.PI, 0, false);
  ctx.stroke();

  // Crisp Checkmark Assertion below globe
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.08, cy + size * 0.185);
  ctx.lineTo(cx - size * 0.015, cy + size * 0.245);
  ctx.lineTo(cx + size * 0.095, cy + size * 0.135);
  ctx.stroke();

  // 4 Gold Cardinal Schema Nodes
  ctx.fillStyle = '#fbbf24';
  for (const [nx, ny] of [
    [cx + size * 0.39, cy],
    [cx - size * 0.39, cy],
    [cx, cy - size * 0.39],
    [cx, cy + size * 0.39],
  ]) {
    ctx.beginPath();
    ctx.arc(nx, ny, Math.max(1.4, size * 0.024), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBureadoChuckwondoLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#091529';
  ctx.fill();
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.82)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.72;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawBureadoChuckwondoLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 14;
  const maxTextW = x0 + w - textX - 14;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitCenterText(ctx, 'bureado · chuckwondo', textX + 1, cy - h * 0.12, maxTextW - 2, 'Georgia, serif', Math.round(h * 0.24), '700');

  ctx.fillStyle = '#38bdf8';
  fitCenterText(ctx, 'AGENTVAULT SECURITY · COVJSON MSGSPEC', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.112), '700');
  ctx.restore();
}

function drawLayaLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#09131f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 130, 246, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.72;
  const iconCx = x0 + 20 + iconSize * 0.5;
  ctx.fillStyle = '#0c1218';
  ctx.beginPath();
  ctx.arc(iconCx, cy, iconSize * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  drawLayaSpiralLogo2D(ctx, iconCx, cy, iconSize * 0.34);

  const textX = iconCx + iconSize * 0.5 + 14;
  const maxTextW = x0 + w - textX - 14;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitCenterText(ctx, 'Laya · NandhaKishorM', textX + 1, cy - h * 0.12, maxTextW - 2, 'Georgia, serif', Math.round(h * 0.24), '700');

  ctx.fillStyle = '#60a5fa';
  fitCenterText(ctx, '36.3k ★ · SYSTEM 1 ENGINE · 323 PRs', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.112), '700');
  ctx.restore();
}

interface MetaBezierSeg3D {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  z0: number;
  z1: number;
}

/**
 * C1-continuous 8-segment cubic-Bezier centerline matching the official asymmetrical Meta Mobius loop:
 * narrower upper arches, broader sweeping lower lobes, and top-left->bottom-right strand crossing in front (`z > 0`)
 * over the bottom-left->top-right strand (`z < 0`).
 */
const META_LOGO_BEZIER_SEGMENTS: readonly MetaBezierSeg3D[] = [
  // Seg 0: Center crossover (back) -> Top-Right Peak
  { p0: [0.0, 0.0], p1: [0.11, 0.20], p2: [0.24, 0.42], p3: [0.44, 0.42], z0: -0.56, z1: 0.0 },
  // Seg 1: Top-Right Peak -> Right Outer Belly
  { p0: [0.44, 0.42], p1: [0.64, 0.42], p2: [0.84, 0.12], p3: [0.84, -0.14], z0: 0.0, z1: 0.0 },
  // Seg 2: Right Outer Belly -> Bottom-Right Cheek
  { p0: [0.84, -0.14], p1: [0.84, -0.34], p2: [0.68, -0.45], p3: [0.48, -0.45], z0: 0.0, z1: 0.0 },
  // Seg 3: Bottom-Right Cheek -> Center crossover (front)
  { p0: [0.48, -0.45], p1: [0.26, -0.45], p2: [0.11, -0.20], p3: [0.0, 0.0], z0: 0.0, z1: 0.56 },
  // Seg 4: Center crossover (front) -> Top-Left Peak
  { p0: [0.0, 0.0], p1: [-0.11, 0.20], p2: [-0.24, 0.42], p3: [-0.44, 0.42], z0: 0.56, z1: 0.0 },
  // Seg 5: Top-Left Peak -> Left Outer Belly
  { p0: [-0.44, 0.42], p1: [-0.64, 0.42], p2: [-0.84, 0.12], p3: [-0.84, -0.14], z0: 0.0, z1: 0.0 },
  // Seg 6: Left Outer Belly -> Bottom-Left Cheek
  { p0: [-0.84, -0.14], p1: [-0.84, -0.34], p2: [-0.68, -0.45], p3: [-0.48, -0.45], z0: 0.0, z1: 0.0 },
  // Seg 7: Bottom-Left Cheek -> Center crossover (back)
  { p0: [-0.48, -0.45], p1: [-0.26, -0.45], p2: [-0.11, -0.20], p3: [0.0, 0.0], z0: 0.0, z1: -0.56 },
];

function evalCubicBezier1D(a: number, b: number, c: number, d: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * mt * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t * t * t * d;
}

function sampleMetaLogoCenterline3D(
  radiusX: number,
  radiusY: number,
  zAmp: number,
  samplesPerSeg = 14,
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let s = 0; s < META_LOGO_BEZIER_SEGMENTS.length; s++) {
    const seg = META_LOGO_BEZIER_SEGMENTS[s];
    for (let i = 0; i < samplesPerSeg; i++) {
      const t = i / samplesPerSeg;
      const x = evalCubicBezier1D(seg.p0[0], seg.p1[0], seg.p2[0], seg.p3[0], t) * radiusX;
      const y = evalCubicBezier1D(seg.p0[1], seg.p1[1], seg.p2[1], seg.p3[1], t) * radiusY;
      const z = (seg.z0 + (seg.z1 - seg.z0) * (0.5 - 0.5 * Math.cos(t * Math.PI))) * zAmp;
      pts.push(new THREE.Vector3(x, y, z));
    }
  }
  return pts;
}

/**
 * Official Meta Mobius Infinity Emblem (`meta`) — Crisp Porcelain-White Rounded-Square Tile
 * framing the asymmetrical layered Meta Blue (`#0046ba` -> `#0064e0` -> `#0082fb` -> `#189cff`) Mobius loop.
 */
function drawMetaLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.18;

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

  const tileGrad = ctx.createLinearGradient(x0, y0, x0 + size, y0 + size);
  tileGrad.addColorStop(0, '#ffffff');
  tileGrad.addColorStop(1, '#eef4fb');
  ctx.fillStyle = tileGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 100, 224, 0.34)';
  ctx.lineWidth = Math.max(1.5, size * 0.025);
  ctx.stroke();

  const rx = size * 0.405;
  const ry = size * 0.435;
  const to2D = (p: [number, number]): [number, number] => [cx + p[0] * rx, cy - p[1] * ry];
  const traceSegments = (indices: number[]) => {
    ctx.beginPath();
    indices.forEach((segIdx, k) => {
      const seg = META_LOGO_BEZIER_SEGMENTS[segIdx];
      const [sx, sy] = to2D(seg.p0);
      const [c1x, c1y] = to2D(seg.p1);
      const [c2x, c2y] = to2D(seg.p2);
      const [ex, ey] = to2D(seg.p3);
      if (k === 0) ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    });
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: Under-crossing Mobius strand (Bottom-Left -> Center -> Top-Right)
  const underGrad = ctx.createLinearGradient(cx - rx * 0.5, cy + ry * 0.4, cx + rx * 0.6, cy - ry * 0.4);
  underGrad.addColorStop(0, '#0056d2');
  underGrad.addColorStop(0.5, '#0042ad');
  underGrad.addColorStop(1, '#006be6');
  traceSegments([6, 7, 0, 1]);
  ctx.strokeStyle = underGrad;
  ctx.lineWidth = Math.max(2.6, size * 0.108);
  ctx.stroke();

  // Crossover shadow cast onto the under-strand at the center crossing
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.145, 0, Math.PI * 2);
  ctx.clip();
  traceSegments([3, 4]);
  ctx.strokeStyle = 'rgba(0, 24, 78, 0.42)';
  ctx.lineWidth = Math.max(4, size * 0.165);
  ctx.stroke();
  ctx.restore();

  // Pass 2: Front-crossing Mobius strand (Right Loop -> Center Front -> Top-Left -> Left Outer Belly)
  const frontGrad = ctx.createLinearGradient(cx - rx * 0.85, cy - ry * 0.35, cx + rx * 0.85, cy + ry * 0.35);
  frontGrad.addColorStop(0, '#0073f0');
  frontGrad.addColorStop(0.45, '#0082fb');
  frontGrad.addColorStop(0.8, '#1696ff');
  frontGrad.addColorStop(1, '#0064e0');
  traceSegments([1, 2, 3, 4, 5, 6]);
  ctx.strokeStyle = frontGrad;
  ctx.lineWidth = Math.max(2.6, size * 0.108);
  ctx.stroke();

  // Crisp subtle specular ribbon crest highlight on the front crossing
  traceSegments([3, 4]);
  ctx.strokeStyle = 'rgba(191, 227, 255, 0.38)';
  ctx.lineWidth = Math.max(1, size * 0.024);
  ctx.stroke();

  ctx.restore();
}

function drawMetaLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#07142b';
  ctx.fill();
  ctx.strokeStyle = '#0082fb';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  const iconSize = h * 0.74;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawMetaLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 14;
  const maxTextW = x0 + w - textX - 14;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitCenterText(ctx, 'Meta Open Source', textX + 1, cy - h * 0.12, maxTextW - 2, 'Georgia, serif', Math.round(h * 0.25), '700');

  ctx.fillStyle = '#60b5ff';
  fitCenterText(ctx, '90.9k ★ · ASTRYX · LEXICAL · PROPHET', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.112), '700');
  ctx.restore();
}

/**
 * Computes normalized (u, v) -> (x, y) coordinates tilted 45 degrees matching the official PaperclipAI mark (`image_d6a9d7b3.png`).
 * Track pitches are exact integer/half-integer multiples of `d`: v = -1.5d, -0.5d, +0.5d, +1.5d;
 * u_bot = -1.25d, u_top = +1.75d, stroke radius = 0.24d.
 */
function paperclipUvToCanvas2D(
  cx: number,
  cy: number,
  u: number,
  v: number,
): [number, number] {
  return [cx + (u + v) * Math.SQRT1_2, cy - (u - v) * Math.SQRT1_2];
}

function samplePaperclipCenterlineUV(d: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const uBot = -1.25 * d;
  const uTop = 1.75 * d;

  // 1. Inner leg from open tip (uTop, -0.5d) down-left to (uBot, -0.5d)
  pts.push([uTop, -0.5 * d], [uBot, -0.5 * d]);

  // 2. Inner bottom-left 180-deg semicircle centered at (uBot, 0), r = 0.5d (v from -0.5d -> -u -> +0.5d)
  for (let i = 1; i <= 18; i++) {
    const th = (i / 18) * Math.PI; // 0 .. pi
    pts.push([uBot - Math.sin(th) * 0.5 * d, -Math.cos(th) * 0.5 * d]);
  }

  // 3. Middle leg up-right to (uTop, +0.5d)
  pts.push([uTop, 0.5 * d]);

  // 4. Top-right 180-deg semicircle centered at (uTop, -0.5d), r = 1.0d (v from +0.5d -> +u -> -1.5d)
  for (let i = 1; i <= 22; i++) {
    const th = (i / 22) * Math.PI;
    pts.push([uTop + Math.sin(th) * 1.0 * d, -0.5 * d + Math.cos(th) * 1.0 * d]);
  }

  // 5. Outer top-left leg down-left to (uBot, -1.5d)
  pts.push([uBot, -1.5 * d]);

  // 6. Outer bottom-left 180-deg semicircle centered at (uBot, 0), r = 1.5d (v from -1.5d -> -u -> +1.5d)
  for (let i = 1; i <= 26; i++) {
    const th = (i / 26) * Math.PI;
    pts.push([uBot - Math.sin(th) * 1.5 * d, -Math.cos(th) * 1.5 * d]);
  }

  // 7. Outer bottom-right open leg up-right to (uTop, +1.5d)
  pts.push([uTop, 1.5 * d]);
  return pts;
}

function drawPaperclipMarkVector2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  strokeColor = '#e4e4e7',
): void {
  const d = size * 0.145;
  const pts = samplePaperclipCenterlineUV(d);
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = d * 0.48;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([u, v], idx) => {
    const [x, y] = paperclipUvToCanvas2D(cx, cy, u, v);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawPaperclipLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const cr = size * 0.16;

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
  ctx.fillStyle = '#18181b';
  ctx.fill();
  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = Math.max(1.5, size * 0.025);
  ctx.stroke();

  drawPaperclipMarkVector2D(ctx, cx, cy, size * 0.88, '#e4e4e7');
  ctx.restore();
}

function drawPaperclipLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  ctx.fillStyle = '#18181b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(228, 228, 231, 0.52)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.72;
  const iconCx = x0 + 20 + iconSize * 0.5;
  drawPaperclipLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 16;
  const maxTextW = x0 + w - textX - 16;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitCenterText(ctx, 'PaperclipAI', textX, cy - h * 0.10, maxTextW, 'system-ui, -apple-system, "Segoe UI", sans-serif', Math.round(h * 0.34), '700');

  ctx.fillStyle = '#d4d4d8';
  fitCenterText(ctx, '121.6k ★ · WORKPLACE AGENTS', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.125), '700');
  ctx.restore();
}

function drawLocvelLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const half = size * 0.5;
  const x0 = cx - half;
  const y0 = cy - half;
  const cr = size * 0.19;

  ctx.save();
  // Deep abyssal ocean-teal badge matching image_5f231282.png backdrop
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
  const bg = ctx.createRadialGradient(cx - size * 0.12, cy - size * 0.15, size * 0.05, cx, cy, size * 0.72);
  bg.addColorStop(0, '#072a36');
  bg.addColorStop(0.6, '#041821');
  bg.addColorStop(1, '#020c12');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = '#18c4d4';
  ctx.lineWidth = Math.max(1.5, size * 0.026);
  ctx.stroke();

  const u = size * 0.36;
  const px = (nx: number) => cx + nx * u;
  const py = (ny: number) => cy - ny * u;

  // 1. Open Beveled Shield Rim (hollow interior, angled top bar + sweeping pointed bottom)
  ctx.beginPath();
  ctx.moveTo(px(-0.04), py(1.07));
  ctx.lineTo(px(-0.98), py(0.80));
  ctx.lineTo(px(-0.96), py(-0.06));
  ctx.quadraticCurveTo(px(-0.84), py(-0.68), px(0.0), py(-1.18));
  ctx.quadraticCurveTo(px(0.54), py(-0.88), px(0.76), py(-0.48));
  ctx.lineTo(px(0.64), py(-0.39));
  ctx.quadraticCurveTo(px(0.44), py(-0.76), px(0.0), py(-1.02));
  ctx.quadraticCurveTo(px(-0.68), py(-0.60), px(-0.82), py(-0.05));
  ctx.lineTo(px(-0.83), py(0.69));
  ctx.lineTo(px(-0.10), py(0.93));
  ctx.closePath();

  const shieldGrad = ctx.createLinearGradient(px(-0.6), py(1.1), px(0.4), py(-1.18));
  shieldGrad.addColorStop(0, '#8df8fb');
  shieldGrad.addColorStop(0.38, '#19becf');
  shieldGrad.addColorStop(1, '#074e5e');
  ctx.fillStyle = shieldGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(195, 252, 255, 0.72)';
  ctx.lineWidth = Math.max(1, size * 0.015);
  ctx.stroke();

  // 2. Glossy Beveled Center 'L' Monogram
  ctx.beginPath();
  ctx.moveTo(px(-0.49), py(0.71));
  ctx.lineTo(px(-0.18), py(0.71));
  ctx.lineTo(px(-0.18), py(-0.27));
  ctx.lineTo(px(0.47), py(-0.27));
  ctx.lineTo(px(0.47), py(-0.54));
  ctx.lineTo(px(-0.49), py(-0.54));
  ctx.closePath();

  const lGrad = ctx.createLinearGradient(px(-0.35), py(0.72), px(0.15), py(-0.55));
  lGrad.addColorStop(0, '#8bf8fb');
  lGrad.addColorStop(0.42, '#17b0c2');
  lGrad.addColorStop(1, '#075262');
  ctx.fillStyle = lGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 250, 255, 0.78)';
  ctx.lineWidth = Math.max(1, size * 0.014);
  ctx.stroke();

  // 3. Lower-Right Secondary Leaf Wing Lobe (deep teal behind main mantle)
  ctx.beginPath();
  ctx.moveTo(px(0.56), py(-0.12));
  ctx.quadraticCurveTo(px(0.94), py(-0.30), px(1.02), py(-0.65));
  ctx.quadraticCurveTo(px(0.94), py(-0.78), px(0.86), py(-0.88));
  ctx.quadraticCurveTo(px(0.68), py(-0.52), px(0.46), py(-0.30));
  ctx.closePath();
  ctx.fillStyle = '#085364';
  ctx.fill();

  // 4. Primary Sweeping Ocean-Teal Leaf / Privacy-Veil Wing
  ctx.beginPath();
  ctx.moveTo(px(-0.04), py(1.18));
  ctx.bezierCurveTo(px(0.32), py(1.14), px(0.62), py(0.92), px(0.96), py(0.78));
  ctx.bezierCurveTo(px(1.02), py(0.46), px(0.92), py(0.18), px(0.96), py(-0.10));
  ctx.bezierCurveTo(px(1.02), py(-0.34), px(0.98), py(-0.56), px(0.86), py(-0.91));
  ctx.bezierCurveTo(px(0.74), py(-0.58), px(0.52), py(-0.36), px(0.24), py(-0.12));
  ctx.bezierCurveTo(px(-0.02), py(0.12), px(-0.04), py(0.68), px(-0.04), py(1.18));
  ctx.closePath();

  const leafGrad = ctx.createLinearGradient(px(0.05), py(1.15), px(0.95), py(-0.88));
  leafGrad.addColorStop(0, '#85f8fa');
  leafGrad.addColorStop(0.35, '#19b6c7');
  leafGrad.addColorStop(0.75, '#0b7082');
  leafGrad.addColorStop(1, '#064554');
  ctx.fillStyle = leafGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 250, 255, 0.65)';
  ctx.lineWidth = Math.max(0.9, size * 0.012);
  ctx.stroke();

  // Leaf sculptural upper-right ridge crease highlights
  ctx.beginPath();
  ctx.moveTo(px(0.05), py(1.08));
  ctx.quadraticCurveTo(px(0.42), py(0.72), px(0.84), py(0.42));
  ctx.strokeStyle = 'rgba(195, 252, 255, 0.58)';
  ctx.lineWidth = Math.max(1.1, size * 0.016);
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(px(0.08), py(0.95));
  ctx.quadraticCurveTo(px(0.35), py(0.48), px(0.74), py(0.14));
  ctx.strokeStyle = 'rgba(140, 245, 252, 0.44)';
  ctx.lineWidth = Math.max(0.9, size * 0.012);
  ctx.stroke();

  // 5. Signature Warm Molten Amber-Orange Inner Leaf Vein
  ctx.beginPath();
  ctx.moveTo(px(0.34), py(0.06));
  ctx.quadraticCurveTo(px(0.66), py(-0.22), px(0.98), py(-0.62));
  ctx.quadraticCurveTo(px(0.90), py(-0.60), px(0.58), py(-0.28));
  ctx.quadraticCurveTo(px(0.42), py(-0.10), px(0.34), py(0.06));
  ctx.closePath();
  const veinGrad = ctx.createLinearGradient(px(0.34), py(0.06), px(0.98), py(-0.62));
  veinGrad.addColorStop(0, '#fbbf24');
  veinGrad.addColorStop(0.55, '#f97316');
  veinGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = veinGrad;
  ctx.fill();

  ctx.restore();
}

function drawLocvelLockupBanner2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void {
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cr = Math.min(20, h * 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + cr, y0);
  ctx.lineTo(x0 + w - cr, y0);
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr);
  ctx.lineTo(x0 + w, y0 + h - cr);
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h);
  ctx.lineTo(x0 + cr, y0 + h);
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr);
  ctx.lineTo(x0, y0 + cr);
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0);
  ctx.closePath();
  const bg = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
  bg.addColorStop(0, '#06202a');
  bg.addColorStop(1, '#031016');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 196, 212, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const iconSize = h * 0.78;
  const iconCx = x0 + 18 + iconSize * 0.5;
  drawLocvelLogo2D(ctx, iconCx, cy, iconSize);

  const textX = iconCx + iconSize * 0.5 + 16;
  const maxTextW = x0 + w - textX - 14;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitCenterText(ctx, 'Locvel', textX, cy - h * 0.11, maxTextW, 'Georgia, serif', Math.round(h * 0.36), 'bold');

  ctx.fillStyle = '#fbbf24';
  fitCenterText(ctx, 'PRIVACY-FIRST · LOCAL-FIRST', textX + 1, cy + h * 0.22, maxTextW - 2, 'monospace', Math.round(h * 0.125), 'bold');
  ctx.restore();
}

function getOrgPlaqueMaterial(
  textures: ProceduralTextureSet,
  entry: OpenSourceMonumentEntry,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-org-monument-plaque-${entry.id}-v5`, () => {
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
    } else if (entry.id === 'tt-a1i') {
      // Official horizontal Archify lockup banner matching image__98__b19575e7.png
      drawArchifyLockupBanner2D(ctx, 256, 118, 396, 124);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0dc2b5';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · LAYOUT SOLVER', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'tt-a1i / archify', 256, 282, 440, 'Georgia, serif', 42, 'bold');
      ctx.fillStyle = '#38bdf8';
      fitCenterText(ctx, '1 Merged PR · PR #591 · 2 Commits', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'Clear Float Rounding at Solver Exact Node Minimum', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#0dc2b5';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'headroom') {
      // Official Headroom lockup banner matching image_3b5ea472.png
      drawHeadroomLockupBanner2D(ctx, 256, 118, 396, 124);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00e599';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · CONTEXT ENGINE', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'headroomlabs-ai', 256, 282, 440, 'Georgia, serif', 42, 'bold');
      ctx.fillStyle = '#6ee7b7';
      fitCenterText(ctx, '1 Merged PR · PR #3821 · 82.0k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'Price Actual Savings Tile (No Fabricated $0.00)', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#00e599';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'freecodecamp') {
      // Official freeCodeCamp midnight-navy (#0a0a23) & crisp white plaque matching image_f7ceec3e.png
      drawRoundedPanel(ctx, 512, 512, '#121542', '#07081c', '#eef2ff');
      drawFreeCodeCampLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c7d2fe';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · CURRICULUM', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'freeCodeCamp', 256, 282, 440, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#e0e7ff';
      fitCenterText(ctx, '8 Merged PRs · 8 Commits · 460.2k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'Curriculum Challenge Hints & Assertion Alignment', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'apple') {
      // Bespoke Cupertino Titanium/Platinum exhibition plaque with official white Apple badge
      drawRoundedPanel(ctx, 512, 512, '#10151f', '#05070c', '#e2e8f0');
      drawAppleLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · 2 REPOS', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'apple', 256, 282, 440, 'Georgia, serif', 46, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, '9 Merged PRs · 10 Commits · 16.2k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#94a3b8';
      fitCenterText(ctx, 'swift-collections (7) · pkl (2) · Boundary Safety', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'openworker') {
      // Bespoke OpenWorker cobalt-star & teal exhibition plaque matching image_b979696b.png
      drawRoundedPanel(ctx, 512, 512, '#0c182d', '#040a14', entry.accent);
      drawOpenWorkerLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · PYTHON', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'andrewyng / openworker', 256, 282, 440, 'Georgia, serif', 40, 'bold');
      ctx.fillStyle = '#2dd4bf';
      fitCenterText(ctx, '1 Merged PR · PR #677 · 23.5k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'openai_compat_effort Unlisted Model Guard', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#14b8a6';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'mempalace') {
      // Bespoke MemPalace crystal pyramid & indigo-cyan exhibition plaque matching image_ed4bbddd.png
      drawRoundedPanel(ctx, 512, 512, '#0b1224', '#040710', entry.accent);
      drawMemPalaceLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · PYTHON', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'MemPalace', 256, 282, 440, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#a5b4fc';
      fitCenterText(ctx, '1 Merged PR · PR #2605 · 60.9k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'Deduplicate Closed-Interval add_triple Replays', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#7dd3fc';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'microsoft') {
      // Bespoke Microsoft 4-pane porcelain & azure exhibition plaque matching image_518751bb.png
      drawRoundedPanel(ctx, 512, 512, '#0a1626', '#040912', entry.accent);
      drawMicrosoftLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · 5 REPOS', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'microsoft', 256, 282, 440, 'Georgia, serif', 46, 'bold');
      ctx.fillStyle = '#22d3ee';
      fitCenterText(ctx, '9 Merged PRs · 11 Commits · 470.4k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, 'GenAI · ML · AI Agents · AI · Web-Dev', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#22d3ee';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'odysseus') {
      // Bespoke Odysseus coral-terracotta sailboat & ocean-wave exhibition plaque matching image_0b40d477.png
      drawRoundedPanel(ctx, 512, 512, '#170c10', '#080406', entry.accent);
      drawOdysseusLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · PYTHON', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'odysseus-dev', 256, 282, 440, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#e16b6d';
      fitCenterText(ctx, '3 Merged PRs · 3 Commits · 96.4k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'Fail-Closed File-Write & Memory ID Guards', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#e16b6d';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'stellarcanary') {
      // Bespoke StellarCanary cosmic-slate & canary-gold exhibition plaque matching image_3a496ab1.png
      drawRoundedPanel(ctx, 512, 512, '#141820', '#090b10', entry.accent);
      drawStellarCanaryLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · PYTHON', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'StellarCanary', 256, 282, 440, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#fbbf24';
      fitCenterText(ctx, '1 Merged PR · PR #90 · Fixtures', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'Recursive Fixture Discovery in Nested Dirs', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#fbbf24';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'public-apis') {
      // Bespoke public-apis porcelain-cyan Identicon exhibition plaque matching image_dde4192d.png
      drawRoundedPanel(ctx, 512, 512, '#0a1622', '#040a12', entry.accent);
      drawPublicApisLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#a5f3fc';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · PYTHON', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'public-apis', 256, 282, 440, 'Georgia, serif', 46, 'bold');
      ctx.fillStyle = '#6bc1d8';
      fitCenterText(ctx, '5 Merged PRs · 5 Commits · 504.7k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'Dead API Pruning · Table Repair · Auth/HTTPS', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#5cc2da';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'openclaw') {
      // Bespoke OpenClaw crimson-red comic lobster mascot exhibition plaque matching image_b8919c33.png
      drawRoundedPanel(ctx, 512, 512, '#1c0709', '#090203', entry.accent);
      drawOpenClawLockupBanner2D(ctx, 256, 118, 412, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · TYPESCRIPT', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'openclaw', 256, 282, 440, 'Georgia, serif', 46, 'bold');
      ctx.fillStyle = '#ef4444';
      fitCenterText(ctx, '1 Merged PR · PR #158523 · 396.1k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'Inline-Code Tool Text Preserves Edge Spaces', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#ef1d24';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'bureado-chuckwondo') {
      // Bespoke Sentinel Vault & CovJSON Geodesic exhibition plaque for bureado & chuckwondo
      drawRoundedPanel(ctx, 512, 512, '#091428', '#040914', entry.accent);
      drawBureadoChuckwondoLockupBanner2D(ctx, 256, 118, 424, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      fitCenterText(ctx, 'UPSTREAM INDIVIDUALS · 2 REPOSITORIES', 256, 224, 440, 'monospace', 17, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'bureado · chuckwondo', 256, 282, 440, 'Georgia, serif', 42, 'bold');
      ctx.fillStyle = '#22d3ee';
      fitCenterText(ctx, '2 Merged PRs · PR #44 & PR #248', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'AgentVault Isolation · CovJSON Assertions', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#60a5fa';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'nandhakishorm') {
      drawRoundedPanel(ctx, 512, 512, '#09131f', '#040911', entry.accent);
      drawLayaLockupBanner2D(ctx, 256, 118, 424, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#60a5fa';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · 2 REPOS · 533 COMMITS', 256, 224, 440, 'monospace', 16, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'NandhaKishorM / laya', 256, 282, 440, 'Georgia, serif', 40, 'bold');
      ctx.fillStyle = '#34d399';
      fitCenterText(ctx, '323 Merged PRs · laya (322) · vegaml (1)', 256, 336, 440, 'monospace', 19, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'System 1 Decisions · laya-ts · MCP · Router', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#60a5fa';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'meta') {
      drawRoundedPanel(ctx, 512, 512, '#081730', '#040b18', '#0082fb');
      drawMetaLockupBanner2D(ctx, 256, 118, 424, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#60b5ff';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · 4 REPOSITORIES', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'Meta', 256, 282, 440, 'Georgia, serif', 46, 'bold');
      ctx.fillStyle = '#38bdf8';
      fitCenterText(ctx, '18 Merged PRs · 19 Commits · 90.9k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, 'astryx (13) · lexical (3) · jscodeshift · prophet', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#60b5ff';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'paperclipai') {
      drawRoundedPanel(ctx, 512, 512, '#18181b', '#09090b', '#e4e4e7');
      drawPaperclipLockupBanner2D(ctx, 256, 118, 424, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d4d4d8';
      fitCenterText(ctx, 'UPSTREAM OPEN SOURCE · TYPESCRIPT', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'paperclipai', 256, 282, 440, 'Georgia, serif', 46, 'bold');
      ctx.fillStyle = '#f4f4f5';
      fitCenterText(ctx, '1 Merged PR · PR #14067 · 121.6k ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#a1a1aa';
      fitCenterText(ctx, 'paperclip · Reassignment Expiry Reason', 256, 382, 438, 'sans-serif', 18, 'normal');
      ctx.fillStyle = '#e4e4e7';
      fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PR ]', 256, 456, 440, 'monospace', 18, 'bold');
    } else if (entry.id === 'locvel') {
      drawRoundedPanel(ctx, 512, 512, '#041a22', '#020b10', '#18c4d4');
      drawLocvelLockupBanner2D(ctx, 256, 118, 424, 122);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#18c4d4';
      fitCenterText(ctx, 'JOINED ORG · ADMIN · EST. 2026-11-15', 256, 224, 440, 'monospace', 18, 'bold');
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, 'Locvel (`locvel`)', 256, 282, 440, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#fbbf24';
      fitCenterText(ctx, '7 Merged PRs · 34 Commits · 153 ★', 256, 336, 440, 'monospace', 20, 'bold');
      ctx.fillStyle = '#bae6fd';
      fitCenterText(ctx, 'locvel/voite (4) · locvel/.github (3)', 256, 382, 438, 'sans-serif', 19, 'normal');
      ctx.fillStyle = '#18c4d4';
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
  return getCachedMaterial(textures, `oss-section-banner-${entry.id}-v5`, () => {
    const [c, ctx] = makeCanvas(768, 224);
    if (entry.id === 'freecodecamp') {
      drawRoundedPanel(ctx, 768, 224, '#0d0f2e', '#050514', entry.accent);
    } else if (entry.id === 'odysseus') {
      drawRoundedPanel(ctx, 768, 224, '#170c10', '#080406', entry.accent);
    } else if (entry.id === 'stellarcanary') {
      drawRoundedPanel(ctx, 768, 224, '#141820', '#090b10', entry.accent);
    } else if (entry.id === 'public-apis') {
      drawRoundedPanel(ctx, 768, 224, '#081722', '#040b12', entry.accent);
    } else if (entry.id === 'openclaw') {
      drawRoundedPanel(ctx, 768, 224, '#1b0709', '#090203', entry.accent);
    } else if (entry.id === 'bureado-chuckwondo') {
      drawRoundedPanel(ctx, 768, 224, '#091428', '#040914', entry.accent);
    } else if (entry.id === 'meta') {
      drawRoundedPanel(ctx, 768, 224, '#07142b', '#030916', '#0082fb');
    } else if (entry.id === 'paperclipai') {
      drawRoundedPanel(ctx, 768, 224, '#18181b', '#09090b', entry.accent);
    } else if (entry.id === 'locvel') {
      drawRoundedPanel(ctx, 768, 224, '#041a22', '#020b10', '#18c4d4');
    } else {
      drawRoundedPanel(ctx, 768, 224, '#09131f', '#040910', entry.accent);
    }

    const hasFlankBadge =
      entry.id === 'nandhakishorm' ||
      entry.id === 'meta' ||
      entry.id === 'paperclipai' ||
      entry.id === 'locvel' ||
      entry.id === 'code-charity' ||
      entry.id === 'pycqa' ||
      entry.id === 'mdn' ||
      entry.id === 'stablyai' ||
      entry.id === 'tt-a1i' ||
      entry.id === 'headroom' ||
      entry.id === 'freecodecamp' ||
      entry.id === 'apple' ||
      entry.id === 'openworker' ||
      entry.id === 'mempalace' ||
      entry.id === 'microsoft' ||
      entry.id === 'odysseus' ||
      entry.id === 'stellarcanary' ||
      entry.id === 'public-apis' ||
      entry.id === 'openclaw' ||
      entry.id === 'bureado-chuckwondo';
    const textMaxW = hasFlankBadge ? 488 : 690;

    ctx.textAlign = 'center';
    ctx.fillStyle = entry.accent;
    const tag =
      entry.kind === 'joined-org'
        ? `JOINED ORG WING · ${entry.roleLabel.split('(')[0].trim().toUpperCase()}`
        : `DEDICATED SECTION · ${entry.repos.length} REPO${entry.repos.length === 1 ? '' : 'S'}`;
    fitCenterText(ctx, tag, 384, 58, textMaxW, 'monospace', 21, 'bold');

    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      entry.id === 'tt-a1i'
        ? 'ARCHIFY · TT-A1I COURT'
        : entry.id === 'headroom'
          ? 'HEADROOM · LABS COURT'
          : entry.id === 'freecodecamp'
            ? 'FREECODECAMP COURT'
            : entry.id === 'openworker'
              ? 'OPENWORKER · ANDREWYNG COURT'
              : `${entry.owner.toUpperCase()} COURT`,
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
      for (const bx of [82, 686]) {
        ctx.fillStyle = '#0c1218';
        ctx.beginPath();
        ctx.arc(bx, 112, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        drawLayaSpiralLogo2D(ctx, bx, 112, 29);
      }
    } else if (entry.id === 'meta') {
      for (const bx of [82, 686]) {
        drawMetaLogo2D(ctx, bx, 112, 86);
      }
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
    } else if (entry.id === 'tt-a1i') {
      for (const bx of [82, 686]) {
        drawArchifyLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'headroom') {
      for (const bx of [82, 686]) {
        drawHeadroomLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'freecodecamp') {
      for (const bx of [82, 686]) {
        drawFreeCodeCampLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'apple') {
      for (const bx of [82, 686]) {
        drawAppleLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'openworker') {
      for (const bx of [82, 686]) {
        drawOpenWorkerLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'mempalace') {
      for (const bx of [82, 686]) {
        drawMemPalaceLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'microsoft') {
      for (const bx of [82, 686]) {
        drawMicrosoftLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'odysseus') {
      for (const bx of [82, 686]) {
        drawOdysseusLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'stellarcanary') {
      for (const bx of [82, 686]) {
        drawStellarCanaryLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'public-apis') {
      for (const bx of [82, 686]) {
        drawPublicApisLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'openclaw') {
      for (const bx of [82, 686]) {
        drawOpenClawLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'bureado-chuckwondo') {
      for (const bx of [82, 686]) {
        drawBureadoChuckwondoLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'paperclipai') {
      for (const bx of [82, 686]) {
        drawPaperclipLogo2D(ctx, bx, 112, 86);
      }
    } else if (entry.id === 'locvel') {
      for (const bx of [82, 686]) {
        drawLocvelLogo2D(ctx, bx, 112, 86);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: entry.id === 'meta' ? 0.24 : 0.38,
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

function getCharcoalObsidianMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-charcoal-obsidian-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.44,
      metalness: 0.24,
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

function getMetaTitaniumMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-meta-brushed-titanium-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd4dde8,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
}

function getMetaObsidianSlateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-meta-midnight-slate-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x0a1628,
      roughness: 0.40,
      metalness: 0.34,
    }),
  );
}

function getMetaCobaltAnodizedMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'oss-meta-cobalt-anodized-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0064e0,
      emissive: new THREE.Color(0x002d73),
      emissiveIntensity: 0.14,
      roughness: 0.24,
      metalness: 0.62,
      clearcoat: 0.85,
      clearcoatRoughness: 0.10,
    }),
  );
}

function getMetaPorcelainWhiteMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'oss-meta-porcelain-white-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf6f9fc,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.08,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    }),
  );
}

function getLocvelAbyssalSlateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-locvel-abyssal-slate-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x061b23,
      roughness: 0.42,
      metalness: 0.36,
    }),
  );
}

function getLocvelOceanTealMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'oss-locvel-ocean-teal-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0b5a6b,
      emissive: new THREE.Color(0x063844),
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.62,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    }),
  );
}

function getLocvelGlacierTitaniumMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-locvel-glacier-titanium-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc8e3e8,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
}

function getLocvelAmberVeinMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-locvel-amber-vein-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0.78,
      roughness: 0.18,
      metalness: 0.26,
    }),
  );
}

function getLocvelAquaRidgeMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'oss-locvel-aqua-ridge-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x9ef8fb,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );
}

function getLocvelShieldGlassMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'oss-locvel-shield-glass-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: new THREE.Color(0x094e5c),
      emissiveIntensity: 0.20,
      roughness: 0.14,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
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

function addGentleSapphireCrystalCore(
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

  const isMetaBlue = accentHex.toLowerCase() === '#0082fb';
  const heartMat = getCachedMaterial(textures, `oss-meta-gentle-heart-${accentHex.replace(/[^a-zA-Z0-9]/g, '')}-v2`, () =>
    new THREE.MeshStandardMaterial({
      color: isMetaBlue ? 0x60b5ff : new THREE.Color(accentHex).lerp(new THREE.Color(0xffffff), 0.36),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.68,
      roughness: 0.12,
      metalness: 0.15,
    }),
  );
  const shellMat = getCachedMaterial(textures, `oss-meta-gentle-shell-${accentHex.replace(/[^a-zA-Z0-9]/g, '')}-v2`, () =>
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(accentHex).lerp(new THREE.Color(isMetaBlue ? 0xdbeafe : 0xccfbf1), 0.24),
      emissive: isMetaBlue ? new THREE.Color(0x0052c4) : new THREE.Color(accentHex).multiplyScalar(0.55),
      emissiveIntensity: 0.48,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      flatShading: true,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    }),
  );

  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.56, 0), heartMat);
  heart.scale.set(scaleX, scaleY, scaleZ);
  const shell = new THREE.Mesh(new THREE.OctahedronGeometry(radius, 0), shellMat);
  shell.scale.set(scaleX, scaleY, scaleZ);
  shell.renderOrder = 2;
  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.24, 12, 10),
    getShiningCrystalAuraMat(textures, accentHex, 0.09),
  );
  aura.scale.set(scaleX, scaleY * 0.88, scaleZ);
  aura.renderOrder = 3;

  crystalGroup.add(heart, shell, aura);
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
  metalOverride?: THREE.Material,
  darkOverride?: THREE.Material,
  gentleCrystal = false,
): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const brass = metalOverride ?? getPolishedBrassMat(textures);
  const dark = darkOverride ?? (metalOverride ? getCharcoalObsidianMat(textures) : getHonedBasaltMat(textures));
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

  // Multi-layer Shining Crystal Core (faceted clearcoat gem + saturated sapphire heart for gentleCrystal)
  if (gentleCrystal) {
    addGentleSapphireCrystalCore(g, textures, accentHex, 0.084, 0.85, 1.18, 0.85, 0.185);
  } else {
    addShiningCrystalCore(g, textures, accentHex, 0.084, 0.85, 1.18, 0.85, 0.185);
  }

  // Delicate downward pendant finial cone meeting top apex cleanly without clipping
  const topPendant = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.036, 8), brass);
  topPendant.rotation.x = Math.PI;
  topPendant.position.y = 0.296;
  g.add(topPendant);

  if (withPointLight) {
    addBeaconLightAnchor(
      g,
      0,
      0.185,
      0,
      accentHex,
      (gentleCrystal ? 5.6 : 7.5) * Math.max(1, scale),
      gentleCrystal ? 0.44 : 1.55,
    );
  }

  if (withGlass) {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.145, 0.24, 14, 1, true),
      getMuseumGlassMat(textures, gentleCrystal ? 0xdbeafe : metalOverride ? 0xf4f4f5 : 0xfef3c7),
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
  metalOverride?: THREE.Material,
  darkOverride?: THREE.Material,
  gentleCrystal = false,
): void {
  const brass = metalOverride ?? getPolishedBrassMat(textures);
  const dark = darkOverride ?? getHonedBasaltMat(textures);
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

    const lantern = buildCagedCrystalLantern(
      textures,
      mats,
      accentMat,
      0.56,
      false,
      i % 2 === 0,
      metalOverride,
      darkOverride,
      gentleCrystal,
    );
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

  const frameColorHex = (frameMat as THREE.MeshStandardMaterial)?.color?.getHex?.();
  const isTitaniumOrAlumFrame =
    frameColorHex === 0xbac3cf || frameColorHex === 0xd4dde8 || frameColorHex === 0xc8e3e8;
  const cleanBrass = textures ? getPolishedBrassMat(textures) : frameMat;
  const darkLiner = textures
    ? frameColorHex === 0xd4dde8
      ? getMetaObsidianSlateMat(textures)
      : frameColorHex === 0xc8e3e8
        ? getLocvelAbyssalSlateMat(textures)
        : getHonedBasaltMat(textures)
    : frameMat;
  const railMat = isTitaniumOrAlumFrame ? frameMat : cleanBrass;

  // Recessed matte dark anodized backplate (cleanly contained inside outer brass rails, 24mm clear behind face)
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.056), darkLiner);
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
      const ros = new THREE.Mesh(rosetteGeo, railMat);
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
  front.position.z = 0.052;
  g.add(front);
  if (doubleSided) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), boardMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.052;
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
  const isMonochrome = entry.id === 'paperclipai';
  const isMetaTheme = entry.id === 'meta';
  const isLocvelTheme = entry.id === 'locvel';
  const accentMat = getAccentMat(
    textures,
    entry.accent,
    isMetaTheme ? 0.50 : isLocvelTheme ? 0.58 : 0.85,
    0.25,
    0.18,
  );
  const fpMat = getFingerprintPadMaterial(textures, entry.accent);
  const cleanBrass = isMetaTheme
    ? getMetaTitaniumMat(textures)
    : isLocvelTheme
      ? getLocvelGlacierTitaniumMat(textures)
      : isMonochrome
        ? mats.brushedAluminumMat
        : getPolishedBrassMat(textures);
  const basalt = isMetaTheme
    ? getMetaObsidianSlateMat(textures)
    : isLocvelTheme
      ? getLocvelAbyssalSlateMat(textures)
      : isMonochrome
        ? getCharcoalObsidianMat(textures)
        : getHonedBasaltMat(textures);
  const glassMat = getMuseumGlassMat(
    textures,
    isMetaTheme ? 0xdbeafe : isLocvelTheme ? 0x99f6e4 : isMonochrome ? 0xf4f4f5 : 0xfef3c7,
  );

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

  const crystalCore = isMetaTheme
    ? addGentleSapphireCrystalCore(beacon, textures, entry.accent, 0.105, 0.85, 1.42, 0.85, 0)
    : addShiningCrystalCore(beacon, textures, entry.accent, 0.105, 0.85, 1.42, 0.85, 0);
  addBeaconLightAnchor(beacon, 0, 0, 0, entry.accent, isMetaTheme ? 5.0 : 6.2, isMetaTheme ? 0.42 : 0.92);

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

  // 1. Structural Dark Obsidian Core (recessed 41mm behind plates to eliminate long-range Z-fighting)
  const discCore = new THREE.Mesh(
    new THREE.CylinderGeometry(discR, discR, 0.11, 56),
    mats.obsidianSteelMat,
  );
  discCore.rotation.x = Math.PI / 2;
  discCore.castShadow = true;
  discCore.receiveShadow = true;

  const frontPlate = new THREE.Mesh(new THREE.CircleGeometry(discR - 0.055, 56), ivoryPlateMat);
  frontPlate.position.z = 0.096;
  const backPlate = new THREE.Mesh(new THREE.CircleGeometry(discR - 0.055, 56), ivoryPlateMat);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -0.096;

  // Machined Champagne-Brass, Obsidian & Amber Astrolabe Bezel + 24 Radial Index Lugs + Gear Teeth + Cardinal Pointers
  const cleanBrass = getPolishedBrassMat(textures);
  const outerObsidianBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR + 0.05, 0.105, 16, 64),
    mats.obsidianSteelMat,
  );
  outerObsidianBezel.castShadow = true;

  const midBrassGeo = new THREE.TorusGeometry(discR - 0.04, 0.032, 12, 64);
  const midBrassBezelF = new THREE.Mesh(midBrassGeo, cleanBrass);
  midBrassBezelF.position.z = 0.088;
  const midBrassBezelB = new THREE.Mesh(midBrassGeo, cleanBrass);
  midBrassBezelB.position.z = -0.088;

  const outerBrassTrim = new THREE.Mesh(
    new THREE.TorusGeometry(discR + 0.155, 0.022, 10, 64),
    cleanBrass,
  );

  const innerAmberGeo = new THREE.TorusGeometry(discR - 0.095, 0.016, 8, 64);
  const innerAmberHaloF = new THREE.Mesh(innerAmberGeo, amberRimMat);
  innerAmberHaloF.position.z = 0.096;
  const innerAmberHaloB = new THREE.Mesh(innerAmberGeo, amberRimMat);
  innerAmberHaloB.position.z = -0.096;

  medallion.add(
    discCore,
    frontPlate,
    backPlate,
    outerObsidianBezel,
    midBrassBezelF,
    midBrassBezelB,
    outerBrassTrim,
    innerAmberHaloF,
    innerAmberHaloB,
  );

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
    pin.position.set(Math.cos(ang) * (discR - 0.04), Math.sin(ang) * (discR - 0.04), 0);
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

  const legsGeo = new THREE.CylinderGeometry(0.015, 0.017, 0.032, 8);
  const bodyGeo = new THREE.CylinderGeometry(0.017, 0.022, 0.054, 8);
  const headGeo = new THREE.SphereGeometry(0.016, 8, 8);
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
  const plateFaceZ = 0.096;

  for (const sideSign of [1, -1] as const) {
    for (let i = 0; i < crowdPts.length; i++) {
      const p = crowdPts[i];
      const px = sideSign * p.nx * unitR;
      const py = p.ny * unitR;
      const s = p.scale;

      // Dark trousers/base seated cleanly proud of the ivory plate (zero rear plate penetration)
      dummy.position.set(px, py - 0.018 * s, sideSign * (plateFaceZ + 0.023 * s));
      dummy.rotation.set(sideSign * 1.18, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      legsInst.setMatrixAt(idx, dummy.matrix);

      // Colored jacket/shirt torso emerging cleanly outward in 3D relief
      dummy.position.set(px, py - 0.002 * s, sideSign * (plateFaceZ + 0.048 * s));
      dummy.rotation.set(sideSign * 1.18, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      bodyInst.setMatrixAt(idx, dummy.matrix);
      tmpColor.set(p.coatHex);
      bodyInst.setColorAt(idx, tmpColor);

      // Sculpted head sphere in natural hair/skin tones
      dummy.position.set(px, py + 0.016 * s, sideSign * (plateFaceZ + 0.077 * s));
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

  // Raised Brass Compass Floor Inlay + 36 Degree Ticks (16mm proud of upperDais top 0.640m)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.16), cleanBrass);
    spoke.position.set(Math.cos(a) * 2.58, 0.648, Math.sin(a) * 2.58);
    spoke.rotation.y = -a + Math.PI / 2;
    group.add(spoke);
  }
  for (let t = 0; t < 36; t++) {
    const ta = (t / 36) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.10), cleanBrass);
    tick.position.set(Math.cos(ta) * 3.33, 0.648, Math.sin(ta) * 3.33);
    tick.rotation.y = -ta + Math.PI / 2;
    group.add(tick);
  }
  const floorInlayRing = new THREE.Mesh(new THREE.TorusGeometry(2.50, 0.026, 8, 48), cleanBrass);
  floorInlayRing.rotation.x = Math.PI / 2;
  floorInlayRing.scale.set(1, 1, 0.52);
  floorInlayRing.position.y = 0.644;
  const floorOuterRing = new THREE.Mesh(new THREE.TorusGeometry(3.245, 0.026, 8, 48), cleanBrass);
  floorOuterRing.rotation.x = Math.PI / 2;
  floorOuterRing.scale.set(1, 1, 0.52);
  floorOuterRing.position.y = 0.644;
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

function getLocvelHeroPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-locvel-hero-plaque-v1', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    drawRoundedPanel(ctx, 1024, 512, '#041a22', '#020b10', '#18c4d4');

    // Left badge featuring the authentic Locvel open shield, beveled L & amber-veined leaf
    drawLocvelLogo2D(ctx, 156, 214, 206);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(47, 105, 218, 218, 38);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5eead4';
    fitCenterText(ctx, 'JOINED ORG · ADMIN · EST. 2026-11-15', 294, 92, 680, 'monospace', 23, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'Locvel (`locvel`)', 294, 174, 680, 'Georgia, serif', 52, 'bold');
    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, '7 Merged PRs · locvel/voite (4) · locvel/.github (3)', 294, 246, 680, 'monospace', 26, 'bold');
    ctx.fillStyle = '#e0f2fe';
    fitCenterText(ctx, 'Open Source, Privacy-First, Local-First Software · 34 Commits', 294, 314, 680, 'sans-serif', 23, 'normal');
    ctx.fillStyle = '#99f6e4';
    fitCenterText(ctx, 'Voite Offline Encrypted Voice Diary · Governance & Role Ladder', 294, 360, 680, 'sans-serif', 22, 'normal');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#18c4d4';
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

function getLocvelWingSpecPlaqueMaterial(
  textures: ProceduralTextureSet,
  side: 'left' | 'right',
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-locvel-spec-${side}-v1`, () => {
    const [c, ctx] = makeCanvas(768, 448);
    drawRoundedPanel(ctx, 768, 448, '#041a22', '#020b10', side === 'left' ? '#18c4d4' : '#f59e0b');
    drawLocvelLogo2D(ctx, 96, 98, 92);

    ctx.textAlign = 'left';
    ctx.fillStyle = side === 'left' ? '#5eead4' : '#fbbf24';
    fitCenterText(
      ctx,
      side === 'left' ? 'LOCVEL/VOITE · LOCAL VOICE VAULT' : 'LOCVEL/.GITHUB · ORG GOVERNANCE',
      166,
      86,
      550,
      'monospace',
      21,
      'bold',
    );
    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      side === 'left' ? '4 Merged PRs · 26 Commits · 153 ★' : '3 Merged PRs · Admin Ladder',
      166,
      142,
      550,
      'Georgia, serif',
      36,
      'bold',
    );

    ctx.textAlign = 'center';
    const lines =
      side === 'left'
        ? [
            'Offline-First Encrypted Voice Recorder & Diary (Dart)',
            'PR #5 · Responsible AI Usage Policy & Contributor Guide',
            'PR #6 · Unused Asset & Documentation Cleanup',
            'PR #7 & #8 · Authentic iPhone Home Screenshot Restoration',
          ]
        : [
            'Administrator Since Nov 2026 · Org-Wide Architecture',
            'PR #1 · Responsible AI Policy Across Locvel Org',
            'PR #2 · Community Contributor & Maintainer Role Ladder',
            'PR #3 · Backup-Owner Seat in ROLES.md & GOVERNANCE.md',
          ];
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx === 0 ? '#f8fafc' : idx % 2 === 1 ? '#bae6fd' : '#fde68a';
      fitCenterText(ctx, line, 384, 226 + idx * 48, 690, 'sans-serif', 21, idx === 0 ? 'bold' : 'normal');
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

function applyLocvelVerticalGradient(
  geo: THREE.BufferGeometry,
  topHex: number,
  midHex: number,
  botHex: number,
): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  if (!pos) return geo;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const span = Math.max(0.001, maxY - minY);
  const colors = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(topHex);
  const cMid = new THREE.Color(midHex);
  const cBot = new THREE.Color(botHex);
  const cOut = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) - minY) / span, 0, 1);
    if (t >= 0.52) {
      cOut.copy(cMid).lerp(cTop, (t - 0.52) / 0.48);
    } else {
      cOut.copy(cBot).lerp(cMid, t / 0.52);
    }
    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Sculpted Double-Sided 3D Locvel Shield, Glass `L`, Multi-Layered Leaf-Wing & Amber Vein (`image_5f231282.png`)
 */
function buildRealLocvelLogo3D(
  textures: ProceduralTextureSet,
  logoScale = 1.62,
): { emblem: THREE.Group } {
  const emblem = new THREE.Group();
  emblem.scale.setScalar(logoScale);

  const shieldGlassMat = getLocvelShieldGlassMat(textures);
  const aquaRidgeMat = getLocvelAquaRidgeMat(textures);
  const oceanTealMat = getLocvelOceanTealMat(textures);
  const titaniumMat = getLocvelGlacierTitaniumMat(textures);
  const amberVeinMat = getLocvelAmberVeinMat(textures);

  // 1. Open Hollow Beveled Shield Frame (hollow center, angled top bar + sweeping pointed base)
  const shieldRimShape = new THREE.Shape();
  shieldRimShape.moveTo(-0.04, 1.07);
  shieldRimShape.lineTo(-0.98, 0.80);
  shieldRimShape.lineTo(-0.96, -0.06);
  shieldRimShape.quadraticCurveTo(-0.84, -0.68, 0.0, -1.18);
  shieldRimShape.quadraticCurveTo(0.54, -0.88, 0.76, -0.48);
  shieldRimShape.lineTo(0.64, -0.39);
  shieldRimShape.quadraticCurveTo(0.44, -0.76, 0.0, -1.02);
  shieldRimShape.quadraticCurveTo(-0.68, -0.60, -0.82, -0.05);
  shieldRimShape.lineTo(-0.83, 0.69);
  shieldRimShape.lineTo(-0.10, 0.93);
  shieldRimShape.closePath();

  const shieldRimGeo = applyLocvelVerticalGradient(
    new THREE.ExtrudeGeometry(shieldRimShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.024,
      bevelSegments: 6,
      curveSegments: 64,
    }),
    0x8ef9fc,
    0x16b6c8,
    0x074b5b,
  );
  shieldRimGeo.translate(0, 0, -0.11);
  const shieldRimMesh = new THREE.Mesh(shieldRimGeo, shieldGlassMat);
  shieldRimMesh.castShadow = true;
  emblem.add(shieldRimMesh);

  // Helper to trace exact Line/Quadratic/Cubic segments flush along ExtrudeGeometry edges with watertight corner spheres
  const addExactFlushRimSegments = (
    curves: Array<{ curve: THREE.Curve<THREE.Vector3>; segs: number }>,
    radius: number,
    zOffset: number,
    mat: THREE.Material,
    junctionPts: THREE.Vector3[],
  ) => {
    const capGeo = new THREE.SphereGeometry(radius, 10, 8);
    for (const { curve, segs } of curves) {
      const tubeGeo = new THREE.TubeGeometry(curve, segs, radius, 10, false);
      for (const sz of [-zOffset, zOffset] as const) {
        const m = new THREE.Mesh(tubeGeo, mat);
        m.position.z = sz;
        emblem.add(m);
      }
    }
    for (const pt of junctionPts) {
      for (const sz of [-zOffset, zOffset] as const) {
        const cap = new THREE.Mesh(capGeo, mat);
        cap.position.set(pt.x, pt.y, sz);
        emblem.add(cap);
      }
    }
  };

  // Exact mathematical match to shieldRimShape outer, inner, and end-cap curves (seated flush at z = ±0.138 inside ±0.146 bevel)
  const pOutTopTip = new THREE.Vector3(-0.04, 1.07, 0);
  const pOutTopLeft = new THREE.Vector3(-0.98, 0.80, 0);
  const pOutMidLeft = new THREE.Vector3(-0.96, -0.06, 0);
  const pOutBotTip = new THREE.Vector3(0.0, -1.18, 0);
  const pOutEndTip = new THREE.Vector3(0.76, -0.48, 0);

  const pInTopTip = new THREE.Vector3(-0.10, 0.93, 0);
  const pInTopLeft = new THREE.Vector3(-0.83, 0.69, 0);
  const pInMidLeft = new THREE.Vector3(-0.82, -0.05, 0);
  const pInBotTip = new THREE.Vector3(0.0, -1.02, 0);
  const pInEndTip = new THREE.Vector3(0.64, -0.39, 0);

  addExactFlushRimSegments(
    [
      { curve: new THREE.LineCurve3(pOutTopTip, pOutTopLeft), segs: 8 },
      { curve: new THREE.LineCurve3(pOutTopLeft, pOutMidLeft), segs: 8 },
      {
        curve: new THREE.QuadraticBezierCurve3(
          pOutMidLeft,
          new THREE.Vector3(-0.84, -0.68, 0),
          pOutBotTip,
        ),
        segs: 48,
      },
      {
        curve: new THREE.QuadraticBezierCurve3(
          pOutBotTip,
          new THREE.Vector3(0.54, -0.88, 0),
          pOutEndTip,
        ),
        segs: 40,
      },
      { curve: new THREE.LineCurve3(pOutEndTip, pInEndTip), segs: 4 },
      {
        curve: new THREE.QuadraticBezierCurve3(
          pInEndTip,
          new THREE.Vector3(0.44, -0.76, 0),
          pInBotTip,
        ),
        segs: 36,
      },
      {
        curve: new THREE.QuadraticBezierCurve3(
          pInBotTip,
          new THREE.Vector3(-0.68, -0.60, 0),
          pInMidLeft,
        ),
        segs: 44,
      },
      { curve: new THREE.LineCurve3(pInMidLeft, pInTopLeft), segs: 8 },
      { curve: new THREE.LineCurve3(pInTopLeft, pInTopTip), segs: 8 },
      { curve: new THREE.LineCurve3(pInTopTip, pOutTopTip), segs: 4 },
    ],
    0.016,
    0.138,
    aquaRidgeMat,
    [
      pOutTopTip,
      pOutTopLeft,
      pOutMidLeft,
      pOutBotTip,
      pOutEndTip,
      pInTopTip,
      pInTopLeft,
      pInMidLeft,
      pInBotTip,
      pInEndTip,
    ],
  );

  // 2. Glossy Beveled Center 'L' Monogram + Icy Specular Outline & Titanium Precision Tie-Pins
  const lShape = new THREE.Shape();
  lShape.moveTo(-0.49, 0.71);
  lShape.lineTo(-0.18, 0.71);
  lShape.lineTo(-0.18, -0.27);
  lShape.lineTo(0.47, -0.27);
  lShape.lineTo(0.47, -0.54);
  lShape.lineTo(-0.49, -0.54);
  lShape.closePath();

  const lGeo = applyLocvelVerticalGradient(
    new THREE.ExtrudeGeometry(lShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.038,
      bevelSize: 0.026,
      bevelSegments: 5,
    }),
    0x90fafc,
    0x17aec1,
    0x074d5d,
  );
  lGeo.translate(0, 0, -0.14);
  const lMesh = new THREE.Mesh(lGeo, shieldGlassMat);
  lMesh.castShadow = true;
  emblem.add(lMesh);

  const lLoopPts = [
    new THREE.Vector3(-0.49, 0.71, 0),
    new THREE.Vector3(-0.18, 0.71, 0),
    new THREE.Vector3(-0.18, -0.27, 0),
    new THREE.Vector3(0.47, -0.27, 0),
    new THREE.Vector3(0.47, -0.54, 0),
    new THREE.Vector3(-0.49, -0.54, 0),
  ];
  addExactFlushRimSegments(
    lLoopPts.map((pt, idx) => ({
      curve: new THREE.LineCurve3(pt, lLoopPts[(idx + 1) % lLoopPts.length]),
      segs: 8,
    })),
    0.014,
    0.171,
    aquaRidgeMat,
    lLoopPts,
  );

  // Structural glacier-titanium bridge pins grounding the hollow 'L' cleanly to the shield rim
  const leftBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 12), titaniumMat);
  leftBridge.rotation.z = Math.PI / 2;
  leftBridge.position.set(-0.66, 0.08, 0);
  const botBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.50, 12), titaniumMat);
  botBridge.position.set(0.0, -0.78, 0);
  const topLeafBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 12), oceanTealMat);
  topLeafBridge.rotation.z = Math.PI / 2;
  topLeafBridge.position.set(-0.06, 0.99, 0);
  emblem.add(leftBridge, botBridge, topLeafBridge);

  // 3. Sculpted Multi-Layered Flowing Leaf / Privacy-Veil Wing (3 Staggered Depth Lobes + Ridge Tubes + Amber Vein)
  // Layer 1: Lower-Right Secondary Feather/Wing Lobe
  const backWingShape = new THREE.Shape();
  backWingShape.moveTo(0.54, -0.10);
  backWingShape.quadraticCurveTo(0.94, -0.28, 1.02, -0.65);
  backWingShape.quadraticCurveTo(0.94, -0.79, 0.86, -0.89);
  backWingShape.quadraticCurveTo(0.67, -0.52, 0.44, -0.30);
  backWingShape.closePath();

  const backWingGeo = applyLocvelVerticalGradient(
    new THREE.ExtrudeGeometry(backWingShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.018,
      bevelSegments: 5,
      curveSegments: 48,
    }),
    0x148d9e,
    0x085465,
    0x04313d,
  );
  backWingGeo.translate(0, 0, -0.09);
  const backWingMesh = new THREE.Mesh(backWingGeo, shieldGlassMat);
  backWingMesh.castShadow = true;
  emblem.add(backWingMesh);

  // Layer 2: Primary Sweeping Ocean-Teal Leaf Mantle
  const mainLeafShape = new THREE.Shape();
  mainLeafShape.moveTo(-0.04, 1.18);
  mainLeafShape.bezierCurveTo(0.32, 1.14, 0.62, 0.92, 0.96, 0.78);
  mainLeafShape.bezierCurveTo(1.02, 0.46, 0.92, 0.18, 0.96, -0.10);
  mainLeafShape.bezierCurveTo(1.02, -0.34, 0.98, -0.56, 0.86, -0.91);
  mainLeafShape.bezierCurveTo(0.74, -0.58, 0.52, -0.36, 0.24, -0.12);
  mainLeafShape.bezierCurveTo(-0.02, 0.12, -0.04, 0.68, -0.04, 1.18);
  mainLeafShape.closePath();

  const mainLeafGeo = applyLocvelVerticalGradient(
    new THREE.ExtrudeGeometry(mainLeafShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.022,
      bevelSegments: 6,
      curveSegments: 64,
    }),
    0x85f8fa,
    0x17b4c5,
    0x074d5d,
  );
  mainLeafGeo.translate(0, 0, -0.13);
  const mainLeafMesh = new THREE.Mesh(mainLeafGeo, shieldGlassMat);
  mainLeafMesh.castShadow = true;
  emblem.add(mainLeafMesh);

  // Layer 3: Upper-Right Sculpted Fold Crest (proud relief over Layer 2 for genuine drapery depth!)
  const upperFoldShape = new THREE.Shape();
  upperFoldShape.moveTo(-0.01, 1.13);
  upperFoldShape.bezierCurveTo(0.34, 1.08, 0.64, 0.88, 0.92, 0.74);
  upperFoldShape.bezierCurveTo(0.95, 0.48, 0.84, 0.34, 0.66, 0.48);
  upperFoldShape.bezierCurveTo(0.40, 0.66, 0.16, 0.86, -0.01, 1.13);
  upperFoldShape.closePath();

  const upperFoldGeo = applyLocvelVerticalGradient(
    new THREE.ExtrudeGeometry(upperFoldShape, {
      depth: 0.33,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.018,
      bevelSegments: 6,
      curveSegments: 56,
    }),
    0x9efbfd,
    0x24c9d8,
    0x0d7d90,
  );
  upperFoldGeo.translate(0, 0, -0.165);
  const upperFoldMesh = new THREE.Mesh(upperFoldGeo, shieldGlassMat);
  emblem.add(upperFoldMesh);

  // Exact Flush Sculpted Icy-Aqua Ridge Highlights along upperFoldShape crease & mainLeafShape inner S-edge
  addExactFlushRimSegments(
    [
      {
        curve: new THREE.CubicBezierCurve3(
          new THREE.Vector3(-0.01, 1.13, 0),
          new THREE.Vector3(0.16, 0.86, 0),
          new THREE.Vector3(0.40, 0.66, 0),
          new THREE.Vector3(0.66, 0.48, 0),
        ),
        segs: 40,
      },
      {
        curve: new THREE.CubicBezierCurve3(
          new THREE.Vector3(0.66, 0.48, 0),
          new THREE.Vector3(0.84, 0.34, 0),
          new THREE.Vector3(0.95, 0.48, 0),
          new THREE.Vector3(0.92, 0.74, 0),
        ),
        segs: 28,
      },
    ],
    0.016,
    0.190,
    aquaRidgeMat,
    [new THREE.Vector3(-0.01, 1.13, 0), new THREE.Vector3(0.66, 0.48, 0), new THREE.Vector3(0.92, 0.74, 0)],
  );

  // Mid-leaf crease ridge + exact inner S-curve border along mainLeafShape (seated flush at z = ±0.159)
  const midRidgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.94, 0),
    new THREE.Vector3(0.34, 0.48, 0),
    new THREE.Vector3(0.76, 0.14, 0),
  ]);
  const midRidgeGeo = new THREE.TubeGeometry(midRidgeCurve, 36, 0.014, 10, false);
  for (const sz of [-0.161, 0.161] as const) {
    const rB = new THREE.Mesh(midRidgeGeo, aquaRidgeMat);
    rB.position.z = sz;
    emblem.add(rB);
  }

  const pLeafTop = new THREE.Vector3(-0.04, 1.18, 0);
  const pLeafMid = new THREE.Vector3(0.24, -0.12, 0);
  const pLeafTail = new THREE.Vector3(0.86, -0.91, 0);
  addExactFlushRimSegments(
    [
      {
        curve: new THREE.CubicBezierCurve3(
          pLeafTop,
          new THREE.Vector3(-0.04, 0.68, 0),
          new THREE.Vector3(-0.02, 0.12, 0),
          pLeafMid,
        ),
        segs: 48,
      },
      {
        curve: new THREE.CubicBezierCurve3(
          pLeafMid,
          new THREE.Vector3(0.52, -0.36, 0),
          new THREE.Vector3(0.74, -0.58, 0),
          pLeafTail,
        ),
        segs: 48,
      },
    ],
    0.015,
    0.159,
    aquaRidgeMat,
    [pLeafTop, pLeafMid, pLeafTail],
  );

  // Layer 4: Signature Warm Molten Amber-Orange Inner Leaf Vein (proud 42mm over Layer 2 on front & back!)
  const amberVeinShape = new THREE.Shape();
  amberVeinShape.moveTo(0.34, 0.06);
  amberVeinShape.quadraticCurveTo(0.66, -0.22, 0.99, -0.64);
  amberVeinShape.quadraticCurveTo(0.88, -0.60, 0.56, -0.28);
  amberVeinShape.quadraticCurveTo(0.42, -0.10, 0.34, 0.06);
  amberVeinShape.closePath();

  const amberVeinGeo = applyLocvelVerticalGradient(
    new THREE.ExtrudeGeometry(amberVeinShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 48,
    }),
    0xfbbf24,
    0xf97316,
    0xea580c,
  );
  amberVeinGeo.translate(0, 0, -0.19);
  const amberVeinMesh = new THREE.Mesh(amberVeinGeo, amberVeinMat);
  emblem.add(amberVeinMesh);

  return { emblem };
}

/**
 * NW/SW JOINED-ORG HERO (-74.5, 64.5): `locvel` Sovereign Privacy Sanctuary & Acoustic Vault Citadel
 * 7 Merged PRs · 34 Commits · Admin (locvel/voite & locvel/.github)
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
  const deg = Math.PI / 180;
  const UP = new THREE.Vector3(0, 1, 0);

  const abyssalSlate = getLocvelAbyssalSlateMat(textures);
  const oceanTeal = getLocvelOceanTealMat(textures);
  const titanium = getLocvelGlacierTitaniumMat(textures);
  const aquaMat = getAccentMat(textures, '#18c4d4', 0.62, 0.25, 0.18);
  const seafoamMat = getAccentMat(textures, '#5eead4', 0.54, 0.22, 0.18);
  const amberMat = getLocvelAmberVeinMat(textures);

  // 1. Stepped Dodecagonal Abyssal-Slate, Glacier-Titanium & Ocean-Teal Citadel Terrace (r <= 4.35m)
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.14, 4.35, 0.28, 12),
    abyssalSlate,
  );
  lowerPlinth.position.y = 0.14;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;

  const lowerRimBevel = new THREE.Mesh(
    new THREE.TorusGeometry(4.14, 0.028, 8, 48),
    titanium,
  );
  lowerRimBevel.rotation.x = Math.PI / 2;
  lowerRimBevel.position.y = 0.286;

  const tealStepTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.68, 3.78, 0.08, 12),
    oceanTeal,
  );
  tealStepTrim.position.y = 0.32;

  const upperDais = new THREE.Mesh(
    new THREE.CylinderGeometry(3.44, 3.64, 0.28, 12),
    abyssalSlate,
  );
  upperDais.position.y = 0.5;
  upperDais.castShadow = true;
  upperDais.receiveShadow = true;

  const aquaStepStrip = new THREE.Mesh(
    new THREE.TorusGeometry(3.46, 0.034, 8, 48),
    aquaMat,
  );
  aquaStepStrip.rotation.x = Math.PI / 2;
  aquaStepStrip.position.y = 0.65;

  group.add(lowerPlinth, lowerRimBevel, tealStepTrim, upperDais, aquaStepStrip);

  // 12 Corner Titanium Anchor Plates + Alternating Aqua/Amber Vertical Light Slits along Lower Plinth Riser
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.06), titanium);
    plate.position.set(Math.cos(a) * 4.24, 0.14, Math.sin(a) * 4.24);
    plate.rotation.y = -a + Math.PI / 2;
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.16, 0.04),
      i % 3 === 0 ? amberMat : aquaMat,
    );
    slit.position.set(Math.cos(a + Math.PI / 12) * 4.12, 0.14, Math.sin(a + Math.PI / 12) * 4.12);
    slit.rotation.y = -(a + Math.PI / 12) + Math.PI / 2;
    group.add(plate, slit);
  }

  // Raised Glacier-Titanium & Ocean-Teal Vault Compass Floor Inlays (16mm proud of 0.640m deck, zero Z-fighting)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.018, 0.16),
      i % 3 === 0 ? amberMat : titanium,
    );
    spoke.position.set(Math.cos(a) * 2.58, 0.648, Math.sin(a) * 2.58);
    spoke.rotation.y = -a + Math.PI / 2;
    group.add(spoke);
  }
  for (let t = 0; t < 36; t++) {
    const ta = (t / 36) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.018, 0.10),
      t % 6 === 0 ? aquaMat : titanium,
    );
    tick.position.set(Math.cos(ta) * 3.33, 0.648, Math.sin(ta) * 3.33);
    tick.rotation.y = -ta + Math.PI / 2;
    group.add(tick);
  }
  const floorInlayRing = new THREE.Mesh(new THREE.TorusGeometry(2.50, 0.026, 8, 48), oceanTeal);
  floorInlayRing.rotation.x = Math.PI / 2;
  floorInlayRing.scale.set(1, 1, 0.52);
  floorInlayRing.position.y = 0.644;
  const floorOuterRing = new THREE.Mesh(new THREE.TorusGeometry(3.245, 0.026, 8, 48), titanium);
  floorOuterRing.rotation.x = Math.PI / 2;
  floorOuterRing.scale.set(1, 1, 0.52);
  floorOuterRing.position.y = 0.644;
  group.add(floorInlayRing, floorOuterRing);

  // 10 Turned Glacier-Titanium Stanchion Bollards + Forged Interlocking Chains + Teal/Amber Lanterns (r = 3.96m)
  const stanchions: Array<{ x: number; z: number; accentMat: THREE.Material }> = [];
  for (let i = 0; i < 10; i++) {
    const a = (132 + (i / 9) * 276) * deg;
    stanchions.push({
      x: Math.cos(a) * 3.96,
      z: Math.sin(a) * 3.96,
      accentMat: i % 3 === 0 ? amberMat : aquaMat,
    });
  }
  addDetailedStanchionRing(group, textures, mats, stanchions, 0.28, false, titanium, abyssalSlate, true);

  // 12 Sculpted Local-First Privacy Vault Nodes & Acoustic Voice-Diary Equalizer Totems (r = 2.88 .. 3.02m)
  const totemAnglesDeg = [184, 199, 214, 229, 244, 259, 281, 296, 311, 326, 341, 356];
  const acousticChimes: THREE.Group[] = [];
  for (let k = 0; k < totemAnglesDeg.length; k++) {
    const ka = totemAnglesDeg[k] * deg;
    const kr = 2.88 + (k % 2) * 0.12;
    const kx = Math.cos(ka) * kr;
    const kz = Math.sin(ka) * kr;
    const tGrp = new THREE.Group();
    tGrp.position.set(kx, 0.64, kz);
    tGrp.rotation.y = Math.atan2(-kx, -kz);

    const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 8), titanium);
    tBase.position.y = 0.025;
    const tCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.06, 8), abyssalSlate);
    tCollar.position.y = 0.08;
    tGrp.add(tBase, tCollar);

    if (k % 2 === 0) {
      // Encrypted Local-Vault Cipher Pillar (glacier-titanium cage + slotted ocean-teal sleeve + warm amber key core)
      const coreChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.34, 12), abyssalSlate);
      coreChamber.position.y = 0.28;
      const amberHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.064, 0), amberMat);
      amberHeart.scale.set(0.8, 1.45, 0.8);
      amberHeart.position.y = 0.30;
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 8, 20), aquaMat);
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.y = 0.30;
      const crownCap = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.11, 6), oceanTeal);
      crownCap.position.y = 0.50;
      for (let s = 0; s < 3; s++) {
        const sa = (s / 3) * Math.PI * 2;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.36, 0.016), titanium);
        bar.position.set(Math.cos(sa) * 0.084, 0.29, Math.sin(sa) * 0.084);
        tGrp.add(bar);
      }
      tGrp.add(coreChamber, amberHeart, haloRing, crownCap);
    } else {
      // Voite Acoustic Voice-Waveform Harmonic Totem (5 stepped cyan/amber bars in titanium cradle)
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.08), titanium);
      cradle.position.y = 0.125;
      tGrp.add(cradle);
      const barHeights = [0.14, 0.26, 0.38, 0.24, 0.16];
      const chimeGrp = new THREE.Group();
      chimeGrp.userData.noMerge = true;
      for (let b = 0; b < 5; b++) {
        const bx = (b - 2) * 0.038;
        const bh = barHeights[b];
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, bh, 0.026),
          b === 2 ? amberMat : b % 2 === 1 ? seafoamMat : oceanTeal,
        );
        bar.position.set(bx, 0.14 + bh * 0.5, 0);
        chimeGrp.add(bar);
      }
      tGrp.add(chimeGrp);
      acousticChimes.push(chimeGrp);
    }

    group.add(tGrp);
  }

  // 2. Machined Fluted Glacier-Titanium, Abyssal-Slate & Ocean-Teal Pedestal Drum (y = 0.64 .. 2.78m)
  const drumLowerTi = new THREE.Mesh(new THREE.CylinderGeometry(2.36, 2.42, 0.14, 32), titanium);
  drumLowerTi.position.y = 0.71;

  const drumCore = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.28, 1.64, 32), abyssalSlate);
  drumCore.position.y = 1.6;
  drumCore.castShadow = true;
  drumCore.receiveShadow = true;

  const drumUpperTeal = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.22, 0.14, 32), oceanTeal);
  drumUpperTeal.position.y = 2.49;

  const drumCrownDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.44, 0.22, 32), abyssalSlate);
  drumCrownDeck.position.y = 2.67;
  group.add(drumLowerTi, drumCore, drumUpperTeal, drumCrownDeck);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * 2.24;
    const rz = Math.sin(a) * 2.24;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.54, 0.15), titanium);
    rib.position.set(rx, 1.6, rz);
    rib.rotation.y = -a + Math.PI / 2;
    group.add(rib);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 8), titanium);
    bolt.position.set(Math.cos(a) * 2.31, 2.58, Math.sin(a) * 2.31);
    group.add(bolt);

    if (i % 2 === 0) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 1.38, 0.085),
        i % 4 === 0 ? amberMat : aquaMat,
      );
      fin.position.set(Math.cos(a + 0.13) * 2.22, 1.6, Math.sin(a + 0.13) * 2.22);
      fin.rotation.y = -(a + 0.13) + Math.PI / 2;
      group.add(fin);
    }
  }

  // 3. Three Museum Exhibition Plaques with Mitered Glacier-Titanium Frames, Rear Struts & Dual Lamps
  const mainPlaqueMat = getLocvelHeroPlaqueMaterial(textures);
  const frontPlaque = addFramedBoardToGroup(
    group,
    3.04,
    1.46,
    mainPlaqueMat,
    titanium,
    0,
    1.56,
    2.58,
    0,
    false,
    textures,
  );
  for (const sx of [-0.92, 0.92] as const) {
    for (const sy of [-0.34, 0.34] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.42), titanium);
      strut.position.set(sx, sy, -0.24);
      frontPlaque.add(strut);
    }
  }
  for (const lx of [-0.72, 0.72] as const) {
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.045, 12), titanium);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(lx, 2.66, 2.27);
    const lampCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 2.66, 2.25),
      new THREE.Vector3(lx, 2.69, 2.52),
      new THREE.Vector3(lx, 2.56, 2.76),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 12, 0.025, 8, false), titanium);
    group.add(armMesh, rosette);
  }
  const lampHood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.14), oceanTeal);
  lampHood.position.set(0, 2.55, 2.76);
  const lampTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.74, 10), seafoamMat);
  lampTube.rotation.z = Math.PI / 2;
  lampTube.position.set(0, 2.522, 2.76);
  group.add(lampHood, lampTube);
  for (const capX of [-0.91, 0.91] as const) {
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.15), titanium);
    endCap.position.set(capX, 2.542, 2.76);
    group.add(endCap);
  }
  addBeaconLightAnchor(group, 0, 2.36, 2.95, 0x67e8f9, 8.5, 1.55);

  const leftSpecMat = getLocvelWingSpecPlaqueMaterial(textures, 'left');
  const rightSpecMat = getLocvelWingSpecPlaqueMaterial(textures, 'right');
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
      titanium,
      wx,
      1.56,
      wz,
      sign * az,
      false,
      textures,
    );
    for (const sx of [-0.56, 0.56] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), abyssalSlate);
      strut.position.set(sx, 0, -0.24);
      wingBoard.add(strut);
    }
    const wingLampArm = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.042, 0.24), oceanTeal);
    wingLampArm.position.set(0, 0.655, 0.11);
    const wingLampGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8),
      sign < 0 ? seafoamMat : amberMat,
    );
    wingLampGlow.rotation.z = Math.PI / 2;
    wingLampGlow.position.set(0, 0.628, 0.19);
    wingBoard.add(wingLampArm, wingLampGlow);
  }

  // 4. Three Exterior Privacy-Vault Cathedral Buttress Pylons (-90° Rear, -6° Right, 186° Left)
  const centerY = 6.28;
  const pylonAnglesDeg = [-90, -6, 186];
  const projectorNodes: THREE.Group[] = [];

  for (let p = 0; p < pylonAnglesDeg.length; p++) {
    const ang = pylonAnglesDeg[p] * deg;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.68), abyssalSlate);
    shoe.position.set(cosA * 1.98, 3.0, sinA * 1.98);
    shoe.rotation.y = -ang;
    shoe.castShadow = true;
    const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), oceanTeal);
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

    const outerChord = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 36, 0.125, 10, false), abyssalSlate);
    outerChord.castShadow = true;
    const innerChord = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 36, 0.088, 10, false), titanium);
    innerChord.castShadow = true;
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(midCurve, 32, 0.036, 8, false),
      p === 1 ? amberMat : aquaMat,
    );
    const tealSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 36, 0.036, 8, false), oceanTeal);

    const crownInSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.14, 12), titanium);
    crownInSocket.position.set(cosA * 0.64, 9.93, sinA * 0.64);
    const crownOutSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.14, 12), oceanTeal);
    crownOutSocket.position.set(cosA * 0.82, 9.94, sinA * 0.82);
    group.add(outerChord, innerChord, conduit, tealSpine, crownInSocket, crownOutSocket);

    for (let b = 1; b <= 7; b++) {
      const t = b / 8;
      const pOut = outerCurve.getPoint(t);
      const pIn = innerCurve.getPoint(t);
      const dir = pOut.clone().sub(pIn);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());

      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, len, 8),
        b % 2 === 0 ? oceanTeal : titanium,
      );
      brace.position.copy(pIn).lerp(pOut, 0.5);
      brace.quaternion.copy(quat);
      group.add(brace);

      const collarIn = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10), titanium);
      collarIn.position.copy(pIn);
      collarIn.quaternion.setFromUnitVectors(UP, innerCurve.getTangent(t).normalize());

      const collarOut = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.12, 10), oceanTeal);
      collarOut.position.copy(pOut);
      collarOut.quaternion.setFromUnitVectors(UP, outerCurve.getTangent(t).normalize());
      group.add(collarIn, collarOut);
    }

    const tieStart = new THREE.Vector3(cosA * 2.98, centerY, sinA * 2.98);
    const tieEnd = new THREE.Vector3(cosA * 3.68, centerY, sinA * 3.68);
    const tieDir = tieEnd.clone().sub(tieStart);
    const tieStrut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, tieDir.length(), 10),
      titanium,
    );
    tieStrut.position.copy(tieStart).lerp(tieEnd, 0.5);
    tieStrut.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
    group.add(tieStrut);

    for (const endPt of [tieStart, tieEnd]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 10), abyssalSlate);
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
        titanium,
      );
      armBeam.position.copy(mountPt).lerp(outPos, 0.5);
      armBeam.quaternion.setFromUnitVectors(UP, armVec.clone().normalize());
      group.add(armBeam);

      const podGrp = new THREE.Group();
      podGrp.position.copy(outPos);
      podGrp.lookAt(0, centerY, 0);

      const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.52, 20), titanium);
      podBody.rotation.x = Math.PI / 2;
      podBody.castShadow = true;

      for (const fz of [-0.14, -0.05, 0.04, 0.13] as const) {
        const finRing = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.015, 8, 24), abyssalSlate);
        finRing.position.z = fz;
        podGrp.add(finRing);
      }
      const podCollarF = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 24), oceanTeal);
      podCollarF.position.z = 0.22;
      const podCollarB = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), abyssalSlate);
      podCollarB.position.z = -0.22;
      const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.10, 16), oceanTeal);
      rearCap.rotation.x = Math.PI / 2;
      rearCap.position.z = -0.28;

      const lensDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12),
        p === 1 ? amberMat : aquaMat,
      );
      lensDome.position.z = 0.25;
      lensDome.scale.set(1, 1, 0.55);

      const lensHood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.235, 0.205, 0.12, 20, 1, true),
        abyssalSlate,
      );
      lensHood.rotation.x = Math.PI / 2;
      lensHood.position.z = 0.29;

      const rotorRing = new THREE.Group();
      rotorRing.userData.noMerge = true;
      rotorRing.userData.noSpin = true;
      const rotorTorus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 28), titanium);
      rotorRing.add(rotorTorus);
      for (let rn = 0; rn < 3; rn++) {
        const ra = (rn / 3) * Math.PI * 2;
        const rFin = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.05, 0.08),
          rn === 0 ? amberMat : aquaMat,
        );
        rFin.position.set(Math.cos(ra) * 0.32, Math.sin(ra) * 0.32, 0);
        rotorRing.add(rFin);
      }
      podGrp.add(podBody, podCollarF, podCollarB, rearCap, lensDome, lensHood, rotorRing);
      group.add(podGrp);
      projectorNodes.push(rotorRing);
    }
  }

  // 5. Outer Stationary Astrolabe Meridian Ring (R = 2.94m around y = 6.28m) + Vertical Stems & Rear Spider Yoke
  const outerFrameRing = new THREE.Mesh(new THREE.TorusGeometry(2.94, 0.095, 18, 96), abyssalSlate);
  outerFrameRing.position.set(0, centerY, 0);
  outerFrameRing.castShadow = true;

  const outerFrameTeal = new THREE.Mesh(new THREE.TorusGeometry(2.81, 0.036, 12, 96), oceanTeal);
  outerFrameTeal.position.set(0, centerY, 0);
  group.add(outerFrameRing, outerFrameTeal);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const clamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.22, 0.22),
      i % 3 === 0 ? amberMat : titanium,
    );
    clamp.position.set(Math.cos(a) * 2.88, centerY + Math.sin(a) * 2.88, 0);
    clamp.rotation.z = a - Math.PI / 2;
    group.add(clamp);
  }

  const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.62, 16), abyssalSlate);
  lowerStem.position.set(0, 3.07, 0);
  const lowerBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), titanium);
  lowerBaseCollar.position.set(0, 2.82, 0);
  const lowerSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.12, 16), oceanTeal);
  lowerSaddle.position.set(0, 3.34, 0);

  const upperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.78, 16), abyssalSlate);
  upperStem.position.set(0, 9.58, 0);
  const upperSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.14, 16), oceanTeal);
  upperSaddle.position.set(0, 9.21, 0);
  const upperCrownCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.12, 16), titanium);
  upperCrownCollar.position.set(0, 9.93, 0);
  group.add(lowerStem, lowerBaseCollar, lowerSaddle, upperStem, upperSaddle, upperCrownCollar);

  // Rear structural yoke & spider cradle anchoring the hollow open Locvel emblem cleanly from behind
  const rearBearing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.32, 20), oceanTeal);
  rearBearing.rotation.x = Math.PI / 2;
  rearBearing.position.set(-0.18, centerY - 0.12, -0.34);
  const rearHubTrim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.024, 8, 24), titanium);
  rearHubTrim.position.set(-0.18, centerY - 0.12, -0.49);
  group.add(rearBearing, rearHubTrim);

  const spiderTargets = [
    new THREE.Vector3(-0.56 * 1.62, centerY + 0.02 * 1.62, -0.14),
    new THREE.Vector3(0.42 * 1.62, centerY + 0.36 * 1.62, -0.14),
    new THREE.Vector3(-0.32 * 1.62, centerY - 0.85 * 1.62, -0.14),
    new THREE.Vector3(0.62 * 1.62, centerY - 0.42 * 1.62, -0.14),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const frameCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18 + ca * 0.28, centerY - 0.12 + sa * 0.28, -0.44),
      new THREE.Vector3(ca * 1.65, centerY + sa * 1.65, -0.46),
      new THREE.Vector3(ca * 2.86, centerY + sa * 2.86, -0.34),
      new THREE.Vector3(ca * 2.94, centerY + sa * 2.94, 0),
    ]);
    const frameArm = new THREE.Mesh(new THREE.TubeGeometry(frameCurve, 18, 0.052, 10, false), titanium);
    group.add(frameArm);

    const mountStrut = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18 + ca * 0.24, centerY - 0.12 + sa * 0.24, -0.38),
      spiderTargets[i],
    ]);
    const strutMesh = new THREE.Mesh(new THREE.TubeGeometry(mountStrut, 10, 0.038, 8, false), oceanTeal);
    group.add(strutMesh);
  }

  // 6. CENTERPIECE: Sculpted 3D Real Locvel Open Shield, Glass `L`, Leaf-Wing & Amber Vein (`image_5f231282.png`)
  const { emblem } = buildRealLocvelLogo3D(textures, 1.62);
  emblem.position.set(0, centerY, 0);
  group.add(emblem);

  // 7. Coplanar Concentric Counter-Rotating Warm-Amber & Glacier-Aqua Acoustic Gimbal Rings (R=2.26m & R=2.58m)
  const gimbalAnchor = new THREE.Group();
  gimbalAnchor.position.set(0, centerY, 0);
  gimbalAnchor.userData.noMerge = true;
  gimbalAnchor.userData.noSpin = true;

  const gimbalRingA = new THREE.Group();
  gimbalRingA.userData.noMerge = true;
  const torusA = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.03, 14, 96), amberMat);
  gimbalRingA.add(torusA);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), titanium);
    node.position.set(Math.cos(a) * 2.26, Math.sin(a) * 2.26, 0);
    gimbalRingA.add(node);
  }

  const gimbalRingB = new THREE.Group();
  gimbalRingB.userData.noMerge = true;
  const torusB = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.032, 14, 96), aquaMat);
  gimbalRingB.add(torusB);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.068, 0),
      i % 2 === 0 ? amberMat : seafoamMat,
    );
    node.position.set(Math.cos(a) * 2.58, Math.sin(a) * 2.58, 0);
    gimbalRingB.add(node);
  }
  gimbalAnchor.add(gimbalRingA, gimbalRingB);
  group.add(gimbalAnchor);

  // 8. Crowning Sovereign Acoustic-Vault Crystal Beacon & Governance Armillary (y = 9.96 .. 12.28m)
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.0, 0.34, 24), abyssalSlate);
  crownBase.position.y = 10.12;
  const tealCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.72, 0.14, 24), oceanTeal);
  tealCollar.position.y = 10.31;
  group.add(crownBase, tealCollar);

  // Turned 48-segment ribbed Glacier-Titanium Cryptographic Seal Socket + 16 ocean-teal studs
  const sealPts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = t * 0.54;
    const wave = Math.sin(t * Math.PI * 7) * 0.028;
    sealPts.push(new THREE.Vector2(0.46 + wave, y));
  }
  sealPts.push(new THREE.Vector2(0.51, 0.56), new THREE.Vector2(0.001, 0.56));
  const crownSocket = new THREE.Mesh(new THREE.LatheGeometry(sealPts, 48), titanium);
  crownSocket.position.y = 10.32;
  crownSocket.castShadow = true;
  group.add(crownSocket);

  for (let r = 0; r < 16; r++) {
    const ra = (r / 16) * Math.PI * 2;
    const stud = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 6, 6),
      r % 4 === 0 ? amberMat : oceanTeal,
    );
    stud.position.set(Math.cos(ra) * 0.515, 10.85, Math.sin(ra) * 0.515);
    group.add(stud);
  }

  // Smooth 64-radial Translucent Glacier-Aqua Crystal Vault Dome housing an Amber Acoustic Double-Helix
  const vaultDomePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const y = t * 1.48;
    let r = 0.48;
    if (t < 0.25) {
      const k = t / 0.25;
      r = 0.46 + 0.14 * (k * k);
    } else if (t < 0.65) {
      const k = (t - 0.25) / 0.4;
      r = 0.60 + 0.24 * Math.sin(k * Math.PI * 0.55);
    } else {
      const k = (t - 0.65) / 0.35;
      r = Math.max(0.001, 0.84 * Math.cos(k * Math.PI * 0.5));
    }
    vaultDomePts.push(new THREE.Vector2(r, y));
  }
  const vaultGlassMat = getCachedMaterial(textures, 'oss-locvel-vault-glass-smooth-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x99f6e4,
      transparent: true,
      opacity: 0.26,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const vaultDome = new THREE.Mesh(new THREE.LatheGeometry(vaultDomePts, 64), vaultGlassMat);
  vaultDome.position.y = 10.86;
  vaultDome.userData.noMerge = true;
  group.add(vaultDome);

  // Internal titanium cradle & warm glowing Amber-Orange + Aqua Encrypted Acoustic Helix Core
  const coreStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.42, 12), titanium);
  coreStem.position.y = 11.06;
  const coreBead = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 12), oceanTeal);
  coreBead.position.y = 11.26;
  group.add(coreStem, coreBead);

  const coreAuraOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.18, depthWrite: false }),
  );
  coreAuraOrb.position.y = 11.64;
  group.add(coreAuraOrb);

  const helixA: THREE.Vector3[] = [];
  const helixB: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const a = t * Math.PI * 5;
    const y = 11.12 + t * 0.88;
    const rad = Math.sin(t * Math.PI) * 0.24;
    helixA.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
    helixB.push(new THREE.Vector3(Math.cos(a + Math.PI) * rad, y, Math.sin(a + Math.PI) * rad));
  }
  const strandA = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixA), 64, 0.022, 8, false),
    amberMat,
  );
  const strandB = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixB), 64, 0.022, 8, false),
    aquaMat,
  );
  group.add(strandA, strandB);

  // Dual-Ring Astronomical Armillary Halo orbiting the Sovereign Vault Crown
  const crownHalo = new THREE.Group();
  crownHalo.position.y = 11.72;
  crownHalo.userData.noMerge = true;
  crownHalo.userData.noSpin = true;
  const crownHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.024, 10, 56), titanium);
  crownHaloRing.rotation.x = 0.62;
  const crownHaloInner = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.015, 8, 48), amberMat);
  crownHaloInner.rotation.x = -0.58;
  crownHalo.add(crownHaloRing, crownHaloInner);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.068, 0),
      k % 2 === 0 ? amberMat : aquaMat,
    );
    spark.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18 * Math.sin(0.62), Math.sin(a) * 1.18 * Math.cos(0.62));
    crownHalo.add(spark);
  }
  group.add(crownHalo);

  gimbalAnchor.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    gimbalRingA.rotation.z = t * 0.42;
    gimbalRingB.rotation.z = -t * 0.28;
    crownHalo.rotation.y = t * 0.72;
    for (let s = 0; s < projectorNodes.length; s++) {
      projectorNodes[s].rotation.z = t * (s === 0 ? 0.95 : -0.95);
    }
    for (let c = 0; c < acousticChimes.length; c++) {
      const pulse = 0.88 + 0.16 * Math.sin(t * 2.4 + c * 0.9);
      acousticChimes[c].scale.y = pulse;
    }
  };
  animatedNodes.push(gimbalAnchor, crownHalo, ...projectorNodes, ...acousticChimes);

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

function getLayaEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-laya-eng-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#09131f', '#040911', '#3882f6');

    ctx.strokeStyle = 'rgba(56, 130, 246, 0.09)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    ctx.fillStyle = '#0c1218';
    ctx.beginPath();
    ctx.arc(88, 86, 39, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    drawLayaSpiralLogo2D(ctx, 88, 86, 26);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, '323 MERGED PRs · 533 COMMITS', 146, 72, 326, 'monospace', 16, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'NandhaKishorM / laya', 146, 110, 326, 'Georgia, serif', 24, 'bold');

    ctx.fillStyle = '#0c182a';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#93c5fd';
    fitCenterText(ctx, 'SYSTEM 1 DECISION ENGINE · 100+ LANGUAGES', 256, 174, 396, 'monospace', 12, 'bold');

    ctx.fillStyle = '#08101c';
    ctx.beginPath();
    ctx.arc(126, 248, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3882f6';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawLayaSpiralLogo2D(ctx, 126, 248, 29);

    const layaRows: Array<[string, string, string]> = [
      ['#339/#520', 'laya-ts batch parity & evals', '#60a5fa'],
      ['PR #513', 'MCP predict_batch & route_batch', '#34d399'],
      ['PR #497', 'predict_long windowed router', '#38bdf8'],
      ['#1476/#1519', 'Fail-closed refusal & translation', '#a7f3d0'],
    ];
    layaRows.forEach(([tag, label, col], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#11223a';
      ctx.fillRect(198, ry - 12, 252, 23);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.38)';
      ctx.strokeRect(198, ry - 12, 252, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 206, ry + 3, 72, 'monospace', 11, 'bold');
      ctx.fillStyle = '#f1f5f9';
      fitCenterText(ctx, label, 280, ry + 3, 164, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['laya (322)', 'Choice · Score · Yes/No · Calibration', '#60a5fa'],
      ['vegaml (1)', 'PR #41 Prose-safe `=` CLI parsing', '#34d399'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0e1b2f';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.40)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 96, 'monospace', 14, 'bold');
      ctx.fillStyle = '#f1f5f9';
      fitCenterText(ctx, desc, 162, y + 3, 292, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

function getMetaEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-meta-eng-plaque-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#07142b', '#030916', '#0082fb');

    ctx.strokeStyle = 'rgba(0, 130, 251, 0.11)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawMetaLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#93c5fd';
    fitCenterText(ctx, '18 MERGED PRs · 90.9k ★', 146, 72, 326, 'monospace', 16, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'Meta · 4 Repositories', 146, 110, 326, 'Georgia, serif', 24, 'bold');

    ctx.fillStyle = '#091a36';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#0082fb';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#bfdbfe';
    fitCenterText(ctx, 'CORE PARSING, ACCESSIBILITY & AST REFACTORING', 256, 174, 396, 'monospace', 12, 'bold');

    drawMetaLogo2D(ctx, 126, 248, 92);

    const metaRows: Array<[string, string, string]> = [
      ['astryx (13)', 'Parser, diagnostics & runtime edge', '#38bdf8'],
      ['lexical (3)', 'Rich-text editor a11y & selection', '#60a5fa'],
      ['PR #755', 'jscodeshift AST transform parity', '#93c5fd'],
      ['PR #2762', 'prophet seasonal forecast guard', '#a5b4fc'],
    ];
    metaRows.forEach(([tag, label, col], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#0e2446';
      ctx.fillRect(198, ry - 12, 252, 23);
      ctx.strokeStyle = 'rgba(0, 130, 251, 0.42)';
      ctx.strokeRect(198, ry - 12, 252, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 206, ry + 3, 72, 'monospace', 11, 'bold');
      ctx.fillStyle = '#f1f5f9';
      fitCenterText(ctx, label, 280, ry + 3, 164, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['TOTALS', '18 Merged PRs · 19 Commits across Meta', '#38bdf8'],
      ['FOCUS', 'TypeScript · Python · Compilers & A11y', '#60a5fa'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0c1f3d';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(0, 130, 251, 0.44)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 14, 'bold');
      ctx.fillStyle = '#f1f5f9';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.26,
      roughness: 0.34,
      metalness: 0.24,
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
 * Crowning 3D Kinetic Laya Spiral Astrolabe (`nandhakishorm`):
 * Uniform Sovereign Astrolabe architecture (R = 1.66m) framing the exact 3D Laya Spiral Medallion.
 */
function buildLayaSovereignAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const cobaltGlow = getAccentMat(textures, entry.accent, 0.94, 0.20, 0.16);
  const emeraldGlow = getAccentMat(textures, '#10b981', 0.88, 0.18, 0.16);
  const skyGlow = getAccentMat(textures, '#60a5fa', 0.88, 0.16, 0.16);
  const whiteGlow = getAccentMat(textures, '#e2e8f0', 0.86, 0.12, 0.16);

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Cobalt-Azure Trunnion Wings
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);
    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;
    const wingInlay = new THREE.Mesh(wingInlayGeo, cobaltGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;
    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);
    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), emeraldGlow);
    tipGem.position.set(sx * 2.21, 0, 0);
    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);
    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Clockwork Spur Gears + 4 Pairs of 12T Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), cobaltGlow));
  const gemSet = [cobaltGlow, emeraldGlow, skyGlow, whiteGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? cobaltGlow : emeraldGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Real 3D Laya Spiral Medallion sized to seat inside R = 1.05m gear aperture
  const { medallion } = buildRealLayaLogo3D(textures, mats, 0.52);
  crestGroup.add(medallion);

  // 5. Crowning Caged Cobalt Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, cobaltGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Sovereign `org-stele` Monument for `NandhaKishorM / laya` (323 Merged PRs):
 * Matches all 18 uniform upstream PR court monuments (`r <= 2.34m` octagonal dais, 4 corner bollards,
 * buttressed stele core, front/rear 1.24m plaques, brass picture-lights, R = 1.66m kinetic Laya astrolabe,
 * and 0.94-scale Fingerprint Verification Pillar).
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
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const softBulbMat = getSoftGalleryBulbMat(textures);
  const cobaltAccent = getAccentMat(textures, entry.accent, 0.94, 0.20, 0.16);
  const emeraldAccent = getAccentMat(textures, '#10b981', 0.88, 0.18, 0.16);
  const skyAccent = getAccentMat(textures, '#60a5fa', 0.88, 0.16, 0.16);
  const mintAccent = getAccentMat(textures, '#34d399', 0.88, 0.16, 0.16);

  // 1. Stepped Octagonal Basalt, Brass & Cobalt-Azure Sanctuary Dais (r <= 2.34m)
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
  const tier2EmeraldGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), emeraldAccent);
  tier2EmeraldGlow.rotation.x = Math.PI / 2;
  tier2EmeraldGlow.position.y = 0.245;
  const tier2CobaltGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), cobaltAccent);
  tier2CobaltGlow.rotation.x = Math.PI / 2;
  tier2CobaltGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2EmeraldGlow, tier2CobaltGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? cobaltAccent : emeraldAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Cobalt & Emerald Telemetry Gauge Bars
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [cobaltAccent, emeraldAccent, skyAccent, mintAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Laya Plaque & Rear Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getLayaEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Linear Museum Brass Picture-Light Hoods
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

  // 3. Stepped Basalt & Brass Entablature + 4-Strut Astrolabe Cradle (y = 2.44 .. 3.38m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.06), darkBasalt);
  capLower.position.y = 2.51;
  capLower.castShadow = true;
  const capBrass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 1.14), cleanBrass);
  capBrass.position.y = 2.63;
  capBrass.castShadow = true;
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.96), darkBasalt);
  capTop.position.y = 2.75;
  const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.08, 16), cleanBrass);
  ringCollar.position.y = 2.86;
  const neonBaseGlow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 36), cobaltAccent);
  neonBaseGlow.rotation.x = Math.PI / 2;
  neonBaseGlow.position.y = 2.88;
  group.add(capLower, capBrass, capTop, ringCollar, neonBaseGlow);

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic Laya Spiral Astrolabe
  const { crestGroup, onUpdate } = buildLayaSovereignAstrolabe(textures, mats, entry);
  crestGroup.position.set(0, centerY, 0);
  crestGroup.userData.onEnvironmentUpdate = onUpdate;
  animatedNodes.push(crestGroup);
  group.add(crestGroup);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 2.5, 6.8, 2.5, 3.4));
  root.add(group);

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
 * Sculpted 3D Vertex-Colored Official Meta Mobius Infinity Ribbon Geometry:
 * Shades the under-crossing fold in deep cobalt (#0046ba) and sweeps smoothly through signature
 * Meta Cobalt (#0064e0) to vivid Meta Azure (#0082fb / #189cff) across the front crossover & upper arches.
 */
function createMetaMobiusRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  tubeRadius: number,
  radialSegments: number,
): THREE.TubeGeometry {
  const geo = new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, radialSegments, true);
  geo.scale(1, 1, 0.48);

  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const cDeep = new THREE.Color(0x0046ba);
  const cMid = new THREE.Color(0x0064e0);
  const cVivid = new THREE.Color(0x0082fb);
  const cBright = new THREE.Color(0x189cff);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    // Depth cue at crossover: back strand darker cobalt, front strand bright vivid azure
    const crossFocus = Math.exp(-(x * x + y * y) / 0.055);
    const depthT = THREE.MathUtils.clamp((z + 0.032) / 0.064, 0, 1);

    // Outer loop gradient + upper highlight
    const sweepT = THREE.MathUtils.clamp((x + 0.56) / 1.12, 0, 1);
    tmp.copy(cMid).lerp(cVivid, sweepT * 0.72 + THREE.MathUtils.clamp(y * 0.6 + 0.25, 0, 0.28));

    if (crossFocus > 0.05) {
      const target = depthT >= 0.5 ? cBright : cDeep;
      const blend = crossFocus * (depthT >= 0.5 ? 0.65 : 0.88);
      tmp.lerp(target, blend);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Crowning 3D Kinetic Meta Sovereign Astrolabe (`meta`):
 * - Midnight Sapphire Slate (`#0a1628`), Brushed Titanium (`#d4dde8`), Anodized Meta Cobalt (`#0064e0`),
 *   and Porcelain Ceramic White (`#f6f9fc`) precision astronomical chassis (`R = 1.66m`)
 * - 36 radial index lugs + East/West CNC Titanium & Cobalt Trunnion Wings + 4 Twin-Arched Titanium Suspension Bridges
 * - Counter-rotating 40T Brushed-Titanium & 32T Anodized-Cobalt Spur Gears + 12T Idler Pinions
 * - 3 concentric kinetic rings (including 4-shuttle `relayRing` representing astryx, lexical, jscodeshift, prophet)
 * - Centerpiece: Double-Sided Porcelain-White Rounded-Square Tile framed in Brushed Titanium & Anodized Cobalt,
 *   bearing the full-relief sculpted 3D Vertex-Colored Official Meta Mobius Infinity Mark on both faces!
 */
function buildMetaSovereignAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;

  const titanium = getMetaTitaniumMat(textures);
  const midnightSlate = getMetaObsidianSlateMat(textures);
  const cobaltMat = getMetaCobaltAnodizedMat(textures);
  const porcelainMat = getMetaPorcelainWhiteMat(textures);

  // Calibrated sapphire emissives to avoid dusk UnrealBloomPass whiteout
  const sapphireGlow = getAccentMat(textures, entry.accent, 0.48, 0.24, 0.18);
  const azureGlow = getAccentMat(textures, '#189cff', 0.42, 0.20, 0.18);
  const cobaltGlow = getAccentMat(textures, '#0064e0', 0.46, 0.26, 0.20);
  const iceAccentGlow = getAccentMat(textures, '#93c5fd', 0.36, 0.18, 0.18);

  const metaRibbonMat = getCachedMaterial(textures, 'oss-meta-mobius-ribbon-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: new THREE.Color(0x0046a8),
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );

  const shadowTrackMat = getCachedMaterial(textures, 'oss-meta-porcelain-shadow-track-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xcbd8ea,
      roughness: 0.38,
      metalness: 0.26,
    }),
  );

  // 1. Outer Midnight-Sapphire Slate, Brushed-Titanium & Anodized-Cobalt Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), midnightSlate);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), titanium);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), titanium);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.016, 8, 72), cobaltMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.016, 8, 72), cobaltMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const isMedium = i % 3 === 0;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.090 : isMedium ? 0.048 : 0.024, isMajor ? 0.158 : isMedium ? 0.095 : 0.055, isMajor ? 0.205 : 0.15),
      isMajor ? cobaltMat : isMedium ? titanium : porcelainMat,
    );
    lug.position.set(Math.cos(a) * 1.66, Math.sin(a) * 1.66, 0);
    lug.rotation.z = a - Math.PI / 2;
    crestGroup.add(lug);

    if (isMajor) {
      for (const sz of [-1, 1] as const) {
        const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), sapphireGlow);
        jewel.position.set(Math.cos(a) * 1.66, Math.sin(a) * 1.66, sz * 0.112);
        crestGroup.add(jewel);
      }
    }
  }

  // East/West CNC Brushed-Titanium & Anodized-Cobalt Trunnion Wings (`3 & 9 o'clock`)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), titanium);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cobaltMat);
    bridge.position.set(sx * 1.92, 0, 0);
    const wing = new THREE.Mesh(wingGeo, titanium);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;
    const wingInlay = new THREE.Mesh(wingInlayGeo, sapphireGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;
    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cobaltMat);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);
    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), azureGlow);
    tipGem.position.set(sx * 2.21, 0, 0);
    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), porcelainMat);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), porcelainMat);
    botPin.position.set(sx * 1.86, -0.36, 0);
    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Brushed-Titanium Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.22, 12), cobaltMat);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), titanium);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), titanium));
    }
  }

  // 2. Twin Counter-Rotating Clockwork Spur Gears (40T Titanium & 32T Anodized Cobalt) + 4 Pairs of 12T Idler Pinions
  const outerGearGeo = createSpurGearGeometry(1.05, 1.14, 1.21, 40, 0.032);
  outerGearGeo.translate(0, 0, -0.016);
  const outerGear = new THREE.Mesh(outerGearGeo, titanium);
  outerGear.position.z = -0.11;

  const innerGearGeo = createSpurGearGeometry(1.05, 1.13, 1.19, 32, 0.032);
  innerGearGeo.translate(0, 0, -0.016);
  const innerGear = new THREE.Mesh(innerGearGeo, cobaltMat);
  innerGear.position.z = 0.11;
  crestGroup.add(outerGear, innerGear);

  const idlerPinionGeo = createSpurGearGeometry(0.028, 0.088, 0.118, 12, 0.03);
  idlerPinionGeo.translate(0, 0, -0.015);
  const idlerPinions: THREE.Mesh[] = [];
  for (let p = 0; p < 4; p++) {
    const pa = (p / 4) * Math.PI * 2;
    for (const sz of [-1, 1] as const) {
      const pinion = new THREE.Mesh(idlerPinionGeo, sz < 0 ? cobaltMat : titanium);
      pinion.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), midnightSlate);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      crestGroup.add(pinion, axle);
      idlerPinions.push(pinion);
    }
  }

  // 3. Concentric Coplanar Kinetic Gimbal Rings + Inner 4-Repo Relay Track (`r = 1.00m`)
  const relayRing = new THREE.Group();
  relayRing.add(new THREE.Mesh(new THREE.TorusGeometry(1.00, 0.013, 8, 64), midnightSlate));
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2;
    const shuttle = new THREE.Group();
    shuttle.position.set(Math.cos(sa) * 1.00, Math.sin(sa) * 1.00, 0);
    const shuttleCollar = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 8, 18), titanium);
    const shuttleCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      s % 2 === 0 ? sapphireGlow : porcelainMat,
    );
    shuttle.add(shuttleCollar, shuttleCore);
    relayRing.add(shuttle);
  }
  crestGroup.add(relayRing);

  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), titanium));
  const gemSet = [sapphireGlow, azureGlow, cobaltGlow, iceAccentGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
    gem.position.set(Math.cos(ka) * 1.32, Math.sin(ka) * 1.32, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 18), cobaltMat);
    bezel.position.copy(gem.position);
    ringA.add(gem, bezel);
  }

  const ringB = new THREE.Group();
  ringB.position.z = -0.035;
  ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.018, 10, 64), cobaltMat));
  for (let k = 0; k < 12; k++) {
    const ka = (k / 12) * Math.PI * 2;
    const node = new THREE.Mesh(
      k % 3 === 0 ? new THREE.CylinderGeometry(0.026, 0.026, 0.075, 8) : new THREE.SphereGeometry(0.024, 10, 10),
      k % 3 === 0 ? titanium : k % 2 === 0 ? porcelainMat : azureGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Porcelain-White Rounded-Square Meta Tile (`#f6f9fc`) + Sculpted 3D Meta Mobius Ribbon
  const medallion = new THREE.Group();
  medallion.userData.noMerge = true;
  const halfCard = 0.695;
  const cornerR = 0.165;

  const tileGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 18,
  });
  tileGeo.translate(0, 0, -0.06);
  const tileMesh = new THREE.Mesh(tileGeo, porcelainMat);
  tileMesh.castShadow = true;
  tileMesh.receiveShadow = true;
  medallion.add(tileMesh);

  // Stepped Brushed-Titanium outer bezel frame around the Porcelain tile
  const frameOuter = makeRoundedSquareShape(halfCard + 0.062, cornerR + 0.03);
  const frameHole = makeRoundedSquareShape(halfCard - 0.01, cornerR - 0.01);
  frameOuter.holes.push(frameHole);
  const frameGeo = new THREE.ExtrudeGeometry(frameOuter, {
    depth: 0.168,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.013,
    bevelSegments: 2,
    curveSegments: 18,
  });
  frameGeo.translate(0, 0, -0.084);
  const frameMesh = new THREE.Mesh(frameGeo, titanium);
  frameMesh.castShadow = true;
  medallion.add(frameMesh);

  // Crisp Anodized Meta Cobalt hairline inner reveal liner
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.034, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  medallion.add(new THREE.Mesh(linerGeo, cobaltMat));

  // Pre-build high-relief 3D vertex-colored official Meta Mobius Infinity loop + recessed shadow track
  const metaPts3D = sampleMetaLogoCenterline3D(0.57, 0.56, 0.056, 14);
  const metaCurve = new THREE.CatmullRomCurve3(metaPts3D, true, 'centripetal', 0.5);
  const metaRibbonGeo = createMetaMobiusRibbonGeometry(metaCurve, 128, 0.055, 16);
  const metaShadowBedGeo = new THREE.TubeGeometry(metaCurve, 96, 0.060, 12, true);
  metaShadowBedGeo.scale(1, 1, 0.24);

  const buildMetaReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Fine engraved precision dial graduation rings & 12 bezel ticks on the porcelain face (3D torus wires prevent coplanar Z-fighting)
    const dialOuter = new THREE.Mesh(new THREE.TorusGeometry(0.518, 0.0045, 6, 48), shadowTrackMat);
    dialOuter.position.z = 0.001;
    const dialInner = new THREE.Mesh(new THREE.TorusGeometry(0.428, 0.0045, 6, 48), shadowTrackMat);
    dialInner.position.z = 0.001;
    face.add(dialOuter, dialInner);

    for (let t = 0; t < 12; t++) {
      const ta = (t / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(t % 3 === 0 ? 0.014 : 0.008, t % 3 === 0 ? 0.036 : 0.022, 0.012),
        t % 3 === 0 ? cobaltMat : shadowTrackMat,
      );
      tick.position.set(Math.cos(ta) * 0.555, Math.sin(ta) * 0.555, 0.002);
      tick.rotation.z = ta - Math.PI / 2;
      face.add(tick);
    }

    // Cool recessed shadow track directly beneath the floating 3D Meta loop
    const bed = new THREE.Mesh(metaShadowBedGeo, shadowTrackMat);
    bed.position.z = 0.003;

    // 3D Sculpted Official Meta Mobius Ribbon (entire loop clears porcelain tile cleanly without rear clipping)
    const ribbon = new THREE.Mesh(metaRibbonGeo, metaRibbonMat);
    ribbon.position.z = 0.084;
    ribbon.castShadow = true;
    ribbon.userData.noMerge = true;

    face.add(bed, ribbon);

    // 4 machined brushed-titanium hex anchor bolts in rounded porcelain tile corners
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), titanium);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.006);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildMetaReliefFace();
  frontFace.position.z = 0.082;
  const backFace = buildMetaReliefFace();
  backFace.position.z = -0.082;
  backFace.rotation.y = Math.PI;
  medallion.add(frontFace, backFace);
  crestGroup.add(medallion);

  // 5. Crowning Gentle Caged Sapphire Crystal Lantern Finial + Anodized Cobalt Volute Scroll Brackets
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.14, 12), titanium);
  crownCap.position.y = 1.78;
  for (const sx of [-1, 1] as const) {
    const voluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.34, 1.70, 0),
      new THREE.Vector3(sx * 0.26, 1.82, 0),
      new THREE.Vector3(sx * 0.16, 1.76, 0),
    ]);
    crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(voluteCurve, 10, 0.022, 8, false), cobaltMat));
  }
  const lanternFinial = buildCagedCrystalLantern(
    textures,
    mats,
    sapphireGlow,
    0.88,
    true,
    true,
    titanium,
    midnightSlate,
    true,
  );
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    relayRing.rotation.z = t * 0.42;
    ringA.rotation.z = -t * 0.30;
    ringB.rotation.z = t * 0.36;
  };

  void mats;
  return { crestGroup, onUpdate };
}

/**
 * Sovereign `org-stele` Monument for `Meta` (18 Merged PRs):
 * Complete Meta Brand Palette — Porcelain Ceramic White (`#f6f9fc`), Brushed Titanium (`#d4dde8`),
 * Anodized Meta Cobalt (`#0064e0`), Midnight Sapphire Slate (`#0a1628`), and Signature Meta Blue (`#0082fb`),
 * featuring stepped octagonal sanctuary dais, 4 corner sapphire bollard lanterns, buttressed monolith
 * with swept fiber-optic conduits & 8 repo telemetry bars, titanium-framed front & rear plaques with cool daylight
 * picture lights, crowning R = 1.66m kinetic Meta Astrolabe, and Meta-themed Fingerprint Verification Pillar.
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
  const titanium = getMetaTitaniumMat(textures);
  const midnightSlate = getMetaObsidianSlateMat(textures);
  const cobaltMat = getMetaCobaltAnodizedMat(textures);
  const porcelainMat = getMetaPorcelainWhiteMat(textures);

  const softCoolBulbMat = getCachedMaterial(textures, 'oss-meta-cool-bulb-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.0,
    }),
  );

  const sapphireAccent = getAccentMat(textures, entry.accent, 0.48, 0.24, 0.18);
  const azureAccent = getAccentMat(textures, '#189cff', 0.44, 0.20, 0.18);
  const cobaltAccent = getAccentMat(textures, '#0064e0', 0.46, 0.26, 0.20);
  const iceAccent = getAccentMat(textures, '#93c5fd', 0.36, 0.18, 0.18);

  // 1. Stepped Octagonal Midnight-Sapphire, Brushed-Titanium & Porcelain-White Sanctuary Dais (r <= 2.34m)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.34, 0.20, 8), midnightSlate);
  tier1.position.y = 0.10;
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  const tier1Rim = new THREE.Mesh(new THREE.CylinderGeometry(2.10, 2.18, 0.05, 8), porcelainMat);
  tier1Rim.position.y = 0.22;
  const tier1RimTrim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.018, 8, 8), titanium);
  tier1RimTrim.rotation.x = Math.PI / 2;
  tier1RimTrim.position.y = 0.246;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.76, 0.18, 8), midnightSlate);
  tier2.position.y = 0.32;
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  const tier2CobaltGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), cobaltAccent);
  tier2CobaltGlow.rotation.x = Math.PI / 2;
  tier2CobaltGlow.position.y = 0.247;
  const tier2SapphireGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), sapphireAccent);
  tier2SapphireGlow.rotation.x = Math.PI / 2;
  tier2SapphireGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), midnightSlate);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), titanium);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), porcelainMat);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2CobaltGlow, tier2SapphireGlow, tier3Plate, tier3Rim, tier3Inlay);

  for (let i = 0; i < 8; i++) {
    const aFlat = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.16), cobaltMat);
    gusset.position.set(Math.cos(aFlat) * 1.72, 0.26, Math.sin(aFlat) * 1.72);
    gusset.rotation.y = -aFlat + Math.PI / 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 6), titanium);
    bolt.position.set(Math.cos(aFlat) * 1.94, 0.25, Math.sin(aFlat) * 1.94);

    const aAxis = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.40), titanium);
    spoke.position.set(Math.cos(aAxis) * 1.15, 0.463, Math.sin(aAxis) * 1.15);
    spoke.rotation.y = -aAxis + Math.PI / 2;
    group.add(gusset, bolt, spoke);
  }

  for (let c = 0; c < 4; c++) {
    const ba = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(ba) * 1.94;
    const bz = Math.sin(ba) * 1.94;
    const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.04, 8), titanium);
    bFoot.position.set(bx, 0.22, bz);
    const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.34, 8), midnightSlate);
    bPed.position.set(bx, 0.38, bz);
    const bCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 8, 16), porcelainMat);
    bCollar.rotation.x = Math.PI / 2;
    bCollar.position.set(bx, 0.40, bz);
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.05, 8), titanium);
    bCap.position.set(bx, 0.57, bz);
    const bollardLantern = buildCagedCrystalLantern(
      textures,
      mats,
      c % 2 === 0 ? sapphireAccent : azureAccent,
      0.52,
      true,
      false,
      titanium,
      midnightSlate,
      true,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Midnight-Sapphire Monolith + Swept Cobalt Conduits + 8 Repo Telemetry Gauge Bars
  const steleCore = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.98, 0.84), midnightSlate);
  steleCore.position.y = 1.45;
  steleCore.castShadow = true;
  steleCore.receiveShadow = true;
  group.add(steleCore);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.02, 0.16), titanium);
      pilaster.position.set(sx * 0.68, 1.45, sz * 0.42);
      pilaster.castShadow = true;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.88, 0.22), cobaltMat);
      fin.position.set(sx * 0.74, 1.45, sz * 0.44);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), porcelainMat);
      boot.position.set(sx * 0.68, 0.54, sz * 0.42);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.20), titanium);
      cap.position.set(sx * 0.68, 2.40, sz * 0.42);
      group.add(pilaster, fin, boot, cap);

      // Swept cobalt fiber-optic conduit rising along outer pilaster edge into the entablature
      const conduitCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.79, 0.64, sz * 0.45),
        new THREE.Vector3(sx * 0.85, 1.45, sz * 0.48),
        new THREE.Vector3(sx * 0.77, 2.34, sz * 0.44),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 12, 0.015, 8, false), sapphireAccent));
    }

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), midnightSlate);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), titanium);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), porcelainMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [sapphireAccent, azureAccent, cobaltAccent, iceAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), titanium);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), porcelainMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Meta Plaque & Rear Engineering Blueprint Plaque (Brushed Titanium mitered rails)
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, titanium, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getMetaEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, titanium, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Linear Brushed-Titanium Picture-Light Hoods (Cool Daylight Illumination)
  for (const sz of [-1, 1] as const) {
    for (const lx of [-0.36, 0.36] as const) {
      const wallFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.03, 10), titanium);
      wallFlange.rotation.x = Math.PI / 2;
      wallFlange.position.set(lx, 2.38, sz * 0.40);
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 2.38, sz * 0.39),
        new THREE.Vector3(lx, 2.40, sz * 0.58),
        new THREE.Vector3(lx, 2.26, sz * 0.68),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.018, 8, false), titanium);
      group.add(arm, wallFlange);
    }
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.10), titanium);
    hood.position.set(0, 2.25, sz * 0.68);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8), softCoolBulbMat);
    bulb.rotation.z = Math.PI / 2;
    bulb.position.set(0, 2.225, sz * 0.68);
    for (const capX of [-0.46, 0.46] as const) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.11), cobaltMat);
      endCap.position.set(capX, 2.24, sz * 0.68);
      group.add(endCap);
    }
    group.add(hood, bulb);
    addBeaconLightAnchor(group, 0, 2.04, sz * 0.96, 0x93c5fd, 4.8, 0.34);
  }

  // 3. Stepped Midnight-Sapphire, Brushed-Titanium & Porcelain-White Entablature + 4-Strut Astrolabe Cradle
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.06), midnightSlate);
  capLower.position.y = 2.51;
  capLower.castShadow = true;
  const capTitanium = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 1.14), titanium);
  capTitanium.position.y = 2.63;
  capTitanium.castShadow = true;
  const capPorcelain = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.96), porcelainMat);
  capPorcelain.position.y = 2.75;
  const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.08, 16), cobaltMat);
  ringCollar.position.y = 2.86;
  const neonBaseGlow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 36), sapphireAccent);
  neonBaseGlow.rotation.x = Math.PI / 2;
  neonBaseGlow.position.y = 2.88;
  group.add(capLower, capTitanium, capPorcelain, ringCollar, neonBaseGlow);

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), titanium);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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
    const strut = new THREE.Mesh(new THREE.TubeGeometry(cradleCurve, 12, 0.036, 8, false), titanium);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.10, 10), midnightSlate);
    socket.position.set(cx, 2.88, cz);
    const ringCuff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), cobaltMat);
    ringCuff.position.set(cx * 1.82, 3.38, 0);
    group.add(strut, socket, ringCuff);
  }
  const centerPedestalStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.24, 14), midnightSlate);
  centerPedestalStem.position.y = 2.96;
  const stemCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.07, 14), titanium);
  stemCollar.position.y = 3.04;
  group.add(centerPedestalStem, stemCollar);

  // 4. Crowning Double-Sided 3D Kinetic Meta Sovereign Astrolabe
  const { crestGroup, onUpdate } = buildMetaSovereignAstrolabe(textures, mats, entry);
  crestGroup.position.set(0, centerY, 0);
  crestGroup.userData.onEnvironmentUpdate = onUpdate;
  animatedNodes.push(crestGroup);
  group.add(crestGroup);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 2.5, 6.8, 2.5, 3.4));
  root.add(group);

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
      // Official 3D Apple Precision Cupertino Astrolabe
      const built = buildApplePrecisionAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'microsoft': {
      // Official Microsoft 4-Pane Luminous Kinetic Window Quad matching image_518751bb.png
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
      // Official 3D freeCodeCamp Kinetic Campfire Flame Astrolabe
      const built = buildFreeCodeCampFlameAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'public-apis': {
      // Official 3D Kinetic public-apis Porcelain & Cerulean-Cyan Identicon Index Astrolabe
      const built = buildPublicApisIndexAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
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
      // Official Odysseus 2-tone Coral-Terracotta Sailboat & Wave Crest (`image_0b40d477.png`)
      const coralMat = getAccentMat(textures, '#e16b6d', 0.68, 0.16, 0.14);
      const deepCoralMat = getAccentMat(textures, '#9c4648', 0.42, 0.22, 0.22);
      const mainSail = new THREE.Shape();
      mainSail.moveTo(0.08, 0.39);
      mainSail.lineTo(-0.32, -0.12);
      mainSail.lineTo(0.08, -0.12);
      mainSail.closePath();
      const jibSail = new THREE.Shape();
      jibSail.moveTo(0.08, 0.20);
      jibSail.lineTo(0.38, -0.12);
      jibSail.lineTo(0.08, -0.12);
      jibSail.closePath();
      const mainGeo = new THREE.ExtrudeGeometry(mainSail, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.01, bevelSegments: 2 });
      mainGeo.translate(0, 0, -0.07);
      const jibGeo = new THREE.ExtrudeGeometry(jibSail, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2 });
      jibGeo.translate(0, 0, -0.06);
      const waveCurve = new THREE.SplineCurve([
        new THREE.Vector2(-0.42, -0.22),
        new THREE.Vector2(-0.26, -0.13),
        new THREE.Vector2(-0.08, -0.20),
        new THREE.Vector2(0.16, -0.28),
        new THREE.Vector2(0.44, -0.195),
      ]);
      const waveGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(waveCurve.getPoints(28), 0.048, 8), {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      waveGeo.translate(0, 0, -0.07);
      g.add(new THREE.Mesh(mainGeo, coralMat), new THREE.Mesh(jibGeo, deepCoralMat), new THREE.Mesh(waveGeo, coralMat));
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
      // Official 3D Kinetic OpenClaw Crimson Lobster Claw Astrolabe
      const built = buildOpenClawClawAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'openworker': {
      // Official 3D OpenWorker Kinetic Cobalt-Star Astrolabe
      const built = buildOpenWorkerStarAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'mempalace': {
      // Official 3D MemPalace Kinetic Crystal Prism Astrolabe
      const built = buildMemPalaceCrystalAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'headroom': {
      // Official 3D Headroom Kinetic Compression Bracket Astrolabe
      const built = buildHeadroomCompressionAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'paperclipai': {
      // Official 3D PaperclipAI Charcoal-Obsidian & Platinum Kinetic Astrolabe
      const built = buildPaperclipOrbitAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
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
      // Official 3D StellarCanary Cosmic Orrery Astrolabe
      const built = buildStellarCanaryOrreryAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    case 'tt-a1i': {
      // Official 3D Archify rounded-square obsidian badge with Royal Blue & Cyan-Teal 3-node architecture emblem
      const built = buildArchifyKineticAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
      break;
    }

    default: {
      // bureado & chuckwondo: Sentinel Vault Shield & CovJSON Geodesic Astrolabe
      const built = buildBureadoChuckwondoAstrolabe(textures, mats, entry);
      g.add(built.crestGroup);
      g.userData.noSpin = true;
      g.userData.onEnvironmentUpdate = built.onUpdate;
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
 * Bespoke Rear Exhibition Plaque for `tt-a1i` (`Archify`):
 * PR #591 Geometry Layout Solver Precision Blueprint & Exact Node-Minimum Fix Diagram.
 */
function getArchifyGeometryPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-archify-geometry-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#07111e', '#04080f', '#0dc2b5');

    // Subtle CAD blueprint grid background
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawArchifyLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0dc2b5';
    fitCenterText(ctx, 'GEOMETRY LAYOUT SOLVER', 146, 72, 326, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'tt-a1i/archify · PR #591', 146, 110, 326, 'Georgia, serif', 24, 'bold');

    // Blueprint Node-Minimum Precision Diagram Card
    ctx.fillStyle = '#0b1524';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#085bff';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    fitCenterText(ctx, 'EXACT NODE MINIMUM FLOAT CLEARANCE', 256, 174, 396, 'monospace', 14, 'bold');

    // Miniature 3-node architecture schematic inside blueprint card
    drawArchifyMarkVector2D(ctx, 134, 248, 102);

    // Caliper dimension annotation + before/after solver readout
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(192, 206);
    ctx.lineTo(222, 206);
    ctx.moveTo(192, 290);
    ctx.lineTo(222, 290);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#070c14';
    ctx.fillRect(228, 192, 220, 48);
    ctx.strokeStyle = '#f59e0b';
    ctx.strokeRect(228, 192, 220, 48);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, 'DRIFT: ε ≈ 1e-12', 240, 212, 196, 'monospace', 13, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'False min-bound clamp', 240, 230, 196, 'sans-serif', 12, 'normal');

    ctx.fillStyle = '#051f24';
    ctx.fillRect(228, 254, 220, 52);
    ctx.strokeStyle = '#0dc2b5';
    ctx.strokeRect(228, 254, 220, 52);
    ctx.fillStyle = '#0dc2b5';
    fitCenterText(ctx, 'SOLVED: EXACT = 0.000', 240, 276, 196, 'monospace', 13, 'bold');
    ctx.fillStyle = '#e2e8f0';
    fitCenterText(ctx, 'Clears float rounding', 240, 295, 196, 'sans-serif', 12, 'normal');

    const rows: Array<[string, string, string]> = [
      ['PR #591', 'Clear float rounding at exact node min', '#38bdf8'],
      ['2 Commits', 'JavaScript Diagram Engine · 109.6k ★', '#0dc2b5'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0b1422';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 96, 'monospace', 15, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 162, y + 3, 292, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Builds a clean, non-self-intersecting 2D thick-stroke Shape along a sampled spine curve
 * with rounded semicircular end caps (used for the official Archify curved-elbow arms).
 */
function buildRoundedStrokeShape2D(
  points: THREE.Vector2[],
  halfWidth: number,
  capSegments = 10,
): THREE.Shape {
  const tangents: THREE.Vector2[] = [];
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const t = next.clone().sub(prev);
    if (t.lengthSq() < 1e-9) {
      tangents.push(new THREE.Vector2(0, -1));
    } else {
      tangents.push(t.normalize());
    }
  }

  const leftPts: THREE.Vector2[] = [];
  const rightPts: THREE.Vector2[] = [];
  for (let i = 0; i < points.length; i++) {
    const n = new THREE.Vector2(-tangents[i].y, tangents[i].x);
    leftPts.push(points[i].clone().addScaledVector(n, halfWidth));
    rightPts.push(points[i].clone().addScaledVector(n, -halfWidth));
  }

  const shape = new THREE.Shape();
  shape.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    shape.lineTo(leftPts[i].x, leftPts[i].y);
  }

  // Semicircular end cap at pLast
  const endCenter = points[points.length - 1];
  const endTang = tangents[tangents.length - 1];
  const endStartAngle = Math.atan2(-endTang.x, endTang.y) + Math.PI; // normal left angle
  const endBaseAngle = Math.atan2(endTang.y, endTang.x);
  for (let k = 1; k < capSegments; k++) {
    const frac = k / capSegments;
    const ang = endBaseAngle + Math.PI * 0.5 - frac * Math.PI;
    shape.lineTo(endCenter.x + Math.cos(ang) * halfWidth, endCenter.y + Math.sin(ang) * halfWidth);
  }
  void endStartAngle;

  for (let i = rightPts.length - 1; i >= 0; i--) {
    shape.lineTo(rightPts[i].x, rightPts[i].y);
  }

  // Semicircular start cap at p0
  const startCenter = points[0];
  const startTang = tangents[0];
  const startBaseAngle = Math.atan2(startTang.y, startTang.x);
  for (let k = 1; k < capSegments; k++) {
    const frac = k / capSegments;
    const ang = startBaseAngle - Math.PI * 0.5 - frac * Math.PI;
    shape.lineTo(startCenter.x + Math.cos(ang) * halfWidth, startCenter.y + Math.sin(ang) * halfWidth);
  }

  shape.closePath();
  return shape;
}

/**
 * Crowning Double-Sided 3D Kinetic Blueprint Astrolabe & Official Archify Logo Crest (`tt-a1i`):
 * - Outer Honed-Basalt & Champagne-Brass Architectural Drafting Meridian Ring (R = 1.66m)
 *   with 36 degree index lugs & East/West Sculpted Drafting Set-Square / Caliper Trunnion Wings
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Solver Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Solver Gimbal Rings with faceted precision octahedral gems
 * - Centerpiece: Double-sided rounded-square obsidian blueprint tablet with engraved CAD grid,
 *   stepped satin-brass bezel, recessed titanium hairline reveal, and the faithful 3D high-relief
 *   Archify 3-Node Architecture Emblem (Electric Royal Blue #085bff top & bottom-left nodes +
 *   seamless elbow tube, Vibrant Cyan-Teal #0dc2b5 bottom-right node + crisp-gapped elbow tube)
 *   with animated luminous data-packet beads gliding along both conduits!
 */
function buildArchifyKineticAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const skyGlow = getAccentMat(textures, entry.accent, 0.92, 0.22, 0.16);

  const archifyObsidianMat = getCachedMaterial(textures, 'oss-archify-obsidian-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0f17,
      emissive: 0x04070d,
      emissiveIntensity: 0.22,
      roughness: 0.16,
      metalness: 0.26,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    }),
  );
  const archifyRoyalBlueMat = getCachedMaterial(textures, 'oss-archify-royal-blue-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x085bff,
      emissive: 0x042eb8,
      emissiveIntensity: 0.62,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );
  const archifyTealMat = getCachedMaterial(textures, 'oss-archify-cyan-teal-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0dc2b5,
      emissive: 0x066e66,
      emissiveIntensity: 0.58,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );
  const royalPulseMat = getAccentMat(textures, '#3b82f6', 1.45, 0.12, 0.12);
  const tealPulseMat = getAccentMat(textures, '#14f1d9', 1.45, 0.12, 0.12);
  const pearlGemMat = getAccentMat(textures, '#f8fafc', 0.88, 0.15, 0.14);

  // 1. Outer Honed-Basalt & Champagne-Brass Architectural Drafting Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West Sculpted Architectural Set-Square & Caliper Trunnion Wings (3 o'clock & 9 o'clock)
  const caliperShape = new THREE.Shape();
  caliperShape.moveTo(-0.04, 0.34);
  caliperShape.lineTo(0.28, 0.0);
  caliperShape.lineTo(-0.04, -0.34);
  caliperShape.closePath();
  const caliperHole = new THREE.Path();
  caliperHole.moveTo(0.02, 0.15);
  caliperHole.lineTo(0.15, 0.0);
  caliperHole.lineTo(0.02, -0.15);
  caliperHole.closePath();
  caliperShape.holes.push(caliperHole);

  const caliperGeo = new THREE.ExtrudeGeometry(caliperShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  caliperGeo.translate(0, 0, -0.05);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(caliperGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 1.98, 0, 0);
    if (sx < 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const plumbBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.42, 0.115),
      sx < 0 ? royalPulseMat : tealPulseMat,
    );
    plumbBar.position.set(sx * 1.95, 0, 0);

    const tipNode = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.085, 0.12),
      sx < 0 ? archifyRoyalBlueMat : archifyTealMat,
    );
    tipNode.position.set(sx * 2.28, 0, 0);
    tipNode.rotation.z = Math.PI / 4;

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.94, 0.34, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.94, -0.34, 0);
    crestGroup.add(trunnion, bridge, wing, plumbBar, tipNode, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Solver Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Solver Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), tealPulseMat));
  const solverGems = [royalPulseMat, tealPulseMat, skyGlow, pearlGemMat];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), solverGems[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? royalPulseMat : tealPulseMat,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Official Rounded-Square Obsidian & 3D Archify 3-Node Architecture Emblem
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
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
  const cardMesh = new THREE.Mesh(cardGeo, archifyObsidianMat);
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

  // Pre-build 3D relief geometries matching the exact Archify logo proportions (S = 1.12m)
  const S = 1.12;
  const nodeHalf = S * 0.152;
  const nodeCornerR = S * 0.066;

  const nodeGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(nodeHalf, nodeCornerR), {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.009,
    bevelSegments: 3,
    curveSegments: 14,
  });

  // Recessed titanium socket collar ring around each node
  const collarOuter = makeRoundedSquareShape(nodeHalf + 0.022, nodeCornerR + 0.012);
  const collarHole = makeRoundedSquareShape(nodeHalf + 0.003, nodeCornerR + 0.002);
  collarOuter.holes.push(collarHole);
  const nodeCollarGeo = new THREE.ExtrudeGeometry(collarOuter, {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 12,
  });

  // Sampled smooth spine curves for Left (Royal Blue) & Right (Cyan-Teal) bent-elbow conduits
  const sampleSpine = (
    p0: THREE.Vector2,
    p1: THREE.Vector2,
    pCorner: THREE.Vector2,
    p2: THREE.Vector2,
    p3: THREE.Vector2,
  ): THREE.Vector2[] => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 6; i++) {
      pts.push(p0.clone().lerp(p1, i / 6));
    }
    const bez = new THREE.QuadraticBezierCurve(p1, pCorner, p2);
    const arcPts = bez.getPoints(12);
    for (let i = 1; i < arcPts.length; i++) pts.push(arcPts[i]);
    for (let i = 1; i <= 6; i++) {
      pts.push(p2.clone().lerp(p3, i / 6));
    }
    return pts;
  };

  // Left arm (seamless into top node underside -> 45-deg -> elbow -> straight into bottom-left node)
  const leftSpine = sampleSpine(
    new THREE.Vector2(-0.088 * S, 0.195 * S),
    new THREE.Vector2(-0.255 * S, 0.028 * S),
    new THREE.Vector2(-0.295 * S, -0.012 * S),
    new THREE.Vector2(-0.295 * S, -0.068 * S),
    new THREE.Vector2(-0.295 * S, -0.205 * S),
  );
  const leftArmGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(leftSpine, 0.047 * S, 10), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.006,
    bevelSegments: 2,
  });

  // Right arm (crisp rounded start cap separated below top-right node edge -> 45-deg -> elbow -> bottom-right node)
  const rightSpine = sampleSpine(
    new THREE.Vector2(0.172 * S, 0.101 * S),
    new THREE.Vector2(0.255 * S, 0.018 * S),
    new THREE.Vector2(0.295 * S, -0.022 * S),
    new THREE.Vector2(0.295 * S, -0.078 * S),
    new THREE.Vector2(0.295 * S, -0.205 * S),
  );
  const rightArmGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(rightSpine, 0.047 * S, 10), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.006,
    bevelSegments: 2,
  });

  const leftCurve3D = new THREE.CatmullRomCurve3(leftSpine.map((p) => new THREE.Vector3(p.x, p.y, 0.056)));
  const rightCurve3D = new THREE.CatmullRomCurve3(rightSpine.map((p) => new THREE.Vector3(p.x, p.y, 0.056)));

  const pulseBeadsLeft: THREE.Mesh[] = [];
  const pulseBeadsRight: THREE.Mesh[] = [];

  const buildArchifyReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Subtle engraved CAD blueprint grid hairlines on the obsidian surface
    const gridMat = mats.brushedAluminumMat;
    for (const gOff of [-0.36, -0.18, 0, 0.18, 0.36]) {
      const hLine = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.004, 0.004), gridMat);
      hLine.position.set(0, gOff, 0.004);
      const vLine = new THREE.Mesh(new THREE.BoxGeometry(0.004, 1.06, 0.004), gridMat);
      vLine.position.set(gOff, 0, 0.004);
      face.add(hLine, vLine);
    }

    // Left & Right 3D beveled elbow conduits
    const leftArmMesh = new THREE.Mesh(leftArmGeo, archifyRoyalBlueMat);
    leftArmMesh.castShadow = true;
    const rightArmMesh = new THREE.Mesh(rightArmGeo, archifyTealMat);
    rightArmMesh.castShadow = true;
    face.add(leftArmMesh, rightArmMesh);

    // 3 Beveled 3D Archify Nodes + titanium collars + central glowing data-pin bosses
    const nodeSpecs: Array<{ x: number; y: number; mat: THREE.Material; pinMat: THREE.Material }> = [
      { x: 0, y: 0.295 * S, mat: archifyRoyalBlueMat, pinMat: royalPulseMat },
      { x: -0.295 * S, y: -0.295 * S, mat: archifyRoyalBlueMat, pinMat: royalPulseMat },
      { x: 0.295 * S, y: -0.295 * S, mat: archifyTealMat, pinMat: tealPulseMat },
    ];
    for (const ns of nodeSpecs) {
      const nMesh = new THREE.Mesh(nodeGeo, ns.mat);
      nMesh.position.set(ns.x, ns.y, 0.002);
      nMesh.castShadow = true;
      const collar = new THREE.Mesh(nodeCollarGeo, mats.brushedAluminumMat);
      collar.position.set(ns.x, ns.y, 0.001);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), ns.pinMat);
      pin.position.set(ns.x, ns.y, 0.064);
      face.add(nMesh, collar, pin);
    }

    // Animated luminous data-packet orbs riding along left & right architecture conduits
    const pulseL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), pearlGemMat);
    const pulseR = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), pearlGemMat);
    face.add(pulseL, pulseR);
    pulseBeadsLeft.push(pulseL);
    pulseBeadsRight.push(pulseR);

    // 4 machined titanium hex anchor pins in rounded card corners
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildArchifyReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildArchifyReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Cyan-Teal / Royal-Blue Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, tealPulseMat, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const tmpPos = new THREE.Vector3();
  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;

    const uL = (t * 0.42) % 1;
    const uR = (t * 0.42 + 0.5) % 1;
    leftCurve3D.getPointAt(uL, tmpPos);
    for (const b of pulseBeadsLeft) b.position.copy(tmpPos);
    rightCurve3D.getPointAt(uR, tmpPos);
    for (const b of pulseBeadsRight) b.position.copy(tmpPos);
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `tt-a1i` (`Archify`):
 * Stepped octagonal obsidian/brass/royal-blue/cyan-teal dais with 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with Archify solver telemetry bays,
 * front official Archify Logo plaque + rear PR #591 Exact-Node-Minimum blueprint diagram,
 * twin gooseneck gallery lamps, crowning 3D Kinetic Archify Blueprint Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildArchifySovereignMonument(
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
  const royalBlueAccent = getAccentMat(textures, '#085bff', 0.88, 0.24, 0.18);
  const tealAccent = getAccentMat(textures, '#0dc2b5', 0.88, 0.24, 0.18);
  const skyAccent = getAccentMat(textures, entry.accent, 0.85, 0.24, 0.18);
  const pearlAccent = getAccentMat(textures, '#f8fafc', 0.48, 0.12, 0.22);

  // 1. Stepped Octagonal Obsidian, Champagne-Brass & Dual Royal-Blue/Teal Sanctuary Dais (r <= 2.34m)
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
  const tier2BlueGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), royalBlueAccent);
  tier2BlueGlow.rotation.x = Math.PI / 2;
  tier2BlueGlow.position.y = 0.245;
  const tier2TealGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), tealAccent);
  tier2TealGlow.rotation.x = Math.PI / 2;
  tier2TealGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2BlueGlow, tier2TealGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? royalBlueAccent : tealAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + Blueprint Solver Louver Bays (y = 0.46 .. 2.74m)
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

    const solverMats = [royalBlueAccent, skyAccent, tealAccent, pearlAccent];
    solverMats.forEach((sMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), sMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Archify Plaque & Rear PR #591 Exact-Node-Minimum Solver Diagram Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const geoPlaqueMat = getArchifyGeometryPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, geoPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), tealAccent);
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

  // 4. Crowning Double-Sided 3D Kinetic Archify Blueprint Astrolabe & Node-Graph Crest
  const { crestGroup, onUpdate } = buildArchifyKineticAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `headroom` (`headroomlabs-ai/headroom`):
 * PR #3821 Context Compression & Savings Tile Honesty Telemetry Blueprint.
 */
function getHeadroomSavingsPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-headroom-savings-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0c1518', '#05090c', '#00e599');

    // Subtle emerald compression-grid backdrop
    ctx.strokeStyle = 'rgba(0, 229, 153, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawHeadroomLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00e599';
    fitCenterText(ctx, 'REPORTING HONESTY · PR #3821', 146, 72, 326, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'headroomlabs-ai/headroom', 146, 110, 326, 'Georgia, serif', 23, 'bold');

    // Savings Tile Honesty Blueprint Card
    ctx.fillStyle = '#121820';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#00e599';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#6ee7b7';
    fitCenterText(ctx, 'SAVINGS TILE TELEMETRY VERIFICATION', 256, 174, 396, 'monospace', 14, 'bold');

    drawHeadroomMarkVector2D(ctx, 134, 248, 102);

    ctx.strokeStyle = '#00e599';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(192, 214);
    ctx.lineTo(222, 214);
    ctx.moveTo(192, 282);
    ctx.lineTo(222, 282);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#19140a';
    ctx.fillRect(228, 192, 220, 48);
    ctx.strokeStyle = '#f59e0b';
    ctx.strokeRect(228, 192, 220, 48);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, 'BEFORE: $0.00 TILE', 240, 212, 196, 'monospace', 13, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'Fabricated zero fallback', 240, 230, 196, 'sans-serif', 12, 'normal');

    ctx.fillStyle = '#051f19';
    ctx.fillRect(228, 254, 220, 52);
    ctx.strokeStyle = '#00e599';
    ctx.strokeRect(228, 254, 220, 52);
    ctx.fillStyle = '#00e599';
    fitCenterText(ctx, 'SOLVED: REAL SAVINGS', 240, 276, 196, 'monospace', 13, 'bold');
    ctx.fillStyle = '#e2e8f0';
    fitCenterText(ctx, 'Priced from actual tokens', 240, 295, 196, 'sans-serif', 12, 'normal');

    const rows: Array<[string, string, string]> = [
      ['PR #3821', 'Price savings tile instead of $0.00', '#00e599'],
      ['1 Commit', 'Python Context Compressor · 82.0k ★', '#6ee7b7'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0e171a';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(0, 229, 153, 0.35)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 96, 'monospace', 15, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 162, y + 3, 292, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning Double-Sided 3D Kinetic Compression Astrolabe & Official Headroom Crest (`headroom`):
 * - Outer Honed-Basalt & Champagne-Brass Architectural Compression Meridian Ring (R = 1.66m)
 *   with 36 precision token-index lugs & East/West Sculpted `[` and `]` Bracket-Caliper Trunnion Wings
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Compression Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Calibration Gimbal Rings with faceted emerald, mint, cyan & pearl gems
 * - Centerpiece: Double-sided rounded-square charcoal-slate (#23262c) clearcoated emblem framed in stepped
 *   satin brass & titanium reveal, bearing the high-relief extruded 3D Headroom `[ = ]` brackets and stepped
 *   horizontal compression bars in luminous emerald-mint (#00e599) with micro-breathing caliper actuators
 *   and animated token-packet beads gliding cleanly across both compression bars!
 */
function buildHeadroomCompressionAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const mintGlow = getAccentMat(textures, entry.accent, 0.94, 0.20, 0.16);
  const emeraldGem = getAccentMat(textures, '#10b981', 1.10, 0.18, 0.14);
  const brightMintPulse = getAccentMat(textures, '#34f5b5', 1.48, 0.10, 0.12);
  const tealCyanGem = getAccentMat(textures, '#2dd4bf', 0.96, 0.18, 0.16);
  const pearlGemMat = getAccentMat(textures, '#f8fafc', 0.92, 0.14, 0.14);

  const headroomSlateMat = getCachedMaterial(textures, 'oss-headroom-slate-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x23262c,
      emissive: 0x06100c,
      emissiveIntensity: 0.20,
      roughness: 0.20,
      metalness: 0.24,
      clearcoat: 0.94,
      clearcoatRoughness: 0.09,
    }),
  );
  const headroomMintMat = getCachedMaterial(textures, 'oss-headroom-mint-relief-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x00e599,
      emissive: 0x009e68,
      emissiveIntensity: 0.64,
      roughness: 0.14,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West Sculpted Bracket-Jaw Compression Caliper Stabilizers (3 o'clock & 9 o'clock)
  const jawWingShape = new THREE.Shape();
  jawWingShape.moveTo(-0.02, 0.36);
  jawWingShape.lineTo(0.24, 0.36);
  jawWingShape.lineTo(0.24, 0.24);
  jawWingShape.lineTo(0.09, 0.24);
  jawWingShape.lineTo(0.09, -0.24);
  jawWingShape.lineTo(0.24, -0.24);
  jawWingShape.lineTo(0.24, -0.36);
  jawWingShape.lineTo(-0.02, -0.36);
  jawWingShape.closePath();

  const jawWingGeo = new THREE.ExtrudeGeometry(jawWingShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  jawWingGeo.translate(0, 0, -0.05);

  const wingJawOscillators: Array<{ mesh: THREE.Object3D; dir: number; baseX: number }> = [];
  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.30, 10), mats.brushedAluminumMat);
    pistonRod.rotation.z = Math.PI / 2;
    pistonRod.position.set(sx * 1.94, 0, 0);

    const jawAssembly = new THREE.Group();
    const baseWingX = sx * 2.02;
    jawAssembly.position.set(baseWingX, 0, 0);

    const wing = new THREE.Mesh(jawWingGeo, mats.brushedAluminumMat);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const glowJawCore = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.50, 0.125), brightMintPulse);
    glowJawCore.position.set(-sx * 0.035, 0, 0);

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 0.055, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), headroomMintMat);
    tipGem.position.set(sx * 0.125, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), cleanBrass);
    topPin.position.set(-sx * 0.22, 0.30, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), cleanBrass);
    botPin.position.set(-sx * 0.22, -0.30, 0);

    jawAssembly.add(wing, glowJawCore, tipCollar, tipGem, topPin, botPin);
    wingJawOscillators.push({ mesh: jawAssembly, dir: sx, baseX: baseWingX });
    crestGroup.add(trunnion, pistonRod, jawAssembly);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Compression Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Calibration Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), brightMintPulse));
  const gemSet = [mintGlow, emeraldGem, tealCyanGem, pearlGemMat];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? brightMintPulse : emeraldGem,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Official Charcoal-Slate Rounded-Square & 3D High-Relief Headroom `[ = ]` Emblem
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, headroomSlateMat);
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

  // Brushed-titanium hairline channel bordering the dark charcoal-slate emblem tablet
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Pre-build 3D relief geometries matching exact Headroom logo proportions (S = 1.16m)
  const S = 1.16;
  const barT = 0.088 * S;
  const outerX = 0.365 * S;
  const innerSpineX = outerX - barT;
  const serifTipX = 0.140 * S;
  const halfBracketH = 0.355 * S;

  const makeBracketGeo = (signX: -1 | 1): THREE.ExtrudeGeometry => {
    const sh = new THREE.Shape();
    if (signX < 0) {
      sh.moveTo(-serifTipX, halfBracketH);
      sh.lineTo(-outerX, halfBracketH);
      sh.lineTo(-outerX, -halfBracketH);
      sh.lineTo(-serifTipX, -halfBracketH);
      sh.lineTo(-serifTipX, -halfBracketH + barT);
      sh.lineTo(-innerSpineX, -halfBracketH + barT);
      sh.lineTo(-innerSpineX, halfBracketH - barT);
      sh.lineTo(-serifTipX, halfBracketH - barT);
    } else {
      sh.moveTo(serifTipX, halfBracketH);
      sh.lineTo(outerX, halfBracketH);
      sh.lineTo(outerX, -halfBracketH);
      sh.lineTo(serifTipX, -halfBracketH);
      sh.lineTo(serifTipX, -halfBracketH + barT);
      sh.lineTo(innerSpineX, -halfBracketH + barT);
      sh.lineTo(innerSpineX, halfBracketH - barT);
      sh.lineTo(serifTipX, halfBracketH - barT);
    }
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, {
      depth: 0.046,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
  };

  const leftBracketGeo = makeBracketGeo(-1);
  const rightBracketGeo = makeBracketGeo(1);

  const makeRectBarGeo = (w: number, h: number): THREE.ExtrudeGeometry => {
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, h * 0.5);
    sh.lineTo(w * 0.5, h * 0.5);
    sh.lineTo(w * 0.5, -h * 0.5);
    sh.lineTo(-w * 0.5, -h * 0.5);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
  };

  const upperBarHalfW = 0.228 * S;
  const lowerBarHalfW = 0.170 * S;
  const upperBarGeo = makeRectBarGeo(upperBarHalfW * 2, barT);
  const lowerBarGeo = makeRectBarGeo(lowerBarHalfW * 2, barT);

  const bracketAnimList: Array<{ mesh: THREE.Object3D; dir: number }> = [];
  const upperPulseOrbs: THREE.Mesh[] = [];
  const lowerPulseOrbs: THREE.Mesh[] = [];

  const buildHeadroomReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Subtle recessed titanium calibration grid hairlines
    for (const gOff of [-0.36, -0.18, 0, 0.18, 0.36]) {
      const hLine = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.004, 0.004), mats.brushedAluminumMat);
      hLine.position.set(0, gOff, 0.004);
      const vLine = new THREE.Mesh(new THREE.BoxGeometry(0.004, 1.06, 0.004), mats.brushedAluminumMat);
      vLine.position.set(gOff, 0, 0.004);
      face.add(hLine, vLine);
    }

    // Precision brass horizontal guide pins inside bracket pockets
    for (const py of [0.095 * S, -0.115 * S] as const) {
      const guideRail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, innerSpineX * 2, 8), cleanBrass);
      guideRail.rotation.z = Math.PI / 2;
      guideRail.position.set(0, py, 0.018);
      face.add(guideRail);
    }

    // 3D Extruded Left `[` and Right `]` Brackets in luminous emerald-mint
    const leftMesh = new THREE.Mesh(leftBracketGeo, headroomMintMat);
    leftMesh.position.z = 0.002;
    leftMesh.castShadow = true;
    const rightMesh = new THREE.Mesh(rightBracketGeo, headroomMintMat);
    rightMesh.position.z = 0.002;
    rightMesh.castShadow = true;
    face.add(leftMesh, rightMesh);
    bracketAnimList.push({ mesh: leftMesh, dir: -1 }, { mesh: rightMesh, dir: 1 });

    // Titanium mounting backplates & 3D beveled upper (wider) + lower (narrower) compression bars
    const upperBackplate = new THREE.Mesh(new THREE.BoxGeometry(upperBarHalfW * 2 + 0.028, barT + 0.028, 0.012), mats.brushedAluminumMat);
    upperBackplate.position.set(0, 0.095 * S, 0.008);
    const upperBar = new THREE.Mesh(upperBarGeo, headroomMintMat);
    upperBar.position.set(0, 0.095 * S, 0.004);
    upperBar.castShadow = true;

    const lowerBackplate = new THREE.Mesh(new THREE.BoxGeometry(lowerBarHalfW * 2 + 0.028, barT + 0.028, 0.012), mats.brushedAluminumMat);
    lowerBackplate.position.set(0, -0.115 * S, 0.008);
    const lowerBar = new THREE.Mesh(lowerBarGeo, headroomMintMat);
    lowerBar.position.set(0, -0.115 * S, 0.004);
    lowerBar.castShadow = true;
    face.add(upperBackplate, upperBar, lowerBackplate, lowerBar);

    // Animated pearl-mint token-packet beads gliding across both compression bars
    const upperOrb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), pearlGemMat);
    upperOrb.position.set(0, 0.095 * S, 0.062);
    const lowerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), pearlGemMat);
    lowerOrb.position.set(0, -0.115 * S, 0.062);
    face.add(upperOrb, lowerOrb);
    upperPulseOrbs.push(upperOrb);
    lowerPulseOrbs.push(lowerOrb);

    // 4 machined titanium hex anchor bolts in rounded card corners
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildHeadroomReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildHeadroomReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Emerald-Mint Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, brightMintPulse, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;

    // Gentle synchronized compression breathing on `[ ... ]` brackets & East/West caliper wings
    const breathe = Math.sin(t * 1.55) * 0.012;
    for (const item of bracketAnimList) {
      item.mesh.position.x = item.dir * breathe;
    }
    for (const w of wingJawOscillators) {
      w.mesh.position.x = w.baseX + w.dir * (breathe * 1.8);
    }

    // Sliding token-compression pulse orbs across the upper & lower horizontal bars
    const uUpper = Math.sin(t * 1.9);
    const uLower = Math.sin(t * 1.9 + Math.PI);
    for (const orb of upperPulseOrbs) {
      orb.position.x = uUpper * (upperBarHalfW - 0.032);
    }
    for (const orb of lowerPulseOrbs) {
      orb.position.x = uLower * (lowerBarHalfW - 0.032);
    }
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `headroom` (`headroomlabs-ai`):
 * Stepped octagonal obsidian/brass/emerald-mint dais with 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with stepped Context-Compression Gauge side bays,
 * front official Headroom Logo plaque + rear PR #3821 Savings Tile Honesty blueprint diagram,
 * twin gooseneck gallery lamps, crowning 3D Kinetic Headroom Compression Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildHeadroomSovereignMonument(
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
  const mintAccent = getAccentMat(textures, entry.accent, 0.90, 0.22, 0.18);
  const emeraldAccent = getAccentMat(textures, '#10b981', 0.86, 0.24, 0.18);
  const mintBright = getAccentMat(textures, '#6ee7b7', 0.92, 0.20, 0.16);
  const pearlAccent = getAccentMat(textures, '#f8fafc', 0.48, 0.12, 0.22);

  // 1. Stepped Octagonal Obsidian, Champagne-Brass & Dual Emerald-Mint Sanctuary Dais (r <= 2.34m)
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
  const tier2EmeraldGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), emeraldAccent);
  tier2EmeraldGlow.rotation.x = Math.PI / 2;
  tier2EmeraldGlow.position.y = 0.245;
  const tier2MintGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), mintAccent);
  tier2MintGlow.rotation.x = Math.PI / 2;
  tier2MintGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2EmeraldGlow, tier2MintGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? mintAccent : emeraldAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + Stepped Context Compression Gauge Side Bays (y = 0.46 .. 2.74m)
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

    const gaugeHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.38, 0.56), darkBasalt);
    gaugeHousing.position.set(sx * 0.72, 1.45, 0);
    const gaugeFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.46, 0.62), cleanBrass);
    gaugeFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(gaugeHousing, gaugeFrame);

    for (const rz of [-0.25, 0.25] as const) {
      for (const ry of [0.78, 2.12] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    // 5 Stepped Context Compression Bars (wide raw prompt at top -> compact token bars at bottom!)
    const barWidths = [0.46, 0.40, 0.34, 0.28, 0.22];
    const barMats = [pearlAccent, mintBright, mintAccent, emeraldAccent, mintAccent];
    barWidths.forEach((bw, idx) => {
      const ly = 1.93 - idx * 0.24;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, bw + 0.05), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.082, bw), barMats[idx]);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 4) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.02, 0.48), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.12, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Headroom Plaque & Rear PR #3821 Savings Tile Honesty Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const savingsPlaqueMat = getHeadroomSavingsPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, savingsPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), mintAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic Headroom Compression Astrolabe
  const { crestGroup, onUpdate } = buildHeadroomCompressionAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `freecodecamp` (`freeCodeCamp/freeCodeCamp`):
 * 8 Merged Curriculum PRs — Challenge Hint Prose & Assertion Alignment Blueprint.
 */
function getFreeCodeCampCurriculumPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-freecodecamp-curriculum-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0d0f2e', '#050514', '#eef2ff');

    // Subtle midnight-indigo blueprint grid
    ctx.strokeStyle = 'rgba(199, 210, 254, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawFreeCodeCampLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c7d2fe';
    fitCenterText(ctx, 'CURRICULUM ASSERTIONS · 8 PRs', 146, 72, 326, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'freeCodeCamp/freeCodeCamp', 146, 110, 326, 'Georgia, serif', 23, 'bold');

    // Assertion Verification Blueprint Card
    ctx.fillStyle = '#0a0a23';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#c7d2fe';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0e7ff';
    fitCenterText(ctx, 'HINT PROSE === TEST ASSERTION', 256, 174, 396, 'monospace', 14, 'bold');

    drawFreeCodeCampMarkVector2D(ctx, 134, 248, 108);

    const sampleRows: Array<[string, string]> = [
      ['#70442', 'Curling hint prose match'],
      ['#70444', 'Reverse Sentence alignment'],
      ['#70447', 'Python Vowels & Consonants'],
      ['#70440', 'Medication tuple clarity'],
    ];
    sampleRows.forEach(([prNum, label], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#14163d';
      ctx.fillRect(222, ry - 12, 228, 23);
      ctx.strokeStyle = 'rgba(199, 210, 254, 0.32)';
      ctx.strokeRect(222, ry - 12, 228, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, prNum, 230, ry + 3, 54, 'monospace', 12, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, label, 288, ry + 3, 154, 'sans-serif', 12, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['8 Merged', 'Python & JavaScript curriculum tracks', '#ffffff'],
      ['460.2k ★', 'TypeScript Learning Platform · 8 Commits', '#c7d2fe'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0e1030';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(238, 242, 255, 0.35)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 96, 'monospace', 15, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 162, y + 3, 292, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning Double-Sided 3D Kinetic Campfire Flame Astrolabe & Official freeCodeCamp Crest (`freecodecamp`):
 * - Outer Honed-Basalt & Champagne-Brass Celestial Meridian Ring (R = 1.66m) with 36 precision lugs
 *   plus East/West Sculpted Curved-Parenthesis Trunnion Wings (`( ... )` arc calipers)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Curriculum Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Calibration Gimbal Rings with faceted starlight, midnight-indigo & ember gems
 * - Centerpiece: Double-sided rounded-square midnight-indigo (#0a0a23) clearcoated emblem framed in stepped
 *   satin brass & titanium reveal, bearing the high-relief extruded 3D freeCodeCamp `( 🔥 )` rounded-cap
 *   parentheses and sculpted campfire flame in brilliant pearl-white (#ffffff) with animated rising hearth embers!
 */
function buildFreeCodeCampFlameAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const starlightGlow = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const indigoGem = getAccentMat(textures, '#6366f1', 0.95, 0.20, 0.16);
  const periwinkleGem = getAccentMat(textures, '#a5b4fc', 0.92, 0.18, 0.16);
  const emberGem = getAccentMat(textures, '#f59e0b', 1.15, 0.14, 0.14);
  const pureWhiteGlow = getAccentMat(textures, '#ffffff', 1.18, 0.10, 0.12);

  const fccMidnightMat = getCachedMaterial(textures, 'oss-fcc-midnight-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0a0a23,
      emissive: 0x050516,
      emissiveIntensity: 0.24,
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    }),
  );
  const fccWhiteReliefMat = getCachedMaterial(textures, 'oss-fcc-white-relief-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.56,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Celestial Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West Sculpted Curved-Parenthesis Trunnion Wings (3 o'clock & 9 o'clock)
  const arcWingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const arcWingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(arcWingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  arcWingGeo.translate(0, 0, -0.05);

  const arcGlowGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(arcWingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  arcGlowGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(arcWingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(arcGlowGeo, pureWhiteGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), fccWhiteReliefMat);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), starlightGlow));
  const gemSet = [pureWhiteGlow, indigoGem, emberGem, periwinkleGem];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? pureWhiteGlow : indigoGem,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Midnight-Indigo (#0a0a23) Rounded-Square & 3D High-Relief `( 🔥 )` Emblem
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, fccMidnightMat);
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

  // Brushed-titanium hairline channel bordering the midnight-indigo tablet
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Pre-build 3D relief geometries matching exact freeCodeCamp logo proportions (S = 1.24m)
  const S = 1.24;
  const leftParenCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(-0.220 * S, 0.235 * S),
    new THREE.Vector2(-0.425 * S, 0),
    new THREE.Vector2(-0.220 * S, -0.235 * S),
  );
  const rightParenCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.220 * S, 0.235 * S),
    new THREE.Vector2(0.425 * S, 0),
    new THREE.Vector2(0.220 * S, -0.235 * S),
  );

  const leftParenGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(leftParenCurve.getPoints(22), 0.022 * S, 10), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const rightParenGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(rightParenCurve.getPoints(22), 0.022 * S, 10), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.006,
    bevelSegments: 2,
  });

  // Exact cubic-Bezier 3D campfire flame Shape (Y-up)
  const flameShape = new THREE.Shape();
  flameShape.moveTo(-0.026 * S, 0.308 * S);
  flameShape.bezierCurveTo(-0.048 * S, 0.205 * S, -0.184 * S, 0.085 * S, -0.174 * S, -0.045 * S);
  flameShape.bezierCurveTo(-0.166 * S, -0.158 * S, -0.118 * S, -0.224 * S, -0.068 * S, -0.260 * S);
  flameShape.bezierCurveTo(-0.072 * S, -0.202 * S, -0.036 * S, -0.162 * S, -0.004 * S, -0.162 * S);
  flameShape.bezierCurveTo(0.032 * S, -0.162 * S, 0.064 * S, -0.202 * S, 0.056 * S, -0.260 * S);
  flameShape.bezierCurveTo(0.125 * S, -0.224 * S, 0.186 * S, -0.145 * S, 0.184 * S, -0.035 * S);
  flameShape.bezierCurveTo(0.182 * S, 0.025 * S, 0.146 * S, 0.062 * S, 0.105 * S, 0.082 * S);
  flameShape.bezierCurveTo(0.084 * S, 0.024 * S, 0.055 * S, -0.018 * S, 0.032 * S, -0.012 * S);
  flameShape.bezierCurveTo(0.012 * S, -0.005 * S, 0.042 * S, 0.048 * S, 0.058 * S, 0.112 * S);
  flameShape.bezierCurveTo(0.075 * S, 0.185 * S, 0.022 * S, 0.255 * S, -0.026 * S, 0.308 * S);
  flameShape.closePath();

  const flameBackingGeo = new THREE.ExtrudeGeometry(flameShape, {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 22,
  });
  const flameGeo = new THREE.ExtrudeGeometry(flameShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 22,
  });

  const risingSparksA: THREE.Mesh[] = [];
  const risingSparksB: THREE.Mesh[] = [];
  const parenPulseGroups: Array<{ mesh: THREE.Object3D; dir: number }> = [];

  const buildFreeCodeCampReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Subtle recessed titanium celestial hearth circles & calibration crosshairs (3D torus wire avoids flat ring Z-fighting)
    const hearthCircleOuter = new THREE.Mesh(new THREE.TorusGeometry(0.464, 0.0045, 6, 48), mats.brushedAluminumMat);
    hearthCircleOuter.position.z = 0.002;
    const hearthCircleInner = new THREE.Mesh(new THREE.TorusGeometry(0.323, 0.004, 6, 48), cleanBrass);
    hearthCircleInner.position.z = 0.002;
    face.add(hearthCircleOuter, hearthCircleInner);

    // 3D Extruded Curved Parentheses `( ... )`
    const leftParenMesh = new THREE.Mesh(leftParenGeo, fccWhiteReliefMat);
    leftParenMesh.position.z = 0.002;
    leftParenMesh.castShadow = true;
    const rightParenMesh = new THREE.Mesh(rightParenGeo, fccWhiteReliefMat);
    rightParenMesh.position.z = 0.002;
    rightParenMesh.castShadow = true;
    face.add(leftParenMesh, rightParenMesh);
    parenPulseGroups.push({ mesh: leftParenMesh, dir: -1 }, { mesh: rightParenMesh, dir: 1 });

    // Titanium mounting shadow silhouette + brilliant pure-white 3D sculpted campfire flame
    const flameBack = new THREE.Mesh(flameBackingGeo, mats.brushedAluminumMat);
    flameBack.position.z = 0.001;
    flameBack.scale.set(1.06, 1.04, 1);
    const flameMesh = new THREE.Mesh(flameGeo, fccWhiteReliefMat);
    flameMesh.position.z = 0.006;
    flameMesh.castShadow = true;
    face.add(flameBack, flameMesh);

    // Subtle glowing hearth ember jewel nestled cleanly below the flame arch + 2 rising micro-sparks
    const hearthEmber = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), emberGem);
    hearthEmber.position.set(-0.004 * S, -0.228 * S, 0.036);
    const sparkA = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), pureWhiteGlow);
    sparkA.position.set(-0.02 * S, 0.35 * S, 0.056);
    const sparkB = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), emberGem);
    sparkB.position.set(0.08 * S, 0.18 * S, 0.056);
    face.add(hearthEmber, sparkA, sparkB);
    risingSparksA.push(sparkA);
    risingSparksB.push(sparkB);

    // 4 machined titanium hex anchor bolts in rounded card corners
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildFreeCodeCampReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildFreeCodeCampReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Starlight-White Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, starlightGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;

    // Gentle hearth breathing on `( ... )` parentheses
    const breathe = Math.sin(t * 1.45) * 0.008;
    for (const p of parenPulseGroups) {
      p.mesh.position.x = p.dir * breathe;
    }

    // Two rising miniature campfire sparks drifting upward smoothly above the flame peaks
    const phaseA = (t * 0.52) % 1;
    const phaseB = (t * 0.52 + 0.5) % 1;
    for (const s of risingSparksA) {
      s.position.set(-0.026 * S + Math.sin(phaseA * Math.PI * 2) * 0.045, 0.30 * S + phaseA * 0.22, 0.056);
      s.scale.setScalar(Math.sin(phaseA * Math.PI) * 1.15);
    }
    for (const s of risingSparksB) {
      s.position.set(0.105 * S + Math.cos(phaseB * Math.PI * 2) * 0.038, 0.09 * S + phaseB * 0.24, 0.056);
      s.scale.setScalar(Math.sin(phaseB * Math.PI) * 1.15);
    }
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `freecodecamp` (`freeCodeCamp`):
 * Stepped octagonal midnight-indigo/basalt/brass/starlight dais with 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with 8 Curriculum Track illuminated gauge bars (4 per flank),
 * front official freeCodeCamp Logo plaque + rear 8-PR Curriculum Assertion Blueprint plaque,
 * twin gooseneck gallery lamps, crowning 3D Kinetic freeCodeCamp Campfire Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildFreeCodeCampSovereignMonument(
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
  const starlightAccent = getAccentMat(textures, entry.accent, 0.90, 0.18, 0.16);
  const indigoAccent = getAccentMat(textures, '#6366f1', 0.88, 0.22, 0.18);
  const periwinkleAccent = getAccentMat(textures, '#a5b4fc', 0.86, 0.20, 0.18);
  const emberAccent = getAccentMat(textures, '#f59e0b', 0.95, 0.16, 0.16);

  // 1. Stepped Octagonal Midnight-Basalt, Champagne-Brass & Starlight/Indigo Sanctuary Dais (r <= 2.34m)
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
  const tier2IndigoGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), indigoAccent);
  tier2IndigoGlow.rotation.x = Math.PI / 2;
  tier2IndigoGlow.position.y = 0.245;
  const tier2StarlightGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), starlightAccent);
  tier2StarlightGlow.rotation.x = Math.PI / 2;
  tier2StarlightGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2IndigoGlow, tier2StarlightGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? starlightAccent : indigoAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Curriculum Track Louver Bays (4 per flank, y = 0.46 .. 2.74m)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const trackMats = [starlightAccent, periwinkleAccent, indigoAccent, emberAccent];
    trackMats.forEach((tMat, idx) => {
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

  // Front Main freeCodeCamp Plaque & Rear 8-PR Curriculum Assertion Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const currPlaqueMat = getFreeCodeCampCurriculumPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, currPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), starlightAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic freeCodeCamp Campfire Astrolabe
  const { crestGroup, onUpdate } = buildFreeCodeCampFlameAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `apple` (`swift-collections` & `pkl`):
 * 9 Merged PRs across BitCollections, BasicContainers & Pkl Type-Safe Config.
 */
function getAppleEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-apple-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#10151f', '#05070c', '#e2e8f0');

    // Subtle Cupertino titanium CAD grid
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawAppleLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'SYSTEMS & CONFIG · 9 MERGED PRs', 146, 72, 326, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'swift-collections & pkl', 146, 110, 326, 'Georgia, serif', 23, 'bold');

    // Engineering Spec Card
    ctx.fillStyle = '#090d14';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    fitCenterText(ctx, 'BOUNDARY SAFETY & NUMERIC INVARIANTS', 256, 174, 396, 'monospace', 13, 'bold');

    drawAppleLogo2D(ctx, 134, 248, 96);

    const sampleRows: Array<[string, string]> = [
      ['#782', 'RigidSet batch insertion loop'],
      ['#798', 'BitArray resizingShiftRight'],
      ['#845', 'ContainerIterator skip bounds'],
      ['#1935', 'Pkl Duration/DataSize overflow'],
    ];
    sampleRows.forEach(([prNum, label], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#121826';
      ctx.fillRect(216, ry - 12, 234, 23);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
      ctx.strokeRect(216, ry - 12, 234, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      fitCenterText(ctx, prNum, 224, ry + 3, 52, 'monospace', 12, 'bold');
      ctx.fillStyle = '#cbd5e1';
      fitCenterText(ctx, label, 280, ry + 3, 162, 'sans-serif', 12, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['7 PRs', 'apple/swift-collections · Swift · 4.6k ★', '#f97316'],
      ['2 PRs', 'apple/pkl · Java Config · 11.6k ★', '#10b981'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0c111b';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 15, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning Double-Sided 3D Kinetic Precision Astrolabe & Official Apple Crest (`apple`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 precision lugs
 *   plus East/West CNC Unibody Titanium Chamfer Trunnion Wings with platinum chamfer light bars & diamond crystals
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Precision Clockwork Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Calibration Gimbal Rings with Pearl, Swift-Coral, Pkl-Emerald & Sapphire gems
 * - Centerpiece: Double-sided rounded-square pure porcelain-white (#ffffff) clearcoated tile framed in
 *   stepped satin brass & brushed titanium reveal, bearing the high-relief extruded clearcoated obsidian (#0b0d12)
 *   bitten Apple silhouette + detached tilted leaf matching `image_250ddfce.png` with orbiting Swift & Pkl beads!
 */
function buildApplePrecisionAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const platinumGlow = getAccentMat(textures, entry.accent, 0.96, 0.14, 0.14);
  const pureWhiteGlow = getAccentMat(textures, '#ffffff', 1.15, 0.10, 0.12);
  const swiftCoralGem = getAccentMat(textures, '#f97316', 1.05, 0.16, 0.14);
  const pklEmeraldGem = getAccentMat(textures, '#10b981', 1.02, 0.16, 0.14);
  const sapphireIceGem = getAccentMat(textures, '#38bdf8', 0.98, 0.18, 0.16);

  // Pure porcelain-white glossy ceramic/anodized tile matching image_250ddfce.png
  const appleWhiteTileMat = getCachedMaterial(textures, 'oss-apple-white-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.34,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  // High-gloss jet-black obsidian Apple silhouette matching image_250ddfce.png
  const appleObsidianMat = getCachedMaterial(textures, 'oss-apple-obsidian-relief-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0d12,
      emissive: 0x06080c,
      emissiveIntensity: 0.16,
      roughness: 0.11,
      metalness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium Unibody Chamfered Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, pureWhiteGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), pureWhiteGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), platinumGlow));
  const gemSet = [pureWhiteGlow, swiftCoralGem, pklEmeraldGem, sapphireIceGem];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? swiftCoralGem : pklEmeraldGem,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Porcelain-White (#ffffff) Rounded-Square & High-Relief Obsidian Apple Crest
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, appleWhiteTileMat);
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

  // Brushed-titanium hairline bevel liner bordering the white tile
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Pre-build high-precision smooth cubic-Bezier 3D Apple body + detached leaf matching image_250ddfce.png (S = 1.16m)
  const S = 1.16;
  const appleBodyShape = new THREE.Shape();
  appleBodyShape.moveTo(0, -0.330 * S);
  appleBodyShape.bezierCurveTo(-0.085 * S, -0.375 * S, -0.175 * S, -0.380 * S, -0.245 * S, -0.265 * S);
  appleBodyShape.bezierCurveTo(-0.340 * S, -0.110 * S, -0.365 * S, 0.105 * S, -0.245 * S, 0.205 * S);
  appleBodyShape.bezierCurveTo(-0.165 * S, 0.270 * S, -0.070 * S, 0.245 * S, 0, 0.215 * S);
  appleBodyShape.bezierCurveTo(0.072 * S, 0.245 * S, 0.175 * S, 0.275 * S, 0.272 * S, 0.168 * S);
  appleBodyShape.bezierCurveTo(0.158 * S, 0.112 * S, 0.155 * S, -0.068 * S, 0.295 * S, -0.132 * S);
  appleBodyShape.bezierCurveTo(0.255 * S, -0.245 * S, 0.178 * S, -0.375 * S, 0.095 * S, -0.370 * S);
  appleBodyShape.bezierCurveTo(0.048 * S, -0.365 * S, 0.025 * S, -0.330 * S, 0, -0.330 * S);
  appleBodyShape.closePath();

  const appleLeafShape = new THREE.Shape();
  appleLeafShape.moveTo(-0.008 * S, 0.274 * S);
  appleLeafShape.bezierCurveTo(-0.022 * S, 0.374 * S, 0.055 * S, 0.454 * S, 0.165 * S, 0.468 * S);
  appleLeafShape.bezierCurveTo(0.180 * S, 0.368 * S, 0.105 * S, 0.284 * S, -0.008 * S, 0.274 * S);
  appleLeafShape.closePath();

  const appleBodyBackGeo = new THREE.ExtrudeGeometry(appleBodyShape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 28,
  });
  const appleBodyGeo = new THREE.ExtrudeGeometry(appleBodyShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.009,
    bevelSegments: 4,
    curveSegments: 28,
  });
  const appleLeafBackGeo = new THREE.ExtrudeGeometry(appleLeafShape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 20,
  });
  const appleLeafGeo = new THREE.ExtrudeGeometry(appleLeafShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.007,
    bevelSegments: 3,
    curveSegments: 20,
  });

  const buildAppleReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Subtle brushed-titanium precision plinth reveal + high-gloss jet-black obsidian Apple & leaf
    const yShift = -0.042;
    const bodyReveal = new THREE.Mesh(appleBodyBackGeo, mats.brushedAluminumMat);
    bodyReveal.position.set(0, yShift, 0.002);
    bodyReveal.scale.set(1.03, 1.025, 1);

    const bodyMesh = new THREE.Mesh(appleBodyGeo, appleObsidianMat);
    bodyMesh.position.set(0, yShift, 0.006);
    bodyMesh.castShadow = true;

    const leafReveal = new THREE.Mesh(appleLeafBackGeo, mats.brushedAluminumMat);
    leafReveal.position.set(0, yShift, 0.002);
    leafReveal.scale.set(1.035, 1.03, 1);

    const leafMesh = new THREE.Mesh(appleLeafGeo, appleObsidianMat);
    leafMesh.position.set(0, yShift, 0.006);
    leafMesh.castShadow = true;

    face.add(bodyReveal, bodyMesh, leafReveal, leafMesh);

    // 4 machined CNC titanium anchor pins in the rounded-square corners
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildAppleReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildAppleReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Platinum-White Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, pureWhiteGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `apple` (`swift-collections` & `pkl`):
 * Stepped octagonal obsidian-basalt, champagne-brass & platinum sanctuary dais with 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with 8 Systems/Language indicator gauge bars (4 per flank),
 * front official Apple Logo plaque + rear 9-PR Engineering Blueprint plaque,
 * twin gooseneck gallery lamps, crowning 3D Kinetic Apple Precision Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildAppleSovereignMonument(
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
  const platinumAccent = getAccentMat(textures, entry.accent, 0.90, 0.18, 0.16);
  const swiftOrangeAccent = getAccentMat(textures, '#f97316', 0.94, 0.18, 0.16);
  const pklEmeraldAccent = getAccentMat(textures, '#10b981', 0.92, 0.18, 0.16);
  const titaniumIceAccent = getAccentMat(textures, '#94a3b8', 0.85, 0.22, 0.18);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Platinum Sanctuary Dais (r <= 2.34m)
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
  const tier2TitanGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), mats.brushedAluminumMat);
  tier2TitanGlow.rotation.x = Math.PI / 2;
  tier2TitanGlow.position.y = 0.245;
  const tier2PlatinumGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), platinumAccent);
  tier2PlatinumGlow.rotation.x = Math.PI / 2;
  tier2PlatinumGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2TitanGlow, tier2PlatinumGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      platinumAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Memory & Lattice Gauge Bars (4 per flank, y = 0.46 .. 2.74m)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [platinumAccent, swiftOrangeAccent, titaniumIceAccent, pklEmeraldAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Apple Plaque & Rear 9-PR Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getAppleEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), platinumAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic Apple Precision Astrolabe
  const { crestGroup, onUpdate } = buildApplePrecisionAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `openworker` (`andrewyng/openworker`):
 * PR #677 — Safe `openai_compat_effort` fallback for unlisted model IDs.
 */
function getOpenWorkerEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-openworker-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0c182d', '#040a14', '#14b8a6');

    // Subtle cobalt-teal blueprint grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawOpenWorkerLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    fitCenterText(ctx, 'AGENT EFFORT ROUTING · PR #677', 146, 72, 326, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'andrewyng/openworker', 146, 110, 326, 'Georgia, serif', 23, 'bold');

    // Crash Guard Blueprint Card
    ctx.fillStyle = '#071121';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, 'OPENAI COMPAT EFFORT FALLBACK GUARD', 256, 174, 396, 'monospace', 13, 'bold');

    drawOpenWorkerLogo2D(ctx, 134, 248, 96);

    const guardRows: Array<[string, string]> = [
      ['BEFORE', "KeyError: 'none' on unlisted id"],
      ['GUARD', 'Safe model-effort lookup fallback'],
      ['SCOPE', 'Custom & OpenAI-compat providers'],
      ['STATUS', '1 Merged PR · 1 Commit · Verified'],
    ];
    guardRows.forEach(([tag, label], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#0f1f3a';
      ctx.fillRect(216, ry - 12, 234, 23);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.strokeRect(216, ry - 12, 234, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = idx === 0 ? '#f87171' : '#2dd4bf';
      fitCenterText(ctx, tag, 224, ry + 3, 56, 'monospace', 11, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, label, 284, ry + 3, 158, 'sans-serif', 12, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['PR #677', 'Fix KeyError on unlisted model IDs', '#38bdf8'],
      ['23.5k ★', 'Python · AI Agent Execution Tooling', '#14b8a6'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0a1528';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(20, 184, 166, 0.42)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 15, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning Double-Sided 3D Kinetic Neural-Star Astrolabe & Official OpenWorker Crest (`openworker`):
 * - Outer Honed-Basalt & Champagne-Brass Celestial Meridian Ring (R = 1.66m) with 36 precision lugs
 *   plus East/West CNC Titanium & Vivid Cobalt-Blue Trunnion Wings (`3 & 9 o'clock`) with faceted sapphire gems
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Precision Clockwork Gears + 4 pairs of 12T Idler Pinions
 * - Dual Coplanar Kinetic Calibration Gimbal Rings (`ringA` & `ringB`) with cobalt, teal & pearl gemstones
 * - Centerpiece: Double-sided rounded-square pure porcelain-white (#ffffff) clearcoated tile framed in
 *   stepped satin brass & brushed titanium reveal, bearing the sculpted high-relief vivid cobalt-blue (#0068ec)
 *   6-pointed OpenWorker Star (`image_b979696b.png`) with clean surface (no distracting background rings)
 *   and a subtle faceted sapphire core jewel + 6 corner titanium/cobalt index accents.
 */
function buildOpenWorkerStarAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const tealGlow = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const cobaltGlow = getAccentMat(textures, '#0068ec', 1.05, 0.14, 0.14);
  const skyCyanGem = getAccentMat(textures, '#38bdf8', 0.98, 0.16, 0.14);
  const pearlWhiteGem = getAccentMat(textures, '#f8fafc', 1.08, 0.12, 0.12);

  // Pure crisp white clearcoated porcelain tile matching image_b979696b.png
  const openWorkerWhiteMat = getCachedMaterial(textures, 'oss-openworker-white-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.34,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  // Vivid royal cobalt-blue (#0068ec) sculpted 6-pointed star material matching image_b979696b.png
  const openWorkerCobaltMat = getCachedMaterial(textures, 'oss-openworker-cobalt-star-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0068ec,
      emissive: 0x0044b8,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Cobalt Star-Tipped Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, cobaltGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), skyCyanGem);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), cobaltGlow));
  const gemSet = [cobaltGlow, tealGlow, skyCyanGem, pearlWhiteGem];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
    gem.position.set(Math.cos(ka) * 1.32, Math.sin(ka) * 1.32, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 18), cleanBrass);
    bezel.position.copy(gem.position);
    ringA.add(gem, bezel);
  }

  const ringB = new THREE.Group();
  ringB.position.z = -0.035;
  ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.018, 10, 64), tealGlow));
  for (let k = 0; k < 12; k++) {
    const ka = (k / 12) * Math.PI * 2;
    const node = new THREE.Mesh(
      k % 3 === 0 ? new THREE.CylinderGeometry(0.026, 0.026, 0.075, 8) : new THREE.SphereGeometry(0.024, 10, 10),
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? cobaltGlow : skyCyanGem,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Porcelain-White (#ffffff) Tile & High-Relief Cobalt-Blue 6-Pointed OpenWorker Star
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, openWorkerWhiteMat);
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

  // Brushed-titanium hairline bevel liner bordering the white tile
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Pre-build 6-pointed sharp OpenWorker Star geometry matching image_b979696b.png
  const starR = 0.54;
  const starInner = starR * 0.255;
  const starShape = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = i % 2 === 0 ? starR : starInner;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const starBackGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.018,
    bevelEnabled: false,
  });
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.006,
    bevelSegments: 3,
  });

  const starHearts: THREE.Mesh[] = [];

  const buildOpenWorkerReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Crisp brushed-titanium mounting reveal + high-relief cobalt-blue 6-pointed OpenWorker star
    const starBack = new THREE.Mesh(starBackGeo, mats.brushedAluminumMat);
    starBack.position.z = 0.002;
    starBack.scale.set(1.03, 1.03, 1);

    const starMesh = new THREE.Mesh(starGeo, openWorkerCobaltMat);
    starMesh.position.z = 0.007;
    starMesh.castShadow = true;

    // Subtle faceted sapphire heart prism nestled cleanly inside the central hub of the cobalt star
    const heartPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), skyCyanGem);
    heartPrism.position.z = 0.068;
    heartPrism.scale.set(1, 1, 0.55);
    starHearts.push(heartPrism);

    face.add(starBack, starMesh, heartPrism);

    // 4 machined CNC titanium hex anchor pins cleanly in the 4 outer corners
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildOpenWorkerReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildOpenWorkerReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Cobalt-Sapphire Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, cobaltGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
    for (const h of starHearts) {
      h.rotation.z = t * 0.85;
    }
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `openworker` (`andrewyng/openworker`):
 * Stepped octagonal basalt, champagne-brass & cobalt-teal sanctuary dais with 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with 8 Effort-Routing indicator gauge bars (4 per flank),
 * front official OpenWorker Star Logo plaque + rear PR #677 Blueprint plaque,
 * twin gooseneck gallery lamps, crowning 3D Kinetic OpenWorker Neural-Star Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildOpenWorkerSovereignMonument(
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
  const tealAccent = getAccentMat(textures, entry.accent, 0.90, 0.18, 0.16);
  const cobaltAccent = getAccentMat(textures, '#0068ec', 0.98, 0.16, 0.16);
  const skyCyanAccent = getAccentMat(textures, '#38bdf8', 0.92, 0.18, 0.16);
  const pearlAccent = getAccentMat(textures, '#f8fafc', 0.90, 0.14, 0.14);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Cobalt/Teal Sanctuary Dais (r <= 2.34m)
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
  const tier2CobaltGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), cobaltAccent);
  tier2CobaltGlow.rotation.x = Math.PI / 2;
  tier2CobaltGlow.position.y = 0.245;
  const tier2TealGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), tealAccent);
  tier2TealGlow.rotation.x = Math.PI / 2;
  tier2TealGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2CobaltGlow, tier2TealGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? cobaltAccent : tealAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Effort-Routing Indicator Bars (4 per flank, y = 0.46 .. 2.74m)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [cobaltAccent, skyCyanAccent, tealAccent, pearlAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main OpenWorker Plaque & Rear PR #677 Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getOpenWorkerEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), tealAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic OpenWorker Star Astrolabe
  const { crestGroup, onUpdate } = buildOpenWorkerStarAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `mempalace` (`MemPalace/mempalace`):
 * PR #2605 — Knowledge-Graph temporal triple idempotency (`add_triple`).
 */
function getMemPalaceEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-mempalace-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0b1224', '#040710', '#818cf8');

    // Subtle ice-cyan & indigo CAD grid
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawMemPalaceLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd3fc';
    fitCenterText(ctx, 'TEMPORAL KG · PR #2605', 146, 72, 326, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'MemPalace/mempalace', 146, 110, 326, 'Georgia, serif', 23, 'bold');

    // Knowledge Graph Idempotency Card
    ctx.fillStyle = '#070b16';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#bae6fd';
    fitCenterText(ctx, 'CLOSED-INTERVAL ADD_TRIPLE IDEMPOTENCY', 256, 174, 396, 'monospace', 13, 'bold');

    drawMemPalaceLogo2D(ctx, 134, 248, 96);

    const kgRows: Array<[string, string]> = [
      ['REPLAY', 'Identical closed-interval triple'],
      ['GUARD', 'Dedupe matching [t_start, t_end]'],
      ['GRAPH', 'Zero duplicate temporal edges'],
      ['STATUS', '1 Merged PR · PR #2605 · Verified'],
    ];
    kgRows.forEach(([tag, label], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#101830';
      ctx.fillRect(216, ry - 12, 234, 23);
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.38)';
      ctx.strokeRect(216, ry - 12, 234, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = idx === 0 ? '#a5b4fc' : '#7dd3fc';
      fitCenterText(ctx, tag, 224, ry + 3, 56, 'monospace', 11, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, label, 284, ry + 3, 158, 'sans-serif', 12, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['PR #2605', 'Dedupe closed-interval add_triple replays', '#7dd3fc'],
      ['60.9k ★', 'Python · Open-Source AI Memory System', '#818cf8'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#090f22';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.38)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 15, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic Crystal Prism Astrolabe & Official MemPalace Crest (`mempalace`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 precision lugs
 *   plus East/West CNC Titanium & Ice-Cyan/Periwinkle Trunnion Wings (`3 & 9 o'clock`) with faceted diamond tips
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Spur Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Calibration Gimbal Rings with Ice-Cyan, Periwinkle & Crystal-White gems
 * - Centerpiece: Floating octagonal dark obsidian sanctuary deck suspended inside the central aperture by 4
 *   champagne-brass struts, cradling the full 360-degree **MemPalace Radiant Crystal Pyramid (`image_ed4bbddd.png`)**:
 *   translucent clearcoated sapphire-ice glass pyramid shell, luminous cyan edge ridges & inner square lattice frame,
 *   brilliant pulsing white-cyan energy core orb inside the crystal, vertical apex light spire, and 4 orbiting
 *   micro-diamond memory motes!
 */
function buildMemPalaceCrystalAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  crestGroup.userData.noMerge = true;
  crestGroup.userData.noSpin = true;

  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const indigoGlow = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const iceCyanGlow = getAccentMat(textures, '#7dd3fc', 1.18, 0.12, 0.12);
  const azureGlow = getAccentMat(textures, '#0284c7', 1.05, 0.16, 0.14);
  const coreWhiteGlow = getAccentMat(textures, '#e0f2fe', 1.45, 0.08, 0.08);

  const obsidianStageMat = getCachedMaterial(textures, 'oss-mempalace-obsidian-stage-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x090d16,
      emissive: 0x040710,
      emissiveIntensity: 0.24,
      roughness: 0.12,
      metalness: 0.36,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  const crystalGlassMat = getCachedMaterial(textures, 'oss-mempalace-crystal-glass-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.32,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );

  const beamSpireMat = getCachedMaterial(textures, 'oss-mempalace-beam-spire-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x7dd3fc,
      emissiveIntensity: 1.4,
      roughness: 0.1,
      metalness: 0.0,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Ice-Cyan Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, iceCyanGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), iceCyanGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), iceCyanGlow));
  const gemSet = [iceCyanGlow, indigoGlow, coreWhiteGlow, azureGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
    gem.position.set(Math.cos(ka) * 1.32, Math.sin(ka) * 1.32, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 18), cleanBrass);
    bezel.position.copy(gem.position);
    ringA.add(gem, bezel);
  }

  const ringB = new THREE.Group();
  ringB.position.z = -0.035;
  ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.018, 10, 64), indigoGlow));
  for (let k = 0; k < 12; k++) {
    const ka = (k / 12) * Math.PI * 2;
    const node = new THREE.Mesh(
      k % 3 === 0 ? new THREE.CylinderGeometry(0.026, 0.026, 0.075, 8) : new THREE.SphereGeometry(0.024, 10, 10),
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? iceCyanGlow : indigoGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Floating Obsidian Mirror Stage & Full 3D MemPalace Crystal Prism (`image_ed4bbddd.png`)
  // Inner satin-brass gimbal ring cradling the obsidian sanctuary deck inside the aperture
  const innerGimbal = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.036, 12, 64), cleanBrass);
  const innerGimbalGlow = new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.013, 8, 56), iceCyanGlow);
  crestGroup.add(innerGimbal, innerGimbalGlow);

  // Suspended octagonal dark-obsidian mirror stage at y = -0.46m anchored by brass cradle arms
  const stageY = -0.46;
  const obsidianStage = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.08, 8), obsidianStageMat);
  obsidianStage.position.y = stageY;
  obsidianStage.castShadow = true;
  // Perimeter champagne-brass torus bezel hugging only the outer rim (leaving top obsidian mirror exposed!)
  const stageRim = new THREE.Mesh(new THREE.TorusGeometry(0.695, 0.024, 8, 8), cleanBrass);
  stageRim.rotation.x = Math.PI / 2;
  stageRim.rotation.z = Math.PI / 8;
  stageRim.position.y = stageY + 0.032;
  const stageCyanInlay = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.011, 8, 8), iceCyanGlow);
  stageCyanInlay.rotation.x = Math.PI / 2;
  stageCyanInlay.rotation.z = Math.PI / 8;
  stageCyanInlay.position.y = stageY + 0.044;
  crestGroup.add(obsidianStage, stageRim, stageCyanInlay);

  for (const sx of [-1, 1] as const) {
    const deckArm = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.93, -0.18, 0),
      new THREE.Vector3(sx * 0.80, stageY - 0.02, 0),
      new THREE.Vector3(sx * 0.65, stageY, 0),
    ]);
    crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(deckArm, 10, 0.026, 8, false), cleanBrass));
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), cleanBrass);
    pin.position.set(sx * 0.94, -0.18, 0);
    crestGroup.add(pin);
  }

  // Rotating 3D MemPalace Crystal Pyramid Assembly cleanly elevated above the obsidian stage
  const pyramidGroup = new THREE.Group();
  pyramidGroup.position.set(0, stageY + 0.056, 0);
  const pyrR = 0.54;
  const pyrH = 0.74;
  const apexPt = new THREE.Vector3(0, pyrH, 0);

  // Dark obsidian chamfered square plinth plate with no z-fighting against open-ended glass faces
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.028, 0.74), obsidianStageMat);
  basePlate.position.y = 0.014;
  pyramidGroup.add(basePlate);

  const cornerPts: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cornerPts.push(new THREE.Vector3(Math.cos(a) * pyrR, 0.040, Math.sin(a) * pyrR));
  }

  // Open-ended translucent faceted glass pyramid shell (openEnded = true prevents bottom-cap z-fighting!)
  const crystalShell = new THREE.Mesh(new THREE.ConeGeometry(pyrR, pyrH - 0.040, 4, 1, true), crystalGlassMat);
  crystalShell.position.y = 0.040 + (pyrH - 0.040) * 0.5;
  crystalShell.rotation.y = Math.PI / 4;
  crystalShell.renderOrder = 2;
  pyramidGroup.add(crystalShell);

  // Helper to connect two 3D points with a crisp glowing crystal strut
  const addStrut = (p1: THREE.Vector3, p2: THREE.Vector3, rad: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 8), mat);
    strut.position.copy(p1).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    pyramidGroup.add(strut);
  };

  // 4 slant ridges + 4 base square perimeter bars + mid-height inner square crystal lattice
  const midPts: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    addStrut(cornerPts[i], apexPt, 0.015, iceCyanGlow);
    addStrut(cornerPts[i], cornerPts[next], 0.016, iceCyanGlow);
    const cornerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), coreWhiteGlow);
    cornerGem.position.copy(cornerPts[i]);
    pyramidGroup.add(cornerGem);

    const mid = new THREE.Vector3().lerpVectors(cornerPts[i], apexPt, 0.34);
    midPts.push(mid);
  }
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    addStrut(midPts[i], midPts[next], 0.010, coreWhiteGlow);
    // Inner cross-diagonals connecting mid lattice to core center
    addStrut(midPts[i], new THREE.Vector3(0, 0.28, 0), 0.008, azureGlow);
  }

  // Radiant suspended white-cyan core orb nested strictly INSIDE a larger translucent crystal diamond prism (zero clipping!)
  const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 18), coreWhiteGlow);
  coreOrb.position.set(0, 0.28, 0);
  const corePrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.165, 0), crystalGlassMat);
  corePrism.position.set(0, 0.28, 0);
  corePrism.rotation.y = Math.PI / 4;
  corePrism.renderOrder = 1;
  pyramidGroup.add(coreOrb, corePrism);

  // Apex crystal point & radiant vertical cyan-white light spire beaming upward
  const apexSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), coreWhiteGlow);
  apexSpark.position.copy(apexPt);
  const spireOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.042, 0.62, 12), beamSpireMat);
  spireOuter.position.set(0, pyrH + 0.31, 0);
  spireOuter.renderOrder = 3;
  const spireNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.015, 0.66, 10), coreWhiteGlow);
  spireNeedle.position.set(0, pyrH + 0.33, 0);
  pyramidGroup.add(apexSpark, spireOuter, spireNeedle);

  // 4 floating micro-crystal memory motes delicately orbiting cleanly OUTSIDE the pyramid faces
  const motes: THREE.Mesh[] = [];
  for (let m = 0; m < 4; m++) {
    const mote = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), m % 2 === 0 ? coreWhiteGlow : indigoGlow);
    pyramidGroup.add(mote);
    motes.push(mote);
  }
  crestGroup.add(pyramidGroup);

  // 5. Crowning Caged Ice-Cyan Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, iceCyanGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;

    pyramidGroup.rotation.y = t * 0.34;
    const pulse = 1 + Math.sin(t * 2.4) * 0.08;
    coreOrb.scale.setScalar(pulse);
    corePrism.rotation.y = -t * 0.9;

    for (let m = 0; m < motes.length; m++) {
      const ma = t * 0.85 + (m / 4) * Math.PI * 2;
      motes[m].position.set(
        Math.cos(ma) * 0.66,
        0.44 + Math.sin(t * 1.8 + m) * 0.09,
        Math.sin(ma) * 0.66,
      );
      motes[m].rotation.y = t * 1.6;
    }
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `mempalace` (`MemPalace/mempalace`):
 * Stepped octagonal basalt, champagne-brass & ice-cyan/periwinkle sanctuary dais with 4 corner caged crystal bollards,
 * chamfered brass-buttressed exhibition stele with 8 Temporal KG Interval gauge bars (4 per flank),
 * front official MemPalace Crystal Prism plaque + rear PR #2605 Blueprint plaque,
 * twin gooseneck gallery lamps, crowning 3D Kinetic MemPalace Crystal Pyramid Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildMemPalaceSovereignMonument(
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
  const indigoAccent = getAccentMat(textures, entry.accent, 0.90, 0.18, 0.16);
  const iceCyanAccent = getAccentMat(textures, '#7dd3fc', 0.98, 0.14, 0.14);
  const azureAccent = getAccentMat(textures, '#0284c7', 0.92, 0.18, 0.16);
  const starlightAccent = getAccentMat(textures, '#e0f2fe', 0.94, 0.14, 0.14);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Ice-Cyan/Indigo Sanctuary Dais (r <= 2.34m)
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
  const tier2CyanGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), iceCyanAccent);
  tier2CyanGlow.rotation.x = Math.PI / 2;
  tier2CyanGlow.position.y = 0.245;
  const tier2IndigoGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), indigoAccent);
  tier2IndigoGlow.rotation.x = Math.PI / 2;
  tier2IndigoGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2CyanGlow, tier2IndigoGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? iceCyanAccent : indigoAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Temporal KG Interval Gauge Bars (4 per flank, y = 0.46 .. 2.74m)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [iceCyanAccent, starlightAccent, azureAccent, indigoAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main MemPalace Plaque & Rear PR #2605 Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getMemPalaceEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), iceCyanAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning 3D Kinetic MemPalace Crystal Pyramid Astrolabe
  const { crestGroup, onUpdate } = buildMemPalaceCrystalAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `microsoft`:
 * 9 Merged PRs · 11 Commits across 5 Microsoft Beginners & AI Engineering Repositories.
 */
function getMicrosoftEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-microsoft-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0a1626', '#040912', '#22d3ee');

    // Subtle azure-cyan CAD engineering blueprint grid
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawMicrosoftLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    fitCenterText(ctx, 'UPSTREAM CONTRIBUTIONS · 5 REPOS', 146, 72, 326, 'monospace', 16, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'microsoft/*', 146, 110, 326, 'Georgia, serif', 25, 'bold');

    // 5-Repo Contribution Matrix Card
    ctx.fillStyle = '#060e1a';
    ctx.fillRect(46, 146, 420, 194);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 146, 420, 194);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    fitCenterText(ctx, '9 MERGED PRs · 11 COMMITS · REPO MATRIX', 256, 170, 396, 'monospace', 13, 'bold');

    drawMicrosoftLogo2D(ctx, 118, 256, 88);

    const repoRows: Array<[string, string, string]> = [
      ['3 PRs', 'generative-ai-for-beginners (#1402-05)', '#f25022'],
      ['2 PRs', 'ML-For-Beginners (#1046, #1047)', '#7fba00'],
      ['2 PRs', 'ai-agents-for-beginners (#782, #786)', '#00a4ef'],
      ['1 PR ', 'AI-For-Beginners (#758 README fix)', '#ffb900'],
      ['1 PR ', 'Web-Dev-For-Beginners (#1931 CodePen)', '#22d3ee'],
    ];
    repoRows.forEach(([tag, label, col], idx) => {
      const ry = 196 + idx * 28;
      ctx.fillStyle = '#0d1b2e';
      ctx.fillRect(184, ry - 11, 268, 22);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.strokeRect(184, ry - 11, 268, 22);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 192, ry + 3, 46, 'monospace', 11, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, label, 240, ry + 3, 206, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['AGENTS', 'MCP resumption tokens & empty-tail stream recovery', '#00a4ef'],
      ['SHARED', 'Prompt whitespace preservation & URL port validation', '#f25022'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 374 + idx * 50;
      ctx.fillStyle = '#091526';
      ctx.fillRect(46, y - 22, 420, 40);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.38)';
      ctx.strokeRect(46, y - 22, 420, 40);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 76, 'monospace', 14, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 142, y + 3, 312, 'sans-serif', 13, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic Microsoft Precision Astrolabe (`microsoft`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 precision lugs
 *   plus East/West CNC Titanium & Azure-Cyan Trunnion Wings (`3 & 9 o'clock`) with faceted octahedron gems
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Spur Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Calibration Gimbal Rings set with Microsoft 4-Color Gem Octahedrons
 *   (`#f25022`, `#7fba00`, `#00a4ef`, `#ffb900`)
 * - Centerpiece: Double-sided architectural off-white porcelain (`#f3f3f3`) rounded-square plate framed in stepped
 *   champagne brass & brushed titanium, bearing the crisp beveled 4-pane Microsoft Flag Crest (`image_518751bb.png`)
 *   with exact orientation on BOTH front and rear faces, clearcoated lacquer prism panes + titanium shadow reveals!
 * - Crowning Caged Azure-Cyan Crystal Lantern Finial + Twin Brass Volute Scroll Brackets at y = 1.85m
 */
function buildMicrosoftPrecisionAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const azureCyanGlow = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const msRedGlow = getAccentMat(textures, '#f25022', 0.88, 0.16, 0.14);
  const msGreenGlow = getAccentMat(textures, '#7fba00', 0.88, 0.16, 0.14);
  const msBlueGlow = getAccentMat(textures, '#00a4ef', 0.92, 0.16, 0.14);
  const msYellowGlow = getAccentMat(textures, '#ffb900', 0.88, 0.16, 0.14);

  const porcelainTileMat = getCachedMaterial(textures, 'oss-microsoft-porcelain-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f4f5,
      emissive: 0x334155,
      emissiveIntensity: 0.10,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  const buildQuadPaneMat = (key: string, hex: number, emissiveHex: number) =>
    getCachedMaterial(textures, key, () =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: emissiveHex,
        emissiveIntensity: 0.28,
        roughness: 0.08,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      }),
    );

  const paneRedMat = buildQuadPaneMat('oss-ms-pane-red-v1', 0xf25022, 0xb92b07);
  const paneGreenMat = buildQuadPaneMat('oss-ms-pane-green-v1', 0x7fba00, 0x456b00);
  const paneBlueMat = buildQuadPaneMat('oss-ms-pane-blue-v1', 0x00a4ef, 0x006399);
  const paneYellowMat = buildQuadPaneMat('oss-ms-pane-yellow-v1', 0xffb900, 0xa86b00);

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Azure-Cyan Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, msBlueGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), azureCyanGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), azureCyanGlow));
  const gemSet = [msRedGlow, msGreenGlow, msYellowGlow, msBlueGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
    const colorNodeMat = [msRedGlow, msGreenGlow, msBlueGlow, msYellowGlow][k % 4];
    const node = new THREE.Mesh(
      k % 3 === 0 ? new THREE.CylinderGeometry(0.026, 0.026, 0.075, 8) : new THREE.SphereGeometry(0.024, 10, 10),
      k % 3 === 0 ? cleanBrass : colorNodeMat,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Porcelain (#f4f4f5) Precision Tile & High-Relief 4-Pane Microsoft Crest (`image_518751bb.png`)
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.125;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 16,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, porcelainTileMat);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  chassisGroup.add(cardMesh);

  // Stepped satin-brass outer bezel frame
  const frameOuter = makeRoundedSquareShape(halfCard + 0.06, cornerR + 0.025);
  const frameHole = makeRoundedSquareShape(halfCard - 0.01, cornerR - 0.01);
  frameOuter.holes.push(frameHole);
  const frameGeo = new THREE.ExtrudeGeometry(frameOuter, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 16,
  });
  frameGeo.translate(0, 0, -0.085);
  const frameMesh = new THREE.Mesh(frameGeo, cleanBrass);
  frameMesh.castShadow = true;
  chassisGroup.add(frameMesh);

  // Brushed-titanium hairline bevel liner bordering the white porcelain plate
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.022);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 14 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Crisp square pane shapes with sharp corners matching `image_518751bb.png`
  const makeSharpSquareShape = (half: number): THREE.Shape => {
    const s = new THREE.Shape();
    s.moveTo(-half, -half);
    s.lineTo(half, -half);
    s.lineTo(half, half);
    s.lineTo(-half, half);
    s.closePath();
    return s;
  };
  const paneHalf = 0.228; // total width 0.456m per pane, crisp 0.072m center cross gap!
  const paneCenterOff = 0.264;
  const paneRevealGeo = new THREE.ExtrudeGeometry(makeSharpSquareShape(paneHalf + 0.012), {
    depth: 0.018,
    bevelEnabled: false,
  });
  const paneTileGeo = new THREE.ExtrudeGeometry(makeSharpSquareShape(paneHalf), {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.009,
    bevelSegments: 4,
  });

  const quadSpecs: Array<{
    ox: number;
    oy: number;
    paneMat: THREE.Material;
  }> = [
    { ox: -paneCenterOff, oy: paneCenterOff, paneMat: paneRedMat }, // Top-Left: Orange-Red (#f25022)
    { ox: paneCenterOff, oy: paneCenterOff, paneMat: paneGreenMat }, // Top-Right: Leaf Green (#7fba00)
    { ox: -paneCenterOff, oy: -paneCenterOff, paneMat: paneBlueMat }, // Bottom-Left: Azure Blue (#00a4ef)
    { ox: paneCenterOff, oy: -paneCenterOff, paneMat: paneYellowMat }, // Bottom-Right: Amber Gold (#ffb900)
  ];

  const buildMicrosoftReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Brushed-titanium precision reveal plinth + crisp beveled clearcoated Microsoft 4-pane squares
    for (const q of quadSpecs) {
      const reveal = new THREE.Mesh(paneRevealGeo, mats.brushedAluminumMat);
      reveal.position.set(q.ox, q.oy, 0.002);

      const pane = new THREE.Mesh(paneTileGeo, q.paneMat);
      pane.position.set(q.ox, q.oy, 0.008);
      pane.castShadow = true;

      face.add(reveal, pane);
    }

    // 4 machined CNC titanium corner fasteners cleanly outside the 2x2 grid
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.095), py * (halfCard - 0.095), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildMicrosoftReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildMicrosoftReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Azure-Cyan Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, msBlueGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `microsoft` (9 Merged PRs across 5 Repos):
 * Stepped octagonal dark basalt, champagne-brass & cyan sanctuary dais with 4 corner caged crystal bollards
 * glowing in Microsoft's 4 official brand colors (#f25022, #7fba00, #00a4ef, #ffb900),
 * chamfered brass-buttressed exhibition stele with 8 illuminated 4-quadrant gauge bars (4 per flank),
 * front official Microsoft 4-pane plaque + rear 5-Repo PR Engineering Blueprint plaque,
 * twin gooseneck gallery lamps, crowning 3D Kinetic Microsoft Precision Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildMicrosoftSovereignMonument(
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
  const cyanAccent = getAccentMat(textures, entry.accent, 0.92, 0.16, 0.16);
  const msRedAccent = getAccentMat(textures, '#f25022', 0.92, 0.16, 0.16);
  const msGreenAccent = getAccentMat(textures, '#7fba00', 0.92, 0.16, 0.16);
  const msBlueAccent = getAccentMat(textures, '#00a4ef', 0.94, 0.16, 0.16);
  const msYellowAccent = getAccentMat(textures, '#ffb900', 0.92, 0.16, 0.16);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Azure Sanctuary Dais (r <= 2.34m)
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
  const tier2BlueGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), msBlueAccent);
  tier2BlueGlow.rotation.x = Math.PI / 2;
  tier2BlueGlow.position.y = 0.245;
  const tier2CyanGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), cyanAccent);
  tier2CyanGlow.rotation.x = Math.PI / 2;
  tier2CyanGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2BlueGlow, tier2CyanGlow, tier3Plate, tier3Rim, tier3Inlay);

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

  const cornerColors = [msRedAccent, msGreenAccent, msBlueAccent, msYellowAccent];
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
      cornerColors[c],
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Microsoft 4-Quadrant Gauge Bars (4 per flank, y = 0.46 .. 2.74m)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [msRedAccent, msGreenAccent, msBlueAccent, msYellowAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Microsoft Plaque & Rear 5-Repo PR Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getMicrosoftEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), msBlueAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic Microsoft Precision Astrolabe
  const { crestGroup, onUpdate } = buildMicrosoftPrecisionAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `odysseus-dev`:
 * 3 Merged PRs (#6369, #6370, #6415) in `odysseus-dev/odysseus` — Fail-Closed API & Cookbook Reliability.
 */
function getOdysseusEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-odysseus-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#170c10', '#080406', '#e16b6d');

    // Subtle coral-terracotta nautical drafting grid
    ctx.strokeStyle = 'rgba(225, 107, 109, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawOdysseusLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fca5a5';
    fitCenterText(ctx, 'FAIL-CLOSED GUARDS · 3 PRs', 146, 72, 326, 'monospace', 17, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'odysseus-dev/odysseus', 146, 110, 326, 'Georgia, serif', 23, 'bold');

    // Fail-Closed Input Validation Card
    ctx.fillStyle = '#11070a';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#e16b6d';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fecdd3';
    fitCenterText(ctx, 'SAFETY & INPUT VALIDATION MATRIX', 256, 174, 396, 'monospace', 13, 'bold');

    drawOdysseusLogo2D(ctx, 126, 248, 92);

    const prRows: Array<[string, string, string]> = [
      ['PR #6415', 'Refuse empty write_file body', '#e16b6d'],
      ['PR #6370', 'Reject blank memory_id on edit', '#fda4af'],
      ['PR #6369', 'Fix NameError in hf-gguf-files', '#fb7185'],
      ['GUARD', 'Zero silent file truncation', '#f59e0b'],
    ];
    prRows.forEach(([tag, label, col], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#1c0e13';
      ctx.fillRect(198, ry - 12, 252, 23);
      ctx.strokeStyle = 'rgba(225, 107, 109, 0.36)';
      ctx.strokeRect(198, ry - 12, 252, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 206, ry + 3, 62, 'monospace', 11, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, label, 272, ry + 3, 170, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['WRITE API', 'Blocks accidental 0-byte truncation payloads', '#e16b6d'],
      ['96.4k ★', 'Python · Self-Hosted AI Workspace', '#fca5a5'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#13090d';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(225, 107, 109, 0.38)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 14, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic Odysseus Maritime Chronometer Astrolabe (`odysseus`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 compass degree lugs
 *   plus East/West CNC Titanium & Coral-Terracotta Trunnion Wings (`3 & 9 o'clock`) with faceted terracotta gems
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Spur Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Navigation Gimbal Rings with Coral-Terracotta (#e16b6d), Deep Burgundy (#9c4648),
 *   Rose-Pearl (#fda4af) & Warm Sunset Gold octahedron gems
 * - Centerpiece: Double-sided deep obsidian (#0d1117) rounded-square marine slate framed in stepped champagne brass
 *   & brushed titanium, bearing the crisp high-relief 3D **Odysseus Sailboat & Ocean Wave Crest (`image_0b40d477.png`)**:
 *   clearcoated luminous coral-terracotta mainsail + rich burgundy-terracotta foresail + sleek swept ocean wave ribbon
 *   on BOTH front and rear faces with subtle titanium shadow-reveal underlays!
 * - Crowning Caged Coral-Terracotta Crystal Lantern Finial + Twin Brass Volute Scroll Brackets at y = 1.85m
 */
function buildOdysseusVoyagerAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const coralGlow = getAccentMat(textures, entry.accent, 0.94, 0.16, 0.14);
  const deepCoralGlow = getAccentMat(textures, '#9c4648', 0.72, 0.20, 0.18);
  const rosePearlGlow = getAccentMat(textures, '#fda4af', 0.90, 0.14, 0.14);
  const amberSparkGlow = getAccentMat(textures, '#f59e0b', 0.88, 0.16, 0.14);

  const obsidianCardMat = getCachedMaterial(textures, 'oss-odysseus-obsidian-card-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0d1117,
      emissive: 0x160a0d,
      emissiveIntensity: 0.22,
      roughness: 0.10,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  const mainSailCoralMat = getCachedMaterial(textures, 'oss-odysseus-mainsail-coral-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xe16b6d,
      emissive: 0x9e2f32,
      emissiveIntensity: 0.36,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );

  const jibSailBurgundyMat = getCachedMaterial(textures, 'oss-odysseus-jibsail-burgundy-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x9c4648,
      emissive: 0x521d20,
      emissiveIntensity: 0.24,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 0.92,
      clearcoatRoughness: 0.07,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Coral-Terracotta Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, coralGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), coralGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), coralGlow));
  const gemSet = [coralGlow, rosePearlGlow, deepCoralGlow, amberSparkGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? coralGlow : rosePearlGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Obsidian (#0d1117) Rounded-Square Marine Slate & 3D Sailboat Crest (`image_0b40d477.png`)
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, obsidianCardMat);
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

  // Brushed-titanium hairline bevel liner bordering the dark obsidian slate
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Pre-build high-precision 2-tone Sailboat & Rounded Ocean Wave shapes (`S = 1.12m`, Three.js Y-up)
  const S = 1.12;
  const mainSailShape = new THREE.Shape();
  mainSailShape.moveTo(0.08 * S, 0.39 * S);
  mainSailShape.lineTo(-0.32 * S, -0.12 * S);
  mainSailShape.lineTo(0.08 * S, -0.12 * S);
  mainSailShape.closePath();

  const jibSailShape = new THREE.Shape();
  jibSailShape.moveTo(0.08 * S, 0.20 * S);
  jibSailShape.lineTo(0.38 * S, -0.12 * S);
  jibSailShape.lineTo(0.08 * S, -0.12 * S);
  jibSailShape.closePath();

  const waveCurve = new THREE.SplineCurve([
    new THREE.Vector2(-0.42 * S, -0.22 * S),
    new THREE.Vector2(-0.27 * S, -0.135 * S),
    new THREE.Vector2(-0.08 * S, -0.205 * S),
    new THREE.Vector2(0.16 * S, -0.278 * S),
    new THREE.Vector2(0.44 * S, -0.195 * S),
  ]);
  const waveShape = buildRoundedStrokeShape2D(waveCurve.getPoints(36), 0.046 * S, 10);

  const mainSailRevealGeo = new THREE.ExtrudeGeometry(mainSailShape, { depth: 0.016, bevelEnabled: false });
  const mainSailGeo = new THREE.ExtrudeGeometry(mainSailShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.008,
    bevelSegments: 3,
  });

  const jibSailRevealGeo = new THREE.ExtrudeGeometry(jibSailShape, { depth: 0.016, bevelEnabled: false });
  const jibSailGeo = new THREE.ExtrudeGeometry(jibSailShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.007,
    bevelSegments: 3,
  });

  const waveRevealGeo = new THREE.ExtrudeGeometry(waveShape, { depth: 0.018, bevelEnabled: false });
  const waveGeo = new THREE.ExtrudeGeometry(waveShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.009,
    bevelSegments: 3,
  });

  const buildOdysseusReliefFace = (): THREE.Group => {
    const face = new THREE.Group();
    const yShift = -0.045;

    // Brushed-brass / titanium subtle shadow reveals + crisp 2-tone coral-terracotta sails + wave
    const mainReveal = new THREE.Mesh(mainSailRevealGeo, cleanBrass);
    mainReveal.position.set(0, yShift, 0.002);
    mainReveal.scale.set(1.025, 1.02, 1);
    const mainMesh = new THREE.Mesh(mainSailGeo, mainSailCoralMat);
    mainMesh.position.set(0, yShift, 0.008);
    mainMesh.castShadow = true;

    const jibReveal = new THREE.Mesh(jibSailRevealGeo, mats.brushedAluminumMat);
    jibReveal.position.set(0, yShift, 0.002);
    jibReveal.scale.set(1.025, 1.02, 1);
    const jibMesh = new THREE.Mesh(jibSailGeo, jibSailBurgundyMat);
    jibMesh.position.set(0, yShift, 0.006);
    jibMesh.castShadow = true;

    const waveReveal = new THREE.Mesh(waveRevealGeo, cleanBrass);
    waveReveal.position.set(0, yShift, 0.002);
    waveReveal.scale.set(1.015, 1.04, 1);
    const waveMesh = new THREE.Mesh(waveGeo, mainSailCoralMat);
    waveMesh.position.set(0, yShift, 0.010);
    waveMesh.castShadow = true;

    face.add(mainReveal, mainMesh, jibReveal, jibMesh, waveReveal, waveMesh);

    // 4 machined CNC champagne-brass corner pins cleanly outside the nautical emblem
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), cleanBrass);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildOdysseusReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildOdysseusReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Coral-Terracotta Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, coralGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `odysseus-dev` (`odysseus`):
 * Stepped octagonal dark basalt, champagne-brass & coral-terracotta (#e16b6d) sanctuary dais with 4 corner caged
 * crystal bollards glowing in coral-terracotta & rose-pearl, chamfered brass-buttressed exhibition stele with
 * 8 Fail-Closed Guard indicator gauge bars (4 per flank), front official Odysseus Sailboat plaque + rear PR
 * Engineering Blueprint plaque, twin gooseneck gallery lamps, crowning 3D Kinetic Odysseus Maritime Astrolabe,
 * and gate-aligned Fingerprint Verification Lectern.
 */
function buildOdysseusSovereignMonument(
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
  const coralAccent = getAccentMat(textures, entry.accent, 0.94, 0.16, 0.15);
  const deepCoralAccent = getAccentMat(textures, '#9c4648', 0.84, 0.20, 0.18);
  const rosePearlAccent = getAccentMat(textures, '#fda4af', 0.90, 0.14, 0.14);
  const amberAccent = getAccentMat(textures, '#f59e0b', 0.88, 0.16, 0.15);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Coral-Terracotta Sanctuary Dais (r <= 2.34m)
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
  const tier2DeepCoralGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), deepCoralAccent);
  tier2DeepCoralGlow.rotation.x = Math.PI / 2;
  tier2DeepCoralGlow.position.y = 0.245;
  const tier2CoralGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), coralAccent);
  tier2CoralGlow.rotation.x = Math.PI / 2;
  tier2CoralGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2DeepCoralGlow, tier2CoralGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? coralAccent : rosePearlAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Coral-Terracotta Guard Gauge Bars (4 per flank, y = 0.46 .. 2.74m)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [coralAccent, rosePearlAccent, deepCoralAccent, amberAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Odysseus Plaque & Rear 3-PR Fail-Closed Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getOdysseusEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), coralAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic Odysseus Maritime Astrolabe
  const { crestGroup, onUpdate } = buildOdysseusVoyagerAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `stellarcanary`:
 * PR #90 in `StellarCanary/ProtocolCanary-Fixtures` — Recursive nested-directory fixture discovery.
 */
function getStellarCanaryEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-stellarcanary-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#141820', '#090b10', '#fbbf24');

    // Subtle canary-gold celestial grid
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawStellarCanaryLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    fitCenterText(ctx, 'COMPATIBILITY CHECKER · PR #90', 146, 72, 326, 'monospace', 16, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'ProtocolCanary-Fixtures', 146, 110, 326, 'Georgia, serif', 22, 'bold');

    // Verification & Discovery Card
    ctx.fillStyle = '#0e1118';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    fitCenterText(ctx, 'RECURSIVE FIXTURE VALIDATION COVERAGE', 256, 174, 396, 'monospace', 13, 'bold');

    drawStellarCanaryLogo2D(ctx, 126, 248, 92);

    const checkRows: Array<[string, string, string]> = [
      ['PR #90', 'Recursive nested dir discovery', '#fbbf24'],
      ['SUITE', 'test(validate) coverage test', '#fde047'],
      ['SCOPE', 'Versioned protocol schemas', '#f8fafc'],
      ['PASS ✓', '1 Merged PR · Verified Green', '#fbbf24'],
    ];
    checkRows.forEach(([tag, label, col], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#181d28';
      ctx.fillRect(198, ry - 12, 252, 23);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.36)';
      ctx.strokeRect(198, ry - 12, 252, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 206, ry + 3, 58, 'monospace', 11, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, label, 268, ry + 3, 174, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['VALIDATE', 'Walks nested fixture trees reliably', '#fbbf24'],
      ['PYTHON', 'StellarCanary · Protocol-Canary Tooling', '#f8fafc'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#111620';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 14, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic StellarCanary Celestial Orrery Astrolabe (`stellarcanary`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 precision star-vernier lugs
 *   plus East/West CNC Titanium & Canary-Gold Trunnion Wings (`3 & 9 o'clock`) with faceted canary octahedron gems
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Spur Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Celestial Gimbal Rings studded with Canary Gold (#fbbf24), Starlight White (#f8fafc),
 *   and Solar Amber (#f59e0b) octahedron gems
 * - Centerpiece: Double-sided dark cosmic-slate (#141820) rounded-square medallion framed in stepped champagne brass
 *   & brushed titanium, bearing the crisp full high-relief 3D **StellarCanary Crest (`image_3a496ab1.png`)**:
 *   pure celestial-white planetary horizon dome + tilted elliptical orbit ring + 4-pointed starburst (`✦`) +
 *   beveled clearcoated Canary Gold bird silhouette with eye & wing-fold carving + white-rimmed verification
 *   checkmark seal (`✓`), rendered with identical left-to-right alignment on BOTH front and rear faces!
 * - Crowning Caged Canary-Gold Crystal Lantern Finial + Twin Brass Volute Scroll Brackets at y = 1.85m
 */
function buildStellarCanaryOrreryAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const canaryGoldGlow = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const warmAmberGlow = getAccentMat(textures, '#f59e0b', 0.88, 0.18, 0.16);
  const starWhiteGlow = getAccentMat(textures, '#f8fafc', 0.92, 0.12, 0.14);
  const paleSunGlow = getAccentMat(textures, '#fde047', 0.92, 0.14, 0.14);

  const cosmicSlateMat = getCachedMaterial(textures, 'oss-stellarcanary-cosmic-slate-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x141820,
      emissive: 0x0b0e14,
      emissiveIntensity: 0.22,
      roughness: 0.10,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  const canaryBodyMat = getCachedMaterial(textures, 'oss-stellarcanary-gold-bird-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffb800,
      emissive: 0xd97706,
      emissiveIntensity: 0.44,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
    }),
  );

  const orbitWhiteMat = getCachedMaterial(textures, 'oss-stellarcanary-orbit-white-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      emissive: 0xcbd5e1,
      emissiveIntensity: 0.38,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Canary-Gold Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, canaryGoldGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), canaryGoldGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), canaryGoldGlow));
  const gemSet = [canaryGoldGlow, starWhiteGlow, warmAmberGlow, paleSunGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? canaryGoldGlow : starWhiteGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Cosmic-Slate (#141820) Medallion & 3D StellarCanary Crest (`image_3a496ab1.png`)
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.044);
  const cardMesh = new THREE.Mesh(cardGeo, cosmicSlateMat);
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

  // Brushed-titanium hairline bevel liner bordering the cosmic slate
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, mats.brushedAluminumMat));

  // Cosmic-slate radial + STELLARCANARY lockup faceplate material
  const medallionFaceMat = getCachedMaterial(textures, 'oss-stellarcanary-medallion-face-v1', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    ctx.clearRect(0, 0, 1024, 1024);

    // Rounded-square cosmic slate radial background matching image_bfdc57ef.png / image_3a496ab1.png
    const pad = 12;
    const w = 1024 - pad * 2;
    const cr = 112;
    ctx.beginPath();
    ctx.moveTo(pad + cr, pad);
    ctx.lineTo(pad + w - cr, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + cr);
    ctx.lineTo(pad + w, pad + w - cr);
    ctx.quadraticCurveTo(pad + w, pad + w, pad + w - cr, pad + w);
    ctx.lineTo(pad + cr, pad + w);
    ctx.quadraticCurveTo(pad, pad + w, pad, pad + w - cr);
    ctx.lineTo(pad, pad + cr);
    ctx.quadraticCurveTo(pad, pad, pad + cr, pad);
    ctx.closePath();

    const bg = ctx.createRadialGradient(512, 415, 28, 512, 460, 620);
    bg.addColorStop(0, '#232c40');
    bg.addColorStop(0.45, '#171d2a');
    bg.addColorStop(1, '#0e121a');
    ctx.fillStyle = bg;
    ctx.fill();

    // Subtle soft golden-amber nebula halo right behind the canary center
    const nebula = ctx.createRadialGradient(524, 420, 16, 524, 420, 310);
    nebula.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    nebula.addColorStop(0.5, 'rgba(245, 158, 11, 0.06)');
    nebula.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(pad, pad, w, w);

    // Delicate cosmic rounded hairline frame rule inside the bevel
    const fPad = 44;
    const fw = 1024 - fPad * 2;
    const fcr = 84;
    ctx.beginPath();
    ctx.moveTo(fPad + fcr, fPad);
    ctx.lineTo(fPad + fw - fcr, fPad);
    ctx.quadraticCurveTo(fPad + fw, fPad, fPad + fw, fPad + fcr);
    ctx.lineTo(fPad + fw, fPad + fw - fcr);
    ctx.quadraticCurveTo(fPad + fw, fPad + fw, fPad + fw - fcr, fPad + fw);
    ctx.lineTo(fPad + fcr, fPad + fw);
    ctx.quadraticCurveTo(fPad, fPad + fw, fPad, fPad + fw - fcr);
    ctx.lineTo(fPad, fPad + fcr);
    ctx.quadraticCurveTo(fPad, fPad, fPad + fcr, fPad);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Official two-tone STELLAR (white) + CANARY (gold) + PROTOCOL COMPATIBILITY CHECKER lockup at bottom
    ctx.font = '800 92px system-ui, -apple-system, "Segoe UI", sans-serif';
    const wStellar = ctx.measureText('STELLAR').width;
    const wCanary = ctx.measureText('CANARY').width;
    const totalW = wStellar + wCanary;
    const startX = 512 - totalW * 0.5;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.28)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('STELLAR', startX, 822);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('CANARY', startX + wStellar, 822);
    ctx.shadowBlur = 0;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 24px monospace';
    ctx.fillText('P R O T O C O L   C O M P A T I B I L I T Y   C H E C K E R', 512, 892);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.24,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.26,
      metalness: 0.14,
    });
  });

  // Flush radial cosmic-slate & STELLARCANARY lockup faceplates (front & back)
  const facePlateGeo = new THREE.PlaneGeometry(1.30, 1.30);
  const frontFacePlate = new THREE.Mesh(facePlateGeo, medallionFaceMat);
  frontFacePlate.position.z = 0.085;
  const backFacePlate = new THREE.Mesh(facePlateGeo, medallionFaceMat);
  backFacePlate.position.z = -0.085;
  backFacePlate.rotation.y = Math.PI;
  chassisGroup.add(frontFacePlate, backFacePlate);

  // Pre-build 3D StellarCanary emblem shapes (`S = 1.14m`, shifted up to `y = +0.105` above the lockup, Three.js Y-up)
  const S = 1.14;
  const emblemOffsetY = 0.105;

  // (a) Planetary dome arc (sleek sweeping top dome stopping cleanly behind crown + subtle bottom arc)
  const buildArcPoints = (cx: number, cy: number, r: number, a0: number, a1: number, segs: number): THREE.Vector2[] => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (i / segs) * (a1 - a0);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
    return pts;
  };
  const topDomeShape = buildRoundedStrokeShape2D(
    buildArcPoints(-0.025 * S, -0.015 * S, 0.345 * S, Math.PI * 1.04, Math.PI * 0.22, 32),
    0.0105 * S,
    8,
  );
  const botDomeShape = buildRoundedStrokeShape2D(
    buildArcPoints(-0.025 * S, -0.015 * S, 0.345 * S, Math.PI * 1.39, Math.PI * 1.53, 14),
    0.0105 * S,
    8,
  );
  const topDomeGeo = new THREE.ExtrudeGeometry(topDomeShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 2 });
  const botDomeGeo = new THREE.ExtrudeGeometry(botDomeShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 2 });

  // (b) Tapered comet-swoosh planetary orbit crescents (left swoosh + right crescent wing, matching image_bfdc57ef.png)
  const buildTaperedOrbitCrescentShape = (aStart: number, aEnd: number, maxHalfW: number, tipHalfW: number): THREE.Shape => {
    const segs = 36;
    const rotOrbit = 0.41; // ~23.5 deg upward-right in Three.js Y-up
    const cosO = Math.cos(rotOrbit);
    const sinO = Math.sin(rotOrbit);
    const ocx = 0.015 * S;
    const ocy = -0.04 * S;
    const rx = 0.445 * S;
    const ry = 0.118 * S;
    const outerPts: THREE.Vector2[] = [];
    const innerPts: THREE.Vector2[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = aStart + t * (aEnd - aStart);
      const halfW = tipHalfW + (maxHalfW - tipHalfW) * Math.pow(Math.sin(t * Math.PI), 0.78);
      const ex = Math.cos(a) * rx;
      const ey = Math.sin(a) * ry;
      const nxRaw = Math.cos(a) / rx;
      const nyRaw = Math.sin(a) / ry;
      const nLen = Math.hypot(nxRaw, nyRaw) || 1;
      const nx = nxRaw / nLen;
      const ny = nyRaw / nLen;
      const ox = ex + nx * halfW;
      const oy = ey + ny * halfW;
      const ix = ex - nx * halfW;
      const iy = ey - ny * halfW;
      outerPts.push(new THREE.Vector2(ocx + ox * cosO - oy * sinO, ocy + ox * sinO + oy * cosO));
      innerPts.push(new THREE.Vector2(ocx + ix * cosO - iy * sinO, ocy + ix * sinO + iy * cosO));
    }
    const shape = new THREE.Shape();
    shape.moveTo(outerPts[0].x, outerPts[0].y);
    for (let i = 1; i < outerPts.length; i++) shape.lineTo(outerPts[i].x, outerPts[i].y);
    for (let i = innerPts.length - 1; i >= 0; i--) shape.lineTo(innerPts[i].x, innerPts[i].y);
    shape.closePath();
    return shape;
  };
  const leftOrbitShape = buildTaperedOrbitCrescentShape(Math.PI * 0.52, Math.PI * 1.38, 0.0185 * S, 0.002 * S);
  const rightOrbitShape = buildTaperedOrbitCrescentShape(-Math.PI * 0.34, Math.PI * 0.34, 0.0185 * S, 0.002 * S);
  const leftOrbitGeo = new THREE.ExtrudeGeometry(leftOrbitShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.002, bevelSegments: 2 });
  const rightOrbitGeo = new THREE.ExtrudeGeometry(rightOrbitShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.002, bevelSegments: 2 });

  // (c) Concave 4-Pointed Celestial Starburst (`✦`) in upper-left sky
  const sx = -0.195 * S;
  const sy = 0.135 * S;
  const rOuter = 0.088 * S;
  const rCtrl = 0.020 * S;
  const starShape = new THREE.Shape();
  starShape.moveTo(sx, sy + rOuter);
  starShape.quadraticCurveTo(sx + rCtrl, sy + rCtrl, sx + rOuter, sy);
  starShape.quadraticCurveTo(sx + rCtrl, sy - rCtrl, sx, sy - rOuter);
  starShape.quadraticCurveTo(sx - rCtrl, sy - rCtrl, sx - rOuter, sy);
  starShape.quadraticCurveTo(sx - rCtrl, sy + rCtrl, sx, sy + rOuter);
  starShape.closePath();
  const starBurstGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2, curveSegments: 16 });

  // (d) High-detail contoured Golden Canary silhouette with carved folded wing & curved beak (`image_5a62e188.png`, Three.js Y-up)
  const canaryShape = new THREE.Shape();
  canaryShape.moveTo(-0.218 * S, -0.192 * S); // pointed folded wingtip above tail
  canaryShape.bezierCurveTo(-0.165 * S, -0.075 * S, -0.090 * S, 0.045 * S, -0.025 * S, 0.135 * S); // wing back to nape
  canaryShape.bezierCurveTo(0.030 * S, 0.228 * S, 0.138 * S, 0.242 * S, 0.195 * S, 0.172 * S); // rounded crown to forehead
  canaryShape.quadraticCurveTo(0.245 * S, 0.164 * S, 0.282 * S, 0.140 * S); // curved upper beak tip
  canaryShape.quadraticCurveTo(0.240 * S, 0.118 * S, 0.202 * S, 0.112 * S); // lower beak chin
  canaryShape.bezierCurveTo(0.218 * S, 0.015 * S, 0.180 * S, -0.115 * S, 0.060 * S, -0.195 * S); // breast & upper belly
  canaryShape.bezierCurveTo(-0.015 * S, -0.238 * S, -0.095 * S, -0.242 * S, -0.135 * S, -0.245 * S); // lower belly to tail
  canaryShape.quadraticCurveTo(-0.178 * S, -0.282 * S, -0.208 * S, -0.312 * S); // under-tail curve
  canaryShape.lineTo(-0.258 * S, -0.312 * S); // tail tip
  canaryShape.quadraticCurveTo(-0.205 * S, -0.255 * S, -0.165 * S, -0.215 * S); // upper tail to wing cutout
  // Deep carved wing-fold cutout channel separating folded wing from body/tail
  canaryShape.bezierCurveTo(-0.075 * S, -0.155 * S, 0.015 * S, -0.085 * S, 0.068 * S, 0.008 * S);
  canaryShape.bezierCurveTo(0.078 * S, 0.028 * S, 0.056 * S, 0.042 * S, 0.042 * S, 0.022 * S);
  canaryShape.bezierCurveTo(-0.022 * S, -0.065 * S, -0.105 * S, -0.145 * S, -0.218 * S, -0.192 * S);
  canaryShape.closePath();

  const canaryGeo = new THREE.ExtrudeGeometry(canaryShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 32,
  });

  // (e) Crisp sharp-cornered Verification Checkmark glyph (`✓`)
  const checkShape = new THREE.Shape();
  checkShape.moveTo(-0.058 * S, 0.004 * S);
  checkShape.lineTo(-0.014 * S, -0.044 * S);
  checkShape.lineTo(0.064 * S, 0.038 * S);
  checkShape.lineTo(0.048 * S, 0.052 * S);
  checkShape.lineTo(-0.014 * S, -0.014 * S);
  checkShape.lineTo(-0.042 * S, 0.018 * S);
  checkShape.closePath();
  const checkGlyphGeo = new THREE.ExtrudeGeometry(checkShape, {
    depth: 0.013,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2,
  });

  const buildStellarCanaryReliefFace = (): THREE.Group => {
    const face = new THREE.Group();
    const emblemGroup = new THREE.Group();
    emblemGroup.position.y = emblemOffsetY;

    const topDome = new THREE.Mesh(topDomeGeo, orbitWhiteMat);
    topDome.position.z = 0.005;
    const botDome = new THREE.Mesh(botDomeGeo, orbitWhiteMat);
    botDome.position.z = 0.005;
    const leftOrbit = new THREE.Mesh(leftOrbitGeo, orbitWhiteMat);
    leftOrbit.position.z = 0.003;
    const rightOrbit = new THREE.Mesh(rightOrbitGeo, orbitWhiteMat);
    rightOrbit.position.z = 0.003;
    const starBurst = new THREE.Mesh(starBurstGeo, starWhiteGlow);
    starBurst.position.z = 0.009;

    const canaryBody = new THREE.Mesh(canaryGeo, canaryBodyMat);
    canaryBody.position.set(0, 0, 0.016);
    canaryBody.castShadow = true;

    const canaryEye = new THREE.Mesh(new THREE.CylinderGeometry(0.023 * S, 0.023 * S, 0.010, 16), cosmicSlateMat);
    canaryEye.rotation.x = Math.PI / 2;
    canaryEye.position.set(0.135 * S, 0.155 * S, 0.070);

    // Lower-right white-rimmed verification checkmark badge (`✓`) with dark slate separation halo
    const badgeGroup = new THREE.Group();
    badgeGroup.position.set(0.140 * S, -0.162 * S, 0.068);
    const badgeHaloDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.135 * S, 0.135 * S, 0.018, 32), cosmicSlateMat);
    badgeHaloDisc.rotation.x = Math.PI / 2;
    const badgeRim = new THREE.Mesh(new THREE.TorusGeometry(0.116 * S, 0.0115 * S, 12, 36), orbitWhiteMat);
    badgeRim.position.z = 0.009;
    const checkGlyph = new THREE.Mesh(checkGlyphGeo, starWhiteGlow);
    checkGlyph.position.z = 0.007;
    badgeGroup.add(badgeHaloDisc, badgeRim, checkGlyph);

    emblemGroup.add(topDome, botDome, leftOrbit, rightOrbit, starBurst, canaryBody, canaryEye, badgeGroup);
    face.add(emblemGroup);

    // 4 machined CNC champagne-brass corner pins cleanly outside the emblem & wordmark
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), cleanBrass);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildStellarCanaryReliefFace();
  frontFace.position.z = 0.088;
  const backFace = buildStellarCanaryReliefFace();
  backFace.position.z = -0.088;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Canary-Gold Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, canaryGoldGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `stellarcanary` (`StellarCanary`):
 * Stepped octagonal cosmic-basalt, champagne-brass & Canary Amber-Gold (#fbbf24) sanctuary dais with 4 corner
 * caged crystal bollards glowing in alternating Canary Gold & Celestial Starlight White, chamfered brass-buttressed
 * exhibition stele with 8 Protocol Compatibility gauge bars (4 per flank), front official StellarCanary lockup plaque
 * + rear PR #90 Fixture Coverage Engineering plaque, twin gooseneck gallery lamps, crowning 3D Kinetic StellarCanary
 * Celestial Orrery Astrolabe, and gate-aligned Fingerprint Verification Lectern.
 */
function buildStellarCanarySovereignMonument(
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
  const canaryGoldAccent = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const warmAmberAccent = getAccentMat(textures, '#f59e0b', 0.90, 0.18, 0.16);
  const starWhiteAccent = getAccentMat(textures, '#f8fafc', 0.92, 0.12, 0.14);
  const sunYellowAccent = getAccentMat(textures, '#fde047', 0.92, 0.14, 0.14);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Canary-Gold Sanctuary Dais (r <= 2.34m)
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
  const tier2AmberGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), warmAmberAccent);
  tier2AmberGlow.rotation.x = Math.PI / 2;
  tier2AmberGlow.position.y = 0.245;
  const tier2GoldGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), canaryGoldAccent);
  tier2GoldGlow.rotation.x = Math.PI / 2;
  tier2GoldGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2AmberGlow, tier2GoldGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? canaryGoldAccent : starWhiteAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Canary-Gold & Celestial-White Gauge Bars (4 per flank, y = 0.46 .. 2.74m)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [canaryGoldAccent, starWhiteAccent, sunYellowAccent, warmAmberAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main StellarCanary Plaque & Rear PR #90 Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getStellarCanaryEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Capital Entablature & 4 Sweeping Brass Suspension Cradle Struts (y = 2.44 .. 3.04m)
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
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 36), canaryGoldAccent);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 2.92;
  group.add(capLower, capLowerTrim, capMid, capCrown, capCrownRim, crownHalo);

  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic StellarCanary Celestial Orrery Astrolabe
  const { crestGroup, onUpdate } = buildStellarCanaryOrreryAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `public-apis`:
 * PR #7551, #7552, #7556 in `public-apis/public-apis` (504.7k ★) — Dead API pruning, table integrity, Auth/HTTPS schema normalization.
 */
function getPublicApisEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-public-apis-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0a1622', '#040a12', '#5cc2da');

    // Subtle cerulean 3x5 directory matrix grid
    ctx.strokeStyle = 'rgba(92, 194, 218, 0.09)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawPublicApisLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a5f3fc';
    fitCenterText(ctx, 'COLLECTIVE FREE APIS · 504.7k ★', 146, 72, 326, 'monospace', 16, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'public-apis / public-apis', 146, 110, 326, 'Georgia, serif', 23, 'bold');

    // Index Hygiene & Schema Integrity Card
    ctx.fillStyle = '#07101a';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#5cc2da';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    fitCenterText(ctx, 'CANONICAL DIRECTORY SCHEMA HYGIENE', 256, 174, 396, 'monospace', 13, 'bold');

    drawPublicApisLogo2D(ctx, 126, 248, 92);

    const hyRows: Array<[string, string, string]> = [
      ['PR #7551', 'Prune dead 18F / UK FSA links', '#6bc1d8'],
      ['PR #7552', 'Fix Animals markdown table row', '#a5f3fc'],
      ['PR #7556', 'Normalize Auth / HTTPS fields', '#f8fafc'],
      ['5 MERGED', '5 commits · Python index CI', '#5cc2da'],
    ];
    hyRows.forEach(([tag, label, col], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#0e1d2b';
      ctx.fillRect(198, ry - 12, 252, 23);
      ctx.strokeStyle = 'rgba(92, 194, 218, 0.36)';
      ctx.strokeRect(198, ry - 12, 252, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 206, ry + 3, 62, 'monospace', 11, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, label, 272, ry + 3, 170, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['VALIDATOR', 'Strict column count & Auth vocab', '#6bc1d8'],
      ['DIRECTORY', '504,670 ★ global developer index', '#f8fafc'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#0c1926';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(92, 194, 218, 0.38)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 14, 'bold');
      ctx.fillStyle = '#e2e8f0';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic public-apis Cerulean Identicon Index Astrolabe (`public-apis`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 precision index lugs
 *   plus East/West CNC Brushed-Titanium & Cerulean-Cyan Registry Caliper Trunnion Wings (`3 & 9 o'clock`)
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Index Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Gimbal Rings studded with Cerulean Cyan (#5cc2da), Porcelain White (#f1f5f9),
 *   Ice Aqua (#a5f3fc), and Sky Blue (#38bdf8) octahedron gems
 * - Centerpiece: Double-sided Porcelain Off-White (#f2f2f2) rounded-square medallion framed in dark obsidian,
 *   satin brass & brushed titanium, bearing crisp 3x5 architectural grid faceplates and the full 3D high-relief
 *   **public-apis 3x5 Identicon Crest (`image_dde4192d.png`)**:
 *   clearcoated Cerulean-Cyan (#6bc1d8) top crown block, middle U-arch bridge, and bottom horizon bar,
 *   watertight beveled extrusions rendered identically on BOTH front and rear faces!
 * - Crowning Caged Cerulean-Cyan Crystal Lantern Finial + Twin Brass Volute Scroll Brackets at y = 1.85m
 */
function buildPublicApisIndexAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const ceruleanGlow = getAccentMat(textures, entry.accent, 0.94, 0.16, 0.14);
  const iceAquaGlow = getAccentMat(textures, '#a5f3fc', 0.88, 0.14, 0.14);
  const skyBlueGlow = getAccentMat(textures, '#38bdf8', 0.88, 0.16, 0.14);
  const porcelainGlow = getAccentMat(textures, '#f8fafc', 0.90, 0.10, 0.14);

  const porcelainCardMat = getCachedMaterial(textures, 'oss-public-apis-porcelain-card-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f2f4,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.12,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }),
  );

  const identiconCyanMat = getCachedMaterial(textures, 'oss-public-apis-identicon-cyan-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x6bc1d8,
      emissive: 0x0e7490,
      emissiveIntensity: 0.30,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Cerulean-Cyan Registry Caliper Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, ceruleanGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), ceruleanGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), ceruleanGlow));
  const gemSet = [ceruleanGlow, porcelainGlow, iceAquaGlow, skyBlueGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? ceruleanGlow : porcelainGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided Porcelain Off-White (#f2f2f2) Medallion & 3D public-apis 3x5 Identicon Crest (`image_dde4192d.png`)
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.044);
  const cardMesh = new THREE.Mesh(cardGeo, porcelainCardMat);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  chassisGroup.add(cardMesh);

  // Dark slate/graphite & stepped satin-brass outer bezel frame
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

  // Dark architectural graphite hairline reveal bordering the porcelain card (matching dark card rim in image_dde4192d.png)
  const linerOuter = makeRoundedSquareShape(halfCard - 0.010, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.034, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, darkBasalt));

  // Crisp porcelain radial ceramic faceplate with faint architectural 3x5 Identicon drafting grid
  const porcelainFaceMat = getCachedMaterial(textures, 'oss-public-apis-porcelain-face-v1', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    ctx.clearRect(0, 0, 1024, 1024);

    const pad = 12;
    const w = 1024 - pad * 2;
    const cr = 112;
    ctx.beginPath();
    ctx.moveTo(pad + cr, pad);
    ctx.lineTo(pad + w - cr, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + cr);
    ctx.lineTo(pad + w, pad + w - cr);
    ctx.quadraticCurveTo(pad + w, pad + w, pad + w - cr, pad + w);
    ctx.lineTo(pad + cr, pad + w);
    ctx.quadraticCurveTo(pad, pad + w, pad, pad + w - cr);
    ctx.lineTo(pad, pad + cr);
    ctx.quadraticCurveTo(pad, pad, pad + cr, pad);
    ctx.closePath();

    const bg = ctx.createRadialGradient(512, 480, 40, 512, 512, 640);
    bg.addColorStop(0, '#f7f8f9');
    bg.addColorStop(0.65, '#f0f1f3');
    bg.addColorStop(1, '#e5e7eb');
    ctx.fillStyle = bg;
    ctx.fill();

    // Very subtle drafting grid hairlines aligning with the 3x5 Identicon matrix (u = 0.205 / 1.30 * 1024 = 161.5px)
    const uPx = (0.205 / 1.30) * 1024;
    ctx.strokeStyle = 'rgba(107, 193, 216, 0.18)';
    ctx.lineWidth = 2;
    for (let col = -1.5; col <= 1.5; col += 1) {
      const gx = 512 + col * uPx;
      ctx.beginPath();
      ctx.moveTo(gx, 512 - 2.5 * uPx);
      ctx.lineTo(gx, 512 + 2.5 * uPx);
      ctx.stroke();
    }
    for (let row = -2.5; row <= 2.5; row += 1) {
      const gy = 512 + row * uPx;
      ctx.beginPath();
      ctx.moveTo(512 - 1.5 * uPx, gy);
      ctx.lineTo(512 + 1.5 * uPx, gy);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.24,
      metalness: 0.04,
    });
  });

  const facePlateGeo = new THREE.PlaneGeometry(1.30, 1.30);
  const frontFacePlate = new THREE.Mesh(facePlateGeo, porcelainFaceMat);
  frontFacePlate.position.z = 0.085;
  const backFacePlate = new THREE.Mesh(facePlateGeo, porcelainFaceMat);
  backFacePlate.position.z = -0.085;
  backFacePlate.rotation.y = Math.PI;
  chassisGroup.add(frontFacePlate, backFacePlate);

  // Pre-build the 3 watertight beveled 3D Cerulean-Cyan Identicon pieces (`u = 0.205m`, 3u = 0.615m, 5u = 1.025m)
  const u = 0.205;

  // Piece 1: Top Crown Square [col 1, row 0]
  const topBlockShape = new THREE.Shape();
  topBlockShape.moveTo(-0.5 * u, 1.5 * u);
  topBlockShape.lineTo(0.5 * u, 1.5 * u);
  topBlockShape.lineTo(0.5 * u, 2.5 * u);
  topBlockShape.lineTo(-0.5 * u, 2.5 * u);
  topBlockShape.closePath();

  // Piece 2: Middle U-Arch Chassis [cols 0 & 2 row 1, full cols 0..2 row 2]
  const uArchShape = new THREE.Shape();
  uArchShape.moveTo(-1.5 * u, 1.5 * u);
  uArchShape.lineTo(-0.5 * u, 1.5 * u);
  uArchShape.lineTo(-0.5 * u, 0.5 * u);
  uArchShape.lineTo(0.5 * u, 0.5 * u);
  uArchShape.lineTo(0.5 * u, 1.5 * u);
  uArchShape.lineTo(1.5 * u, 1.5 * u);
  uArchShape.lineTo(1.5 * u, -0.5 * u);
  uArchShape.lineTo(-1.5 * u, -0.5 * u);
  uArchShape.closePath();

  // Piece 3: Bottom Horizon Bar [full cols 0..2 row 4]
  const botBarShape = new THREE.Shape();
  botBarShape.moveTo(-1.5 * u, -1.5 * u);
  botBarShape.lineTo(1.5 * u, -1.5 * u);
  botBarShape.lineTo(1.5 * u, -2.5 * u);
  botBarShape.lineTo(-1.5 * u, -2.5 * u);
  botBarShape.closePath();

  const identiconBevelOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.003,
    bevelSegments: 2,
  };
  const topBlockGeo = new THREE.ExtrudeGeometry(topBlockShape, identiconBevelOpts);
  const uArchGeo = new THREE.ExtrudeGeometry(uArchShape, identiconBevelOpts);
  const botBarGeo = new THREE.ExtrudeGeometry(botBarShape, identiconBevelOpts);

  const buildPublicApisReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    const topBlock = new THREE.Mesh(topBlockGeo, identiconCyanMat);
    topBlock.position.z = 0.004;
    topBlock.castShadow = true;

    const uArch = new THREE.Mesh(uArchGeo, identiconCyanMat);
    uArch.position.z = 0.004;
    uArch.castShadow = true;

    const botBar = new THREE.Mesh(botBarGeo, identiconCyanMat);
    botBar.position.z = 0.004;
    botBar.castShadow = true;

    face.add(topBlock, uArch, botBar);

    // 4 machined CNC brushed-titanium corner pins cleanly outside the Identicon matrix
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), mats.brushedAluminumMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildPublicApisReliefFace();
  frontFace.position.z = 0.088;
  const backFace = buildPublicApisReliefFace();
  backFace.position.z = -0.088;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Cerulean-Cyan Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, ceruleanGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `public-apis`:
 * Stepped octagonal basalt, champagne-brass & Cerulean-Cyan (#5cc2da) sanctuary dais with 4 corner caged
 * crystal bollards glowing in alternating Cerulean Cyan & Porcelain White, chamfered brass-buttressed
 * exhibition stele with 8 Schema-Hygiene gauge bars (AUTH · HTTPS · CORS · LINKS), front official public-apis
 * Identicon plaque + rear PR #7551/#7552/#7556 Engineering plaque, twin gooseneck gallery lamps, crowning 3D Kinetic
 * public-apis Index Astrolabe, and gate-aligned Fingerprint Verification Lectern.
 */
function buildPublicApisSovereignMonument(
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
  const ceruleanAccent = getAccentMat(textures, entry.accent, 0.94, 0.16, 0.14);
  const iceAquaAccent = getAccentMat(textures, '#a5f3fc', 0.88, 0.14, 0.14);
  const porcelainAccent = getAccentMat(textures, '#f8fafc', 0.90, 0.10, 0.14);
  const skyBlueAccent = getAccentMat(textures, '#38bdf8', 0.88, 0.16, 0.14);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Cerulean-Cyan Sanctuary Dais (r <= 2.34m)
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
  const tier2SkyGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), skyBlueAccent);
  tier2SkyGlow.rotation.x = Math.PI / 2;
  tier2SkyGlow.position.y = 0.245;
  const tier2CeruleanGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), ceruleanAccent);
  tier2CeruleanGlow.rotation.x = Math.PI / 2;
  tier2CeruleanGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2SkyGlow, tier2CeruleanGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? ceruleanAccent : porcelainAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Cerulean & Porcelain Directory Index Gauge Bars (4 per flank)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [ceruleanAccent, porcelainAccent, iceAquaAccent, skyBlueAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main public-apis Plaque & Rear PR #7551/#7552/#7556 Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getPublicApisEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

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

  // 3. Stepped Basalt & Brass Entablature + 4-Strut Astrolabe Cradle (y = 2.44 .. 3.38m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.06), darkBasalt);
  capLower.position.y = 2.51;
  capLower.castShadow = true;
  const capBrass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 1.14), cleanBrass);
  capBrass.position.y = 2.63;
  capBrass.castShadow = true;
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.96), darkBasalt);
  capTop.position.y = 2.75;
  const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.08, 16), cleanBrass);
  ringCollar.position.y = 2.86;
  const neonBaseGlow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 36), ceruleanAccent);
  neonBaseGlow.rotation.x = Math.PI / 2;
  neonBaseGlow.position.y = 2.88;
  group.add(capLower, capBrass, capTop, ringCollar, neonBaseGlow);

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic public-apis Cerulean Identicon Index Astrolabe
  const { crestGroup, onUpdate } = buildPublicApisIndexAstrolabe(textures, mats, entry);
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
 * Bespoke Rear Exhibition Plaque for `openclaw`:
 * PR #158523 in `openclaw/openclaw` (396.1k ★) — Inline-code tool text edge-space preservation fix.
 */
function getOpenClawEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-openclaw-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#1c0709', '#090203', '#ef1d24');

    // Subtle crimson schematic grid
    ctx.strokeStyle = 'rgba(239, 29, 36, 0.09)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawOpenClawLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fca5a5';
    fitCenterText(ctx, 'ANY OS · ANY PLATFORM · 396.1k ★', 146, 72, 326, 'monospace', 16, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'openclaw / openclaw', 146, 110, 326, 'Georgia, serif', 24, 'bold');

    // Renderer Correctness Card
    ctx.fillStyle = '#140406';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#ef1d24';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fecaca';
    fitCenterText(ctx, 'INLINE-CODE TOOL TEXT EDGE-SPACE PRESERVATION', 256, 174, 396, 'monospace', 12, 'bold');

    drawOpenClawLogo2D(ctx, 126, 248, 92);

    const ocRows: Array<[string, string, string]> = [
      ['PR #158523', 'Tool inline code edge-space fix', '#ef4444'],
      ['RENDER', 'Preserves meaningful spaces', '#fca5a5'],
      ['STACK', 'TypeScript · Cross-platform', '#f8fafc'],
      ['MERGED', '1 Merged PR · 396.1k ★ repo', '#ef1d24'],
    ];
    ocRows.forEach(([tag, label, col], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#24090c';
      ctx.fillRect(198, ry - 12, 252, 23);
      ctx.strokeStyle = 'rgba(239, 29, 36, 0.38)';
      ctx.strokeRect(198, ry - 12, 252, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 206, ry + 3, 68, 'monospace', 11, 'bold');
      ctx.fillStyle = '#f1f5f9';
      fitCenterText(ctx, label, 276, ry + 3, 166, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['FIX SCOPE', 'Avoid trimming tool-text inline tokens', '#ef4444'],
      ['PLATFORM', 'The AI that really does things', '#f8fafc'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#1f080a';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(239, 29, 36, 0.40)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 14, 'bold');
      ctx.fillStyle = '#f1f5f9';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic OpenClaw Crimson Lobster Claw Astrolabe (`openclaw`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 precision index lugs
 *   plus East/West CNC Brushed-Titanium & Signal-Crimson Trunnion Wings (`3 & 9 o'clock`)
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Spur Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Gimbal Rings studded with Signal Crimson (#ef1d24), Pure White (#f8fafc),
 *   Ruby Scarlet (#fb7185), and Ember Gold (#f97316) octahedron gems
 * - Centerpiece: Double-sided Signal Crimson Red (#ef161c) rounded-square medallion framed in dark obsidian,
 *   sticker-white & satin brass, bearing crisp crimson comic-textured faceplates and the full multi-layered
 *   **3D High-Relief OpenClaw Grinning Lobster Mascot & Giant Comic-Inked Claw Crest (`image_b8919c33.png`)**:
 *   Die-cut crisp Sticker-White outer silhouette layer + bold Jet Ink-Black outline layer + beveled clearcoated
 *   Crimson-Red segmented arm, smiling head, curved antenna, and dual serrated-tooth pincers with comic ink shadow
 *   ridges & pure white shell highlights, rendered identically left-to-right on BOTH front and rear faces!
 * - Crowning Caged Crimson-Red Crystal Lantern Finial + Twin Brass Volute Scroll Brackets at y = 1.85m
 */
function buildOpenClawClawAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const crimsonGlow = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const coralRubyGlow = getAccentMat(textures, '#fb7185', 0.88, 0.14, 0.14);
  const emberGlow = getAccentMat(textures, '#f97316', 0.88, 0.16, 0.14);
  const pureWhiteGlow = getAccentMat(textures, '#f8fafc', 0.92, 0.10, 0.14);

  const crimsonCardMat = getCachedMaterial(textures, 'oss-openclaw-crimson-card-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf70515,
      emissive: 0x99040e,
      emissiveIntensity: 0.24,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.96,
      clearcoatRoughness: 0.06,
    }),
  );

  const inkBlackMat = getCachedMaterial(textures, 'oss-openclaw-ink-black-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x070709,
      emissive: 0x030304,
      emissiveIntensity: 0.08,
      roughness: 0.18,
      metalness: 0.10,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
    }),
  );

  const stickerWhiteMat = getCachedMaterial(textures, 'oss-openclaw-sticker-white-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.34,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
    }),
  );

  const crimsonShellMat = getCachedMaterial(textures, 'oss-openclaw-crimson-shell-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf70515,
      emissive: 0xb00410,
      emissiveIntensity: 0.28,
      roughness: 0.09,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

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

  // East/West CNC Titanium & Signal-Crimson Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, crimsonGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), crimsonGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), crimsonGlow));
  const gemSet = [crimsonGlow, pureWhiteGlow, coralRubyGlow, emberGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? crimsonGlow : pureWhiteGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided 1:1 Carbon-Copy OpenClaw Medallion & Traced 3D Relief (`image_b8919c33.png`)
  // Inner liner aperture = ±0.663m (span = 1.326m), corner radius = 0.093m (= 0.070 * 1.326 matching OPENCLAW_CARD_VECTORS).
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.117;
  const cardSpan = (halfCard - 0.032) * 2; // 1.326m exact aperture inside sticker-white border

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.044);
  const cardMesh = new THREE.Mesh(cardGeo, crimsonCardMat);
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

  // Crisp Sticker-White inner frame liner bordering the Scarlet Crimson square
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, stickerWhiteMat));

  // Pure #f70515 scarlet faceplate matching the official logo background seamlessly
  const openClawFaceMat = getCachedMaterial(textures, 'oss-openclaw-crimson-face-v2', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    ctx.clearRect(0, 0, 1024, 1024);
    const pad = 4;
    const w = 1024 - pad * 2;
    const cr = 72;
    ctx.beginPath();
    ctx.moveTo(pad + cr, pad);
    ctx.lineTo(pad + w - cr, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + cr);
    ctx.lineTo(pad + w, pad + w - cr);
    ctx.quadraticCurveTo(pad + w, pad + w, pad + w - cr, pad + w);
    ctx.lineTo(pad + cr, pad + w);
    ctx.quadraticCurveTo(pad, pad + w, pad, pad + w - cr);
    ctx.lineTo(pad, pad + cr);
    ctx.quadraticCurveTo(pad, pad, pad + cr, pad);
    ctx.closePath();

    ctx.fillStyle = '#f70515';
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xf70515),
      emissiveMap: tex,
      emissiveIntensity: 0.18,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.18,
      metalness: 0.06,
    });
  });

  const facePlateGeo = new THREE.PlaneGeometry(cardSpan, cardSpan);
  const frontFacePlate = new THREE.Mesh(facePlateGeo, openClawFaceMat);
  frontFacePlate.position.z = 0.085;
  const backFacePlate = new THREE.Mesh(facePlateGeo, openClawFaceMat);
  backFacePlate.position.z = -0.085;
  backFacePlate.rotation.y = Math.PI;
  chassisGroup.add(frontFacePlate, backFacePlate);

  // Convert normalized [0..1] traced image polygons into winding-verified Three.js Shapes
  const toVec2Ring = (pts: ReadonlyArray<readonly [number, number]>, wantClockWise: boolean): THREE.Vector2[] => {
    const vecs = pts.map(([nx, ny]) => new THREE.Vector2((nx - 0.5) * cardSpan, (0.5 - ny) * cardSpan));
    if (THREE.ShapeUtils.isClockWise(vecs) !== wantClockWise) {
      vecs.reverse();
    }
    return vecs;
  };

  const makeTracedShape = (
    outerPts: ReadonlyArray<readonly [number, number]>,
    holePtsList: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [],
  ): THREE.Shape => {
    const shape = new THREE.Shape(toVec2Ring(outerPts, false));
    for (const hPts of holePtsList) {
      shape.holes.push(new THREE.Path(toVec2Ring(hPts, true)));
    }
    return shape;
  };

  // Pre-build the 4 exact relief extrusion layers once and share across both medallion faces
  const whiteOuterGeos = OPENCLAW_CARD_VECTORS.whiteOuter.map(
    (poly) => new THREE.ExtrudeGeometry(makeTracedShape(poly), { depth: 0.012, bevelEnabled: false }),
  );
  const blackBaseGeos = OPENCLAW_CARD_VECTORS.blackBase.map(
    (poly) => new THREE.ExtrudeGeometry(makeTracedShape(poly), { depth: 0.024, bevelEnabled: false }),
  );
  const crimsonPlateGeos = OPENCLAW_CARD_VECTORS.crimsonPlates.map(
    (plate) =>
      new THREE.ExtrudeGeometry(makeTracedShape(plate.outer, plate.holes), {
        depth: 0.025,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.0008,
        bevelSegments: 2,
      }),
  );
  const whiteInnerGeos = OPENCLAW_CARD_VECTORS.whiteInner.map(
    (poly) => new THREE.ExtrudeGeometry(makeTracedShape(poly), { depth: 0.036, bevelEnabled: false }),
  );

  const buildOpenClawReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Z0: Exact crisp sticker-white outer silhouette (`0.000 .. 0.012`)
    for (const geo of whiteOuterGeos) {
      const m = new THREE.Mesh(geo, stickerWhiteMat);
      m.position.z = 0.0;
      face.add(m);
    }

    // Z1: Exact bold comic-ink black base (`0.006 .. 0.030`, exposed inside every outline & ink groove)
    for (const geo of blackBaseGeos) {
      const m = new THREE.Mesh(geo, inkBlackMat);
      m.position.z = 0.006;
      face.add(m);
    }

    // Z2: Clearcoated scarlet crimson shell plates with carved black ink grooves (`0.022 .. 0.055`)
    for (const geo of crimsonPlateGeos) {
      const m = new THREE.Mesh(geo, crimsonShellMat);
      m.position.z = 0.026;
      m.castShadow = true;
      m.receiveShadow = true;
      face.add(m);
    }

    // Z3: Glossy pure-white specular highlights, eye sparkle, eyelid, jaw glint (`0.026 .. 0.062`)
    for (const geo of whiteInnerGeos) {
      const m = new THREE.Mesh(geo, pureWhiteGlow);
      m.position.z = 0.026;
      face.add(m);
    }

    return face;
  };

  const frontFace = buildOpenClawReliefFace();
  frontFace.position.z = 0.0855;
  const backFace = buildOpenClawReliefFace();
  backFace.position.z = -0.0855;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Crimson-Red Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, crimsonGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `openclaw`:
 * Stepped octagonal basalt, champagne-brass & Signal-Crimson (#ef1d24) sanctuary dais with 4 corner caged
 * crystal bollards glowing in alternating Signal Crimson & Sticker White, chamfered brass-buttressed
 * exhibition stele with 8 Crimson/White telemetry gauge bars, front official OpenClaw mascot plaque +
 * rear PR #158523 Inline-Code Engineering plaque, twin horizontal museum brass gallery light bars,
 * crowning 3D Kinetic OpenClaw Crimson Lobster Claw Astrolabe, and gate-aligned Fingerprint Verification Lectern.
 */
function buildOpenClawSovereignMonument(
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
  const crimsonAccent = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const rubyAccent = getAccentMat(textures, '#fb7185', 0.88, 0.14, 0.14);
  const whiteAccent = getAccentMat(textures, '#f8fafc', 0.92, 0.10, 0.14);
  const emberAccent = getAccentMat(textures, '#f97316', 0.88, 0.16, 0.14);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Signal-Crimson Sanctuary Dais (r <= 2.34m)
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
  const tier2EmberGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), rubyAccent);
  tier2EmberGlow.rotation.x = Math.PI / 2;
  tier2EmberGlow.position.y = 0.245;
  const tier2CrimsonGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), crimsonAccent);
  tier2CrimsonGlow.rotation.x = Math.PI / 2;
  tier2CrimsonGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2EmberGlow, tier2CrimsonGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? crimsonAccent : whiteAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Crimson & White Runtime Gauge Bars (4 per flank)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [crimsonAccent, whiteAccent, rubyAccent, emberAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main OpenClaw Plaque & Rear PR #158523 Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getOpenClawEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Linear Museum Brass Picture-Light Hoods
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

  // 3. Stepped Basalt & Brass Entablature + 4-Strut Astrolabe Cradle (y = 2.44 .. 3.38m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.06), darkBasalt);
  capLower.position.y = 2.51;
  capLower.castShadow = true;
  const capBrass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 1.14), cleanBrass);
  capBrass.position.y = 2.63;
  capBrass.castShadow = true;
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.96), darkBasalt);
  capTop.position.y = 2.75;
  const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.08, 16), cleanBrass);
  ringCollar.position.y = 2.86;
  const neonBaseGlow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 36), crimsonAccent);
  neonBaseGlow.rotation.x = Math.PI / 2;
  neonBaseGlow.position.y = 2.88;
  group.add(capLower, capBrass, capTop, ringCollar, neonBaseGlow);

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic OpenClaw Crimson Lobster Claw Astrolabe
  const { crestGroup, onUpdate } = buildOpenClawClawAstrolabe(textures, mats, entry);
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
 * Bespoke Artwork Attribution & Disclaimer Board Material (`bureado · chuckwondo`):
 * Explains that the custom monument emblem is self-made artwork created because no official
 * repository logo existed at build time (December 15, 2026), with email & social contact details.
 */
function getBureadoChuckwondoDisclaimerMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-bureado-chuckwondo-disclaimer-v1', () => {
    const [c, ctx] = makeCanvas(1024, 896);
    drawRoundedPanel(ctx, 1024, 896, '#091428', '#040914', '#60a5fa');

    // Subtle azure architectural telemetry grid
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.08)';
    ctx.lineWidth = 1.5;
    for (let x = 44; x < 980; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 856);
      ctx.stroke();
    }
    for (let y = 40; y < 856; y += 36) {
      ctx.beginPath();
      ctx.moveTo(44, y);
      ctx.lineTo(980, y);
      ctx.stroke();
    }

    // Header band + miniature custom emblem reference
    drawBureadoChuckwondoLogo2D(ctx, 112, 104, 84);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#22d3ee';
    fitCenterText(ctx, 'ARTWORK ATTRIBUTION & DISCLAIMER NOTICE', 178, 76, 790, 'monospace', 20, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'Self-Made Portfolio Emblem', 178, 118, 790, 'Georgia, serif', 40, 'bold');
    ctx.fillStyle = '#93c5fd';
    fitCenterText(
      ctx,
      'bureado/awesome-agent-runtime-security  ·  chuckwondo/covjson-msgspec',
      178,
      152,
      790,
      'monospace',
      17,
      'bold',
    );

    // Main disclaimer notice card
    ctx.fillStyle = '#0c1b36';
    ctx.fillRect(54, 178, 916, 338);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 178, 916, 338);

    // Card header bar
    ctx.fillStyle = '#132a52';
    ctx.fillRect(56, 180, 912, 52);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(56, 180, 10, 52);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e0f2fe';
    fitCenterText(ctx, 'ORIGINAL PORTFOLIO ARTWORK · NO OFFICIAL REPO LOGO', 86, 214, 860, 'monospace', 20, 'bold');

    ctx.fillStyle = '#f8fafc';
    fitCenterText(
      ctx,
      'This monument emblem is self-made custom artwork created',
      84,
      276,
      856,
      'sans-serif',
      27,
      '600',
    );
    fitCenterText(
      ctx,
      'exclusively for this interactive 3D developer showcase.',
      84,
      314,
      856,
      'sans-serif',
      27,
      '600',
    );

    // Subtle divider line inside card
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(84, 344);
    ctx.lineTo(940, 344);
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    fitCenterText(
      ctx,
      'At the time of building this monument, there was NO official logo',
      84,
      388,
      856,
      'sans-serif',
      26,
      'normal',
    );
    fitCenterText(
      ctx,
      'in either repository. It is not an official trademark or endorsement.',
      84,
      426,
      856,
      'sans-serif',
      26,
      'normal',
    );
    ctx.fillStyle = '#fbbf24';
    fitCenterText(
      ctx,
      'Subject to immediate replacement or removal upon maintainer request.',
      84,
      478,
      856,
      'monospace',
      20,
      'bold',
    );

    // Date Built & Status split row
    ctx.fillStyle = '#0f2345';
    ctx.fillRect(54, 536, 446, 74);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(54, 536, 446, 74);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    fitCenterText(ctx, 'DATE BUILT', 277, 562, 420, 'monospace', 15, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'December 15, 2026', 277, 594, 420, 'Georgia, serif', 26, 'bold');

    ctx.fillStyle = '#0f2345';
    ctx.fillRect(524, 536, 446, 74);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(524, 536, 446, 74);
    ctx.fillStyle = '#93c5fd';
    fitCenterText(ctx, 'LOGO STATUS AT BUILD TIME', 747, 562, 420, 'monospace', 15, 'bold');
    ctx.fillStyle = '#e0f2fe';
    fitCenterText(ctx, 'No Official Repo Logo Found', 747, 594, 420, 'Georgia, serif', 24, 'bold');

    // Update / Removal Contact Card
    ctx.fillStyle = '#0b1933';
    ctx.fillRect(54, 630, 916, 212);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 630, 916, 212);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#22d3ee';
    fitCenterText(ctx, 'WANT TO UPDATE WITH AN OFFICIAL LOGO OR REQUEST REMOVAL?', 84, 666, 856, 'monospace', 19, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(
      ctx,
      'Please reach out via the email or social channels below:',
      84,
      698,
      856,
      'sans-serif',
      21,
      'normal',
    );

    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, 'EMAIL', 84, 742, 140, 'monospace', 18, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'aashishmahato254@gmail.com', 224, 742, 720, 'monospace', 22, 'bold');

    ctx.fillStyle = '#38bdf8';
    fitCenterText(ctx, 'GITHUB', 84, 778, 140, 'monospace', 18, 'bold');
    ctx.fillStyle = '#e0f2fe';
    fitCenterText(ctx, 'github.com/aashish254', 224, 778, 300, 'monospace', 19, 'bold');

    ctx.fillStyle = '#38bdf8';
    fitCenterText(ctx, 'WEB', 536, 778, 90, 'monospace', 18, 'bold');
    ctx.fillStyle = '#e0f2fe';
    fitCenterText(ctx, 'aashishkumarmahato.com.np', 616, 778, 330, 'monospace', 19, 'bold');

    ctx.fillStyle = '#38bdf8';
    fitCenterText(ctx, 'LINKEDIN', 84, 814, 140, 'monospace', 18, 'bold');
    ctx.fillStyle = '#e0f2fe';
    fitCenterText(ctx, 'linkedin.com/in/aashish-mahato-572611257', 224, 814, 720, 'monospace', 19, 'bold');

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
 * Bespoke Rear Exhibition Plaque for `bureado · chuckwondo`:
 * Showcases PR #44 in `bureado/awesome-agent-runtime-security` (AgentVault isolation listing)
 * and PR #248 in `chuckwondo/covjson-msgspec` (self-documenting test assertions).
 */
function getBureadoChuckwondoEngineeringPlaqueMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-bureado-chuckwondo-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#091428', '#040914', '#60a5fa');

    // Subtle azure-cyan telemetry grid
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.09)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawBureadoChuckwondoLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    fitCenterText(ctx, 'AGENT SECURITY · GEOSPATIAL DATA', 146, 72, 326, 'monospace', 15, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'bureado · chuckwondo', 146, 110, 326, 'Georgia, serif', 25, 'bold');

    // Card 1: bureado/awesome-agent-runtime-security (PR #44)
    ctx.fillStyle = '#0c1b36';
    ctx.fillRect(46, 146, 420, 128);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 146, 420, 128);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, 'PR #44 · awesome-agent-runtime-security', 62, 174, 388, 'monospace', 14, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'Add AgentVault (Sandboxing & Isolation)', 62, 204, 388, 'sans-serif', 15, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'Runtime containment catalogue · 136 ★ · Merged', 62, 232, 388, 'monospace', 12, 'normal');
    ctx.fillStyle = '#22d3ee';
    fitCenterText(ctx, 'SCOPE: Agent Runtime Isolation Ecosystem', 62, 256, 388, 'monospace', 12, 'bold');

    // Card 2: chuckwondo/covjson-msgspec (PR #248)
    ctx.fillStyle = '#0c1b36';
    ctx.fillRect(46, 294, 420, 128);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 294, 420, 128);

    ctx.fillStyle = '#22d3ee';
    fitCenterText(ctx, 'PR #248 · covjson-msgspec (Python)', 62, 322, 388, 'monospace', 14, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'Self-Documenting CovJSON Test Assertions', 62, 352, 388, 'sans-serif', 15, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'Replaced assert all()/any() · xarray/pandas', 62, 380, 388, 'monospace', 12, 'normal');
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, 'SCOPE: Granular Failure Diagnostics', 62, 404, 388, 'monospace', 12, 'bold');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f2fe';
    fitCenterText(ctx, '2 MERGED PRS · 2 REPOSITORIES · UPSTREAM', 256, 458, 420, 'monospace', 13, 'bold');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic "Sentinel Vault & CovJSON Geodesic Astrolabe" (`bureado · chuckwondo`):
 * - Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m) with 36 precision index lugs
 *   plus East/West CNC Brushed-Titanium & Sapphire-Azure Trunnion Wings (3 & 9 o'clock)
 * - 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brass & 32T Titanium Clockwork Spur Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Gimbal Rings studded with Sapphire (#60a5fa), Arctic Cyan (#22d3ee),
 *   Ice Mist (#e0f2fe), and Vault Indigo (#818cf8) bezel-set octahedrons
 * - Centerpiece: Custom-sculpted Armored Hexagonal Vault Escutcheon framing a spinning faceted
 *   Sapphire-Crystal Geodesic CovJSON Sphere inside a 2-ring latitude/longitude brass/cyan orrery
 *   with 6 glowing schema pins, upper brass Vault Padlock Shackle Arch & keyhole crystal,
 *   4 radial containment locking bolts, chamfered armor chevron wings with cyan telemetry inlays,
 *   and sculpted lower assertion checkmark blades (`✓`) on BOTH front and rear faces!
 * - Crowning Caged Sapphire Crystal Lantern Finial + Twin Brass Volute Scroll Brackets at y = 1.85m
 */
function buildBureadoChuckwondoAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const cleanBrass = getPolishedBrassMat(textures);
  const darkBasalt = getHonedBasaltMat(textures);
  const sapphireGlow = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const cyanGlow = getAccentMat(textures, '#22d3ee', 0.94, 0.14, 0.14);
  const indigoGlow = getAccentMat(textures, '#818cf8', 0.88, 0.16, 0.14);
  const iceGlow = getAccentMat(textures, '#e0f2fe', 0.92, 0.10, 0.14);

  const cobaltArmorMat = getCachedMaterial(textures, 'oss-bureado-cobalt-armor-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0f2242,
      emissive: 0x08142b,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.56,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }),
  );

  const crystalGlobeMat = getCachedMaterial(textures, 'oss-bureado-covjson-crystal-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.42,
      roughness: 0.10,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      flatShading: true,
    }),
  );

  // 1. Outer Honed-Basalt & Champagne-Brass Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkBasalt);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), cleanBrass);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), cleanBrass);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), mats.brushedAluminumMat);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const isMedium = i % 3 === 0;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(
        isMajor ? 0.088 : isMedium ? 0.048 : 0.024,
        isMajor ? 0.155 : isMedium ? 0.095 : 0.055,
        isMajor ? 0.20 : 0.15,
      ),
      isMajor ? cleanBrass : mats.brushedAluminumMat,
    );
    lug.position.set(Math.cos(a) * 1.66, Math.sin(a) * 1.66, 0);
    lug.rotation.z = a - Math.PI / 2;
    crestGroup.add(lug);
  }

  // East/West CNC Titanium & Sapphire-Azure Trunnion Wings (3 & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), cleanBrass);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), cleanBrass);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, mats.brushedAluminumMat);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, cyanGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), cleanBrass);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), sapphireGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cleanBrass);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Satin-Brass Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), cleanBrass);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), cleanBrass);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), cleanBrass));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brass & 32T Titanium) + 4 Idler Pinions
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

  // 3. Concentric Coplanar Kinetic Gimbal Rings (r = 1.32m & r = 1.43m at z = ±0.035m)
  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), sapphireGlow));
  const gemSet = [sapphireGlow, cyanGlow, iceGlow, indigoGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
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
      k % 3 === 0 ? cleanBrass : k % 2 === 0 ? cyanGlow : iceGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Armored Hexagonal Vault Escutcheon + Floating Geodesic CovJSON Core (`bureado · chuckwondo`)
  const chassisGroup = new THREE.Group();

  const makeEscutcheonShape = (scale: number): THREE.Shape => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.80 * scale);
    s.lineTo(0.62 * scale, 0.44 * scale);
    s.lineTo(0.58 * scale, -0.30 * scale);
    s.lineTo(0, -0.82 * scale);
    s.lineTo(-0.58 * scale, -0.30 * scale);
    s.lineTo(-0.62 * scale, 0.44 * scale);
    s.closePath();
    return s;
  };

  // Hollowed armored escutcheon plate with a circular R = 0.34m central chamber aperture
  const shieldCoreShape = makeEscutcheonShape(1.0);
  const centerWindowHole = new THREE.Path();
  centerWindowHole.absarc(0, 0.0, 0.34, 0, Math.PI * 2, true);
  shieldCoreShape.holes.push(centerWindowHole);

  const shieldCoreGeo = new THREE.ExtrudeGeometry(shieldCoreShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 28,
  });
  shieldCoreGeo.translate(0, 0, -0.06);
  const shieldCoreMesh = new THREE.Mesh(shieldCoreGeo, cobaltArmorMat);
  shieldCoreMesh.castShadow = true;
  shieldCoreMesh.receiveShadow = true;
  chassisGroup.add(shieldCoreMesh);

  // Stepped Champagne-Brass Escutcheon Outer Bezel
  const bezelOuter = makeEscutcheonShape(1.08);
  const bezelHole = makeEscutcheonShape(0.985);
  bezelOuter.holes.push(bezelHole);
  const bezelGeo = new THREE.ExtrudeGeometry(bezelOuter, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  bezelGeo.translate(0, 0, -0.08);
  const bezelMesh = new THREE.Mesh(bezelGeo, cleanBrass);
  bezelMesh.castShadow = true;
  chassisGroup.add(bezelMesh);

  // Inner Arctic-Cyan Telemetry Rim Liner around escutcheon
  const linerOuter = makeEscutcheonShape(0.97);
  const linerHole = makeEscutcheonShape(0.925);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.172, bevelEnabled: false });
  linerGeo.translate(0, 0, -0.086);
  chassisGroup.add(new THREE.Mesh(linerGeo, cyanGlow));

  // Central Vault Portal Ring (r = 0.35m, brushed titanium + brass locking collar + 8 perimeter bolts)
  const portalSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.18, 32, 1, true), darkBasalt);
  portalSleeve.rotation.x = Math.PI / 2;
  const portalBrassF = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.030, 12, 36), cleanBrass);
  portalBrassF.position.z = 0.086;
  const portalBrassB = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.030, 12, 36), cleanBrass);
  portalBrassB.position.z = -0.086;
  const portalCyanGlow = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.012, 8, 36), cyanGlow);
  chassisGroup.add(portalSleeve, portalBrassF, portalBrassB, portalCyanGlow);

  for (let r = 0; r < 8; r++) {
    const ra = (r / 8) * Math.PI * 2 + Math.PI / 8;
    for (const sz of [-1, 1] as const) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.032, 6), mats.brushedAluminumMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(ra) * 0.355, Math.sin(ra) * 0.355, sz * 0.105);
      chassisGroup.add(bolt);
    }
  }

  // Spinning CovJSON Geodesic Crystal Core floating cleanly inside central chamber (0, 0, 0)
  const geodesicGroup = new THREE.Group();
  const innerSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.20, 1), crystalGlobeMat);
  const wireLattice = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.222, 1),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, wireframe: true, transparent: true, opacity: 0.72 }),
  );
  const meridianA = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.012, 8, 36), cleanBrass);
  meridianA.rotation.x = 0.55;
  meridianA.rotation.y = 0.40;
  const meridianB = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.011, 8, 36), cyanGlow);
  meridianB.rotation.x = -0.68;
  meridianB.rotation.z = 0.35;
  geodesicGroup.add(innerSphere, wireLattice, meridianA, meridianB);

  for (let s = 0; s < 6; s++) {
    const sa = (s / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), s % 2 === 0 ? iceGlow : cleanBrass);
    node.position.set(Math.cos(sa) * 0.255, Math.sin(sa) * 0.255 * Math.cos(0.55), Math.sin(sa) * 0.255 * Math.sin(0.55));
    geodesicGroup.add(node);
  }
  chassisGroup.add(geodesicGroup);

  const mirrorX = (pts: THREE.Vector2[]) => pts.map((p) => new THREE.Vector2(-p.x, p.y));

  // Front & Rear Sculpted Relief Armor Wings, Vault Padlock Shackle, Containment Bolts & Assertion Checkmarks
  const upperWingPts = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.09, 0.42),
    new THREE.Vector2(0.32, 0.40),
    new THREE.Vector2(0.49, 0.22),
  ).getPoints(12);
  const upperWingGeoR = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(upperWingPts, 0.030, 8), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  const upperWingGeoL = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(mirrorX(upperWingPts).reverse(), 0.030, 8), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  const upperInlayGeoR = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(upperWingPts, 0.011, 6), {
    depth: 0.030,
    bevelEnabled: false,
  });
  const upperInlayGeoL = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(mirrorX(upperWingPts).reverse(), 0.011, 6), {
    depth: 0.030,
    bevelEnabled: false,
  });

  const lowerBladePts = [
    new THREE.Vector2(0.11, -0.40),
    new THREE.Vector2(0.28, -0.45),
    new THREE.Vector2(0.47, -0.25),
  ];
  const lowerBladeGeoR = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(lowerBladePts, 0.028, 8), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  const lowerBladeGeoL = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(mirrorX(lowerBladePts).reverse(), 0.028, 8), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  const lowerInlayGeoR = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(lowerBladePts, 0.011, 6), {
    depth: 0.030,
    bevelEnabled: false,
  });
  const lowerInlayGeoL = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(mirrorX(lowerBladePts).reverse(), 0.011, 6), {
    depth: 0.030,
    bevelEnabled: false,
  });

  const shacklePts = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(-0.145, 0.34),
    new THREE.Vector2(0, 0.72),
    new THREE.Vector2(0.145, 0.34),
  ).getPoints(16);
  const shackleGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(shacklePts, 0.026, 8), {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });

  const checkGeo = new THREE.ExtrudeGeometry(
    buildRoundedStrokeShape2D(
      [
        new THREE.Vector2(-0.125, -0.50),
        new THREE.Vector2(-0.025, -0.60),
        new THREE.Vector2(0.135, -0.44),
      ],
      0.024,
      6,
    ),
    {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    },
  );

  const buildVaultReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Crowning Golden Padlock Shackle Arch + Keyhole Prism
    const shackle = new THREE.Mesh(shackleGeo, cleanBrass);
    shackle.castShadow = true;
    const lockBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.068, 0.028), mats.brushedAluminumMat);
    lockBar.position.set(0, 0.40, 0.012);
    const keyhole = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), cyanGlow);
    keyhole.position.set(0, 0.50, 0.016);
    face.add(shackle, lockBar, keyhole);

    // Symmetric Left & Right Upper Armor Wings + Lower Assertion Blades (positively wound)
    const uwR = new THREE.Mesh(upperWingGeoR, mats.brushedAluminumMat);
    uwR.castShadow = true;
    const uwL = new THREE.Mesh(upperWingGeoL, mats.brushedAluminumMat);
    uwL.castShadow = true;
    const uiR = new THREE.Mesh(upperInlayGeoR, sapphireGlow);
    const uiL = new THREE.Mesh(upperInlayGeoL, sapphireGlow);

    const lbR = new THREE.Mesh(lowerBladeGeoR, cleanBrass);
    lbR.castShadow = true;
    const lbL = new THREE.Mesh(lowerBladeGeoL, cleanBrass);
    lbL.castShadow = true;
    const liR = new THREE.Mesh(lowerInlayGeoR, cyanGlow);
    const liL = new THREE.Mesh(lowerInlayGeoL, cyanGlow);

    face.add(uwR, uwL, uiR, uiL, lbR, lbL, liR, liL);

    // 4 Diagonal Radial Containment Vault Bolts
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2 + Math.PI / 4;
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 0.14, 10), darkBasalt);
      sleeve.rotation.z = ba - Math.PI / 2;
      sleeve.position.set(Math.cos(ba) * 0.45, Math.sin(ba) * 0.45, 0.012);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 8), cleanBrass);
      pin.rotation.z = ba - Math.PI / 2;
      pin.position.set(Math.cos(ba) * 0.43, Math.sin(ba) * 0.43, 0.014);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), cyanGlow);
      cap.position.set(Math.cos(ba) * 0.51, Math.sin(ba) * 0.51, 0.016);
      face.add(sleeve, pin, cap);
    }

    // Sculpted Lower Self-Documenting Assertion Checkmark (`✓`)
    const check = new THREE.Mesh(checkGeo, iceGlow);
    check.position.z = 0.004;
    const checkBacking = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.016, 16), cobaltArmorMat);
    checkBacking.rotation.x = Math.PI / 2;
    checkBacking.position.set(0, -0.52, 0.002);
    const checkRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 24), cleanBrass);
    checkRing.position.set(0, -0.52, 0.010);
    face.add(checkBacking, checkRing, check);

    return face;
  };

  const frontFace = buildVaultReliefFace();
  frontFace.position.z = 0.075;
  const backFace = buildVaultReliefFace();
  backFace.position.z = -0.075;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Sapphire Crystal Lantern Finial + Twin Brass Volute Scroll Brackets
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
  const lanternFinial = buildCagedCrystalLantern(textures, mats, sapphireGlow, 0.88, true, true);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    ringA.rotation.z = t * 0.30;
    ringB.rotation.z = -t * 0.38;
    geodesicGroup.rotation.y = t * 0.65;
    geodesicGroup.rotation.x = Math.sin(t * 0.45) * 0.28;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `bureado · chuckwondo`:
 * Stepped octagonal basalt, champagne-brass & sapphire sanctuary dais with 4 corner caged
 * crystal bollards glowing in alternating Sapphire (#60a5fa) & Arctic Cyan (#22d3ee),
 * chamfered brass-buttressed exhibition stele with 8 telemetry gauge bars, front Lockup plaque +
 * rear Dual-PR Engineering plaque, twin horizontal museum brass gallery light hoods,
 * crowning 3D Kinetic Sentinel Vault & CovJSON Geodesic Astrolabe, and gate-aligned Fingerprint Pillar.
 */
function buildBureadoChuckwondoSovereignMonument(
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
  const sapphireAccent = getAccentMat(textures, entry.accent, 0.96, 0.16, 0.14);
  const cyanAccent = getAccentMat(textures, '#22d3ee', 0.92, 0.14, 0.14);
  const iceAccent = getAccentMat(textures, '#e0f2fe', 0.90, 0.10, 0.14);
  const indigoAccent = getAccentMat(textures, '#818cf8', 0.88, 0.16, 0.14);

  // 1. Stepped Octagonal Basalt, Champagne-Brass & Sapphire Sanctuary Dais (r <= 2.34m)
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
  const tier2CyanGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), cyanAccent);
  tier2CyanGlow.rotation.x = Math.PI / 2;
  tier2CyanGlow.position.y = 0.245;
  const tier2SapphireGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), sapphireAccent);
  tier2SapphireGlow.rotation.x = Math.PI / 2;
  tier2SapphireGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkBasalt);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), cleanBrass);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), cleanBrass);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2CyanGlow, tier2SapphireGlow, tier3Plate, tier3Rim, tier3Inlay);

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
      c % 2 === 0 ? sapphireAccent : cyanAccent,
      0.52,
      true,
      false,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Sapphire/Cyan Telemetry Gauge Bars (4 per flank)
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

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkBasalt);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), cleanBrass);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), mats.brushedAluminumMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [sapphireAccent, cyanAccent, iceAccent, indigoAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), cleanBrass);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), mats.brushedAluminumMat);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Main Exhibition Plaque & Rear Dual-PR Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, cleanBrass, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getBureadoChuckwondoEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, cleanBrass, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Horizontal Museum Brass Gallery Picture-Light Hoods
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

  // 3. Stepped Basalt & Brass Entablature + 4-Strut Astrolabe Cradle (y = 2.44 .. 3.38m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.06), darkBasalt);
  capLower.position.y = 2.51;
  capLower.castShadow = true;
  const capBrass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 1.14), cleanBrass);
  capBrass.position.y = 2.63;
  capBrass.castShadow = true;
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.96), darkBasalt);
  capTop.position.y = 2.75;
  const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.08, 16), cleanBrass);
  ringCollar.position.y = 2.86;
  const neonBaseGlow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 36), sapphireAccent);
  neonBaseGlow.rotation.x = Math.PI / 2;
  neonBaseGlow.position.y = 2.88;
  group.add(capLower, capBrass, capTop, ringCollar, neonBaseGlow);

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), mats.brushedAluminumMat);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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

  // 4. Crowning Double-Sided 3D Kinetic Sentinel Vault & CovJSON Geodesic Astrolabe
  const { crestGroup, onUpdate } = buildBureadoChuckwondoAstrolabe(textures, mats, entry);
  crestGroup.position.set(0, centerY, 0);
  crestGroup.userData.onEnvironmentUpdate = onUpdate;
  animatedNodes.push(crestGroup);
  group.add(crestGroup);

  // 5. Freestanding Right-Side Courtyard Disclaimer Notice Stele
  // Placed cleanly in the open right-side courtyard floor (local +X maps to viewer's right under PI rot)
  const disclaimerGroup = new THREE.Group();
  disclaimerGroup.position.set(4.45, 0, 0.95);
  disclaimerGroup.rotation.y = -0.26;

  // Stepped Basalt & Brass Plinth
  const discBase1 = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.14, 0.88), darkBasalt);
  discBase1.position.y = 0.07;
  discBase1.castShadow = true;
  discBase1.receiveShadow = true;
  const discBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.055, 0.76), cleanBrass);
  discBrassTrim.position.y = 0.165;
  const discCyanSeam = new THREE.Mesh(new THREE.BoxGeometry(2.19, 0.018, 0.79), cyanAccent);
  discCyanSeam.position.y = 0.195;
  const discBase2 = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.12, 0.64), darkBasalt);
  discBase2.position.y = 0.255;
  discBase2.castShadow = true;
  const discApron = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 0.26), darkBasalt);
  discApron.position.y = 0.43;
  const discApronBrass = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.045, 0.30), cleanBrass);
  discApronBrass.position.y = 0.56;
  disclaimerGroup.add(discBase1, discBrassTrim, discCyanSeam, discBase2, discApron, discApronBrass);

  // Twin Fluted Stanchions + Caged Sapphire Lantern Finials
  for (const sx of [-1, 1] as const) {
    const stX = sx * 0.96;
    const stFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.26), cleanBrass);
    stFoot.position.set(stX, 0.38, 0);
    const stCol = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.92, 0.18), darkBasalt);
    stCol.position.set(stX, 1.38, 0);
    stCol.castShadow = true;
    const stInlay = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.68, 0.20), sapphireAccent);
    stInlay.position.set(stX, 1.38, 0);
    const stRib = new THREE.Mesh(new THREE.BoxGeometry(0.19, 1.82, 0.055), mats.brushedAluminumMat);
    stRib.position.set(stX, 1.38, 0);
    const stCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.26), cleanBrass);
    stCap.position.set(stX, 2.38, 0);
    const stLantern = buildCagedCrystalLantern(textures, mats, cyanAccent, 0.54, true, false);
    stLantern.position.set(stX, 2.43, 0);
    disclaimerGroup.add(stFoot, stCol, stInlay, stRib, stCap, stLantern);
  }

  // Double-Sided Framed Disclaimer Notice Board (w = 1.72, h = 1.50)
  const disclaimerMat = getBureadoChuckwondoDisclaimerMaterial(textures);
  addFramedBoardToGroup(disclaimerGroup, 1.72, 1.50, disclaimerMat, cleanBrass, 0, 1.39, 0, 0, true, textures);

  // Upper Cornice Beam + Centered Crest Medallion
  const discCornice = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.11, 0.24), darkBasalt);
  discCornice.position.y = 2.30;
  const discCorniceBrass = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.055, 0.28), cleanBrass);
  discCorniceBrass.position.y = 2.38;
  const discCrestRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 24), cleanBrass);
  discCrestRing.position.y = 2.57;
  const discCrestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), cyanAccent);
  discCrestCore.position.y = 2.57;
  disclaimerGroup.add(discCornice, discCorniceBrass, discCrestRing, discCrestCore);

  // Matching Front & Rear Horizontal Brass Gallery Picture-Light Hoods
  for (const sz of [-1, 1] as const) {
    for (const lx of [-0.46, 0.46] as const) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.028, 10), cleanBrass);
      flange.rotation.x = Math.PI / 2;
      flange.position.set(lx, 2.30, sz * 0.13);
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 2.30, sz * 0.12),
        new THREE.Vector3(lx, 2.34, sz * 0.34),
        new THREE.Vector3(lx, 2.20, sz * 0.44),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.016, 8, false), cleanBrass);
      disclaimerGroup.add(flange, arm);
    }
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.042, 0.095), cleanBrass);
    hood.position.set(0, 2.19, sz * 0.44);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.10, 8), softBulbMat);
    bulb.rotation.z = Math.PI / 2;
    bulb.position.set(0, 2.166, sz * 0.44);
    for (const capX of [-0.585, 0.585] as const) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.056, 0.105), cleanBrass);
      endCap.position.set(capX, 2.18, sz * 0.44);
      disclaimerGroup.add(endCap);
    }
    disclaimerGroup.add(hood, bulb);
    addBeaconLightAnchor(disclaimerGroup, 0, 1.98, sz * 0.72, 0xffd28a, 4.4, 0.44);
  }

  group.add(disclaimerGroup);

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
 * Bespoke Rear Exhibition Plaque for `paperclipai` (`paperclipai/paperclip`):
 * PR #14067 (121.6k ★) — Explicit reassignment connection-request expiry reason fix.
 */
function getPaperclipEngineeringPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-paperclipai-engineering-plaque-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#18181b', '#09090b', '#e4e4e7');

    // Subtle platinum schematic grid
    ctx.strokeStyle = 'rgba(228, 228, 231, 0.08)';
    ctx.lineWidth = 1;
    for (let g = 32; g < 480; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 32);
      ctx.lineTo(g, 480);
      ctx.moveTo(32, g);
      ctx.lineTo(480, g);
      ctx.stroke();
    }

    drawPaperclipLogo2D(ctx, 88, 86, 78);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d4d4d8';
    fitCenterText(ctx, 'AGENT WORKPLACE · 121.6k ★', 146, 72, 326, 'monospace', 16, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'paperclipai / paperclip', 146, 110, 326, 'Georgia, serif', 24, 'bold');

    // Diagnostics & State Clarity Card
    ctx.fillStyle = '#111113';
    ctx.fillRect(46, 148, 420, 178);
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 148, 420, 178);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4f4f5';
    fitCenterText(ctx, 'CONNECTION-REQUEST REASSIGNMENT EXPIRY CAUSE', 256, 174, 396, 'monospace', 12, 'bold');

    drawPaperclipLogo2D(ctx, 126, 248, 92);

    const pcRows: Array<[string, string, string]> = [
      ['PR #14067', 'Name true expiry reason cleanly', '#f4f4f5'],
      ['DIAGNOSTIC', 'Distinguish reassignment expiry', '#d4d4d8'],
      ['STACK', 'TypeScript · Agent Control', '#a1a1aa'],
      ['MERGED', '1 Merged PR · 121.6k ★ repo', '#e4e4e7'],
    ];
    pcRows.forEach(([tag, label, col], idx) => {
      const ry = 198 + idx * 29;
      ctx.fillStyle = '#202024';
      ctx.fillRect(198, ry - 12, 252, 23);
      ctx.strokeStyle = 'rgba(228, 228, 231, 0.35)';
      ctx.strokeRect(198, ry - 12, 252, 23);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 206, ry + 3, 68, 'monospace', 11, 'bold');
      ctx.fillStyle = '#f4f4f5';
      fitCenterText(ctx, label, 276, ry + 3, 166, 'sans-serif', 11, 'normal');
    });

    const rows: Array<[string, string, string]> = [
      ['CLARITY', 'Replace ambiguous timeout on handoff', '#f4f4f5'],
      ['PLATFORM', 'Open-source app for AI agents at work', '#d4d4d8'],
    ];
    rows.forEach(([tag, desc, col], idx) => {
      const y = 368 + idx * 54;
      ctx.fillStyle = '#202024';
      ctx.fillRect(46, y - 24, 420, 42);
      ctx.strokeStyle = 'rgba(228, 228, 231, 0.38)';
      ctx.strokeRect(46, y - 24, 420, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      fitCenterText(ctx, tag, 60, y + 3, 86, 'monospace', 14, 'bold');
      ctx.fillStyle = '#f4f4f5';
      fitCenterText(ctx, desc, 152, y + 3, 302, 'sans-serif', 14, 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.34,
      roughness: 0.34,
      metalness: 0.24,
    });
  });
}

/**
 * Crowning 3D Kinetic PaperclipAI Charcoal-Obsidian & Platinum Astrolabe (`paperclipai`):
 * - Monochrome Charcoal-Obsidian (#18181b) & Brushed-Platinum Meridian Ring (R = 1.66m) with 36 precision index lugs
 * - East/West CNC Brushed-Platinum & Platinum-White Trunnion Wings (`3 & 9 o'clock`) with faceted diamond tips
 * - 4 Twin-Arched Brushed-Platinum Suspension Bridges (z = ±0.235m)
 * - Twin Counter-Rotating 40T Brushed-Platinum & 32T Charcoal-Obsidian Spur Gears + 4 pairs of 12T Idler Pinions
 * - Coplanar Counter-Rotating Gimbal Rings + Inner Orbital Agent-Relay Track (`r = 1.00m`) with 3 kinetic packet shuttles
 * - Centerpiece: Double-Sided 1:1 Carbon-Copy Charcoal-Obsidian (#18181b) Rounded-Square Medallion framed in
 *   Brushed Platinum & Satin-White Hairline Liner, engraved dial graduations, and high-relief **3D 45°-Tilted
 *   Satin-White Paperclip Loop (`image_d6a9d7b3.png`)** rendered identically left-to-right on BOTH faces!
 */
function buildPaperclipOrbitAstrolabe(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { crestGroup: THREE.Group; onUpdate: (env: { elapsed: number }) => void } {
  const crestGroup = new THREE.Group();
  const platinum = mats.brushedAluminumMat;
  const darkCharcoal = getCharcoalObsidianMat(textures);
  const silverGlow = getAccentMat(textures, entry.accent, 0.92, 0.16, 0.16);
  const pureWhiteGlow = getAccentMat(textures, '#f8fafc', 0.94, 0.10, 0.14);
  const coolZincGlow = getAccentMat(textures, '#a1a1aa', 0.80, 0.24, 0.20);
  const steelMistGlow = getAccentMat(textures, '#d4d4d8', 0.88, 0.18, 0.18);

  const badgeCharcoalMat = getCachedMaterial(textures, 'oss-paperclip-charcoal-tile-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x18181b,
      emissive: 0x09090b,
      emissiveIntensity: 0.16,
      roughness: 0.34,
      metalness: 0.16,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
    }),
  );

  const paperclipWireMat = getCachedMaterial(textures, 'oss-paperclip-wire-platinum-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xe8e8ec,
      emissive: 0xd4d4d8,
      emissiveIntensity: 0.34,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 0.90,
      clearcoatRoughness: 0.08,
    }),
  );

  const recessedTrackMat = getCachedMaterial(textures, 'oss-paperclip-track-zinc-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      roughness: 0.40,
      metalness: 0.65,
    }),
  );

  // 1. Outer Charcoal-Obsidian & Brushed-Platinum Meridian Ring (R = 1.66m)
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.084, 16, 72), darkCharcoal);
  outerRing.castShadow = true;
  const innerVernier = new THREE.Mesh(new THREE.TorusGeometry(1.545, 0.024, 10, 72), platinum);
  const outerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 72), platinum);
  const midBezelF = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), silverGlow);
  midBezelF.position.z = 0.084;
  const midBezelB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.015, 8, 72), silverGlow);
  midBezelB.position.z = -0.084;
  crestGroup.add(outerRing, innerVernier, outerTrim, midBezelF, midBezelB);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const isMedium = i % 3 === 0;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.088 : isMedium ? 0.048 : 0.024, isMajor ? 0.155 : isMedium ? 0.095 : 0.055, isMajor ? 0.20 : 0.15),
      isMajor ? pureWhiteGlow : isMedium ? platinum : recessedTrackMat,
    );
    lug.position.set(Math.cos(a) * 1.66, Math.sin(a) * 1.66, 0);
    lug.rotation.z = a - Math.PI / 2;
    crestGroup.add(lug);
  }

  // East/West CNC Platinum & Frosted-White Trunnion Wings (3 o'clock & 9 o'clock)
  const wingCurve = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(-0.04, 0.0),
    new THREE.Vector2(0.16, -0.36),
  );
  const wingGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(20), 0.052, 10), {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.05);

  const wingInlayGeo = new THREE.ExtrudeGeometry(buildRoundedStrokeShape2D(wingCurve.getPoints(16), 0.020, 8), {
    depth: 0.132,
    bevelEnabled: false,
  });
  wingInlayGeo.translate(0, 0, -0.066);

  for (const sx of [-1, 1] as const) {
    const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), platinum);
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(sx * 1.77, 0, 0);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.068), platinum);
    bridge.position.set(sx * 1.92, 0, 0);

    const wing = new THREE.Mesh(wingGeo, darkCharcoal);
    wing.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wing.rotation.y = Math.PI;
    wing.castShadow = true;

    const wingInlay = new THREE.Mesh(wingInlayGeo, silverGlow);
    wingInlay.position.set(sx * 2.02, 0, 0);
    if (sx > 0) wingInlay.rotation.y = Math.PI;

    const tipCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.06, 10), platinum);
    tipCollar.rotation.z = Math.PI / 2;
    tipCollar.position.set(sx * 2.13, 0, 0);

    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), pureWhiteGlow);
    tipGem.position.set(sx * 2.21, 0, 0);

    const topPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), platinum);
    topPin.position.set(sx * 1.86, 0.36, 0);
    const botPin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), platinum);
    botPin.position.set(sx * 1.86, -0.36, 0);

    crestGroup.add(trunnion, bridge, wing, wingInlay, tipCollar, tipGem, topPin, botPin);
  }

  // 4 Twin-Arched Brushed-Platinum Suspension Bridges (z = ±0.235m)
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cornerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.22, 12), platinum);
    cornerHub.rotation.x = Math.PI / 2;
    cornerHub.position.set(ca * 0.96, sa * 0.96, 0);
    const outerAnchor = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.20, 10), platinum);
    outerAnchor.rotation.x = Math.PI / 2;
    outerAnchor.position.set(ca * 1.60, sa * 1.60, 0);
    crestGroup.add(cornerHub, outerAnchor);

    for (const sz of [-1, 1] as const) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.96, sa * 0.96, sz * 0.09),
        new THREE.Vector3(ca * 1.26, sa * 1.26, sz * 0.235),
        new THREE.Vector3(ca * 1.60, sa * 1.60, sz * 0.07),
      ]);
      crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.024, 8, false), platinum));
    }
  }

  // 2. Twin Counter-Rotating Precision Clockwork Spur Gears (40T Brushed Platinum & 32T Charcoal Obsidian) + Idlers
  const outerGearGeo = createSpurGearGeometry(1.05, 1.14, 1.21, 40, 0.032);
  outerGearGeo.translate(0, 0, -0.016);
  const outerGear = new THREE.Mesh(outerGearGeo, platinum);
  outerGear.position.z = -0.11;

  const innerGearGeo = createSpurGearGeometry(1.05, 1.13, 1.19, 32, 0.032);
  innerGearGeo.translate(0, 0, -0.016);
  const innerGear = new THREE.Mesh(innerGearGeo, darkCharcoal);
  innerGear.position.z = 0.11;
  crestGroup.add(outerGear, innerGear);

  const idlerPinionGeo = createSpurGearGeometry(0.028, 0.088, 0.118, 12, 0.03);
  idlerPinionGeo.translate(0, 0, -0.015);
  const idlerPinions: THREE.Mesh[] = [];
  for (let p = 0; p < 4; p++) {
    const pa = (p / 4) * Math.PI * 2;
    for (const sz of [-1, 1] as const) {
      const pinion = new THREE.Mesh(idlerPinionGeo, sz < 0 ? platinum : darkCharcoal);
      pinion.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), silverGlow);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(Math.cos(pa) * 1.29, Math.sin(pa) * 1.29, sz * 0.11);
      crestGroup.add(pinion, axle);
      idlerPinions.push(pinion);
    }
  }

  // 3. Concentric Coplanar Kinetic Gimbal Rings + Inner Agent-Relay Shuttle Ring (`r = 1.00m`)
  const relayRing = new THREE.Group();
  relayRing.add(new THREE.Mesh(new THREE.TorusGeometry(1.00, 0.012, 8, 64), recessedTrackMat));
  for (let s = 0; s < 3; s++) {
    const sa = (s / 3) * Math.PI * 2;
    const shuttle = new THREE.Group();
    shuttle.position.set(Math.cos(sa) * 1.00, Math.sin(sa) * 1.00, 0);
    const shuttleCollar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 8, 18), platinum);
    const shuttleCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), pureWhiteGlow);
    shuttle.add(shuttleCollar, shuttleCore);
    relayRing.add(shuttle);
  }
  crestGroup.add(relayRing);

  const ringA = new THREE.Group();
  ringA.position.z = 0.035;
  ringA.add(new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 10, 64), silverGlow));
  const gemSet = [pureWhiteGlow, silverGlow, steelMistGlow, coolZincGlow];
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), gemSet[k]);
    gem.position.set(Math.cos(ka) * 1.32, Math.sin(ka) * 1.32, 0);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 18), platinum);
    bezel.position.copy(gem.position);
    ringA.add(gem, bezel);
  }

  const ringB = new THREE.Group();
  ringB.position.z = -0.035;
  ringB.add(new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.018, 10, 64), platinum));
  for (let k = 0; k < 12; k++) {
    const ka = (k / 12) * Math.PI * 2;
    const node = new THREE.Mesh(
      k % 3 === 0 ? new THREE.CylinderGeometry(0.026, 0.026, 0.075, 8) : new THREE.SphereGeometry(0.024, 10, 10),
      k % 3 === 0 ? platinum : k % 2 === 0 ? pureWhiteGlow : coolZincGlow,
    );
    node.position.set(Math.cos(ka) * 1.43, Math.sin(ka) * 1.43, 0);
    if (k % 3 === 0) node.rotation.z = ka;
    ringB.add(node);
  }
  crestGroup.add(ringA, ringB);

  // 4. Centerpiece: Double-Sided 1:1 Carbon-Copy Charcoal-Obsidian & Platinum Paperclip Medallion (`image_d6a9d7b3.png`)
  const chassisGroup = new THREE.Group();
  const halfCard = 0.695;
  const cornerR = 0.165;

  const cardGeo = new THREE.ExtrudeGeometry(makeRoundedSquareShape(halfCard, cornerR), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  cardGeo.translate(0, 0, -0.06);
  const cardMesh = new THREE.Mesh(cardGeo, badgeCharcoalMat);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  chassisGroup.add(cardMesh);

  // Stepped brushed-platinum outer bezel frame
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
  const frameMesh = new THREE.Mesh(frameGeo, platinum);
  frameMesh.castShadow = true;
  chassisGroup.add(frameMesh);

  // Crisp Platinum-White hairline inner frame liner bordering the charcoal square
  const linerOuter = makeRoundedSquareShape(halfCard - 0.012, cornerR - 0.01);
  const linerHole = makeRoundedSquareShape(halfCard - 0.032, cornerR - 0.024);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 0.174, bevelEnabled: false, curveSegments: 16 });
  linerGeo.translate(0, 0, -0.087);
  chassisGroup.add(new THREE.Mesh(linerGeo, silverGlow));

  // Pre-build high-precision 45-deg Paperclip wire geometry from verified proportions (`image_d6a9d7b3.png`)
  const d = 0.172;
  const rWire = d * 0.24; // 0.0413m radius -> 0.0826m satin wire thickness
  const clipPtsUV = samplePaperclipCenterlineUV(d);
  const clipPts3D = clipPtsUV.map(
    ([u, v]) => new THREE.Vector3((u + v) * Math.SQRT1_2, (u - v) * Math.SQRT1_2, 0),
  );
  const clipCurve = new THREE.CatmullRomCurve3(clipPts3D, false, 'centripetal', 0.0);
  const clipTubeGeo = new THREE.TubeGeometry(clipCurve, 96, rWire, 16, false);
  const clipRevealGeo = new THREE.TubeGeometry(clipCurve, 72, rWire * 1.12, 12, false);
  const tipCapGeo = new THREE.SphereGeometry(rWire, 14, 14);
  const revealCapGeo = new THREE.SphereGeometry(rWire * 1.12, 12, 12);

  const innerTipPos = clipPts3D[0];
  const outerTipPos = clipPts3D[clipPts3D.length - 1];

  const buildPaperclipReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Subtle engraved concentric dial rings & 12 precision bezel ticks on charcoal face (3D torus wire prevents flat Z-fighting)
    const dialOuter = new THREE.Mesh(new THREE.TorusGeometry(0.5085, 0.0045, 6, 48), recessedTrackMat);
    dialOuter.position.z = 0.001;
    const dialInner = new THREE.Mesh(new THREE.TorusGeometry(0.358, 0.004, 6, 48), recessedTrackMat);
    dialInner.position.z = 0.001;
    face.add(dialOuter, dialInner);

    for (let t = 0; t < 12; t++) {
      const ta = (t / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(t % 3 === 0 ? 0.014 : 0.008, t % 3 === 0 ? 0.036 : 0.022, 0.006),
        t % 3 === 0 ? platinum : recessedTrackMat,
      );
      tick.position.set(Math.cos(ta) * 0.545, Math.sin(ta) * 0.545, 0.005);
      tick.rotation.z = ta - Math.PI / 2;
      face.add(tick);
    }

    // Thin dark-chrome mounting bed directly beneath the white wire
    const wireReveal = new THREE.Mesh(clipRevealGeo, recessedTrackMat);
    wireReveal.position.z = 0.014;
    const revCapA = new THREE.Mesh(revealCapGeo, recessedTrackMat);
    revCapA.position.set(innerTipPos.x, innerTipPos.y, 0.014);
    const revCapB = new THREE.Mesh(revealCapGeo, recessedTrackMat);
    revCapB.position.set(outerTipPos.x, outerTipPos.y, 0.014);

    // 1:1 Sculpted 3D Platinum-White Continuous Paperclip Wire + Spherical End-Caps
    const wireMesh = new THREE.Mesh(clipTubeGeo, paperclipWireMat);
    wireMesh.position.z = 0.032;
    wireMesh.castShadow = true;
    const capA = new THREE.Mesh(tipCapGeo, paperclipWireMat);
    capA.position.set(innerTipPos.x, innerTipPos.y, 0.032);
    const capB = new THREE.Mesh(tipCapGeo, paperclipWireMat);
    capB.position.set(outerTipPos.x, outerTipPos.y, 0.032);

    face.add(wireReveal, revCapA, revCapB, wireMesh, capA, capB);

    // 4 machined titanium hex anchor bolts in rounded card corners
    for (const px of [-1, 1] as const) {
      for (const py of [-1, 1] as const) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 6), platinum);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(px * (halfCard - 0.105), py * (halfCard - 0.105), 0.01);
        face.add(pin);
      }
    }

    return face;
  };

  const frontFace = buildPaperclipReliefFace();
  frontFace.position.z = 0.084;
  const backFace = buildPaperclipReliefFace();
  backFace.position.z = -0.084;
  backFace.rotation.y = Math.PI;
  chassisGroup.add(frontFace, backFace);
  crestGroup.add(chassisGroup);

  // 5. Crowning Caged Platinum-White Crystal Lantern Finial + Twin Platinum Volute Scroll Brackets
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.14, 12), platinum);
  crownCap.position.y = 1.78;
  for (const sx of [-1, 1] as const) {
    const voluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.34, 1.70, 0),
      new THREE.Vector3(sx * 0.26, 1.82, 0),
      new THREE.Vector3(sx * 0.16, 1.76, 0),
    ]);
    crestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(voluteCurve, 10, 0.022, 8, false), platinum));
  }
  const lanternFinial = buildCagedCrystalLantern(textures, mats, pureWhiteGlow, 0.88, true, true, platinum);
  lanternFinial.position.y = 1.85;
  crestGroup.add(crownCap, lanternFinial);

  const onUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    outerGear.rotation.z = t * 0.17;
    innerGear.rotation.z = -t * 0.23;
    for (let i = 0; i < idlerPinions.length; i++) {
      idlerPinions[i].rotation.z = (i % 2 === 0 ? -1 : 1) * t * 0.50;
    }
    relayRing.rotation.z = t * 0.44;
    ringA.rotation.z = -t * 0.30;
    ringB.rotation.z = t * 0.36;
  };

  return { crestGroup, onUpdate };
}

/**
 * Bespoke Architectural & Kinetic Sovereign Monument for `paperclipai` (`paperclipai/paperclip`):
 * Fully monochrome Charcoal-Obsidian (#18181b), Brushed Platinum (#bac3cf), and Luminous Silver-White (#e4e4e7)
 * sanctuary dais with 4 corner caged crystal bollards glowing in pure Diamond White & Platinum Silver,
 * chamfered platinum-buttressed exhibition stele with 8 Monochrome Orchestration Telemetry gauge bars (4 per flank),
 * front official PaperclipAI Logo plaque + rear PR #14067 Engineering Blueprint plaque,
 * twin cool-white platinum gallery light hoods, crowning 3D Kinetic PaperclipAI Astrolabe,
 * and monochrome Fingerprint Verification Lectern.
 */
function buildPaperclipSovereignMonument(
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
  const platinum = mats.brushedAluminumMat;
  const darkCharcoal = getCharcoalObsidianMat(textures);
  const softCoolBulbMat = getCachedMaterial(textures, 'oss-cool-platinum-bulb-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf4f4f5,
      emissive: new THREE.Color(0xe4e4e7),
      emissiveIntensity: 0.94,
      roughness: 0.20,
      metalness: 0.0,
    }),
  );
  const silverAccent = getAccentMat(textures, entry.accent, 0.92, 0.16, 0.16);
  const whiteAccent = getAccentMat(textures, '#f8fafc', 0.94, 0.10, 0.14);
  const steelAccent = getAccentMat(textures, '#d4d4d8', 0.86, 0.20, 0.18);
  const zincAccent = getAccentMat(textures, '#a1a1aa', 0.80, 0.24, 0.20);

  // 1. Stepped Octagonal Charcoal-Obsidian & Brushed-Platinum Sanctuary Dais (r <= 2.34m)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.34, 0.20, 8), darkCharcoal);
  tier1.position.y = 0.10;
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  const tier1Rim = new THREE.Mesh(new THREE.CylinderGeometry(2.10, 2.18, 0.05, 8), darkCharcoal);
  tier1Rim.position.y = 0.22;
  const tier1RimTrim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.018, 8, 8), platinum);
  tier1RimTrim.rotation.x = Math.PI / 2;
  tier1RimTrim.position.y = 0.245;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.76, 0.18, 8), darkCharcoal);
  tier2.position.y = 0.32;
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  const tier2SteelGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.018, 8, 8), steelAccent);
  tier2SteelGlow.rotation.x = Math.PI / 2;
  tier2SteelGlow.position.y = 0.245;
  const tier2SilverGlow = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.022, 8, 8), silverAccent);
  tier2SilverGlow.rotation.x = Math.PI / 2;
  tier2SilverGlow.position.y = 0.415;

  const tier3Plate = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 0.06, 8), darkCharcoal);
  tier3Plate.position.y = 0.43;
  const tier3Rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.018, 8, 8), platinum);
  tier3Rim.rotation.x = Math.PI / 2;
  tier3Rim.position.y = 0.462;
  const tier3Inlay = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.016, 8, 8), platinum);
  tier3Inlay.rotation.x = Math.PI / 2;
  tier3Inlay.position.y = 0.462;
  group.add(tier1, tier1Rim, tier1RimTrim, tier2, tier2SteelGlow, tier2SilverGlow, tier3Plate, tier3Rim, tier3Inlay);

  for (let i = 0; i < 8; i++) {
    const aFlat = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.16), platinum);
    gusset.position.set(Math.cos(aFlat) * 1.72, 0.26, Math.sin(aFlat) * 1.72);
    gusset.rotation.y = -aFlat + Math.PI / 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 6), whiteAccent);
    bolt.position.set(Math.cos(aFlat) * 1.94, 0.25, Math.sin(aFlat) * 1.94);

    const aAxis = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.40), platinum);
    spoke.position.set(Math.cos(aAxis) * 1.15, 0.463, Math.sin(aAxis) * 1.15);
    spoke.rotation.y = -aAxis + Math.PI / 2;
    group.add(gusset, bolt, spoke);
  }

  for (let c = 0; c < 4; c++) {
    const ba = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(ba) * 1.94;
    const bz = Math.sin(ba) * 1.94;
    const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.04, 8), platinum);
    bFoot.position.set(bx, 0.22, bz);
    const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.34, 8), darkCharcoal);
    bPed.position.set(bx, 0.38, bz);
    const bCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 8, 16), platinum);
    bCollar.rotation.x = Math.PI / 2;
    bCollar.position.set(bx, 0.40, bz);
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.05, 8), platinum);
    bCap.position.set(bx, 0.57, bz);
    const bollardLantern = buildCagedCrystalLantern(
      textures,
      mats,
      c % 2 === 0 ? whiteAccent : silverAccent,
      0.52,
      true,
      false,
      platinum,
    );
    bollardLantern.position.set(bx, 0.595, bz);
    group.add(bFoot, bPed, bCollar, bCap, bollardLantern);
  }

  // 2. Architectural Buttressed Stele Core + 8 Monochrome Telemetry Gauge Bars (4 per flank)
  const steleCore = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.98, 0.84), darkCharcoal);
  steleCore.position.y = 1.45;
  steleCore.castShadow = true;
  steleCore.receiveShadow = true;
  group.add(steleCore);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.02, 0.16), platinum);
      pilaster.position.set(sx * 0.68, 1.45, sz * 0.42);
      pilaster.castShadow = true;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.88, 0.22), darkCharcoal);
      fin.position.set(sx * 0.74, 1.45, sz * 0.44);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), darkCharcoal);
      boot.position.set(sx * 0.68, 0.54, sz * 0.42);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.20), platinum);
      cap.position.set(sx * 0.68, 2.40, sz * 0.42);
      group.add(pilaster, fin, boot, cap);
    }

    const bayHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.54), darkCharcoal);
    bayHousing.position.set(sx * 0.72, 1.45, 0);
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.40, 0.60), platinum);
    bayFrame.position.set(sx * 0.69, 1.45, 0);
    group.add(bayHousing, bayFrame);

    for (const rz of [-0.24, 0.24] as const) {
      for (const ry of [0.80, 2.10] as const) {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), platinum);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx * 0.725, ry, rz);
        group.add(rivet);
      }
    }

    const gaugeMats = [whiteAccent, silverAccent, steelAccent, zincAccent];
    gaugeMats.forEach((gMat, idx) => {
      const ly = 1.90 - idx * 0.30;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.44), platinum);
      bezel.position.set(sx * 0.76, ly, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.38), gMat);
      bar.position.set(sx * 0.77, ly, 0);
      group.add(bezel, bar);
      if (idx < 3) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.46), darkCharcoal);
        divider.position.set(sx * 0.755, ly - 0.15, 0);
        group.add(divider);
      }
    });
  }

  // Front Official PaperclipAI Plaque & Rear PR #14067 Engineering Blueprint Plaque
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.24, 1.24, pMat, platinum, 0, 1.46, 0.46, 0, false, textures);
  const engPlaqueMat = getPaperclipEngineeringPlaqueMaterial(textures);
  addFramedBoardToGroup(group, 1.18, 1.18, engPlaqueMat, platinum, 0, 1.46, -0.46, Math.PI, false, textures);

  // Front & Rear Overhead Platinum Linear Gallery Picture-Light Hoods
  for (const sz of [-1, 1] as const) {
    for (const lx of [-0.36, 0.36] as const) {
      const wallFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.03, 10), platinum);
      wallFlange.rotation.x = Math.PI / 2;
      wallFlange.position.set(lx, 2.38, sz * 0.40);
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 2.38, sz * 0.39),
        new THREE.Vector3(lx, 2.40, sz * 0.58),
        new THREE.Vector3(lx, 2.26, sz * 0.68),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.018, 8, false), platinum);
      group.add(arm, wallFlange);
    }
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.10), platinum);
    hood.position.set(0, 2.25, sz * 0.68);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8), softCoolBulbMat);
    bulb.rotation.z = Math.PI / 2;
    bulb.position.set(0, 2.225, sz * 0.68);
    for (const capX of [-0.46, 0.46] as const) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.11), platinum);
      endCap.position.set(capX, 2.24, sz * 0.68);
      group.add(endCap);
    }
    group.add(hood, bulb);
    addBeaconLightAnchor(group, 0, 2.04, sz * 0.96, 0xe4e4e7, 5.2, 0.56);
  }

  // 3. Stepped Charcoal & Platinum Entablature + 4-Strut Astrolabe Cradle (y = 2.44 .. 3.38m)
  const capLower = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.06), darkCharcoal);
  capLower.position.y = 2.51;
  capLower.castShadow = true;
  const capPlatinum = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 1.14), platinum);
  capPlatinum.position.y = 2.63;
  capPlatinum.castShadow = true;
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.96), darkCharcoal);
  capTop.position.y = 2.75;
  const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.08, 16), platinum);
  ringCollar.position.y = 2.86;
  const neonBaseGlow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.018, 8, 36), silverAccent);
  neonBaseGlow.rotation.x = Math.PI / 2;
  neonBaseGlow.position.y = 2.88;
  group.add(capLower, capPlatinum, capTop, ringCollar, neonBaseGlow);

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), whiteAccent);
    stud.position.set(Math.cos(ba) * 0.70, 2.93, Math.sin(ba) * 0.70);
    group.add(stud);
  }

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
    const strut = new THREE.Mesh(new THREE.TubeGeometry(cradleCurve, 12, 0.036, 8, false), platinum);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.10, 10), darkCharcoal);
    socket.position.set(cx, 2.88, cz);
    const ringCuff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), platinum);
    ringCuff.position.set(cx * 1.82, 3.38, 0);
    group.add(strut, socket, ringCuff);
  }
  const centerPedestalStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.24, 14), darkCharcoal);
  centerPedestalStem.position.y = 2.96;
  const stemCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.07, 14), platinum);
  stemCollar.position.y = 3.04;
  group.add(centerPedestalStem, stemCollar);

  // 4. Crowning Double-Sided 3D Kinetic PaperclipAI Astrolabe
  const { crestGroup, onUpdate } = buildPaperclipOrbitAstrolabe(textures, mats, entry);
  crestGroup.position.set(0, centerY, 0);
  crestGroup.userData.onEnvironmentUpdate = onUpdate;
  animatedNodes.push(crestGroup);
  group.add(crestGroup);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 2.5, 6.8, 2.5, 3.4));
  root.add(group);

  // Interactive Fingerprint Verification Stone Pillar aligned to court gate axis in matching Charcoal & Platinum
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
 * Builds one of the 18 radial Sculpted Organization Logo Monuments + integrated front Fingerprint Stone Pillar
 */
function buildRadialOrgSculptureMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  if (entry.id === 'nandhakishorm') {
    return buildLayaNeuralRouterMonument(textures, mats, entry);
  }
  if (entry.id === 'meta') {
    return buildMetaInfinityMonument(textures, mats, entry);
  }
  if (entry.id === 'paperclipai') {
    return buildPaperclipSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'pycqa') {
    return buildPyCQASovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'mdn') {
    return buildMDNSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'stablyai') {
    return buildStablyAISovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'tt-a1i') {
    return buildArchifySovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'headroom') {
    return buildHeadroomSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'freecodecamp') {
    return buildFreeCodeCampSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'apple') {
    return buildAppleSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'openworker') {
    return buildOpenWorkerSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'mempalace') {
    return buildMemPalaceSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'microsoft') {
    return buildMicrosoftSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'odysseus') {
    return buildOdysseusSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'stellarcanary') {
    return buildStellarCanarySovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'public-apis') {
    return buildPublicApisSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'openclaw') {
    return buildOpenClawSovereignMonument(textures, mats, entry);
  }
  if (entry.id === 'bureado-chuckwondo') {
    return buildBureadoChuckwondoSovereignMonument(textures, mats, entry);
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
  const walkY = 0.11;
  const walkH = 0.025;

  const applyWalkUvs = (geo: THREE.BoxGeometry, w: number, h: number, d: number, alongZ: boolean) => {
    const uv = geo.getAttribute('uv');
    if (!uv) return;
    const tileMeters = 2.4;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (i >= 8 && i < 16) {
        uv.setXY(i, alongZ ? v * (d / tileMeters) : u * (w / tileMeters), alongZ ? u * (w / tileMeters) : v * (d / tileMeters));
      } else if (i < 8) {
        uv.setXY(i, u * (d / tileMeters), v * (h / tileMeters));
      } else {
        uv.setXY(i, u * (w / tileMeters), v * (h / tileMeters));
      }
    }
    uv.needsUpdate = true;
  };

  // East-West secondary gallery avenues split cleanly at central nsWalk (x in [-4.5, 4.5]) to eliminate overlaps
  const ewSpecs: Array<[number, number]> = [
    [-30.5, 3.8],
    [30.5, 3.8],
    [-51.5, 3.4],
    [51.5, 3.4],
  ];
  for (const [gz, width] of ewSpecs) {
    for (const sx of [-1, 1] as const) {
      const xStart = sx < 0 ? -89.0 : 4.5;
      const xEnd = sx < 0 ? -4.5 : 89.0;
      const segW = xEnd - xStart;
      const geo = new THREE.BoxGeometry(segW, walkH, width);
      applyWalkUvs(geo, segW, walkH, width, false);
      const strip = new THREE.Mesh(geo, mats.sandstoneMat);
      strip.position.set((xStart + xEnd) * 0.5, walkY, gz);
      strip.receiveShadow = true;
      g.add(strip);
    }
  }

  // North-South secondary gallery segments fitted cleanly between EW avenues & ewWalk (z in [-4.5, 4.5])
  const nsZSpans: Array<[number, number]> = [
    [-74.0, -53.2],
    [-49.8, -32.4],
    [-28.6, -4.5],
    [4.5, 28.6],
    [32.4, 49.8],
    [53.2, 74.0],
  ];
  for (const gx of [-35.0, 35.0, -58.5, 58.5]) {
    for (const [zStart, zEnd] of nsZSpans) {
      const segD = zEnd - zStart;
      const geo = new THREE.BoxGeometry(3.8, walkH, segD);
      applyWalkUvs(geo, 3.8, walkH, segD, true);
      const strip = new THREE.Mesh(geo, mats.sandstoneMat);
      strip.position.set(gx, walkY, (zStart + zEnd) * 0.5);
      strip.receiveShadow = true;
      g.add(strip);
    }
  }

  // Outer perimeter internal ring garden walkways (at lx = ±89.5) stopped cleanly outside ewWalk
  for (const gx of [-89.5, 89.5]) {
    for (const [zStart, zEnd] of [[-75.0, -4.5], [4.5, 75.0]] as Array<[number, number]>) {
      const segD = zEnd - zStart;
      const geo = new THREE.BoxGeometry(3.2, walkH, segD);
      applyWalkUvs(geo, 3.2, walkH, segD, true);
      const ringNS = new THREE.Mesh(geo, mats.sandstoneMat);
      ringNS.position.set(gx, walkY, (zStart + zEnd) * 0.5);
      ringNS.receiveShadow = true;
      g.add(ringNS);
    }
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
  metalOverride?: THREE.Material,
  darkOverride?: THREE.Material,
  gentleCrystal = false,
): THREE.Group {
  const ob = new THREE.Group();
  const cleanBrass = metalOverride ?? getPolishedBrassMat(textures);
  const dark = darkOverride ?? getHonedBasaltMat(textures);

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
  const lantern = buildCagedCrystalLantern(
    textures,
    mats,
    accentMat,
    1.58,
    true,
    undefined,
    metalOverride,
    darkOverride,
    gentleCrystal,
  );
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
  const isPaperclipTheme = entry.id === 'paperclipai';
  const isMetaTheme = entry.id === 'meta';
  const isLocvelTheme = entry.id === 'locvel';
  const accentMat = isMetaTheme
    ? getAccentMat(textures, entry.accent, 0.46, 0.25, 0.20)
    : isLocvelTheme
      ? getAccentMat(textures, entry.accent, 0.56, 0.25, 0.20)
      : getAccentMat(textures, entry.accent, 0.72, 0.25, 0.22);
  const cleanBrass = isMetaTheme
    ? getMetaTitaniumMat(textures)
    : isLocvelTheme
      ? getLocvelGlacierTitaniumMat(textures)
      : isPaperclipTheme
        ? mats.brushedAluminumMat
        : getPolishedBrassMat(textures);
  const darkBasalt = isMetaTheme
    ? getMetaObsidianSlateMat(textures)
    : isLocvelTheme
      ? getLocvelAbyssalSlateMat(textures)
      : isPaperclipTheme
        ? getCharcoalObsidianMat(textures)
        : getHonedBasaltMat(textures);
  const themeMetalOverride = isMetaTheme || isPaperclipTheme || isLocvelTheme ? cleanBrass : undefined;
  const themeDarkOverride = isMetaTheme || isPaperclipTheme || isLocvelTheme ? darkBasalt : undefined;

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

  const nsTrimW = hx * 2 - 0.98;
  const ewTrimD = hz * 2 - 1.22;
  for (const sz of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(nsTrimW, 0.020, 0.12), accentMat);
    seam.position.set(0, 0.050, sz * (hz - 0.55));
    g.add(seam);
  }
  for (const sx of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.020, ewTrimD), accentMat);
    seam.position.set(sx * (hx - 0.55), 0.050, 0);
    g.add(seam);
  }

  const portalSideZ = entry.lz > 0 ? -1 : 1;
  const portalZ = portalSideZ * hz;

  // Meta Court signature Porcelain Ceramic White & Anodized Cobalt floor framing inlays (zero coplanar overlap)
  if (isMetaTheme) {
    const metaPorcelain = getMetaPorcelainWhiteMat(textures);
    const metaCobalt = getMetaCobaltAnodizedMat(textures);
    for (const sz of [-1, 1] as const) {
      const pTrim = new THREE.Mesh(new THREE.BoxGeometry(nsTrimW - 0.56, 0.018, 0.18), metaPorcelain);
      pTrim.position.set(0, 0.049, sz * (hz - 0.85));
      g.add(pTrim);
    }
    for (const sx of [-1, 1] as const) {
      const pTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, ewTrimD - 0.92), metaPorcelain);
      pTrim.position.set(sx * (hx - 0.85), 0.049, 0);
      g.add(pTrim);
    }
    // Inner octagonal sanctuary porcelain-white + cobalt ring framing the central monument dais
    const sanctRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.048, 8, 8), metaPorcelain);
    sanctRing.rotation.x = Math.PI / 2;
    sanctRing.position.y = 0.046;
    const sanctCobaltRing = new THREE.Mesh(new THREE.TorusGeometry(3.04, 0.026, 8, 8), metaCobalt);
    sanctCobaltRing.rotation.x = Math.PI / 2;
    sanctCobaltRing.position.y = 0.046;
    // Non-overlapping side-by-side porcelain border curbs, dark basalt flank lanes & cobalt center runner
    for (const sx of [-1, 1] as const) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.018, 4.4), metaPorcelain);
      curb.position.set(sx * 1.03, 0.049, portalSideZ * 5.2);
      curb.receiveShadow = true;
      const lane = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.018, 4.4), darkBasalt);
      lane.position.set(sx * 0.465, 0.049, portalSideZ * 5.2);
      lane.receiveShadow = true;
      g.add(curb, lane);
    }
    const walkwayBlue = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 4.4), metaCobalt);
    walkwayBlue.position.set(0, 0.051, portalSideZ * 5.2);
    g.add(sanctRing, sanctCobaltRing, walkwayBlue);
  }

  // Locvel Court signature Ocean-Teal, Glacier-Titanium & Warm-Amber Privacy Sanctuary floor inlays
  if (isLocvelTheme) {
    const locvelTeal = getLocvelOceanTealMat(textures);
    const locvelAmber = getLocvelAmberVeinMat(textures);
    for (const sz of [-1, 1] as const) {
      const tTrim = new THREE.Mesh(new THREE.BoxGeometry(nsTrimW - 0.62, 0.018, 0.16), locvelTeal);
      tTrim.position.set(0, 0.049, sz * (hz - 0.88));
      g.add(tTrim);
    }
    for (const sx of [-1, 1] as const) {
      const tTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, ewTrimD - 0.98), locvelTeal);
      tTrim.position.set(sx * (hx - 0.88), 0.049, 0);
      g.add(tTrim);
    }
    // Dodecagonal outer court sanctuary rings framing the 4.35m Locvel Citadel Plinth cleanly
    const sanctTiRing = new THREE.Mesh(new THREE.TorusGeometry(4.68, 0.044, 8, 12), cleanBrass);
    sanctTiRing.rotation.x = Math.PI / 2;
    sanctTiRing.position.y = 0.046;
    const sanctTealRing = new THREE.Mesh(new THREE.TorusGeometry(4.94, 0.028, 8, 12), locvelTeal);
    sanctTealRing.rotation.x = Math.PI / 2;
    sanctTealRing.position.y = 0.046;
    // Ceremonial vault runner leading from North portal (z = -hz) cleanly up to sanctuary rings
    const runnerZ = portalSideZ * 7.45;
    const runnerLen = 4.6;
    for (const sx of [-1, 1] as const) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, runnerLen), cleanBrass);
      curb.position.set(sx * 1.12, 0.049, runnerZ);
      curb.receiveShadow = true;
      const tealLane = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.018, runnerLen), locvelTeal);
      tealLane.position.set(sx * 0.56, 0.049, runnerZ);
      tealLane.receiveShadow = true;
      g.add(curb, tealLane);
    }
    const amberVeinRunner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, runnerLen), locvelAmber);
    amberVeinRunner.position.set(0, 0.052, runnerZ);
    g.add(sanctTiRing, sanctTealRing, amberVeinRunner);
  }

  // 2. Four Corner L-Shaped Paneled Granite, Satin-Brass & Glowing-Frieze Parapet Walls
  const armLenX = hx - doorHalfX;
  const armMidX = (doorHalfX + hx) * 0.5;
  const armLenZ = hz - doorHalfZ;
  const armMidZ = (doorHalfZ + hz) * 0.5;
  const wallH = isHero ? 0.88 : 0.72;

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

    // Porcelain-White or Ocean-Teal architectural trim reveal directly below the titanium coping
    if (isMetaTheme) {
      const porcelainFrieze = new THREE.Mesh(
        new THREE.BoxGeometry(len + 0.12, 0.036, 0.42),
        getMetaPorcelainWhiteMat(textures),
      );
      porcelainFrieze.position.y = wallH - 0.025;
      run.add(porcelainFrieze);
    } else if (isLocvelTheme) {
      const tealFrieze = new THREE.Mesh(
        new THREE.BoxGeometry(len + 0.12, 0.038, 0.42),
        getLocvelOceanTealMat(textures),
      );
      tealFrieze.position.y = wallH - 0.025;
      run.add(tealFrieze);
    }

    // 2-tier stepped chamfered coping cap in clean satin brass / brushed titanium
    const lowerCap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.22, 0.055, 0.46), cleanBrass);
    lowerCap.position.y = wallH + 0.028;
    const upperCap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.16, 0.045, 0.40), darkBasalt);
    upperCap.position.y = wallH + 0.078;
    run.add(plinth, body, dado, lowerCap, upperCap);

    // Rhythmic vertical architectural pilasters dividing wall into recessed bays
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
      const cornerLantern = buildCagedCrystalLantern(
        textures,
        mats,
        accentMat,
        1.05,
        true,
        undefined,
        themeMetalOverride,
        themeDarkOverride,
        isMetaTheme || isLocvelTheme,
      );
      cornerLantern.position.set(sx * hx, wallH + 0.568, sz * hz);
      g.add(pierFoot, cornerPier, cornerFrieze, cornerCap, cornerLantern);

      // Doorway jamb bollards (skip on front portal side where full Portal Obelisk/Arch post anchors cleanly)
      const isFrontPortalCorner = sz === portalSideZ;
      if (!isFrontPortalCorner) {
        const jambFoot = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 0.66), darkBasalt);
        jambFoot.position.set(sx * doorHalfX, 0.11, sz * hz);
        const jambBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, wallH + 0.16, 0.54), darkBasalt);
        jambBody.position.set(sx * doorHalfX, 0.20 + (wallH + 0.16) * 0.5, sz * hz);
        const jambCap = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.08, 0.60), cleanBrass);
        jambCap.position.set(sx * doorHalfX, wallH + 0.38, sz * hz);
        const jambLantern = buildCagedCrystalLantern(
          textures,
          mats,
          accentMat,
          0.78,
          true,
          undefined,
          themeMetalOverride,
          themeDarkOverride,
          isMetaTheme || isLocvelTheme,
        );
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
      const obelisk = buildPortalLanternObelisk(
        textures,
        mats,
        accentMat,
        obeliskH,
        themeMetalOverride,
        themeDarkOverride,
        isLocvelTheme,
      );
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

    if (isLocvelTheme) {
      const amberThreshold = new THREE.Mesh(
        new THREE.BoxGeometry(doorHalfX * 1.15, 0.026, 0.10),
        getLocvelAmberVeinMat(textures),
      );
      amberThreshold.position.set(0, 0.056, portalZ);
      g.add(amberThreshold);
    }
  } else {
    const archH = 3.75;
    const spanW = doorHalfX * 2;

    for (const sx of [-1, 1] as const) {
      const obelisk = buildPortalLanternObelisk(
        textures,
        mats,
        accentMat,
        archH,
        themeMetalOverride,
        themeDarkOverride,
        isMetaTheme,
      );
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
      isMetaTheme ? getMetaCobaltAnodizedMat(textures) : accentMat,
    );
    headerTrim.position.set(0, archH + 0.24, portalZ);
    g.add(headerBeam, headerTrim);

    if (isMetaTheme) {
      const headerPorcelain = new THREE.Mesh(
        new THREE.BoxGeometry(spanW + 0.56, 0.045, 0.45),
        getMetaPorcelainWhiteMat(textures),
      );
      headerPorcelain.position.set(0, archH - 0.02, portalZ);
      const portalThreshold = new THREE.Mesh(
        new THREE.BoxGeometry(spanW - 0.5, 0.018, 0.26),
        getMetaPorcelainWhiteMat(textures),
      );
      portalThreshold.position.set(0, 0.050, portalZ);
      g.add(headerPorcelain, portalThreshold);
    }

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
 * - 2 Dedicated Joined-Org Corner Hero Sanctuary Wings (`code-charity`, `locvel`)
 * - 18 Individual Upstream Organization Courts + Arch Gateways + Interactive Fingerprint Stone Pillars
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

  for (const entry of OPEN_SOURCE_MONUMENTS) {
    if (entry.kind !== 'org-stele') continue;
    const built = buildRadialOrgSculptureMonument(textures, mats, entry);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  return { group, animatedNodes, hitTargets };
}
