import * as THREE from 'three';
import { createDetailedGajurSpire, createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import { createMarigoldFloretGeometry } from './mayaDeviSculptureGeo';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PumdikotPbrMaterials } from './pumdikotTextures';
import { ProceduralTextureSet } from './proceduralTextures';

interface BellCraftMaterials {
  castBronzeMat: THREE.MeshStandardMaterial;
  repousseGoldMat: THREE.MeshStandardMaterial;
  inscriptionFriezeMat: THREE.MeshStandardMaterial;
  darkCavityMat: THREE.MeshStandardMaterial;
  carvedSalMat: THREE.MeshStandardMaterial;
  wroughtIronMat: THREE.MeshStandardMaterial;
  braidedRopeMat: THREE.MeshStandardMaterial;
  crimsonSilkMat: THREE.MeshStandardMaterial;
  saffronSilkMat: THREE.MeshStandardMaterial;
  canopyRoofMat: THREE.MeshStandardMaterial;
  saffronMarigoldMat: THREE.MeshStandardMaterial;
  yellowMarigoldMat: THREE.MeshStandardMaterial;
  mangoLeafMat: THREE.MeshStandardMaterial;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  return [c, ctx];
}

function hash2d(x: number, y: number, seed = 61): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.2): HTMLCanvasElement | null {
  const pair = makeCanvas(heightCanvas.width, heightCanvas.height);
  if (!pair) return null;
  const [out, outCtx] = pair;
  const ctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = ctx.getImageData(0, 0, w, h).data;
  const img = outCtx.createImageData(w, h);
  const dst = img.data;
  const sample = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);
      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(img, 0, 0);
  return out;
}

