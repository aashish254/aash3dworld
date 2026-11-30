import * as THREE from 'three';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

interface ShikharaStoneMaterialPack {
  ashlarSandstone: THREE.MeshStandardMaterial;
  carvedSandstone: THREE.MeshStandardMaterial;
  graniteMolding: THREE.MeshStandardMaterial;
  castGold: THREE.MeshStandardMaterial;
}

const stonePackCache = new WeakMap<PashupatinathPbrMaterials, ShikharaStoneMaterialPack>();

function createCanvas2D(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function heightCanvasToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 1.8): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d')!;
  const dstImg = outCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(dstImg, 0, 0);
  return out;
}

function seededNoise(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function getShikharaMaterials(mats: PashupatinathPbrMaterials): ShikharaStoneMaterialPack {
  const existing = stonePackCache.get(mats);
  if (existing) return existing;

  const castGold = new THREE.MeshStandardMaterial({
    color: 0xf4c74e,
    metalness: 0.90,
    roughness: 0.20,
  });

  // Headless Node test fallback (no DOM Canvas)
  if (typeof document === 'undefined') {
    const pack: ShikharaStoneMaterialPack = {
      ashlarSandstone: mats.sandstoneCopingMat,
      carvedSandstone: mats.sandstoneCopingMat,
      graniteMolding: mats.granitePlinthMat,
      castGold,
    };
    stonePackCache.set(mats, pack);
    return pack;
  }

  const size = 512;
  const rng = seededNoise(918273);

  // 1. Weathered Dressed Kathmandu Ashlar Sandstone (for sanctum walls & broad masonry)
  const sandAlbedoPair = createCanvas2D(size, size)!;
  const sandHeightPair = createCanvas2D(size, size)!;
  const sandRoughPair = createCanvas2D(size, size)!;
  {
    const [, aCtx] = sandAlbedoPair;
    const [, hCtx] = sandHeightPair;
    const [, rCtx] = sandRoughPair;

    aCtx.fillStyle = '#c4b394';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#9e9e9e';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, size, size);

    const rows = 6;
    const cols = 3;
    const rowH = size / rows;
    const colW = size / cols;

    for (let r = 0; r < rows; r++) {
      const xShift = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * colW + xShift;
        const by = r * rowH;
        const v = Math.floor((rng() - 0.5) * 16);
        const cr = Math.min(255, Math.max(0, 196 + v));
        const cg = Math.min(255, Math.max(0, 178 + v));
        const cb = Math.min(255, Math.max(0, 146 + v));
        aCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
        aCtx.fillRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);

        const hv = 150 + Math.floor((rng() - 0.5) * 20);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);

        aCtx.strokeStyle = 'rgba(78, 68, 54, 0.28)';
        aCtx.lineWidth = 2;
        aCtx.strokeRect(bx + 1, by + 1, colW - 2, rowH - 2);
        hCtx.strokeStyle = '#5a5a5a';
        hCtx.lineWidth = 2.5;
        hCtx.strokeRect(bx + 1, by + 1, colW - 2, rowH - 2);
      }
    }

    for (let i = 0; i < 2400; i++) {
      const px = rng() * size;
      const py = rng() * size;
      const rad = 0.8 + rng() * 3.0;
      const dark = rng() > 0.45;
      aCtx.fillStyle = dark ? 'rgba(84, 76, 62, 0.13)' : 'rgba(235, 224, 202, 0.11)';
      aCtx.beginPath();
      aCtx.arc(px, py, rad, 0, Math.PI * 2);
      aCtx.fill();

      const hr = dark ? 122 : 182;
      hCtx.fillStyle = `rgba(${hr},${hr},${hr},0.22)`;
      hCtx.beginPath();
      hCtx.arc(px, py, rad * 0.9, 0, Math.PI * 2);
      hCtx.fill();
    }

    for (let s = 0; s < 54; s++) {
      const sx = rng() * size;
      const sy = rng() * size;
      const len = 18 + rng() * 54;
      const grad = aCtx.createLinearGradient(sx, sy, sx, sy + len);
      grad.addColorStop(0, 'rgba(72, 82, 60, 0.16)');
      grad.addColorStop(1, 'rgba(72, 82, 60, 0.0)');
      aCtx.fillStyle = grad;
      aCtx.fillRect(sx - 3, sy, 6, len);
      rCtx.fillStyle = 'rgba(242, 242, 242, 0.35)';
      rCtx.fillRect(sx - 3, sy, 6, len);
    }
  }

  const sandColorTex = new THREE.CanvasTexture(sandAlbedoPair[0]);
  sandColorTex.colorSpace = THREE.SRGBColorSpace;
  sandColorTex.wrapS = THREE.RepeatWrapping;
  sandColorTex.wrapT = THREE.RepeatWrapping;

  const sandNormalTex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(sandHeightPair[0], 1.7));
  sandNormalTex.wrapS = THREE.RepeatWrapping;
  sandNormalTex.wrapT = THREE.RepeatWrapping;

  const sandRoughTex = new THREE.CanvasTexture(sandRoughPair[0]);
  sandRoughTex.wrapS = THREE.RepeatWrapping;
  sandRoughTex.wrapT = THREE.RepeatWrapping;

  const ashlarSandstone = new THREE.MeshStandardMaterial({
    map: sandColorTex,
    normalMap: sandNormalTex,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: sandRoughTex,
    color: 0xffffff,
    roughness: 0.87,
    metalness: 0.02,
  });

  // 2. Monolithic Carved Sandstone (ZERO brick lines! Finely chiselled stone grain for sculptures, spires & ribs)
  const carvedAlbedoPair = createCanvas2D(size, size)!;
  const carvedHeightPair = createCanvas2D(size, size)!;
  const carvedRoughPair = createCanvas2D(size, size)!;
  {
    const [, aCtx] = carvedAlbedoPair;
    const [, hCtx] = carvedHeightPair;
    const [, rCtx] = carvedRoughPair;

    aCtx.fillStyle = '#cbba9c';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#9a9a9a';
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#cccccc';
    rCtx.fillRect(0, 0, size, size);

    // Subtle stone strata bands
    for (let y = 0; y < size; y += 8) {
      const shade = Math.floor((rng() - 0.5) * 14);
      aCtx.fillStyle = `rgba(${198 + shade}, ${180 + shade}, ${148 + shade}, 0.25)`;
      aCtx.fillRect(0, y, size, 8);
    }

    // Fine chisel grain, porous mineral pitting & warm ochre/moss aging
    for (let i = 0; i < 4200; i++) {
      const px = rng() * size;
      const py = rng() * size;
      const rad = 0.7 + rng() * 2.3;
      const t = rng();
      aCtx.fillStyle =
        t < 0.35
          ? 'rgba(92, 82, 64, 0.16)'
          : t < 0.72
            ? 'rgba(238, 226, 200, 0.14)'
            : 'rgba(104, 114, 82, 0.12)';
      aCtx.beginPath();
      aCtx.arc(px, py, rad, 0, Math.PI * 2);
      aCtx.fill();

      const hv = t < 0.45 ? 124 : 178;
      hCtx.fillStyle = `rgba(${hv},${hv},${hv},0.28)`;
      hCtx.fillRect(px, py, rad, rad);

      const rv = t < 0.5 ? 225 : 185;
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.25)`;
      rCtx.fillRect(px, py, rad, rad);
    }

    // Fine diagonal mason chisel marks
    aCtx.strokeStyle = 'rgba(76, 66, 52, 0.08)';
    hCtx.strokeStyle = 'rgba(115, 115, 115, 0.18)';
    aCtx.lineWidth = 1.2;
    hCtx.lineWidth = 1.4;
    for (let c = 0; c < 360; c++) {
      const cx = rng() * size;
      const cy = rng() * size;
      const len = 6 + rng() * 14;
      aCtx.beginPath();
      aCtx.moveTo(cx, cy);
      aCtx.lineTo(cx + len, cy + len * 0.35);
      aCtx.stroke();
      hCtx.beginPath();
      hCtx.moveTo(cx, cy);
      hCtx.lineTo(cx + len, cy + len * 0.35);
      hCtx.stroke();
    }
  }

  const carvedColorTex = new THREE.CanvasTexture(carvedAlbedoPair[0]);
  carvedColorTex.colorSpace = THREE.SRGBColorSpace;
  carvedColorTex.wrapS = THREE.RepeatWrapping;
  carvedColorTex.wrapT = THREE.RepeatWrapping;

  const carvedNormalTex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(carvedHeightPair[0], 1.45));
  carvedNormalTex.wrapS = THREE.RepeatWrapping;
  carvedNormalTex.wrapT = THREE.RepeatWrapping;

  const carvedRoughTex = new THREE.CanvasTexture(carvedRoughPair[0]);
  carvedRoughTex.wrapS = THREE.RepeatWrapping;
  carvedRoughTex.wrapT = THREE.RepeatWrapping;

  const carvedSandstone = new THREE.MeshStandardMaterial({
    map: carvedColorTex,
    normalMap: carvedNormalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: carvedRoughTex,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.03,
  });

  // 3. Dressed Dark Grey Kathmandu Granite Molding Material (NO harsh horizontal lines)
  const granAlbedoPair = createCanvas2D(size, size)!;
  const granHeightPair = createCanvas2D(size, size)!;
  {
    const [, aCtx] = granAlbedoPair;
    const [, hCtx] = granHeightPair;
    aCtx.fillStyle = '#686e77';
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#969696';
    hCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 4200; i++) {
      const px = rng() * size;
      const py = rng() * size;
      const rad = 0.8 + rng() * 2.4;
      const tone = rng();
      aCtx.fillStyle =
        tone < 0.35
          ? 'rgba(42, 46, 52, 0.34)'
          : tone < 0.72
            ? 'rgba(138, 144, 154, 0.26)'
            : 'rgba(88, 94, 82, 0.20)';
      aCtx.beginPath();
      aCtx.arc(px, py, rad, 0, Math.PI * 2);
      aCtx.fill();

      const hv = tone < 0.5 ? 124 : 174;
      hCtx.fillStyle = `rgba(${hv},${hv},${hv},0.25)`;
      hCtx.fillRect(px, py, rad, rad);
    }
  }

  const granColorTex = new THREE.CanvasTexture(granAlbedoPair[0]);
  granColorTex.colorSpace = THREE.SRGBColorSpace;
  granColorTex.wrapS = THREE.RepeatWrapping;
  granColorTex.wrapT = THREE.RepeatWrapping;

  const granNormalTex = new THREE.CanvasTexture(heightCanvasToNormalCanvas(granHeightPair[0], 1.55));
  granNormalTex.wrapS = THREE.RepeatWrapping;
  granNormalTex.wrapT = THREE.RepeatWrapping;

  const graniteMolding = new THREE.MeshStandardMaterial({
    map: granColorTex,
    normalMap: granNormalTex,
    normalScale: new THREE.Vector2(0.58, 0.58),
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.05,
  });

  const pack: ShikharaStoneMaterialPack = {
    ashlarSandstone,
    carvedSandstone,
    graniteMolding,
    castGold,
  };
  stonePackCache.set(mats, pack);
  return pack;
}

interface SharedShikharaGeometries {
  ghataCapitalGeo: THREE.LatheGeometry;
  kalashFinialGeo: THREE.LatheGeometry;
  amalakaCoreGeo: THREE.LatheGeometry;
  khapuriCapGeo: THREE.LatheGeometry;
  gavakshaArchGeo: THREE.ExtrudeGeometry;
  gavakshaInnerGeo: THREE.ExtrudeGeometry;
  chepuMaskGeo: THREE.ExtrudeGeometry;
  amalakaRibGeo: THREE.SphereGeometry;
  bhumiAmalakaGeo: THREE.CylinderGeometry;
  urushringaKalashGeo: THREE.LatheGeometry;
  tympanumBackGeo: THREE.ExtrudeGeometry;
  lotusPetalGeo: THREE.ExtrudeGeometry;
  lionTorsoGeo: THREE.LatheGeometry;
  dvarapalaBodyGeo: THREE.LatheGeometry;
}

let cachedGeos: SharedShikharaGeometries | null = null;

function getSharedShikharaGeometries(): SharedShikharaGeometries {
  if (cachedGeos) return cachedGeos;

  // Bell-lotus pillar capital (Ghata-pallava)
  const ghataCapitalGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.145, 0.0),
      new THREE.Vector2(0.168, 0.03),
      new THREE.Vector2(0.135, 0.06),
      new THREE.Vector2(0.198, 0.11),
      new THREE.Vector2(0.208, 0.14),
      new THREE.Vector2(0.165, 0.16),
      new THREE.Vector2(0.01, 0.16),
    ],
    16,
  );
  ghataCapitalGeo.computeVertexNormals();

  // Multi-tiered sculpted Kalash vessel + sacred Bijapuraka spire finial
  const kalashFinialGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.20, 0.0),
      new THREE.Vector2(0.23, 0.045),
      new THREE.Vector2(0.15, 0.085),
      new THREE.Vector2(0.26, 0.165),
      new THREE.Vector2(0.27, 0.235),
      new THREE.Vector2(0.21, 0.305),
      new THREE.Vector2(0.115, 0.36),
      new THREE.Vector2(0.155, 0.40),
      new THREE.Vector2(0.105, 0.44),
      new THREE.Vector2(0.125, 0.49),
      new THREE.Vector2(0.075, 0.56),
      new THREE.Vector2(0.042, 0.65),
      new THREE.Vector2(0.014, 0.80),
      new THREE.Vector2(0.002, 0.86),
    ],
    22,
  );
  kalashFinialGeo.computeVertexNormals();

  // Mini finial for Urushringa corner spirelets
  const urushringaKalashGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.072, 0.0),
      new THREE.Vector2(0.085, 0.05),
      new THREE.Vector2(0.042, 0.095),
      new THREE.Vector2(0.052, 0.125),
      new THREE.Vector2(0.018, 0.21),
      new THREE.Vector2(0.002, 0.24),
    ],
    14,
  );
  urushringaKalashGeo.computeVertexNormals();

  // Flattened stone Amalaka core cushion
  const amalakaCoreGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.02, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.58, 0.07),
      new THREE.Vector2(0.61, 0.17),
      new THREE.Vector2(0.58, 0.27),
      new THREE.Vector2(0.46, 0.34),
      new THREE.Vector2(0.02, 0.34),
    ],
    20,
  );
  amalakaCoreGeo.computeVertexNormals();

  // Khapuri bell cap crowning the Amalaka
  const khapuriCapGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.02, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.39, 0.05),
      new THREE.Vector2(0.31, 0.12),
      new THREE.Vector2(0.24, 0.16),
      new THREE.Vector2(0.02, 0.16),
    ],
    18,
  );
  khapuriCapGeo.computeVertexNormals();

  // Chaitya-Gavaksha (Kudu horseshoe dormer motif) outer stone arch relief
  const gavShape = new THREE.Shape();
  gavShape.moveTo(-0.088, 0);
  gavShape.lineTo(-0.088, 0.036);
  gavShape.quadraticCurveTo(-0.098, 0.118, 0, 0.172);
  gavShape.quadraticCurveTo(0.098, 0.118, 0.088, 0.036);
  gavShape.lineTo(0.088, 0);
  gavShape.closePath();
  const gavakshaArchGeo = new THREE.ExtrudeGeometry(gavShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  gavakshaArchGeo.translate(0, 0, -0.017);
  gavakshaArchGeo.computeVertexNormals();

  // Deeply undercut dark inner niche inside Gavaksha arch
  const gavInnerShape = new THREE.Shape();
  gavInnerShape.moveTo(-0.052, 0.012);
  gavInnerShape.lineTo(-0.052, 0.036);
  gavInnerShape.quadraticCurveTo(-0.058, 0.088, 0, 0.125);
  gavInnerShape.quadraticCurveTo(0.058, 0.088, 0.052, 0.036);
  gavInnerShape.lineTo(0.052, 0.012);
  gavInnerShape.closePath();
  const gavakshaInnerGeo = new THREE.ExtrudeGeometry(gavInnerShape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 8,
  });
  gavakshaInnerGeo.translate(0, 0, -0.009);
  gavakshaInnerGeo.computeVertexNormals();

  // Chepu (Kirtimukha) guardian crest shield at Torana apex
  const chepuShape = new THREE.Shape();
  chepuShape.moveTo(0, 0);
  chepuShape.quadraticCurveTo(0.105, 0.025, 0.125, 0.105);
  chepuShape.quadraticCurveTo(0.068, 0.155, 0, 0.21);
  chepuShape.quadraticCurveTo(-0.068, 0.155, -0.125, 0.105);
  chepuShape.quadraticCurveTo(-0.105, 0.025, 0, 0);
  const chepuMaskGeo = new THREE.ExtrudeGeometry(chepuShape, {
    depth: 0.030,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  chepuMaskGeo.translate(0, 0, -0.015);
  chepuMaskGeo.computeVertexNormals();

  const amalakaRibGeo = new THREE.SphereGeometry(0.092, 10, 8);
  amalakaRibGeo.scale(0.65, 1.68, 1.05);
  const bhumiAmalakaGeo = new THREE.CylinderGeometry(0.125, 0.138, 0.078, 12);

  // Semicircular wooden tympanum backing inside Torana arch
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-0.32, 0);
  tympShape.absarc(0, 0, 0.32, Math.PI, 0, true);
  tympShape.closePath();
  const tympanumBackGeo = new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.024,
    bevelEnabled: false,
    curveSegments: 16,
  });
  tympanumBackGeo.translate(0, 0, -0.012);
  tympanumBackGeo.computeVertexNormals();

  // Carved pointed lotus petal leaf (shared across Padma bollards, Khapuri collar & medallions)
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.038, 0.022, 0.032, 0.058);
  petalShape.quadraticCurveTo(0.012, 0.088, 0, 0.102);
  petalShape.quadraticCurveTo(-0.012, 0.088, -0.032, 0.058);
  petalShape.quadraticCurveTo(-0.038, 0.022, 0, 0);
  const lotusPetalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 6,
  });
  lotusPetalGeo.translate(0, 0, -0.008);
  lotusPetalGeo.computeVertexNormals();

  // Seated Nepali Simha Lion muscular torso & haunches lathe profile
  const lionTorsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.008, 0.0),
      new THREE.Vector2(0.076, 0.0),
      new THREE.Vector2(0.088, 0.04),
      new THREE.Vector2(0.072, 0.10),
      new THREE.Vector2(0.082, 0.16),
      new THREE.Vector2(0.068, 0.21),
      new THREE.Vector2(0.01, 0.22),
    ],
    14,
  );
  lionTorsoGeo.computeVertexNormals();

  // Draped Dvarapala doorway guardian robe & torso lathe profile
  const dvarapalaBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.008, 0.0),
      new THREE.Vector2(0.054, 0.0),
      new THREE.Vector2(0.052, 0.06),
      new THREE.Vector2(0.042, 0.12),
      new THREE.Vector2(0.034, 0.16),
      new THREE.Vector2(0.050, 0.21),
      new THREE.Vector2(0.046, 0.25),
      new THREE.Vector2(0.022, 0.27),
      new THREE.Vector2(0.005, 0.27),
    ],
    12,
  );
  dvarapalaBodyGeo.computeVertexNormals();

  cachedGeos = {
    ghataCapitalGeo,
    kalashFinialGeo,
    amalakaCoreGeo,
    khapuriCapGeo,
    gavakshaArchGeo,
    gavakshaInnerGeo,
    chepuMaskGeo,
    amalakaRibGeo,
    bhumiAmalakaGeo,
    urushringaKalashGeo,
    tympanumBackGeo,
    lotusPetalGeo,
    lionTorsoGeo,
    dvarapalaBodyGeo,
  };
  return cachedGeos;
}

/**
 * Multi-part carved stone Nepali Simha guardian lion seated cleanly atop a stepped pedestal.
 */
function buildSimhaLion(
  carvedMat: THREE.Material,
  graniteMat: THREE.Material,
  basaltMat: THREE.Material,
  geos: SharedShikharaGeometries,
): THREE.Group {
  const lion = new THREE.Group();
  lion.name = 'SimhaGuardianLion';

  // Carved lotus cushion pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.038, 0.24), basaltMat);
  pad.position.set(0, 0.019, 0);
  lion.add(pad);

  // Seated haunches + arched chest torso
  const body = new THREE.Mesh(geos.lionTorsoGeo, carvedMat);
  body.position.set(0, 0.038, -0.02);
  body.rotation.x = 0.26; // proud upright chest lean forward
  body.castShadow = true;
  lion.add(body);

  // Carved thigh haunches on left/right
  for (const lx of [-0.058, 0.058]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), carvedMat);
    haunch.scale.set(0.75, 1.0, 1.25);
    haunch.position.set(lx, 0.075, -0.045);
    lion.add(haunch);
  }

  // Two muscular forelegs + clawed stone paws resting on pedestal front
  for (const lx of [-0.044, 0.044]) {
    const foreleg = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.017, 0.14, 8), carvedMat);
    foreleg.position.set(lx, 0.105, 0.058);
    foreleg.rotation.x = -0.14;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.052), graniteMat);
    paw.position.set(lx, 0.048, 0.078);
    lion.add(foreleg, paw);
  }

  // Sculpted mane ruff collar (10 teardrop carved stone locks surrounding head)
  const maneCenterY = 0.245;
  const maneCenterZ = 0.038;
  for (let m = 0; m < 10; m++) {
    const ma = (m / 10) * Math.PI * 2;
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.062, 6), graniteMat);
    lock.position.set(
      Math.cos(ma) * 0.056,
      maneCenterY + Math.sin(ma) * 0.052,
      maneCenterZ - 0.01,
    );
    lock.rotation.z = ma - Math.PI * 0.5;
    lion.add(lock);
  }

  // Head cranium, broad muzzle, brow ridge, nose, lower jaw, ears & obsidian eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), carvedMat);
  head.position.set(0, maneCenterY + 0.01, maneCenterZ + 0.012);
  head.castShadow = true;
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.038, 0.048), carvedMat);
  muzzle.position.set(0, maneCenterY - 0.005, maneCenterZ + 0.058);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.016, 0.042), graniteMat);
  lowerJaw.position.set(0, maneCenterY - 0.026, maneCenterZ + 0.054);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), basaltMat);
  nose.position.set(0, maneCenterY + 0.010, maneCenterZ + 0.082);
  lion.add(head, muzzle, lowerJaw, nose);

  for (const ex of [-0.034, 0.034]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.032, 6), carvedMat);
    ear.position.set(ex, maneCenterY + 0.058, maneCenterZ + 0.004);
    ear.rotation.z = ex < 0 ? 0.35 : -0.35;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), basaltMat);
    eye.position.set(ex * 0.68, maneCenterY + 0.024, maneCenterZ + 0.058);
    lion.add(ear, eye);
  }

  // Curled tail arching up the back
  const tail = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.011, 6, 12, Math.PI * 1.15),
    carvedMat,
  );
  tail.rotation.y = Math.PI * 0.5;
  tail.position.set(0, 0.11, -0.095);
  lion.add(tail);

  return lion;
}

/**
 * Multi-part carved stone Dvarapala guardian figure standing cleanly on a lotus pedestal.
 */
function buildDvarapalaGuardian(
  sideSign: number,
  carvedMat: THREE.Material,
  graniteMat: THREE.Material,
  basaltMat: THREE.Material,
  bronzeMat: THREE.Material,
  geos: SharedShikharaGeometries,
): THREE.Group {
  const fig = new THREE.Group();
  fig.name = 'DvarapalaGuardian';

  // Carved lotus plinth resting flush on threshold (y = 0..0.036)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.036, 0.095), basaltMat);
  plinth.position.y = 0.018;
  const lotusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.018, 10), graniteMat);
  lotusRing.position.y = 0.045;
  fig.add(plinth, lotusRing);

  // Draped dhoti & sculpted torso
  const body = new THREE.Mesh(geos.dvarapalaBodyGeo, carvedMat);
  body.position.y = 0.054;
  body.castShadow = true;
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 6, 12), bronzeMat);
  sash.rotation.x = Math.PI * 0.5;
  sash.position.y = 0.20;
  fig.add(body, sash);

  // Sculpted arms (inner arm in Abhaya blessing gesture, outer arm holding vertical mace/trident staff)
  const innerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.11, 8), carvedMat);
  innerArm.position.set(-sideSign * 0.048, 0.23, 0.015);
  innerArm.rotation.z = sideSign * 0.32;
  const outerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.11, 8), carvedMat);
  outerArm.position.set(sideSign * 0.050, 0.22, 0.012);
  outerArm.rotation.z = -sideSign * 0.24;

  // Vertical stone/bronze Gada mace staff anchored cleanly on plinth
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.28, 8), bronzeMat);
  staff.position.set(sideSign * 0.058, 0.175, 0.022);
  const maceHead = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), graniteMat);
  maceHead.position.set(sideSign * 0.058, 0.325, 0.022);
  fig.add(innerArm, outerArm, staff, maceHead);

  // Head + Mukuta crown + Prabhamandala carved halo disc
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), carvedMat);
  head.position.set(0, 0.345, 0.004);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.056, 8), graniteMat);
  crown.position.set(0, 0.388, 0.002);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 6, 14), graniteMat);
  halo.position.set(0, 0.355, -0.022);
  fig.add(head, crown, halo);

  return fig;
}

/**
 * Multi-part carved 8-petal Padma Lotus Finial Corner Bollard (zero clipping against Khura!).
 */
function buildCornerLotusBollard(
  carvedMat: THREE.Material,
  graniteMat: THREE.Material,
  basaltMat: THREE.Material,
  geos: SharedShikharaGeometries,
): THREE.Group {
  const bollard = new THREE.Group();
  bollard.name = 'CornerLotusBollard';

  const sqPad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.034, 0.22), basaltMat);
  sqPad.position.y = 0.017;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.028, 12), graniteMat);
  collar.position.y = 0.048;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), carvedMat);
  dome.position.y = 0.058;
  const bud = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.065, 8), graniteMat);
  bud.position.y = 0.145;
  bollard.add(sqPad, collar, dome, bud);

  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(geos.lotusPetalGeo, carvedMat);
    petal.position.set(Math.cos(pa) * 0.064, 0.052, Math.sin(pa) * 0.064);
    petal.rotation.y = -pa + Math.PI * 0.5;
    petal.rotation.x = 0.48;
    petal.scale.setScalar(0.65);
    bollard.add(petal);
  }

  return bollard;
}

/**
 * Multi-part diagonal stone Makara rainspout gargoyle (Pranali).
 */
function buildCornerMakaraSpout(
  carvedMat: THREE.Material,
  graniteMat: THREE.Material,
  basaltMat: THREE.Material,
): THREE.Group {
  const spout = new THREE.Group();
  spout.name = 'CornerMakaraSpout';

  const channel = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.085, 0.32), graniteMat);
  channel.position.set(0, 0, 0.14);
  const snoutHead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), carvedMat);
  snoutHead.scale.set(0.95, 0.85, 1.35);
  snoutHead.position.set(0, 0.015, 0.29);
  const curledTrunk = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.018, 8, 12, Math.PI * 1.25), carvedMat);
  curledTrunk.rotation.y = Math.PI * 0.5;
  curledTrunk.position.set(0, 0.045, 0.37);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.025, 0.095), basaltMat);
  lowerJaw.position.set(0, -0.032, 0.31);
  spout.add(channel, snoutHead, curledTrunk, lowerJaw);

  for (const ex of [-0.062, 0.062]) {
    const earFin = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.062, 6), graniteMat);
    earFin.rotation.z = ex < 0 ? 1.15 : -1.15;
    earFin.position.set(ex, 0.045, 0.25);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), basaltMat);
    eye.position.set(ex * 0.85, 0.038, 0.31);
    spout.add(earFin, eye);
  }

  return spout;
}

/**
 * Builds an authentic, museum-grade Nepali Pancharatha Stone Shikhara Shrine:
 * - Multi-stepped Adhishthana plinth (Upapitha, Khura, Kumbha, Kalasha, Kapota) + 4 non-clipping 8-petal Corner Lotus Bollards
 * - Ceremonial Sopan front stairway with Hastihasta cheek walls & 2 sculpted anatomical Nepali Simha guardian lions
 * - Pancharatha Jangha sanctum with fluted octagonal Karna corner pillars, lotus collars, Ghata-pallava bell capitals & Bandhana frieze
 * - 4 cardinal tri-shakha portals with sculpted Dvarapala doorway guardians seated on lotus plinths, paneled Sal-wood doors, brass studs & knockers
 * - Cast-gold Nepali Chepu Torana arches with flanking dragon volutes, recessed deity medallion tympanum, and triple-flame crest
 * - Bracketed Varandika cornice with 20 dentils & 4 diagonal multi-part Makara rainspout gargoyles + 4 corner Urushringa spirelets
 * - Concentric 8-tier curvilinear Shikhara spire in monolithic carved sandstone with recessed Bhadra Gavaksha arches & Bhumi-Amalakas
 * - 20-ribbed melon-wheel stone Amalaka, 12-petal lotus collar & sculpted cast-gold Kalash spire finial
 */
export function buildDetailedShikharaShrine(mats: PashupatinathPbrMaterials): THREE.Group {
  const shikhara = new THREE.Group();
  shikhara.name = 'PashupatiStoneShikhara';

  const sMats = getShikharaMaterials(mats);
  const geos = getSharedShikharaGeometries();

  const wallMat = sMats.ashlarSandstone;
  const carvedMat = sMats.carvedSandstone;
  const graniteMat = sMats.graniteMolding;
  const basaltMat = mats.gateBasaltShaftMat;
  const woodMat = mats.carvedSalWoodMat;
  const darkWoodMat = mats.gateDarkWoodMat;
  const bronzeMat = mats.agedBronzeMat;
  const goldMat = sMats.castGold;

  // =========================================================================
  // 1. MULTI-TIERED ADHISHTHANA PLINTH, CORNER LOTUS BOLLARDS & SOPAN STAIRS (y = 0..0.64)
  // =========================================================================
  const plinthSpecs: Array<{ w: number; h: number; y: number; mat: THREE.Material }> = [
    { w: 4.24, h: 0.16, y: 0.08, mat: graniteMat }, // Upapitha Y: 0.00..0.16 (±2.12)
    { w: 3.68, h: 0.14, y: 0.23, mat: basaltMat },  // Khura    Y: 0.16..0.30 (±1.84)
    { w: 3.40, h: 0.14, y: 0.37, mat: carvedMat },  // Kumbha   Y: 0.30..0.44 (±1.70)
    { w: 3.16, h: 0.10, y: 0.49, mat: graniteMat }, // Kalasha  Y: 0.44..0.54 (±1.58)
    { w: 2.98, h: 0.10, y: 0.59, mat: basaltMat },  // Kapota   Y: 0.54..0.64 (±1.49)
  ];
  for (const tier of plinthSpecs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.w), tier.mat);
    m.position.y = tier.y;
    m.castShadow = true;
    m.receiveShadow = true;
    shikhara.add(m);
  }

  // 4 Sculpted 8-petal Padma Lotus Corner Bollards seated cleanly on Upapitha corner ledge (ZERO Khura clipping!)
  for (const cx of [-1.985, 1.985]) {
    for (const cz of [-1.985, 1.985]) {
      const bollard = buildCornerLotusBollard(carvedMat, graniteMat, basaltMat, geos);
      bollard.position.set(cx, 0.16, cz);
      shikhara.add(bollard);
    }
  }

  // Front Ceremonial Stone Entrance Steps (+Z facade) with Hastihasta balustrades & sculpted Simha Lions
  const stepSpecs: Array<{ w: number; h: number; d: number; y: number; z: number; mat: THREE.Material }> = [
    { w: 1.44, h: 0.15, d: 0.26, y: 0.075, z: 2.19, mat: graniteMat }, // Z: 2.06..2.32
    { w: 1.32, h: 0.16, d: 0.24, y: 0.24, z: 1.99, mat: carvedMat },   // Z: 1.87..2.11
    { w: 1.22, h: 0.16, d: 0.24, y: 0.40, z: 1.79, mat: graniteMat },  // Z: 1.67..1.91
  ];
  for (const st of stepSpecs) {
    const sm = new THREE.Mesh(new THREE.BoxGeometry(st.w, st.h, st.d), st.mat);
    sm.position.set(0, st.y, st.z);
    sm.receiveShadow = true;
    shikhara.add(sm);
  }
  for (const sx of [-0.80, 0.80]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.43, 0.46), graniteMat);
    cheek.position.set(sx, 0.215, 2.00);
    cheek.castShadow = true;
    const lion = buildSimhaLion(carvedMat, graniteMat, basaltMat, geos);
    lion.position.set(sx, 0.43, 2.02);
    shikhara.add(cheek, lion);
  }

  // =========================================================================
  // 2. PANCHARATHA JANGHA SANCTUM CUBE & FLUTED KARNA PILLARS (y = 0.64..2.86)
  // =========================================================================
  const sanctumCore = new THREE.Mesh(new THREE.BoxGeometry(2.46, 2.22, 2.46), wallMat);
  sanctumCore.position.y = 1.75; // 0.64..2.86
  sanctumCore.castShadow = true;
  sanctumCore.receiveShadow = true;

  const dadoBelt = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.12, 2.54), graniteMat);
  dadoBelt.position.y = 0.70; // 0.64..0.76
  const friezeBelt = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.14, 2.56), graniteMat);
  friezeBelt.position.y = 2.75; // 2.68..2.82
  shikhara.add(sanctumCore, dadoBelt, friezeBelt);

  // 4 Carved Corner Karna Pillars: stepped basalt bases, fluted shafts, lotus rings & Ghata-pallava bell capitals
  for (const cx of [-1.14, 1.14]) {
    for (const cz of [-1.14, 1.14]) {
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.36), basaltMat);
      pBase.position.set(cx, 0.715, cz); // 0.64..0.79
      const pLower = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.175, 0.90, 8), graniteMat);
      pLower.rotation.y = Math.PI * 0.125;
      pLower.position.set(cx, 1.24, cz); // 0.79..1.69
      pLower.castShadow = true;
      const pRing = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.10, 0.33), basaltMat);
      pRing.position.set(cx, 1.74, cz); // 1.69..1.79
      const pUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.155, 0.72, 8), graniteMat);
      pUpper.rotation.y = Math.PI * 0.125;
      pUpper.position.set(cx, 2.15, cz); // 1.79..2.51
      pUpper.castShadow = true;
      const pCapital = new THREE.Mesh(geos.ghataCapitalGeo, carvedMat);
      pCapital.position.set(cx, 2.51, cz); // 2.51..2.67
      const pAbacus = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.38), graniteMat);
      pAbacus.position.set(cx, 2.74, cz); // 2.67..2.81
      shikhara.add(pBase, pLower, pRing, pUpper, pCapital, pAbacus);
    }
  }

  // 4 Ornate Cardinal Bhadra Sanctum Portals (Dvarapalas seated flush on threshold, Torana cleanly above pediment)
  for (let dir = 0; dir < 4; dir++) {
    const portal = new THREE.Group();
    portal.rotation.y = dir * Math.PI * 0.5;

    // Flanking Pratiratha stepped wall pilasters with carved multi-petal lotus medallions
    for (const px of [-0.77, 0.77]) {
      const prati = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.90, 0.08), carvedMat);
      prati.position.set(px, 1.72, 1.25); // Y: 0.77..2.67, Z: 1.21..1.29
      const pratiBand = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.10), graniteMat);
      pratiBand.position.set(px, 1.74, 1.255);
      const pratiCap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.07, 0.11), graniteMat);
      pratiCap.position.set(px, 2.62, 1.26);

      // 8-petal carved lotus medallion
      const rosetteBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 12), graniteMat);
      rosetteBase.rotation.x = Math.PI * 0.5;
      rosetteBase.position.set(px, 1.46, 1.295);
      const rosetteStud = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), bronzeMat);
      rosetteStud.position.set(px, 1.46, 1.312);
      for (let rp = 0; rp < 8; rp++) {
        const ra = (rp / 8) * Math.PI * 2;
        const pet = new THREE.Mesh(geos.lotusPetalGeo, carvedMat);
        pet.scale.setScalar(0.42);
        pet.position.set(px + Math.cos(ra) * 0.024, 1.46 + Math.sin(ra) * 0.024, 1.308);
        pet.rotation.z = ra - Math.PI * 0.5;
        portal.add(pet);
      }
      portal.add(prati, pratiBand, pratiCap, rosetteBase, rosetteStud);
    }

    // Deep carved stone threshold (Udumbara, Y: 0.64..0.72, Z: 1.18..1.45)
    const threshold = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.08, 0.27), basaltMat);
    threshold.position.set(0, 0.68, 1.315);
    portal.add(threshold);

    // Tri-Shakha stepped doorway jambs + multi-part carved Dvarapala Temple Guardians on threshold!
    for (const sideSign of [-1, 1] as const) {
      const jx = sideSign * 0.52;
      const outerJamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.30, 0.14), graniteMat);
      outerJamb.position.set(jx, 1.37, 1.275); // Z: 1.205..1.345
      const innerJamb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.28, 0.11), carvedMat);
      innerJamb.position.set(jx * 0.80, 1.36, 1.27);
      const dvarapala = buildDvarapalaGuardian(sideSign, carvedMat, graniteMat, basaltMat, bronzeMat, geos);
      dvarapala.position.set(sideSign * 0.525, 0.72, 1.392);
      portal.add(outerJamb, innerJamb, dvarapala);
    }

    // Deeply recessed twin Sal-wood temple doors with carved panels, brass bosses & bronze knockers
    const doorBacking = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.28, 0.03), darkWoodMat);
    doorBacking.position.set(0, 1.36, 1.245);
    const centerStile = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.26, 0.045), woodMat);
    centerStile.position.set(0, 1.36, 1.268);
    portal.add(doorBacking, centerStile);

    for (const lx of [-0.19, 0.19]) {
      for (const py of [0.95, 1.36, 1.77]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.025), woodMat);
        panel.position.set(lx, py, 1.262);
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), goldMat);
        stud.position.set(lx, py, 1.278);
        portal.add(panel, stud);
      }
      const knockerPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.014, 8), bronzeMat);
      knockerPlate.rotation.x = Math.PI * 0.5;
      knockerPlate.position.set(lx, 1.18, 1.276);
      const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 14), bronzeMat);
      knocker.position.set(lx, 1.15, 1.284);
      portal.add(knockerPlate, knocker);
    }

    // Carved stone Lintel (Y: 2.02..2.14) + projecting Kapota Pediment Hood (Y: 2.14..2.21)
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 0.18), graniteMat);
    lintel.position.set(0, 2.08, 1.29);
    const keystoneBoss = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), carvedMat);
    keystoneBoss.position.set(0, 2.08, 1.385);
    const pediment = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.07, 0.24), basaltMat);
    pediment.position.set(0, 2.175, 1.31);
    portal.add(lintel, keystoneBoss, pediment);

    // Sculpted Cast-Gold Nepali Torana Arch cleanly seated ON TOP of pediment (Y: 2.21..2.80)
    const outerArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.41, 0.036, 10, 22, Math.PI),
      goldMat,
    );
    outerArch.position.set(0, 2.21, 1.32);
    const innerArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.022, 8, 18, Math.PI),
      bronzeMat,
    );
    innerArch.position.set(0, 2.21, 1.32);
    const tympanumBack = new THREE.Mesh(geos.tympanumBackGeo, darkWoodMat);
    tympanumBack.position.set(0, 2.21, 1.305);

    // Central carved gilt deity-crest medallion inside Torana tympanum
    const tympMandala = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.018, 12), bronzeMat);
    tympMandala.rotation.x = Math.PI * 0.5;
    tympMandala.position.set(0, 2.34, 1.318);
    const tympJewel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), goldMat);
    tympJewel.position.set(0, 2.34, 1.328);

    const chepuApex = new THREE.Mesh(geos.chepuMaskGeo, goldMat);
    chepuApex.position.set(0, 2.57, 1.345);
    const chepuHornL = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.058, 6), bronzeMat);
    chepuHornL.position.set(-0.075, 2.72, 1.352);
    chepuHornL.rotation.z = 0.55;
    const chepuHornR = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.058, 6), bronzeMat);
    chepuHornR.position.set(0.075, 2.72, 1.352);
    chepuHornR.rotation.z = -0.55;
    const apexFinial = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 8), goldMat);
    apexFinial.position.set(0, 2.79, 1.345);

    for (let b = 1; b <= 7; b++) {
      const ba = (b / 8) * Math.PI;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), goldMat);
      bead.position.set(Math.cos(ba) * 0.448, 2.21 + Math.sin(ba) * 0.448, 1.325);
      portal.add(bead);
    }
    for (const vx of [-0.43, 0.43]) {
      const volute = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.017, 8, 12), bronzeMat);
      volute.position.set(vx, 2.255, 1.325);
      const makaraTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 6), goldMat);
      makaraTip.position.set(vx * 1.15, 2.255, 1.325);
      makaraTip.rotation.z = vx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      portal.add(volute, makaraTip);
    }
    portal.add(outerArch, innerArch, tympanumBack, tympMandala, tympJewel, chepuApex, chepuHornL, chepuHornR, apexFinial);

    // Front doorway threshold brass Sukunda/Diyo offering lamp (dir === 0 -> +Z courtyard side)
    if (dir === 0) {
      const diyoStand = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.058, 0.032, 10), bronzeMat);
      diyoStand.position.set(0, 0.736, 1.375);
      const diyoCup = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.036, 0.028, 12), goldMat);
      diyoCup.position.set(0, 0.766, 1.375);
      portal.add(diyoStand, diyoCup);
    }

    shikhara.add(portal);
  }

  // =========================================================================
  // 3. VARANDIKA BRACKET CORNICE, 20 DENTILS & 4 MAKARA RAIN SPOUTS (y = 2.86..3.20)
  // =========================================================================
  const corniceNeck = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.10, 2.74), basaltMat);
  corniceNeck.position.y = 2.91; // 2.86..2.96
  const corniceEave = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.14, 3.06), graniteMat);
  corniceEave.position.y = 3.03; // 2.96..3.10
  corniceEave.castShadow = true;
  const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.10, 2.78), carvedMat);
  corniceCap.position.y = 3.15; // 3.10..3.20
  shikhara.add(corniceNeck, corniceEave, corniceCap);

  // 20 Carved stone modillion dentil brackets supporting the projecting Kapota eaves
  for (let side = 0; side < 4; side++) {
    const dentilRow = new THREE.Group();
    dentilRow.rotation.y = side * Math.PI * 0.5;
    for (const dx of [-0.90, -0.45, 0, 0.45, 0.90]) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.16), carvedMat);
      dentil.position.set(dx, 2.91, 1.43);
      dentilRow.add(dentil);
    }
    shikhara.add(dentilRow);
  }

  // 4 Diagonal Carved Stone Makara Gargoyle Rainspouts (Pranali) projecting cleanly from cornice corners
  for (const cx of [-1, 1] as const) {
    for (const cz of [-1, 1] as const) {
      const spout = buildCornerMakaraSpout(carvedMat, graniteMat, basaltMat);
      spout.position.set(cx * 1.38, 3.02, cz * 1.38);
      spout.rotation.y = Math.atan2(cx, cz);
      shikhara.add(spout);
    }
  }

  // =========================================================================
  // 4. 4 CORNER MINIATURE URUSHRINGA SPIRELETS (y = 3.20..4.52)
  // =========================================================================
  for (const ux of [-1.06, 1.06]) {
    for (const uz of [-1.06, 1.06]) {
      const uru = new THREE.Group();
      uru.position.set(ux, 3.20, uz);

      const uBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), graniteMat);
      uBase.position.y = 0.07;
      for (let t = 0; t < 4; t++) {
        const w = 0.42 - t * 0.065;
        const wTop = w - 0.045;
        const segGeo = new THREE.CylinderGeometry(wTop * Math.SQRT1_2, w * Math.SQRT1_2, 0.19, 4);
        segGeo.rotateY(Math.PI * 0.25);
        const seg = new THREE.Mesh(segGeo, carvedMat);
        seg.position.y = 0.235 + t * 0.20;
        seg.castShadow = true;

        const bandGeo = new THREE.CylinderGeometry(
          (wTop + 0.028) * Math.SQRT1_2,
          (wTop + 0.036) * Math.SQRT1_2,
          0.045,
          4,
        );
        bandGeo.rotateY(Math.PI * 0.25);
        const band = new THREE.Mesh(bandGeo, graniteMat);
        band.position.y = 0.335 + t * 0.20;
        uru.add(seg, band);
      }
      const uAmalaka = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12), graniteMat);
      uAmalaka.position.y = 1.00;
      const uKalash = new THREE.Mesh(geos.urushringaKalashGeo, goldMat);
      uKalash.position.y = 1.045;
      uru.add(uBase, uAmalaka, uKalash);
      shikhara.add(uru);
    }
  }

  // =========================================================================
  // 5. CONCENTRIC CURVILINEAR PANCHARATHA STONE SHIKHARA SPIRE (y = 3.20..6.36)
  // =========================================================================
  const tiers = 8;
  const spireBaseY = 3.20;
  const tierH = 0.395;
  const rBottom = 2.40;
  const rEnd = 0.98;

  const curveWidth = (u: number): number =>
    rBottom - (rBottom - rEnd) * Math.pow(Math.max(0, Math.min(1, u)), 1.28);

  for (let i = 0; i < tiers; i++) {
    const u0 = i / tiers;
    const u1 = (i + 0.78) / tiers;
    const uTop = (i + 1) / tiers;
    const w0 = curveWidth(u0);
    const w1 = curveWidth(u1);
    const wBhumi = curveWidth(uTop) + 0.10;
    const y0 = spireBaseY + i * tierH;

    const courseGeo = new THREE.CylinderGeometry(w1 * Math.SQRT1_2, w0 * Math.SQRT1_2, tierH * 0.78, 4);
    courseGeo.rotateY(Math.PI * 0.25);
    const courseMesh = new THREE.Mesh(courseGeo, carvedMat);
    courseMesh.position.y = y0 + tierH * 0.39;
    courseMesh.castShadow = true;
    courseMesh.receiveShadow = true;

    const bhumiGeo = new THREE.CylinderGeometry(
      (wBhumi - 0.03) * Math.SQRT1_2,
      wBhumi * Math.SQRT1_2,
      tierH * 0.22,
      4,
    );
    bhumiGeo.rotateY(Math.PI * 0.25);
    const bhumiMesh = new THREE.Mesh(bhumiGeo, graniteMat);
    bhumiMesh.position.y = y0 + tierH * 0.89;
    bhumiMesh.castShadow = true;
    shikhara.add(courseMesh, bhumiMesh);

    const wMid = (w0 + w1) * 0.5;
    const spineW = 0.44 * (wMid / rBottom);
    const spineDepth = 0.14;
    const pratiW = 0.20 * (wMid / rBottom);
    const pratiOff = 0.42 * (wMid / rBottom);
    const tiltSlope = Math.atan2((w0 - w1) * 0.5, tierH * 0.78);

    for (let dir = 0; dir < 4; dir++) {
      const faceGroup = new THREE.Group();
      faceGroup.rotation.y = dir * Math.PI * 0.5;

      const bhadra = new THREE.Mesh(
        new THREE.BoxGeometry(spineW, tierH * 0.92, spineDepth),
        carvedMat,
      );
      bhadra.position.set(0, y0 + tierH * 0.46, wMid * 0.5 + 0.015);
      bhadra.rotation.x = -tiltSlope;

      for (const sx of [-pratiOff, pratiOff]) {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(pratiW, tierH * 0.86, 0.08),
          graniteMat,
        );
        rib.position.set(sx, y0 + tierH * 0.44, wMid * 0.5 + 0.005);
        rib.rotation.x = -tiltSlope;
        faceGroup.add(rib);
      }

      // Carved horseshoe Gavaksha arch with deeply recessed dark blind-window backing & central boss
      const gs = 0.58 + 0.42 * (wMid / rBottom);
      const gavZ = wMid * 0.5 + spineDepth * 0.5 + 0.016;
      const gavY = y0 + tierH * 0.25;

      const gav = new THREE.Mesh(geos.gavakshaArchGeo, graniteMat);
      gav.scale.set(gs, gs, gs);
      gav.position.set(0, gavY, gavZ);
      gav.rotation.x = -tiltSlope;

      const gavInner = new THREE.Mesh(geos.gavakshaInnerGeo, basaltMat);
      gavInner.scale.set(gs, gs, gs);
      gavInner.position.set(0, gavY, gavZ + 0.012 * gs);
      gavInner.rotation.x = -tiltSlope;

      const gavBoss = new THREE.Mesh(new THREE.SphereGeometry(0.022 * gs, 6, 6), carvedMat);
      gavBoss.position.set(0, gavY + 0.062 * gs, gavZ + 0.018 * gs);

      faceGroup.add(bhadra, gav, gavInner, gavBoss);
      shikhara.add(faceGroup);
    }

    // Fluted stone Bhumi-Amalaka corner cushion discs on alternating Bhumi levels (i = 1, 3, 5, 7)
    if (i % 2 === 1) {
      const cornerRad = wBhumi * 0.48;
      const bScale = 0.65 + 0.35 * (wMid / rBottom);
      for (const cx of [-1, 1]) {
        for (const cz of [-1, 1]) {
          const bAm = new THREE.Mesh(geos.bhumiAmalakaGeo, basaltMat);
          bAm.scale.setScalar(bScale);
          bAm.position.set(cx * cornerRad, y0 + tierH * 0.89, cz * cornerRad);
          shikhara.add(bAm);
        }
      }
    }
  }

  // =========================================================================
  // 6. BEKI NECK, 20-RIBBED STONE AMALAKA, KHAPURI & GOLD KALASH MASTAKA (y = 6.36..7.98)
  // =========================================================================
  const neckY = spireBaseY + tiers * tierH; // 6.36
  const bekiNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.20, 16), basaltMat);
  bekiNeck.position.y = neckY + 0.10; // 6.36..6.56
  shikhara.add(bekiNeck);

  for (const ax of [-0.34, 0.34]) {
    for (const az of [-0.34, 0.34]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), carvedMat);
      bracket.position.set(ax, neckY + 0.10, az);
      shikhara.add(bracket);
    }
  }

  // 20-Ribbed Stone Amalaka Melon-Wheel (y = 6.56..6.90)
  const amalakaY = neckY + 0.20;
  const amalakaCore = new THREE.Mesh(geos.amalakaCoreGeo, graniteMat);
  amalakaCore.position.y = amalakaY;
  amalakaCore.castShadow = true;
  shikhara.add(amalakaCore);

  for (let r = 0; r < 20; r++) {
    const ra = (r / 20) * Math.PI * 2;
    const rib = new THREE.Mesh(geos.amalakaRibGeo, r % 2 === 0 ? carvedMat : graniteMat);
    rib.position.set(Math.cos(ra) * 0.56, amalakaY + 0.17, Math.sin(ra) * 0.56);
    rib.rotation.y = -ra + Math.PI * 0.5;
    shikhara.add(rib);
  }

  // Upper Chandrika disc, sculpted Khapuri bell cap & 12-petal Padma lotus collar beneath Kalash
  const chandrika = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.06, 18), basaltMat);
  chandrika.position.y = amalakaY + 0.37; // 6.90..6.96
  const khapuri = new THREE.Mesh(geos.khapuriCapGeo, carvedMat);
  khapuri.position.y = amalakaY + 0.40; // 6.96..7.12
  const kalashCollar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.024, 8, 18), bronzeMat);
  kalashCollar.rotation.x = Math.PI * 0.5;
  kalashCollar.position.y = amalakaY + 0.56;
  shikhara.add(chandrika, khapuri, kalashCollar);

  for (let lp = 0; lp < 12; lp++) {
    const la = (lp / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(geos.lotusPetalGeo, bronzeMat);
    petal.position.set(Math.cos(la) * 0.22, amalakaY + 0.555, Math.sin(la) * 0.22);
    petal.rotation.y = -la + Math.PI * 0.5;
    petal.rotation.x = 0.62;
    petal.scale.setScalar(0.85);
    shikhara.add(petal);
  }

  // Cast-Gold Sculpted Kalash Finial Spire (y = 7.12..7.98)
  const kalash = new THREE.Mesh(geos.kalashFinialGeo, goldMat);
  kalash.position.y = amalakaY + 0.56;
  kalash.castShadow = true;
  const kalashBelt = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.018, 8, 20), bronzeMat);
  kalashBelt.rotation.x = Math.PI * 0.5;
  kalashBelt.position.y = amalakaY + 0.76;
  shikhara.add(kalash, kalashBelt);

  return shikhara;
}
