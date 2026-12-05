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
 * Luminous celestial powder-sky-blue skin texture matching the real Pokhara
 * Pumdikot Mahadev statue (`image_250823dd.png`), with alabaster highlights
 * and subtle stone-plaster Vibhuti mottling.
 */
function buildShivaBodySkinTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-shiva-skin-v7-map', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const g = ctx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0.0, '#bae0f5');
    g.addColorStop(0.42, '#9ed0ee');
    g.addColorStop(0.82, '#82bce0');
    g.addColorStop(1.0, '#6aa6d0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle weathered stone-paint Vibhuti & sculpted mineral mottling
    for (let i = 0; i < 620; i++) {
      const cx = hash2d(i, 7, 17) * 1024;
      const cy = hash2d(i, 13, 29) * 1024;
      const rad = 24 + hash2d(i, 19, 31) * 76;
      const rg = ctx.createRadialGradient(cx, cy, 3, cx, cy, rad);
      if (i % 3 === 0) {
        rg.addColorStop(0, 'rgba(236, 248, 255, 0.24)');
      } else if (i % 3 === 1) {
        rg.addColorStop(0, 'rgba(54, 106, 156, 0.14)');
      } else {
        rg.addColorStop(0, 'rgba(208, 232, 246, 0.16)');
      }
      rg.addColorStop(1, 'rgba(158, 208, 238, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // Fine painted stone micro-grain
    for (let i = 0; i < 5200; i++) {
      const gx = hash2d(i, 5, 41) * 1024;
      const gy = hash2d(i, 11, 43) * 1024;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(32, 68, 108, 0.05)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-shiva-skin-v7-normal', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const sx = hash2d(i, 3, 53) * 512;
      const sy = hash2d(i, 11, 59) * 512;
      const v = 120 + Math.round(hash2d(i, 17, 61) * 16);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(sx, sy, 2, 2);
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 0.42));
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

/** Shared anatomical UV/parametric coordinates so 3D facial meshes and 2D maps align identically. */
const SHIVA_FACE_SPEC = {
  vChin: 0.148,
  vMentolabial: 0.212,
  vLowerLip: 0.244,
  vLipPart: 0.268,
  vUpperLip: 0.292,
  vPhiltrum: 0.326,
  vNoseBase: 0.365,
  vNoseTip: 0.395,
  vCheekbone: 0.455,
  vEye: 0.530,
  thetaEye: 0.345,
  vBrow: 0.625,
  vTripundra: 0.728,
  vHairline: 0.836,
} as const;

/**
 * High-Resolution 2048x2048 Portrait Albedo + 1024x1024 Normal & Roughness Maps for
 * Shiva's face matching `image_250823dd.png`: broad serene luminous ice-blue center face
 * tapering smoothly to rich sky-cerulean sides/neck, crisp 3-band chalk-white Tripundra,
 * horizontal almond Trinetra, bold arched black eyebrows, smooth sculpted nose, calm
 * smiling rose-plum lips, and natural feathered hairline.
 */
function buildShivaFaceTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-shiva-face-v9-map', () => {
    const made = makeCanvas(2048, 2048);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const W = 2048;
    const H = 2048;

    const xAt = (theta: number) => faceThetaToU(theta) * W;
    const yAt = (v: number) => H * (1 - v);

    // Rich painted sky-cerulean stone base matching `image_250823dd.png` (never chalky white!)
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0.0, '#181412');
    bg.addColorStop(0.15, '#1e1916');
    bg.addColorStop(0.18, '#7ab9df');
    bg.addColorStop(0.45, '#92c9e8');
    bg.addColorStop(0.72, '#82bee2');
    bg.addColorStop(0.86, '#5c9bc8');
    bg.addColorStop(1.0, '#457fae');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Smooth lateral cerulean shading along outer cheeks, temples & jaw
    const sideShadow = ctx.createLinearGradient(xAt(-1.15), 0, xAt(1.15), 0);
    sideShadow.addColorStop(0.0, 'rgba(38, 82, 126, 0.58)');
    sideShadow.addColorStop(0.20, 'rgba(64, 122, 174, 0.24)');
    sideShadow.addColorStop(0.38, 'rgba(138, 198, 232, 0.0)');
    sideShadow.addColorStop(0.62, 'rgba(138, 198, 232, 0.0)');
    sideShadow.addColorStop(0.80, 'rgba(64, 122, 174, 0.24)');
    sideShadow.addColorStop(1.0, 'rgba(38, 82, 126, 0.58)');
    ctx.fillStyle = sideShadow;
    ctx.fillRect(0, yAt(0.88), W, H * 0.88);

    // Subtle soft sky-blue center warmth (keeps forehead & cheeks saturated so Tripundra pops!)
    const midFaceGlow = ctx.createRadialGradient(
      xAt(0),
      yAt(0.47),
      60,
      xAt(0),
      yAt(0.47),
      420,
    );
    midFaceGlow.addColorStop(0, 'rgba(182, 224, 246, 0.34)');
    midFaceGlow.addColorStop(0.6, 'rgba(156, 208, 238, 0.16)');
    midFaceGlow.addColorStop(1, 'rgba(138, 198, 232, 0)');
    ctx.fillStyle = midFaceGlow;
    ctx.fillRect(xAt(-0.90), yAt(0.76), xAt(0.90) - xAt(-0.90), 920);

    // Clean balanced malar warmth & subtle upper-lid crease shading
    for (const sx of [-1, 1]) {
      const ex = xAt(sx * SHIVA_FACE_SPEC.thetaEye);
      const ey = yAt(SHIVA_FACE_SPEC.vEye);

      const cheekHi = ctx.createRadialGradient(
        xAt(sx * 0.44),
        yAt(SHIVA_FACE_SPEC.vCheekbone),
        20,
        xAt(sx * 0.44),
        yAt(SHIVA_FACE_SPEC.vCheekbone),
        155,
      );
      cheekHi.addColorStop(0, 'rgba(196, 232, 250, 0.26)');
      cheekHi.addColorStop(0.6, 'rgba(164, 212, 240, 0.12)');
      cheekHi.addColorStop(1, 'rgba(138, 198, 232, 0)');
      ctx.fillStyle = cheekHi;
      ctx.fillRect(xAt(sx * 0.44) - 170, yAt(SHIVA_FACE_SPEC.vCheekbone) - 170, 340, 340);

      // Gentle upper orbital shading right under brow bone
      const lidShadow = ctx.createRadialGradient(ex - sx * 10, ey - 32, 10, ex, ey - 20, 88);
      lidShadow.addColorStop(0, 'rgba(46, 88, 134, 0.26)');
      lidShadow.addColorStop(1, 'rgba(138, 198, 232, 0)');
      ctx.fillStyle = lidShadow;
      ctx.fillRect(ex - 96, ey - 108, 192, 130);
    }

    // Subtle matte stone plaster micro-grain across face
    for (let i = 0; i < 3600; i++) {
      const gx = xAt(-0.95) + hash2d(i, 3, 211) * (xAt(0.95) - xAt(-0.95));
      const gy = yAt(0.84) + hash2d(i, 7, 223) * (yAt(0.12) - yAt(0.84));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(205, 236, 252, 0.04)' : 'rgba(38, 76, 118, 0.04)';
      ctx.fillRect(gx, gy, 3, 3);
    }

    // Classical Straight Nose Shading: subtle sky-blue bridge tone (NO white stripe!)
    const noseBridgeGrad = ctx.createRadialGradient(xAt(0), yAt(0.46), 12, xAt(0), yAt(0.46), 140);
    noseBridgeGrad.addColorStop(0, 'rgba(194, 230, 250, 0.24)');
    noseBridgeGrad.addColorStop(0.6, 'rgba(170, 216, 242, 0.12)');
    noseBridgeGrad.addColorStop(1, 'rgba(138, 198, 232, 0)');
    ctx.fillStyle = noseBridgeGrad;
    ctx.fillRect(xAt(-0.14), yAt(0.58), xAt(0.14) - xAt(-0.14), yAt(0.36) - yAt(0.58));

    for (const sx of [-1, 1]) {
      const nSide = ctx.createLinearGradient(xAt(sx * 0.05), 0, xAt(sx * 0.17), 0);
      nSide.addColorStop(0, 'rgba(138, 198, 232, 0)');
      nSide.addColorStop(0.45, 'rgba(48, 92, 136, 0.16)');
      nSide.addColorStop(1, 'rgba(138, 198, 232, 0)');
      ctx.fillStyle = nSide;
      ctx.fillRect(
        Math.min(xAt(sx * 0.05), xAt(sx * 0.17)),
        yAt(0.56),
        Math.abs(xAt(sx * 0.17) - xAt(sx * 0.05)),
        yAt(0.36) - yAt(0.56),
      );

      // Soft alar wing contour
      ctx.strokeStyle = 'rgba(42, 82, 124, 0.28)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(xAt(sx * 0.132), yAt(0.376), 20, sx > 0 ? -0.30 : Math.PI - 0.80, sx > 0 ? 0.80 : Math.PI + 0.30);
      ctx.stroke();

      // Subtle recessed underside nostril tone
      const nostrilGrad = ctx.createRadialGradient(
        xAt(sx * 0.072),
        yAt(0.358),
        2,
        xAt(sx * 0.072),
        yAt(0.358),
        14,
      );
      nostrilGrad.addColorStop(0, 'rgba(22, 46, 74, 0.44)');
      nostrilGrad.addColorStop(0.65, 'rgba(42, 78, 116, 0.22)');
      nostrilGrad.addColorStop(1, 'rgba(62, 108, 150, 0)');
      ctx.fillStyle = nostrilGrad;
      ctx.beginPath();
      ctx.ellipse(xAt(sx * 0.072), yAt(0.358), 13, 6.5, sx * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft under-nose shadow & subtle philtrum
    const underNose = ctx.createRadialGradient(xAt(0), yAt(0.346), 4, xAt(0), yAt(0.346), 48);
    underNose.addColorStop(0, 'rgba(42, 82, 124, 0.16)');
    underNose.addColorStop(1, 'rgba(138, 198, 232, 0)');
    ctx.fillStyle = underNose;
    ctx.fillRect(xAt(0) - 54, yAt(0.346) - 36, 108, 72);

    ctx.fillStyle = 'rgba(48, 90, 132, 0.12)';
    ctx.beginPath();
    ctx.ellipse(xAt(0), yAt(SHIVA_FACE_SPEC.vPhiltrum), 10, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Natural Temple-Arching Hairline (`image_250823dd.png`: tall open forehead, clean side temples)
    ctx.fillStyle = '#1c1714';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, yAt(0.50));
    ctx.bezierCurveTo(xAt(1.06), yAt(0.56), xAt(0.86), yAt(0.75), xAt(0.66), yAt(0.818));
    ctx.quadraticCurveTo(xAt(0.32), yAt(0.844), xAt(0.0), yAt(0.836));
    ctx.quadraticCurveTo(xAt(-0.32), yAt(0.844), xAt(-0.66), yAt(0.818));
    ctx.bezierCurveTo(xAt(-0.86), yAt(0.75), xAt(-1.06), yAt(0.56), 0, yAt(0.50));
    ctx.closePath();
    ctx.fill();

    // Fine hair wisps along hairline boundary
    for (let i = -150; i <= 150; i++) {
      const th = (i / 150) * 0.98;
      const hx = xAt(th);
      const archBase =
        Math.abs(th) < 0.66
          ? 0.836 + Math.sin((Math.abs(th) / 0.66) * Math.PI) * 0.010 - Math.abs(th) * 0.022
          : 0.818 - (Math.abs(th) - 0.66) * 0.72;
      const hy = yAt(archBase);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(52, 43, 36, 0.82)' : 'rgba(22, 18, 15, 0.76)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 54);
      ctx.quadraticCurveTo(hx + Math.sin(i * 0.7) * 6, hy - 16, hx + Math.cos(i * 1.1) * 3.5, hy + 8);
      ctx.stroke();
    }

    // Crisp, Distinct 3-Band Chalk-White Tripundra (52px apart so sky-blue forehead stays clear between bars!)
    const fyBase = yAt(SHIVA_FACE_SPEC.vTripundra);
    for (let t = 0; t < 3; t++) {
      const yy = fyBase + (t - 1) * 52;
      // Subtle slate-blue crisp edge so each white band separates cleanly at distance
      ctx.strokeStyle = 'rgba(32, 72, 114, 0.42)';
      ctx.lineWidth = 21;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xAt(-0.48), yy + 3);
      ctx.quadraticCurveTo(xAt(0), yy - 6, xAt(0.48), yy + 3);
      ctx.stroke();

      // Pure chalk-white Vibhuti bar
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(xAt(-0.48), yy + 2);
      ctx.quadraticCurveTo(xAt(0), yy - 7, xAt(0.48), yy + 2);
      ctx.stroke();
    }

    // Detailed Horizontal Almond Trinetra (Third Eye) centered cleanly inside Tripundra
    const tx = xAt(0);
    const ty = fyBase - 4;
    ctx.fillStyle = '#0e1118';
    ctx.beginPath();
    ctx.moveTo(tx - 60, ty);
    ctx.bezierCurveTo(tx - 26, ty - 30, tx + 26, ty - 30, tx + 60, ty);
    ctx.bezierCurveTo(tx + 26, ty + 30, tx - 26, ty + 30, tx - 60, ty);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafd';
    ctx.beginPath();
    ctx.moveTo(tx - 50, ty);
    ctx.bezierCurveTo(tx - 20, ty - 21, tx + 20, ty - 21, tx + 50, ty);
    ctx.bezierCurveTo(tx + 20, ty + 21, tx - 20, ty + 21, tx - 50, ty);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#24140e';
    ctx.beginPath();
    ctx.arc(tx, ty, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#07090e';
    ctx.beginPath();
    ctx.arc(tx, ty, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(tx - 5, ty - 5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Bold, Confident, Nobly Arched Feathered Black Eyebrows & Soft Lid Crease
    for (const sx of [-1, 1]) {
      const ex = xAt(sx * SHIVA_FACE_SPEC.thetaEye);
      const ey = yAt(SHIVA_FACE_SPEC.vEye);

      // Sleek bold jet-black eyebrow arch (starting bold near nose bridge, sweeping proudly UP & OUT)
      ctx.fillStyle = '#090c12';
      ctx.beginPath();
      ctx.moveTo(xAt(sx * 0.095), yAt(0.576));
      ctx.quadraticCurveTo(xAt(sx * 0.340), yAt(0.662), xAt(sx * 0.575), yAt(0.606));
      ctx.quadraticCurveTo(xAt(sx * 0.590), yAt(0.599), xAt(sx * 0.575), yAt(0.594));
      ctx.quadraticCurveTo(xAt(sx * 0.340), yAt(0.628), xAt(sx * 0.104), yAt(0.610));
      ctx.closePath();
      ctx.fill();

      // Feathered hair strokes reinforcing brow edges
      for (let b = 0; b <= 76; b++) {
        const bt = b / 76;
        const bx = (1 - bt) * (1 - bt) * xAt(sx * 0.098) + 2 * (1 - bt) * bt * xAt(sx * 0.340) + bt * bt * xAt(sx * 0.575);
        const by = (1 - bt) * (1 - bt) * yAt(0.593) + 2 * (1 - bt) * bt * yAt(0.645) + bt * bt * yAt(0.600);
        const hLen = THREE.MathUtils.lerp(28, 10, Math.pow(bt, 1.35));
        ctx.strokeStyle = b % 3 === 0 ? '#06080c' : '#121620';
        ctx.lineWidth = THREE.MathUtils.lerp(5.2, 2.2, bt);
        ctx.beginPath();
        ctx.moveTo(bx, by + hLen * 0.42);
        ctx.lineTo(bx + sx * hLen * 0.48, by - hLen * 0.58);
        ctx.stroke();
      }

      // Clean subtle orbital crease curve above upper eyelid
      ctx.strokeStyle = 'rgba(38, 74, 114, 0.44)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(xAt(sx * 0.175), yAt(0.530));
      ctx.bezierCurveTo(xAt(sx * 0.26), yAt(0.578), xAt(sx * 0.43), yAt(0.582), xAt(sx * 0.520), yAt(0.540));
      ctx.stroke();

      // Dark kohl backdrop inside eye aperture behind 3D eyeball
      ctx.fillStyle = '#0c1018';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 86, 36, -sx * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }

    // Serene Smiling Sculpted Rose-Plum Lips (`image_250823dd.png`: broader calm closed smile!)
    const lx = xAt(0);
    const ly = yAt(SHIVA_FACE_SPEC.vLipPart);
    const lipW = Math.abs(xAt(0.258) - xAt(0));

    // Soft rose outer halo
    const lipAura = ctx.createRadialGradient(lx, ly, 18, lx, ly, lipW * 1.15);
    lipAura.addColorStop(0, 'rgba(116, 56, 68, 0.24)');
    lipAura.addColorStop(1, 'rgba(138, 198, 232, 0)');
    ctx.fillStyle = lipAura;
    ctx.fillRect(lx - lipW * 1.3, ly - 58, lipW * 2.6, 116);

    // Upper lip (Cupid's bow & warm rose-plum tone)
    const upperGrad = ctx.createLinearGradient(0, ly - 26, 0, ly + 4);
    upperGrad.addColorStop(0, '#62222c');
    upperGrad.addColorStop(1, '#82303c');
    ctx.fillStyle = upperGrad;
    ctx.beginPath();
    ctx.moveTo(lx - lipW, ly - 6);
    ctx.bezierCurveTo(lx - lipW * 0.48, ly - 25, lx - lipW * 0.18, ly - 30, lx, ly - 15);
    ctx.bezierCurveTo(lx + lipW * 0.18, ly - 30, lx + lipW * 0.48, ly - 25, lx + lipW, ly - 6);
    ctx.quadraticCurveTo(lx, ly + 8, lx - lipW, ly - 6);
    ctx.closePath();
    ctx.fill();

    // Lower lip (full serene cushion catching light)
    const lowerGrad = ctx.createLinearGradient(0, ly, 0, ly + 42);
    lowerGrad.addColorStop(0, '#722630');
    lowerGrad.addColorStop(0.42, '#a64450');
    lowerGrad.addColorStop(1, '#702630');
    ctx.fillStyle = lowerGrad;
    ctx.beginPath();
    ctx.moveTo(lx - lipW * 0.94, ly - 4);
    ctx.quadraticCurveTo(lx, ly + 9, lx + lipW * 0.94, ly - 4);
    ctx.bezierCurveTo(lx + lipW * 0.52, ly + 42, lx - lipW * 0.52, ly + 42, lx - lipW * 0.94, ly - 4);
    ctx.closePath();
    ctx.fill();

    // Subtle warm sheen on lower lip
    ctx.fillStyle = 'rgba(255, 224, 228, 0.28)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 19, lipW * 0.40, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp calm closed-mouth line curling gently UP into serene corners
    ctx.strokeStyle = '#330c12';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx - lipW * 1.03, ly - 8);
    ctx.bezierCurveTo(lx - lipW * 0.46, ly + 7, lx - lipW * 0.18, ly + 3, lx, ly + 5);
    ctx.bezierCurveTo(lx + lipW * 0.18, ly + 3, lx + lipW * 0.46, ly + 7, lx + lipW * 1.03, ly - 8);
    ctx.stroke();

    // Soft corner smile dimples
    for (const sx of [-1, 1]) {
      const cDimple = ctx.createRadialGradient(lx + sx * lipW, ly - 6, 2, lx + sx * lipW, ly - 6, 20);
      cDimple.addColorStop(0, 'rgba(42, 82, 124, 0.22)');
      cDimple.addColorStop(1, 'rgba(138, 198, 232, 0)');
      ctx.fillStyle = cDimple;
      ctx.fillRect(lx + sx * lipW - 24, ly - 26, 48, 48);
    }

    // Gentle mentolabial dip & subtle chin highlight (no stark white spot!)
    const mento = ctx.createRadialGradient(lx, yAt(SHIVA_FACE_SPEC.vMentolabial), 10, lx, yAt(SHIVA_FACE_SPEC.vMentolabial), 64);
    mento.addColorStop(0, 'rgba(44, 84, 126, 0.20)');
    mento.addColorStop(1, 'rgba(138, 198, 232, 0)');
    ctx.fillStyle = mento;
    ctx.fillRect(lx - 76, yAt(SHIVA_FACE_SPEC.vMentolabial) - 46, 152, 92);

    const chinGlow = ctx.createRadialGradient(lx, yAt(0.168), 10, lx, yAt(0.168), 86);
    chinGlow.addColorStop(0, 'rgba(196, 232, 250, 0.22)');
    chinGlow.addColorStop(1, 'rgba(138, 198, 232, 0)');
    ctx.fillStyle = chinGlow;
    ctx.fillRect(lx - 96, yAt(0.168) - 68, 192, 136);

    // Smooth, subtle neck transition shadow (zero sharp band lines!)
    const jawShadow = ctx.createLinearGradient(0, yAt(0.16), 0, yAt(0.0));
    jawShadow.addColorStop(0.0, 'rgba(42, 82, 126, 0.0)');
    jawShadow.addColorStop(0.55, 'rgba(42, 82, 126, 0.18)');
    jawShadow.addColorStop(1.0, 'rgba(42, 82, 126, 0.14)');
    ctx.fillStyle = jawShadow;
    ctx.fillRect(0, yAt(0.16), W, yAt(0.0) - yAt(0.16));

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-shiva-face-v8-normal', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    const W = 1024;
    const H = 1024;
    const xAt = (theta: number) => faceThetaToU(theta) * W;
    const yAt = (v: number) => H * (1 - v);

    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, W, H);

    // Subtle stone-plaster skin grain
    for (let i = 0; i < 6500; i++) {
      const sx = hash2d(i, 3, 241) * W;
      const sy = hash2d(i, 9, 251) * H;
      const v = 123 + Math.round(hash2d(i, 17, 257) * 9);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(sx, sy, 2, 2);
    }

    // Raised Tripundra Vibhuti bands
    const fyBase = yAt(SHIVA_FACE_SPEC.vTripundra);
    for (let t = 0; t < 3; t++) {
      const yy = fyBase + (t - 1) * 26;
      hCtx.strokeStyle = '#bcbcbc';
      hCtx.lineWidth = 8.0;
      hCtx.lineCap = 'round';
      hCtx.beginPath();
      hCtx.moveTo(xAt(-0.48), yy + 1);
      hCtx.quadraticCurveTo(xAt(0), yy - 3.5, xAt(0.48), yy + 1);
      hCtx.stroke();
    }

    // Raised Trinetra almond rim
    hCtx.strokeStyle = '#d4d4d4';
    hCtx.lineWidth = 3.5;
    hCtx.beginPath();
    hCtx.ellipse(xAt(0), fyBase - 2, 29, 14, 0, 0, Math.PI * 2);
    hCtx.stroke();

    // Raised eyebrow hair relief strokes
    for (const sx of [-1, 1]) {
      for (let b = 0; b <= 42; b++) {
        const bt = b / 42;
        const bx = (1 - bt) * (1 - bt) * xAt(sx * 0.098) + 2 * (1 - bt) * bt * xAt(sx * 0.340) + bt * bt * xAt(sx * 0.575);
        const by = (1 - bt) * (1 - bt) * yAt(0.593) + 2 * (1 - bt) * bt * yAt(0.645) + bt * bt * yAt(0.600);
        const hLen = THREE.MathUtils.lerp(14, 5, bt);
        hCtx.strokeStyle = '#bcbcbc';
        hCtx.lineWidth = 2.0;
        hCtx.beginPath();
        hCtx.moveTo(bx, by + hLen * 0.4);
        hCtx.lineTo(bx + sx * hLen * 0.48, by - hLen * 0.58);
        hCtx.stroke();
      }
    }

    // Delicate vertical lip texture micro-creases
    const lx = xAt(0);
    const ly = yAt(SHIVA_FACE_SPEC.vLipPart);
    const lipW = Math.abs(xAt(0.24) - xAt(0));
    hCtx.strokeStyle = '#6c6c6c';
    hCtx.lineWidth = 1.2;
    for (let k = -18; k <= 18; k++) {
      const kx = lx + (k / 18) * lipW * 0.85;
      hCtx.beginPath();
      hCtx.moveTo(kx, ly - 8);
      hCtx.lineTo(kx, ly + 14);
      hCtx.stroke();
    }

    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 1.25));
    tex.anisotropy = 8;
    return tex;
  });

  const roughness = getCachedTexture('pumdikot-shiva-face-v8-rough', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [c, ctx] = made;
    const W = 512;
    const H = 512;
    const xAt = (theta: number) => faceThetaToU(theta) * W;
    const yAt = (v: number) => H * (1 - v);

    // Velvety matte painted concrete statue finish (~0.75 — zero specular white stripe glare!)
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(0, 0, W, H);

    // Matte hair cap (~0.86)
    ctx.fillStyle = '#dadada';
    ctx.fillRect(0, 0, W, yAt(0.82));

    // Matte eyebrows & Tripundra ash
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const fyBase = yAt(SHIVA_FACE_SPEC.vTripundra);
    for (let t = 0; t < 3; t++) {
      const yy = fyBase + (t - 1) * 13;
      ctx.beginPath();
      ctx.moveTo(xAt(-0.46), yy + 0.5);
      ctx.quadraticCurveTo(xAt(0), yy - 1.8, xAt(0.46), yy + 0.5);
      ctx.stroke();
    }

    // Gently smoother satin lips & nose bridge (~0.58)
    ctx.fillStyle = '#949494';
    ctx.beginPath();
    ctx.ellipse(xAt(0), yAt(SHIVA_FACE_SPEC.vLowerLip), Math.abs(xAt(0.20) - xAt(0)), 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(xAt(0), yAt(SHIVA_FACE_SPEC.vNoseTip), 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  });

  return { map, normal, roughness };
}

/**
 * 512x512 Realistic Eyeball Texture for 3D Shiva eyeballs:
 * luminous sclera with natural soft upper-eyelid ambient shadow band, crisp dark
 * limbal ring, rich espresso-umber iris fibers, deep black pupil, and clean luster catchlight.
 */
function buildShivaEyeTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-shiva-eye-v7-map', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const cx = 256;
    const cy = 256;

    // Bright clean ivory-white sclera with gentle edge AO
    const sclera = ctx.createRadialGradient(cx, cy, 60, cx, cy, 245);
    sclera.addColorStop(0.0, '#ffffff');
    sclera.addColorStop(0.62, '#f5f8fc');
    sclera.addColorStop(0.86, '#dce5f0');
    sclera.addColorStop(1.0, '#b8c6d6');
    ctx.fillStyle = sclera;
    ctx.fillRect(0, 0, 512, 512);

    // Rich dark espresso-umber iris with crisp dark limbal ring
    const irisR = 104;
    const irisGrad = ctx.createRadialGradient(cx, cy, 22, cx, cy, irisR);
    irisGrad.addColorStop(0.0, '#1f120d');
    irisGrad.addColorStop(0.48, '#2f1c13');
    irisGrad.addColorStop(0.82, '#180e0a');
    irisGrad.addColorStop(0.94, '#07080c');
    irisGrad.addColorStop(1.0, '#040508');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Radial iris fibers
    for (let i = 0; i < 160; i++) {
      const ang = (i / 160) * Math.PI * 2;
      const r0 = 42 + hash2d(i, 1, 89) * 12;
      const r1 = irisR - 8 - hash2d(i, 2, 97) * 10;
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(132, 86, 52, 0.34)' : 'rgba(12, 8, 6, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }

    // Deep jet-black pupil
    ctx.fillStyle = '#030407';
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper-eyelid ambient shadow cast cleanly onto top of eyeball (zero shadow-map acne!)
    const lidShade = ctx.createLinearGradient(0, 95, 0, 225);
    lidShade.addColorStop(0.0, 'rgba(18, 28, 44, 0.54)');
    lidShade.addColorStop(0.55, 'rgba(28, 44, 68, 0.18)');
    lidShade.addColorStop(1.0, 'rgba(28, 44, 68, 0.0)');
    ctx.fillStyle = lidShade;
    ctx.fillRect(0, 0, 512, 230);

    // Crisp lifelike corneal luster catchlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 26, 12, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

/**
 * High-resolution 1024x1024 UV-mapped Abhaya Hand Texture + 512x512 Normal & Roughness maps:
 * seamlessly blends sky-cerulean wrist & dorsal hand skin (`u < 0.25` / `u > 0.75`) into
 * warm alabaster-ivory inner palm (`u ~ 0.28..0.72`) with realistic palmar flexion creases,
 * thenar shading, and embossed golden-saffron calligraphic ॐ in the central palmar hollow.
 */
function buildAbhayaPalmTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-abhaya-hand-v8-map', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const W = 1024;
    const H = 1024;

    // Sky-cerulean dorsal & wrist base matching Shiva's arm skin
    const baseGrad = ctx.createLinearGradient(0, H, 0, 0);
    baseGrad.addColorStop(0.0, '#9ad0ee');
    baseGrad.addColorStop(0.35, '#92cce9');
    baseGrad.addColorStop(1.0, '#96cce9');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle dorsal extensor tendon / knuckle highlights along back of hand (u ~ 0.0 and 1.0)
    for (const uEdge of [0, W]) {
      const dors = ctx.createRadialGradient(uEdge, H * 0.28, 20, uEdge, H * 0.28, 220);
      dors.addColorStop(0, 'rgba(192, 228, 248, 0.34)');
      dors.addColorStop(1, 'rgba(138, 198, 232, 0)');
      ctx.fillStyle = dors;
      ctx.fillRect(Math.max(0, uEdge - 220), 0, 220, H * 0.75);
    }

    // Soft organic lateral transition into luminous warm alabaster-ivory front palm (`u = 0.50`)
    const palmMask = ctx.createRadialGradient(W * 0.50, H * 0.44, 120, W * 0.50, H * 0.44, 340);
    palmMask.addColorStop(0.0, 'rgba(244, 237, 226, 1.0)');
    palmMask.addColorStop(0.58, 'rgba(238, 229, 216, 0.96)');
    palmMask.addColorStop(0.82, 'rgba(208, 224, 234, 0.52)');
    palmMask.addColorStop(1.0, 'rgba(146, 202, 234, 0.0)');
    ctx.fillStyle = palmMask;
    ctx.fillRect(0, 0, W, H * 0.88);

    // Extra warm ivory fill over upper metacarpal web zone (`v = 0.65..1.0` on front)
    const upperPalm = ctx.createLinearGradient(W * 0.26, 0, W * 0.74, 0);
    upperPalm.addColorStop(0.0, 'rgba(146, 202, 234, 0.0)');
    upperPalm.addColorStop(0.18, 'rgba(242, 234, 222, 0.92)');
    upperPalm.addColorStop(0.82, 'rgba(242, 234, 222, 0.92)');
    upperPalm.addColorStop(1.0, 'rgba(146, 202, 234, 0.0)');
    ctx.fillStyle = upperPalm;
    ctx.fillRect(W * 0.24, 0, W * 0.52, H * 0.45);

    // Subtle sky-blue wrist skin rise into base of palm (`v = 0.0..0.24`)
    const wristBlend = ctx.createLinearGradient(0, H, 0, H * 0.72);
    wristBlend.addColorStop(0.0, 'rgba(162, 212, 240, 0.98)');
    wristBlend.addColorStop(0.52, 'rgba(168, 216, 242, 0.62)');
    wristBlend.addColorStop(1.0, 'rgba(242, 234, 222, 0.0)');
    ctx.fillStyle = wristBlend;
    ctx.fillRect(0, H * 0.72, W, H * 0.28);

    // Soft anatomical palmar hollow warmth & rosy-terracotta pad blush
    const hollow = ctx.createRadialGradient(W * 0.50, H * 0.44, 18, W * 0.50, H * 0.44, 130);
    hollow.addColorStop(0.0, 'rgba(214, 198, 182, 0.36)');
    hollow.addColorStop(1.0, 'rgba(242, 234, 222, 0.0)');
    ctx.fillStyle = hollow;
    ctx.fillRect(W * 0.34, H * 0.28, W * 0.32, H * 0.32);

    // Delicate anatomical palmar creases (life line, head line, heart line, wrist flexion lines)
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(148, 120, 102, 0.38)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    // Life line curving cleanly around thenar eminence (+X -> u > 0.5)
    ctx.moveTo(W * 0.61, H * 0.31);
    ctx.bezierCurveTo(W * 0.55, H * 0.43, W * 0.54, H * 0.58, W * 0.51, H * 0.71);
    // Head line across center palm
    ctx.moveTo(W * 0.60, H * 0.31);
    ctx.quadraticCurveTo(W * 0.48, H * 0.36, W * 0.34, H * 0.43);
    // Heart line beneath metacarpal finger pads
    ctx.moveTo(W * 0.33, H * 0.28);
    ctx.quadraticCurveTo(W * 0.46, H * 0.27, W * 0.56, H * 0.22);
    ctx.stroke();

    // Subtle secondary palm lines & wrist creases
    ctx.strokeStyle = 'rgba(128, 106, 94, 0.24)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(W * 0.49, H * 0.67);
    ctx.quadraticCurveTo(W * 0.48, H * 0.48, W * 0.47, H * 0.26);
    ctx.moveTo(W * 0.37, H * 0.77);
    ctx.quadraticCurveTo(W * 0.50, H * 0.79, W * 0.63, H * 0.77);
    ctx.moveTo(W * 0.38, H * 0.81);
    ctx.quadraticCurveTo(W * 0.50, H * 0.83, W * 0.62, H * 0.81);
    ctx.stroke();

    // Stone plaster micro-grain across entire hand surface
    for (let i = 0; i < 2400; i++) {
      const gx = hash2d(i, 3, 307) * W;
      const gy = hash2d(i, 7, 311) * H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.04)' : 'rgba(40, 72, 104, 0.04)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Crisp Calligraphic Golden-Saffron ॐ embossed cleanly inside central palmar hollow
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 165px Georgia, serif';
    ctx.strokeStyle = 'rgba(138, 76, 8, 0.62)';
    ctx.lineWidth = 9;
    ctx.strokeText('ॐ', W * 0.50, H * 0.45);
    const omGrad = ctx.createLinearGradient(W * 0.44, H * 0.36, W * 0.56, H * 0.54);
    omGrad.addColorStop(0.0, '#f2b83a');
    omGrad.addColorStop(0.5, '#df9318');
    omGrad.addColorStop(1.0, '#b56c0c');
    ctx.fillStyle = omGrad;
    ctx.fillText('ॐ', W * 0.50, H * 0.45);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-abhaya-hand-v8-normal', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    const W = 512;
    const H = 512;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, W, H);

    for (let i = 0; i < 3600; i++) {
      const gx = hash2d(i, 5, 313) * W;
      const gy = hash2d(i, 11, 317) * H;
      const v = 122 + Math.round(hash2d(i, 13, 331) * 12);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(gx, gy, 2, 2);
    }

    // Recessed palmar creases
    hCtx.strokeStyle = '#5c5c5c';
    hCtx.lineWidth = 2.8;
    hCtx.lineCap = 'round';
    hCtx.beginPath();
    hCtx.moveTo(W * 0.61, H * 0.31);
    hCtx.bezierCurveTo(W * 0.55, H * 0.43, W * 0.54, H * 0.58, W * 0.51, H * 0.71);
    hCtx.moveTo(W * 0.60, H * 0.31);
    hCtx.quadraticCurveTo(W * 0.48, H * 0.36, W * 0.34, H * 0.43);
    hCtx.moveTo(W * 0.33, H * 0.28);
    hCtx.quadraticCurveTo(W * 0.46, H * 0.27, W * 0.56, H * 0.22);
    hCtx.stroke();

    // Gently embossed ॐ
    hCtx.textAlign = 'center';
    hCtx.textBaseline = 'middle';
    hCtx.font = 'bold 82px Georgia, serif';
    hCtx.fillStyle = '#b4b4b4';
    hCtx.fillText('ॐ', W * 0.50, H * 0.45);

    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 1.35));
    tex.anisotropy = 8;
    return tex;
  });

  const roughness = getCachedTexture('pumdikot-abhaya-hand-v8-rough', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [c, ctx] = made;
    ctx.fillStyle = '#b2b2b2';
    ctx.fillRect(0, 0, 512, 512);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 82px Georgia, serif';
    ctx.fillStyle = '#707070';
    ctx.fillText('ॐ', 256, 230);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  });

  return { map, normal, roughness };
}

/**
 * 256x256 Organic 5-Face Rudraksha Seed Albedo & Normal Map:
 * rich dark walnut-mahogany husk texture with natural longitudinal clefts,
 * granular woody ridges, and subtle sacred ash dust inside crevices.
 */
function buildRudrakshaTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-rudraksha-v9-map', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    ctx.fillStyle = '#6f4824';
    ctx.fillRect(0, 0, 256, 256);

    // Longitudinal 5-mukhi sutures
    for (let m = 0; m < 5; m++) {
      const mx = (m + 0.5) * (256 / 5);
      const rg = ctx.createLinearGradient(mx - 14, 0, mx + 14, 0);
      rg.addColorStop(0.0, 'rgba(111, 72, 36, 0)');
      rg.addColorStop(0.5, 'rgba(34, 17, 7, 0.88)');
      rg.addColorStop(1.0, 'rgba(111, 72, 36, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(mx - 14, 0, 28, 256);
    }

    // Organic woody warts, golden-brown sunlit crest ridges & deep pitted crevices
    for (let i = 0; i < 1100; i++) {
      const px = hash2d(i, 1, 353) * 256;
      const py = hash2d(i, 2, 359) * 256;
      const rad = 1.6 + hash2d(i, 3, 367) * 3.6;
      const tier = i % 4;
      ctx.fillStyle =
        tier === 0
          ? 'rgba(176, 130, 78, 0.54)'
          : tier === 1
            ? 'rgba(36, 18, 7, 0.68)'
            : tier === 2
              ? 'rgba(142, 98, 52, 0.45)'
              : 'rgba(204, 176, 138, 0.22)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-rudraksha-v9-normal', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    hCtx.fillStyle = '#888888';
    hCtx.fillRect(0, 0, 256, 256);

    for (let m = 0; m < 5; m++) {
      const mx = (m + 0.5) * (256 / 5);
      hCtx.fillStyle = '#202020';
      hCtx.fillRect(mx - 3.5, 0, 7, 256);
    }

    for (let i = 0; i < 1100; i++) {
      const px = hash2d(i, 1, 373) * 256;
      const py = hash2d(i, 2, 379) * 256;
      const rad = 1.8 + hash2d(i, 3, 383) * 3.8;
      hCtx.fillStyle = i % 2 === 0 ? '#e6e6e6' : '#323232';
      hCtx.beginPath();
      hCtx.arc(px, py, rad, 0, Math.PI * 2);
      hCtx.fill();
    }

    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.8));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  });

  return { map, normal };
}

/**
 * Rich Sculpted 1024x1024 Golden-Ochre, Ivory-Cream & Dark-Umber Carved Fur Pelt Texture
 * matching `image_ae554e36.png`: long, deeply sculpted sweeping directional fur ridges,
 * sunlit cream guard hairs, warm golden amber fur, and dark organic tiger stripe bands.
 */
function buildTigerFurTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-tiger-fur-v10-map', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const W = 1024;
    const H = 1024;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0.0, '#b3761b');
    grad.addColorStop(0.5, '#c98e2b');
    grad.addColorStop(1.0, '#8d5912');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Sunlit cream-ivory guard-fur highlights along sculpted tuft bands
    for (let i = 0; i < 130; i++) {
      const cx = hash2d(i, 3, 71) * W;
      const cy = hash2d(i, 9, 73) * H;
      const rad = 24 + hash2d(i, 15, 79) * 58;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      rg.addColorStop(0, 'rgba(250, 240, 212, 0.50)');
      rg.addColorStop(1, 'rgba(200, 150, 60, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // Bold organic carved tiger-pelt dark-umber stripe bands (feathered with fur strands)
    for (let s = 0; s < 28; s++) {
      const sx = hash2d(s, 1, 223) * (W - 140);
      const sy = hash2d(s, 2, 227) * H;
      const len = 95 + hash2d(s, 3, 229) * 195;
      const thick = 11 + hash2d(s, 4, 233) * 17;
      const dy = (hash2d(s, 5, 239) - 0.5) * 44;
      const rg = ctx.createLinearGradient(sx, sy, sx + len, sy + dy);
      rg.addColorStop(0, 'rgba(28, 16, 7, 0)');
      rg.addColorStop(0.22, 'rgba(30, 17, 7, 0.72)');
      rg.addColorStop(0.78, 'rgba(30, 17, 7, 0.72)');
      rg.addColorStop(1, 'rgba(28, 16, 7, 0)');
      ctx.strokeStyle = rg;
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + len * 0.5, sy + dy * 0.4 + 14, sx + len, sy + dy);
      ctx.stroke();
    }

    // 18,000 crisp sweeping carved fur strands (ivory crests + golden midfur + deep umber valleys)
    ctx.lineCap = 'round';
    for (let i = 0; i < 18000; i++) {
      const fx = hash2d(i, 1, 83) * W;
      const fy = hash2d(i, 2, 89) * H;
      const len = 28 + hash2d(i, 6, 91) * 48;
      const sway = (hash2d(i, 5, 87) - 0.5) * 10;
      const mode = i % 6;
      if (mode === 0 || mode === 1) {
        ctx.strokeStyle = 'rgba(254, 248, 226, 0.58)';
        ctx.lineWidth = 1.9;
      } else if (mode === 2 || mode === 3) {
        ctx.strokeStyle = 'rgba(216, 154, 48, 0.46)';
        ctx.lineWidth = 2.0;
      } else {
        ctx.strokeStyle = 'rgba(28, 16, 6, 0.54)';
        ctx.lineWidth = 1.65;
      }
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + sway * 0.6, fy + len * 0.5, fx + sway, fy + len);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.4, 2.0);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-tiger-fur-v10-normal', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    const W = 512;
    const H = 512;
    hCtx.fillStyle = '#787878';
    hCtx.fillRect(0, 0, W, H);
    hCtx.lineCap = 'round';
    for (let i = 0; i < 9000; i++) {
      const fx = hash2d(i, 4, 97) * W;
      const fy = hash2d(i, 8, 101) * H;
      const len = 18 + hash2d(i, 16, 107) * 28;
      const sway = (hash2d(i, 10, 109) - 0.5) * 7;
      const v = i % 3 === 0 ? 236 : 32 + Math.round(hash2d(i, 12, 103) * 155);
      hCtx.strokeStyle = `rgb(${v},${v},${v})`;
      hCtx.lineWidth = i % 3 === 0 ? 1.9 : 1.5;
      hCtx.beginPath();
      hCtx.moveTo(fx, fy);
      hCtx.quadraticCurveTo(fx + sway * 0.5, fy + len * 0.5, fx + sway, fy + len);
      hCtx.stroke();
    }
    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 3.4));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.4, 2.0);
    tex.anisotropy = 8;
    return tex;
  });

  const roughness = getCachedTexture('pumdikot-tiger-fur-v10-rough', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [c, ctx] = made;
    ctx.fillStyle = '#c4c4c4';
    ctx.fillRect(0, 0, 512, 512);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4800; i++) {
      const fx = hash2d(i, 2, 113) * 512;
      const fy = hash2d(i, 6, 117) * 512;
      const len = 20 + hash2d(i, 14, 121) * 26;
      ctx.strokeStyle = i % 2 === 0 ? '#8a8a8a' : '#dcdcdc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + (hash2d(i, 8, 119) - 0.5) * 5, fy + len);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.4, 2.0);
    return tex;
  });

  return { map, normal, roughness };
}

function buildJataHairTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-jata-hair-v9-map', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const W = 1024;
    const H = 1024;

    // Deep obsidian-espresso carved hair bed
    ctx.fillStyle = '#15100c';
    ctx.fillRect(0, 0, W, H);

    // 16 bundled wavy Jata dreadlock channels with deep shadow troughs & bronze-umber crests
    const bundleCount = 16;
    const bundleW = W / bundleCount;
    for (let b = 0; b < bundleCount; b++) {
      const bx = b * bundleW;
      const bg = ctx.createLinearGradient(bx, 0, bx + bundleW, 0);
      bg.addColorStop(0.0, 'rgba(10, 8, 6, 0.92)');
      bg.addColorStop(0.22, 'rgba(42, 31, 22, 0.85)');
      bg.addColorStop(0.50, 'rgba(84, 62, 40, 0.88)');
      bg.addColorStop(0.78, 'rgba(42, 31, 22, 0.85)');
      bg.addColorStop(1.0, 'rgba(10, 8, 6, 0.92)');
      ctx.fillStyle = bg;
      ctx.fillRect(bx, 0, bundleW, H);
    }

    // 2,200 crisp undulating hair filaments + weathered bronze-ochre sunlit strand glints
    for (let i = 0; i < 2200; i++) {
      const bx = hash2d(i, 1, 113) * W;
      const tier = i % 7;
      let stroke = 'rgba(28, 20, 15, 0.65)';
      let lw = 1.6;
      if (tier === 0) {
        stroke = 'rgba(154, 120, 78, 0.44)'; // sunlit bronze-ochre crest highlight
        lw = 1.4;
      } else if (tier === 1 || tier === 2) {
        stroke = 'rgba(106, 80, 52, 0.50)'; // warm umber strand
        lw = 1.5;
      } else if (tier === 3) {
        stroke = 'rgba(12, 9, 7, 0.78)'; // deep crevice strand
        lw = 1.9;
      } else {
        const lum = 36 + Math.round(hash2d(i, 3, 127) * 34);
        stroke = `rgba(${lum + 14}, ${lum + 5}, ${lum - 4}, 0.58)`;
        lw = 1.5;
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      const phase = hash2d(i, 7, 131) * Math.PI * 2;
      const amp = 4 + hash2d(i, 11, 137) * 6;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      for (let y = 32; y <= H; y += 32) {
        ctx.lineTo(bx + Math.sin(y * 0.022 + phase) * amp, y);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1.5);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-jata-hair-v9-normal', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    const W = 512;
    const H = 512;
    hCtx.fillStyle = '#505050';
    hCtx.fillRect(0, 0, W, H);

    // Macro wavy lock bundle ridges
    const bundleCount = 16;
    const bundleW = W / bundleCount;
    for (let b = 0; b < bundleCount; b++) {
      const bx = b * bundleW;
      const bg = hCtx.createLinearGradient(bx, 0, bx + bundleW, 0);
      bg.addColorStop(0.0, '#262626');
      bg.addColorStop(0.25, '#8c8c8c');
      bg.addColorStop(0.50, '#d8d8d8');
      bg.addColorStop(0.75, '#8c8c8c');
      bg.addColorStop(1.0, '#262626');
      hCtx.fillStyle = bg;
      hCtx.fillRect(bx, 0, bundleW, H);
    }

    // Fine carved hair grooves
    for (let i = 0; i < 950; i++) {
      const x = hash2d(i, 5, 149) * W;
      const v = i % 3 === 0 ? 225 : 44 + Math.round(hash2d(i, 9, 151) * 140);
      hCtx.strokeStyle = `rgba(${v},${v},${v},0.55)`;
      hCtx.lineWidth = 1.6;
      const phase = hash2d(i, 13, 157) * Math.PI * 2;
      hCtx.beginPath();
      hCtx.moveTo(x, 0);
      for (let y = 24; y <= H; y += 24) {
        hCtx.lineTo(x + Math.sin(y * 0.044 + phase) * 3.5, y);
      }
      hCtx.stroke();
    }

    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.8));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1.5);
    tex.anisotropy = 8;
    return tex;
  });

  const roughness = getCachedTexture('pumdikot-jata-hair-v9-rough', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [c, ctx] = made;
    ctx.fillStyle = '#c8c8c8'; // matte shadowed valleys
    ctx.fillRect(0, 0, 512, 512);
    const bundleCount = 16;
    const bundleW = 512 / bundleCount;
    for (let b = 0; b < bundleCount; b++) {
      const bx = b * bundleW;
      const bg = ctx.createLinearGradient(bx, 0, bx + bundleW, 0);
      bg.addColorStop(0.0, '#d2d2d2');
      bg.addColorStop(0.50, '#6a6a6a'); // satin carved strand ridge
      bg.addColorStop(1.0, '#d2d2d2');
      ctx.fillStyle = bg;
      ctx.fillRect(bx, 0, bundleW, 512);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1.5);
    return tex;
  });

  return { map, normal, roughness };
}

function buildVasukiCobraTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-vasuki-v9-map', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const W = 1024;
    const H = 1024;

    // Deep obsidian-bronze dorsal scale bed (`u in [0..0.34]` & `[0.66..1.0]`)
    ctx.fillStyle = '#1b1612';
    ctx.fillRect(0, 0, W, H);

    // Subtle banded King Cobra chevron mottling along dorsal scales
    for (let y = 0; y < H; y += 8) {
      const band = Math.sin((y / H) * Math.PI * 8) * 0.5 + 0.5;
      ctx.fillStyle = band > 0.55 ? 'rgba(66, 52, 36, 0.36)' : 'rgba(14, 11, 9, 0.34)';
      ctx.fillRect(0, y, W, 8);
    }

    // Ventral belly scutes (`u in [0.34..0.66]`): weathered ivory-ochre & dark charcoal cross-bands
    const vLeft = W * 0.33;
    const vRight = W * 0.67;
    const vWidth = vRight - vLeft;
    const bellyGrad = ctx.createLinearGradient(vLeft, 0, vRight, 0);
    bellyGrad.addColorStop(0.0, '#2a221b');
    bellyGrad.addColorStop(0.14, '#a88d5d');
    bellyGrad.addColorStop(0.50, '#d6be8f');
    bellyGrad.addColorStop(0.86, '#a88d5d');
    bellyGrad.addColorStop(1.0, '#2a221b');
    ctx.fillStyle = bellyGrad;
    ctx.fillRect(vLeft, 0, vWidth, H);

    // Transverse overlapping ventral belly plates with realistic weathered bands
    const scuteRows = 32;
    const scuteH = H / scuteRows;
    for (let r = 0; r < scuteRows; r++) {
      const sy = r * scuteH;
      const isDarkBand = r % 5 === 1 || r % 5 === 2;
      if (isDarkBand) {
        const bg = ctx.createLinearGradient(vLeft, 0, vRight, 0);
        bg.addColorStop(0.0, 'rgba(20, 16, 13, 0.85)');
        bg.addColorStop(0.25, 'rgba(42, 34, 26, 0.72)');
        bg.addColorStop(0.5, 'rgba(68, 56, 40, 0.52)');
        bg.addColorStop(0.75, 'rgba(42, 34, 26, 0.72)');
        bg.addColorStop(1.0, 'rgba(20, 16, 13, 0.85)');
        ctx.fillStyle = bg;
        ctx.fillRect(vLeft + 10, sy + 2, vWidth - 20, scuteH - 3);
      }
      // Curved overlapping trailing edge shadow + cream specular lip
      ctx.strokeStyle = 'rgba(12, 9, 7, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(vLeft + 8, sy);
      ctx.quadraticCurveTo(W * 0.5, sy + 6, vRight - 8, sy);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(238, 222, 186, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(vLeft + 16, sy + 3);
      ctx.quadraticCurveTo(W * 0.5, sy + 9, vRight - 16, sy + 3);
      ctx.stroke();
    }

    // Staggered overlapping diamond/hexagonal dorsal & lateral keeled scales
    const scaleCols = 28;
    const scaleRows = 32;
    const colW = W / scaleCols;
    const rowH = H / scaleRows;
    for (let r = -1; r <= scaleRows; r++) {
      for (let cIdx = -1; cIdx <= scaleCols; cIdx++) {
        const uCenter = (cIdx + (r % 2 === 0 ? 0.5 : 0)) / scaleCols;
        if (uCenter > 0.345 && uCenter < 0.655) continue;
        const cx = uCenter * W;
        const cy = (r + 0.5) * rowH;
        const hw = colW * 0.56;
        const hh = rowH * 0.62;
        const flankProx = Math.min(Math.abs(uCenter - 0.345), Math.abs(uCenter - 0.655));
        const isFlank = flankProx < 0.06;

        const rnd = hash2d(cIdx, r, 431);
        const lumBoost = Math.round(rnd * 22);
        const baseR = isFlank ? 78 + lumBoost : 34 + lumBoost;
        const baseG = isFlank ? 64 + lumBoost : 28 + Math.round(lumBoost * 0.85);
        const baseB = isFlank ? 48 + Math.round(lumBoost * 0.7) : 22 + Math.round(lumBoost * 0.65);

        ctx.beginPath();
        ctx.moveTo(cx, cy - hh);
        ctx.quadraticCurveTo(cx + hw * 0.92, cy - hh * 0.15, cx + hw * 0.76, cy + hh * 0.52);
        ctx.quadraticCurveTo(cx, cy + hh * 1.05, cx - hw * 0.76, cy + hh * 0.52);
        ctx.quadraticCurveTo(cx - hw * 0.92, cy - hh * 0.15, cx, cy - hh);
        ctx.closePath();

        const sg = ctx.createRadialGradient(cx, cy - hh * 0.15, 2, cx, cy, Math.max(hw, hh));
        sg.addColorStop(0.0, `rgb(${baseR + 28}, ${baseG + 22}, ${baseB + 16})`);
        sg.addColorStop(0.65, `rgb(${baseR}, ${baseG}, ${baseB})`);
        sg.addColorStop(1.0, 'rgb(14, 11, 9)');
        ctx.fillStyle = sg;
        ctx.fill();

        ctx.strokeStyle = 'rgba(8, 6, 5, 0.85)';
        ctx.lineWidth = 2.0;
        ctx.stroke();

        // Central raised keratin keel line catching sunlit bronze glint
        ctx.strokeStyle = isFlank ? 'rgba(196, 172, 134, 0.36)' : 'rgba(128, 108, 84, 0.42)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh * 0.62);
        ctx.lineTo(cx, cy + hh * 0.58);
        ctx.stroke();
      }
    }

    // Subtle stone-temple dust mottling inside crevices
    for (let i = 0; i < 1200; i++) {
      const gx = hash2d(i, 3, 443) * W;
      const gy = hash2d(i, 9, 449) * H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(210, 198, 178, 0.05)' : 'rgba(10, 8, 6, 0.08)';
      ctx.fillRect(gx, gy, 3, 3);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 7);
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-vasuki-v9-normal', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    const W = 512;
    const H = 512;
    hCtx.fillStyle = '#383838';
    hCtx.fillRect(0, 0, W, H);

    // Ventral scute ledges
    const vLeft = W * 0.33;
    const vRight = W * 0.67;
    const scuteRows = 32;
    const scuteH = H / scuteRows;
    for (let r = 0; r < scuteRows; r++) {
      const sy = r * scuteH;
      const g = hCtx.createLinearGradient(0, sy, 0, sy + scuteH);
      g.addColorStop(0.0, '#363636');
      g.addColorStop(0.25, '#969696');
      g.addColorStop(0.92, '#c8c8c8');
      g.addColorStop(1.0, '#343434');
      hCtx.fillStyle = g;
      hCtx.fillRect(vLeft + 4, sy, vRight - vLeft - 8, scuteH);
    }

    // Raised dorsal keeled diamond scales
    const scaleCols = 28;
    const scaleRows = 32;
    const colW = W / scaleCols;
    const rowH = H / scaleRows;
    for (let r = -1; r <= scaleRows; r++) {
      for (let cIdx = -1; cIdx <= scaleCols; cIdx++) {
        const uCenter = (cIdx + (r % 2 === 0 ? 0.5 : 0)) / scaleCols;
        if (uCenter > 0.345 && uCenter < 0.655) continue;
        const cx = uCenter * W;
        const cy = (r + 0.5) * rowH;
        const hw = colW * 0.54;
        const hh = rowH * 0.60;

        hCtx.beginPath();
        hCtx.moveTo(cx, cy - hh);
        hCtx.quadraticCurveTo(cx + hw * 0.90, cy - hh * 0.15, cx + hw * 0.74, cy + hh * 0.50);
        hCtx.quadraticCurveTo(cx, cy + hh * 1.0, cx - hw * 0.74, cy + hh * 0.50);
        hCtx.quadraticCurveTo(cx - hw * 0.90, cy - hh * 0.15, cx, cy - hh);
        hCtx.closePath();

        const sg = hCtx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(hw, hh));
        sg.addColorStop(0.0, '#d8d8d8');
        sg.addColorStop(0.70, '#969696');
        sg.addColorStop(1.0, '#262626');
        hCtx.fillStyle = sg;
        hCtx.fill();

        // Sharp central scale keel ridge
        hCtx.strokeStyle = '#f2f2f2';
        hCtx.lineWidth = 2.0;
        hCtx.beginPath();
        hCtx.moveTo(cx, cy - hh * 0.58);
        hCtx.lineTo(cx, cy + hh * 0.54);
        hCtx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.5));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 7);
    tex.anisotropy = 8;
    return tex;
  });

  const roughness = getCachedTexture('pumdikot-vasuki-v9-rough', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [c, ctx] = made;
    ctx.fillStyle = '#c8c8c8'; // matte crevices (~0.78)
    ctx.fillRect(0, 0, 512, 512);

    const scaleCols = 28;
    const scaleRows = 32;
    const colW = 512 / scaleCols;
    const rowH = 512 / scaleRows;
    for (let r = -1; r <= scaleRows; r++) {
      for (let cIdx = -1; cIdx <= scaleCols; cIdx++) {
        const uCenter = (cIdx + (r % 2 === 0 ? 0.5 : 0)) / scaleCols;
        const cx = uCenter * 512;
        const cy = (r + 0.5) * rowH;
        if (uCenter > 0.345 && uCenter < 0.655) continue;
        ctx.fillStyle = '#5c5c5c'; // satin-glossy keratin scale crowns (~0.36)
        ctx.beginPath();
        ctx.ellipse(cx, cy, colW * 0.34, rowH * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#7c7c7c'; // satin ventral plates (~0.48)
    ctx.fillRect(512 * 0.35, 0, 512 * 0.30, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 7);
    tex.anisotropy = 4;
    return tex;
  });

  return { map, normal, roughness };
}

/**
 * Dedicated 1024x1024 King Cobra Hood & Armored Head Texture (`repeat 1x1`):
 * maps `u = 0.5` onto the front cupped ventral throat (transverse weathered-ivory
 * hood bands, dramatic charcoal throat chevrons, pale central hood flame glow) and
 * `u = 0 / 1` onto the back dorsal hood (iconic twin cobra spectacle markings & scales).
 */
function buildVasukiHoodTextures(): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-vasuki-hood-v9-map', () => {
    const made = makeCanvas(1024, 1024);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const W = 1024;
    const H = 1024;

    // Dorsal obsidian-bronze base across back & edges
    ctx.fillStyle = '#1f1914';
    ctx.fillRect(0, 0, W, H);

    // Front cupped ventral hood (`u in [0.24..0.76]`): weathered ivory-ochre throat & ribs
    const hoodGrad = ctx.createLinearGradient(W * 0.22, 0, W * 0.78, 0);
    hoodGrad.addColorStop(0.0, 'rgba(30, 24, 19, 0)');
    hoodGrad.addColorStop(0.16, 'rgba(132, 108, 72, 0.85)');
    hoodGrad.addColorStop(0.36, 'rgba(218, 196, 152, 0.98)');
    hoodGrad.addColorStop(0.50, 'rgba(234, 214, 174, 1.0)');
    hoodGrad.addColorStop(0.64, 'rgba(218, 196, 152, 0.98)');
    hoodGrad.addColorStop(0.84, 'rgba(132, 108, 72, 0.85)');
    hoodGrad.addColorStop(1.0, 'rgba(30, 24, 19, 0)');
    ctx.fillStyle = hoodGrad;
    ctx.fillRect(W * 0.20, 0, W * 0.60, H);

    // Fine arched transverse hood throat bands & lower neck scute chevrons
    for (let i = 0; i < 24; i++) {
      const y = (i / 24) * H;
      const isBand = i === 13 || i === 14 || i === 18 || i === 19 || i === 22;
      if (isBand) {
        const bg = ctx.createLinearGradient(W * 0.25, 0, W * 0.75, 0);
        bg.addColorStop(0.0, 'rgba(20, 16, 12, 0.0)');
        bg.addColorStop(0.22, 'rgba(28, 22, 17, 0.86)');
        bg.addColorStop(0.50, 'rgba(42, 34, 26, 0.68)');
        bg.addColorStop(0.78, 'rgba(28, 22, 17, 0.86)');
        bg.addColorStop(1.0, 'rgba(20, 16, 12, 0.0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(W * 0.25, y);
        ctx.quadraticCurveTo(W * 0.50, y + 28, W * 0.75, y);
        ctx.lineTo(W * 0.75, y + 26);
        ctx.quadraticCurveTo(W * 0.50, y + 54, W * 0.25, y + 26);
        ctx.closePath();
        ctx.fill();
      }
      // Sculpted scute rib shadow line
      ctx.strokeStyle = 'rgba(24, 18, 13, 0.56)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(W * 0.26, y);
      ctx.quadraticCurveTo(W * 0.50, y + 24, W * 0.74, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(246, 232, 198, 0.34)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(W * 0.30, y + 4);
      ctx.quadraticCurveTo(W * 0.50, y + 28, W * 0.70, y + 4);
      ctx.stroke();
    }

    // Sacred Charcoal & Pale-Gold Cobra Hood Throat Chevron & Lateral Frame
    ctx.strokeStyle = 'rgba(28, 22, 17, 0.82)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(W * 0.33, H * 0.34);
    ctx.quadraticCurveTo(W * 0.50, H * 0.44, W * 0.67, H * 0.34);
    ctx.stroke();

    // Subtle dark ocelli spots along outer front hood margin (classic cobra hood eyespots)
    for (const sx of [-1, 1]) {
      const ox = W * (0.50 + sx * 0.145);
      const oy = H * 0.48;
      const og = ctx.createRadialGradient(ox, oy, 6, ox, oy, 30);
      og.addColorStop(0.0, 'rgba(18, 14, 11, 0.92)');
      og.addColorStop(0.60, 'rgba(28, 22, 18, 0.75)');
      og.addColorStop(0.82, 'rgba(222, 200, 154, 0.65)');
      og.addColorStop(1.0, 'rgba(218, 196, 152, 0.0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine staggered dorsal scales on back/flanks of hood (`u < 0.32` & `u > 0.68`)
    const cols = 28;
    const rows = 30;
    const cw = W / cols;
    const rh = H / rows;
    for (let r = -1; r <= rows; r++) {
      for (let cIdx = -1; cIdx <= cols; cIdx++) {
        const u = (cIdx + (r % 2 === 0 ? 0.5 : 0)) / cols;
        if (u > 0.30 && u < 0.70) continue;
        const cx = u * W;
        const cy = (r + 0.5) * rh;
        const hw = cw * 0.56;
        const hh = rh * 0.62;
        const rnd = hash2d(cIdx, r, 503);
        const lum = Math.round(rnd * 24);
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh);
        ctx.quadraticCurveTo(cx + hw * 0.9, cy, cx, cy + hh);
        ctx.quadraticCurveTo(cx - hw * 0.9, cy, cx, cy - hh);
        ctx.closePath();
        ctx.fillStyle = `rgb(${36 + lum}, ${30 + Math.round(lum * 0.8)}, ${24 + Math.round(lum * 0.6)})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(10, 8, 6, 0.84)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(136, 114, 86, 0.38)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh * 0.55);
        ctx.lineTo(cx, cy + hh * 0.55);
        ctx.stroke();
      }
    }

    // Back-of-hood classic white-ochre spectacle crest (`u ~ 0` and `u ~ 1` straddling spine)
    for (const bx of [W * 0.048, W * 0.952]) {
      ctx.strokeStyle = 'rgba(222, 200, 156, 0.82)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(bx, H * 0.42, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(18, 14, 11, 0.88)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(bx, H * 0.42, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(222, 200, 156, 0.80)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.46);
    ctx.lineTo(W * 0.048, H * 0.46);
    ctx.moveTo(W * 0.952, H * 0.46);
    ctx.lineTo(W, H * 0.46);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const normal = getCachedTexture('pumdikot-vasuki-hood-v9-normal', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [hc, hCtx] = made;
    const W = 512;
    const H = 512;
    hCtx.fillStyle = '#606060';
    hCtx.fillRect(0, 0, W, H);

    // Ribbed ventral throat plates
    for (let i = 0; i < 24; i++) {
      const y = (i / 24) * H;
      hCtx.strokeStyle = '#303030';
      hCtx.lineWidth = 3;
      hCtx.beginPath();
      hCtx.moveTo(W * 0.25, y);
      hCtx.quadraticCurveTo(W * 0.50, y + 12, W * 0.75, y);
      hCtx.stroke();
    }

    // Dorsal keeled scales
    const cols = 28;
    const rows = 30;
    const cw = W / cols;
    const rh = H / rows;
    for (let r = -1; r <= rows; r++) {
      for (let cIdx = -1; cIdx <= cols; cIdx++) {
        const u = (cIdx + (r % 2 === 0 ? 0.5 : 0)) / cols;
        if (u > 0.30 && u < 0.70) continue;
        const cx = u * W;
        const cy = (r + 0.5) * rh;
        const hw = cw * 0.52;
        const hh = rh * 0.58;
        hCtx.beginPath();
        hCtx.moveTo(cx, cy - hh);
        hCtx.quadraticCurveTo(cx + hw * 0.9, cy, cx, cy + hh);
        hCtx.quadraticCurveTo(cx - hw * 0.9, cy, cx, cy - hh);
        hCtx.closePath();
        hCtx.fillStyle = '#c8c8c8';
        hCtx.fill();
        hCtx.strokeStyle = '#242424';
        hCtx.lineWidth = 2;
        hCtx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.2));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    return tex;
  });

  const roughness = getCachedTexture('pumdikot-vasuki-hood-v9-rough', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture();
    const [c, ctx] = made;
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(512 * 0.26, 0, 512 * 0.48, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });

  return { map, normal, roughness };
}

function buildVasukiEyeTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-vasuki-eye-v9-map', () => {
    const made = makeCanvas(256, 256);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    const cx = 128;
    const cy = 128;
    ctx.fillStyle = '#181108';
    ctx.fillRect(0, 0, 256, 256);

    const iris = ctx.createRadialGradient(cx, cy, 18, cx, cy, 114);
    iris.addColorStop(0.0, '#f8c948');
    iris.addColorStop(0.55, '#d68c1c');
    iris.addColorStop(0.84, '#6e3a0c');
    iris.addColorStop(1.0, '#120a04');
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 42, 8, 0.35)' : 'rgba(255, 224, 120, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
      ctx.lineTo(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104);
      ctx.stroke();
    }

    // Glossy jet-black cobra pupil + crisp white catchlight
    ctx.fillStyle = '#040304';
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.beginPath();
    ctx.arc(cx - 24, cy - 26, 12, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function buildRockPlinthTextures(): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const map = getCachedTexture('pumdikot-rock-plinth-v5-map', () => {
    const made = makeCanvas(512, 512);
    if (!made) return fallbackTexture(THREE.SRGBColorSpace);
    const [c, ctx] = made;
    ctx.fillStyle = '#4f4a44';
    ctx.fillRect(0, 0, 512, 512);

    // Stratified Himalayan granite & weathered moss patches
    for (let i = 0; i < 480; i++) {
      const rx = hash2d(i, 3, 701) * 512;
      const ry = hash2d(i, 7, 709) * 512;
      const rw = 16 + hash2d(i, 11, 719) * 58;
      const rh = 6 + hash2d(i, 17, 727) * 22;
      const tone = Math.round(58 + hash2d(i, 23, 733) * 44);
      const warm = Math.round(hash2d(i, 29, 739) * 10);
      ctx.fillStyle = `rgba(${tone + warm},${tone + 2},${tone - 3},0.32)`;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, rh, (hash2d(i, 31, 743) - 0.5) * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Craggy fissures
    for (let k = 0; k < 42; k++) {
      let x = hash2d(k, 5, 761) * 512;
      let y = hash2d(k, 9, 769) * 512;
      ctx.strokeStyle = 'rgba(26,24,22,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (hash2d(k, s + 13, 773) - 0.45) * 34;
        y += (hash2d(k, s + 19, 787) - 0.5) * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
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
    hCtx.fillStyle = '#7e7e7e';
    hCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 240; i++) {
      const rx = hash2d(i, 3, 701) * 256;
      const ry = hash2d(i, 7, 709) * 256;
      const rw = 8 + hash2d(i, 11, 719) * 28;
      const rh = 3 + hash2d(i, 17, 727) * 11;
      const hVal = Math.round(92 + hash2d(i, 37, 751) * 95);
      hCtx.fillStyle = `rgba(${hVal},${hVal},${hVal},0.34)`;
      hCtx.beginPath();
      hCtx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
      hCtx.fill();
    }
    for (let k = 0; k < 28; k++) {
      let x = hash2d(k, 5, 761) * 256;
      let y = hash2d(k, 9, 769) * 256;
      hCtx.strokeStyle = 'rgba(32,32,32,0.55)';
      hCtx.lineWidth = 1.6;
      hCtx.beginPath();
      hCtx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (hash2d(k, s + 13, 773) - 0.45) * 18;
        y += (hash2d(k, s + 19, 787) - 0.5) * 9;
        hCtx.lineTo(x, y);
      }
      hCtx.stroke();
    }

    const tex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(hc, 2.2));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  });

  return { map, normal };
}

/**
 * Builds the 3D coiled Vasuki serpent body with deterministic dorsal/ventral framing:
 * dorsal ridge (+N, u=0/1) always faces outward & upward along Shiva's neck coils,
 * then twists naturally backward (-Z) as the cobra rears up so ventral throat scutes
 * face forward (+Z) seamlessly into the flared hood!
 */
function buildVasukiCoiledBodyGeometry(
  pts: Array<[number, number, number]>,
  legLift: number,
  tubularSegs = 128,
  radialSegs = 28,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const cols = radialSegs + 1;
  const rows = tubularSegs + 1;
  const ringVerts = rows * cols;
  const totalVerts = ringVerts + 2;

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const targetDorsal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, T).normalize();

    // Radial outward-upward dorsal direction around Shiva's neck, smoothly rotating toward -Z on rearing upright neck
    const rearMix = THREE.MathUtils.smoothstep(t, 0.76, 0.98);
    targetDorsal.set(pt.x * (1 - rearMix * 0.75), 0.72 * (1 - rearMix), (pt.z - 0.14) * (1 - rearMix) - rearMix * 1.15);
    targetDorsal.addScaledVector(T, -targetDorsal.dot(T));
    if (targetDorsal.lengthSq() < 1e-4) {
      targetDorsal.set(0, 0, -1).addScaledVector(T, -T.z * -1);
    }
    N.copy(targetDorsal).normalize();
    B.crossVectors(T, N).normalize();

    // Muscular silhouette: slender tapered tail -> thick double coils -> upright muscular cobra neck
    const tailTaper = t < 0.10 ? THREE.MathUtils.lerp(0.28, 1.0, Math.pow(t / 0.10, 0.72)) : 1.0;
    const midSwell = 0.175 + Math.sin(Math.min(1, t / 0.84) * Math.PI) * 0.036;
    const neckPinch = t > 0.85 ? THREE.MathUtils.lerp(1.0, 0.88, (t - 0.85) / 0.15) : 1.0;
    const baseR = midSwell * tailTaper * neckPinch;

    // Gentle scute ripple along underside
    const scuteWave = Math.sin(t * 240 * Math.PI) * 0.012;

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta); // +1 dorsal spine, -1 ventral belly
      const sinT = Math.sin(theta);

      // Triangular-ovate cobra body: subtle raised spinal ridge, muscular flanks, flattened ribbed belly
      const dorsalCrest = cosT > 0.4 ? Math.pow((cosT - 0.4) / 0.6, 1.6) * 0.12 : 0;
      const bellyFlat = cosT < -0.25 ? Math.pow((-cosT - 0.25) / 0.75, 1.4) * (0.14 - scuteWave) : 0;
      const flankFullness = Math.pow(Math.abs(sinT), 1.8) * 0.07;

      const rScale = 1.0 + dorsalCrest - bellyFlat + flankFullness;
      const cx = cosT * baseR * rScale;
      const cz = sinT * baseR * (1.06 + flankFullness * 0.4);

      const idx = i * cols + j;
      positions[idx * 3] = pt.x + cx * N.x + cz * B.x;
      positions[idx * 3 + 1] = pt.y + cx * N.y + cz * B.y;
      positions[idx * 3 + 2] = pt.z + cx * N.z + cz * B.z;

      // Contact crevice darkening under coil bellies & neck crease
      const neckInnerShadow = pt.y < 8.9 + legLift && cosT < 0 ? 0.84 : 1.0;
      const shade = THREE.MathUtils.clamp((0.94 + cosT * 0.08) * neckInnerShadow, 0.72, 1.05);
      colors[idx * 3] = shade;
      colors[idx * 3 + 1] = shade;
      colors[idx * 3 + 2] = shade;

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
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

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
    colors[ci * 3] = 0.9;
    colors[ci * 3 + 1] = 0.9;
    colors[ci * 3 + 2] = 0.9;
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
      // Outward winding: (+B) x (+T) = +N
      indices.push(a, d, b);
      indices.push(b, d, c);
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

/**
 * Builds a single high-relief, 3-strand helically twisted Jata dreadlock geometry
 * with natural mid-body organic fullness and a tapered pointed curl tip
 * (eliminating stiff smooth sausages and chopped flat cylinder ends).
 */
function buildSculptedJataLockGeometry(
  pts: Array<[number, number, number]>,
  rStart: number,
  rEnd = 0.014,
  tubularSegs = 22,
  radialSegs = 12,
  twistTurns = 1.75,
  midSwell = 0.14,
  twistDir = 1,
): THREE.BufferGeometry {
  const geo = buildSculptedSplineLimb(
    pts,
    (t, theta) => {
      const bodyTaper = t < 0.72
        ? THREE.MathUtils.lerp(rStart, rStart * 0.78, t / 0.72)
        : THREE.MathUtils.lerp(rStart * 0.78, rEnd, Math.pow((t - 0.72) / 0.28, 1.35));
      const swell = midSwell * rStart * Math.sin(t * Math.PI);
      const rBase = Math.max(rEnd, bodyTaper + swell);

      const twistPhase = t * Math.PI * 2 * twistTurns * twistDir;
      const triRope = Math.cos(3 * theta + twistPhase);
      const fineGroove = Math.cos(6 * theta - twistPhase * 0.5);
      const ropeFactor = 1.0 + triRope * 0.17 + fineGroove * 0.06;
      const tipSmooth = t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1;
      const rMod = rBase * THREE.MathUtils.lerp(1.0, ropeFactor, tipSmooth);

      const shade = THREE.MathUtils.clamp(0.84 + triRope * 0.14 + Math.sin(theta) * 0.04, 0.64, 1.08);
      return { rx: rMod, rz: rMod * 0.94, shade };
    },
    tubularSegs,
    radialSegs,
    true,
  );
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.38, uv.getY(i) * 2.2);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds a seamless, solid double-walled sculpted rear Jata hair cascade mantle
 * flowing continuously from the crown/bun hairline behind both ears and fanning
 * across the shoulders with 18 deep lock ridges and a scalloped pointed lower hem.
 */
function buildSculptedJataMantleGeometry(
  headBaseY: number,
  legLift: number,
): THREE.BufferGeometry {
  const uSegs = 48;
  const vSegs = 26;
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const wallVerts = rows * cols;
  const totalVerts = wallVerts * 2;

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  const profileRows: Array<{
    v: number;
    y: number;
    zCenter: number;
    rx: number;
    rz: number;
    thetaSpan: number;
    ridgeAmp: number;
  }> = [
    { v: 0.0, y: headBaseY + 2.38, zCenter: 0.06, rx: 0.80, rz: 0.84, thetaSpan: 2.75, ridgeAmp: 0.018 },
    { v: 0.18, y: headBaseY + 1.98, zCenter: 0.04, rx: 0.92, rz: 0.95, thetaSpan: 2.78, ridgeAmp: 0.042 },
    { v: 0.40, y: headBaseY + 1.24, zCenter: -0.04, rx: 1.06, rz: 0.98, thetaSpan: 2.86, ridgeAmp: 0.068 },
    { v: 0.65, y: headBaseY + 0.15, zCenter: -0.18, rx: 1.48, rz: 0.98, thetaSpan: 2.94, ridgeAmp: 0.088 },
    { v: 0.86, y: 8.32 + legLift, zCenter: -0.28, rx: 1.88, rz: 1.00, thetaSpan: 3.04, ridgeAmp: 0.095 },
    { v: 1.0, y: 7.58 + legLift, zCenter: -0.32, rx: 2.08, rz: 1.02, thetaSpan: 3.10, ridgeAmp: 0.062 },
  ];

  const sampleMantleRow = (v: number) => {
    if (v <= 0) return profileRows[0];
    for (let i = 0; i < profileRows.length - 1; i++) {
      if (v <= profileRows[i + 1].v) {
        const a = profileRows[i];
        const b = profileRows[i + 1];
        const t = (v - a.v) / (b.v - a.v);
        return {
          v,
          y: THREE.MathUtils.lerp(a.y, b.y, t),
          zCenter: THREE.MathUtils.lerp(a.zCenter, b.zCenter, t),
          rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
          rz: THREE.MathUtils.lerp(a.rz, b.rz, t),
          thetaSpan: THREE.MathUtils.lerp(a.thetaSpan, b.thetaSpan, t),
          ridgeAmp: THREE.MathUtils.lerp(a.ridgeAmp, b.ridgeAmp, t),
        };
      }
    }
    return profileRows[profileRows.length - 1];
  };

  for (let i = 0; i <= vSegs; i++) {
    const v = i / vSegs;
    const row = sampleMantleRow(v);
    for (let j = 0; j <= uSegs; j++) {
      const u = j / uSegs;
      const theta = Math.PI + (u - 0.5) * row.thetaSpan;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // 18 sculpted lock ridges + soft natural S-wave flow + scalloped tapered lower hem
      const lockWave = Math.cos(u * 18 * Math.PI);
      const secondaryWave = Math.sin(u * 9 * Math.PI + v * 5.2) * 0.032 * Math.sin(v * Math.PI);
      const sFlow = Math.sin(v * Math.PI * 2.2 + u * 4.0) * 0.052 * Math.sin(v * Math.PI);
      const outerTaper = Math.sin(u * Math.PI); // pinches edges seamlessly into inner shell
      const hemScallop =
        v > 0.65
          ? ((v - 0.65) / 0.35) *
            (0.24 * Math.abs(Math.sin(u * 9 * Math.PI)) + (1 - outerTaper) * 0.32)
          : 0;

      const radBoost = (lockWave * row.ridgeAmp + secondaryWave + sFlow) * outerTaper;
      const ox = sinT * (row.rx + radBoost);
      const oz = row.zCenter + cosT * (row.rz + radBoost);
      const oy = row.y + hemScallop;

      const thick = 0.14 * (0.45 + 0.55 * outerTaper) * (v > 0.90 ? 1 - ((v - 0.90) / 0.10) * 0.65 : 1);
      const ix = sinT * Math.max(0.18, row.rx - thick);
      const iz = row.zCenter + cosT * Math.max(0.18, row.rz - thick);
      const iy = oy + 0.02 * (1 - v);

      const oIdx = i * cols + j;
      positions[oIdx * 3] = ox;
      positions[oIdx * 3 + 1] = oy;
      positions[oIdx * 3 + 2] = oz;
      const oShade = THREE.MathUtils.clamp(0.84 + lockWave * 0.16, 0.60, 1.06);
      colors[oIdx * 3] = oShade;
      colors[oIdx * 3 + 1] = oShade;
      colors[oIdx * 3 + 2] = oShade;
      uvs[oIdx * 2] = u * 3.0;
      uvs[oIdx * 2 + 1] = v * 2.4;

      const inIdx = wallVerts + oIdx;
      positions[inIdx * 3] = ix;
      positions[inIdx * 3 + 1] = iy;
      positions[inIdx * 3 + 2] = iz;
      colors[inIdx * 3] = 0.56;
      colors[inIdx * 3 + 1] = 0.56;
      colors[inIdx * 3 + 2] = 0.56;
      uvs[inIdx * 2] = u * 3.0;
      uvs[inIdx * 2 + 1] = v * 2.4;
    }
  }

  for (let i = 0; i < vSegs; i++) {
    for (let j = 0; j < uSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);

      const ia = wallVerts + a;
      const ib = wallVerts + b;
      const ic = wallVerts + c;
      const id = wallVerts + d;
      indices.push(ia, id, ib);
      indices.push(ib, id, ic);
    }
  }

  // Stitch scalloped bottom rim + left/right borders into a watertight closed volume
  for (let j = 0; j < uSegs; j++) {
    const ob0 = vSegs * cols + j;
    const ob1 = ob0 + 1;
    const ib0 = wallVerts + ob0;
    const ib1 = wallVerts + ob1;
    indices.push(ob0, ib0, ob1);
    indices.push(ob1, ib0, ib1);
  }
  for (let i = 0; i < vSegs; i++) {
    // Left border (j = 0)
    const ol0 = i * cols;
    const ol1 = (i + 1) * cols;
    const il0 = wallVerts + ol0;
    const il1 = wallVerts + ol1;
    indices.push(ol0, il0, ol1);
    indices.push(ol1, il0, il1);

    // Right border (j = uSegs)
    const or0 = i * cols + uSegs;
    const or1 = (i + 1) * cols + uSegs;
    const ir0 = wallVerts + or0;
    const ir1 = wallVerts + or1;
    indices.push(or0, or1, ir0);
    indices.push(or1, ir1, ir0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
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
      indices.push(botIdx, s + 1, s);
      const tr = (numRings - 1) * cols;
      indices.push(topIdx, tr + s, tr + s + 1);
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
 * Builds an anatomically articulated finger or thumb with 3 (or 2) distinct phalanges,
 * soft palmar pad cushions, subtle interphalangeal joint creases, flared seamless web base,
 * raised dorsal fingernail plate, and smooth palmar-cream to dorsal-blue vertex shading.
 */
function buildDetailedHandDigit(
  pts: Array<[number, number, number]>,
  baseR: number,
  tipR: number,
  isThumb = false,
  palmSideSign = 1, // +1 if +N faces palm front, -1 if -N faces palm front
  creamStrength = 1.0, // 1.0 for open Abhaya palm/fingers, 0.35 for sky-blue Trishul grip
  interdigitalAo = 0.16,
): THREE.BufferGeometry {
  const tubularSegs = 28;
  const radialSegs = 18;
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const frames = computeParallelTransportFrames(curve, tubularSegs);

  const cols = radialSegs + 1;
  const rows = tubularSegs + 1;
  const ringVerts = rows * cols;
  const totalVerts = ringVerts + 2;

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];
  const pt = new THREE.Vector3();

  const blueCol = new THREE.Color(0x90cae8);
  const dorsalHiCol = new THREE.Color(0xbce2f7);
  const creamCol = new THREE.Color(0xf2eae0);
  const nailCol = new THREE.Color(creamStrength >= 0.5 ? 0xebe6de : 0xb2dcf2);

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth finger taper with rounded distal tip dome
    const tipCap = t > 0.86 ? Math.sqrt(Math.max(0.06, 1 - Math.pow((t - 0.86) / 0.14, 2))) : 1.0;
    const webFlare = t < 0.14 ? Math.pow(1 - t / 0.14, 2) * (isThumb ? 0.08 : 0.22) : 0;

    // Anatomical phalanx cushions & subtle joint creases
    let phalanxBulge = 0;
    let jointCrease = 0;
    if (isThumb) {
      phalanxBulge = Math.sin(Math.min(1, t / 0.46) * Math.PI) * 0.08 +
        (t > 0.48 ? Math.sin(((t - 0.48) / 0.52) * Math.PI) * 0.10 : 0);
      jointCrease = Math.exp(-Math.pow((t - 0.48) / 0.048, 2));
    } else {
      const p1 = t < 0.39 ? Math.sin((t / 0.39) * Math.PI) * 0.075 : 0;
      const p2 = t >= 0.39 && t < 0.70 ? Math.sin(((t - 0.39) / 0.31) * Math.PI) * 0.065 : 0;
      const p3 = t >= 0.70 ? Math.sin(((t - 0.70) / 0.30) * Math.PI) * 0.08 : 0;
      phalanxBulge = p1 + p2 + p3;
      jointCrease =
        Math.exp(-Math.pow((t - 0.39) / 0.044, 2)) +
        Math.exp(-Math.pow((t - 0.70) / 0.044, 2));
    }
    const mcpKnuckle = Math.exp(-Math.pow((t - 0.06) / 0.07, 2));

    const rBase = THREE.MathUtils.lerp(baseR, tipR, Math.pow(t, 0.85)) * tipCap * (1 + webFlare);

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const palmCos = Math.cos(theta) * palmSideSign; // +1 on palm pad side, -1 on dorsal nail side

      // Dorsal fingernail plate on distal phalanx (-palmCos) + recessed cuticle shadow
      const tStart = isThumb ? 0.72 : 0.77;
      const tEnd = isThumb ? 0.94 : 0.95;
      const onNail = t > tStart && t < tEnd && palmCos < -0.32;
      const nailMask = onNail
        ? Math.sin(((t - tStart) / (tEnd - tStart)) * Math.PI) *
          Math.max(0, Math.min(1, (-palmCos - 0.32) / 0.34))
        : 0;
      const cuticleShadow =
        t > tStart - 0.04 && t < tStart + 0.04 && palmCos < -0.28
          ? Math.exp(-Math.pow((t - tStart) / 0.022, 2)) * Math.max(0, (-palmCos - 0.28) / 0.6)
          : 0;

      const palmPadBoost = palmCos > 0 ? palmCos * phalanxBulge : 0;
      const dorsalKnuckle = palmCos < 0 ? (-palmCos) * (jointCrease * 0.11 + mcpKnuckle * 0.09) : 0;
      const flexorPinch = palmCos > 0.2 ? palmCos * jointCrease * 0.06 : 0;

      const rx = rBase * (1.04 + webFlare * 0.32);
      const rz = rBase * (0.90 + palmPadBoost + dorsalKnuckle - flexorPinch + nailMask * 0.07 - cuticleShadow * 0.04);

      const cx = Math.cos(theta) * rz;
      const cz = Math.sin(theta) * rx;

      const idx = i * cols + j;
      positions[idx * 3] = pt.x + cx * N.x + cz * B.x;
      positions[idx * 3 + 1] = pt.y + cx * N.y + cz * B.y;
      positions[idx * 3 + 2] = pt.z + cx * N.z + cz * B.z;

      // Color blend in linear space: warm alabaster-ivory palm pad -> sky-cerulean dorsal finger -> subtle nacre nail
      const palmMix = THREE.MathUtils.smoothstep(palmCos, -0.30, 0.42) * creamStrength;
      const dorsalCrest = creamStrength < 0.5 && palmCos < -0.15 ? (-palmCos - 0.15) * 0.22 : 0;

      let cr = THREE.MathUtils.lerp(blueCol.r, dorsalHiCol.r, dorsalCrest);
      let cg = THREE.MathUtils.lerp(blueCol.g, dorsalHiCol.g, dorsalCrest);
      let cb = THREE.MathUtils.lerp(blueCol.b, dorsalHiCol.b, dorsalCrest);

      cr = THREE.MathUtils.lerp(cr, creamCol.r, palmMix);
      cg = THREE.MathUtils.lerp(cg, creamCol.g, palmMix);
      cb = THREE.MathUtils.lerp(cb, creamCol.b, palmMix);

      // Subtle warm crease shading at palmar & dorsal joints + crisp pearl nail tone
      if (palmCos > 0.25 && jointCrease > 0.2) {
        const cDark = jointCrease * 0.15 * palmCos;
        cr *= 1 - cDark * 0.5;
        cg *= 1 - cDark * 0.95;
        cb *= 1 - cDark * 1.1;
      }
      if (palmCos < -0.25 && jointCrease > 0.25) {
        const kFold = jointCrease * 0.14 * (-palmCos);
        cr *= 1 - kFold * 0.6;
        cg *= 1 - kFold * 0.7;
        cb *= 1 - kFold * 0.5;
      }
      if (cuticleShadow > 0.05) {
        cr *= 1 - cuticleShadow * 0.18;
        cg *= 1 - cuticleShadow * 0.16;
        cb *= 1 - cuticleShadow * 0.10;
      }
      if (nailMask > 0.08) {
        const nm = Math.min(1, nailMask * (creamStrength >= 0.5 ? 1.35 : 0.85));
        cr = THREE.MathUtils.lerp(cr, nailCol.r, nm);
        cg = THREE.MathUtils.lerp(cg, nailCol.g, nm);
        cb = THREE.MathUtils.lerp(cb, nailCol.b, nm);
      }

      // Interdigital shadow valleys between adjacent fingers (`|sin(theta)|` near 1)
      const sideValleyAo = 1.0 - interdigitalAo * Math.pow(Math.abs(Math.sin(theta)), 1.65);
      const directionalAo = sideValleyAo * (0.98 + Math.sin(theta) * 0.025);
      colors[idx * 3] = THREE.MathUtils.clamp(cr * directionalAo, 0.05, 1.0);
      colors[idx * 3 + 1] = THREE.MathUtils.clamp(cg * directionalAo, 0.05, 1.0);
      colors[idx * 3 + 2] = THREE.MathUtils.clamp(cb * directionalAo, 0.05, 1.0);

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
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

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
    colors[ci * 3] = creamStrength > 0.6 ? 0.92 : 0.60;
    colors[ci * 3 + 1] = creamStrength > 0.6 ? 0.90 : 0.78;
    colors[ci * 3 + 2] = creamStrength > 0.6 ? 0.87 : 0.89;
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

const SHIVA_HEAD_PROFILE: ReadonlyArray<[number, number, number, number]> = [
  [0.00, 0.32, 0.34, 0.04], // seated cleanly inside top of neck
  [0.08, 0.39, 0.42, 0.06], // upper neck collar entry
  [0.16, 0.54, 0.66, 0.14], // smooth rounded chin / submental transition
  [0.28, 0.71, 0.79, 0.16], // jaw / mouth line
  [0.42, 0.82, 0.86, 0.15], // lower cheek / nose base
  [0.56, 0.86, 0.89, 0.15], // cheekbones / eyes
  [0.70, 0.84, 0.88, 0.14], // supraorbital / temples
  [0.82, 0.77, 0.83, 0.13], // broad upright forehead / hairline
  [0.92, 0.58, 0.69, 0.09], // rounded crown
  [1.00, 0.01, 0.01, 0.05], // skull apex inside Jata bun
];

function computePchipSlopes(xs: number[], ys: number[]): number[] {
  const n = xs.length;
  const d: number[] = new Array(n - 1);
  const h: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
    d[i] = (ys[i + 1] - ys[i]) / h[i];
  }
  const m: number[] = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return m;
}

const SHIVA_PROFILE_V = SHIVA_HEAD_PROFILE.map((r) => r[0]);
const SHIVA_PROFILE_RX = SHIVA_HEAD_PROFILE.map((r) => r[1]);
const SHIVA_PROFILE_RZ = SHIVA_HEAD_PROFILE.map((r) => r[2]);
const SHIVA_PROFILE_ZSHIFT = SHIVA_HEAD_PROFILE.map((r) => r[3]);
const SHIVA_SLOPES_RX = computePchipSlopes(SHIVA_PROFILE_V, SHIVA_PROFILE_RX);
const SHIVA_SLOPES_RZ = computePchipSlopes(SHIVA_PROFILE_V, SHIVA_PROFILE_RZ);
const SHIVA_SLOPES_ZSHIFT = computePchipSlopes(SHIVA_PROFILE_V, SHIVA_PROFILE_ZSHIFT);

function evalPchip(xs: number[], ys: number[], ms: number[], x: number): number {
  if (x <= xs[0]) return ys[0];
  const last = xs.length - 1;
  if (x >= xs[last]) return ys[last];
  for (let i = 0; i < last; i++) {
    if (x <= xs[i + 1]) {
      const h = xs[i + 1] - xs[i];
      const t = (x - xs[i]) / h;
      const t2 = t * t;
      const oneMinusT = 1 - t;
      const h00 = (1 + 2 * t) * oneMinusT * oneMinusT;
      const h10 = t * oneMinusT * oneMinusT;
      const h01 = t2 * (3 - 2 * t);
      const h11 = t2 * (t - 1);
      return h00 * ys[i] + h10 * h * ms[i] + h01 * ys[i + 1] + h11 * h * ms[i + 1];
    }
  }
  return ys[last];
}

function sampleShivaHeadCrossSection(v: number): { rx: number; rz: number; zShift: number } {
  return {
    rx: evalPchip(SHIVA_PROFILE_V, SHIVA_PROFILE_RX, SHIVA_SLOPES_RX, v),
    rz: evalPchip(SHIVA_PROFILE_V, SHIVA_PROFILE_RZ, SHIVA_SLOPES_RZ, v),
    zShift: evalPchip(SHIVA_PROFILE_V, SHIVA_PROFILE_ZSHIFT, SHIVA_SLOPES_ZSHIFT, v),
  };
}

function shivaSmoothBell(x: number, mu: number, halfWidth: number): number {
  const d = Math.abs(x - mu) / halfWidth;
  if (d >= 1) return 0;
  return 0.5 + 0.5 * Math.cos(Math.PI * d);
}

/**
 * Shared analytical surface evaluator for Shiva's sculpted head and face.
 * Uses a monotone C1 PCHIP cross-section profile (zero terraced ledges/rings),
 * bounded cosine-bell facial reliefs, and clean almond eye apertures so the
 * 192x160 mesh and 3D eyeballs align seamlessly.
 */
function evaluateShivaHeadSurface(
  theta: number,
  v: number,
  headBaseY: number,
  includeEyeRecess = true,
): { x: number; y: number; z: number; shade: number } {
  const y = headBaseY + 0.12 + v * 2.38;
  const { rx, rz, zShift } = sampleShivaHeadCrossSection(v);

  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  // C1-smooth subtle frontal planar broadening across the face (zero crease at cosT=0)
  const flatFrontCos =
    cosT > 0 ? cosT + 0.18 * cosT * cosT * (1 - cosT) : cosT;

  let x = sinT * rx;
  let z = flatFrontCos * rz + zShift;
  let shade = 1.0;

  if (cosT > -0.15) {
    const frontMask = Math.max(0, Math.min(1, (cosT + 0.15) / 0.45));
    const absT = Math.abs(theta);

    // Broad gentle brow ridge & frontal forehead plane
    const browArch =
      (shivaSmoothBell(theta, 0.32, 0.28) + shivaSmoothBell(theta, -0.32, 0.28)) *
      shivaSmoothBell(v, 0.620, 0.055) *
      frontMask;
    z += browArch * 0.042;

    // Gentle almond orbital socket & seamless upper/lower eyelid cushions
    const dThetaEye = absT - SHIVA_FACE_SPEC.thetaEye;
    const halfEyeT = 0.168;
    if (includeEyeRecess && Math.abs(dThetaEye) < halfEyeT) {
      const tNorm = dThetaEye / halfEyeT;
      const tSpan = Math.sqrt(Math.max(0, 1 - tNorm * tNorm));
      const eyeTiltV = tNorm * 0.007; // serene upward lotus-eye outer corner
      const vRel = v - SHIVA_FACE_SPEC.vEye - eyeTiltV;
      const vUpper = 0.026 * Math.pow(tSpan, 0.80);
      const vLower = -0.023 * Math.pow(tSpan, 0.80);

      if (vRel >= vLower && vRel <= vUpper) {
        const halfH = Math.max(0.003, (vUpper - vLower) * 0.5);
        const midV = (vUpper + vLower) * 0.5;
        const nV = Math.abs(vRel - midV) / halfH;
        const depth = Math.sqrt(Math.max(0, 1 - nV * nV)) * tSpan;
        z -= depth * 0.088 * frontMask;
        shade -= depth * 0.08 * frontMask;
      }
      // Seamless upper/lower eyelid cushions enveloping the eyeball rim smoothly
      const upperHood = shivaSmoothBell(vRel, vUpper + 0.008, 0.018) * tSpan * frontMask;
      const lowerHood = shivaSmoothBell(vRel, vLower - 0.006, 0.015) * tSpan * frontMask;
      z += upperHood * 0.028 + lowerHood * 0.022;
    }

    // Smooth youthful malar cheekbones (zero gaunt lower hollows!)
    const cheekBone =
      (shivaSmoothBell(theta, 0.46, 0.24) + shivaSmoothBell(theta, -0.46, 0.24)) *
      shivaSmoothBell(v, SHIVA_FACE_SPEC.vCheekbone, 0.095) *
      frontMask;
    z += cheekBone * 0.048;

    // Classical straight noble nose (broad bounded cosine bridge — never a sharp knife!)
    if (v > 0.340 && v < 0.585) {
      const vt = THREE.MathUtils.clamp((0.585 - v) / (0.585 - 0.395), 0, 1);
      const halfBridgeW = THREE.MathUtils.lerp(0.130, 0.155, vt);
      const bridgeBell = shivaSmoothBell(theta, 0, halfBridgeW);
      const vBridgeProf =
        v >= 0.395
          ? Math.sin(vt * Math.PI * 0.48 + 0.12)
          : shivaSmoothBell(v, 0.395, 0.055);
      const noseH = bridgeBell * vBridgeProf * frontMask;
      const tipDome =
        shivaSmoothBell(theta, 0, 0.130) *
        shivaSmoothBell(v, SHIVA_FACE_SPEC.vNoseTip, 0.042) *
        frontMask;
      const alarWings =
        (shivaSmoothBell(theta, 0.128, 0.072) + shivaSmoothBell(theta, -0.128, 0.072)) *
        shivaSmoothBell(v, 0.376, 0.034) *
        frontMask;
      const underNostril =
        (shivaSmoothBell(theta, 0.068, 0.036) + shivaSmoothBell(theta, -0.068, 0.036)) *
        shivaSmoothBell(v, 0.356, 0.018) *
        frontMask;

      z += noseH * 0.130 + tipDome * 0.044 + alarWings * 0.062 - underNostril * 0.018;
      shade -= underNostril * 0.06;
    }

    // Smooth serene convex mouth cushion & closed smiling lips (ZERO O-hole!)
    const mouthMuzzle =
      shivaSmoothBell(theta, 0, 0.300) *
      shivaSmoothBell(v, SHIVA_FACE_SPEC.vLipPart, 0.078) *
      frontMask;
    const upperLip =
      shivaSmoothBell(theta, 0, 0.258) *
      shivaSmoothBell(v, SHIVA_FACE_SPEC.vUpperLip, 0.025) *
      frontMask;
    const lowerLip =
      shivaSmoothBell(theta, 0, 0.236) *
      shivaSmoothBell(v, SHIVA_FACE_SPEC.vLowerLip, 0.026) *
      frontMask;
    const lipPartCrease =
      shivaSmoothBell(theta, 0, 0.258) *
      shivaSmoothBell(v, SHIVA_FACE_SPEC.vLipPart, 0.008) *
      frontMask;

    z += mouthMuzzle * 0.034 + upperLip * 0.022 + lowerLip * 0.026 - lipPartCrease * 0.006;
    shade -= lipPartCrease * 0.04;

    // Gentle broad mentolabial fold & smooth noble rounded chin (zero horizontal ridge!)
    const mento =
      shivaSmoothBell(theta, 0, 0.24) *
      shivaSmoothBell(v, SHIVA_FACE_SPEC.vMentolabial, 0.032) *
      frontMask;
    const chinDome =
      shivaSmoothBell(theta, 0, 0.32) *
      shivaSmoothBell(v, 0.168, 0.082) *
      frontMask;
    z += chinDome * 0.032 - mento * 0.010;

    if (v < 0.18 && absT < 1.1) {
      const submental = (1 - v / 0.18) * Math.max(0, 1 - absT / 1.1);
      shade -= submental * 0.08;
    }
  }

  // Sculpted Jata hair volume along crown and back of skull ONLY (never overhanging forehead!)
  if (v > 0.85 || cosT < -0.18) {
    const backMask = Math.max(0, Math.min(1, (-cosT - 0.16) * 1.45));
    const crownMask = Math.max(0, Math.min(1, (v - 0.85) * 6.5));
    const hairLift = Math.max(backMask * (v > 0.22 ? 1 : 0), crownMask);
    const wave = Math.sin(theta * 14 + v * 12) * 0.018;
    x += sinT * hairLift * (0.065 + wave);
    z += flatFrontCos * hairLift * (0.065 + wave);
  }

  return {
    x,
    y,
    z,
    shade: THREE.MathUtils.clamp(shade, 0.82, 1.04),
  };
}

/**
 * High-Detail Sculpted Himalayan Deity Head/Face Geometry (192x160 grid)
 * matching `image_250823dd.png` classical serene proportions & `faceThetaToU(theta)`.
 */
function buildSculptedShivaHeadGeometry(headBaseY = 9.55): THREE.BufferGeometry {
  const uSegs = 192;
  const vSegs = 160;
  const cols = uSegs + 1;
  const count = (vSegs + 1) * cols;

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const theta = (iu / uSegs - 0.5) * Math.PI * 2;
      const pt = evaluateShivaHeadSurface(theta, v, headBaseY, true);

      const idx = iv * cols + iu;
      positions[idx * 3] = pt.x;
      positions[idx * 3 + 1] = pt.y;
      positions[idx * 3 + 2] = pt.z;

      colors[idx * 3] = pt.shade;
      colors[idx * 3 + 1] = pt.shade;
      colors[idx * 3 + 2] = pt.shade;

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

/**
 * Creates a spherical eyeball geometry with orthographic front-hemisphere UVs
 * aligned directly along +Z and compensated for non-uniform scale so irises stay round.
 */
function createCenteredEyeGeometry(radius: number, aspect = 1.0): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 28, 24);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const uvScaleX = 0.46;
  const uvScaleY = 0.46 / Math.max(0.5, aspect);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z >= 0) {
      uv.setXY(i, 0.5 + (x / radius) * uvScaleX, 0.5 + (y / radius) * uvScaleY);
    } else {
      const rEdge = Math.hypot(x, y) || 1;
      uv.setXY(i, 0.5 + (x / rEdge) * uvScaleX, 0.5 + (y / rEdge) * uvScaleY);
    }
  }
  uv.needsUpdate = true;
  ensureVertexColor(geo, 1.0, 1.0, 1.0);
  return geo;
}

/**
 * Assembles the realistic 3D head, face, glossy 3D eyeballs nested cleanly inside
 * sculpted almond eye apertures, sleek kohl lash rims, low-profile arched eyebrows,
 * flush Trinetra, swept-back side hair framing, mirrored ears, and brass Kundalas.
 */
function buildDetailedShivaHeadAndFace(
  group: THREE.Group,
  headBaseY: number,
  faceSkinMat: THREE.Material,
  skinMat: THREE.Material,
  hairMat: THREE.Material,
  kundalaBrassMat: THREE.Material,
  mats: PumdikotPbrMaterials,
): void {
  const headMesh = new THREE.Mesh(buildSculptedShivaHeadGeometry(headBaseY), faceSkinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  group.add(headMesh);

  const eyeMap = buildShivaEyeTexture();
  const eyeballMat = getCachedMaterial(mats, 'pumdikot-sculpt-eyeball-v7', () =>
    new THREE.MeshPhysicalMaterial({
      map: eyeMap,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.95,
    }),
  );

  const kohlMat = getCachedMaterial(mats, 'pumdikot-sculpt-kohl-v7', () =>
    new THREE.MeshStandardMaterial({
      color: 0x0b0d14,
      roughness: 0.62,
      metalness: 0.03,
      vertexColors: true,
    }),
  );

  const browHairMat = getCachedMaterial(mats, 'pumdikot-sculpt-brow-v7', () =>
    new THREE.MeshStandardMaterial({
      color: 0x0e1118,
      roughness: 0.78,
      metalness: 0.02,
      vertexColors: true,
    }),
  );

  // Sample un-recessed facial surface for snug 3D accents
  const facePt = (theta: number, v: number, push = 0): [number, number, number] => {
    const p = evaluateShivaHeadSurface(theta, v, headBaseY, false);
    const nx = Math.sin(theta);
    const nz = Math.cos(theta);
    return [p.x + nx * push, p.y, p.z + nz * push];
  };

  // 1. Large Calm Sacred 3D Eyeballs Rotated Tangentially to Skull, Sleek Kohl Rims & Bold Brows
  const eyeRadius = 0.142;
  const eyeScaleX = 1.00;
  const eyeScaleY = 0.80;
  const eyeScaleZ = 0.42;
  const rxEye = eyeRadius * eyeScaleX;
  const ryEye = eyeRadius * eyeScaleY;
  const rzEye = eyeRadius * eyeScaleZ;
  const eyeGeo = createCenteredEyeGeometry(eyeRadius, eyeScaleX / eyeScaleY);

  for (const sx of [-1, 1]) {
    const eyePlanePt = evaluateShivaHeadSurface(
      sx * SHIVA_FACE_SPEC.thetaEye,
      SHIVA_FACE_SPEC.vEye,
      headBaseY,
      false,
    );
    const yaw = sx * 0.32;
    const eyeCx = eyePlanePt.x - sx * 0.014;
    const eyeCy = eyePlanePt.y;
    const eyeCz = eyePlanePt.z - 0.054;

    const eyeball = new THREE.Mesh(eyeGeo, eyeballMat);
    eyeball.position.set(eyeCx, eyeCy, eyeCz);
    eyeball.scale.set(eyeScaleX, eyeScaleY, eyeScaleZ);
    eyeball.rotation.y = yaw;
    eyeball.castShadow = false;
    eyeball.receiveShadow = false;
    group.add(eyeball);

    // Places sleek kohl lash margin directly onto rotated eyeball / almond rim curvature
    const lidPt = (theta: number, v: number, radialClearance: number): [number, number, number] => {
      const p = evaluateShivaHeadSurface(theta, v, headBaseY, false);
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const relX = p.x - eyeCx;
      const dxLocal = (relX * cosY) / rxEye;
      const dyLocal = (p.y - eyeCy) / ryEye;
      const r2 = dxLocal * dxLocal + dyLocal * dyLocal;
      const zLocal = rzEye * Math.sqrt(Math.max(0, 1 - Math.min(1, r2)));
      const eyeCapZ = eyeCz + zLocal * cosY - relX * sinY;
      return [p.x, p.y, Math.max(p.z + 0.002, eyeCapZ + radialClearance)];
    };

    // Crisp Dark-Kohl Upper Eyeliner & Gentle Outer Wing (tapered lotus-eye shape)
    const upperLashPts: Array<[number, number, number]> = [
      lidPt(sx * 0.180, 0.523, 0.004),
      lidPt(sx * 0.258, 0.550, 0.009),
      lidPt(sx * 0.345, 0.556, 0.011),
      lidPt(sx * 0.432, 0.550, 0.009),
      lidPt(sx * 0.520, 0.538, 0.005),
    ];
    const upperLashGeo = buildSculptedSplineLimb(
      upperLashPts,
      (t) => {
        const arc = Math.sin(t * Math.PI);
        const r = 0.004 + arc * 0.007;
        return { rx: r, rz: r * 0.72, shade: 1.0 };
      },
      18,
      8,
      true,
    );
    const upperLashMesh = new THREE.Mesh(upperLashGeo, kohlMat);
    upperLashMesh.castShadow = false;
    group.add(upperLashMesh);

    // Crisp Dark-Kohl Lower Lash Margin
    const lowerKohlGeo = buildSculptedSplineLimb(
      [
        lidPt(sx * 0.182, 0.522, 0.004),
        lidPt(sx * 0.260, 0.509, 0.007),
        lidPt(sx * 0.345, 0.507, 0.008),
        lidPt(sx * 0.432, 0.514, 0.007),
        lidPt(sx * 0.508, 0.536, 0.004),
      ],
      (t) => {
        const r = 0.003 + Math.sin(t * Math.PI) * 0.004;
        return { rx: r, rz: r * 0.72, shade: 1.0 };
      },
      16,
      6,
      true,
    );
    const lowerKohlMesh = new THREE.Mesh(lowerKohlGeo, kohlMat);
    lowerKohlMesh.castShadow = false;
    group.add(lowerKohlMesh);

    // Bold Low-Profile Arched 3D Eyebrows aligned with painted feathered brows
    const browPts: Array<[number, number, number]> = [
      facePt(sx * 0.100, 0.593, 0.004),
      facePt(sx * 0.220, 0.629, 0.006),
      facePt(sx * 0.340, 0.645, 0.006),
      facePt(sx * 0.460, 0.631, 0.005),
      facePt(sx * 0.572, 0.600, 0.003),
    ];
    const browGeo = buildSculptedSplineLimb(
      browPts,
      (t) => {
        const taper = THREE.MathUtils.lerp(1.0, 0.24, Math.pow(t, 1.35)) * Math.sin(0.24 + t * 2.52);
        const r = 0.019 * Math.max(0.22, taper);
        return { rx: r * 1.15, rz: r * 0.40, shade: 1.0 };
      },
      18,
      8,
      true,
    );
    const browMesh = new THREE.Mesh(browGeo, browHairMat);
    browMesh.castShadow = false;
    group.add(browMesh);
  }

  // 2. Horizontal Almond Trinetra (Third Eye) Flush Across Broad Forehead Tripundra
  const trinetraPt = evaluateShivaHeadSurface(0, SHIVA_FACE_SPEC.vTripundra, headBaseY, false);
  const trinetraGroup = new THREE.Group();
  trinetraGroup.position.set(0, trinetraPt.y, trinetraPt.z + 0.003);
  trinetraGroup.rotation.x = -0.05;

  const trinetraRimGeo = ensureVertexColor(new THREE.TorusGeometry(0.064, 0.0075, 8, 22), 1.0, 1.0, 1.0);
  const trinetraRim = new THREE.Mesh(trinetraRimGeo, kohlMat);
  trinetraRim.scale.set(1.36, 0.60, 0.40);
  trinetraRim.castShadow = false;
  const trinetraEyeGeo = createCenteredEyeGeometry(0.060, 1.28 / 0.58);
  const trinetraEye = new THREE.Mesh(trinetraEyeGeo, eyeballMat);
  trinetraEye.scale.set(1.28, 0.58, 0.20);
  trinetraEye.position.z = 0.001;
  trinetraEye.castShadow = false;
  trinetraGroup.add(trinetraRim, trinetraEye);
  group.add(trinetraGroup);

  // 3. Natural Multi-Layered Swept-Back Crown & Temple Hair Framing (sculpted twisted Jata waves)
  const sweepGeos: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    const waveSpecs: Array<{
      pts: Array<[number, number, number]>;
      rStart: number;
      rEnd: number;
      turns: number;
    }> = [
      {
        pts: [
          facePt(sx * 0.08, 0.885, 0.004),
          facePt(sx * 0.42, 0.878, 0.016),
          facePt(sx * 0.82, 0.828, 0.022),
          facePt(sx * 1.18, 0.720, 0.012),
        ],
        rStart: 0.068,
        rEnd: 0.095,
        turns: 1.25,
      },
      {
        pts: [
          facePt(sx * 0.34, 0.860, 0.002),
          facePt(sx * 0.68, 0.824, 0.014),
          facePt(sx * 1.00, 0.725, 0.018),
          facePt(sx * 1.30, 0.590, 0.002),
        ],
        rStart: 0.056,
        rEnd: 0.082,
        turns: 1.4,
      },
      {
        pts: [
          facePt(sx * 0.66, 0.818, -0.008),
          facePt(sx * 0.88, 0.735, 0.008),
          facePt(sx * 1.10, 0.620, 0.008),
          facePt(sx * 1.32, 0.480, -0.016),
        ],
        rStart: 0.048,
        rEnd: 0.072,
        turns: 1.5,
      },
      {
        pts: [
          facePt(sx * 0.14, 0.905, 0.006),
          facePt(sx * 0.52, 0.892, 0.018),
          facePt(sx * 0.94, 0.848, 0.018),
          facePt(sx * 1.38, 0.765, -0.004),
        ],
        rStart: 0.062,
        rEnd: 0.088,
        turns: 1.3,
      },
      // Snug retro-auricular Jata curtain flowing directly behind the ear & Kundala hoop (eliminates sky gap behind ears)
      {
        pts: [
          facePt(sx * 0.88, 0.805, 0.010),
          facePt(sx * 1.24, 0.690, 0.020),
          [sx * 1.06, headBaseY + 1.08, -0.06],
          [sx * 1.18, headBaseY + 0.50, -0.14],
        ],
        rStart: 0.072,
        rEnd: 0.102,
        turns: 1.5,
      },
      {
        pts: [
          facePt(sx * 1.02, 0.765, 0.012),
          [sx * 0.96, headBaseY + 1.48, -0.10],
          [sx * 1.04, headBaseY + 0.88, -0.12],
          [sx * 1.22, headBaseY + 0.36, -0.16],
        ],
        rStart: 0.084,
        rEnd: 0.114,
        turns: 1.4,
      },
      // Inner curtain hair draping right behind the Kundala hoop and neck side (zero sky gap inside hoop)
      {
        pts: [
          facePt(sx * 1.14, 0.710, -0.004),
          [sx * 0.84, headBaseY + 1.05, -0.05],
          [sx * 0.88, headBaseY + 0.64, -0.04],
          [sx * 1.04, headBaseY + 0.14, -0.10],
        ],
        rStart: 0.076,
        rEnd: 0.112,
        turns: 1.4,
      },
    ];
    for (let wi = 0; wi < waveSpecs.length; wi++) {
      const ws = waveSpecs[wi];
      sweepGeos.push(
        buildSculptedJataLockGeometry(
          ws.pts,
          ws.rStart,
          ws.rEnd,
          16,
          10,
          ws.turns,
          0.12,
          sx * (wi % 2 === 0 ? 1 : -1),
        ),
      );
    }
  }
  const mergedSweeps = mergeGeometries(sweepGeos, false);
  for (const g of sweepGeos) g.dispose();
  if (mergedSweeps) {
    const sweepMesh = new THREE.Mesh(mergedSweeps, hairMat);
    sweepMesh.castShadow = true;
    sweepMesh.receiveShadow = true;
    group.add(sweepMesh);
  }

  // 4. Mirrored High-Detail Anatomical Sculpted Ears (Helix, Antihelix, Concha, Tragus, Pierced Lobe) & Brass Kundalas
  for (const sx of [-1, 1]) {
    const ex = sx * 0.78;
    const ey = headBaseY + 1.24;
    const ez = -0.01;
    // Outward normal (~64 deg from +Z) & backward tangent hugging side of cranium
    const outX = sx * 0.89;
    const outZ = 0.456;
    const backX = sx * 0.456;
    const backZ = -0.89;
    const toEarWorld = (uBack: number, vUp: number, wOut: number): [number, number, number] => [
      ex + backX * uBack + outX * wOut,
      ey + vUp,
      ez + backZ * uBack + outZ * wOut,
    ];

    // Sculpted solid ear base backing & shaded concha bowl
    const earBackGeo = buildAnatomicalLoft(
      [
        { center: toEarWorld(0.02, -0.34, 0.02), rx: 0.085, rz: 0.055 },
        { center: toEarWorld(0.05, -0.14, 0.04), rx: 0.125, rz: 0.072 },
        { center: toEarWorld(0.06, 0.12, 0.05), rx: 0.145, rz: 0.076 },
        { center: toEarWorld(0.03, 0.30, 0.04), rx: 0.102, rz: 0.056 },
      ].map((s) => ({
        ...s,
        modulate: (theta: number) => ({
          dx: 0,
          dy: 0,
          dz: 0,
          shade: THREE.MathUtils.clamp(0.84 + Math.cos(theta) * 0.10, 0.72, 0.98),
        }),
      })),
      18,
      true,
    );
    const earBackMesh = new THREE.Mesh(earBackGeo, skinMat);
    earBackMesh.castShadow = true;
    earBackMesh.receiveShadow = true;
    group.add(earBackMesh);

    // Recessed darkened concha acoustic cavity
    const conchaGeo = ensureVertexColor(new THREE.SphereGeometry(0.105, 14, 12), 0.74, 0.74, 0.74);
    const concha = new THREE.Mesh(conchaGeo, skinMat);
    const cPos = toEarWorld(0.01, -0.02, 0.065);
    concha.position.set(cPos[0], cPos[1], cPos[2]);
    concha.scale.set(0.68, 1.38, 0.62);
    concha.rotation.y = sx * 1.10;
    group.add(concha);

    // Outer rolled Helix Rim sweeping from anterior root over crown down into the lobe
    const helixGeo = buildSculptedSplineLimb(
      [
        toEarWorld(-0.06, 0.16, 0.05),
        toEarWorld(0.03, 0.32, 0.075),
        toEarWorld(0.15, 0.24, 0.095),
        toEarWorld(0.18, 0.02, 0.095),
        toEarWorld(0.13, -0.18, 0.088),
        toEarWorld(0.05, -0.32, 0.085),
      ],
      (t) => {
        const taper = 0.036 + Math.sin(t * Math.PI) * 0.018;
        return { rx: taper, rz: taper * 0.88, shade: 0.98 };
      },
      20,
      10,
      true,
    );
    const helixMesh = new THREE.Mesh(helixGeo, skinMat);
    helixMesh.castShadow = true;
    group.add(helixMesh);

    // Inner Antihelix Ridge + Tragus nodule framing the ear canal
    const antihelixGeo = buildSculptedSplineLimb(
      [
        toEarWorld(0.02, 0.20, 0.075),
        toEarWorld(0.08, 0.08, 0.088),
        toEarWorld(0.07, -0.08, 0.086),
        toEarWorld(0.02, -0.18, 0.078),
      ],
      (t) => {
        const r = 0.028 + Math.sin(t * Math.PI) * 0.012;
        return { rx: r, rz: r * 0.82, shade: 0.95 };
      },
      12,
      8,
      true,
    );
    const antihelixMesh = new THREE.Mesh(antihelixGeo, skinMat);
    group.add(antihelixMesh);

    const tragusGeo = ensureVertexColor(new THREE.SphereGeometry(0.044, 10, 8), 0.96, 0.96, 0.96);
    const tragus = new THREE.Mesh(tragusGeo, skinMat);
    const tPos = toEarWorld(-0.07, -0.04, 0.078);
    tragus.position.set(tPos[0], tPos[1], tPos[2]);
    tragus.scale.set(0.76, 1.32, 0.65);
    group.add(tragus);

    // Elongated Pierced Earlobe physically wrapping around the exact top arc of the Brass Kundala
    const piercePt = toEarWorld(0.04, -0.33, 0.082);
    const lobeLoopGeo = buildSculptedSplineLimb(
      [
        toEarWorld(-0.03, -0.18, 0.068),
        toEarWorld(0.01, -0.30, 0.084),
        [piercePt[0], piercePt[1] - 0.036, piercePt[2] + 0.012],
        toEarWorld(0.09, -0.29, 0.088),
        toEarWorld(0.13, -0.18, 0.082),
      ],
      (t) => {
        const bulge = 0.046 + Math.sin(t * Math.PI) * 0.026;
        return { rx: bulge, rz: bulge * 0.86, shade: 0.95 };
      },
      16,
      10,
      true,
    );
    const lobeLoop = new THREE.Mesh(lobeLoopGeo, skinMat);
    lobeLoop.castShadow = true;
    group.add(lobeLoop);

    // Prominent Brass-Gold Kundala Ring suspended with zero gap directly through the pierced earlobe
    const kundalaR = 0.228;
    const kundala = new THREE.Mesh(new THREE.TorusGeometry(kundalaR, 0.056, 16, 36), kundalaBrassMat);
    kundala.rotation.y = sx * 0.26;
    kundala.position.set(piercePt[0], piercePt[1] - kundalaR + 0.012, piercePt[2] + 0.010);
    kundala.castShadow = true;
    group.add(kundala);

    // Hammered brass clasp saddle where the Kundala pierces the earlobe
    const claspGeo = new THREE.TorusGeometry(0.064, 0.024, 10, 18);
    const clasp = new THREE.Mesh(claspGeo, kundalaBrassMat);
    clasp.rotation.x = Math.PI * 0.5;
    clasp.position.set(piercePt[0], piercePt[1] - 0.016, piercePt[2] + 0.010);
    group.add(clasp);
  }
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
    idx.push(botCenter, rs + 1, rs);
    const tr = vRings * cols;
    idx.push(topCenter, tr + rs, tr + rs + 1);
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

  // Draped Tiger Pelt Blanket sitting atop rock mound (y = 1.25 .. 1.92m, strict outward-upward Lathe winding)
  const peltPts = [
    new THREE.Vector2(0.0, 1.40),
    new THREE.Vector2(4.62, 1.24),
    new THREE.Vector2(5.24, 1.18),
    new THREE.Vector2(5.42, 1.32),
    new THREE.Vector2(5.16, 1.62),
    new THREE.Vector2(4.48, 1.78),
    new THREE.Vector2(2.85, 1.88),
    new THREE.Vector2(0.0, 1.90),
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
  withGoldSpacers = true,
): void {
  const curve = new THREE.CatmullRomCurve3(
    pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    closed,
  );
  // Tight kissing bead spacing (~1.52x radius) so individual seeds never look sparse or cartoonish
  const actualCount =
    beadCount > 0 ? beadCount : Math.max(16, Math.round(curve.getLength() / (beadRadius * 1.52)));

  // Continuous braided inner thread running through the beads so no gap shows empty sky
  const cordSegs = Math.max(24, Math.min(64, actualCount));
  const cordPts: Array<[number, number, number]> = [];
  const tmpCord = new THREE.Vector3();
  for (let k = 0; k <= cordSegs; k++) {
    const ct = closed ? (k % cordSegs) / cordSegs : k / cordSegs;
    curve.getPointAt(ct, tmpCord);
    cordPts.push([tmpCord.x, tmpCord.y, tmpCord.z]);
  }
  const cordGeo = buildSculptedSplineLimb(
    cordPts,
    () => ({ rx: beadRadius * 0.30, rz: beadRadius * 0.30, shade: 0.42 }),
    cordSegs,
    6,
    !closed,
  );
  const cordMesh = new THREE.Mesh(cordGeo, rudrakshaMat);
  parent.add(cordMesh);

  // Organic 5-mukhi bumpy Rudraksha seed geometry (14x10)
  const baseBead = new THREE.SphereGeometry(beadRadius, 14, 10);
  const bPos = baseBead.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const ang = Math.atan2(x, z);
    const hNorm = y / Math.max(1e-4, beadRadius);
    const mukhi = 1 - 0.16 * Math.pow(Math.abs(Math.sin(ang * 2.5)), 2.2);
    const wart = 1 + 0.05 * Math.sin(ang * 10 + hNorm * 8);
    bPos.setXYZ(i, x * mukhi * wart, y * 0.86, z * mukhi * wart);
  }
  baseBead.computeVertexNormals();
  const nonIdxBead = baseBead.index ? baseBead.toNonIndexed() : baseBead;
  ensureVertexColor(nonIdxBead);

  // Subtle flat metallic collar cap between Rudraksha seeds (replaces cartoon floating gold marbles)
  const spacerProto = new THREE.CylinderGeometry(beadRadius * 0.54, beadRadius * 0.54, beadRadius * 0.42, 10);
  const nonIdxSpacer = spacerProto.index ? spacerProto.toNonIndexed() : spacerProto;
  ensureVertexColor(nonIdxSpacer);

  const beadGeos: THREE.BufferGeometry[] = [];
  const spacerGeos: THREE.BufferGeometry[] = [];
  const p = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const qAlign = new THREE.Quaternion();
  const qSpin = new THREE.Quaternion();
  const m4 = new THREE.Matrix4();
  const sVec = new THREE.Vector3();

  for (let i = 0; i < actualCount; i++) {
    const t = closed ? i / actualCount : i / Math.max(1, actualCount - 1);
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tangent).normalize();
    qAlign.setFromUnitVectors(upVec, tangent);

    if (withGoldSpacers && i % 11 === 5) {
      m4.compose(p, qAlign, sVec.set(1, 1, 1));
      const sg = nonIdxSpacer.clone();
      sg.applyMatrix4(m4);
      spacerGeos.push(sg);
    } else {
      const spinAngle = hash2d(i, 7, 401) * Math.PI * 2;
      qSpin.setFromAxisAngle(tangent, spinAngle);
      qSpin.multiply(qAlign);
      const jScale = 0.94 + hash2d(i, 13, 409) * 0.12;
      m4.compose(p, qSpin, sVec.set(jScale, jScale, jScale));

      const bg = nonIdxBead.clone();
      bg.applyMatrix4(m4);
      const shadeJitter = 0.86 + hash2d(i, 19, 419) * 0.24;
      const colAttr = bg.attributes.color as THREE.BufferAttribute;
      for (let ci = 0; ci < colAttr.count; ci++) {
        colAttr.setXYZ(ci, shadeJitter, shadeJitter, shadeJitter);
      }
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
  // Seated snugly around arm circumference so beads hug skin naturally
  const rBand = armRadiusAtT + beadRadius * 0.34;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const vx = center.x + (Math.cos(a) * N.x * 1.04 + Math.sin(a) * B.x * 0.96) * rBand;
    const vy = center.y + (Math.cos(a) * N.y * 1.04 + Math.sin(a) * B.y * 0.96) * rBand;
    const vz = center.z + (Math.cos(a) * N.z * 1.04 + Math.sin(a) * B.z * 0.96) * rBand;
    ringPts.push([vx, vy, vz]);
  }
  addSculptedRudrakshaMala(parent, ringPts, 0, beadRadius, rudrakshaMat, spacerMat, true, false);
}

/**
 * Builds a true sculpted 3D lenticular/bi-convex Chandrama crescent moon
 * (no flat extruded slab edges): convex belly faces +X, sharp needle horns
 * point left (-X) and curve gracefully inward, ready to hug Shiva's Jata bun.
 */
function buildSculptedCrescentMoonGeometry(
  rOut = 0.58,
  rIn = 0.52,
  innerOffset = 0.17,
  maxHalfThick = 0.092,
  alongSegs = 44,
  radialSegs = 20,
): THREE.BufferGeometry {
  const xInt = (rIn * rIn - rOut * rOut - innerOffset * innerOffset) / (2 * innerOffset);
  const yInt = Math.sqrt(Math.max(1e-4, rOut * rOut - xInt * xInt));
  const aOutMax = Math.atan2(yInt, xInt);
  const aInMax = Math.atan2(yInt, xInt + innerOffset);

  const cols = radialSegs + 1;
  const rows = alongSegs + 1;
  const ringVerts = rows * cols;
  const totalVerts = ringVerts + 2;

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  for (let i = 0; i <= alongSegs; i++) {
    const t = THREE.MathUtils.lerp(0.01, 0.99, i / alongSegs);
    const s = t * 2 - 1; // -1 (lower tip) .. +1 (upper tip)
    const aOut = s * aOutMax;
    const aIn = s * aInMax;

    const ox = Math.cos(aOut) * rOut;
    const oy = Math.sin(aOut) * rOut;
    const ix = -innerOffset + Math.cos(aIn) * rIn;
    const iy = Math.sin(aIn) * rIn;

    const cx = (ox + ix) * 0.5;
    const cy = (oy + iy) * 0.5;
    const wx = (ox - ix) * 0.5;
    const wy = (oy - iy) * 0.5;

    const taper = Math.pow(Math.sin(t * Math.PI), 0.72);
    const halfZ = maxHalfThick * taper;

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi); // +1 outer convex ridge, -1 inner concave ridge
      const sinP = Math.sin(phi); // +1 front (+Z), -1 back (-Z)
      const shapedCos = Math.sign(cosP) * Math.pow(Math.abs(cosP), 0.88);
      const shapedSin = Math.sign(sinP) * Math.pow(Math.abs(sinP), 0.92);

      const idx = i * cols + j;
      positions[idx * 3] = cx + shapedCos * wx;
      positions[idx * 3 + 1] = cy + shapedCos * wy;
      positions[idx * 3 + 2] = shapedSin * halfZ;

      // Subtle ivory warmth in inner hollow & luminous pearl highlight along outer spine
      const outerGlow = 0.95 + cosP * 0.04 + Math.max(0, sinP) * 0.02;
      colors[idx * 3] = THREE.MathUtils.clamp(outerGlow, 0.85, 1.0);
      colors[idx * 3 + 1] = THREE.MathUtils.clamp(outerGlow - 0.01 + Math.max(0, -cosP) * 0.01, 0.84, 1.0);
      colors[idx * 3 + 2] = THREE.MathUtils.clamp(outerGlow - 0.03, 0.80, 0.99);

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = t;
    }
  }

  for (let i = 0; i < alongSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const botIdx = ringVerts;
  const topIdx = ringVerts + 1;
  positions[botIdx * 3] = xInt;
  positions[botIdx * 3 + 1] = -yInt;
  positions[botIdx * 3 + 2] = 0;
  positions[topIdx * 3] = xInt;
  positions[topIdx * 3 + 1] = yInt;
  positions[topIdx * 3 + 2] = 0;
  for (const ci of [botIdx, topIdx]) {
    colors[ci * 3] = 0.96;
    colors[ci * 3 + 1] = 0.95;
    colors[ci * 3 + 2] = 0.92;
  }
  uvs[botIdx * 2] = 0.5;
  uvs[botIdx * 2 + 1] = 0;
  uvs[topIdx * 2] = 0.5;
  uvs[topIdx * 2 + 1] = 1;

  for (let j = 0; j < radialSegs; j++) {
    indices.push(botIdx, j, j + 1);
    const tr = alongSegs * cols;
    indices.push(topIdx, tr + j + 1, tr + j);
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
  for (let i = 0; i <= alongSegs; i++) {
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
  const vasukiHoodTex = buildVasukiHoodTextures();
  const vasukiEyeTex = buildVasukiEyeTexture();
  const rockTex = buildRockPlinthTextures();

  const faceTex = buildShivaFaceTextures();
  const abhayaTex = buildAbhayaPalmTextures();
  const rudrakshaTex = buildRudrakshaTextures();

  const skinMat = getCachedMaterial(mats, 'pumdikot-sculpt-skin-v7', () =>
    new THREE.MeshStandardMaterial({
      map: bodySkinTex.map,
      normalMap: bodySkinTex.normal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.68,
      metalness: 0.02,
      vertexColors: true,
      envMapIntensity: 0.58,
    }),
  );

  const faceSkinMat = getCachedMaterial(mats, 'pumdikot-sculpt-face-v9', () =>
    new THREE.MeshStandardMaterial({
      map: faceTex.map,
      normalMap: faceTex.normal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: faceTex.roughness,
      roughness: 1.0,
      metalness: 0.01,
      vertexColors: true,
      envMapIntensity: 0.46,
    }),
  );

  // Seamless UV-mapped Abhaya palm: blends sky-cerulean wrist/back into alabaster palm & embossed golden ॐ
  const abhayaHandMat = getCachedMaterial(mats, 'pumdikot-sculpt-abhaya-v8', () =>
    new THREE.MeshStandardMaterial({
      map: abhayaTex.map,
      normalMap: abhayaTex.normal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: abhayaTex.roughness,
      roughness: 1.0,
      metalness: 0.02,
      vertexColors: true,
      envMapIntensity: 0.52,
    }),
  );

  // Continuous vertex-blended finger & thumb phalanx material (palmar alabaster cream -> dorsal cerulean blue)
  const handPhalanxMat = getCachedMaterial(mats, 'pumdikot-sculpt-phalanx-v8', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: bodySkinTex.normal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.64,
      metalness: 0.02,
      vertexColors: true,
      envMapIntensity: 0.54,
    }),
  );

  const tigerFurMat = getCachedMaterial(mats, 'pumdikot-sculpt-tiger-v9', () =>
    new THREE.MeshStandardMaterial({
      map: tigerFurTex.map,
      normalMap: tigerFurTex.normal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: tigerFurTex.roughness,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const tigerDrapeMat = getCachedMaterial(mats, 'pumdikot-sculpt-tiger-drape-v9', () =>
    new THREE.MeshStandardMaterial({
      map: tigerFurTex.map,
      normalMap: tigerFurTex.normal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: tigerFurTex.roughness,
      roughness: 0.90,
      metalness: 0.02,
      vertexColors: true,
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

  const hairMat = getCachedMaterial(mats, 'pumdikot-sculpt-hair-v9', () =>
    new THREE.MeshPhysicalMaterial({
      map: hairTex.map,
      normalMap: hairTex.normal,
      normalScale: new THREE.Vector2(0.92, 0.92),
      roughnessMap: hairTex.roughness,
      roughness: 1.0,
      metalness: 0.05,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
      vertexColors: true,
      envMapIntensity: 0.88,
    }),
  );

  const vasukiMat = getCachedMaterial(mats, 'pumdikot-sculpt-vasuki-v9', () =>
    new THREE.MeshStandardMaterial({
      map: vasukiTex.map,
      normalMap: vasukiTex.normal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: vasukiTex.roughness,
      roughness: 1.0,
      metalness: 0.06,
      vertexColors: true,
      envMapIntensity: 0.85,
    }),
  );

  const vasukiHoodMat = getCachedMaterial(mats, 'pumdikot-sculpt-vasuki-hood-v9', () =>
    new THREE.MeshStandardMaterial({
      map: vasukiHoodTex.map,
      normalMap: vasukiHoodTex.normal,
      normalScale: new THREE.Vector2(0.70, 0.70),
      roughnessMap: vasukiHoodTex.roughness,
      roughness: 1.0,
      metalness: 0.06,
      vertexColors: true,
      envMapIntensity: 0.85,
    }),
  );

  const vasukiEyeMat = getCachedMaterial(mats, 'pumdikot-sculpt-vasuki-eye-v9', () =>
    new THREE.MeshPhysicalMaterial({
      map: vasukiEyeTex,
      roughness: 0.10,
      metalness: 0.0,
      clearcoat: 0.92,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.15,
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

  const moonPearlMat = getCachedMaterial(mats, 'pumdikot-sculpt-moon-v9', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf6f0df,
      emissive: 0xd9cfb6,
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.45,
      clearcoatRoughness: 0.24,
      vertexColors: true,
      envMapIntensity: 0.92,
    }),
  );

  const rudrakshaMat = getCachedMaterial(mats, 'pumdikot-sculpt-rudraksha-v9', () =>
    new THREE.MeshStandardMaterial({
      map: rudrakshaTex.map,
      normalMap: rudrakshaTex.normal,
      normalScale: new THREE.Vector2(0.88, 0.88),
      roughness: 0.68,
      metalness: 0.03,
      vertexColors: true,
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
      [0.14, 1.98 + legLift, 0.04],   // tucked solidly inside pelvis/hip so no back cap is ever exposed
      [-1.08, 2.00 + legLift, 0.14],
      [-2.58, 1.98 + legLift, 0.55],
      [-4.12, 2.02 + legLift, 1.15],
      [-3.95, 2.06 + legLift, 1.55],
      [-2.18, 2.15 + legLift, 2.04],
      [-0.25, 2.28 + legLift, 2.06],
      [1.22, 2.42 + legLift, 1.92],
    ],
    (t, theta) => {
      const kneePinch = 1 - 0.10 * Math.exp(-Math.pow((t - 0.52) / 0.12, 2));
      const baseR =
        t < 0.50
          ? THREE.MathUtils.lerp(1.12, 0.86, t / 0.50)
          : THREE.MathUtils.lerp(0.86, 0.42, (t - 0.50) / 0.50);
      const calfBulge = t > 0.56 && t < 0.84 ? Math.sin(((t - 0.56) / 0.28) * Math.PI) * 0.14 : 0;
      const r = (baseR * kneePinch + calfBulge) * (1 + Math.sin(theta) * 0.04);
      const shade = 0.94 + Math.sin(theta) * 0.07;
      return { rx: r * 1.06, rz: r * 0.92, shade };
    },
    40,
    20,
    true,
  );
  const rightLeg = new THREE.Mesh(rightLegGeo, skinMat);
  rightLeg.castShadow = true;
  rightLeg.receiveShadow = true;

  const leftLegGeo = buildSculptedSplineLimb(
    [
      [-0.14, 1.98 + legLift, 0.04],  // tucked solidly inside pelvis/hip so no back cap is ever exposed
      [1.08, 1.98 + legLift, 0.14],
      [2.58, 1.96 + legLift, 0.55],
      [4.12, 2.0 + legLift, 1.15],
      [3.92, 2.02 + legLift, 1.52],
      [2.05, 2.08 + legLift, 1.84],
      [-0.42, 2.12 + legLift, 1.72],
    ],
    (t, theta) => {
      const kneePinch = 1 - 0.10 * Math.exp(-Math.pow((t - 0.52) / 0.12, 2));
      const baseR =
        t < 0.50
          ? THREE.MathUtils.lerp(1.12, 0.86, t / 0.50)
          : THREE.MathUtils.lerp(0.86, 0.45, (t - 0.50) / 0.50);
      const calfBulge = t > 0.56 && t < 0.86 ? Math.sin(((t - 0.56) / 0.30) * Math.PI) * 0.12 : 0;
      const r = baseR * kneePinch + calfBulge;
      const shade = 0.92 + Math.sin(theta) * 0.07;
      return { rx: r * 1.06, rz: r * 0.92, shade };
    },
    38,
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
      [1.86, 0.00, 1.76, 1.16],
      [2.26, 0.01, 1.86, 1.24],
      [2.55 + legLift, 0.02, 1.72, 1.18],
      [3.15 + legLift, 0.06, 1.56, 1.08],
      [3.85 + legLift, 0.08, 1.46, 1.02],
      [4.65 + legLift, 0.09, 1.54, 1.06],
      [5.45 + legLift, 0.10, 1.72, 1.14],
      [6.25 + legLift, 0.12, 1.94, 1.24],
      [6.95 + legLift, 0.14, 2.12, 1.28],
      [7.65 + legLift, 0.10, 2.24, 1.20],
      [8.25 + legLift, 0.06, 1.88, 1.02],
      [8.68 + legLift, 0.06, 0.76, 0.66],
      [9.18 + legLift, 0.06, 0.52, 0.48],
      [9.58 + legLift, 0.05, 0.44, 0.42],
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
    1.86, 2.26,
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

  // Exact torso + left-deltoid outer surface evaluator (guarantees zero sash/mala clipping)
  const evalTorsoPoint = (py: number, theta: number): THREE.Vector3 => {
    const [pz, rx, rz] = torsoRadiusAt(py);
    const localY = py - legLift;
    const cosT = Math.cos(theta);
    const absT = Math.abs(theta);
    let dz = 0;

    if (localY >= 6.0 && localY <= 8.0 && cosT > 0.15) {
      const pecV = Math.sin(((localY - 6.0) / 2.0) * Math.PI);
      const pecSide = Math.exp(-Math.pow((absT - 0.56) / 0.38, 2));
      const sternumCleft = Math.exp(-Math.pow(theta / 0.14, 2));
      dz += pecV * pecSide * 0.21 - pecV * sternumCleft * 0.10;
    }
    if (localY >= 3.8 && localY < 6.1 && cosT > 0.2) {
      const absMask = Math.exp(-Math.pow((absT - 0.24) / 0.18, 2));
      const lineaAlba = Math.exp(-Math.pow(theta / 0.09, 2));
      dz += absMask * 0.07 - lineaAlba * 0.05;
    }
    if (localY >= 7.85 && localY <= 8.75 && cosT > 0.25) {
      const clavBand =
        Math.exp(-Math.pow((localY - 8.22) / 0.14, 2)) *
        Math.exp(-Math.pow((absT - 0.52) / 0.36, 2));
      const throatHollow =
        Math.exp(-Math.pow((localY - 8.42) / 0.18, 2)) *
        Math.exp(-Math.pow(theta / 0.18, 2));
      dz += clavBand * 0.09 - throatHollow * 0.11;
    }
    if (cosT < -0.3 && localY < 8.4) {
      const spineDip = Math.exp(-Math.pow((absT - Math.PI) / 0.18, 2));
      dz += spineDip * 0.12;
    }

    const pt = new THREE.Vector3(Math.sin(theta) * rx, py, pz + cosT * rz + dz);
    // Smoothly wrap over left deltoid ellipsoid if vertex approaches left shoulder
    if (pt.x > 1.35 && pt.y > 6.75 + legLift && pt.y < 8.55 + legLift) {
      const dxD = (pt.x - 2.18) / 0.95;
      const dyD = (pt.y - (7.62 + legLift)) / 1.08;
      const dzD = (pt.z - 0.08) / 0.92;
      const distD = Math.hypot(dxD, dyD, dzD);
      if (distD < 0.79 && distD > 1e-4) {
        const s = 0.79 / distD;
        pt.set(2.18 + dxD * s * 0.95, 7.62 + legLift + dyD * s * 1.08, 0.08 + dzD * s * 0.92);
      }
    }
    return pt;
  };

  const evalTorsoOutwardNormal = (py: number, theta: number): THREE.Vector3 => {
    const epsT = 0.03;
    const epsY = 0.04;
    const pT0 = evalTorsoPoint(py, theta - epsT);
    const pT1 = evalTorsoPoint(py, theta + epsT);
    const pY0 = evalTorsoPoint(py - epsY, theta);
    const pY1 = evalTorsoPoint(py + epsY, theta);
    const dTheta = pT1.sub(pT0);
    const dY = pY1.sub(pY0);
    // theta increases +Z -> +X on front chest; dTheta x dY = (+X) x (+Y) = +Z (strictly outward!)
    return new THREE.Vector3().crossVectors(dTheta, dY).normalize();
  };

  // -------------------------------------------------------------------------
  // D. SCULPTED TIGER-PELT WAIST DHOTI & SURFACE-CONFORMING CARVED SHOULDER SASH
  // -------------------------------------------------------------------------
  const dhotiPts = [
    new THREE.Vector2(0.0, 1.66),
    new THREE.Vector2(2.46, 1.66),
    new THREE.Vector2(2.42, 1.96),
    new THREE.Vector2(2.28, 2.38),
    new THREE.Vector2(2.14, 2.86),
    new THREE.Vector2(1.96, 3.34),
    new THREE.Vector2(1.86, 3.64 + legLift),
    new THREE.Vector2(1.72, 3.76 + legLift),
    new THREE.Vector2(0.0, 3.76 + legLift),
  ];
  const dhotiGeo = ensureVertexColor(new THREE.LatheGeometry(dhotiPts, 72));
  const dPos = dhotiGeo.attributes.position;
  const dCol = dhotiGeo.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    const z = dPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 1.0) {
      const a = Math.atan2(x, z);
      // Rich deeply sculpted horizontal & sweeping diagonal waist folds matching image_ae554e36.png
      const primaryFold = Math.sin(y * 8.6 + Math.sin(a * 2.5) * 1.65) * 0.062;
      const secondaryFur = Math.sin(a * 20 + y * 5.2) * 0.026;
      const waistRoll = y > 3.30 + legLift ? Math.sin(((y - (3.30 + legLift)) / 0.86) * Math.PI) * 0.072 : 0;
      const topWave = y > 3.55 + legLift ? Math.sin(a * 6 + 0.6) * 0.045 : 0;
      const radialAdd = primaryFold + secondaryFur + waistRoll;
      dPos.setXYZ(i, x + Math.sin(a) * radialAdd, y + topWave, z + Math.cos(a) * radialAdd);
      const shade = THREE.MathUtils.clamp(0.90 + primaryFold * 3.1 + secondaryFur * 2.0 + waistRoll * 1.1, 0.64, 1.14);
      dCol.setXYZ(i, shade, shade, shade);
    }
  }
  weldLatheSeamNormals(dhotiGeo, 72);
  const dhotiWrap = new THREE.Mesh(dhotiGeo, tigerDrapeMat);
  dhotiWrap.scale.set(1.08, 1.0, 0.80);
  dhotiWrap.position.set(0, 0.0, 0.06);
  dhotiWrap.castShadow = true;
  dhotiWrap.receiveShadow = true;
  group.add(dhotiWrap);

  // Surface-Conforming Sculpted Tiger-Skin Shoulder Sash parameterized cleanly on (py, theta)
  // so every single vertex floats STRICTLY OUTSIDE the chest, collarbone & left deltoid!
  const sashSurfaceStops: Array<[number, number, number]> = [
    // [py, theta, halfAngularSpan(rad)]
    [7.28 + legLift, 2.38, 0.24],
    [8.02 + legLift, 1.88, 0.34],
    [8.30 + legLift, 1.38, 0.38],
    [8.04 + legLift, 0.90, 0.36],
    [7.05 + legLift, 0.56, 0.34],
    [5.80 + legLift, 0.24, 0.34],
    [4.62 + legLift, -0.18, 0.33],
    [3.76 + legLift, -0.74, 0.30],
    [3.42 + legLift, -1.56, 0.24],
  ];
  const sashCurve2D = new THREE.CatmullRomCurve3(
    sashSurfaceStops.map(([py, th, hw]) => new THREE.Vector3(py, th, hw)),
  );
  const sashSegs = 68;
  const sashRingSegs = 36;
  const sCols = sashRingSegs + 1;
  const sRingVerts = (sashSegs + 1) * sCols;
  const sTotalVerts = sRingVerts + 2;
  const sPositions = new Float32Array(sTotalVerts * 3);
  const sColors = new Float32Array(sTotalVerts * 3);
  const sUvs = new Float32Array(sTotalVerts * 2);
  const sIdx: number[] = [];
  const sashOuterSamples: Array<[number, number, number]> = [];

  const c0 = new THREE.Vector3();
  const c1 = new THREE.Vector3();
  const cTan = new THREE.Vector3();

  for (let i = 0; i <= sashSegs; i++) {
    const t = i / sashSegs;
    sashCurve2D.getPointAt(t, c0);
    sashCurve2D.getTangentAt(t, cTan);

    const centerPy = c0.x;
    const centerTheta = c0.y;
    const endPinch = Math.pow(Math.sin(THREE.MathUtils.lerp(0.05, 0.95, t) * Math.PI), 0.30);
    const halfSpan = c0.z * endPinch;

    // Perpendicular direction across cloth width in (py, theta) parameter space
    const dPyRaw = -cTan.y * 2.1; // scale factor between py meters and theta radians
    const dThRaw = cTan.x * 0.48;
    const len2D = Math.hypot(dPyRaw, dThRaw) || 1;
    const wPyDir = dPyRaw / len2D;
    const wThDir = dThRaw / len2D;

    const baseLift = 0.056; // strict clearance above torso & deltoid skin
    const thickArch = 0.072 * endPinch;

    for (let j = 0; j <= sashRingSegs; j++) {
      const u = j / sashRingSegs;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const isOuter = sinP >= 0;
      const edgeFade = Math.max(0, sinP);

      // High-relief 3D sculpted diagonal fur folds + secondary fur lock grooves (fade smoothly at borders!)
      const macroFold = isOuter
        ? Math.sin(cosP * Math.PI * 5.0 + Math.sin(t * 13.0) * 0.85) * 0.044 * edgeFade
        : 0;
      const microFur = isOuter
        ? Math.sin(cosP * Math.PI * 13.0 + t * 20.0) * 0.012 * edgeFade
        : 0;
      const foldSum = macroFold + microFur;

      // Subtle organic scalloped pelt border wave along edges
      const edgeWave = 1.0 + Math.sin(t * Math.PI * 18.0 + cosP * 2.0) * 0.055;
      const wOff = cosP * halfSpan * edgeWave;
      const vPy = THREE.MathUtils.clamp(centerPy + wPyDir * wOff * 1.45, 2.35, 8.62 + legLift);
      const vTheta = centerTheta + wThDir * wOff;

      const surfPt = evalTorsoPoint(vPy, vTheta);
      const surfNorm = evalTorsoOutwardNormal(vPy, vTheta);

      const radialOut = isOuter
        ? baseLift + sinP * thickArch + foldSum
        : Math.max(0.030, baseLift + sinP * 0.022);

      const vx = surfPt.x + surfNorm.x * radialOut;
      const vy = surfPt.y + surfNorm.y * radialOut;
      const vz = surfPt.z + surfNorm.z * radialOut;

      const idx = i * sCols + j;
      sPositions[idx * 3] = vx;
      sPositions[idx * 3 + 1] = vy;
      sPositions[idx * 3 + 2] = vz;

      // Crisp sculpted shadow valleys & sunlit ivory fold crests matching image_ae554e36.png
      const shade = isOuter
        ? THREE.MathUtils.clamp(0.92 + foldSum * 4.6 + edgeFade * 0.08, 0.64, 1.14)
        : 0.72;
      sColors[idx * 3] = shade;
      sColors[idx * 3 + 1] = shade;
      sColors[idx * 3 + 2] = shade;

      sUvs[idx * 2] = cosP * 0.55 + 0.55;
      sUvs[idx * 2 + 1] = t * 3.8;

      if (isOuter && vz > 0.0) {
        sashOuterSamples.push([vx, vy, vz]);
      }
    }
  }
  for (let i = 0; i < sashSegs; i++) {
    for (let j = 0; j < sashRingSegs; j++) {
      const a = i * sCols + j;
      const b = (i + 1) * sCols + j;
      const c = (i + 1) * sCols + j + 1;
      const d = i * sCols + j + 1;
      sIdx.push(a, b, d, b, c, d);
    }
  }
  const sStartCap = sRingVerts;
  const sEndCap = sRingVerts + 1;
  sashCurve2D.getPointAt(0, c0);
  const pStart = evalTorsoPoint(c0.x, c0.y).addScaledVector(evalTorsoOutwardNormal(c0.x, c0.y), 0.056);
  sPositions[sStartCap * 3] = pStart.x;
  sPositions[sStartCap * 3 + 1] = pStart.y;
  sPositions[sStartCap * 3 + 2] = pStart.z;
  sashCurve2D.getPointAt(1, c1);
  const pEnd = evalTorsoPoint(c1.x, c1.y).addScaledVector(evalTorsoOutwardNormal(c1.x, c1.y), 0.056);
  sPositions[sEndCap * 3] = pEnd.x;
  sPositions[sEndCap * 3 + 1] = pEnd.y;
  sPositions[sEndCap * 3 + 2] = pEnd.z;
  for (const ci of [sStartCap, sEndCap]) {
    sColors[ci * 3] = 0.85;
    sColors[ci * 3 + 1] = 0.85;
    sColors[ci * 3 + 2] = 0.85;
    sUvs[ci * 2] = 0.5;
    sUvs[ci * 2 + 1] = ci === sStartCap ? 0 : 1;
  }
  for (let j = 0; j < sashRingSegs; j++) {
    sIdx.push(sStartCap, j + 1, j);
    const er = sashSegs * sCols;
    sIdx.push(sEndCap, er + j, er + j + 1);
  }

  const sashGeo = new THREE.BufferGeometry();
  sashGeo.setAttribute('position', new THREE.BufferAttribute(sPositions, 3));
  sashGeo.setAttribute('color', new THREE.BufferAttribute(sColors, 3));
  sashGeo.setAttribute('uv', new THREE.BufferAttribute(sUvs, 2));
  sashGeo.setIndex(sIdx);
  sashGeo.computeVertexNormals();
  const sNormAttr = sashGeo.attributes.normal as THREE.BufferAttribute;
  const sn0 = new THREE.Vector3();
  const sn1 = new THREE.Vector3();
  for (let i = 0; i <= sashSegs; i++) {
    const i0 = i * sCols;
    const i1 = i * sCols + sashRingSegs;
    sn0.fromBufferAttribute(sNormAttr, i0);
    sn1.fromBufferAttribute(sNormAttr, i1);
    sn0.add(sn1).normalize();
    sNormAttr.setXYZ(i0, sn0.x, sn0.y, sn0.z);
    sNormAttr.setXYZ(i1, sn0.x, sn0.y, sn0.z);
  }
  sNormAttr.needsUpdate = true;

  const sashMesh = new THREE.Mesh(sashGeo, tigerDrapeMat);
  sashMesh.castShadow = true;
  sashMesh.receiveShadow = true;
  group.add(sashMesh);

  // Continuous watertight sculpted tiger-pelt shoulder mantle hugging smoothly over the left deltoid (zero gaps or clipping)
  {
    const mRows = 18;
    const mCols = 36;
    const mPositions = new Float32Array((mRows + 1) * (mCols + 1) * 3);
    const mColors = new Float32Array((mRows + 1) * (mCols + 1) * 3);
    const mUvs = new Float32Array((mRows + 1) * (mCols + 1) * 2);
    const mIndices: number[] = [];

    const deltoidCenter = new THREE.Vector3(2.18, 7.62 + legLift, 0.08);
    const evalMantlePt = (v: number, u: number): { pos: THREE.Vector3; shade: number } => {
      const thStart = THREE.MathUtils.lerp(2.14, 0.80, u);
      const pTop = evalTorsoPoint(8.26 + legLift, thStart);
      const nTop = evalTorsoOutwardNormal(8.26 + legLift, thStart);
      const topTarget = pTop.clone().addScaledVector(nTop, 0.056);

      const angD = THREE.MathUtils.lerp(-0.84, 0.84, u);
      const edgeU = Math.sin(u * Math.PI); // 0 at back/front borders, 1 over deltoid crest
      const scallop = Math.sin(u * Math.PI * 6.0) * 0.065 * edgeU - (1 - edgeU) * 0.14;
      const elev = THREE.MathUtils.lerp(0.96, -0.18 + scallop, v);
      const rawCap = new THREE.Vector3(
        deltoidCenter.x + Math.cos(elev) * Math.cos(angD * 0.88) * 0.95 * 0.83,
        deltoidCenter.y + Math.sin(elev) * 1.08 * 0.83,
        deltoidCenter.z + Math.cos(elev) * Math.sin(angD) * 0.92 * 0.83,
      );

      // Blend seamlessly from sash shoulder crest onto the deltoid cap
      const capMix = THREE.MathUtils.smoothstep(v, 0.0, 0.38);
      const basePos = topTarget.lerp(rawCap, capMix);

      // Project smoothly onto expanded deltoid ellipsoid with tucked watertight edges
      const dx = (basePos.x - deltoidCenter.x) / 0.95;
      const dy = (basePos.y - deltoidCenter.y) / 1.08;
      const dz = (basePos.z - deltoidCenter.z) / 0.92;
      const len = Math.hypot(dx, dy, dz) || 1;

      const foldWave =
        Math.sin(u * Math.PI * 9.0 + Math.sin(v * 3.5) * 0.9) *
        0.024 *
        Math.sin(v * Math.PI) *
        edgeU;
      const sideTuck = u < 0.08 ? u / 0.08 : u > 0.92 ? (1 - u) / 0.08 : 1.0;
      const hemTuck = v > 0.86 ? 1 - (v - 0.86) / 0.14 : 1.0;
      const tuck = Math.min(sideTuck, hemTuck);
      const targetScale = THREE.MathUtils.lerp(0.745, 0.842 + foldWave, Math.pow(tuck, 0.65));

      const outScale = Math.max(len, 0.745);
      const finalScale = THREE.MathUtils.lerp(outScale, targetScale, capMix * 0.85 + 0.15);
      const pos = new THREE.Vector3(
        deltoidCenter.x + (dx / len) * finalScale * 0.95,
        deltoidCenter.y + (dy / len) * finalScale * 1.08,
        deltoidCenter.z + (dz / len) * finalScale * 0.92,
      );
      const shade = THREE.MathUtils.clamp(0.92 + foldWave * 5.2 + edgeU * 0.06 - v * 0.05, 0.68, 1.12);
      return { pos, shade };
    };

    const cols = mCols + 1;
    for (let r = 0; r <= mRows; r++) {
      const v = r / mRows;
      for (let c = 0; c <= mCols; c++) {
        const u = c / mCols;
        const { pos, shade } = evalMantlePt(v, u);
        const idx = r * cols + c;
        mPositions[idx * 3] = pos.x;
        mPositions[idx * 3 + 1] = pos.y;
        mPositions[idx * 3 + 2] = pos.z;
        mColors[idx * 3] = shade;
        mColors[idx * 3 + 1] = shade;
        mColors[idx * 3 + 2] = shade;
        mUvs[idx * 2] = u * 2.2;
        mUvs[idx * 2 + 1] = v * 1.8;
      }
    }
    for (let r = 0; r < mRows; r++) {
      for (let c = 0; c < mCols; c++) {
        const a = r * cols + c;
        const b = (r + 1) * cols + c;
        const d = r * cols + (c + 1);
        const e = (r + 1) * cols + (c + 1);
        mIndices.push(a, d, b, b, d, e);
      }
    }
    const mantleGeo = new THREE.BufferGeometry();
    mantleGeo.setAttribute('position', new THREE.BufferAttribute(mPositions, 3));
    mantleGeo.setAttribute('color', new THREE.BufferAttribute(mColors, 3));
    mantleGeo.setAttribute('uv', new THREE.BufferAttribute(mUvs, 2));
    mantleGeo.setIndex(mIndices);
    mantleGeo.computeVertexNormals();
    const shoulderMantle = new THREE.Mesh(mantleGeo, tigerDrapeMat);
    shoulderMantle.castShadow = true;
    shoulderMantle.receiveShadow = true;
    group.add(shoulderMantle);
  }

  // -------------------------------------------------------------------------
  // E. CONTINUOUS TOUCHING RUDRAKSHA MALAS (ZERO INTER-STRAND & SASH COLLISION)
  // -------------------------------------------------------------------------
  const chestMalaZ = (x: number, y: number, beadR = 0.070, extra = 0.074): number => {
    const [, rx] = torsoRadiusAt(y);
    const theta = Math.asin(THREE.MathUtils.clamp(x / rx, -0.95, 0.95));
    const surfPt = evalTorsoPoint(y, theta);
    let minZ = Math.max(frontTorsoSurfaceZ(x, y), surfPt.z) + beadR + extra;
    // Also guard against clavicle bulge slightly below neck drop
    if (y > 8.15 + legLift) {
      const [, rxC] = torsoRadiusAt(8.24 + legLift);
      const thC = Math.asin(THREE.MathUtils.clamp(x / rxC, -0.95, 0.95));
      const clavZ = evalTorsoPoint(8.24 + legLift, thC).z + beadR + extra * 0.90;
      if (clavZ > minZ) minZ = clavZ;
    }
    for (let si = 0; si < sashOuterSamples.length; si++) {
      const [sx, sy, sz] = sashOuterSamples[si];
      const d = Math.hypot(x - sx, y - sy);
      if (d < 0.36) {
        const reqZ = sz + beadR + 0.056;
        if (reqZ > minZ) minZ = reqZ;
      }
    }
    // Keep neck/collar end-points safely in front of torso center depth
    if (y > 8.35 + legLift && minZ < 0.24) minZ = 0.24;
    return minZ;
  };

  // 1. Snug collar mala right below Vasuki neck coil (r = 0.064)
  addSculptedRudrakshaMala(
    group,
    [
      [-0.52, 8.50 + legLift, chestMalaZ(-0.52, 8.50 + legLift, 0.064, 0.068)],
      [-0.45, 8.24 + legLift, chestMalaZ(-0.45, 8.24 + legLift, 0.064, 0.068)],
      [-0.36, 8.04 + legLift, chestMalaZ(-0.36, 8.04 + legLift, 0.064, 0.068)],
      [0.0, 7.86 + legLift, chestMalaZ(0.0, 7.86 + legLift, 0.064, 0.068)],
      [0.36, 8.04 + legLift, chestMalaZ(0.36, 8.04 + legLift, 0.064, 0.068)],
      [0.45, 8.24 + legLift, chestMalaZ(0.45, 8.24 + legLift, 0.064, 0.068)],
      [0.52, 8.50 + legLift, chestMalaZ(0.52, 8.50 + legLift, 0.064, 0.068)],
    ],
    0,
    0.064,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // 2. Medium Upper-Chest Mala (r = 0.066, cleanly separated from #1 & #3)
  addSculptedRudrakshaMala(
    group,
    [
      [-0.70, 8.46 + legLift, chestMalaZ(-0.70, 8.46 + legLift, 0.066)],
      [-0.66, 8.22 + legLift, chestMalaZ(-0.66, 8.22 + legLift, 0.066)],
      [-0.58, 7.62 + legLift, chestMalaZ(-0.58, 7.62 + legLift, 0.066)],
      [-0.32, 7.20 + legLift, chestMalaZ(-0.32, 7.20 + legLift, 0.066)],
      [0.0, 7.06 + legLift, chestMalaZ(0.0, 7.06 + legLift, 0.066)],
      [0.32, 7.20 + legLift, chestMalaZ(0.32, 7.20 + legLift, 0.066)],
      [0.58, 7.62 + legLift, chestMalaZ(0.58, 7.62 + legLift, 0.066)],
      [0.66, 8.22 + legLift, chestMalaZ(0.66, 8.22 + legLift, 0.066)],
      [0.70, 8.46 + legLift, chestMalaZ(0.70, 8.46 + legLift, 0.066)],
    ],
    0,
    0.066,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // 3. Inner Long Hanging Chest Mala #1 (r = 0.068, nested cleanly >= 0.22m inside #4 & outside #2)
  addSculptedRudrakshaMala(
    group,
    [
      [-0.88, 8.40 + legLift, chestMalaZ(-0.88, 8.40 + legLift, 0.068)],
      [-0.86, 8.18 + legLift, chestMalaZ(-0.86, 8.18 + legLift, 0.068)],
      [-0.82, 7.50 + legLift, chestMalaZ(-0.82, 7.50 + legLift, 0.068)],
      [-0.63, 6.24 + legLift, chestMalaZ(-0.63, 6.24 + legLift, 0.068)],
      [-0.42, 5.20 + legLift, chestMalaZ(-0.42, 5.20 + legLift, 0.068)],
      [-0.21, 4.86 + legLift, chestMalaZ(-0.21, 4.86 + legLift, 0.068)],
      [0.0, 4.80 + legLift, chestMalaZ(0.0, 4.80 + legLift, 0.068)],
      [0.21, 4.86 + legLift, chestMalaZ(0.21, 4.86 + legLift, 0.068)],
      [0.42, 5.20 + legLift, chestMalaZ(0.42, 5.20 + legLift, 0.068)],
      [0.63, 6.24 + legLift, chestMalaZ(0.63, 6.24 + legLift, 0.068)],
      [0.82, 7.50 + legLift, chestMalaZ(0.82, 7.50 + legLift, 0.068)],
      [0.86, 8.18 + legLift, chestMalaZ(0.86, 8.18 + legLift, 0.068)],
      [0.88, 8.40 + legLift, chestMalaZ(0.88, 8.40 + legLift, 0.068)],
    ],
    0,
    0.068,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // 4. Outer Paired Long Hanging Chest Mala #2 (r = 0.070, parallel twin strictly >= 0.22m outside #3)
  addSculptedRudrakshaMala(
    group,
    [
      [-1.08, 8.28 + legLift, chestMalaZ(-1.08, 8.28 + legLift, 0.070)],
      [-1.08, 8.04 + legLift, chestMalaZ(-1.08, 8.04 + legLift, 0.070)],
      [-1.05, 7.42 + legLift, chestMalaZ(-1.05, 7.42 + legLift, 0.070)],
      [-0.86, 6.14 + legLift, chestMalaZ(-0.86, 6.14 + legLift, 0.070)],
      [-0.64, 4.98 + legLift, chestMalaZ(-0.64, 4.98 + legLift, 0.070)],
      [-0.32, 4.52 + legLift, chestMalaZ(-0.32, 4.52 + legLift, 0.070)],
      [0.0, 4.42 + legLift, chestMalaZ(0.0, 4.42 + legLift, 0.070)],
      [0.32, 4.52 + legLift, chestMalaZ(0.32, 4.52 + legLift, 0.070)],
      [0.64, 4.98 + legLift, chestMalaZ(0.64, 4.98 + legLift, 0.070)],
      [0.86, 6.14 + legLift, chestMalaZ(0.86, 6.14 + legLift, 0.070)],
      [1.05, 7.42 + legLift, chestMalaZ(1.05, 7.42 + legLift, 0.070)],
      [1.08, 8.04 + legLift, chestMalaZ(1.08, 8.04 + legLift, 0.070)],
      [1.08, 8.28 + legLift, chestMalaZ(1.08, 8.28 + legLift, 0.070)],
    ],
    0,
    0.070,
    rudrakshaMat,
    kundalaBrassMat,
  );

  // -------------------------------------------------------------------------
  // F. SERENE SCULPTED HEAD, FACE, EYES, KUNDALAS, JATA MUKUT, MOON & SPIRE
  // -------------------------------------------------------------------------
  const headBaseY = 9.22 + legLift;
  const headPivotY = headBaseY + 0.22;
  const headPivotZ = 0.06;
  const headGroup = new THREE.Group();
  headGroup.position.set(0, headPivotY, headPivotZ);
  // Subtle serene forward gaze tilt (~4.8 deg) matching real Pumdikot monument
  headGroup.rotation.x = 0.085;
  const headInner = new THREE.Group();
  headInner.position.set(0, -headPivotY, -headPivotZ);
  headGroup.add(headInner);
  group.add(headGroup);

  buildDetailedShivaHeadAndFace(
    headInner,
    headBaseY,
    faceSkinMat,
    skinMat,
    hairMat,
    kundalaBrassMat,
    mats,
  );

  // Sculpted Spiral-Braided Jata Topknot Chignon (Jata Mukuta)
  const bunSections: LoftCrossSection[] = [];
  const bunSteps = 14;
  for (let bi = 0; bi <= bunSteps; bi++) {
    const v = bi / bunSteps;
    const py = headBaseY + 2.30 + v * 1.32;
    const profileR =
      v < 0.16
        ? THREE.MathUtils.lerp(0.76, 0.78, v / 0.16)
        : v < 0.76
          ? THREE.MathUtils.lerp(0.78, 0.56, (v - 0.16) / 0.60)
          : THREE.MathUtils.lerp(0.56, 0.06, Math.pow((v - 0.76) / 0.24, 1.3));
    bunSections.push({
      center: [0, py, 0.05],
      rx: profileR,
      rz: profileR,
      modulate: (theta) => {
        const spiral = Math.sin(theta * 5 + v * 16.0);
        const tierWave = Math.sin(v * Math.PI * 6.5);
        const dr = (spiral * 0.036 + tierWave * 0.032) * Math.sin(v * Math.PI);
        return {
          dx: Math.sin(theta) * dr,
          dy: 0,
          dz: Math.cos(theta) * dr,
          shade: THREE.MathUtils.clamp(0.86 + spiral * 0.10 + tierWave * 0.06, 0.68, 1.06),
        };
      },
    });
  }
  const bunGeo = buildAnatomicalLoft(bunSections, 36, true);
  const topknotBun = new THREE.Mesh(bunGeo, hairMat);
  topknotBun.castShadow = true;
  topknotBun.receiveShadow = true;
  headInner.add(topknotBun);

  // 6 intertwined spiraling twisted Jata coils wrapping organically around the chignon
  const bunCoilGeos: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 6; c++) {
    const startAng = (c / 6) * Math.PI * 2;
    const coilPts: Array<[number, number, number]> = [];
    const ptCount = 12;
    for (let k = 0; k <= ptCount; k++) {
      const t = k / ptCount;
      const ang = startAng + t * Math.PI * 1.65;
      const rCoil = THREE.MathUtils.lerp(0.79, 0.26, Math.pow(t, 0.85)) + Math.sin(t * Math.PI * 2) * 0.025;
      const yCoil = headBaseY + 2.38 + t * 1.18 + Math.sin(t * Math.PI) * 0.04;
      coilPts.push([Math.sin(ang) * rCoil, yCoil, 0.05 + Math.cos(ang) * rCoil]);
    }
    bunCoilGeos.push(buildSculptedJataLockGeometry(coilPts, 0.092, 0.036, 22, 10, 2.2, 0.10, c % 2 === 0 ? 1 : -1));
  }
  const mergedBunCoils = mergeGeometries(bunCoilGeos, false);
  for (const g of bunCoilGeos) g.dispose();
  if (mergedBunCoils) {
    const bunCoilsMesh = new THREE.Mesh(mergedBunCoils, hairMat);
    bunCoilsMesh.castShadow = true;
    bunCoilsMesh.receiveShadow = true;
    headInner.add(bunCoilsMesh);
  }

  addSculptedRudrakshaMala(
    headInner,
    [
      [-0.64, headBaseY + 3.04, 0.08],
      [-0.42, headBaseY + 3.04, 0.52],
      [0, headBaseY + 3.04, 0.67],
      [0.42, headBaseY + 3.04, 0.52],
      [0.64, headBaseY + 3.04, 0.08],
    ],
    0,
    0.056,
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
  headInner.add(spireBase, spireRod, spireFinial);

  // Sculpted 3D Ivory-Pearl Crescent Moon (Chandrama) hugging the left side of the Jata bun
  const moonGeo = buildSculptedCrescentMoonGeometry(0.54, 0.48, 0.16, 0.088, 44, 20);
  const moonCrescent = new THREE.Mesh(moonGeo, moonPearlMat);
  moonCrescent.position.set(-0.96, headBaseY + 2.88, 0.56);
  moonCrescent.rotation.set(-0.08, -0.26, -0.46);
  moonCrescent.castShadow = true;
  moonCrescent.receiveShadow = true;
  headInner.add(moonCrescent);

  // Seamless Continuous Wavy Rear Jata Mantle + 26 High-Relief Twisted Cascading Jata Locks
  const hairMantleGeo = buildSculptedJataMantleGeometry(headBaseY, legLift);
  const hairMantle = new THREE.Mesh(hairMantleGeo, hairMat);
  hairMantle.castShadow = true;
  hairMantle.receiveShadow = true;
  headInner.add(hairMantle);

  const clampLockPointClearOfShoulders = (pt: [number, number, number]): [number, number, number] => {
    let [x, y, z] = pt;
    for (const sx of [-1, 1]) {
      const cx = sx * 2.18;
      const cy = 7.62 + legLift;
      const cz = 0.08;
      const dx = (x - cx) / 0.95;
      const dy = (y - cy) / 1.08;
      // Bias slightly backward (-Z) so cascading locks drape behind the deltoid & tiger-pelt mantle cleanly
      const dz = (z - cz) / 0.92;
      const dist = Math.hypot(dx, dy, dz);
      const minEllipsoid = sx > 0 ? 0.98 : 0.94;
      if (dist < minEllipsoid && dist > 1e-4) {
        const pushZ = dz <= 0.15 ? Math.min(dz, -0.32) : dz;
        const pLen = Math.hypot(dx, dy, pushZ) || 1;
        x = cx + (dx / pLen) * minEllipsoid * 0.95;
        y = cy + (dy / pLen) * minEllipsoid * 1.08;
        z = cz + (pushZ / pLen) * minEllipsoid * 0.92;
      }
    }
    return [x, y, z];
  };

  const lockGeos: THREE.BufferGeometry[] = [];
  const rearLockSlots = 15;
  for (let li = 0; li < rearLockSlots; li++) {
    const u = li / (rearLockSlots - 1); // 0 (left behind ear) .. 0.5 (center back) .. 1 (right behind ear)
    const theta = Math.PI + (u - 0.5) * 2.66;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const edgeProx = Math.abs(u - 0.5) * 2; // 0 at center, 1 at outer shoulder wings
    const swaySign = li % 2 === 0 ? 1 : -1;
    const curlTipX = sinT * 0.14 * swaySign;
    const lenJitter = (hash2d(li, 3, 613) - 0.5) * 0.28;
    const yTop = headBaseY + 2.34 - edgeProx * 0.14;
    const yBot = 7.48 + legLift + edgeProx * 0.34 + lenJitter;

    const lockPts: Array<[number, number, number]> = [
      [sinT * 0.78, yTop, 0.06 + cosT * 0.80],
      [sinT * (0.96 + edgeProx * 0.08), headBaseY + 1.56, 0.02 + cosT * 0.96],
      [sinT * (1.28 + edgeProx * 0.36) + swaySign * 0.05, headBaseY + 0.38, -0.14 + cosT * 0.98],
      [sinT * (1.58 + edgeProx * 0.64) - swaySign * 0.05, 8.28 + legLift, -0.24 + cosT * 1.00],
      [sinT * (1.68 + edgeProx * 0.72) + curlTipX, yBot, -0.28 + cosT * 1.02],
    ].map((pt) => clampLockPointClearOfShoulders(pt as [number, number, number]));
    lockGeos.push(
      buildSculptedJataLockGeometry(
        lockPts,
        0.132 - edgeProx * 0.018,
        0.012,
        24,
        12,
        1.65 + (li % 3) * 0.35,
        0.16,
        swaySign,
      ),
    );
  }

  // Secondary layered outer ringlets & rear-shoulder framing locks (strictly clear of shoulders & tiger mantle)
  for (const sx of [-1, 1]) {
    const sideLocks: Array<[Array<[number, number, number]>, number, number]> = [
      [
        [
          [sx * 0.74, headBaseY + 2.08, -0.12],
          [sx * 1.18, headBaseY + 1.10, -0.24],
          [sx * 1.62, 8.88 + legLift, -0.36],
          [sx * 1.98, 8.05 + legLift, -0.48],
          [sx * 2.12, 7.60 + legLift, -0.46],
        ],
        0.118,
        1.9,
      ],
      [
        [
          [sx * 0.72, headBaseY + 1.92, -0.22],
          [sx * 1.24, headBaseY + 0.88, -0.34],
          [sx * 1.72, 8.68 + legLift, -0.46],
          [sx * 2.04, 7.72 + legLift, -0.52],
        ],
        0.112,
        1.7,
      ],
      [
        [
          [sx * 0.56, headBaseY + 2.18, -0.44],
          [sx * 0.94, headBaseY + 1.05, -0.66],
          [sx * 1.32, 8.68 + legLift, -0.82],
          [sx * 1.54, 7.64 + legLift, -0.74],
        ],
        0.115,
        2.0,
      ],
      [
        [
          [sx * 0.24, headBaseY + 2.24, -0.68],
          [sx * 0.42, headBaseY + 1.08, -0.92],
          [sx * 0.58, 8.64 + legLift, -1.04],
          [sx * 0.66, 7.46 + legLift, -0.98],
        ],
        0.122,
        1.8,
      ],
      [
        [
          [sx * 0.82, headBaseY + 1.64, -0.18],
          [sx * 1.26, headBaseY + 0.66, -0.32],
          [sx * 1.68, 8.56 + legLift, -0.44],
          [sx * 1.88, 7.82 + legLift, -0.50],
        ],
        0.095,
        2.1,
      ],
    ];
    for (let si = 0; si < sideLocks.length; si++) {
      const [pts, rS, turns] = sideLocks[si];
      const safePts = pts.map((pt) => clampLockPointClearOfShoulders(pt));
      lockGeos.push(buildSculptedJataLockGeometry(safePts, rS, 0.011, 20, 10, turns, 0.14, sx * (si % 2 === 0 ? 1 : -1)));
    }
  }

  const mergedLocks = mergeGeometries(lockGeos, false);
  for (const g of lockGeos) g.dispose();
  if (mergedLocks) {
    const hairLocksMesh = new THREE.Mesh(mergedLocks, hairMat);
    hairLocksMesh.castShadow = true;
    hairLocksMesh.receiveShadow = true;
    headInner.add(hairLocksMesh);
  }

  // -------------------------------------------------------------------------
  // G. VASUKI KING COBRA DOUBLE-COIL AROUND NECK, CUPPED 3D HOOD & ARMORED SKULL
  // -------------------------------------------------------------------------
  const vasukiBodyGeo = buildVasukiCoiledBodyGeometry(
    [
      [1.36, 8.32 + legLift, -0.22], // slender tail resting on Shiva's left upper shoulder
      [1.24, 8.46 + legLift, 0.46],
      [0.64, 8.46 + legLift, 0.96],
      [0.0, 8.42 + legLift, 1.09],   // lower front collarbone wrap
      [-0.68, 8.48 + legLift, 0.94],
      [-1.22, 8.62 + legLift, 0.34],
      [-0.90, 8.80 + legLift, -0.44],
      [0.0, 8.86 + legLift, -0.58],  // back of neck wrap
      [0.92, 8.82 + legLift, -0.20],
      [1.18, 8.76 + legLift, 0.44],
      [0.58, 8.72 + legLift, 0.98],
      [0.0, 8.68 + legLift, 1.08],   // upper muscular neck coil stacked cleanly above lower wrap
      [-0.68, 8.74 + legLift, 0.96],
      [-1.22, 8.90 + legLift, 0.64],
      [-1.44, 9.24 + legLift, 0.56], // rearing S-curve up beside Shiva's right ear/kundala
      [-1.52, 9.56 + legLift, 0.58],
    ],
    legLift,
    132,
    28,
  );
  const vasukiMesh = new THREE.Mesh(vasukiBodyGeo, vasukiMat);
  vasukiMesh.castShadow = true;
  vasukiMesh.receiveShadow = true;
  group.add(vasukiMesh);

  // Continuous 3D Sculpted King Cobra Flared Hood + Armored Reptilian Head Assembly
  const vasukiHeadGroup = new THREE.Group();
  vasukiHeadGroup.position.set(-1.52, 9.52 + legLift, 0.58);
  vasukiHeadGroup.rotation.set(-0.04, 0.32, 0.04);

  const hoodSections: LoftCrossSection[] = [];
  const hoodStopCount = 16;
  for (let hi = 0; hi <= hoodStopCount; hi++) {
    const v = hi / hoodStopCount;
    const py = v * 0.92;
    const pz = Math.sin(v * Math.PI) * -0.055; // graceful backward cervical arch
    // Classic flared cobra spoon profile: neck (0.19) -> wide hood flare (0.54) -> occipital taper (0.19)
    const flare =
      v < 0.58
        ? THREE.MathUtils.smoothstep(v, 0.0, 0.58)
        : 1 - Math.pow((v - 0.58) / 0.42, 1.55);
    const rx = 0.18 + flare * 0.37;
    const rz = THREE.MathUtils.lerp(0.16, 0.125, flare);

    hoodSections.push({
      center: [0, py, pz],
      rx,
      rz,
      modulate: (theta) => {
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta); // +1 front throat, -1 back dorsal spine
        const edgeRatio = Math.abs(sinT);
        // Cupped forward-curving lateral hood wings + muscular dorsal spine + transverse ventral ribs
        const cupForward = Math.pow(edgeRatio, 1.65) * 0.095 * flare;
        const dorsalSpine = cosT < -0.35 ? Math.pow((-cosT - 0.35) / 0.65, 1.5) * 0.045 : 0;
        const ventralRib = cosT > 0.15 ? Math.sin(v * 26 * Math.PI) * 0.011 * cosT : 0;
        const hoodRibGroove = flare > 0.25 ? Math.cos(edgeRatio * 5.2 * Math.PI) * 0.008 * flare : 0;
        return {
          dx: 0,
          dy: 0,
          dz: cupForward - dorsalSpine + ventralRib + hoodRibGroove,
          shade: THREE.MathUtils.clamp(0.92 + cosT * 0.08 + ventralRib * 3.0, 0.78, 1.05),
        };
      },
    });
  }
  const vasukiHoodGeo = buildAnatomicalLoft(hoodSections, 36, true);
  const vasukiHoodMesh = new THREE.Mesh(vasukiHoodGeo, vasukiHoodMat);
  vasukiHoodMesh.castShadow = true;
  vasukiHoodMesh.receiveShadow = true;
  vasukiHeadGroup.add(vasukiHoodMesh);

  // Armored King Cobra Skull, Supraorbital Brow Ridges, Mandible, Eyes & Forked Tongue
  const skullGroup = new THREE.Group();
  skullGroup.position.set(0, 0.90, 0.01);
  skullGroup.rotation.x = 0.34; // pitches fierce reptilian snout cleanly forward & down

  // Upper Skull & Maxilla (built along +Y then rotated +PI/2 around X so +Y -> +Z snout, cos(theta)=-1 -> +Y crown!)
  const upperSkullSections: LoftCrossSection[] = [
    { center: [0, -0.10, -0.025], rx: 0.175, rz: 0.075 },
    {
      center: [0, 0.01, -0.040],
      rx: 0.215,
      rz: 0.095,
      modulate: (theta) => ({
        dx: 0,
        dy: 0,
        dz: Math.cos(theta) < -0.35 ? -0.016 : 0, // broad muscular venom-gland crown swells
        shade: 0.98,
      }),
    },
    {
      center: [0, 0.14, -0.042],
      rx: 0.170,
      rz: 0.088,
      modulate: (theta) => {
        const sinT = Math.sin(theta);
        const absSin = Math.abs(sinT);
        const cosT = Math.cos(theta); // -1 = TOP CROWN, +1 = PALATE
        const browRidge = cosT < -0.10 && absSin > 0.44 && absSin < 0.88 ? -0.024 : 0;
        const eyeSocket = absSin > 0.62 && cosT > -0.45 && cosT < 0.30 ? -0.028 * Math.sign(sinT) : 0;
        const flatCrown = cosT < -0.68 ? 0.014 : 0;
        return {
          dx: eyeSocket,
          dy: 0,
          dz: browRidge + flatCrown,
          shade: Math.abs(eyeSocket) > 0 ? 0.78 : 1.0,
        };
      },
    },
    {
      center: [0, 0.27, -0.032],
      rx: 0.118,
      rz: 0.068,
      modulate: (theta) => {
        const absSin = Math.abs(Math.sin(theta));
        const cosT = Math.cos(theta);
        const canthus = cosT < -0.20 && absSin > 0.36 && absSin < 0.75 ? -0.010 : 0;
        return { dx: 0, dy: 0, dz: canthus, shade: 0.98 };
      },
    },
    {
      center: [0, 0.38, -0.022],
      rx: 0.080,
      rz: 0.050,
      modulate: (theta) => {
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        // Subtle recessed bilateral nostril pits
        const nostril = cosT < 0.05 && cosT > -0.55 && Math.abs(Math.abs(sinT) - 0.72) < 0.18 ? -0.012 : 0;
        return { dx: nostril * Math.sign(sinT), dy: 0, dz: 0, shade: nostril < 0 ? 0.70 : 0.98 };
      },
    },
    { center: [0, 0.45, -0.014], rx: 0.044, rz: 0.028 },
  ];
  const upperSkullGeo = buildAnatomicalLoft(upperSkullSections, 28, true);
  upperSkullGeo.rotateX(Math.PI * 0.5);
  const usUv = upperSkullGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < usUv.count; i++) usUv.setY(i, usUv.getY(i) * 0.16);
  const upperSkullMesh = new THREE.Mesh(upperSkullGeo, vasukiMat);
  upperSkullMesh.castShadow = true;
  upperSkullMesh.receiveShadow = true;
  skullGroup.add(upperSkullMesh);

  // Articulated Sculpted Lower Jaw (Mandible) with ivory-ochre chin scales tucked beneath upper maxilla
  const lowerJawSections: LoftCrossSection[] = [
    { center: [0, -0.06, 0.036], rx: 0.155, rz: 0.058 },
    { center: [0, 0.08, 0.044], rx: 0.140, rz: 0.052 },
    { center: [0, 0.22, 0.040], rx: 0.102, rz: 0.042 },
    { center: [0, 0.34, 0.032], rx: 0.068, rz: 0.032 },
    { center: [0, 0.41, 0.026], rx: 0.036, rz: 0.020 },
  ];
  const lowerJawGeo = buildAnatomicalLoft(lowerJawSections, 22, true);
  lowerJawGeo.rotateX(Math.PI * 0.5);
  const ljUv = lowerJawGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < ljUv.count; i++) ljUv.setY(i, ljUv.getY(i) * 0.15);
  const lowerJawMesh = new THREE.Mesh(lowerJawGeo, vasukiMat);
  lowerJawMesh.castShadow = true;
  lowerJawMesh.receiveShadow = true;
  skullGroup.add(lowerJawMesh);

  // Piercing Golden-Amber 3D Cobra Eyes nested inside sculpted orbital sockets beneath brow shields
  const cobraEyeGeo = createCenteredEyeGeometry(0.042, 0.86 / 0.92);
  for (const sx of [-1, 1]) {
    const cEye = new THREE.Mesh(cobraEyeGeo, vasukiEyeMat);
    cEye.scale.set(0.86, 0.92, 1.04);
    cEye.position.set(sx * 0.124, 0.040, 0.152);
    cEye.rotation.y = sx * 0.72;
    skullGroup.add(cEye);
  }

  // Delicate Crimson Forked Tongue emerging gracefully from rostral cleft
  const tongueStem = createPlainLimb(
    [
      [0, -0.008, 0.39],
      [0, -0.012, 0.47],
      [0, -0.022, 0.53],
    ],
    0.010,
    0.007,
    mats.crimsonGateMat,
    8,
    6,
  );
  skullGroup.add(tongueStem);
  for (const fx of [-1, 1]) {
    const forkTip = createPlainLimb(
      [
        [0, -0.022, 0.53],
        [fx * 0.022, -0.028, 0.575],
        [fx * 0.038, -0.034, 0.615],
      ],
      0.006,
      0.002,
      mats.crimsonGateMat,
      6,
      5,
    );
    skullGroup.add(forkTip);
  }

  vasukiHeadGroup.add(skullGroup);
  group.add(vasukiHeadGroup);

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

  // Right Abhaya Hand (`image_250823dd.png`): seamless anatomical sculpted palm, creases, ॐ hollow & articulated fingers
  const palmCenter = new THREE.Vector3(-2.82, 8.26 + legLift, 1.24);
  const abhayaSections: LoftCrossSection[] = [];
  const palmRingStops: Array<[number, number, number, number, number]> = [
    // [dy, xShift, rx, rz, zShift]
    [-0.60, 0.00, 0.29, 0.22, 0.00], // seated cleanly inside wrist cuff
    [-0.44, 0.00, 0.29, 0.19, 0.01], // wrist flexion crease
    [-0.24, 0.01, 0.37, 0.18, 0.01], // lower heel / thenar origin
    [-0.04, 0.01, 0.41, 0.16, 0.01], // mid palm / thenar mount
    [0.18, 0.00, 0.42, 0.15, 0.01],  // upper palm / palmar hollow
    [0.38, -0.01, 0.39, 0.14, 0.01], // sub-digital metacarpal knuckle arch
    [0.50, -0.01, 0.34, 0.11, 0.01], // scalloped interdigital web saddle
    [0.55, -0.01, 0.24, 0.05, 0.01], // rounded top closure tucked under finger roots
  ];

  for (let ri = 0; ri < palmRingStops.length; ri++) {
    const [dy, xShift, rx, rz, zShift] = palmRingStops[ri];
    const vNorm = (dy + 0.60) / 1.15;
    abhayaSections.push({
      center: [palmCenter.x + xShift, palmCenter.y + dy, palmCenter.z + zShift],
      rx,
      rz,
      modulate: (theta) => {
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        let dx = 0;
        let ddy = 0;
        let dz = 0;
        let shade = 1.0;

        if (cosT > 0) {
          // Front palmar surface (+Z): sculpted thenar eminence, hypothenar pad, palmar hollow, sub-digital pads
          const thenar =
            shivaSmoothBell(theta, 0.62, 0.56) *
            shivaSmoothBell(vNorm, 0.34, 0.26);
          const hypothenar =
            shivaSmoothBell(theta, -0.78, 0.52) *
            shivaSmoothBell(vNorm, 0.40, 0.26);
          const hollow =
            shivaSmoothBell(theta, -0.05, 0.46) *
            shivaSmoothBell(vNorm, 0.56, 0.22);
          const knucklePads =
            (shivaSmoothBell(theta, -0.62, 0.18) +
              shivaSmoothBell(theta, -0.22, 0.18) +
              shivaSmoothBell(theta, 0.18, 0.18) +
              shivaSmoothBell(theta, 0.56, 0.18)) *
            shivaSmoothBell(vNorm, 0.84, 0.12);

          dz += thenar * 0.075 + hypothenar * 0.044 - hollow * 0.026 + knucklePads * 0.022;
          dx += thenar * 0.025 * sinT;
          shade -= hollow * 0.04;
        } else {
          // Back of hand (-Z): subtle dorsal metacarpal tendon ridges & knuckle arch
          const dorsalKnuckles =
            (shivaSmoothBell(Math.abs(theta), Math.PI - 0.55, 0.22) +
              shivaSmoothBell(Math.abs(theta), Math.PI - 0.18, 0.20)) *
            shivaSmoothBell(vNorm, 0.86, 0.12);
          dz -= dorsalKnuckles * 0.018;
        }

        // Natural anatomical metacarpal tilt (higher index/middle ridge, gently lower pinky edge)
        if (vNorm > 0.62) {
          const topT = (vNorm - 0.62) / 0.38;
          ddy += sinT * 0.055 * topT;
        }

        return { dx, dy: ddy, dz, shade };
      },
    });
  }

  const rightHandGeo = buildAnatomicalLoft(abhayaSections, 32, true);
  const rightHandMesh = new THREE.Mesh(rightHandGeo, abhayaHandMat);
  rightHandMesh.castShadow = true;
  rightHandMesh.receiveShadow = true;
  group.add(rightHandMesh);

  // 4 Articulated Anatomical Abhaya Fingers (natural stagger, 3 phalanges, joint creases, dorsal nails)
  const fingerSpecs: Array<[number, number, number, number, number, number]> = [
    // [rootX, rootY, length, leanX, baseR, tipR]
    [-0.275, 0.43, 0.60, -0.055, 0.072, 0.046], // little finger
    [-0.095, 0.48, 0.78, -0.020, 0.082, 0.052], // ring finger
    [0.095, 0.51, 0.85, 0.005, 0.088, 0.056],   // middle finger
    [0.275, 0.48, 0.77, 0.032, 0.084, 0.054],   // index finger
  ];
  for (const [fx, fy, len, lean, baseR, tipR] of fingerSpecs) {
    const fGeo = buildDetailedHandDigit(
      [
        [palmCenter.x + fx, palmCenter.y + fy - 0.06, palmCenter.z + 0.015],
        [palmCenter.x + fx + lean * 0.35, palmCenter.y + fy + len * 0.36, palmCenter.z + 0.032],
        [palmCenter.x + fx + lean * 0.72, palmCenter.y + fy + len * 0.70, palmCenter.z + 0.046],
        [palmCenter.x + fx + lean, palmCenter.y + fy + len, palmCenter.z + 0.062],
      ],
      baseR,
      tipR,
      false,
      1,
      1.0,
    );
    const fMesh = new THREE.Mesh(fGeo, handPhalanxMat);
    fMesh.castShadow = true;
    fMesh.receiveShadow = true;
    group.add(fMesh);
  }

  // Contoured Anatomical Thumb emerging organically from the thenar eminence (+X side)
  const rThumbGeo = buildDetailedHandDigit(
    [
      [palmCenter.x + 0.25, palmCenter.y - 0.22, palmCenter.z + 0.03],
      [palmCenter.x + 0.42, palmCenter.y - 0.02, palmCenter.z + 0.075],
      [palmCenter.x + 0.50, palmCenter.y + 0.20, palmCenter.z + 0.105],
      [palmCenter.x + 0.52, palmCenter.y + 0.40, palmCenter.z + 0.125],
    ],
    0.105,
    0.062,
    true,
    1,
    1.0,
  );
  const rThumb = new THREE.Mesh(rThumbGeo, handPhalanxMat);
  rThumb.castShadow = true;
  rThumb.receiveShadow = true;
  group.add(rThumb);

  // Left Arm (+X) ascending cleanly beside the Trishul shaft at (4.42, y, 1.18) with slim rounded wrist
  const leftArmPts: Array<[number, number, number]> = [
    [2.14, 7.62 + legLift, 0.06],
    [2.72, 6.45 + legLift, 0.16],
    [3.12, 5.56 + legLift, 0.36],
    [3.64, 6.66 + legLift, 0.78],
    [4.00, 7.68 + legLift, 0.96],
  ];
  const leftArmRadius = (t: number) => {
    const elbowPinch = 1 - 0.06 * Math.exp(-Math.pow((t - 0.46) / 0.10, 2));
    const bicep = Math.exp(-Math.pow((t - 0.24) / 0.15, 2)) * 0.09;
    const forearm = Math.exp(-Math.pow((t - 0.68) / 0.14, 2)) * 0.08;
    const wristTaper = t > 0.82 ? Math.pow((t - 0.82) / 0.18, 1.4) * 0.09 : 0;
    return THREE.MathUtils.lerp(0.68, 0.31, t) * elbowPinch + bicep + forearm - wristTaper;
  };
  const leftArmGeo = buildSculptedSplineLimb(
    leftArmPts,
    (t, theta) => {
      const r = leftArmRadius(t);
      const shade = 0.93 + Math.sin(theta) * 0.06;
      return { rx: r * 1.04, rz: r * 0.92, shade };
    },
    34,
    20,
    true,
  );
  const leftArm = new THREE.Mesh(leftArmGeo, skinMat);
  leftArm.name = 'ShivaLeftArm';
  leftArm.castShadow = true;
  leftArm.receiveShadow = true;
  group.add(leftArm);

  addArmCurveBand(group, leftArmPts, 0.24, leftArmRadius(0.24), 0.056, rudrakshaMat, kundalaBrassMat);
  addArmCurveBand(group, leftArmPts, 0.89, leftArmRadius(0.89), 0.044, rudrakshaMat, kundalaBrassMat);
  addArmCurveBand(group, leftArmPts, 0.94, leftArmRadius(0.94), 0.044, rudrakshaMat, kundalaBrassMat);

  // Sculpted Anatomical Left Trishul-Gripping Hand:
  // Continuous, unsegmented dorsal back-of-hand sweeping cleanly behind (-Z) the shaft at (4.42, 1.18)
  // to the outer (+X) MCP knuckles, so the hand collision volume stays strictly disjoint from the Trishul shaft
  // while all 4 fingers & thumb wrap crisply OUTSIDE the shaft cylinder with zero pass-through.
  const gripY = 8.16 + legLift;
  const shaftCx = 4.42;
  const shaftCz = 1.18;
  const shaftClearR = 0.1335; // strictly > 0.131m Trishul shaft radius at gripY
  const staffBoxMinX = shaftCx - 0.145; // 4.275 (Trishul shaft Box3 minX)
  const staffBoxMaxX = shaftCx + 0.145; // 4.565 (Trishul shaft Box3 maxX)
  const staffBoxMinZ = shaftCz - 0.145; // 1.035 (Trishul shaft Box3 minZ)
  const staffBoxMaxZ = shaftCz + 0.145; // 1.325 (Trishul shaft Box3 maxZ)
  const handTrishulGap = 0.008;

  const leftGripAssembly = new THREE.Group();
  leftGripAssembly.name = 'ShivaLeftGripAssembly';
  leftGripAssembly.userData.noMerge = true;

  const leftHandGroup = new THREE.Group();
  leftHandGroup.name = 'ShivaLeftHand';
  leftHandGroup.userData.noMerge = true;
  leftHandGroup.userData.collisionRole = 'shiva-hand';

  const clampOutsideTrishulShaft = (geo: THREE.BufferGeometry, minRadius = shaftClearR): void => {
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    let changed = false;
    for (let vi = 0; vi < posAttr.count; vi++) {
      const vx = posAttr.getX(vi);
      const vz = posAttr.getZ(vi);
      const dx = vx - shaftCx;
      const dz = vz - shaftCz;
      const d = Math.hypot(dx, dz);
      if (d < minRadius) {
        const s = d > 1e-5 ? minRadius / d : 1;
        const nx = d > 1e-5 ? dx * s : 0;
        const nz = d > 1e-5 ? dz * s : -minRadius;
        posAttr.setX(vi, shaftCx + nx);
        posAttr.setZ(vi, shaftCz + nz);
        changed = true;
      }
    }
    if (changed) {
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };

  {
    const palmSpine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.00, gripY - 0.46, 0.935),
      new THREE.Vector3(4.15, gripY - 0.25, 0.920),
      new THREE.Vector3(4.36, gripY - 0.07, 0.930),
      new THREE.Vector3(4.53, gripY - 0.01, 0.955),
      new THREE.Vector3(4.61, gripY + 0.005, 0.978),
    ]);
    const pSegs = 22;
    const pRing = 20;
    const pCols = pRing + 1;
    const pTotalVerts = (pSegs + 1) * pCols + 2;
    const pPos = new Float32Array(pTotalVerts * 3);
    const pCol = new Float32Array(pTotalVerts * 3);
    const pUvs = new Float32Array(pTotalVerts * 2);
    const pIdx: number[] = [];
    const cPt = new THREE.Vector3();
    const cTan = new THREE.Vector3();
    const palmMaxZ = staffBoxMinZ - handTrishulGap; // 1.027 < 1.035

    for (let i = 0; i <= pSegs; i++) {
      const t = i / pSegs;
      palmSpine.getPointAt(t, cPt);
      palmSpine.getTangentAt(t, cTan);

      // Horizontal curve perpendicular pointing away from shaft (-Z/+X dorsum)
      const hx = -cTan.z;
      const hz = cTan.x;
      const hLen = Math.hypot(hx, hz) || 1;
      // Ensure outDir points strictly away from shaft center (toward -Z on back of hand)
      let outX = hx / hLen;
      let outZ = hz / hLen;
      if (outX * (cPt.x - shaftCx) + outZ * (cPt.z - shaftCz) < 0) {
        outX = -outX;
        outZ = -outZ;
      }

      // Vertical breadth expands smoothly from wrist (0.21) to full 4-finger MCP knuckle span (0.285)
      const halfBreadth =
        t < 0.25
          ? THREE.MathUtils.lerp(0.21, 0.26, t / 0.25)
          : t < 0.85
            ? THREE.MathUtils.lerp(0.26, 0.288, (t - 0.25) / 0.60)
            : THREE.MathUtils.lerp(0.288, 0.268, (t - 0.85) / 0.15);
      // Half-thickness along palm-to-dorsum axis kept strictly clear of Trishul staff minZ
      const halfThick =
        t < 0.30
          ? THREE.MathUtils.lerp(0.110, 0.068, t / 0.30)
          : THREE.MathUtils.lerp(0.068, 0.052, (t - 0.30) / 0.70);

      for (let j = 0; j <= pRing; j++) {
        const u = j / pRing;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta); // +1 on dorsal back-of-hand, -1 on inner palm
        const sinT = Math.sin(theta); // -1 little-finger bottom edge, +1 index-finger top edge

        // Subtle anatomical knuckle arch at distal rim, completely smooth unsegmented dorsum
        const dorsumArch = cosT > 0 ? Math.sin(t * Math.PI) * cosT * 0.009 : 0;
        const localThick = cosT * (halfThick + dorsumArch);
        const localY = sinT * halfBreadth;

        let vx = cPt.x + outX * localThick;
        const vy = cPt.y + localY;
        let vz = cPt.z + outZ * localThick;

        // Enforce strict clearance outside Trishul shaft cylinder AND strictly behind shaft Box3 minZ
        const dxS = vx - shaftCx;
        const dzS = vz - shaftCz;
        const dS = Math.hypot(dxS, dzS);
        if (dS < shaftClearR && dS > 1e-5) {
          const push = shaftClearR / dS;
          vx = shaftCx + dxS * push;
          vz = shaftCz + dzS * push;
        }
        if (vz > palmMaxZ) {
          vz = palmMaxZ;
        }

        const idx = i * pCols + j;
        pPos[idx * 3] = vx;
        pPos[idx * 3 + 1] = vy;
        pPos[idx * 3 + 2] = vz;

        const shade = cosT > 0 ? 0.98 + cosT * 0.04 : 0.90;
        pCol[idx * 3] = shade;
        pCol[idx * 3 + 1] = shade;
        pCol[idx * 3 + 2] = shade;
        pUvs[idx * 2] = u;
        pUvs[idx * 2 + 1] = t;
      }
    }

    for (let i = 0; i < pSegs; i++) {
      for (let j = 0; j < pRing; j++) {
        const a = i * pCols + j;
        const b = (i + 1) * pCols + j;
        const c = (i + 1) * pCols + (j + 1);
        const d = i * pCols + (j + 1);
        pIdx.push(a, d, b, b, d, c);
      }
    }

    const startCap = (pSegs + 1) * pCols;
    const endCap = startCap + 1;
    const pStart = palmSpine.getPointAt(0);
    const pEnd = palmSpine.getPointAt(1);
    pPos[startCap * 3] = pStart.x;
    pPos[startCap * 3 + 1] = pStart.y;
    pPos[startCap * 3 + 2] = Math.min(pStart.z, palmMaxZ);
    pPos[endCap * 3] = pEnd.x;
    pPos[endCap * 3 + 1] = pEnd.y;
    pPos[endCap * 3 + 2] = Math.min(pEnd.z, palmMaxZ);
    for (const ci of [startCap, endCap]) {
      pCol[ci * 3] = 0.96;
      pCol[ci * 3 + 1] = 0.96;
      pCol[ci * 3 + 2] = 0.96;
      pUvs[ci * 2] = 0.5;
      pUvs[ci * 2 + 1] = ci === startCap ? 0 : 1;
    }
    for (let j = 0; j < pRing; j++) {
      pIdx.push(startCap, j + 1, j);
      const er = pSegs * pCols;
      pIdx.push(endCap, er + j, er + j + 1);
    }

    const leftPalmGeo = new THREE.BufferGeometry();
    leftPalmGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    leftPalmGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    leftPalmGeo.setAttribute('uv', new THREE.BufferAttribute(pUvs, 2));
    leftPalmGeo.setIndex(pIdx);
    leftPalmGeo.computeVertexNormals();
    const nAttr = leftPalmGeo.attributes.normal as THREE.BufferAttribute;
    const n0 = new THREE.Vector3();
    const n1 = new THREE.Vector3();
    for (let i = 0; i <= pSegs; i++) {
      const i0 = i * pCols;
      const i1 = i * pCols + pRing;
      n0.fromBufferAttribute(nAttr, i0);
      n1.fromBufferAttribute(nAttr, i1);
      n0.add(n1).normalize();
      nAttr.setXYZ(i0, n0.x, n0.y, n0.z);
      nAttr.setXYZ(i1, n0.x, n0.y, n0.z);
    }
    nAttr.needsUpdate = true;
    leftPalmGeo.computeBoundingBox();
    leftPalmGeo.computeBoundingSphere();

    const leftPalm = new THREE.Mesh(leftPalmGeo, skinMat);
    leftPalm.name = 'ShivaLeftPalm';
    leftPalm.userData.noMerge = true;
    leftPalm.userData.forceBarrierBox = true;
    leftPalm.userData.preserveExactBounds = true;
    leftPalm.userData.collisionRole = 'shiva-hand';
    leftPalm.castShadow = true;
    leftPalm.receiveShadow = true;
    leftHandGroup.add(leftPalm);
  }
  leftGripAssembly.add(leftHandGroup);

  // 4 High-Detail Articulated Gripping Fingers emerging cleanly from the outer (+X) MCP knuckles
  // and curling around the outside (+X -> +Z -> -X/+Z) of the Trishul shaft with zero clipping!
  // Visual curved tubes stay nonCollidable while two tight disjoint BoxGeometry colliders cover the
  // outer knuckle (+X) and front finger-pad (+Z) zones without overlapping the Trishul shaft Box3.
  const leftFingersGroup = new THREE.Group();
  leftFingersGroup.name = 'ShivaLeftHandFingers';
  leftFingersGroup.userData.noMerge = true;

  const gripFingerSpecs: Array<[number, number, number, number]> = [
    // [fyOffset, baseR, tipR, yDropAcrossFront] — little at bottom up to index at top
    [-0.215, 0.055, 0.039, -0.048],
    [-0.072, 0.064, 0.044, -0.044],
    [0.076, 0.069, 0.047, -0.040],
    [0.222, 0.065, 0.045, -0.036],
  ];
  const fingerAngles = [2.24, 1.72, 1.12, 0.48, -0.16, -0.78];
  for (let fi = 0; fi < gripFingerSpecs.length; fi++) {
    const [fyOff, fBaseR, fTipR, yDrop] = gripFingerSpecs[fi];
    const fy = gripY + fyOff;
    const fingerPts: Array<[number, number, number]> = fingerAngles.map((ang, idx) => {
      const u = idx / (fingerAngles.length - 1);
      const localR = THREE.MathUtils.lerp(fBaseR, fTipR, Math.pow(u, 0.85));
      const orbitR = shaftClearR + localR * 0.98 + 0.005;
      return [
        shaftCx + Math.sin(ang) * orbitR,
        fy + yDrop * u,
        shaftCz + Math.cos(ang) * orbitR,
      ];
    });
    const curledGeo = buildDetailedHandDigit(
      fingerPts,
      fBaseR,
      fTipR,
      false,
      -1,
      0.22,
      0.24,
    );
    clampOutsideTrishulShaft(curledGeo, shaftClearR);
    curledGeo.computeBoundingBox();
    curledGeo.computeBoundingSphere();
    const curled = new THREE.Mesh(curledGeo, handPhalanxMat);
    curled.name = `ShivaLeftFinger_${fi}`;
    curled.userData.noMerge = true;
    curled.userData.nonCollidable = true;
    curled.castShadow = true;
    curled.receiveShadow = true;
    leftFingersGroup.add(curled);
  }

  const colliderDebugMat = new THREE.MeshBasicMaterial({ visible: false });
  const outerMinX = staffBoxMaxX + handTrishulGap; // 4.573 > 4.565
  const outerMaxX = 4.685;
  const outerKnuckleCollider = new THREE.Mesh(
    new THREE.BoxGeometry(outerMaxX - outerMinX, 0.56, 0.34),
    colliderDebugMat,
  );
  outerKnuckleCollider.name = 'ShivaLeftHandOuterCollider';
  outerKnuckleCollider.position.set((outerMinX + outerMaxX) * 0.5, gripY, shaftCz + 0.02);
  outerKnuckleCollider.userData.noMerge = true;
  outerKnuckleCollider.userData.forceCollidable = true;
  outerKnuckleCollider.userData.forceBarrierBox = true;
  outerKnuckleCollider.userData.preserveExactBounds = true;
  outerKnuckleCollider.userData.collisionRole = 'shiva-hand';
  leftFingersGroup.add(outerKnuckleCollider);

  const frontMinZ = staffBoxMaxZ + handTrishulGap; // 1.333 > 1.325
  const frontMaxZ = 1.425;
  const frontGripCollider = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.54, frontMaxZ - frontMinZ),
    colliderDebugMat,
  );
  frontGripCollider.name = 'ShivaLeftHandFrontCollider';
  frontGripCollider.position.set(shaftCx, gripY - 0.02, (frontMinZ + frontMaxZ) * 0.5);
  frontGripCollider.userData.noMerge = true;
  frontGripCollider.userData.forceCollidable = true;
  frontGripCollider.userData.forceBarrierBox = true;
  frontGripCollider.userData.preserveExactBounds = true;
  frontGripCollider.userData.collisionRole = 'shiva-hand';
  leftFingersGroup.add(frontGripCollider);
  leftGripAssembly.add(leftFingersGroup);

  // Articulated Left Thumb rising seamlessly from upper-inner palm & bracing left-front shoulder strictly outside shaft
  const leftThumbGeo = buildDetailedHandDigit(
    [
      [4.08, gripY + 0.13, 1.02],
      [4.12, gripY + 0.23, 1.10],
      [4.16, gripY + 0.33, 1.18],
      [4.205, gripY + 0.41, 1.25],
    ],
    0.064,
    0.044,
    true,
    -1,
    0.22,
    0.12,
  );
  clampOutsideTrishulShaft(leftThumbGeo, shaftClearR);
  const thumbMaxX = staffBoxMinX - handTrishulGap; // 4.267 < 4.275
  {
    const tPos = leftThumbGeo.attributes.position as THREE.BufferAttribute;
    let tChanged = false;
    for (let vi = 0; vi < tPos.count; vi++) {
      if (tPos.getX(vi) > thumbMaxX) {
        tPos.setX(vi, thumbMaxX);
        tChanged = true;
      }
    }
    if (tChanged) {
      tPos.needsUpdate = true;
      leftThumbGeo.computeVertexNormals();
    }
  }
  leftThumbGeo.computeBoundingBox();
  leftThumbGeo.computeBoundingSphere();
  const leftThumb = new THREE.Mesh(leftThumbGeo, handPhalanxMat);
  leftThumb.name = 'ShivaLeftThumb';
  leftThumb.userData.noMerge = true;
  leftThumb.userData.forceBarrierBox = true;
  leftThumb.userData.preserveExactBounds = true;
  leftThumb.userData.collisionRole = 'shiva-hand';
  leftThumb.castShadow = true;
  leftThumb.receiveShadow = true;
  leftGripAssembly.add(leftThumb);

  group.add(leftGripAssembly);

  // -------------------------------------------------------------------------
  // I. ICONIC PUMDIKOT TRISHUL (EXACT HAMMERED-GOLD STEPPED SILHOUETTE!)
  // -------------------------------------------------------------------------
  const trishulGroup = new THREE.Group();
  trishulGroup.name = 'ShivaTrishul';
  trishulGroup.userData.noMerge = true;
  trishulGroup.userData.collisionRole = 'shiva-trishul';
  trishulGroup.position.set(4.42, 1.20, 1.18);

  const staffTopLocalY = 13.85;
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.145, staffTopLocalY, 20),
    trishulShaftMat,
  );
  staff.name = 'ShivaTrishulStaff';
  staff.userData.noMerge = true;
  staff.userData.forceBarrierBox = true;
  staff.userData.preserveExactBounds = true;
  staff.userData.collisionRole = 'shiva-trishul';
  staff.position.y = staffTopLocalY * 0.5;
  staff.castShadow = true;
  trishulGroup.add(staff);

  let ringIdx = 0;
  for (const ry of [1.2, 3.6, 6.2, 8.8, 11.4, 13.55]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.045, 8, 18), tridentGoldMat);
    ring.name = `ShivaTrishulRing_${ringIdx++}`;
    ring.userData.noMerge = true;
    ring.userData.collisionRole = 'shiva-trishul';
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    trishulGroup.add(ring);
  }

  // Tied Damaru perched cleanly right above the gripping thumb & index knuckle (`image_250823dd.png`)
  const damaruLocalY = gripY - 1.20 + 0.84;
  const staffDamaru = createDetailedDamaruGroup(
    mats.carvedTimberMat,
    mats.ivoryMat,
    kundalaBrassMat,
    mats.crimsonGateMat,
    0.80,
  );
  staffDamaru.name = 'ShivaTrishulDamaru';
  staffDamaru.userData.noMerge = true;
  staffDamaru.userData.collisionRole = 'shiva-trishul';
  staffDamaru.position.set(0, damaruLocalY, 0.16);
  staffDamaru.rotation.z = Math.PI * 0.5;
  const sdStrap = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.046, 8, 16), mats.crimsonGateMat);
  sdStrap.name = 'ShivaTrishulDamaruStrap';
  sdStrap.userData.noMerge = true;
  sdStrap.userData.collisionRole = 'shiva-trishul';
  sdStrap.rotation.x = Math.PI * 0.5;
  sdStrap.position.set(0, damaruLocalY, 0.06);
  trishulGroup.add(staffDamaru, sdStrap);

  const trishulHeadGroup = new THREE.Group();
  trishulHeadGroup.name = 'ShivaTrishulHead';
  trishulHeadGroup.userData.noMerge = true;
  trishulHeadGroup.userData.collisionRole = 'shiva-trishul';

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
  trishulHeadGroup.add(calyx);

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
  trishulHeadGroup.add(spineRib);

  for (const sz of [-1, 1]) {
    const jewelBezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.048, 8, 20), tridentGoldMat);
    jewelBezel.scale.set(0.76, 1.28, 0.62);
    jewelBezel.position.set(0, tridentBaseY + 0.66, sz * 0.180);
    const jewelCore = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), mats.crimsonGateMat);
    jewelCore.scale.set(0.72, 1.24, 0.44);
    jewelCore.position.set(0, tridentBaseY + 0.66, sz * 0.188);
    trishulHeadGroup.add(jewelBezel, jewelCore);
  }
  trishulHeadGroup.add(centerBlade);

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
    trishulHeadGroup.add(prongMesh);
  }

  trishulGroup.add(trishulHeadGroup);
  group.add(trishulGroup);

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, animatedNodes };
}