function getBellCraftMaterials(
  textures: ProceduralTextureSet,
  mats: PumdikotPbrMaterials,
  heritageMats: PumdikotPbrMaterials,
): BellCraftMaterials {
  // 1. Aged Panchadhatu Cast Bronze with lathe turning rings & burnished lower soundbow wear
  const castBronzeMat = getCachedMaterial(textures, 'pumdikot-bell-cast-bronze-v2', () => {
    const cPair = makeCanvas(512, 512);
    const hPair = makeCanvas(512, 512);
    if (!cPair || !hPair) {
      return new THREE.MeshStandardMaterial({
        color: 0xa87d2e,
        metalness: 0.9,
        roughness: 0.26,
        envMapIntensity: 1.35,
      });
    }
    const [c, ctx] = cPair;
    const [hc, hCtx] = hPair;

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#785a27');
    grad.addColorStop(0.28, '#926d2a');
    grad.addColorStop(0.62, '#ae8232');
    grad.addColorStop(0.84, '#d3a13b');
    grad.addColorStop(1.0, '#85642a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 512, 512);

    // Subtle circumferential lathe turning lines
    for (let y = 0; y < 512; y += 2) {
      const n = hash2d(y, 7, 103);
      ctx.fillStyle = n > 0.5 ? 'rgba(255,232,168,0.08)' : 'rgba(42,30,14,0.09)';
      ctx.fillRect(0, y, 512, 1.4);
      const hv = Math.round(118 + n * 20);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(0, y, 512, 1.4);
    }

    // Subtle verdigris & dark bronze casting patina speckles
    for (let i = 0; i < 650; i++) {
      const x = hash2d(i, 1, 17) * 512;
      const y = hash2d(i, 2, 19) * 512;
      const r = 2 + hash2d(i, 3, 23) * 7;
      const isVerdigris = i % 9 === 0 && y < 340;
      ctx.fillStyle = isVerdigris ? 'rgba(72, 98, 76, 0.14)' : 'rgba(54, 38, 18, 0.08)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      const hv = Math.round(108 + hash2d(i, 4, 29) * 38);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.beginPath();
      hCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      hCtx.fill();
    }

    const map = getCachedTexture('pumdikot-bell-bronze-map-v2', () => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
    const normCanvas = heightCanvasToNormal(hc, 1.4);
    const normalMap = normCanvas
      ? getCachedTexture('pumdikot-bell-bronze-norm-v2', () => {
          const t = new THREE.CanvasTexture(normCanvas);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = 8;
          return t;
        })
      : undefined;

    return new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      color: 0xffffff,
      metalness: 0.90,
      roughness: 0.25,
      envMapIntensity: 1.42,
    });
  });

  // 2. Hand-Hammered Repousse Gilded Gold Trim
  const repousseGoldMat = getCachedMaterial(textures, 'pumdikot-bell-repousse-gold-v2', () => {
    const hPair = makeCanvas(256, 256);
    let bumpMap: THREE.CanvasTexture | undefined;
    if (hPair) {
      const [hc, hCtx] = hPair;
      hCtx.fillStyle = '#808080';
      hCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 480; i++) {
        const x = hash2d(i, 5, 41) * 256;
        const y = hash2d(i, 9, 43) * 256;
        const r = 2.5 + hash2d(i, 13, 47) * 5;
        const v = Math.round(108 + hash2d(i, 17, 53) * 42);
        const g = hCtx.createRadialGradient(x, y, 0.2, x, y, r);
        g.addColorStop(0, `rgb(${v},${v},${v})`);
        g.addColorStop(1, 'rgba(128,128,128,0)');
        hCtx.fillStyle = g;
        hCtx.beginPath();
        hCtx.arc(x, y, r, 0, Math.PI * 2);
        hCtx.fill();
      }
      bumpMap = getCachedTexture('pumdikot-bell-repousse-bump-v2', () => {
        const t = new THREE.CanvasTexture(hc);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(3, 3);
        return t;
      });
    }
    return new THREE.MeshStandardMaterial({
      color: 0xf4c542,
      metalness: 0.94,
      roughness: 0.17,
      bumpMap,
      bumpScale: 0.01,
      envMapIntensity: 1.45,
    });
  });

  // 3. Embossed Devanagari Mantra & Lotus Vine Waist Frieze Collar
  const inscriptionFriezeMat = getCachedMaterial(textures, 'pumdikot-bell-inscription-v3', () => {
    const W = 2048;
    const H = 256;
    const cPair = makeCanvas(W, H);
    const hPair = makeCanvas(W, H);
    if (!cPair || !hPair) {
      return new THREE.MeshStandardMaterial({
        color: 0xc99632,
        metalness: 0.9,
        roughness: 0.26,
      });
    }
    const [c, ctx] = cPair;
    const [hc, hCtx] = hPair;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5a3f18');
    bg.addColorStop(0.5, '#765422');
    bg.addColorStop(1, '#543b16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    hCtx.fillStyle = '#4c4c4c';
    hCtx.fillRect(0, 0, W, H);

    // Top & bottom beaded border bands
    for (const by of [22, H - 22]) {
      for (let bx = 18; bx < W; bx += 34) {
        ctx.fillStyle = '#f2c148';
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();

        const g = hCtx.createRadialGradient(bx, by, 1, bx, by, 8);
        g.addColorStop(0, '#f4f4f4');
        g.addColorStop(1, '#4c4c4c');
        hCtx.fillStyle = g;
        hCtx.beginPath();
        hCtx.arc(bx, by, 8, 0, Math.PI * 2);
        hCtx.fill();
      }
    }

    // Repeating sacred Sanskrit mantra + cleanly separated lotus rosette dividers
    const fontSpec =
      'bold 56px "Noto Sans Devanagari", "Kohinoor Devanagari", "Mangal", "Nirmala UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = fontSpec;
    hCtx.textAlign = 'center';
    hCtx.textBaseline = 'middle';
    hCtx.font = fontSpec;

    for (let i = 0; i < 4; i++) {
      const cx = (i + 0.5) * 512;
      ctx.fillStyle = '#f8d262';
      ctx.fillText('ॐ नमः शिवाय', cx, 130);
      hCtx.fillStyle = '#f2f2f2';
      hCtx.fillText('ॐ नमः शिवाय', cx, 130);

      // Single crisp 8-petal lotus rosette centered strictly at sector boundary i * 512
      const rx = i * 512;
      for (const ox of [rx, rx + 512]) {
        ctx.strokeStyle = '#e5b23e';
        ctx.lineWidth = 3.5;
        hCtx.strokeStyle = '#dfdfdf';
        hCtx.lineWidth = 4.5;
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(ox + Math.cos(a) * 16, 128 + Math.sin(a) * 16, 9, 4, a, 0, Math.PI * 2);
          ctx.stroke();
          hCtx.beginPath();
          hCtx.ellipse(ox + Math.cos(a) * 16, 128 + Math.sin(a) * 16, 9, 4, a, 0, Math.PI * 2);
          hCtx.stroke();
        }
        ctx.fillStyle = '#f8d262';
        ctx.beginPath();
        ctx.arc(ox, 128, 6, 0, Math.PI * 2);
        ctx.fill();
        hCtx.fillStyle = '#efefef';
        hCtx.beginPath();
        hCtx.arc(ox, 128, 6, 0, Math.PI * 2);
        hCtx.fill();
      }
    }

    const map = getCachedTexture('pumdikot-bell-inscr-map-v3', () => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
    const normCanvas = heightCanvasToNormal(hc, 2.5);
    const normalMap = normCanvas
      ? getCachedTexture('pumdikot-bell-inscr-norm-v3', () => {
          const t = new THREE.CanvasTexture(normCanvas);
          t.wrapS = THREE.RepeatWrapping;
          t.anisotropy = 8;
          return t;
        })
      : undefined;

    return new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      color: 0xffffff,
      metalness: 0.91,
      roughness: 0.24,
      envMapIntensity: 1.38,
    });
  });

  // 4. Braided Crimson & Gold Silk Bell Pull-Rope
  const braidedRopeMat = getCachedMaterial(textures, 'pumdikot-bell-rope-v2', () => {
    const cPair = makeCanvas(128, 256);
    const hPair = makeCanvas(128, 256);
    if (!cPair || !hPair) {
      return new THREE.MeshStandardMaterial({ color: 0x9b1c1f, roughness: 0.72 });
    }
    const [c, ctx] = cPair;
    const [hc, hCtx] = hPair;
    ctx.fillStyle = '#8b171b';
    ctx.fillRect(0, 0, 128, 256);
    hCtx.fillStyle = '#707070';
    hCtx.fillRect(0, 0, 128, 256);

    for (let y = -128; y < 384; y += 16) {
      ctx.strokeStyle = '#c42428';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y + 64);
      ctx.stroke();

      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y + 5);
      ctx.lineTo(128, y + 69);
      ctx.stroke();

      hCtx.strokeStyle = '#e8e8e8';
      hCtx.lineWidth = 7;
      hCtx.beginPath();
      hCtx.moveTo(0, y);
      hCtx.lineTo(128, y + 64);
      hCtx.stroke();
    }
    const map = getCachedTexture('pumdikot-bell-rope-map-v2', () => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 4);
      return t;
    });
    const normCanvas = heightCanvasToNormal(hc, 2.4);
    const normalMap = normCanvas
      ? getCachedTexture('pumdikot-bell-rope-norm-v2', () => {
          const t = new THREE.CanvasTexture(normCanvas);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(2, 4);
          return t;
        })
      : undefined;

    return new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.08,
    });
  });

  // 5. Standing-Seam Gilded Copper Pagoda Canopy Roof
  const canopyRoofMat = getCachedMaterial(textures, 'pumdikot-bell-canopy-roof-v2', () => {
    const cPair = makeCanvas(512, 256);
    const hPair = makeCanvas(512, 256);
    if (!cPair || !hPair) {
      return new THREE.MeshStandardMaterial({
        color: 0xd99b26,
        metalness: 0.88,
        roughness: 0.24,
      });
    }
    const [c, ctx] = cPair;
    const [hc, hCtx] = hPair;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#c8871c');
    g.addColorStop(0.5, '#ebb63c');
    g.addColorStop(1, '#b87616');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    hCtx.fillStyle = '#7c7c7c';
    hCtx.fillRect(0, 0, 512, 256);

    const ribs = 16;
    const cw = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const rx = i * cw;
      ctx.fillStyle = 'rgba(72, 42, 10, 0.34)';
      ctx.fillRect(rx, 0, 3.5, 256);
      ctx.fillStyle = 'rgba(255, 240, 175, 0.28)';
      ctx.fillRect(rx + 3.5, 0, 3, 256);
      hCtx.fillStyle = '#efefef';
      hCtx.fillRect(rx + 1, 0, 5, 256);
    }
    for (let y = 32; y < 256; y += 48) {
      ctx.fillStyle = 'rgba(80, 46, 12, 0.26)';
      ctx.fillRect(0, y, 512, 2.5);
      hCtx.fillStyle = '#383838';
      hCtx.fillRect(0, y, 512, 3);
    }
    const map = getCachedTexture('pumdikot-bell-roof-map-v2', () => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
    const normCanvas = heightCanvasToNormal(hc, 2.0);
    const normalMap = normCanvas
      ? getCachedTexture('pumdikot-bell-roof-norm-v2', () => {
          const t = new THREE.CanvasTexture(normCanvas);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = 8;
          return t;
        })
      : undefined;

    return new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      color: 0xffffff,
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.32,
    });
  });

  // 6. Rich Warm Carved Sal Wood (using base wood texture without pitch-black crush)
  const carvedSalMat = getCachedMaterial(textures, 'pumdikot-bell-carved-sal-v2', () =>
    new THREE.MeshStandardMaterial({
      map: mats.carvedTimberMat.map,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.68, 0.68),
      color: 0x7c4524,
      roughness: 0.56,
      metalness: 0.04,
    }),
  );

  const darkCavityMat = getCachedMaterial(textures, 'pumdikot-bell-dark-cavity-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1a140f,
      roughness: 0.82,
      metalness: 0.28,
    }),
  );

  const crimsonSilkMat = getCachedMaterial(textures, 'pumdikot-bell-crimson-silk-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xa91d22,
      roughness: 0.66,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  const saffronSilkMat = getCachedMaterial(textures, 'pumdikot-bell-saffron-silk-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe67e22,
      roughness: 0.64,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  const saffronMarigoldMat = getCachedMaterial(textures, 'pumdikot-bell-marigold-saffron-v2', () =>
    new THREE.MeshStandardMaterial({ color: 0xf47a08, roughness: 0.86, metalness: 0.02 }),
  );
  const yellowMarigoldMat = getCachedMaterial(textures, 'pumdikot-bell-marigold-yellow-v2', () =>
    new THREE.MeshStandardMaterial({ color: 0xffb81c, roughness: 0.84, metalness: 0.02 }),
  );
  const mangoLeafMat = getCachedMaterial(textures, 'pumdikot-bell-mango-leaf-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x2a6627,
      roughness: 0.56,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  return {
    castBronzeMat,
    repousseGoldMat,
    inscriptionFriezeMat,
    darkCavityMat,
    carvedSalMat,
    wroughtIronMat: heritageMats.wroughtIronMat,
    braidedRopeMat,
    crimsonSilkMat,
    saffronSilkMat,
    canopyRoofMat,
    saffronMarigoldMat,
    yellowMarigoldMat,
    mangoLeafMat,
  };
}

function buildSculptedLotusPetalGeo(width: number, length: number, thickness: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width * 0.56, length * 0.16, width * 0.62, length * 0.60, width * 0.28, length * 0.84);
  s.quadraticCurveTo(width * 0.08, length * 0.96, 0, length);
  s.quadraticCurveTo(-width * 0.08, length * 0.96, -width * 0.28, length * 0.84);
  s.bezierCurveTo(-width * 0.62, length * 0.60, -width * 0.56, length * 0.16, 0, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.36,
    bevelSize: thickness * 0.32,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -thickness * 0.5);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    const midrib = Math.max(0, 1 - Math.abs(x) / (width * 0.45)) * thickness * 0.45 * Math.sin(t * Math.PI);
    const cup = Math.sin(t * Math.PI * 0.85) * thickness * 0.55;
    pos.setZ(i, z + cup + (z > 0 ? midrib : 0));
  }
  geo.computeVertexNormals();
  return geo;
}

