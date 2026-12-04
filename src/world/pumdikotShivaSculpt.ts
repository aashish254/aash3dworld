import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { getCachedMaterial, getCachedTexture, mergeStaticMeshesByMaterial } from './meshOptimization';
import { PumdikotPbrMaterials } from './pumdikotTextures';

export interface PumdikotShivaSculptBuild {
  group: THREE.Group;
  animatedNodes: THREE.Object3D[];
}

// ---------------------------------------------------------------------------
// 1. DETERMINISTIC PROCEDURAL TEXTURES & GEOMETRY UTILITIES
// ---------------------------------------------------------------------------

function hash2d(x: number, y: number, seed = 41): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function fallbackTexture(colorSpace: THREE.ColorSpace = THREE.NoColorSpace): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture({ width: 64, height: 64 } as unknown as HTMLCanvasElement);
  tex.colorSpace = colorSpace;
  return tex;
}

function heightCanvasToNormalCanvas(src: HTMLCanvasElement, strength = 1.6): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sCtx = src.getContext('2d')!;
  const srcData = sCtx.getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const oCtx = out.getContext('2d')!;
  const outImg = oCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  return out;
}

/**
 * Guarantees every BufferGeometry has valid `uv` and `color` attributes so
 * `vertexColors: true` NEVER reads (0,0,0) black on uncolored primitives.
 */
function ensureVertexColor<T extends THREE.BufferGeometry>(
  geo: T,
  r = 1.0,
  g = 1.0,
  b = 1.0,
): T {
  const pos = geo.getAttribute('position');
  if (!pos) return geo;
  if (!geo.getAttribute('uv')) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  }
  if (!geo.getAttribute('color')) {
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      col[i * 3] = r;
      col[i * 3 + 1] = g;
      col[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return geo;
}

/**
 * Luminous pale glacial powder-sky-blue skin texture matching the real Pokhara
 * Pumdikot Mahadev statue (`image_250823dd.png`), with subtle alabaster highlights
 * and stone-plaster Vibhuti mottling.
 */
function buildShivaBodySkinTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-shiva-skin-v5-map', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#cfe9f8');
    g.addColorStop(0.45, '#b6dcf2');
    g.addColorStop(0.85, '#99c9e6');
    g.addColorStop(1.0, '#7eb4d8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 280; i++) {
      const cx = hash2d(i, 7, 17) * 512;
      const cy = hash2d(i, 13, 29) * 512;
      const rad = 18 + hash2d(i, 19, 31) * 48;
      const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      if (i % 2 === 0) {
        rg.addColorStop(0, 'rgba(240, 250, 255, 0.22)');
      } else {
        rg.addColorStop(0, 'rgba(92, 148, 192, 0.10)');
      }
      rg.addColorStop(1, 'rgba(182, 220, 242, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-shiva-skin-v5-normal', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const sx = hash2d(i, 3, 53) * 256;
      const sy = hash2d(i, 11, 59) * 256;
      const v = 124 + Math.round(hash2d(i, 17, 61) * 8);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 0.30));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  });

  return { map, normal };
}

/**
 * Maps azimuth `theta` in [-PI, PI] to UV `u` in [0, 1] giving 2.4x pixel density
 * across the front face (`|theta| <= PI/2` occupies `u` in [0.16, 0.84]).
 */
function faceThetaToU(theta: number): number {
  const halfPi = Math.PI * 0.5;
  if (Math.abs(theta) <= halfPi) {
    return 0.5 + (theta / halfPi) * 0.34;
  }
  if (theta > halfPi) {
    return 0.84 + ((theta - halfPi) / halfPi) * 0.16;
  }
  return 0.16 - ((-halfPi - theta) / halfPi) * 0.16;
}

/**
 * High-Resolution Portrait-Aligned 1024x1024 Shiva Face Texture matching `image_250823dd.png`:
 * pale luminous alabaster-sky-blue skin, calm lotus-shaped kohl-lined eyes, crisp arched
 * eyebrows, fine straight nose, composed rose-plum lips, arched hairline, Tripundra & Trinetra.
 */
function buildShivaFaceTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-shiva-face-v5-map', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const W = 1024;
    const H = 1024;

    const xAt = (theta: number) => faceThetaToU(theta) * W;
    const yAt = (v: number) => H * (1 - v);

    // Pale luminous glacial-alabaster skin base
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0.0, '#231d19');
    bg.addColorStop(0.24, '#29211c');
    bg.addColorStop(0.28, '#c5e2f5');
    bg.addColorStop(0.55, '#d5ecfa');
    bg.addColorStop(0.84, '#b8dcf1');
    bg.addColorStop(1.0, '#7eb4d8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Bright alabaster-white facial plane highlight across forehead, cheeks, nose & chin
    const faceGlow = ctx.createRadialGradient(xAt(0), yAt(0.45), 35, xAt(0), yAt(0.45), 240);
    faceGlow.addColorStop(0, 'rgba(244, 250, 255, 0.72)');
    faceGlow.addColorStop(0.65, 'rgba(218, 240, 253, 0.35)');
    faceGlow.addColorStop(1, 'rgba(184, 220, 241, 0)');
    ctx.fillStyle = faceGlow;
    ctx.fillRect(xAt(-0.85), yAt(0.75), xAt(0.85) - xAt(-0.85), H * 0.62);

    // Gentle orbital socket shading & temple contour
    for (const sx of [-1, 1]) {
      const orb = ctx.createRadialGradient(xAt(sx * 0.255), yAt(0.506), 8, xAt(sx * 0.255), yAt(0.506), 54);
      orb.addColorStop(0, 'rgba(42, 76, 112, 0.26)');
      orb.addColorStop(1, 'rgba(184, 220, 241, 0)');
      ctx.fillStyle = orb;
      ctx.fillRect(xAt(sx * 0.255) - 62, yAt(0.506) - 62, 124, 124);

      const cheekHi = ctx.createRadialGradient(xAt(sx * 0.38), yAt(0.40), 10, xAt(sx * 0.38), yAt(0.40), 68);
      cheekHi.addColorStop(0, 'rgba(248, 252, 255, 0.44)');
      cheekHi.addColorStop(1, 'rgba(213, 236, 250, 0)');
      ctx.fillStyle = cheekHi;
      ctx.fillRect(xAt(sx * 0.38) - 75, yAt(0.40) - 75, 150, 150);
    }

    // Refined straight nasal bridge highlight & clean nostril wings
    const noseHi = ctx.createLinearGradient(xAt(0), yAt(0.57), xAt(0), yAt(0.35));
    noseHi.addColorStop(0, 'rgba(242, 250, 255, 0.42)');
    noseHi.addColorStop(1, 'rgba(255, 255, 255, 0.62)');
    ctx.fillStyle = noseHi;
    ctx.beginPath();
    ctx.ellipse(xAt(0), yAt(0.455), 14, 88, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const sx of [-1, 1]) {
      ctx.fillStyle = 'rgba(34, 64, 96, 0.32)';
      ctx.beginPath();
      ctx.ellipse(xAt(sx * 0.105), yAt(0.362), 12, 9, sx * 0.30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(18, 28, 42, 0.80)';
      ctx.beginPath();
      ctx.ellipse(xAt(sx * 0.068), yAt(0.352), 9.5, 5.2, sx * 0.20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth temple-arching widow's peak hairline matching image_250823dd.png
    ctx.fillStyle = '#221c18';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, yAt(0.44));
    ctx.bezierCurveTo(xAt(1.06), yAt(0.50), xAt(0.84), yAt(0.68), xAt(0.62), yAt(0.735));
    ctx.quadraticCurveTo(xAt(0.28), yAt(0.768), xAt(0.0), yAt(0.752));
    ctx.quadraticCurveTo(xAt(-0.28), yAt(0.768), xAt(-0.62), yAt(0.735));
    ctx.bezierCurveTo(xAt(-0.84), yAt(0.68), xAt(-1.06), yAt(0.50), 0, yAt(0.44));
    ctx.closePath();
    ctx.fill();

    // Soft sculpted hair-lock strokes along hairline
    ctx.strokeStyle = '#3b302a';
    ctx.lineWidth = 2.4;
    for (let i = -52; i <= 52; i++) {
      const th = (i / 52) * 0.94;
      const hx = xAt(th);
      const hy = yAt(0.75 - Math.abs(th) * 0.065);
      ctx.beginPath();
      ctx.moveTo(hx, hy - 42);
      ctx.quadraticCurveTo(hx + Math.sin(i * 1.4) * 6, hy - 14, hx, hy + 4);
      ctx.stroke();
    }

    // Tripundra (3 horizontal white Vibhuti lines with crisp dark contrast)
    const fyBase = yAt(0.672);
    for (let t = 0; t < 3; t++) {
      const yy = fyBase + (t - 1) * 14;
      ctx.strokeStyle = 'rgba(28, 44, 68, 0.55)';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xAt(-0.34), yy + 3);
      ctx.quadraticCurveTo(xAt(0), yy - 2.5, xAt(0.34), yy + 3);
      ctx.stroke();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(xAt(-0.34), yy + 1.8);
      ctx.quadraticCurveTo(xAt(0), yy - 3.7, xAt(0.34), yy + 1.8);
      ctx.stroke();
    }

    // Crisp Vertical Almond Trinetra (Third Eye) centered right inside Tripundra
    const ty = fyBase;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(xAt(0), ty, 11, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.ellipse(xAt(0), ty, 6.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(xAt(0), ty, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Large Calm Kohl-Outlined Eyes & Crisp Arched Brows (image_250823dd.png)
    for (const sx of [-1, 1]) {
      const ex = xAt(sx * 0.255);
      const ey = yAt(0.506);

      // Bold cleanly arched dark eyebrow (thicker near nose bridge, tapering gracefully)
      ctx.strokeStyle = '#14151a';
      ctx.lineWidth = 10.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xAt(sx * 0.085), yAt(0.562));
      ctx.quadraticCurveTo(xAt(sx * 0.265), yAt(0.598), xAt(sx * 0.455), yAt(0.548));
      ctx.stroke();

      // Luminous off-white sclera in calm lotus-almond contour
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(ex - 40, ey + 2);
      ctx.bezierCurveTo(ex - 16, ey - 19, ex + 16, ey - 19, ex + 40, ey + 2);
      ctx.bezierCurveTo(ex + 16, ey + 16, ex - 16, ey + 16, ex - 40, ey + 2);
      ctx.closePath();
      ctx.fill();

      // Large dark iris & crisp catchlight clipped inside eye
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#1e1612';
      ctx.beginPath();
      ctx.arc(ex, ey - 1, 17.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#07080b';
      ctx.beginPath();
      ctx.arc(ex, ey - 1, 9.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath();
      ctx.arc(ex - 5.2, ey - 5.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp kohl upper lash rim + lid fold + delicate lower rim
      ctx.strokeStyle = '#0d0f14';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(ex - 42, ey + 2);
      ctx.bezierCurveTo(ex - 16, ey - 20, ex + 16, ey - 20, ex + 42, ey + 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(20, 32, 50, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex - 36, ey - 8);
      ctx.bezierCurveTo(ex - 15, ey - 30, ex + 15, ey - 30, ex + 36, ey - 8);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(18, 28, 44, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ex - 38, ey + 3);
      ctx.bezierCurveTo(ex - 16, ey + 16, ex + 16, ey + 16, ex + 38, ey + 3);
      ctx.stroke();
    }

    // Serene Composed Lips (deep rose-plum tint matching image_250823dd.png)
    const lx = xAt(0);
    const ly = yAt(0.268);
    ctx.fillStyle = '#6f292e';
    ctx.beginPath();
    ctx.moveTo(lx - 48, ly);
    ctx.bezierCurveTo(lx - 24, ly - 13, lx - 9, ly - 14, lx, ly - 8);
    ctx.bezierCurveTo(lx + 9, ly - 14, lx + 24, ly - 13, lx + 48, ly);
    ctx.bezierCurveTo(lx + 22, ly + 20, lx - 22, ly + 20, lx - 48, ly);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2d0f13';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(lx - 46, ly);
    ctx.quadraticCurveTo(lx, ly + 3.5, lx + 46, ly);
    ctx.stroke();

    ctx.fillStyle = 'rgba(242, 198, 200, 0.32)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 9, 20, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft chin cleft hollow shadow
    const chinShade = ctx.createRadialGradient(lx, yAt(0.218), 4, lx, yAt(0.218), 30);
    chinShade.addColorStop(0, 'rgba(38, 72, 108, 0.28)');
    chinShade.addColorStop(1, 'rgba(184, 220, 241, 0)');
    ctx.fillStyle = chinShade;
    ctx.fillRect(lx - 34, yAt(0.218) - 34, 68, 68);

    // Subtle throat shading
    const throatGrad = ctx.createRadialGradient(lx, yAt(0.06), 14, lx, yAt(0.06), 145);
    throatGrad.addColorStop(0, 'rgba(42, 82, 128, 0.35)');
    throatGrad.addColorStop(1, 'rgba(126, 180, 216, 0)');
    ctx.fillStyle = throatGrad;
    ctx.fillRect(0, yAt(0.18), W, H * 0.18);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * Luminous pale alabaster-cream Abhaya palm texture blending smoothly into glacial blue rim,
 * subtle palm lines, and crisp golden-saffron calligraphic ॐ matching `image_250823dd.png`.
 */
function buildOmPalmTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-om-palm-v5-map', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    ctx.fillStyle = '#f2ece2';
    ctx.fillRect(0, 0, 512, 512);

    const vignette = ctx.createRadialGradient(256, 256, 75, 256, 256, 265);
    vignette.addColorStop(0, 'rgba(255, 252, 246, 0.72)');
    vignette.addColorStop(0.68, 'rgba(232, 224, 214, 0.30)');
    vignette.addColorStop(1, 'rgba(186, 222, 244, 0.88)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(148, 126, 108, 0.28)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(118, 202);
    ctx.quadraticCurveTo(240, 214, 386, 256);
    ctx.moveTo(132, 274);
    ctx.quadraticCurveTo(255, 286, 365, 338);
    ctx.moveTo(222, 412);
    ctx.quadraticCurveTo(258, 305, 336, 216);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 196px Georgia, serif';
    ctx.strokeStyle = 'rgba(180, 105, 14, 0.75)';
    ctx.lineWidth = 8;
    ctx.strokeText('ॐ', 256, 266);
    ctx.fillStyle = '#d98c16';
    ctx.fillText('ॐ', 256, 266);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * Rich Sculpted Golden-Ochre, Ivory-Cream & Dark-Umber Carved Fur Pelt Texture
 * matching `image_250823dd.png`: deeply carved directional golden/ivory fur strands
 * with soft recessed umber fur valleys along UV `V` (never zebra stripes!).
 */
function buildTigerFurTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-tiger-fur-v5-map', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0.0, '#b5802b');
    grad.addColorStop(0.5, '#c8963c');
    grad.addColorStop(1.0, '#9e6d20');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Sunlit ivory-cream fur patches (matching the pale fur highlights in image_250823dd.png)
    for (let i = 0; i < 80; i++) {
      const cx = hash2d(i, 3, 71) * 512;
      const cy = hash2d(i, 9, 73) * 512;
      const rad = 18 + hash2d(i, 15, 79) * 38;
      const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      rg.addColorStop(0, 'rgba(246, 234, 200, 0.42)');
      rg.addColorStop(1, 'rgba(200, 150, 60, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // Feathered organic umber tiger markings (subtle broken shading, NOT horizontal zebra tape)
    for (let s = 0; s < 16; s++) {
      const sx = hash2d(s, 1, 223) * 460;
      const sy = hash2d(s, 2, 227) * 512;
      const len = 65 + hash2d(s, 3, 229) * 120;
      const thick = 7 + hash2d(s, 4, 233) * 9;
      const rg = ctx.createLinearGradient(sx, sy, sx + len, sy + 18);
      rg.addColorStop(0, 'rgba(42, 26, 14, 0)');
      rg.addColorStop(0.25, 'rgba(44, 26, 12, 0.52)');
      rg.addColorStop(0.75, 'rgba(44, 26, 12, 0.52)');
      rg.addColorStop(1, 'rgba(42, 26, 14, 0)');
      ctx.strokeStyle = rg;
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + len * 0.5, sy + (hash2d(s, 5) - 0.5) * 20, sx + len, sy + 10);
      ctx.stroke();
    }

    // Dense directional carved ivory-gold & dark-umber fur locks along drape flow
    for (let i = 0; i < 8000; i++) {
      const fx = hash2d(i, 1, 83) * 512;
      const fy = hash2d(i, 2, 89) * 512;
      const mode = i % 5;
      if (mode === 0 || mode === 1) {
        ctx.strokeStyle = 'rgba(252, 244, 218, 0.42)';
        ctx.lineWidth = 1.6;
      } else if (mode === 2) {
        ctx.strokeStyle = 'rgba(220, 168, 72, 0.34)';
        ctx.lineWidth = 1.5;
      } else {
        ctx.strokeStyle = 'rgba(44, 26, 10, 0.32)';
        ctx.lineWidth = 1.25;
      }
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + (hash2d(i, 5) - 0.5) * 3.5, fy + 16 + hash2d(i, 6) * 18);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-tiger-fur-v5-normal', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const fx = hash2d(i, 4, 97) * 256;
      const fy = hash2d(i, 8, 101) * 256;
      const v = 72 + Math.round(hash2d(i, 12, 103) * 116);
      hCtx.strokeStyle = `rgb(${v},${v},${v})`;
      hCtx.lineWidth = 1.8;
      hCtx.beginPath();
      hCtx.moveTo(fx, fy);
      hCtx.lineTo(fx, fy + 16);
      hCtx.stroke();
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.4));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  });

  return { map, normal };
}

function buildJataHairTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-jata-hair-v5-map', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    ctx.fillStyle = '#2c231e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      const x = (i / 520) * 512;
      const lum = 30 + Math.round(hash2d(i, 1, 113) * 42);
      ctx.strokeStyle = `rgb(${lum + 12}, ${lum + 4}, ${lum - 2})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= 512; y += 32) {
        ctx.lineTo(x + Math.sin(y * 0.045 + i * 0.25) * 4.5, y);
      }
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-jata-hair-v5-normal', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      const x = (i / 180) * 256;
      const v = 78 + Math.round(Math.sin(i * 0.65) * 55 + 55);
      hCtx.strokeStyle = `rgb(${v},${v},${v})`;
      hCtx.lineWidth = 2;
      hCtx.beginPath();
      hCtx.moveTo(x, 0);
      hCtx.lineTo(x, 256);
      hCtx.stroke();
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.2));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  });

  return { map, normal };
}

function buildVasukiCobraTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-vasuki-v5-map', () => {
    const made = makeCanvas(256, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    ctx.fillStyle = '#332d27';
    ctx.fillRect(0, 0, 256, 512);

    const belly = ctx.createLinearGradient(0, 0, 256, 0);
    belly.addColorStop(0.0, '#2c2622');
    belly.addColorStop(0.35, '#42382f');
    belly.addColorStop(0.5, '#cbb082');
    belly.addColorStop(0.65, '#42382f');
    belly.addColorStop(1.0, '#2c2622');
    ctx.fillStyle = belly;
    ctx.fillRect(0, 0, 256, 512);

    for (let y = 0; y < 512; y += 10) {
      ctx.fillStyle = 'rgba(20, 16, 14, 0.36)';
      ctx.fillRect(75, y, 106, 2.5);
    }
    for (let y = 0; y < 512; y += 12) {
      for (let x = 0; x < 256; x += 14) {
        if (x > 82 && x < 174) continue;
        ctx.strokeStyle = 'rgba(18, 16, 14, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x + 7, y);
        ctx.lineTo(x + 14, y + 6);
        ctx.lineTo(x + 7, y + 12);
        ctx.closePath();
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 5);
    return tex;
  });

  const normal = getCachedTexture('pumdikot-vasuki-v5-normal', () => {
    const made = makeCanvas(128, 256);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    hCtx.fillStyle = '#888888';
    hCtx.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 8) {
      hCtx.fillStyle = '#505050';
      hCtx.fillRect(0, y, 128, 2);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 1.5));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 5);
    return tex;
  });

  return { map, normal };
}

function buildRockPlinthTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-rock-plinth-v5-map', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    ctx.fillStyle = '#75776c';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 280; i++) {
      const rx = hash2d(i, 3, 137) * 512;
      const ry = hash2d(i, 7, 139) * 512;
      const rad = 18 + hash2d(i, 11, 149) * 58;
      const rg = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
      if (i % 4 === 0) {
        rg.addColorStop(0, 'rgba(92, 108, 72, 0.34)');
      } else if (i % 2 === 0) {
        rg.addColorStop(0, 'rgba(158, 152, 140, 0.28)');
      } else {
        rg.addColorStop(0, 'rgba(54, 56, 52, 0.30)');
      }
      rg.addColorStop(1, 'rgba(117, 119, 108, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-rock-plinth-v5-normal', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const rx = hash2d(i, 5, 163) * 256;
      const ry = hash2d(i, 9, 167) * 256;
      const rad = 8 + hash2d(i, 13, 173) * 24;
      const v = i % 2 === 0 ? 158 : 96;
      const rg = hCtx.createRadialGradient(rx, ry, 1, rx, ry, rad);
      rg.addColorStop(0, `rgba(${v},${v},${v},0.45)`);
      rg.addColorStop(1, 'rgba(128,128,128,0)');
      hCtx.fillStyle = rg;
      hCtx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.4));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  });

  return { map, normal };
}

function buildCobraHoodTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-cobra-hood-v5-map', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    ctx.fillStyle = '#d4bd94';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#2a221c';
    ctx.lineWidth = 28;
    ctx.strokeRect(8, 8, 240, 240);

    for (let y = 24; y < 240; y += 16) {
      ctx.strokeStyle = 'rgba(65, 45, 25, 0.58)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(26, y);
      ctx.quadraticCurveTo(128, y + 6, 230, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#1f1916';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(92, 86, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(164, 86, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(109, 92);
    ctx.quadraticCurveTo(128, 108, 147, 92);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

// ---------------------------------------------------------------------------
// 2. TWIST-FREE PARALLEL TRANSPORT SPLINE LIMB & LOFT GEOMETRY BUILDERS
// ---------------------------------------------------------------------------

interface ParallelFrame {
  tangents: THREE.Vector3[];
  normals: THREE.Vector3[];
  binormals: THREE.Vector3[];
}

function computeParallelTransportFrames(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  initialRef = new THREE.Vector3(0, 0, 1),
): ParallelFrame {
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i++) {
    tangents.push(curve.getTangentAt(i / segments).normalize());
  }

  const n0 = initialRef.clone();
  if (Math.abs(n0.dot(tangents[0])) > 0.92) {
    n0.set(1, 0, 0);
  }
  n0.addScaledVector(tangents[0], -n0.dot(tangents[0])).normalize();
  normals.push(n0);
  binormals.push(new THREE.Vector3().crossVectors(tangents[0], n0).normalize());

  const q = new THREE.Quaternion();
  for (let i = 1; i <= segments; i++) {
    const prevT = tangents[i - 1];
    const currT = tangents[i];
    q.setFromUnitVectors(prevT, currT);
    const currN = normals[i - 1].clone().applyQuaternion(q);
    currN.addScaledVector(currT, -currT.dot(currN)).normalize();
    normals.push(currN);
    binormals.push(new THREE.Vector3().crossVectors(currT, currN).normalize());
  }

  return { tangents, normals, binormals };
}

function buildSculptedSplineLimb(
  pts: Array<[number, number, number]>,
  radiusFn: (t: number, theta: number) => { rx: number; rz: number; shade?: number },
  tubularSegs = 28,
  radialSegs = 18,
  capEnds = true,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const frames = computeParallelTransportFrames(curve, tubularSegs);

  const cols = radialSegs + 1;
  const rows = tubularSegs + 1;
  const ringVerts = rows * cols;
  const totalVerts = ringVerts + (capEnds ? 2 : 0);

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const { rx, rz, shade } = radiusFn(t, theta);
      const cx = Math.cos(theta) * rx;
      const cz = Math.sin(theta) * rz;

      const idx = i * cols + j;
      positions[idx * 3] = pt.x + cx * N.x + cz * B.x;
      positions[idx * 3 + 1] = pt.y + cx * N.y + cz * B.y;
      positions[idx * 3 + 2] = pt.z + cx * N.z + cz * B.z;

      const sVal = shade ?? 1.0;
      colors[idx * 3] = sVal;
      colors[idx * 3 + 1] = sVal;
      colors[idx * 3 + 2] = sVal;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = t;
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnds) {
    const botIdx = ringVerts;
    const topIdx = ringVerts + 1;
    const p0 = curve.getPointAt(0);
    const p1 = curve.getPointAt(1);
    positions[botIdx * 3] = p0.x;
    positions[botIdx * 3 + 1] = p0.y;
    positions[botIdx * 3 + 2] = p0.z;
    positions[topIdx * 3] = p1.x;
    positions[topIdx * 3 + 1] = p1.y;
    positions[topIdx * 3 + 2] = p1.z;
    for (const ci of [botIdx, topIdx]) {
      colors[ci * 3] = 1;
      colors[ci * 3 + 1] = 1;
      colors[ci * 3 + 2] = 1;
    }
    uvs[botIdx * 2] = 0.5;
    uvs[botIdx * 2 + 1] = 0;
    uvs[topIdx * 2] = 0.5;
    uvs[topIdx * 2 + 1] = 1;

    for (let j = 0; j < radialSegs; j++) {
      indices.push(botIdx, j + 1, j);
      const tr = tubularSegs * cols;
      indices.push(topIdx, tr + j, tr + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  for (let i = 0; i <= tubularSegs; i++) {
    const i0 = i * cols;
    const i1 = i * cols + radialSegs;
    n0.fromBufferAttribute(norm, i0);
    n1.fromBufferAttribute(norm, i1);
    n0.add(n1).normalize();
    norm.setXYZ(i0, n0.x, n0.y, n0.z);
    norm.setXYZ(i1, n0.x, n0.y, n0.z);
  }
  norm.needsUpdate = true;

  return geo;
}

function createPlainLimb(
  pts: Array<[number, number, number]>,
  rStart: number,
  rEnd: number,
  mat: THREE.Material,
  tubularSegs = 16,
  radialSegs = 12,
  midBulge = 0,
): THREE.Mesh {
  const geo = buildSculptedSplineLimb(
    pts,
    (t) => {
      const r = THREE.MathUtils.lerp(rStart, rEnd, t) + midBulge * Math.sin(t * Math.PI);
      return { rx: r, rz: r, shade: 1.0 };
    },
    tubularSegs,
    radialSegs,
    true,
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

interface LoftCrossSection {
  center: [number, number, number];
  rx: number;
  rz: number;
  modulate?: (theta: number) => { dx: number; dy: number; dz: number; shade: number };
}

function buildAnatomicalLoft(
  sections: LoftCrossSection[],
  radialSegs: number,
  capEnds = true,
): THREE.BufferGeometry {
  const numRings = sections.length;
  const cols = radialSegs + 1;
  const ringVertCount = numRings * cols;
  const capCount = capEnds ? 2 : 0;
  const totalVerts = ringVertCount + capCount;

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  for (let r = 0; r < numRings; r++) {
    const sec = sections[r];
    const v = r / Math.max(1, numRings - 1);

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const theta = (u - 0.5) * Math.PI * 2;
      let lx = Math.sin(theta) * sec.rx;
      let lz = Math.cos(theta) * sec.rz;
      let ly = 0;
      let shade = 1.0;

      if (sec.modulate) {
        const m = sec.modulate(theta);
        lx += m.dx;
        ly += m.dy;
        lz += m.dz;
        shade = m.shade;
      }

      const idx = r * cols + s;
      positions[idx * 3] = sec.center[0] + lx;
      positions[idx * 3 + 1] = sec.center[1] + ly;
      positions[idx * 3 + 2] = sec.center[2] + lz;

      colors[idx * 3] = shade;
      colors[idx * 3 + 1] = shade;
      colors[idx * 3 + 2] = shade;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let r = 0; r < numRings - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * cols + s;
      const b = (r + 1) * cols + s;
      const c = (r + 1) * cols + (s + 1);
      const d = r * cols + (s + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  if (capEnds) {
    const botIdx = ringVertCount;
    const topIdx = ringVertCount + 1;
    const s0 = sections[0];
    const sN = sections[numRings - 1];
    positions[botIdx * 3] = s0.center[0];
    positions[botIdx * 3 + 1] = s0.center[1];
    positions[botIdx * 3 + 2] = s0.center[2];
    positions[topIdx * 3] = sN.center[0];
    positions[topIdx * 3 + 1] = sN.center[1];
    positions[topIdx * 3 + 2] = sN.center[2];
    for (const ci of [botIdx, topIdx]) {
      colors[ci * 3] = 1;
      colors[ci * 3 + 1] = 1;
      colors[ci * 3 + 2] = 1;
    }
    uvs[botIdx * 2] = 0.5;
    uvs[botIdx * 2 + 1] = 0;
    uvs[topIdx * 2] = 0.5;
    uvs[topIdx * 2 + 1] = 1;

    for (let s = 0; s < radialSegs; s++) {
      indices.push(botIdx, s, s + 1);
      const tr = (numRings - 1) * cols;
      indices.push(topIdx, tr + s + 1, tr + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  for (let r = 0; r < numRings; r++) {
    const i0 = r * cols;
    const i1 = r * cols + radialSegs;
    n0.fromBufferAttribute(norm, i0);
    n1.fromBufferAttribute(norm, i1);
    n0.add(n1).normalize();
    norm.setXYZ(i0, n0.x, n0.y, n0.z);
    norm.setXYZ(i1, n0.x, n0.y, n0.z);
  }
  norm.needsUpdate = true;

  return geo;
}

/**
 * High-Detail Sculpted Himalayan Deity Head/Face Geometry (104x80 grid)
 * matching `image_250823dd.png` classical serene proportions & `faceThetaToU(theta)`.
 */
function buildSculptedShivaHeadGeometry(headBaseY = 9.55): THREE.BufferGeometry {
  const uSegs = 104;
  const vSegs = 80;
  const cols = uSegs + 1;
  const count = (vSegs + 1) * cols;

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];

  const gauss = (x: number, mu: number, sig: number) => {
    const d = (x - mu) / sig;
    return Math.exp(-d * d);
  };

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const phi = v * Math.PI;
    const baseY = headBaseY + 1.26 - Math.cos(phi) * 1.24;

    // Symmetrical classical oval cranium with natural jawline taper (no puffy cheeks)
    let baseRx = Math.sin(phi) * 0.96;
    let baseRz = Math.sin(phi) * 1.04;
    if (v < 0.36) {
      const jawT = v / 0.36;
      const taper = 0.58 + 0.42 * Math.pow(jawT, 0.72);
      baseRx *= taper;
      baseRz *= 0.74 + 0.26 * Math.pow(jawT, 0.74);
    }

    for (let iu = 0; iu <= uSegs; iu++) {
      const theta = (iu / uSegs - 0.5) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let x = sinT * baseRx;
      let y = baseY;
      let z = cosT * baseRz + 0.14;
      let shade = 1.0;

      if (cosT > -0.15) {
        const frontMask = Math.max(0, Math.min(1, (cosT + 0.15) / 0.55));
        const absT = Math.abs(theta);

        // Smooth classical facial planes
        const cheekPlane = gauss(v, 0.42, 0.22) * gauss(absT, 0.10, 0.38) * frontMask;
        z -= cheekPlane * 0.03;

        // Soft rounded chin & mentolabial hollow
        const chinPush = gauss(v, 0.165, 0.052) * gauss(theta, 0, 0.22) * frontMask;
        z += chinPush * 0.105;
        const mentolabial = gauss(v, 0.218, 0.020) * gauss(theta, 0, 0.20) * frontMask;
        z -= mentolabial * 0.032;
        shade -= mentolabial * 0.07;

        // Brow ridge
        const browRidge = gauss(v, 0.575, 0.034) * gauss(theta, 0, 0.46) * frontMask;
        z += browRidge * 0.062;

        // Orbital sockets & serene almond eyeball globes
        const eyeSocket =
          (gauss(theta, 0.255, 0.12) + gauss(theta, -0.255, 0.12)) *
          gauss(v, 0.506, 0.048) *
          frontMask;
        z -= eyeSocket * 0.065;
        shade -= eyeSocket * 0.08;

        const eyeDome =
          (gauss(theta, 0.255, 0.075) + gauss(theta, -0.255, 0.075)) *
          gauss(v, 0.506, 0.024) *
          frontMask;
        z += eyeDome * 0.044;

        // Subtle balanced cheekbones
        const cheekBone =
          (gauss(theta, 0.42, 0.15) + gauss(theta, -0.42, 0.15)) *
          gauss(v, 0.40, 0.07) *
          frontMask;
        z += cheekBone * 0.045;
        x += Math.sign(theta) * cheekBone * 0.025;
        shade += cheekBone * 0.03;

        // Straight refined Himalayan nose bridge + delicate nostrils
        const bridge =
          gauss(theta, 0, 0.068) *
          (v > 0.34 && v < 0.58 ? Math.sin(((v - 0.34) / 0.24) * Math.PI * 0.72 + 0.18) : 0) *
          frontMask;
        const noseTip = gauss(theta, 0, 0.072) * gauss(v, 0.365, 0.028) * frontMask;
        const nostrils =
          (gauss(theta, 0.105, 0.044) + gauss(theta, -0.105, 0.044)) *
          gauss(v, 0.354, 0.020) *
          frontMask;
        z += bridge * 0.150 + noseTip * 0.185 + nostrils * 0.092;
        y -= noseTip * 0.015;
        shade += (bridge * 0.03 + noseTip * 0.04) - nostrils * 0.05;

        // Sculpted full serene lips
        const philtrum = gauss(theta, 0, 0.038) * gauss(v, 0.312, 0.018) * frontMask;
        z -= philtrum * 0.020;
        const upperLip = gauss(theta, 0, 0.15) * gauss(v, 0.282, 0.015) * frontMask;
        const lipPart = gauss(theta, 0, 0.15) * gauss(v, 0.266, 0.008) * frontMask;
        const lowerLip = gauss(theta, 0, 0.13) * gauss(v, 0.248, 0.016) * frontMask;
        z += upperLip * 0.068 + lowerLip * 0.060 - lipPart * 0.030;
        shade -= lipPart * 0.09;

        if (v < 0.22) {
          shade -= (1 - v / 0.22) * 0.11;
        }
      }

      if (v > 0.74 || cosT < -0.22) {
        const backMask = Math.max(0, Math.min(1, (-cosT - 0.18) * 1.4));
        const crownMask = Math.max(0, Math.min(1, (v - 0.74) * 4));
        const hairLift = Math.max(backMask * (v > 0.22 ? 1 : 0), crownMask);
        const wave = Math.sin(theta * 14 + v * 12) * 0.02;
        x += sinT * hairLift * (0.07 + wave);
        z += cosT * hairLift * (0.07 + wave);
        y += crownMask * 0.06;
      }

      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      const s = THREE.MathUtils.clamp(shade, 0.82, 1.05);
      colors[idx * 3] = s;
      colors[idx * 3 + 1] = s;
      colors[idx * 3 + 2] = s;

      uvs[idx * 2] = faceThetaToU(theta);
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = (iv + 1) * cols + iu;
      const c = (iv + 1) * cols + (iu + 1);
      const d = iv * cols + (iu + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  for (let iv = 0; iv <= vSegs; iv++) {
    const i0 = iv * cols;
    const i1 = iv * cols + uSegs;
    n0.fromBufferAttribute(norm, i0);
    n1.fromBufferAttribute(norm, i1);
    n0.add(n1).normalize();
    norm.setXYZ(i0, n0.x, n0.y, n0.z);
    norm.setXYZ(i1, n0.x, n0.y, n0.z);
  }
  norm.needsUpdate = true;

  return geo;
}

// ---------------------------------------------------------------------------
// 3. ROCK PLINTH, CARVED TIGER HEAD, MINI GANESHA, DAMARU & RUDRAKSHA MALAS
// ---------------------------------------------------------------------------

function buildRockyPlinthAndPelt(
  group: THREE.Group,
  rockMat: THREE.Material,
  tigerMat: THREE.Material,
  ivoryMat: THREE.Material,
  damaruWoodMat: THREE.Material,
  damaruHeadMat: THREE.Material,
  brassMat: THREE.Material,
  crimsonMat: THREE.Material,
): void {
  const rSegs = 56;
  const vRings = 14;
  const cols = rSegs + 1;
  const totalVerts = (vRings + 1) * cols + 2;
  const pos = new Float32Array(totalVerts * 3);
  const col = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const idx: number[] = [];

  for (let vr = 0; vr <= vRings; vr++) {
    const t = vr / vRings;
    const baseRx = THREE.MathUtils.lerp(5.32, 4.62, Math.pow(t, 1.35));
    const baseRz = THREE.MathUtils.lerp(3.70, 3.15, Math.pow(t, 1.35));
    const baseY = t * 1.62;

    for (let rs = 0; rs <= rSegs; rs++) {
      const u = rs / rSegs;
      const a = u * Math.PI * 2;
      const crag =
        Math.sin(a * 7 + t * 2.5) * 0.10 +
        Math.cos(a * 13 - t * 3.0) * 0.05 +
        Math.sin(a * 19 + 1.2) * 0.025;
      const edgeScale = 1 + crag * (1 - t * 0.55);
      const ledgeDip = t > 0.15 && t < 0.85 ? Math.sin(a * 9) * 0.08 : 0;

      const x = Math.sin(a) * baseRx * edgeScale;
      const z = Math.cos(a) * baseRz * edgeScale - 0.12;
      const y = Math.max(0, baseY + ledgeDip);

      const vi = vr * cols + rs;
      pos[vi * 3] = x;
      pos[vi * 3 + 1] = y;
      pos[vi * 3 + 2] = z;

      const shade = 0.84 + t * 0.16 + crag * 0.20;
      col[vi * 3] = shade;
      col[vi * 3 + 1] = shade;
      col[vi * 3 + 2] = shade;

      uvs[vi * 2] = u * 3;
      uvs[vi * 2 + 1] = t;
    }
  }

  for (let vr = 0; vr < vRings; vr++) {
    for (let rs = 0; rs < rSegs; rs++) {
      const a = vr * cols + rs;
      const b = (vr + 1) * cols + rs;
      const c = (vr + 1) * cols + rs + 1;
      const d = vr * cols + rs + 1;
      idx.push(a, d, b, b, d, c);
    }
  }

  const botCenter = (vRings + 1) * cols;
  const topCenter = botCenter + 1;
  pos[botCenter * 3] = 0;
  pos[botCenter * 3 + 1] = 0;
  pos[botCenter * 3 + 2] = -0.12;
  pos[topCenter * 3] = 0;
  pos[topCenter * 3 + 1] = 1.64;
  pos[topCenter * 3 + 2] = -0.12;
  for (const ci of [botCenter, topCenter]) {
    col[ci * 3] = 0.92;
    col[ci * 3 + 1] = 0.92;
    col[ci * 3 + 2] = 0.92;
    uvs[ci * 2] = 0.5;
    uvs[ci * 2 + 1] = 0.5;
  }
  for (let rs = 0; rs < rSegs; rs++) {
    idx.push(botCenter, rs, rs + 1);
    const tr = vRings * cols;
    idx.push(topCenter, tr + rs + 1, tr + rs);
  }

  const rockGeo = new THREE.BufferGeometry();
  rockGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rockGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  rockGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  rockGeo.setIndex(idx);
  rockGeo.computeVertexNormals();
  const rockMesh = new THREE.Mesh(rockGeo, rockMat);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  group.add(rockMesh);

  const outcrops: Array<[number, number, number, number, number, number, number]> = [
    [-4.35, 0.72, 1.35, 1.10, 0.72, 0.95, 0.42],
    [4.35, 0.72, 1.35, 1.10, 0.72, 0.95, -0.42],
    [-2.85, 0.68, 2.68, 1.26, 0.68, 0.85, 0.18],
    [2.85, 0.68, 2.68, 1.26, 0.68, 0.85, -0.18],
    [0.0, 0.65, 2.95, 1.48, 0.64, 0.82, 0.0],
    [-4.45, 0.68, -1.15, 1.05, 0.68, 1.02, -0.35],
    [4.45, 0.68, -1.15, 1.05, 0.68, 1.02, 0.35],
  ];
  for (const [ox, oy, oz, sx, sy, sz, ry] of outcrops) {
    const bGeo = ensureVertexColor(new THREE.DodecahedronGeometry(1.0, 1), 0.92, 0.92, 0.92);
    const bPos = bGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const vx = bPos.getX(i);
      const vy = bPos.getY(i);
      const vz = bPos.getZ(i);
      const n = 0.88 + hash2d(vx * 7 + ox, vz * 7 + oz, 211) * 0.24;
      bPos.setXYZ(i, vx * sx * n, Math.max(-0.55, vy) * sy, vz * sz * n);
    }
    bGeo.computeVertexNormals();
    const bMesh = new THREE.Mesh(bGeo, rockMat);
    bMesh.position.set(ox, oy, oz);
    bMesh.rotation.y = ry;
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);
  }

  // Draped Tiger Pelt Blanket sitting atop rock mound (y = 1.25 .. 1.92m)
  const peltPts = [
    new THREE.Vector2(0.0, 1.90),
    new THREE.Vector2(2.85, 1.88),
    new THREE.Vector2(4.48, 1.78),
    new THREE.Vector2(5.16, 1.62),
    new THREE.Vector2(5.42, 1.32),
    new THREE.Vector2(5.24, 1.18),
    new THREE.Vector2(4.62, 1.24),
    new THREE.Vector2(0.0, 1.40),
  ];
  const peltGeo = ensureVertexColor(new THREE.LatheGeometry(peltPts, 48));
  const pPos = peltGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    const z = pPos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(x, z);
    if (r > 3.2) {
      const fold = Math.sin(ang * 16) * 0.11 * ((r - 3.2) / 2.2);
      const scallop = Math.cos(ang * 8) * 0.20;
      pPos.setXYZ(i, x * (1 + scallop * 0.04), y + fold, z * (1 + scallop * 0.04));
    }
  }
  weldLatheSeamNormals(peltGeo, 48);
  const tigerBlanket = new THREE.Mesh(peltGeo, tigerMat);
  tigerBlanket.scale.set(1.04, 1.0, 0.72);
  tigerBlanket.position.set(0, 0.02, 0.08);
  tigerBlanket.castShadow = true;
  tigerBlanket.receiveShadow = true;
  group.add(tigerBlanket);

  // Tucked Forepaws & Tail
  for (const sx of [-1, 1]) {
    const pawLimb = createPlainLimb(
      [
        [sx * 2.2, 1.74, 2.35],
        [sx * 2.65, 1.56, 2.95],
        [sx * 2.85, 1.30, 3.45],
      ],
      0.40,
      0.32,
      tigerMat,
      10,
      10,
    );
    group.add(pawLimb);
    for (let t = -1.5; t <= 1.5; t += 1) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), tigerMat);
      toe.scale.set(0.95, 0.78, 1.32);
      toe.position.set(sx * 2.85 + t * 0.14, 1.26, 3.60);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.15, 6), ivoryMat);
      claw.rotation.x = Math.PI * 0.55;
      claw.position.set(sx * 2.85 + t * 0.14, 1.23, 3.74);
      group.add(toe, claw);
    }
  }

  const tail = createPlainLimb(
    [
      [3.8, 1.62, -1.35],
      [4.95, 1.50, -0.35],
      [5.25, 1.36, 1.05],
      [4.75, 1.30, 2.28],
      [4.18, 1.40, 2.65],
    ],
    0.22,
    0.095,
    tigerMat,
    18,
    10,
  );
  group.add(tail);

  // Resting carved wooden Damaru on Shiva's right rock edge (`image_250823dd.png` bottom-left!)
  const rockDamaru = createDetailedDamaruGroup(
    damaruWoodMat,
    damaruHeadMat,
    brassMat,
    crimsonMat,
    0.92,
  );
  rockDamaru.position.set(-4.50, 1.66, 0.90);
  rockDamaru.rotation.set(0.28, 0.36, 1.24);
  group.add(rockDamaru);
}

/**
 * Noble Carved Royal Bengal Tiger Head centered prominently above Harmika rim
 * (`image_250823dd.png`): expressive pale-rimmed golden-amber eyes, sculpted broad nose ridge,
 * warm tan nose pad, ivory whisker muzzles, dark ears & dramatic radiating mane wings.
 */
function buildSculptedTigerHead(
  group: THREE.Group,
  tigerMat: THREE.Material,
  darkStripeMat: THREE.Material,
  ivoryMat: THREE.Material,
  tanNoseMat: THREE.Material,
  amberEyeMat: THREE.Material,
): void {
  const head = new THREE.Group();
  head.position.set(0, 1.78, 2.92);
  head.scale.setScalar(1.18);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 22), tigerMat);
  cranium.scale.set(1.20, 0.88, 1.02);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  // Furrowed forehead tiger stripes
  for (let s = -2; s <= 2; s++) {
    const stripe = createPlainLimb(
      [
        [s * 0.14, 0.66, 0.48],
        [s * 0.11, 0.48, 0.78],
        [s * 0.08, 0.28, 0.92],
      ],
      0.036,
      0.016,
      darkStripeMat,
      8,
      6,
    );
    head.add(stripe);
  }

  // Broad golden-ochre nose bridge & warm terracotta-tan Tiger Nose with vertical cleft
  const bridge = createPlainLimb(
    [
      [0, 0.34, 0.72],
      [0, 0.15, 0.98],
      [0, -0.02, 1.14],
    ],
    0.24,
    0.20,
    tigerMat,
    10,
    12,
  );
  bridge.scale.set(1.06, 0.82, 1.0);

  const noseShape = new THREE.Shape();
  noseShape.moveTo(0, -0.14);
  noseShape.bezierCurveTo(0.22, -0.04, 0.24, 0.11, 0.15, 0.13);
  noseShape.quadraticCurveTo(0, 0.09, -0.15, 0.13);
  noseShape.bezierCurveTo(-0.24, 0.11, -0.22, -0.04, 0, -0.14);
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  noseGeo.translate(0, 0, -0.065);
  const noseLeather = new THREE.Mesh(noseGeo, tanNoseMat);
  noseLeather.position.set(0, -0.02, 1.16);
  noseLeather.rotation.x = 0.22;

  const noseCleft = createPlainLimb(
    [
      [0, -0.06, 1.23],
      [0, -0.22, 1.16],
    ],
    0.022,
    0.020,
    darkStripeMat,
    6,
    6,
  );

  const chinFur = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), ivoryMat);
  chinFur.scale.set(0.98, 0.46, 0.90);
  chinFur.position.set(0, -0.39, 0.86);
  const mouthLine = createPlainLimb(
    [
      [-0.32, -0.24, 0.90],
      [-0.12, -0.28, 1.08],
      [0, -0.23, 1.12],
      [0.12, -0.28, 1.08],
      [0.32, -0.24, 0.90],
    ],
    0.026,
    0.026,
    darkStripeMat,
    12,
    6,
  );
  head.add(bridge, noseLeather, noseCleft, chinFur, mouthLine);

  for (const sx of [-1, 1]) {
    const whiskerPad = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), ivoryMat);
    whiskerPad.scale.set(1.04, 0.72, 1.08);
    whiskerPad.position.set(sx * 0.22, -0.17, 0.96);

    // Expressive carved tiger eye (pale cream brow tuft + dark outline + amber iris + black pupil)
    const browRidge = createPlainLimb(
      [
        [sx * 0.13, 0.34, 0.88],
        [sx * 0.34, 0.39, 0.87],
        [sx * 0.54, 0.28, 0.74],
      ],
      0.088,
      0.055,
      ivoryMat,
      10,
      8,
    );
    const eyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.028, 8, 16), darkStripeMat);
    eyeRim.scale.set(1.22, 0.78, 0.65);
    eyeRim.position.set(sx * 0.34, 0.22, 0.87);
    eyeRim.rotation.y = sx * 0.25;
    eyeRim.rotation.z = -sx * 0.12;

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.090, 12, 10), amberEyeMat);
    eyeball.scale.set(1.16, 0.76, 0.56);
    eyeball.position.set(sx * 0.34, 0.22, 0.87);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), darkStripeMat);
    pupil.scale.set(0.82, 1.0, 0.58);
    pupil.position.set(sx * 0.345, 0.22, 0.92);

    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), darkStripeMat);
    earOuter.scale.set(1.05, 1.05, 0.42);
    earOuter.position.set(sx * 0.76, 0.68, 0.08);
    earOuter.rotation.set(-0.15, sx * 0.22, -sx * 0.34);

    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), ivoryMat);
    earInner.scale.set(0.92, 0.92, 0.38);
    earInner.position.set(sx * 0.75, 0.66, 0.14);
    earInner.rotation.set(-0.15, sx * 0.22, -sx * 0.34);

    head.add(whiskerPad, browRidge, eyeRim, eyeball, pupil, earOuter, earInner);

    // Wide radiating golden & ivory carved mane locks fanning outward like image_250823dd.png
    for (let m = 0; m < 8; m++) {
      const mt = m / 7;
      const startY = THREE.MathUtils.lerp(0.58, -0.40, mt);
      const endY = THREE.MathUtils.lerp(0.14, -0.72, mt);
      const spreadX = THREE.MathUtils.lerp(1.56, 1.02, Math.abs(mt - 0.35));
      const lockMat = m % 2 === 0 ? tigerMat : ivoryMat;
      const maneLock = createPlainLimb(
        [
          [sx * 0.62, startY, 0.48 - mt * 0.08],
          [sx * (1.02 + mt * 0.16), (startY + endY) * 0.5, 0.32],
          [sx * spreadX, endY, 0.10 - mt * 0.05],
        ],
        0.155,
        0.048,
        lockMat,
        10,
        8,
        0.04,
      );
      head.add(maneLock);

      if (m < 4) {
        const cStripe = createPlainLimb(
          [
            [sx * 0.48, 0.12 - m * 0.13, 0.72],
            [sx * 0.94, 0.04 - m * 0.15, 0.46],
            [sx * 1.24, -0.10 - m * 0.16, 0.16],
          ],
          0.032,
          0.016,
          darkStripeMat,
          8,
          6,
        );
        head.add(cStripe);
      }
    }
  }

  group.add(head);
}

/**
 * Miniature Seated Golden-Saffron Lord Ganesha Shrine on the right rock ledge
 * (`image_250823dd.png` bottom-right beside the tiger mane and Trishul staff!).
 */
function buildMiniatureGaneshaShrine(
  group: THREE.Group,
  goldBodyMat: THREE.Material,
  saffronMat: THREE.Material,
  crimsonMat: THREE.Material,
  ivoryMat: THREE.Material,
  darkMat: THREE.Material,
): void {
  const ganesha = new THREE.Group();
  ganesha.position.set(1.98, 1.24, 2.78);
  ganesha.scale.setScalar(0.38);

  const lotusBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.94, 0.38, 16), crimsonMat);
  lotusBase.position.y = 0.05;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), saffronMat);
  belly.scale.set(1.08, 1.12, 0.92);
  belly.position.y = 0.68;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), goldBodyMat);
  head.position.set(0, 1.32, 0.06);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 12), goldBodyMat);
  crown.position.set(0, 1.78, 0.04);
  const trunk = createPlainLimb(
    [
      [0, 1.26, 0.34],
      [0.02, 1.04, 0.50],
      [-0.14, 0.88, 0.44],
    ],
    0.11,
    0.055,
    goldBodyMat,
    8,
    8,
  );
  ganesha.add(lotusBase, belly, head, crown, trunk);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), goldBodyMat);
    ear.scale.set(0.82, 1.18, 0.30);
    ear.position.set(sx * 0.36, 1.32, 0.0);
    const arm = createPlainLimb(
      [
        [sx * 0.42, 0.96, 0.04],
        [sx * 0.66, 0.72, 0.18],
        [sx * 0.56, 0.92, 0.34],
      ],
      0.11,
      0.08,
      goldBodyMat,
      6,
      6,
    );
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 6), ivoryMat);
    tusk.rotation.x = Math.PI * 0.55;
    tusk.position.set(sx * 0.12, 1.14, 0.40);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), darkMat);
    eye.position.set(sx * 0.13, 1.38, 0.36);
    ganesha.add(ear, arm, tusk, eye);
  }

  group.add(ganesha);
}

function createDetailedDamaruGroup(
  woodMat: THREE.Material,
  headMat: THREE.Material,
  brassMat: THREE.Material,
  crimsonMat: THREE.Material,
  scale = 1.0,
): THREE.Group {
  const damaru = new THREE.Group();
  damaru.scale.setScalar(scale);

  const bodyPts = [
    new THREE.Vector2(0.001, -0.54),
    new THREE.Vector2(0.42, -0.54),
    new THREE.Vector2(0.45, -0.49),
    new THREE.Vector2(0.35, -0.33),
    new THREE.Vector2(0.16, -0.11),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.16, 0.11),
    new THREE.Vector2(0.35, 0.33),
    new THREE.Vector2(0.45, 0.49),
    new THREE.Vector2(0.42, 0.54),
    new THREE.Vector2(0.001, 0.54),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 28);
  weldLatheSeamNormals(bodyGeo, 28);
  const bodyMesh = new THREE.Mesh(bodyGeo, woodMat);
  bodyMesh.castShadow = true;
  damaru.add(bodyMesh);

  for (const sy of [-1, 1]) {
    const skin = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.03, 24), headMat);
    skin.position.y = sy * 0.545;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.032, 8, 24), brassMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = sy * 0.51;
    damaru.add(skin, hoop);
  }

  const laceSegs = 14;
  for (let i = 0; i < laceSegs; i++) {
    const a0 = (i / laceSegs) * Math.PI * 2;
    const a1 = ((i + 0.5) / laceSegs) * Math.PI * 2;
    const cord = createPlainLimb(
      [
        [Math.sin(a0) * 0.43, 0.51, Math.cos(a0) * 0.43],
        [Math.sin((a0 + a1) * 0.5) * 0.18, 0.0, Math.cos((a0 + a1) * 0.5) * 0.18],
        [Math.sin(a1) * 0.43, -0.51, Math.cos(a1) * 0.43],
      ],
      0.016,
      0.016,
      headMat,
      6,
      5,
    );
    damaru.add(cord);
  }

  const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.048, 8, 20), crimsonMat);
  waistBand.rotation.x = Math.PI * 0.5;
  damaru.add(waistBand);

  for (const sx of [-1, 1]) {
    const strikerCord = createPlainLimb(
      [
        [sx * 0.15, 0.0, 0.0],
        [sx * 0.34, -0.15, 0.11],
        [sx * 0.41, -0.34, 0.15],
      ],
      0.018,
      0.014,
      crimsonMat,
      6,
      5,
    );
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), brassMat);
    knot.position.set(sx * 0.41, -0.35, 0.15);
    damaru.add(strikerCord, knot);
  }

  return damaru;
}

function addSculptedRudrakshaMala(
  parent: THREE.Group,
  pts: Array<[number, number, number]>,
  beadCount: number,
  beadRadius: number,
  rudrakshaMat: THREE.Material,
  spacerMat: THREE.Material,
  closed = false,
): void {
  const curve = new THREE.CatmullRomCurve3(
    pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    closed,
  );
  const actualCount =
    beadCount > 0 ? beadCount : Math.max(12, Math.round(curve.getLength() / (beadRadius * 1.82)));

  const baseBead = new THREE.SphereGeometry(beadRadius, 10, 8);
  const bPos = baseBead.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const ang = Math.atan2(x, z);
    const flute = 1 - 0.14 * Math.pow(Math.abs(Math.sin(ang * 2.5)), 3);
    bPos.setXYZ(i, x * flute, y * 0.92, z * flute);
  }
  baseBead.computeVertexNormals();
  const nonIdxBead = baseBead.index ? baseBead.toNonIndexed() : baseBead;
  ensureVertexColor(nonIdxBead);

  const spacerProto = new THREE.SphereGeometry(beadRadius * 0.56, 8, 6);
  const nonIdxSpacer = spacerProto.index ? spacerProto.toNonIndexed() : spacerProto;
  ensureVertexColor(nonIdxSpacer);

  const beadGeos: THREE.BufferGeometry[] = [];
  const spacerGeos: THREE.BufferGeometry[] = [];
  const p = new THREE.Vector3();
  const m4 = new THREE.Matrix4();

  for (let i = 0; i < actualCount; i++) {
    const t = closed ? i / actualCount : i / Math.max(1, actualCount - 1);
    curve.getPointAt(t, p);
    m4.makeTranslation(p.x, p.y, p.z);
    if (i % 9 === 4) {
      const sg = nonIdxSpacer.clone();
      sg.applyMatrix4(m4);
      spacerGeos.push(sg);
    } else {
      const bg = nonIdxBead.clone();
      bg.applyMatrix4(m4);
      beadGeos.push(bg);
    }
  }

  if (beadGeos.length > 0) {
    const mergedBeads = mergeGeometries(beadGeos, false);
    for (const g of beadGeos) g.dispose();
    if (mergedBeads) {
      const bm = new THREE.Mesh(mergedBeads, rudrakshaMat);
      bm.castShadow = true;
      parent.add(bm);
    }
  }
  if (spacerGeos.length > 0) {
    const mergedSpacers = mergeGeometries(spacerGeos, false);
    for (const g of spacerGeos) g.dispose();
    if (mergedSpacers) {
      const sm = new THREE.Mesh(mergedSpacers, spacerMat);
      parent.add(sm);
    }
  }

  baseBead.dispose();
  if (nonIdxBead !== baseBead) nonIdxBead.dispose();
  spacerProto.dispose();
  if (nonIdxSpacer !== spacerProto) nonIdxSpacer.dispose();
}

function addArmCurveBand(
  parent: THREE.Group,
  armPts: Array<[number, number, number]>,
  t: number,
  armRadiusAtT: number,
  beadRadius: number,
  rudrakshaMat: THREE.Material,
  spacerMat: THREE.Material,
): void {
  const curve = new THREE.CatmullRomCurve3(armPts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const segs = 24;
  const frames = computeParallelTransportFrames(curve, segs);
  const idx = Math.min(segs, Math.max(0, Math.round(t * segs)));
  const center = curve.getPointAt(t);
  const N = frames.normals[idx];
  const B = frames.binormals[idx];

  const ringPts: Array<[number, number, number]> = [];
  const rBand = armRadiusAtT + beadRadius * 0.45;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const vx = center.x + (Math.cos(a) * N.x * 1.04 + Math.sin(a) * B.x * 0.96) * rBand;
    const vy = center.y + (Math.cos(a) * N.y * 1.04 + Math.sin(a) * B.y * 0.96) * rBand;
    const vz = center.z + (Math.cos(a) * N.z * 1.04 + Math.sin(a) * B.z * 0.96) * rBand;
    ringPts.push([vx, vy, vz]);
  }
  addSculptedRudrakshaMala(parent, ringPts, 0, beadRadius, rudrakshaMat, spacerMat, true);
}

// ---------------------------------------------------------------------------
// 4. MAIN ULTRA-DETAILED PUMDIKOT SHIVA STATUE BUILDER (CARBON-COPY PASS)
// ---------------------------------------------------------------------------

export function buildPumdikotShivaSculpt(
  mats: PumdikotPbrMaterials,
): PumdikotShivaSculptBuild {
  const group = new THREE.Group();
  group.name = 'PumdikotShivaColossus';
  const animatedNodes: THREE.Object3D[] = [];

  const bodySkinTex = buildShivaBodySkinTextures();
  const tigerFurTex = buildTigerFurTextures();
  const hairTex = buildJataHairTextures();
  const vasukiTex = buildVasukiCobraTextures();
  const rockTex = buildRockPlinthTextures();

  const skinMat = getCachedMaterial(mats, 'pumdikot-sculpt-skin-v5', () =>
    new THREE.MeshStandardMaterial({
      map: bodySkinTex.map,
      normalMap: bodySkinTex.normal,
      normalScale: new THREE.Vector2(0.12, 0.12),
      roughness: 0.56,
      metalness: 0.03,
      vertexColors: true,
      envMapIntensity: 0.85,
    }),
  );

  const faceSkinMat = getCachedMaterial(mats, 'pumdikot-sculpt-face-v5', () =>
    new THREE.MeshStandardMaterial({
      map: buildShivaFaceTexture(),
      normalMap: bodySkinTex.normal,
      normalScale: new THREE.Vector2(0.08, 0.08),
      roughness: 0.52,
      metalness: 0.03,
      vertexColors: true,
      envMapIntensity: 0.88,
    }),
  );

  // Continuous pale alabaster-cream skin matching the Abhaya fingers & hand in image_250823dd.png
  const palmCreamMat = getCachedMaterial(mats, 'pumdikot-sculpt-palm-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xeae2d6,
      normalMap: bodySkinTex.normal,
      normalScale: new THREE.Vector2(0.10, 0.10),
      roughness: 0.56,
      metalness: 0.02,
      vertexColors: true,
    }),
  );

  const omPalmMat = getCachedMaterial(mats, 'pumdikot-sculpt-om-palm-v5', () =>
    new THREE.MeshStandardMaterial({
      map: buildOmPalmTexture(),
      roughness: 0.52,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const tigerFurMat = getCachedMaterial(mats, 'pumdikot-sculpt-tiger-v5', () =>
    new THREE.MeshStandardMaterial({
      map: tigerFurTex.map,
      normalMap: tigerFurTex.normal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const tigerDarkStripeMat = getCachedMaterial(mats, 'pumdikot-sculpt-tiger-dark-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0x22160f,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const tigerTanNoseMat = getCachedMaterial(mats, 'pumdikot-sculpt-tiger-nose-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc27b48,
      roughness: 0.48,
      metalness: 0.03,
    }),
  );

  const tigerAmberEyeMat = getCachedMaterial(mats, 'pumdikot-sculpt-tiger-eye-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe3a82b,
      roughness: 0.18,
      metalness: 0.10,
    }),
  );

  const hairMat = getCachedMaterial(mats, 'pumdikot-sculpt-hair-v5', () =>
    new THREE.MeshStandardMaterial({
      map: hairTex.map,
      normalMap: hairTex.normal,
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughness: 0.66,
      metalness: 0.06,
    }),
  );

  const vasukiMat = getCachedMaterial(mats, 'pumdikot-sculpt-vasuki-v5', () =>
    new THREE.MeshStandardMaterial({
      map: vasukiTex.map,
      normalMap: vasukiTex.normal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.46,
      metalness: 0.10,
    }),
  );

  const cobraHoodFrontMat = getCachedMaterial(mats, 'pumdikot-sculpt-cobra-hood-v5', () =>
    new THREE.MeshStandardMaterial({
      map: buildCobraHoodTexture(),
      roughness: 0.46,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const rockPlinthMat = getCachedMaterial(mats, 'pumdikot-sculpt-rock-v5', () =>
    new THREE.MeshStandardMaterial({
      map: rockTex.map,
      normalMap: rockTex.normal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.88,
      metalness: 0.02,
      vertexColors: true,
    }),
  );

  const trishulShaftMat = getCachedMaterial(mats, 'pumdikot-sculpt-trishul-shaft-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0x624d32,
      roughness: 0.36,
      metalness: 0.80,
      envMapIntensity: 1.12,
    }),
  );

  const tridentGoldMat = getCachedMaterial(mats, 'pumdikot-sculpt-trident-gold-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xdca83e,
      roughness: 0.25,
      metalness: 0.88,
      envMapIntensity: 1.32,
    }),
  );

  const kundalaBrassMat = getCachedMaterial(mats, 'pumdikot-sculpt-kundala-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xa47b34,
      roughness: 0.34,
      metalness: 0.86,
    }),
  );

  const moonPearlMat = getCachedMaterial(mats, 'pumdikot-sculpt-moon-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.08,
      roughness: 0.32,
      metalness: 0.16,
    }),
  );

  const rudrakshaMat = getCachedMaterial(mats, 'pumdikot-sculpt-rudraksha-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0x5c3016,
      roughness: 0.74,
      metalness: 0.05,
    }),
  );

  const legLift = 0.40;

  // -------------------------------------------------------------------------
  // A. ROCK MOUND, DRAPED TIGER PELT, CARVED TIGER HEAD & MINI GANESHA SHRINE
  // -------------------------------------------------------------------------
  buildRockyPlinthAndPelt(
    group,
    rockPlinthMat,
    tigerFurMat,
    mats.ivoryMat,
    mats.carvedTimberMat,
    mats.ivoryMat,
    kundalaBrassMat,
    mats.crimsonGateMat,
  );

  buildSculptedTigerHead(
    group,
    tigerFurMat,
    tigerDarkStripeMat,
    mats.ivoryMat,
    tigerTanNoseMat,
    tigerAmberEyeMat,
  );

  buildMiniatureGaneshaShrine(
    group,
    tridentGoldMat,
    mats.saffronClothMat,
    mats.crimsonGateMat,
    mats.ivoryMat,
    tigerDarkStripeMat,
  );

  // -------------------------------------------------------------------------
  // B. SEATED PADMASANA LEGS & UPTURNED BARE RIGHT FOOT
  // -------------------------------------------------------------------------
  const rightLegGeo = buildSculptedSplineLimb(
    [
      [-0.78, 2.02 + legLift, -0.05],
      [-2.58, 1.98 + legLift, 0.55],
      [-4.12, 2.02 + legLift, 1.15],
      [-3.95, 2.06 + legLift, 1.55],
      [-2.18, 2.15 + legLift, 2.04],
      [-0.25, 2.28 + legLift, 2.06],
      [1.22, 2.42 + legLift, 1.92],
    ],
    (t, theta) => {
      const kneePinch = 1 - 0.10 * Math.exp(-Math.pow((t - 0.48) / 0.12, 2));
      const baseR =
        t < 0.45
          ? THREE.MathUtils.lerp(1.16, 0.86, t / 0.45)
          : THREE.MathUtils.lerp(0.86, 0.42, (t - 0.45) / 0.55);
      const calfBulge = t > 0.52 && t < 0.82 ? Math.sin(((t - 0.52) / 0.3) * Math.PI) * 0.14 : 0;
      const r = (baseR * kneePinch + calfBulge) * (1 + Math.sin(theta) * 0.04);
      const shade = 0.94 + Math.sin(theta) * 0.07;
      return { rx: r * 1.06, rz: r * 0.92, shade };
    },
    36,
    20,
    true,
  );
  const rightLeg = new THREE.Mesh(rightLegGeo, skinMat);
  rightLeg.castShadow = true;
  rightLeg.receiveShadow = true;

  const leftLegGeo = buildSculptedSplineLimb(
    [
      [0.78, 2.02 + legLift, -0.05],
      [2.58, 1.96 + legLift, 0.55],
      [4.12, 2.0 + legLift, 1.15],
      [3.92, 2.02 + legLift, 1.52],
      [2.05, 2.08 + legLift, 1.84],
      [-0.42, 2.12 + legLift, 1.72],
    ],
    (t, theta) => {
      const kneePinch = 1 - 0.10 * Math.exp(-Math.pow((t - 0.48) / 0.12, 2));
      const baseR =
        t < 0.45
          ? THREE.MathUtils.lerp(1.16, 0.86, t / 0.45)
          : THREE.MathUtils.lerp(0.86, 0.45, (t - 0.45) / 0.55);
      const calfBulge = t > 0.52 && t < 0.84 ? Math.sin(((t - 0.52) / 0.32) * Math.PI) * 0.12 : 0;
      const r = baseR * kneePinch + calfBulge;
      const shade = 0.92 + Math.sin(theta) * 0.07;
      return { rx: r * 1.06, rz: r * 0.92, shade };
    },
    34,
    20,
    true,
  );
  const leftLeg = new THREE.Mesh(leftLegGeo, skinMat);
  leftLeg.castShadow = true;
  leftLeg.receiveShadow = true;
  group.add(rightLeg, leftLeg);

  // Bare Upturned Right Foot resting cleanly on left thigh (`image_250823dd.png`)
  const fg = new THREE.Group();
  fg.position.set(1.52, 2.52 + legLift, 1.98);
  fg.rotation.y = -0.18;
  fg.rotation.x = -0.22;
  const footLoft = buildAnatomicalLoft(
    [
      { center: [-0.48, -0.02, 0], rx: 0.24, rz: 0.28 },
      { center: [-0.15, 0.04, 0.02], rx: 0.32, rz: 0.32 },
      { center: [0.28, 0.02, 0.02], rx: 0.34, rz: 0.34 },
      { center: [0.52, -0.01, 0.0], rx: 0.26, rz: 0.28 },
    ],
    16,
    true,
  );
  const footMesh = new THREE.Mesh(footLoft, skinMat);
  footMesh.castShadow = true;
  fg.add(footMesh);
  for (let t = 0; t < 5; t++) {
    const toeR = t === 0 ? 0.115 : 0.086 - t * 0.011;
    const toeLen = t === 0 ? 0.25 : 0.18 - t * 0.022;
    const toeGeo = ensureVertexColor(new THREE.CapsuleGeometry(toeR, toeLen, 5, 8), 0.97, 0.97, 0.97);
    const toe = new THREE.Mesh(toeGeo, skinMat);
    toe.rotation.z = Math.PI * 0.5;
    toe.position.set(0.64, t === 0 ? 0.04 : -0.01, (t - 2) * 0.135);
    toe.castShadow = true;
    fg.add(toe);
  }
  group.add(fg);

  // -------------------------------------------------------------------------
  // C. SCULPTED ANATOMICAL TORSO
  // -------------------------------------------------------------------------
  const torsoRadiusAt = (py: number): [number, number, number] => {
    const profile: Array<[number, number, number, number]> = [
      [2.55 + legLift, 0.02, 1.72, 1.18],
      [3.15 + legLift, 0.06, 1.56, 1.08],
      [3.85 + legLift, 0.08, 1.46, 1.02],
      [4.65 + legLift, 0.09, 1.54, 1.06],
      [5.45 + legLift, 0.10, 1.72, 1.14],
      [6.25 + legLift, 0.12, 1.94, 1.24],
      [6.95 + legLift, 0.14, 2.12, 1.28],
      [7.65 + legLift, 0.10, 2.24, 1.20],
      [8.25 + legLift, 0.06, 1.88, 1.02],
      [8.68 + legLift, 0.08, 0.92, 0.80],
      [9.18 + legLift, 0.12, 0.72, 0.68],
      [9.68 + legLift, 0.16, 0.64, 0.62],
    ];
    if (py <= profile[0][0]) return [profile[0][1], profile[0][2], profile[0][3]];
    for (let i = 0; i < profile.length - 1; i++) {
      if (py <= profile[i + 1][0]) {
        const t = (py - profile[i][0]) / (profile[i + 1][0] - profile[i][0]);
        return [
          THREE.MathUtils.lerp(profile[i][1], profile[i + 1][1], t),
          THREE.MathUtils.lerp(profile[i][2], profile[i + 1][2], t),
          THREE.MathUtils.lerp(profile[i][3], profile[i + 1][3], t),
        ];
      }
    }
    const last = profile[profile.length - 1];
    return [last[1], last[2], last[3]];
  };

  const torsoSections: LoftCrossSection[] = [];
  const torsoYs = [
    2.55 + legLift, 3.15 + legLift, 3.85 + legLift, 4.65 + legLift,
    5.45 + legLift, 6.25 + legLift, 6.95 + legLift, 7.65 + legLift,
    8.25 + legLift, 8.68 + legLift, 9.18 + legLift, 9.68 + legLift,
  ];

  for (const py of torsoYs) {
    const [pz, rx, rz] = torsoRadiusAt(py);
    const localY = py - legLift;
    torsoSections.push({
      center: [0, py, pz],
      rx,
      rz,
      modulate: (theta) => {
        const cosT = Math.cos(theta);
        const absT = Math.abs(theta);
        let dz = 0;
        let shade = 1.0;

        if (localY >= 6.0 && localY <= 8.0 && cosT > 0.15) {
          const pecV = Math.sin(((localY - 6.0) / 2.0) * Math.PI);
          const pecSide = Math.exp(-Math.pow((absT - 0.56) / 0.38, 2));
          const sternumCleft = Math.exp(-Math.pow(theta / 0.14, 2));
          dz += pecV * pecSide * 0.21 - pecV * sternumCleft * 0.10;
          const underCrease = Math.exp(-Math.pow((localY - 6.38) / 0.22, 2)) * pecSide;
          shade += pecV * pecSide * 0.05 - underCrease * 0.11 - pecV * sternumCleft * 0.07;
        }

        if (localY >= 3.8 && localY < 6.1 && cosT > 0.2) {
          const absMask = Math.exp(-Math.pow((absT - 0.24) / 0.18, 2));
          const lineaAlba = Math.exp(-Math.pow(theta / 0.09, 2));
          const ribArch = Math.exp(-Math.pow((localY - 5.6) / 0.35, 2));
          dz += absMask * 0.07 - lineaAlba * 0.05;
          shade -= lineaAlba * 0.06 + ribArch * 0.05;
        }

        if (localY >= 7.85 && localY <= 8.75 && cosT > 0.25) {
          const clavBand =
            Math.exp(-Math.pow((localY - 8.22) / 0.14, 2)) *
            Math.exp(-Math.pow((absT - 0.52) / 0.36, 2));
          const throatHollow =
            Math.exp(-Math.pow((localY - 8.42) / 0.18, 2)) *
            Math.exp(-Math.pow(theta / 0.18, 2));
          dz += clavBand * 0.09 - throatHollow * 0.11;
          shade += clavBand * 0.05 - throatHollow * 0.14;
        }

        if (localY >= 8.55 && localY <= 9.25 && cosT > 0.2) {
          shade -= 0.11 * Math.exp(-Math.pow((localY - 8.88) / 0.26, 2)) * cosT;
        }

        if (cosT < -0.3 && localY < 8.4) {
          const spineDip = Math.exp(-Math.pow((absT - Math.PI) / 0.18, 2));
          dz += spineDip * 0.12;
          shade -= spineDip * 0.14;
        }

        return { dx: 0, dy: 0, dz, shade: THREE.MathUtils.clamp(shade, 0.76, 1.05) };
      },
    });
  }

  const torsoGeo = buildAnatomicalLoft(torsoSections, 48, true);
  const torsoMesh = new THREE.Mesh(torsoGeo, skinMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  group.add(torsoMesh);

  for (const sx of [-1, 1]) {
    const deltoidGeo = ensureVertexColor(new THREE.SphereGeometry(0.76, 18, 14), 0.98, 0.98, 0.98);
    const deltoid = new THREE.Mesh(deltoidGeo, skinMat);
    deltoid.scale.set(0.95, 1.08, 0.92);
    deltoid.position.set(sx * 2.18, 7.62 + legLift, 0.08);
    deltoid.castShadow = true;
    group.add(deltoid);
  }

  const frontTorsoSurfaceZ = (x: number, y: number): number => {
    const [pz, rx, rz] = torsoRadiusAt(y);
    const nx = THREE.MathUtils.clamp(x / rx, -0.96, 0.96);
    const theta = Math.asin(nx);
    let dz = Math.cos(theta) * rz;
    const localY = y - legLift;
    if (localY >= 6.0 && localY <= 8.0) {
      const pecV = Math.sin(((localY - 6.0) / 2.0) * Math.PI);
      const pecSide = Math.exp(-Math.pow((Math.abs(theta) - 0.56) / 0.38, 2));
      const sternumCleft = Math.exp(-Math.pow(theta / 0.14, 2));
      dz += pecV * pecSide * 0.21 - pecV * sternumCleft * 0.10;
    } else if (localY >= 3.8 && localY < 6.1) {
      const absMask = Math.exp(-Math.pow((Math.abs(theta) - 0.24) / 0.18, 2));
      dz += absMask * 0.07;
    }
    return pz + dz;
  };

  // -------------------------------------------------------------------------
  // D. SCULPTED TIGER-PELT WAIST DHOTI & HIGH-RELIEF DRAPED SHOULDER SASH
  // -------------------------------------------------------------------------
  const dhotiPts = [
    new THREE.Vector2(0.0, 1.92 + legLift),
    new THREE.Vector2(2.14, 1.92 + legLift),
    new THREE.Vector2(2.10, 2.38 + legLift),
    new THREE.Vector2(1.94, 2.95 + legLift),
    new THREE.Vector2(1.76, 3.66 + legLift),
    new THREE.Vector2(0.0, 3.66 + legLift),
  ];
  const dhotiGeo = new THREE.LatheGeometry(dhotiPts, 48);
  const dPos = dhotiGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    const z = dPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 1.0) {
      const a = Math.atan2(x, z);
      const furPleat = Math.sin(a * 22 + y * 4.5) * 0.072;
      const topWave = y > 3.4 + legLift ? Math.sin(a * 7) * 0.06 : 0;
      dPos.setXYZ(i, x + Math.sin(a) * furPleat, y + topWave, z + Math.cos(a) * furPleat);
    }
  }
  weldLatheSeamNormals(dhotiGeo, 48);
  const dhotiWrap = new THREE.Mesh(dhotiGeo, tigerFurMat);
  dhotiWrap.scale.set(1.10, 1.0, 0.80);
  dhotiWrap.position.set(0, 0.05, 0.06);
  dhotiWrap.castShadow = true;
  dhotiWrap.receiveShadow = true;
  group.add(dhotiWrap);

  const sashPts: Array<[number, number, number]> = [
    [1.38, 7.68 + legLift, -0.82],
    [1.76, 8.06 + legLift, -0.24],
    [1.78, 7.98 + legLift, 0.56],
    [1.28, 7.05 + legLift, frontTorsoSurfaceZ(1.28, 7.05 + legLift) + 0.04],
    [0.54, 5.75 + legLift, frontTorsoSurfaceZ(0.54, 5.75 + legLift) + 0.04],
    [-0.36, 4.45 + legLift, frontTorsoSurfaceZ(-0.36, 4.45 + legLift) + 0.04],
    [-1.24, 3.48 + legLift, frontTorsoSurfaceZ(-1.24, 3.48 + legLift) + 0.04],
    [-1.65, 3.16 + legLift, -0.24],
  ];
  const sashPath = new THREE.CatmullRomCurve3(sashPts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const sashSegs = 44;
  const sashWidthSegs = 20;
  const sCols = sashWidthSegs + 1;
  const sPositions = new Float32Array((sashSegs + 1) * sCols * 3);
  const sUvs = new Float32Array((sashSegs + 1) * sCols * 2);
  const sIdx: number[] = [];
  const sPt = new THREE.Vector3();
  const sTan = new THREE.Vector3();
  const sNorm = new THREE.Vector3();
  const sBinorm = new THREE.Vector3();

  for (let i = 0; i <= sashSegs; i++) {
    const t = i / sashSegs;
    sashPath.getPointAt(t, sPt);
    sashPath.getTangentAt(t, sTan).normalize();
    sNorm.set(sPt.x, 0, sPt.z - 0.08).normalize();
    if (sPt.y > 7.5 + legLift) {
      sNorm.set(sPt.x * 0.42, 0.88, sPt.z * 0.35).normalize();
    }
    sBinorm.crossVectors(sTan, sNorm).normalize();

    const halfWidth = 0.58 + Math.sin(t * Math.PI) * 0.22;

    for (let j = 0; j <= sashWidthSegs; j++) {
      const wFrac = (j / sashWidthSegs) * 2 - 1;
      const furFolds = Math.sin(wFrac * Math.PI * 6 + Math.sin(t * 10) * 0.9) * 0.055;
      const edgeTuck = Math.pow(Math.abs(wFrac), 2.2) * 0.065;
      const thicknessOffset = 0.058 + furFolds - edgeTuck;

      const idx = i * sCols + j;
      sPositions[idx * 3] = sPt.x + sBinorm.x * wFrac * halfWidth + sNorm.x * thicknessOffset;
      sPositions[idx * 3 + 1] = sPt.y + sBinorm.y * wFrac * halfWidth + sNorm.y * thicknessOffset;
      sPositions[idx * 3 + 2] = sPt.z + sBinorm.z * wFrac * halfWidth + sNorm.z * thicknessOffset;

      sUvs[idx * 2] = j / sashWidthSegs;
      sUvs[idx * 2 + 1] = t * 2.5;
    }
  }
  for (let i = 0; i < sashSegs; i++) {
    for (let j = 0; j < sashWidthSegs; j++) {
      const a = i * sCols + j;
      const b = (i + 1) * sCols + j;
      const c = (i + 1) * sCols + j + 1;
      const d = i * sCols + j + 1;
      sIdx.push(a, d, b, b, d, c);
    }
  }
  const sashGeo = new THREE.BufferGeometry();
  sashGeo.setAttribute('position', new THREE.BufferAttribute(sPositions, 3));
  sashGeo.setAttribute('uv', new THREE.BufferAttribute(sUvs, 2));
  sashGeo.setIndex(sIdx);
  sashGeo.computeVertexNormals();
  const sashMatDouble = getCachedMaterial(mats, 'pumdikot-sculpt-tiger-sash-v5', () => {
    const m = (tigerFurMat as THREE.MeshStandardMaterial).clone();
    m.side = THREE.DoubleSide;
    return m;
  });
  const sashMesh = new THREE.Mesh(sashGeo, sashMatDouble);
  sashMesh.castShadow = true;
  sashMesh.receiveShadow = true;
  group.add(sashMesh);

  for (let f = 0; f < 6; f++) {
    const ft = f / 5;
    const fringe = createPlainLimb(
      [
        [2.05, 7.85 + legLift - ft * 0.12, -0.32 + ft * 0.22],
        [2.42, 7.45 + legLift - ft * 0.10, -0.20 + ft * 0.20],
        [2.58, 6.95 + legLift - ft * 0.08, -0.08 + ft * 0.18],
      ],
      0.135,
      0.042,
      tigerFurMat,
      8,
      6,
    );
    group.add(fringe);
  }

  // -------------------------------------------------------------------------
  // E. CONTINUOUS TOUCHING RUDRAKSHA MALAS (4 DISTINCT STRANDS AS IN PHOTO)
  // -------------------------------------------------------------------------
  const chestMalaZ = (x: number, y: number, extra = 0.10): number => {
    const baseZ = frontTorsoSurfaceZ(x, y);
    const sashX = THREE.MathUtils.lerp(-1.25, 1.55, THREE.MathUtils.clamp((y - (3.5 + legLift)) / 4.2, 0, 1));
    const onSash = Math.exp(-Math.pow((x - sashX) / 0.88, 2));
    return baseZ + extra + onSash * 0.165;
  };

  // 1. Snug collar mala right below Vasuki neck coil
  addSculptedRudrakshaMala(
    group,
    [
      [-0.72, 8.65 + legLift, 0.25],
      [-0.50, 8.15 + legLift, chestMalaZ(-0.50, 8.15 + legLift, 0.07)],
      [0.0, 7.98 + legLift, chestMalaZ(0, 7.98 + legLift, 0.07)],
      [0.50, 8.15 + legLift, chestMalaZ(0.50, 8.15 + legLift, 0.07)],
      [0.72, 8.65 + legLift, 0.25],
    ],
    0,
    0.074,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // 2. Medium Upper-Chest Mala
  addSculptedRudrakshaMala(
    group,
    [
      [-0.84, 8.48 + legLift, 0.24],
      [-0.72, 7.45 + legLift, chestMalaZ(-0.72, 7.45 + legLift)],
      [-0.36, 6.95 + legLift, chestMalaZ(-0.36, 6.95 + legLift)],
      [0.0, 6.80 + legLift, chestMalaZ(0, 6.80 + legLift)],
      [0.36, 6.95 + legLift, chestMalaZ(0.36, 6.95 + legLift)],
      [0.72, 7.45 + legLift, chestMalaZ(0.72, 7.45 + legLift)],
      [0.84, 8.48 + legLift, 0.24],
    ],
    0,
    0.078,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // 3. Long Hanging Chest Mala #1 (paired vertical-drape look matching image_250823dd.png)
  addSculptedRudrakshaMala(
    group,
    [
      [-0.94, 8.34 + legLift, 0.22],
      [-0.82, 6.82 + legLift, chestMalaZ(-0.82, 6.82 + legLift)],
      [-0.48, 5.25 + legLift, chestMalaZ(-0.48, 5.25 + legLift)],
      [0.0, 4.76 + legLift, chestMalaZ(0, 4.76 + legLift)],
      [0.48, 5.25 + legLift, chestMalaZ(0.48, 5.25 + legLift)],
      [0.82, 6.82 + legLift, chestMalaZ(0.82, 6.82 + legLift)],
      [0.94, 8.34 + legLift, 0.22],
    ],
    0,
    0.084,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // 4. Outer Paired Long Hanging Chest Mala #2
  addSculptedRudrakshaMala(
    group,
    [
      [-1.08, 8.20 + legLift, 0.18],
      [-0.96, 6.52 + legLift, chestMalaZ(-0.96, 6.52 + legLift)],
      [-0.60, 4.90 + legLift, chestMalaZ(-0.60, 4.90 + legLift)],
      [0.0, 4.32 + legLift, chestMalaZ(0, 4.32 + legLift)],
      [0.60, 4.90 + legLift, chestMalaZ(0.60, 4.90 + legLift)],
      [0.96, 6.52 + legLift, chestMalaZ(0.96, 6.52 + legLift)],
      [1.08, 8.20 + legLift, 0.18],
    ],
    0,
    0.084,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // -------------------------------------------------------------------------
  // F. SERENE SCULPTED HEAD, FACE, KUNDALAS, JATA MUKUT, MOON & SPIRE
  // -------------------------------------------------------------------------
  const headBaseY = 9.22 + legLift;
  const headMesh = new THREE.Mesh(buildSculptedShivaHeadGeometry(headBaseY), faceSkinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  group.add(headMesh);

  // Subtle 3D Trinetra jewel centered in middle Tripundra line (v = 0.672)
  const trinetraBoss = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mats.crimsonGateMat);
  trinetraBoss.scale.set(0.48, 1.15, 0.30);
  trinetraBoss.position.set(0, headBaseY + 1.90, 1.046);
  trinetraBoss.rotation.x = -0.34;
  group.add(trinetraBoss);

  // Anatomical Ears & Prominent Brass Kundalas
  for (const sx of [-1, 1]) {
    const earShape = new THREE.Shape();
    earShape.moveTo(0, -0.34);
    earShape.bezierCurveTo(0.18, -0.36, 0.24, -0.14, 0.22, 0.14);
    earShape.bezierCurveTo(0.20, 0.36, -0.02, 0.40, -0.10, 0.24);
    earShape.quadraticCurveTo(-0.14, -0.04, 0, -0.34);
    const earGeo = ensureVertexColor(
      new THREE.ExtrudeGeometry(earShape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.03,
        bevelSegments: 2,
      }),
      0.95,
      0.95,
      0.95,
    );
    earGeo.translate(0, 0, -0.045);
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(sx * 0.91, headBaseY + 0.98, 0.06);
    ear.rotation.y = sx * 1.32;
    ear.rotation.x = -0.12;
    ear.castShadow = true;
    group.add(ear);

    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.052, 10, 24), kundalaBrassMat);
    kundala.rotation.y = sx * 0.20;
    kundala.position.set(sx * 0.98, headBaseY + 0.50, 0.14);
    group.add(kundala);
  }

  // Coiled Jata Topknot Chignon Bun
  const bunPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.72, 0.28),
    new THREE.Vector2(0.64, 0.60),
    new THREE.Vector2(0.54, 0.92),
    new THREE.Vector2(0.38, 1.15),
    new THREE.Vector2(0.0, 1.24),
  ];
  const bunGeo = new THREE.LatheGeometry(bunPts, 32);
  weldLatheSeamNormals(bunGeo, 32);
  const topknotBun = new THREE.Mesh(bunGeo, hairMat);
  topknotBun.position.set(0, headBaseY + 2.34, 0.04);
  topknotBun.castShadow = true;
  group.add(topknotBun);

  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.66 - c * 0.08, 0.125 - c * 0.015, 10, 26),
      hairMat,
    );
    coil.rotation.x = Math.PI * 0.5;
    coil.rotation.y = (c % 2 === 0 ? 1 : -1) * 0.12;
    coil.position.set(0, headBaseY + 2.52 + c * 0.30, 0.05);
    group.add(coil);
  }
  addSculptedRudrakshaMala(
    group,
    [
      [-0.74, headBaseY + 2.40, 0.12],
      [-0.46, headBaseY + 2.40, 0.60],
      [0, headBaseY + 2.40, 0.76],
      [0.46, headBaseY + 2.40, 0.60],
      [0.74, headBaseY + 2.40, 0.12],
    ],
    0,
    0.058,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // Slender Metallic Ganga Finial Spire
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 0.20, 12), mats.silverMoonMat);
  spireBase.position.set(0, headBaseY + 3.64, 0.04);
  const spireRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 1.32, 10), mats.silverMoonMat);
  spireRod.position.set(0, headBaseY + 4.30, 0.04);
  const spireFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.080, 0), mats.silverMoonMat);
  spireFinial.scale.set(0.75, 1.55, 0.75);
  spireFinial.position.set(0, headBaseY + 4.95, 0.04);
  group.add(spireBase, spireRod, spireFinial);

  // White-Silver Crescent Moon (Chandrama)
  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 0.62, -Math.PI * 0.66, Math.PI * 0.66, false);
  moonShape.absarc(-0.22, 0, 0.49, Math.PI * 0.60, -Math.PI * 0.60, true);
  moonShape.closePath();
  const moonGeo = new THREE.ExtrudeGeometry(moonShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 18,
  });
  moonGeo.translate(0, 0, -0.06);
  const moonCrescent = new THREE.Mesh(moonGeo, moonPearlMat);
  moonCrescent.position.set(-0.68, headBaseY + 2.78, 0.28);
  moonCrescent.rotation.set(0.06, -0.18, 0.50);
  moonCrescent.castShadow = true;
  group.add(moonCrescent);

  // Flowing Wavy Sculpted Jata Hair Locks draping cleanly behind ears & fanning over shoulders
  for (const sx of [-1, 1]) {
    const hairStrands: Array<[number, number, number, number, number]> = [
      [0.74, 0.04, 1.12, 1.62, -0.06],
      [0.78, -0.16, 1.24, 1.88, -0.20],
      [0.70, -0.38, 1.32, 2.08, -0.38],
      [0.54, -0.58, 1.14, 1.78, -0.68],
      [0.34, -0.76, 0.72, 1.12, -0.90],
      [0.14, -0.84, 0.28, 0.46, -1.00],
    ];
    for (let li = 0; li < hairStrands.length; li++) {
      const [sX, sZ, mX, eX, eZ] = hairStrands[li];
      const waveOff = (li % 2 === 0 ? 1 : -1) * 0.08;
      const lock = createPlainLimb(
        [
          [sx * sX, headBaseY + 1.82 - li * 0.05, sZ],
          [sx * mX, 9.75 + legLift, (sZ + eZ) * 0.5 + waveOff],
          [sx * (mX + eX) * 0.54, 8.65 + legLift, eZ - waveOff],
          [sx * eX, 7.82 + legLift + li * 0.08, eZ + 0.06],
        ],
        0.24,
        0.12,
        hairMat,
        14,
        10,
        0.045,
      );
      group.add(lock);
    }
  }

  // -------------------------------------------------------------------------
  // G. VASUKI KING COBRA DOUBLE-COIL AROUND NECK & CHEEK-HIGH HOOD
  // -------------------------------------------------------------------------
  const vasukiBody = buildSculptedSplineLimb(
    [
      [1.14, 8.36 + legLift, -0.58],
      [1.30, 8.62 + legLift, 0.22],
      [0.74, 8.70 + legLift, 0.88],
      [0.0, 8.56 + legLift, 1.00],
      [-0.74, 8.62 + legLift, 0.86],
      [-1.22, 8.76 + legLift, 0.34],
      [-0.90, 8.88 + legLift, -0.40],
      [0.0, 8.90 + legLift, -0.54],
      [0.98, 8.84 + legLift, 0.35],
      [0.0, 8.74 + legLift, 1.06],
      [-0.95, 8.78 + legLift, 0.78],
      [-1.36, 9.10 + legLift, 0.54],
      [-1.44, 9.65 + legLift, 0.56],
      [-1.44, 10.05 + legLift, 0.62],
    ],
    (t, theta) => {
      const rBase = t < 0.78 ? 0.20 : THREE.MathUtils.lerp(0.20, 0.145, (t - 0.78) / 0.22);
      const r = rBase * (1 + Math.cos(theta * 2) * 0.06);
      return { rx: r, rz: r, shade: 1.0 };
    },
    48,
    12,
    true,
  );
  const vasukiMesh = new THREE.Mesh(vasukiBody, vasukiMat);
  vasukiMesh.castShadow = true;
  group.add(vasukiMesh);

  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(0, -0.50);
  hoodShape.bezierCurveTo(0.42, -0.34, 0.52, 0.16, 0.26, 0.50);
  hoodShape.quadraticCurveTo(0, 0.66, -0.26, 0.50);
  hoodShape.bezierCurveTo(-0.52, 0.16, -0.42, -0.34, 0, -0.50);

  const hoodBackGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 2,
    curveSegments: 12,
  });
  hoodBackGeo.translate(0, 0, -0.055);
  const cobraHoodBack = new THREE.Mesh(hoodBackGeo, vasukiMat);
  cobraHoodBack.position.set(-1.44, 10.14 + legLift, 0.62);
  cobraHoodBack.rotation.y = 0.34;
  cobraHoodBack.castShadow = true;

  const hoodFront = new THREE.Mesh(new THREE.ShapeGeometry(hoodShape, 12), cobraHoodFrontMat);
  hoodFront.scale.set(0.84, 0.86, 1.0);
  hoodFront.position.set(-1.40, 10.14 + legLift, 0.748);
  hoodFront.rotation.y = 0.34;

  const cobraHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), vasukiMat);
  cobraHead.scale.set(0.92, 0.68, 1.48);
  cobraHead.position.set(-1.38, 10.52 + legLift, 0.84);
  cobraHead.rotation.y = 0.28;
  cobraHead.rotation.x = 0.12;
  for (const cx of [-1, 1]) {
    const cEye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), tigerAmberEyeMat);
    cEye.position.set(-1.38 + cx * 0.095, 10.56 + legLift, 0.94);
    group.add(cEye);
  }
  group.add(cobraHoodBack, hoodFront, cobraHead);

  // -------------------------------------------------------------------------
  // H. ANATOMICAL ARMS, DOUBLE WRIST BANDS & CARBON-COPY HANDS
  // -------------------------------------------------------------------------
  const rightArmPts: Array<[number, number, number]> = [
    [-2.14, 7.62 + legLift, 0.06],
    [-2.62, 6.45 + legLift, 0.16],
    [-2.88, 5.45 + legLift, 0.34],
    [-2.86, 6.52 + legLift, 0.96],
    [-2.82, 7.72 + legLift, 1.24],
  ];
  const rightArmRadius = (t: number) => {
    const elbowPinch = 1 - 0.06 * Math.exp(-Math.pow((t - 0.48) / 0.10, 2));
    const bicep = Math.exp(-Math.pow((t - 0.24) / 0.15, 2)) * 0.10;
    const forearm = Math.exp(-Math.pow((t - 0.66) / 0.14, 2)) * 0.08;
    return THREE.MathUtils.lerp(0.68, 0.34, t) * elbowPinch + bicep + forearm;
  };
  const rightArmGeo = buildSculptedSplineLimb(
    rightArmPts,
    (t, theta) => {
      const r = rightArmRadius(t);
      const shade = 0.94 + Math.sin(theta) * 0.06;
      return { rx: r * 1.04, rz: r * 0.95, shade };
    },
    34,
    20,
    true,
  );
  const rightArm = new THREE.Mesh(rightArmGeo, skinMat);
  rightArm.castShadow = true;
  rightArm.receiveShadow = true;
  group.add(rightArm);

  addArmCurveBand(group, rightArmPts, 0.24, rightArmRadius(0.24), 0.056, rudrakshaMat, kundalaBrassMat);
  addArmCurveBand(group, rightArmPts, 0.91, rightArmRadius(0.91), 0.052, rudrakshaMat, kundalaBrassMat);
  addArmCurveBand(group, rightArmPts, 0.96, rightArmRadius(0.96), 0.052, rudrakshaMat, kundalaBrassMat);

  // Right Abhaya Hand (`image_250823dd.png`: unified pale cream-alabaster palm & fingers)
  const palmCenter = new THREE.Vector3(-2.82, 8.30 + legLift, 1.24);
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.30, -0.44);
  palmShape.bezierCurveTo(-0.39, -0.18, -0.40, 0.18, -0.34, 0.44);
  palmShape.quadraticCurveTo(0.0, 0.54, 0.34, 0.44);
  palmShape.bezierCurveTo(0.40, 0.18, 0.39, -0.18, 0.30, -0.44);
  palmShape.quadraticCurveTo(0.0, -0.52, -0.30, -0.44);
  const palmGeo = ensureVertexColor(
    new THREE.ExtrudeGeometry(palmShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.055,
      bevelSegments: 3,
      curveSegments: 14,
    }),
    0.97,
    0.97,
    0.97,
  );
  palmGeo.translate(0, 0, -0.08);
  const rightHandBack = new THREE.Mesh(palmGeo, skinMat);
  rightHandBack.position.copy(palmCenter);
  rightHandBack.castShadow = true;

  const omPalmDisc = new THREE.Mesh(new THREE.CircleGeometry(0.37, 28), omPalmMat);
  omPalmDisc.scale.set(0.96, 1.16, 1.0);
  omPalmDisc.position.set(palmCenter.x, palmCenter.y + 0.01, palmCenter.z + 0.156);

  const thenarGeo = ensureVertexColor(new THREE.SphereGeometry(0.20, 14, 12), 0.98, 0.98, 0.98);
  const thenarPad = new THREE.Mesh(thenarGeo, palmCreamMat);
  thenarPad.scale.set(0.78, 1.35, 0.58);
  thenarPad.position.set(palmCenter.x + 0.28, palmCenter.y - 0.12, palmCenter.z + 0.07);
  thenarPad.rotation.z = -0.32;
  thenarPad.castShadow = true;
  group.add(rightHandBack, omPalmDisc, thenarPad);

  const fingerSpecs: Array<[number, number, number, number]> = [
    [-0.27, 0.42, 0.62, -0.05],
    [-0.09, 0.47, 0.78, -0.02],
    [0.09, 0.49, 0.85, 0.00],
    [0.27, 0.45, 0.78, 0.02],
  ];
  for (const [fx, fy, len, lean] of fingerSpecs) {
    const fGeo = buildSculptedSplineLimb(
      [
        [palmCenter.x + fx, palmCenter.y + fy, palmCenter.z + 0.02],
        [palmCenter.x + fx + lean * 0.5, palmCenter.y + fy + len * 0.52, palmCenter.z + 0.05],
        [palmCenter.x + fx + lean, palmCenter.y + fy + len, palmCenter.z + 0.07],
      ],
      (t) => {
        const knuckle = Math.exp(-Math.pow((t - 0.38) / 0.14, 2)) * 0.008;
        const r = THREE.MathUtils.lerp(0.088, 0.054, t) + knuckle;
        return { rx: r, rz: r * 0.88, shade: 1.0 };
      },
      12,
      10,
      true,
    );
    const fMesh = new THREE.Mesh(fGeo, palmCreamMat);
    fMesh.castShadow = true;
    group.add(fMesh);
  }

  const rThumbGeo = buildSculptedSplineLimb(
    [
      [palmCenter.x + 0.30, palmCenter.y - 0.24, palmCenter.z + 0.05],
      [palmCenter.x + 0.46, palmCenter.y + 0.06, palmCenter.z + 0.11],
      [palmCenter.x + 0.55, palmCenter.y + 0.38, palmCenter.z + 0.14],
    ],
    (t) => {
      const r = THREE.MathUtils.lerp(0.105, 0.065, t);
      return { rx: r, rz: r * 0.90, shade: 1.0 };
    },
    12,
    10,
    true,
  );
  const rThumb = new THREE.Mesh(rThumbGeo, palmCreamMat);
  rThumb.castShadow = true;
  group.add(rThumb);

  // Left Arm (+X) Gripping Trishul Shaft at (4.42, 8.20 + legLift, 1.18)
  const leftArmPts: Array<[number, number, number]> = [
    [2.14, 7.62 + legLift, 0.06],
    [2.72, 6.45 + legLift, 0.16],
    [3.12, 5.56 + legLift, 0.36],
    [3.78, 6.82 + legLift, 0.86],
    [4.24, 7.82 + legLift, 1.14],
  ];
  const leftArmRadius = (t: number) => {
    const elbowPinch = 1 - 0.06 * Math.exp(-Math.pow((t - 0.46) / 0.10, 2));
    const bicep = Math.exp(-Math.pow((t - 0.24) / 0.15, 2)) * 0.09;
    const forearm = Math.exp(-Math.pow((t - 0.68) / 0.14, 2)) * 0.08;
    return THREE.MathUtils.lerp(0.68, 0.34, t) * elbowPinch + bicep + forearm;
  };
  const leftArmGeo = buildSculptedSplineLimb(
    leftArmPts,
    (t, theta) => {
      const r = leftArmRadius(t);
      const shade = 0.93 + Math.sin(theta) * 0.06;
      return { rx: r * 1.04, rz: r * 0.95, shade };
    },
    34,
    20,
    true,
  );
  const leftArm = new THREE.Mesh(leftArmGeo, skinMat);
  leftArm.castShadow = true;
  leftArm.receiveShadow = true;
  group.add(leftArm);

  addArmCurveBand(group, leftArmPts, 0.24, leftArmRadius(0.24), 0.056, rudrakshaMat, kundalaBrassMat);
  addArmCurveBand(group, leftArmPts, 0.93, leftArmRadius(0.93), 0.052, rudrakshaMat, kundalaBrassMat);

  // Left Gripping Hand & 4 Pale Sky-Blue Fingers Wrapping Horizontally Around Trishul Staff
  const gripY = 8.20 + legLift;
  const leftPalmGeo = ensureVertexColor(new THREE.SphereGeometry(0.32, 16, 12), 0.97, 0.97, 0.97);
  const leftPalm = new THREE.Mesh(leftPalmGeo, skinMat);
  leftPalm.scale.set(0.84, 1.18, 0.88);
  leftPalm.position.set(4.28, gripY, 1.16);
  leftPalm.castShadow = true;
  group.add(leftPalm);

  for (let f = 0; f < 4; f++) {
    const fy = gripY - 0.20 + f * 0.145;
    const curledGeo = buildSculptedSplineLimb(
      [
        [4.24, fy, 1.14],
        [4.40, fy, 1.38],
        [4.60, fy - 0.01, 1.24],
        [4.56, fy - 0.02, 1.02],
      ],
      (t) => {
        const r = THREE.MathUtils.lerp(0.072, 0.054, t);
        return { rx: r, rz: r * 0.92, shade: 1.0 };
      },
      12,
      8,
      true,
    );
    const curled = new THREE.Mesh(curledGeo, skinMat);
    curled.castShadow = true;
    group.add(curled);
  }
  const leftThumbGeo = ensureVertexColor(new THREE.CapsuleGeometry(0.072, 0.28, 6, 8), 0.98, 0.98, 0.98);
  const leftThumb = new THREE.Mesh(leftThumbGeo, skinMat);
  leftThumb.position.set(4.24, gripY + 0.27, 1.32);
  leftThumb.rotation.z = -0.62;
  leftThumb.castShadow = true;
  group.add(leftThumb);

  // -------------------------------------------------------------------------
  // I. ICONIC PUMDIKOT TRISHUL (EXACT HAMMERED-GOLD STEPPED SILHOUETTE!)
  // -------------------------------------------------------------------------
  const trishulGroup = new THREE.Group();
  trishulGroup.position.set(4.42, 1.20, 1.18);

  const staffTopLocalY = 13.85;
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.145, staffTopLocalY, 20),
    trishulShaftMat,
  );
  staff.position.y = staffTopLocalY * 0.5;
  staff.castShadow = true;
  trishulGroup.add(staff);

  for (const ry of [1.2, 3.6, 6.2, 8.8, 11.4, 13.55]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.045, 8, 18), tridentGoldMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    trishulGroup.add(ring);
  }

  // Tied Damaru directly above left hand grip (`image_250823dd.png`)
  const damaruLocalY = gripY - 1.20 + 0.72;
  const staffDamaru = createDetailedDamaruGroup(
    mats.carvedTimberMat,
    mats.ivoryMat,
    kundalaBrassMat,
    mats.crimsonGateMat,
    0.88,
  );
  staffDamaru.position.set(0, damaruLocalY, 0.16);
  staffDamaru.rotation.z = Math.PI * 0.5;
  const sdStrap = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.046, 8, 16), mats.crimsonGateMat);
  sdStrap.rotation.x = Math.PI * 0.5;
  sdStrap.position.set(0, damaruLocalY, 0.06);
  trishulGroup.add(staffDamaru, sdStrap);

  // Turned Lotus Calyx Socket & Wide Golden Base Ring
  const calyxPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.46, 0.58),
    new THREE.Vector2(0.22, 0.74),
    new THREE.Vector2(0.0, 0.74),
  ];
  const calyxGeo = new THREE.LatheGeometry(calyxPts, 24);
  weldLatheSeamNormals(calyxGeo, 24);
  const calyx = new THREE.Mesh(calyxGeo, tridentGoldMat);
  calyx.position.y = staffTopLocalY - 0.25;
  trishulGroup.add(calyx);

  // Broad Faceted Central Spearhead with Tall Oval Crimson Ruby Emblem
  const tridentBaseY = staffTopLocalY + 0.36;
  const centerBladeShape = new THREE.Shape();
  centerBladeShape.moveTo(0, 0);
  centerBladeShape.bezierCurveTo(0.44, 0.52, 0.46, 1.44, 0.22, 2.38);
  centerBladeShape.quadraticCurveTo(0.08, 2.98, 0, 3.44);
  centerBladeShape.quadraticCurveTo(-0.08, 2.98, -0.22, 2.38);
  centerBladeShape.bezierCurveTo(-0.46, 1.44, -0.44, 0.52, 0, 0);
  const centerBladeGeo = new THREE.ExtrudeGeometry(centerBladeShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.095,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 18,
  });
  centerBladeGeo.translate(0, 0, -0.07);
  const centerBlade = new THREE.Mesh(centerBladeGeo, tridentGoldMat);
  centerBlade.position.y = tridentBaseY;
  centerBlade.castShadow = true;

  // Raised golden spine rib down center spearhead for crisp specular edge
  const spineRib = createPlainLimb(
    [
      [0, tridentBaseY + 1.05, 0],
      [0, tridentBaseY + 2.20, 0],
      [0, tridentBaseY + 3.38, 0],
    ],
    0.095,
    0.018,
    tridentGoldMat,
    10,
    4,
  );
  spineRib.scale.set(0.65, 1.0, 1.85);
  trishulGroup.add(spineRib);

  for (const sz of [-1, 1]) {
    const jewelBezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.048, 8, 20), tridentGoldMat);
    jewelBezel.scale.set(0.76, 1.28, 0.62);
    jewelBezel.position.set(0, tridentBaseY + 0.66, sz * 0.180);
    const jewelCore = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), mats.crimsonGateMat);
    jewelCore.scale.set(0.72, 1.24, 0.44);
    jewelCore.position.set(0, tridentBaseY + 0.66, sz * 0.188);
    trishulGroup.add(jewelBezel, jewelCore);
  }
  trishulGroup.add(centerBlade);

  // Broad Stepped Hammered-Gold U-Prongs matching exact silhouette in `image_250823dd.png`
  for (const sx of [-1, 1]) {
    const prongShape = new THREE.Shape();
    prongShape.moveTo(0, -0.14);
    prongShape.bezierCurveTo(sx * 0.92, -0.10, sx * 1.54, 0.36, sx * 1.54, 1.18);
    prongShape.lineTo(sx * 1.44, 1.32); // subtle carved outer shoulder step
    prongShape.bezierCurveTo(sx * 1.52, 1.88, sx * 1.24, 2.46, sx * 0.80, 2.86);
    prongShape.bezierCurveTo(sx * 1.02, 2.34, sx * 1.14, 1.80, sx * 1.10, 1.20);
    prongShape.bezierCurveTo(sx * 1.06, 0.58, sx * 0.62, 0.18, 0, 0.18);
    prongShape.closePath();

    const prongGeo = new THREE.ExtrudeGeometry(prongShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.055,
      bevelSegments: 3,
      curveSegments: 24,
    });
    prongGeo.translate(0, 0, -0.06);
    const prongMesh = new THREE.Mesh(prongGeo, tridentGoldMat);
    prongMesh.position.y = tridentBaseY + 0.08;
    prongMesh.castShadow = true;
    trishulGroup.add(prongMesh);
  }

  group.add(trishulGroup);

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, animatedNodes };
}