function buildNewariTundalStrutGeo(length: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.052, 0);
  s.lineTo(0.052, 0);
  s.bezierCurveTo(0.072, length * 0.26, 0.028, length * 0.48, 0.064, length * 0.72);
  s.bezierCurveTo(0.088, length * 0.88, 0.058, length * 0.96, 0.045, length);
  s.lineTo(-0.045, length);
  s.bezierCurveTo(-0.064, length * 0.84, -0.020, length * 0.62, -0.056, length * 0.36);
  s.bezierCurveTo(-0.076, length * 0.18, -0.062, length * 0.06, -0.052, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.0475);
  geo.computeVertexNormals();
  return geo;
}

function buildRectangularPagodaCanopyGeo(
  width: number,
  depth: number,
  topWidth: number,
  topDepth: number,
  height: number,
  cornerLift = 0.11,
  segsPerSide = 10,
): { roofGeo: THREE.BufferGeometry; soffitGeo: THREE.BufferGeometry } {
  const hwB = width * 0.5;
  const hdB = depth * 0.5;
  const hwT = topWidth * 0.5;
  const hdT = topDepth * 0.5;
  const rings = 6;
  const ringVerts = segsPerSide * 4;

  const rPos: number[] = [];
  const rUvs: number[] = [];
  const rIdx: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    const hw = THREE.MathUtils.lerp(hwB, hwT, v);
    const hd = THREE.MathUtils.lerp(hdB, hdT, v);
    const baseY = height * (1 - Math.pow(1 - v, 1.36));

    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < segsPerSide; i++) {
        const t = i / segsPerSide;
        let x = 0;
        let z = 0;
        if (s === 0) {
          x = THREE.MathUtils.lerp(-hw, hw, t);
          z = hd;
        } else if (s === 1) {
          x = hw;
          z = THREE.MathUtils.lerp(hd, -hd, t);
        } else if (s === 2) {
          x = THREE.MathUtils.lerp(hw, -hw, t);
          z = -hd;
        } else {
          x = -hw;
          z = THREE.MathUtils.lerp(-hd, hd, t);
        }
        const edgeDist = Math.abs(t * 2 - 1);
        const lift = Math.pow(edgeDist, 2.2) * cornerLift * (1 - v) * (1 - v * 0.5);
        rPos.push(x, baseY + lift, z);
        rUvs.push(t * 3.0, v * 2.0);
      }
    }
  }
  for (let r = 0; r < rings; r++) {
    const rowA = r * ringVerts;
    const rowB = (r + 1) * ringVerts;
    for (let k = 0; k < ringVerts; k++) {
      const next = (k + 1) % ringVerts;
      rIdx.push(rowA + k, rowA + next, rowB + next);
      rIdx.push(rowA + k, rowB + next, rowB + k);
    }
  }
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
  roofGeo.setIndex(rIdx);
  roofGeo.computeVertexNormals();

  // Downward soffit + closed outer fascia edge
  const sPos: number[] = [];
  const sUvs: number[] = [];
  const sIdx: number[] = [];
  const soffitDrop = 0.048;

  for (let s = 0; s < 4; s++) {
    const pushV = (uRatio: number, hw: number, hd: number, y: number, uUv: number, vUv: number) => {
      const t = (uRatio + 1) * 0.5;
      let x = 0;
      let z = 0;
      if (s === 0) {
        x = THREE.MathUtils.lerp(-hw, hw, t);
        z = hd;
      } else if (s === 1) {
        x = hw;
        z = THREE.MathUtils.lerp(hd, -hd, t);
      } else if (s === 2) {
        x = THREE.MathUtils.lerp(hw, -hw, t);
        z = -hd;
      } else {
        x = -hw;
        z = THREE.MathUtils.lerp(-hd, hd, t);
      }
      sPos.push(x, y, z);
      sUvs.push(uUv, vUv);
    };

    const soffitBase = sPos.length / 3;
    const stride = segsPerSide + 1;
    for (let r = 0; r <= rings; r++) {
      const v = r / rings;
      const hw = THREE.MathUtils.lerp(hwB - 0.016, hwT, v);
      const hd = THREE.MathUtils.lerp(hdB - 0.016, hdT, v);
      const baseY = height * (1 - Math.pow(1 - v, 1.36));
      for (let i = 0; i <= segsPerSide; i++) {
        const uRatio = (i / segsPerSide) * 2 - 1;
        const lift = Math.pow(Math.abs(uRatio), 2.2) * cornerLift * (1 - v) * (1 - v * 0.5);
        pushV(uRatio, hw, hd, baseY + lift - soffitDrop, (i / segsPerSide) * 3.0, v * 2.0);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let i = 0; i < segsPerSide; i++) {
        const a = soffitBase + r * stride + i;
        const b = a + 1;
        const c = a + stride + 1;
        const d = a + stride;
        sIdx.push(a, c, b, a, d, c);
      }
    }

    const fasciaBase = sPos.length / 3;
    for (let i = 0; i <= segsPerSide; i++) {
      const uRatio = (i / segsPerSide) * 2 - 1;
      const lift = Math.pow(Math.abs(uRatio), 2.2) * cornerLift;
      const uvX = (i / segsPerSide) * 3.0;
      pushV(uRatio, hwB - 0.002, hdB - 0.002, lift + 0.016, uvX, 0.0);
      pushV(uRatio, hwB - 0.002, hdB - 0.002, lift - soffitDrop - 0.014, uvX, 0.5);
      pushV(uRatio, hwB - 0.016, hdB - 0.016, lift - soffitDrop, uvX, 1.0);
    }
    for (let i = 0; i < segsPerSide; i++) {
      const i0 = fasciaBase + i * 3;
      const i1 = fasciaBase + (i + 1) * 3;
      sIdx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1);
      sIdx.push(i0 + 1, i0 + 2, i1 + 1, i0 + 2, i1 + 2, i1 + 1);
    }
  }

  const soffitGeo = new THREE.BufferGeometry();
  soffitGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  soffitGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUvs, 2));
  soffitGeo.setIndex(sIdx);
  soffitGeo.computeVertexNormals();

  return { roofGeo, soffitGeo };
}

/**
 * Builds the Ultra-Detailed Real-Life Pumdikot Ceremonial Maha-Ghanta Bell:
 * - Forged upper shackle + 4 interlocking 3D chain links
 * - Double-scroll Makara crown hanger + crimson & saffron Vashtra silk tie with animated wind tails
 * - 48-seg Lathe Cast-Bronze Bell Body (hollow interior cavity + thickened acoustic soundbow)
 * - 16 sculpted 3D gilded lotus petals, 5 molded relief bands, 36 beaded shoulder studs
 * - Embossed Sanskrit "ॐ नमः शिवाय" waist inscription frieze + 4 cardinal Trishul medallions
 * - Articulated wrought-iron clapper rod with pear-shaped brass strike bulb
 * - Braided crimson & gold silk pull-rope with brass grip collars, Turk's-head knot & layered fringe tassel
 */
function buildUltraDetailedMahaGhantaBell(
  bMats: BellCraftMaterials,
  bellPetalGeo: THREE.ExtrudeGeometry,
): { bellRoot: THREE.Group; silkTails: THREE.Mesh[] } {
  const bellRoot = new THREE.Group();
  bellRoot.name = 'PumdikotMahaGhantaBell';
  bellRoot.userData.noMerge = true;
  bellRoot.userData.nonCollidable = true;

  // 1. Fixed Overhead Forged Suspension Chain (4 interlocking 3D links hanging from y = 0 down to -0.25)
  const linkGeo = new THREE.TorusGeometry(0.036, 0.011, 8, 16);
  for (let i = 0; i < 4; i++) {
    const link = new THREE.Mesh(linkGeo, bMats.wroughtIronMat);
    link.position.y = -0.036 - i * 0.056;
    link.rotation.y = (i % 2) * (Math.PI * 0.5);
    link.castShadow = true;
    bellRoot.add(link);
  }

  // 2. Swing Pivot anchored cleanly at crown suspension loop (y = -0.26)
  const swingPivot = new THREE.Group();
  swingPivot.position.y = -0.26;
  swingPivot.userData.noMerge = true;
  bellRoot.userData.bellSwingPivot = swingPivot;

  // Sculpted Double-Scroll Crown Shackle (Garuda/Makara arch loop + forged iron cross-pin)
  const shackleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.017, 10, 22),
    bMats.repousseGoldMat,
  );
  shackleRing.position.y = 0.018;
  const crossPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10),
    bMats.wroughtIronMat,
  );
  crossPin.rotation.z = Math.PI * 0.5;
  crossPin.position.y = 0.018;
  for (const sx of [-1, 1]) {
    const pinCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.018, 6),
      bMats.repousseGoldMat,
    );
    pinCap.rotation.z = Math.PI * 0.5;
    pinCap.position.set(sx * 0.082, 0.018, 0);

    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.055, 0.015, 0),
      new THREE.Vector3(sx * 0.125, -0.018, 0),
      new THREE.Vector3(sx * 0.135, -0.075, 0),
      new THREE.Vector3(sx * 0.092, -0.095, 0),
    ]);
    const scroll = new THREE.Mesh(
      new THREE.TubeGeometry(scrollCurve, 12, 0.017, 8, false),
      bMats.repousseGoldMat,
    );
    swingPivot.add(pinCap, scroll);
  }
  swingPivot.add(shackleRing, crossPin);

  // Stepped Cast-Bronze Crown Collar & Sacred Crimson/Saffron Vashtra Cloth Tie
  const crownCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.108, 0.156, 0.068, 24),
    bMats.castBronzeMat,
  );
  crownCap.position.y = -0.055;
  const vashtraWrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.022, 10, 24),
    bMats.crimsonSilkMat,
  );
  vashtraWrap.rotation.x = Math.PI * 0.5;
  vashtraWrap.position.y = -0.088;
  const vashtraTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.154, 0.008, 8, 24),
    bMats.saffronSilkMat,
  );
  vashtraTrim.rotation.x = Math.PI * 0.5;
  vashtraTrim.position.y = -0.074;
  swingPivot.add(crownCap, vashtraWrap, vashtraTrim);

  // Draped Vashtra Silk Tails fluttering gently at bell shoulder
  const silkTails: THREE.Mesh[] = [];
  const tailGeo = new THREE.PlaneGeometry(0.068, 0.36, 2, 8);
  tailGeo.translate(0, -0.18, 0);
  const tPos = tailGeo.getAttribute('position');
  for (let i = 0; i < tPos.count; i++) {
    const ty = -tPos.getY(i) / 0.36;
    tPos.setZ(i, Math.sin(ty * Math.PI * 1.5) * 0.018 * ty);
  }
  tailGeo.computeVertexNormals();
  for (let t = 0; t < 2; t++) {
    const tail = new THREE.Mesh(
      tailGeo,
      t === 0 ? bMats.crimsonSilkMat : bMats.saffronSilkMat,
    );
    tail.position.set(t === 0 ? -0.155 : 0.155, -0.095, 0.045);
    tail.rotation.z = t === 0 ? -0.18 : 0.18;
    tail.userData.noMerge = true;
    swingPivot.add(tail);
    silkTails.push(tail);
  }

  // 3. 48-Segment High-Resolution Lathe Cast-Bronze Bell Body (ONLY LatheGeometry inside bellRoot!)
  // Profile traces strictly: Inner acoustic ceiling (top->bottom) -> chamfered bottom lip -> Outer wall (bottom->top)
  // ensuring clean outward exterior normals AND clean inward interior cavity normals!
  const bellProfile: THREE.Vector2[] = [
    // Inner acoustic ceiling & hollow cavity (top -> bottom)
    new THREE.Vector2(0.0, -0.145),
    new THREE.Vector2(0.125, -0.155),
    new THREE.Vector2(0.165, -0.220),
    new THREE.Vector2(0.188, -0.360),
    new THREE.Vector2(0.214, -0.520),
    new THREE.Vector2(0.268, -0.710),
    new THREE.Vector2(0.352, -0.895),
    new THREE.Vector2(0.376, -0.960), // thickened inner acoustic soundbow bulge
    new THREE.Vector2(0.372, -1.010),
    new THREE.Vector2(0.398, -1.040), // bottom inner chamfer
    // Bottom striking rim lip
    new THREE.Vector2(0.456, -1.040),
    new THREE.Vector2(0.474, -1.012), // flared outer soundbow tip
    // Outer waisted temple bell silhouette (bottom -> top)
    new THREE.Vector2(0.448, -0.955),
    new THREE.Vector2(0.374, -0.815),
    new THREE.Vector2(0.312, -0.665),
    new THREE.Vector2(0.272, -0.515),
    new THREE.Vector2(0.254, -0.375),
    new THREE.Vector2(0.242, -0.255),
    new THREE.Vector2(0.218, -0.165),
    new THREE.Vector2(0.172, -0.105),
    new THREE.Vector2(0.118, -0.075),
    new THREE.Vector2(0.0, -0.070),
  ];
  const bellGeo = new THREE.LatheGeometry(bellProfile, 48);
  bellGeo.computeVertexNormals();
  const bellBody = new THREE.Mesh(bellGeo, bMats.castBronzeMat);
  bellBody.castShadow = true;
  bellBody.receiveShadow = true;
  swingPivot.add(bellBody);

  // Dark acoustic shadow vault inside upper bell interior + inner iron clapper hanger eye
  const innerDarkCap = new THREE.Mesh(
    new THREE.CircleGeometry(0.155, 24),
    bMats.darkCavityMat,
  );
  innerDarkCap.rotation.x = Math.PI * 0.5;
  innerDarkCap.position.y = -0.185;
  const innerHookEye = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.009, 8, 14),
    bMats.wroughtIronMat,
  );
  innerHookEye.position.y = -0.205;
  swingPivot.add(innerDarkCap, innerHookEye);

  // 4. Concentric Molded Relief Ribs, Soundbow Astragal & Beaded Pearl Rings
  const ribSpecs: Array<[number, number, number]> = [
    [-0.125, 0.194, 0.013],
    [-0.228, 0.238, 0.015],
    [-0.388, 0.258, 0.013],
    [-0.585, 0.292, 0.014],
    [-0.790, 0.366, 0.014],
    [-0.968, 0.458, 0.016],
  ];
  for (const [ry, rr, tr] of ribSpecs) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(rr, tr, 10, 44),
      bMats.repousseGoldMat,
    );
    rib.rotation.x = Math.PI * 0.5;
    rib.position.y = ry;
    swingPivot.add(rib);
  }

  // 36 Beaded Golden Pearl Studs circling upper shoulder rim
  const pearlGeo = new THREE.SphereGeometry(0.011, 7, 6);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, bMats.repousseGoldMat);
    pearl.position.set(Math.sin(a) * 0.244, -0.206, Math.cos(a) * 0.244);
    swingPivot.add(pearl);
  }

  // 5. 16 Sculpted 3D Gilded Lotus Petals Draping from Bell Shoulder
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pPivot = new THREE.Group();
    pPivot.rotation.y = a;
    const petal = new THREE.Mesh(bellPetalGeo, bMats.repousseGoldMat);
    petal.position.set(0, -0.234, 0.242);
    petal.rotation.x = Math.PI - 0.14;
    pPivot.add(petal);
    swingPivot.add(pPivot);
  }

  // 6. Embossed Sanskrit "ॐ नमः शिवाय" Inscription Collar & 4 Cardinal Trishul Medallions
  const inscrCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.256, 0.285, 0.175, 44, 1, true),
    bMats.inscriptionFriezeMat,
  );
  inscrCollar.position.y = -0.488;
  swingPivot.add(inscrCollar);

  // 8 Raised Gilded Rosette Bosses + 4 Cardinal Miniature Trishul Relief Plaques on lower skirt
  const bossGeo = new THREE.OctahedronGeometry(0.020, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const boss = new THREE.Mesh(bossGeo, bMats.repousseGoldMat);
    boss.position.set(Math.sin(a) * 0.332, -0.71, Math.cos(a) * 0.332);
    swingPivot.add(boss);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const plaqueGrp = new THREE.Group();
    plaqueGrp.rotation.y = a;
    const frameRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.010, 8, 18),
      bMats.repousseGoldMat,
    );
    frameRing.position.set(0, -0.70, 0.328);
    frameRing.rotation.x = -0.34;
    const miniShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.006, 0.078, 6),
      bMats.repousseGoldMat,
    );
    miniShaft.position.set(0, -0.70, 0.334);
    miniShaft.rotation.x = -0.34;
    const miniFork = new THREE.Mesh(
      new THREE.TorusGeometry(0.020, 0.005, 6, 12, Math.PI),
      bMats.repousseGoldMat,
    );
    miniFork.rotation.z = Math.PI;
    miniFork.rotation.x = 0.34;
    miniFork.position.set(0, -0.684, 0.339);
    plaqueGrp.add(frameRing, miniShaft, miniFork);
    swingPivot.add(plaqueGrp);
  }

  // 7. Articulated Internal Forged-Iron Clapper & Braided Crimson/Gold Silk Pull-Rope
  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.21;
  clapperPivot.userData.noMerge = true;
  bellRoot.userData.bellClapperPivot = clapperPivot;

  // Tapered forged iron clapper rod -> heavy pear-shaped brass strike bulb aligned to soundbow (-0.96 relative to swingPivot => -0.75 relative to clapperPivot)
  const upperStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.022, 0.68, 10),
    bMats.wroughtIronMat,
  );
  upperStem.position.y = -0.34;
  const stemCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.026, 0.008, 8, 14),
    bMats.repousseGoldMat,
  );
  stemCollar.rotation.x = Math.PI * 0.5;
  stemCollar.position.y = -0.66;

  // Heavy cast-brass pear-shaped strike bulb
  const strikeUpperCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.088, 0.11, 16),
    bMats.repousseGoldMat,
  );
  strikeUpperCone.position.y = -0.715;
  const strikeBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.092, 16, 12),
    bMats.repousseGoldMat,
  );
  strikeBulb.scale.set(1.0, 0.88, 1.0);
  strikeBulb.position.y = -0.775;

  // Forged bottom tail-shank & swivel loop emerging below soundbow
  const lowerShank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.013, 0.11, 8),
    bMats.wroughtIronMat,
  );
  lowerShank.position.y = -0.875;
  const swivelEye = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.009, 8, 16),
    bMats.repousseGoldMat,
  );
  swivelEye.position.y = -0.945;

  clapperPivot.add(upperStem, stemCollar, strikeUpperCone, strikeBulb, lowerShank, swivelEye);

  // Braided Crimson & Gold Silk Pull-Rope descending to comfortable devotee reach
  const ropeLen = 0.72;
  const ropeCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.024, ropeLen, 12),
    bMats.braidedRopeMat,
  );
  ropeCore.position.y = -0.97 - ropeLen * 0.5;
  clapperPivot.add(ropeCore);

  // Alternating brass whipping rings & twisted silk knots along rope
  for (let k = 0; k < 6; k++) {
    const ky = -1.03 - k * 0.115;
    const knotBead = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.008, 8, 14),
      k % 2 === 0 ? bMats.repousseGoldMat : bMats.crimsonSilkMat,
    );
    knotBead.rotation.x = Math.PI * 0.5;
    knotBead.position.y = ky;
    clapperPivot.add(knotBead);
  }

  // Heavy Crimson Turk's-Head Pommel + Turned Brass Bell-Tassel Cap + Layered Golden Fringe
  const pommelY = -0.97 - ropeLen;
  const gripFerrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.038, 0.055, 14),
    bMats.repousseGoldMat,
  );
  gripFerrule.position.y = pommelY - 0.02;
  const silkPommel = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 12, 10),
    bMats.crimsonSilkMat,
  );
  silkPommel.scale.set(1.0, 0.85, 1.0);
  silkPommel.position.y = pommelY - 0.062;
  const tasselSkirt = new THREE.Mesh(
    new THREE.ConeGeometry(0.054, 0.15, 14),
    bMats.repousseGoldMat,
  );
  tasselSkirt.position.y = pommelY - 0.145;
  const tasselInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.036, 0.135, 12),
    bMats.crimsonSilkMat,
  );
  tasselInner.position.y = pommelY - 0.152;
  clapperPivot.add(gripFerrule, silkPommel, tasselSkirt, tasselInner);

  swingPivot.add(clapperPivot);
  bellRoot.add(swingPivot);

  return { bellRoot, silkTails };
}

/**
 * Builds the Ultra-Detailed Real-Life Pumdikot Ceremonial Maha-Ghanta Bell Pavilion:
 * - Multi-tier carved granite, black basalt & sandstone Adhishthana plinth + threshold steps
 * - Central inlaid 12-petal Padma-pitha floor Mandala with fresh marigolds & 2 flickering Brass Padma Diyos
 * - Sculpted stone Ilaka lotus shoes + twin 18-seg turned carved Sal-wood columns with bronze ferrule bands
 * - Double-scroll Newari Metha brackets + 4 carved S-curved Tundal struts + openwork gilded Makara torana
 * - Heavy carved architrave cross-beam with forged iron saddle straps, carriage bolts & central clevis yoke
 * - Protective concave gilded-copper pagoda canopy hood with 16 exposed timber rafters, 10 Kinkini wind-bells & Gajur spire
 * - Museum-grade 48-seg Cast-Bronze Maha-Ghanta Bell with Sanskrit inscription, lotus petals, clapper & braided crimson pull-rope
 */
export function buildPumdikotDetailedBellMonument(
  textures: ProceduralTextureSet,
  mats: PumdikotPbrMaterials,
  heritageMats: PumdikotPbrMaterials,
  beaconLights: THREE.PointLight[],
  animatedNodes: THREE.Object3D[],
): { group: THREE.Group; bell: THREE.Group } {
  const pav = new THREE.Group();
  pav.name = 'PumdikotDetailedBellPavilion';

  const bMats = getBellCraftMaterials(textures, mats, heritageMats);
  const floorPetalGeo = buildSculptedLotusPetalGeo(0.11, 0.25, 0.014);
  const shoePetalGeo = buildSculptedLotusPetalGeo(0.09, 0.14, 0.014);
  const bellShoulderPetalGeo = buildSculptedLotusPetalGeo(0.058, 0.125, 0.011);
  const marigoldGeo = createMarigoldFloretGeometry(0.034);

  // =========================================================================
  // 1. MULTI-TIER CARVED STONE PLINTH, THRESHOLD STEPS & FLOOR LOTUS MANDALA
  // =========================================================================
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.085, 1.66), heritageMats.dressedGraniteMat);
  step1.position.y = 0.0425;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.075, 1.44), heritageMats.blackBasaltMat);
  step2.position.y = 0.1225;
  step2.castShadow = true;
  step2.receiveShadow = true;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.065, 1.32), mats.honedSandstoneMat);
  deck.position.y = 0.1875;
  deck.receiveShadow = true;
  pav.add(step1, step2, deck);

  // Front (+Z) & Back (-Z) Carved Granite Threshold Approach Steps with Brass Nosing
  for (const sz of [-1, 1]) {
    const tStep = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.095, 0.30), heritageMats.dressedGraniteMat);
    tStep.position.set(0, 0.0475, sz * 0.96);
    tStep.castShadow = true;
    tStep.receiveShadow = true;

    const nosing = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.016, 0.026), bMats.repousseGoldMat);
    nosing.position.set(0, 0.094, sz * 1.10);
    pav.add(tStep, nosing);
  }

  // Central Inlaid 12-Petal Stone Lotus Mandala under the Bell (y = 0.22..0.25)
  const mandalaOuter = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.022, 8, 28), heritageMats.blackBasaltMat);
  mandalaOuter.rotation.x = Math.PI * 0.5;
  mandalaOuter.scale.set(1, 1, 0.45);
  mandalaOuter.position.y = 0.222;

  const mandalaDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.51, 0.016, 24),
    heritageMats.dressedGraniteMat,
  );
  mandalaDisc.position.y = 0.224;
  mandalaDisc.receiveShadow = true;

  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pp = new THREE.Group();
    pp.rotation.y = a;
    const pet = new THREE.Mesh(floorPetalGeo, mats.honedSandstoneMat);
    pet.rotation.x = -Math.PI * 0.5;
    pet.position.set(0, 0.233, 0.22);
    pp.add(pet);
    pav.add(pp);
  }
  const mandalaBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.165, 0.022, 16),
    bMats.castBronzeMat,
  );
  mandalaBoss.position.y = 0.236;
  pav.add(mandalaOuter, mandalaDisc, mandalaBoss);

  // Fresh Marigold Flower Offering Ring around Mandala
  for (let m = 0; m < 16; m++) {
    const ma = (m / 16) * Math.PI * 2;
    const fl = new THREE.Mesh(
      marigoldGeo,
      m % 2 === 0 ? bMats.saffronMarigoldMat : bMats.yellowMarigoldMat,
    );
    fl.position.set(Math.cos(ma) * 0.47, 0.238, Math.sin(ma) * 0.47);
    fl.rotation.set(m * 0.5, ma, m * 0.3);
    pav.add(fl);
  }

  // 2 Flanking Brass Padma Diyo Offering Lamps on Front Corners (x = ±1.12, z = +0.52)
  const diyoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0),
      new THREE.Vector2(0.068, 0),
      new THREE.Vector2(0.052, 0.024),
      new THREE.Vector2(0.028, 0.052),
      new THREE.Vector2(0.042, 0.072),
      new THREE.Vector2(0.028, 0.090),
      new THREE.Vector2(0.068, 0.125),
      new THREE.Vector2(0.082, 0.142),
      new THREE.Vector2(0.062, 0.138),
      new THREE.Vector2(0.004, 0.112),
    ],
    18,
  );
  diyoGeo.computeVertexNormals();
  for (const sx of [-1, 1]) {
    const coaster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.120, 0.038, 8),
      heritageMats.blackBasaltMat,
    );
    coaster.position.set(sx * 1.12, 0.238, 0.52);
    const diyoCup = new THREE.Mesh(diyoGeo, bMats.repousseGoldMat);
    diyoCup.position.set(sx * 1.12, 0.256, 0.52);
    diyoCup.castShadow = true;

    const diyoFire = createRealisticDiyoFireRig({
      flameRadius: 0.028,
      flameHeight: 0.125,
      includeGheeBowlRadius: 0.064,
      includeWick: true,
      haloScale: 0.36,
      wickLeanZ: 0.04,
    });
    diyoFire.position.set(sx * 1.12, 0.392, 0.52);
    pav.add(coaster, diyoCup, diyoFire);
  }

  // Warm flickering ritual light illuminating the bell's sculpted bronze & gilded lotus petals
  const bellAccentLight = new THREE.PointLight(0xffb55a, 1.05, 7.8, 1.75);
  bellAccentLight.position.set(0, 1.05, 0.65);
  bellAccentLight.userData.warmFlicker = true;
  bellAccentLight.userData.flickerAmp = 0.07;
  bellAccentLight.userData.intensityScale = 0.55;
  pav.add(bellAccentLight);
  beaconLights.push(bellAccentLight);

  // =========================================================================
  // 2. TWIN CARVED SAL-WOOD COLUMNS, STONE ILAKA SHOES & NEWARI METHA CAPITALS
  // =========================================================================
  const shaftProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.138, 0.0),
    new THREE.Vector2(0.145, 0.10),
    new THREE.Vector2(0.115, 0.18),
    new THREE.Vector2(0.124, 0.54),
    new THREE.Vector2(0.152, 0.62),
    new THREE.Vector2(0.120, 0.70),
    new THREE.Vector2(0.112, 1.32),
    new THREE.Vector2(0.142, 1.40),
    new THREE.Vector2(0.108, 1.48),
    new THREE.Vector2(0.118, 1.88),
    new THREE.Vector2(0.140, 1.96),
    new THREE.Vector2(0.0, 1.96),
  ];
  const turnedShaftGeo = weldLatheSeamNormals(new THREE.LatheGeometry(shaftProfile, 18), 18);
  const studGeo = new THREE.SphereGeometry(0.013, 6, 5);
  const tundalGeo = buildNewariTundalStrutGeo(0.74);

  for (const sx of [-1, 1]) {
    const px = sx * 0.92;

    // Carved Stone Column Shoe (Ilaka)
    const shoe1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.52), heritageMats.dressedGraniteMat);
    shoe1.position.set(px, 0.275, 0);
    shoe1.castShadow = true;
    shoe1.receiveShadow = true;

    const shoe2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.42), heritageMats.blackBasaltMat);
    shoe2.position.set(px, 0.3675, 0);

    const shoeCushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.215, 0.11, 16),
      mats.honedSandstoneMat,
    );
    shoeCushion.position.set(px, 0.46, 0);
    pav.add(shoe1, shoe2, shoeCushion);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sp = new THREE.Group();
      sp.position.set(px, 0.405, 0);
      sp.rotation.y = a;
      const pet = new THREE.Mesh(shoePetalGeo, heritageMats.dressedGraniteMat);
      pet.position.set(0, 0, 0.20);
      pet.rotation.x = -0.32;
      sp.add(pet);
      pav.add(sp);
    }

    // Square Carved Timber Lower Pedestal with Bronze Recessed Relief Trim & Brass Corner Studs
    const colBaseBlock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.28), bMats.carvedSalMat);
    colBaseBlock.position.set(px, 0.725, 0);
    colBaseBlock.castShadow = true;
    pav.add(colBaseBlock);

    for (let face = 0; face < 4; face++) {
      const fGrp = new THREE.Group();
      fGrp.position.set(px, 0.725, 0);
      fGrp.rotation.y = face * (Math.PI * 0.5);
      const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.016), bMats.castBronzeMat);
      panelFrame.position.set(0, 0, 0.142);
      const centerBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 1), bMats.repousseGoldMat);
      centerBoss.position.set(0, 0, 0.152);
      fGrp.add(panelFrame, centerBoss);
      pav.add(fGrp);
    }

    // Turned Carved Sal-Wood Shaft (y = 0.935 .. 2.895)
    const shaft = new THREE.Mesh(turnedShaftGeo, bMats.carvedSalMat);
    shaft.position.set(px, 0.935, 0);
    shaft.castShadow = true;
    pav.add(shaft);

    // 3 Cast-Bronze Astragal Rings + Beaded Brass Rivets around Shaft
    for (const cy of [1.555, 2.335, 2.845]) {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.145, 0.017, 8, 20),
        bMats.castBronzeMat,
      );
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(px, cy, 0);
      pav.add(collar);
      for (let b = 0; b < 10; b++) {
        const ba = (b / 10) * Math.PI * 2;
        const bead = new THREE.Mesh(studGeo, bMats.repousseGoldMat);
        bead.position.set(px + Math.cos(ba) * 0.160, cy, Math.sin(ba) * 0.160);
        pav.add(bead);
      }
    }

    // Capital Block & Double-Scroll Newari Metha Bolster Brackets (y = 2.895 .. 3.24)
    const capBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), bMats.carvedSalMat);
    capBlock.position.set(px, 2.965, 0);
    const methaX = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.13, 0.28), bMats.carvedSalMat);
    methaX.position.set(px, 3.10, 0);
    const methaZ = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.134, 0.62), bMats.carvedSalMat);
    methaZ.position.set(px, 3.104, 0);
    const giltCapX = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.075, 0.26), bMats.repousseGoldMat);
    giltCapX.position.set(px, 3.195, 0);
    pav.add(capBlock, methaX, methaZ, giltCapX);

    // Rolled Scroll Volute Ends on Metha Brackets
    for (const ex of [-1, 1]) {
      const volute = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.062, 0.29, 12),
        bMats.carvedSalMat,
      );
      volute.rotation.x = Math.PI * 0.5;
      volute.position.set(px + ex * 0.37, 3.10, 0);
      const voluteBoss = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.31, 10),
        bMats.repousseGoldMat,
      );
      voluteBoss.rotation.x = Math.PI * 0.5;
      voluteBoss.position.set(px + ex * 0.37, 3.10, 0);
      pav.add(volute, voluteBoss);
    }

    // Carved S-Curved Inner & Outer Tundal Support Struts (clear of bell swing!)
    const innerStrut = new THREE.Mesh(tundalGeo, bMats.carvedSalMat);
    innerStrut.position.set(px - sx * 0.11, 2.48, 0);
    innerStrut.rotation.z = sx * 0.58;
    innerStrut.castShadow = true;

    const outerStrut = new THREE.Mesh(tundalGeo, bMats.carvedSalMat);
    outerStrut.position.set(px + sx * 0.11, 2.48, 0);
    outerStrut.rotation.z = -sx * 0.52;
    outerStrut.castShadow = true;
    pav.add(innerStrut, outerStrut);
  }

  // =========================================================================
  // 3. HEAVY CARVED ARCHITRAVE BEAM, FORGED IRON YOKE & PROTECTIVE PAGODA CANOPY
  // =========================================================================
  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.25, 0.34), bMats.carvedSalMat);
  mainBeam.position.set(0, 3.35, 0);
  mainBeam.castShadow = true;
  mainBeam.receiveShadow = true;

  const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.08, 0.39), bMats.carvedSalMat);
  upperCornice.position.set(0, 3.50, 0);
  pav.add(mainBeam, upperCornice);

  // Front & Back Gilded Frieze Strips & Carved Dentil Cornice Blocks
  for (const sz of [-1, 1]) {
    const giltFrieze = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.052, 0.022), bMats.repousseGoldMat);
    giltFrieze.position.set(0, 3.43, sz * 0.175);
    pav.add(giltFrieze);

    for (let dx = -1.08; dx <= 1.09; dx += 0.24) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.068, 0.058), bMats.crimsonSilkMat);
      dentil.position.set(dx, 3.31, sz * 0.185);
      pav.add(dentil);
    }
  }

  // Forged Wrought-Iron & Brass Saddle Clamp at Center Suspension Point (x = 0)
  const saddleBand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.29, 0.38), bMats.wroughtIronMat);
  saddleBand.position.set(0, 3.35, 0);
  pav.add(saddleBand);
  for (const sz of [-1, 1]) {
    const escutcheon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.022, 16),
      bMats.repousseGoldMat,
    );
    escutcheon.rotation.x = Math.PI * 0.5;
    escutcheon.position.set(0, 3.35, sz * 0.195);
    const escBoss = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), bMats.castBronzeMat);
    escBoss.position.set(0, 3.35, sz * 0.205);
    pav.add(escutcheon, escBoss);
  }
  const clevisPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.06, 12), bMats.castBronzeMat);
  clevisPlate.position.set(0, 3.20, 0);
  const clevisAnchor = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.014, 8, 18), bMats.wroughtIronMat);
  clevisAnchor.position.set(0, 3.155, 0);
  pav.add(clevisPlate, clevisAnchor);

  // Protective Concave Gilded-Copper Pagoda Canopy Roof (y = 3.54 .. 4.10)
  const { roofGeo, soffitGeo } = buildRectangularPagodaCanopyGeo(2.96, 1.54, 0.62, 0.26, 0.54, 0.11, 10);
  const canopyRoof = new THREE.Mesh(roofGeo, bMats.canopyRoofMat);
  canopyRoof.position.y = 3.54;
  canopyRoof.castShadow = true;
  canopyRoof.receiveShadow = true;

  const canopySoffit = new THREE.Mesh(soffitGeo, bMats.carvedSalMat);
  canopySoffit.position.y = 3.54;
  pav.add(canopyRoof, canopySoffit);

  // 14 Exposed Sloped Timber Rafters (Dalin) under Front & Back Canopy Eaves
  for (const sz of [-1, 1]) {
    for (let r = -3; r <= 3; r++) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.62), bMats.carvedSalMat);
      rafter.position.set(r * 0.34, 3.68, sz * 0.44);
      rafter.rotation.x = sz * 0.60;
      pav.add(rafter);
    }
  }

  // 4 Curved Gilded Hip Ridge Ribs & Upturned Corner Buds
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.30, 4.08, sz * 0.12),
        new THREE.Vector3(sx * 0.92, 3.84, sz * 0.46),
        new THREE.Vector3(sx * 1.46, 3.64, sz * 0.76),
        new THREE.Vector3(sx * 1.51, 3.71, sz * 0.79),
      ]);
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(hipCurve, 12, 0.024, 8, false),
        bMats.repousseGoldMat,
      );
      const cornerBud = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), bMats.repousseGoldMat);
      cornerBud.position.set(sx * 1.51, 3.72, sz * 0.79);
      pav.add(hipRib, cornerBud);
    }
  }

  // 10 Miniature Swaying Kinkini Wind-Bells Along Front & Back Canopy Eaves
  const miniBellCone = new THREE.ConeGeometry(0.028, 0.056, 8);
  const miniBellStem = new THREE.CylinderGeometry(0.005, 0.005, 0.045, 5);
  const miniBellLeaf = new THREE.OctahedronGeometry(0.016, 0);
  for (const sz of [-1, 1]) {
    for (let k = -2; k <= 2; k++) {
      const kx = k * 0.56;
      const kz = sz * 0.74;
      const edgeU = Math.abs(kx) / 1.48;
      const eaveY = 3.54 + Math.pow(edgeU, 2.2) * 0.11 - 0.048;
      const stem = new THREE.Mesh(miniBellStem, bMats.castBronzeMat);
      stem.position.set(kx, eaveY - 0.022, kz);
      const cone = new THREE.Mesh(miniBellCone, bMats.repousseGoldMat);
      cone.position.set(kx, eaveY - 0.062, kz);
      const vane = new THREE.Mesh(miniBellLeaf, bMats.repousseGoldMat);
      vane.position.set(kx, eaveY - 0.105, kz);
      pav.add(stem, cone, vane);
    }
  }

  // Ridge Cresting Beam + Central Turned Multi-Tier Brass Gajur Finial Spire + Flanking Kalash Finials
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.075, 0.30), bMats.castBronzeMat);
  ridgeCap.position.y = 4.09;
  const centralGajur = createDetailedGajurSpire(bMats.repousseGoldMat, bMats.castBronzeMat, 0.78, 0.68);
  centralGajur.position.y = 4.12;
  pav.add(ridgeCap, centralGajur);

  for (const sx of [-1, 1]) {
    const sideGajur = createDetailedGajurSpire(bMats.repousseGoldMat, bMats.castBronzeMat, 0.34, 0.32);
    sideGajur.position.set(sx * 0.25, 4.12, 0);
    pav.add(sideGajur);
  }

  // =========================================================================
  // 4. SUSPENDED ULTRA-DETAILED REAL-LIFE MAHA-GHANTA BRONZE BELL
  // =========================================================================
  const { bellRoot, silkTails } = buildUltraDetailedMahaGhantaBell(bMats, bellShoulderPetalGeo);
  bellRoot.position.set(0, 3.16, 0);
  pav.add(bellRoot);

  // Gentle wind flutter on the sacred crimson & saffron Vashtra cloth tails tied to bell crown
  const bellWindNode = new THREE.Object3D();
  bellWindNode.userData.noMerge = true;
  bellWindNode.userData.nonCollidable = true;
  bellWindNode.userData.onEnvironmentUpdate = (env: { elapsed: number; windSpeed?: number }) => {
    const w = Math.max(0.35, env.windSpeed ?? 0.6);
    for (let i = 0; i < silkTails.length; i++) {
      const tail = silkTails[i];
      tail.rotation.x = 0.08 + Math.sin(env.elapsed * 2.6 + i * 1.4) * 0.11 * w;
      tail.rotation.z = (i === 0 ? -0.18 : 0.18) + Math.cos(env.elapsed * 2.1 + i) * 0.07 * w;
    }
  };
  pav.add(bellWindNode);
  animatedNodes.push(bellWindNode);

  return { group: pav, bell: bellRoot };
}
