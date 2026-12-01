import * as THREE from 'three';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import { createRealisticDiyoFireRig } from './janakiMandirCraft';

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
  cuppedLotusPetalGeo: THREE.ExtrudeGeometry;
  bollardDrumGeo: THREE.LatheGeometry;
  bollardKalashGeo: THREE.LatheGeometry;
  bollardFinialGeo: THREE.LatheGeometry;
  lionTorsoGeo: THREE.LatheGeometry;
  lionBrowGeo: THREE.TubeGeometry;
  lionWhiskerGeo: THREE.TubeGeometry;
  lionTailGeo: THREE.TubeGeometry;
  dvarapalaBodyGeo: THREE.LatheGeometry;
  dvarapalaSashGeo: THREE.ExtrudeGeometry;
  dvarapalaMukutGeo: THREE.LatheGeometry;
  dvarapalaGadaGeo: THREE.LatheGeometry;
  dvarapalaYajnopavitaGeo: THREE.TubeGeometry;
  dvarapalaGarlandGeo: THREE.TubeGeometry;
  dvarapalaArmInnerLGeo: THREE.TubeGeometry;
  dvarapalaArmInnerRGeo: THREE.TubeGeometry;
  dvarapalaArmOuterLGeo: THREE.TubeGeometry;
  dvarapalaArmOuterRGeo: THREE.TubeGeometry;
  diyoChaliceGeo: THREE.LatheGeometry;
  makaraChannelGeo: THREE.ExtrudeGeometry;
  makaraWetBedGeo: THREE.ExtrudeGeometry;
  makaraCorbelGeo: THREE.ExtrudeGeometry;
  makaraHeadGeo: THREE.LatheGeometry;
  makaraLowerJawGeo: THREE.ExtrudeGeometry;
  makaraEarFinGeo: THREE.ExtrudeGeometry;
  makaraCrestFinGeo: THREE.ExtrudeGeometry;
  makaraTrunkGeo: THREE.TubeGeometry;
  makaraTuskGeo: THREE.LatheGeometry;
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

  // Flat-backed carved lotus petal (for Pratiratha rosettes & Khapuri spire collar)
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.036, 0.032, 0.024, 0.088);
  petalShape.quadraticCurveTo(0.009, 0.112, 0, 0.122);
  petalShape.quadraticCurveTo(-0.009, 0.112, -0.024, 0.088);
  petalShape.quadraticCurveTo(-0.036, 0.032, 0, 0);
  const lotusPetalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 6,
  });
  lotusPetalGeo.translate(0, 0, -0.006);
  lotusPetalGeo.computeVertexNormals();

  // Sculpted 3D cupped lotus petal with raised midrib ridge (for Corner Bollards & Dvarapala pedestals)
  const cuppedShape = new THREE.Shape();
  cuppedShape.moveTo(0, 0);
  cuppedShape.bezierCurveTo(0.036, 0.010, 0.044, 0.048, 0.024, 0.080);
  cuppedShape.quadraticCurveTo(0.009, 0.102, 0, 0.114);
  cuppedShape.quadraticCurveTo(-0.009, 0.102, -0.024, 0.080);
  cuppedShape.bezierCurveTo(-0.044, 0.048, -0.036, 0.010, 0, 0);
  const cuppedLotusPetalGeo = new THREE.ExtrudeGeometry(cuppedShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  cuppedLotusPetalGeo.translate(0, 0, -0.006);
  {
    const pos = cuppedLotusPetalGeo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = THREE.MathUtils.clamp(y / 0.114, 0, 1);
      const midrib = Math.max(0, 1 - Math.abs(x) / 0.028) * 0.005 * Math.sin(t * Math.PI);
      const bowl = Math.sin(t * Math.PI * 0.85) * 0.009 + Math.pow(t, 2.0) * 0.007;
      pos.setZ(i, z + bowl + (z > 0 ? midrib : 0));
    }
  }
  cuppedLotusPetalGeo.computeVertexNormals();

  // Turned 24-segment corner bollard waisted drum, Poorna-Kalash urn & lotus-bud finial
  const bollardDrumGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.084, 0.0),
      new THREE.Vector2(0.084, 0.018),
      new THREE.Vector2(0.068, 0.036),
      new THREE.Vector2(0.074, 0.064),
      new THREE.Vector2(0.005, 0.064),
    ],
    24,
  );
  bollardDrumGeo.computeVertexNormals();

  const bollardKalashGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.074, 0.026),
      new THREE.Vector2(0.076, 0.048),
      new THREE.Vector2(0.060, 0.072),
      new THREE.Vector2(0.036, 0.090),
      new THREE.Vector2(0.044, 0.104),
      new THREE.Vector2(0.005, 0.104),
    ],
    24,
  );
  bollardKalashGeo.computeVertexNormals();

  const bollardFinialGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.003, 0.0),
      new THREE.Vector2(0.032, 0.0),
      new THREE.Vector2(0.020, 0.015),
      new THREE.Vector2(0.029, 0.032),
      new THREE.Vector2(0.017, 0.054),
      new THREE.Vector2(0.006, 0.074),
      new THREE.Vector2(0.001, 0.084),
    ],
    20,
  );
  bollardFinialGeo.computeVertexNormals();

  // Seated Nepali Simha Lion muscular torso & haunches lathe profile (18-segment)
  const lionTorsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.008, 0.0),
      new THREE.Vector2(0.076, 0.008),
      new THREE.Vector2(0.086, 0.042),
      new THREE.Vector2(0.068, 0.095),
      new THREE.Vector2(0.064, 0.130),
      new THREE.Vector2(0.082, 0.172),
      new THREE.Vector2(0.072, 0.210),
      new THREE.Vector2(0.042, 0.232),
      new THREE.Vector2(0.008, 0.240),
    ],
    18,
  );
  lionTorsoGeo.computeVertexNormals();

  const lionBrowGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.006, 0.016, 0.038),
      new THREE.Vector3(0.022, 0.027, 0.036),
      new THREE.Vector3(0.039, 0.023, 0.022),
    ]),
    10,
    0.0062,
    7,
    false,
  );

  const lionWhiskerGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.025, -0.018, 0.038),
      new THREE.Vector3(0.041, -0.016, 0.029),
      new THREE.Vector3(0.050, -0.026, 0.015),
      new THREE.Vector3(0.041, -0.035, 0.010),
    ]),
    12,
    0.0044,
    7,
    false,
  );

  const lionTailGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, -0.092),
      new THREE.Vector3(0.044, 0.105, -0.112),
      new THREE.Vector3(0.028, 0.175, -0.082),
      new THREE.Vector3(0.006, 0.205, -0.058),
    ]),
    14,
    0.0095,
    8,
    false,
  );

  // Draped Dvarapala doorway guardian robe & muscular torso lathe profile
  const dvarapalaBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.008, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.050, 0.045),
      new THREE.Vector2(0.044, 0.095),
      new THREE.Vector2(0.033, 0.135),
      new THREE.Vector2(0.031, 0.158),
      new THREE.Vector2(0.048, 0.202),
      new THREE.Vector2(0.052, 0.228),
      new THREE.Vector2(0.038, 0.246),
      new THREE.Vector2(0.018, 0.258),
      new THREE.Vector2(0.005, 0.264),
    ],
    18,
  );
  dvarapalaBodyGeo.computeVertexNormals();

  // Central pleated dhoti sash apron draped between legs
  const dvSashShape = new THREE.Shape();
  dvSashShape.moveTo(-0.020, 0);
  dvSashShape.lineTo(0.020, 0);
  dvSashShape.lineTo(0.027, -0.088);
  dvSashShape.quadraticCurveTo(0, -0.104, -0.027, -0.088);
  dvSashShape.closePath();
  const dvarapalaSashGeo = new THREE.ExtrudeGeometry(dvSashShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 6,
  });
  dvarapalaSashGeo.computeVertexNormals();

  // Multi-tiered carved Karanda-Mukut crown spire
  const dvarapalaMukutGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.003, 0.0),
      new THREE.Vector2(0.029, 0.0),
      new THREE.Vector2(0.030, 0.010),
      new THREE.Vector2(0.023, 0.018),
      new THREE.Vector2(0.025, 0.028),
      new THREE.Vector2(0.017, 0.040),
      new THREE.Vector2(0.019, 0.048),
      new THREE.Vector2(0.010, 0.062),
      new THREE.Vector2(0.005, 0.075),
      new THREE.Vector2(0.001, 0.086),
    ],
    16,
  );
  dvarapalaMukutGeo.computeVertexNormals();

  // Sculpted fluted lotus-bulb Gada temple mace head
  const dvarapalaGadaGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.003, 0.0),
      new THREE.Vector2(0.012, 0.0),
      new THREE.Vector2(0.009, 0.010),
      new THREE.Vector2(0.021, 0.024),
      new THREE.Vector2(0.024, 0.038),
      new THREE.Vector2(0.017, 0.052),
      new THREE.Vector2(0.009, 0.060),
      new THREE.Vector2(0.012, 0.068),
      new THREE.Vector2(0.004, 0.082),
      new THREE.Vector2(0.001, 0.088),
    ],
    16,
  );
  dvarapalaGadaGeo.computeVertexNormals();

  const dvarapalaYajnopavitaGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.026, 0.296, 0.022),
      new THREE.Vector3(-0.005, 0.252, 0.038),
      new THREE.Vector3(0.022, 0.205, 0.031),
    ]),
    10,
    0.0034,
    6,
    false,
  );

  const dvarapalaGarlandGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.021, 0.302, 0.016),
      new THREE.Vector3(-0.022, 0.242, 0.037),
      new THREE.Vector3(0.0, 0.205, 0.041),
      new THREE.Vector3(0.022, 0.242, 0.037),
      new THREE.Vector3(0.021, 0.302, 0.016),
    ]),
    16,
    0.0038,
    6,
    false,
  );

  // Articulated arms for left/right side Dvarapala (inner Abhaya blessing arm, outer weapon-gripping arm)
  const makeDvArm = (pts: [number, number, number][]) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
      14,
      0.0105,
      8,
      false,
    );

  // sideSign = -1 => inner is +X, outer is -X; sideSign = +1 => inner is -X, outer is +X
  const dvarapalaArmInnerLGeo = makeDvArm([
    [0.044, 0.278, 0.002],
    [0.068, 0.228, 0.012],
    [0.046, 0.242, 0.042],
  ]);
  const dvarapalaArmInnerRGeo = makeDvArm([
    [-0.044, 0.278, 0.002],
    [-0.068, 0.228, 0.012],
    [-0.046, 0.242, 0.042],
  ]);
  const dvarapalaArmOuterLGeo = makeDvArm([
    [-0.044, 0.278, 0.002],
    [-0.068, 0.234, 0.010],
    [-0.060, 0.256, 0.032],
  ]);
  const dvarapalaArmOuterRGeo = makeDvArm([
    [0.044, 0.278, 0.002],
    [0.068, 0.234, 0.010],
    [0.060, 0.256, 0.032],
  ]);

  // Sculpted 28-segment Lathe Padma Diyo brass chalice (stepped lotus pedestal, waisted neck, flared ghee bowl & rolled lip)
  const diyoChaliceGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.058, 0.008),
      new THREE.Vector2(0.048, 0.014),
      new THREE.Vector2(0.038, 0.022),
      new THREE.Vector2(0.022, 0.030),
      new THREE.Vector2(0.030, 0.036),
      new THREE.Vector2(0.022, 0.043),
      new THREE.Vector2(0.046, 0.052),
      new THREE.Vector2(0.064, 0.065),
      new THREE.Vector2(0.072, 0.076),
      new THREE.Vector2(0.076, 0.081),
      new THREE.Vector2(0.069, 0.083),
      new THREE.Vector2(0.062, 0.076),
      new THREE.Vector2(0.046, 0.064),
      new THREE.Vector2(0.002, 0.058),
    ],
    28,
  );
  diyoChaliceGeo.computeVertexNormals();

  // Carved stone Makara Pranali U-trough channel (extruded along +Z)
  const troughShape = new THREE.Shape();
  troughShape.moveTo(-0.072, -0.042);
  troughShape.lineTo(0.072, -0.042);
  troughShape.lineTo(0.082, 0.036);
  troughShape.lineTo(0.052, 0.036);
  troughShape.lineTo(0.042, -0.012);
  troughShape.lineTo(-0.042, -0.012);
  troughShape.lineTo(-0.052, 0.036);
  troughShape.lineTo(-0.082, 0.036);
  troughShape.closePath();
  const makaraChannelGeo = new THREE.ExtrudeGeometry(troughShape, {
    depth: 0.30,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  makaraChannelGeo.computeVertexNormals();

  const wetBedShape = new THREE.Shape();
  wetBedShape.moveTo(-0.040, -0.014);
  wetBedShape.lineTo(0.040, -0.014);
  wetBedShape.lineTo(0.038, 0.004);
  wetBedShape.lineTo(-0.038, 0.004);
  wetBedShape.closePath();
  const makaraWetBedGeo = new THREE.ExtrudeGeometry(wetBedShape, {
    depth: 0.31,
    bevelEnabled: false,
  });
  makaraWetBedGeo.computeVertexNormals();

  // Underside S-curved stone corbel bracket supporting the Pranali spout
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(0.22, 0);
  corbelShape.quadraticCurveTo(0.16, -0.048, 0.09, -0.045);
  corbelShape.quadraticCurveTo(0.03, -0.042, 0, -0.095);
  corbelShape.closePath();
  const makaraCorbelGeo = new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  });
  makaraCorbelGeo.translate(0, 0, -0.028);
  makaraCorbelGeo.rotateY(-Math.PI * 0.5);
  makaraCorbelGeo.computeVertexNormals();

  // Contoured anatomical Makara cranium & muzzle (oriented along +Z via rotateX)
  const makaraHeadGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, -0.085),
      new THREE.Vector2(0.068, -0.068),
      new THREE.Vector2(0.076, -0.028),
      new THREE.Vector2(0.064, 0.018),
      new THREE.Vector2(0.050, 0.062),
      new THREE.Vector2(0.036, 0.092),
      new THREE.Vector2(0.004, 0.105),
    ],
    18,
  );
  makaraHeadGeo.rotateX(Math.PI * 0.5);
  makaraHeadGeo.computeVertexNormals();

  // Open sculpted curved lower mandible jaw
  const jawShape = new THREE.Shape();
  jawShape.moveTo(-0.048, 0);
  jawShape.lineTo(0.048, 0);
  jawShape.lineTo(0.036, 0.095);
  jawShape.quadraticCurveTo(0, 0.125, -0.036, 0.095);
  jawShape.closePath();
  const makaraLowerJawGeo = new THREE.ExtrudeGeometry(jawShape, {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  });
  makaraLowerJawGeo.rotateX(Math.PI * 0.5);
  makaraLowerJawGeo.computeVertexNormals();

  // Swept-back scrolled aquatic Makara ear-fin (sweeps gracefully along +X with sleek dorsal curve)
  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0);
  earShape.quadraticCurveTo(0.042, 0.008, 0.095, 0.032);
  earShape.quadraticCurveTo(0.120, 0.055, 0.072, 0.068);
  earShape.quadraticCurveTo(0.032, 0.052, 0.012, 0.030);
  earShape.closePath();
  const makaraEarFinGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  makaraEarFinGeo.translate(0, 0, -0.007);
  makaraEarFinGeo.computeVertexNormals();

  // Dorsal cranial flame-crest fin behind the Makara proboscis
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.048, 0);
  crestShape.quadraticCurveTo(-0.025, 0.062, 0.015, 0.075);
  crestShape.quadraticCurveTo(0.045, 0.052, 0.050, 0);
  crestShape.closePath();
  const makaraCrestFinGeo = new THREE.ExtrudeGeometry(crestShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  makaraCrestFinGeo.translate(0, 0, -0.009);
  makaraCrestFinGeo.rotateY(Math.PI * 0.5);
  makaraCrestFinGeo.computeVertexNormals();

  // Sweeping S-curved proboscis trunk rising & curling back
  const makaraTrunkGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.018, 0.345),
      new THREE.Vector3(0, 0.042, 0.415),
      new THREE.Vector3(0, 0.095, 0.445),
      new THREE.Vector3(0, 0.138, 0.405),
      new THREE.Vector3(0, 0.115, 0.362),
    ]),
    20,
    0.021,
    10,
    false,
  );
  makaraTrunkGeo.computeVertexNormals();

  // Curved Makara fang / corner tusk
  const makaraTuskGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.009, 0.0),
      new THREE.Vector2(0.007, 0.014),
      new THREE.Vector2(0.004, 0.028),
      new THREE.Vector2(0.001, 0.038),
    ],
    8,
  );
  makaraTuskGeo.computeVertexNormals();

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
    cuppedLotusPetalGeo,
    bollardDrumGeo,
    bollardKalashGeo,
    bollardFinialGeo,
    lionTorsoGeo,
    lionBrowGeo,
    lionWhiskerGeo,
    lionTailGeo,
    dvarapalaBodyGeo,
    dvarapalaSashGeo,
    dvarapalaMukutGeo,
    dvarapalaGadaGeo,
    dvarapalaYajnopavitaGeo,
    dvarapalaGarlandGeo,
    dvarapalaArmInnerLGeo,
    dvarapalaArmInnerRGeo,
    dvarapalaArmOuterLGeo,
    dvarapalaArmOuterRGeo,
    diyoChaliceGeo,
    makaraChannelGeo,
    makaraWetBedGeo,
    makaraCorbelGeo,
    makaraHeadGeo,
    makaraLowerJawGeo,
    makaraEarFinGeo,
    makaraCrestFinGeo,
    makaraTrunkGeo,
    makaraTuskGeo,
  };
  return cachedGeos;
}

/**
 * Multi-part carved stone Nepali Simha guardian lion seated cleanly atop a stepped lotus pedestal,
 * with sculpted spiral mane curls, roaring feline muzzle, articulated forepaws with toes, and S-curved tail.
 */
function buildSimhaLion(
  carvedMat: THREE.Material,
  graniteMat: THREE.Material,
  basaltMat: THREE.Material,
  geos: SharedShikharaGeometries,
): THREE.Group {
  const lion = new THREE.Group();
  lion.name = 'SimhaGuardianLion';

  // 1. Two-tier chamfered stepped pedestal pad with carved flush rosette (non-coplanar BoxGeometry!)
  const padLower = new THREE.Mesh(new THREE.BoxGeometry(0.184, 0.022, 0.244), basaltMat);
  padLower.position.set(0, 0.011, 0);
  const padUpper = new THREE.Mesh(new THREE.BoxGeometry(0.160, 0.018, 0.216), graniteMat);
  padUpper.position.set(0, 0.031, 0);
  const padRosette = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0030, 6, 12), carvedMat);
  padRosette.position.set(0, 0.012, 0.123);
  const padRosetteBoss = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 6, 5), graniteMat);
  padRosetteBoss.position.set(0, 0.012, 0.124);
  lion.add(padLower, padUpper, padRosette, padRosetteBoss);

  const bodyBaseY = 0.040;

  // 2. Muscular seated torso + folded hind thighs & tucked rear paws
  const body = new THREE.Mesh(geos.lionTorsoGeo, carvedMat);
  body.position.set(0, bodyBaseY, -0.022);
  body.rotation.x = 0.26;
  body.castShadow = true;
  lion.add(body);

  for (const sx of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), carvedMat);
    haunch.scale.set(0.76, 1.08, 1.28);
    haunch.position.set(sx * 0.056, bodyBaseY + 0.044, -0.038);
    const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), graniteMat);
    hindPaw.scale.set(0.80, 0.50, 1.32);
    hindPaw.position.set(sx * 0.060, bodyBaseY + 0.012, 0.004);
    lion.add(haunch, hindPaw);
  }

  // 3. Carved spiral stone chest fur bib curls, neck collar & hanging temple bell pendant
  for (let row = 0; row < 2; row++) {
    const ry = bodyBaseY + 0.095 + row * 0.036;
    const rz = 0.058 - row * 0.004;
    const count = 3 - row;
    for (let k = 0; k < count; k++) {
      const cx = (k - (count - 1) * 0.5) * 0.030;
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.0056, 6, 12), graniteMat);
      curl.position.set(cx, ry, rz);
      curl.rotation.y = cx * 3.2;
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 6, 6), carvedMat);
      boss.position.set(cx, ry, rz + 0.003);
      lion.add(curl, boss);
    }
  }
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0078, 6, 16), graniteMat);
  neckCollar.rotation.x = Math.PI * 0.42;
  neckCollar.position.set(0, bodyBaseY + 0.168, 0.036);
  const collarBell = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), graniteMat);
  collarBell.position.set(0, bodyBaseY + 0.156, 0.084);
  lion.add(neckCollar, collarBell);

  // 4. Articulated muscular forelegs with shoulders, elbows, anklets & sculpted rounded paws + 4 carved toes
  for (const sx of [-1, 1]) {
    const lx = sx * 0.047;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), carvedMat);
    shoulder.scale.set(0.86, 1.15, 0.96);
    shoulder.position.set(lx, bodyBaseY + 0.132, 0.046);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.019, 0.072, 10), carvedMat);
    upperArm.position.set(lx, bodyBaseY + 0.095, 0.055);
    upperArm.rotation.x = -0.16;

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.017, 0.072, 10), carvedMat);
    forearm.position.set(lx, bodyBaseY + 0.042, 0.062);

    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0050, 6, 12), graniteMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(lx, bodyBaseY + 0.022, 0.062);

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), carvedMat);
    pawPad.scale.set(0.92, 0.44, 1.10);
    pawPad.position.set(lx, bodyBaseY + 0.010, 0.072);

    for (let t = -1.5; t <= 1.5; t += 1) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0056, 0.020, 6), graniteMat);
      toe.rotation.x = Math.PI * 0.44;
      toe.position.set(lx + t * 0.0096, bodyBaseY + 0.009, 0.094);
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 6, 5), basaltMat);
      claw.position.set(lx + t * 0.0096, bodyBaseY + 0.007, 0.104);
      lion.add(toe, claw);
    }
    lion.add(shoulder, upperArm, forearm, anklet, pawPad);
  }

  // 5. Monolithic Chiseled Newari Lion Head & Roaring Face (100% organic curves, zero boxes/spikes!)
  const headY = bodyBaseY + 0.214;
  const headZ = 0.042;

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.054, 18, 14), carvedMat);
  cranium.scale.set(1.04, 0.96, 0.98);
  cranium.position.set(0, headY, headZ);
  cranium.castShadow = true;

  // Tapered furrowed stone nasal bridge + triangular feline nose pad
  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.015, 0.036, 12), carvedMat);
  noseBridge.rotation.x = -0.34;
  noseBridge.scale.set(1.05, 1.0, 0.85);
  noseBridge.position.set(0, headY + 0.005, headZ + 0.044);

  for (let nf = 0; nf < 3; nf++) {
    const bridgeFold = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0022, 5, 10, Math.PI), graniteMat);
    bridgeFold.rotation.x = 0.65;
    bridgeFold.position.set(0, headY + 0.003 + nf * 0.007, headZ + 0.052 - nf * 0.002);
    lion.add(bridgeFold);
  }

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0108, 10, 8), basaltMat);
  noseTip.scale.set(1.18, 0.58, 0.78);
  noseTip.position.set(0, headY - 0.008, headZ + 0.057);

  // Dark recessed roaring mouth cavity, lower jaw, chin lip curl, tongue & stone fangs
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), basaltMat);
  mouthCavity.scale.set(1.08, 0.64, 0.85);
  mouthCavity.position.set(0, headY - 0.029, headZ + 0.042);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), graniteMat);
  tongue.scale.set(0.95, 0.42, 1.25);
  tongue.position.set(0, headY - 0.035, headZ + 0.049);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), carvedMat);
  lowerJaw.scale.set(1.04, 0.46, 1.02);
  lowerJaw.rotation.x = 0.25;
  lowerJaw.position.set(0, headY - 0.044, headZ + 0.040);

  const chinLip = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0062, 6, 12, Math.PI), graniteMat);
  chinLip.rotation.z = Math.PI;
  chinLip.rotation.x = -0.35;
  chinLip.position.set(0, headY - 0.041, headZ + 0.046);

  // Cheek jowls, twin whisker cushions, fierce brow ridges, almond eyelids, eyes, whiskers & rounded ears
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), carvedMat);
    cheek.scale.set(0.95, 0.84, 1.0);
    cheek.position.set(sx * 0.027, headY - 0.010, headZ + 0.026);

    const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 10, 8), carvedMat);
    muzzlePad.scale.set(1.06, 0.68, 1.0);
    muzzlePad.position.set(sx * 0.0145, headY - 0.017, headZ + 0.046);

    const upperFang = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0042, 0.013, 8), graniteMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sx * 0.0145, headY - 0.026, headZ + 0.056);

    const lowerFang = new THREE.Mesh(new THREE.CylinderGeometry(0.0010, 0.0036, 0.010, 8), graniteMat);
    lowerFang.position.set(sx * 0.0130, headY - 0.036, headZ + 0.055);

    const brow = new THREE.Mesh(geos.lionBrowGeo, graniteMat);
    brow.scale.x = sx;
    brow.position.set(0, headY, headZ + 0.012);

    const whisker = new THREE.Mesh(geos.lionWhiskerGeo, graniteMat);
    whisker.scale.x = sx;
    whisker.position.set(0, headY, headZ + 0.010);

    const upperLid = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0032, 5, 10, Math.PI), graniteMat);
    upperLid.position.set(sx * 0.023, headY + 0.011, headZ + 0.045);
    upperLid.rotation.z = sx * -0.18;

    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.0092, 8, 6), basaltMat);
    eyeBall.scale.set(1.15, 0.72, 0.72);
    eyeBall.position.set(sx * 0.023, headY + 0.011, headZ + 0.043);

    // Rounded sculpted Newari lion ear with concave hollow (zero sharp cones!)
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 10, 8), carvedMat);
    earOuter.scale.set(0.78, 1.10, 0.48);
    earOuter.position.set(sx * 0.046, headY + 0.039, headZ - 0.003);
    earOuter.rotation.z = -sx * 0.38;
    const earHollow = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 6), graniteMat);
    earHollow.scale.set(0.75, 1.0, 0.45);
    earHollow.position.set(sx * 0.045, headY + 0.038, headZ + 0.001);
    earHollow.rotation.z = -sx * 0.38;

    lion.add(cheek, muzzlePad, upperFang, lowerFang, brow, whisker, upperLid, eyeBall, earOuter, earHollow);
  }
  lion.add(cranium, noseBridge, noseTip, mouthCavity, tongue, lowerJaw, chinLip);

  // 6. Lush Two-Tier Carved Newari Spiral Rosette Mane Ruff framing the face + 3-Lobe Crown Crest
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const cx = Math.cos(a) * 0.064;
    const cy = headY + Math.sin(a) * 0.062;
    const ringMat = i % 2 === 0 ? carvedMat : graniteMat;
    const bossMat = i % 2 === 0 ? graniteMat : carvedMat;
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0068, 6, 12), ringMat);
    curl.position.set(cx, cy, headZ - 0.002);
    curl.rotation.y = Math.cos(a) * 0.34;
    const curlBoss = new THREE.Mesh(new THREE.SphereGeometry(0.0076, 6, 5), bossMat);
    curlBoss.position.set(cx, cy, headZ + 0.001);
    lion.add(curl, curlBoss);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const bx = Math.cos(a) * 0.072;
    const by = headY - 0.008 + Math.sin(a) * 0.064;
    const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0066, 6, 10), graniteMat);
    backRing.position.set(bx, by, headZ - 0.028);
    backRing.rotation.y = Math.cos(a) * 0.48;
    const backBoss = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 6, 5), carvedMat);
    backBoss.position.set(bx, by, headZ - 0.025);
    lion.add(backRing, backBoss);
  }

  for (const [ox, oy, s] of [[0, 0.063, 1.0], [-0.011, 0.058, 0.72], [0.011, 0.058, 0.72]]) {
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.011 * s, 8, 6), graniteMat);
    crest.scale.set(0.85, 1.25, 0.65);
    crest.position.set(ox, headY + oy, headZ + 0.004);
    lion.add(crest);
  }
  const tilak = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 6), basaltMat);
  tilak.scale.set(0.85, 1.2, 0.45);
  tilak.position.set(0, headY + 0.030, headZ + 0.050);

  // 7. S-curved sculpted tail rising up the back with carved lotus tuft
  const tail = new THREE.Mesh(geos.lionTailGeo, carvedMat);
  tail.position.y = bodyBaseY;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 8, 6), graniteMat);
  tailTuft.scale.set(0.85, 1.35, 0.85);
  tailTuft.position.set(0.006, bodyBaseY + 0.214, -0.056);
  tailTuft.rotation.x = 0.4;

  lion.add(tilak, tail, tailTuft);
  return lion;
}

/**
 * Multi-part carved stone Dvarapala temple guardian standing cleanly on a sculpted double-lotus pedestal,
 * with articulated curved arms, Abhaya Mudra palm, fluted Gada temple mace, sacred Yajnopavita thread,
 * detailed facial features, Kundala earrings, tiered Karanda-Mukut crown, and lotus-flame Prabhamandala.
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

  // 1. Two-tier non-coplanar plinth + sculpted Padmapitha lotus cushion (y = 0..0.064)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.024, 0.102), basaltMat);
  plinth.position.y = 0.012;
  const subStep = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.014, 0.088), graniteMat);
  subStep.position.y = 0.031;
  const lotusBase = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.050, 0.018, 16), graniteMat);
  lotusBase.position.y = 0.047;
  const lotusRim = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.0055, 6, 16), bronzeMat);
  lotusRim.rotation.x = Math.PI * 0.5;
  lotusRim.position.y = 0.054;
  fig.add(plinth, subStep, lotusBase, lotusRim);

  // 10 sculpted 3D lotus petals ringing the Padmapitha pedestal
  for (let p = 0; p < 10; p++) {
    const pa = (p / 10) * Math.PI * 2;
    const pedPetal = new THREE.Mesh(geos.cuppedLotusPetalGeo, carvedMat);
    pedPetal.rotation.order = 'YXZ';
    pedPetal.rotation.y = Math.PI * 0.5 - pa;
    pedPetal.rotation.x = 2.45;
    pedPetal.scale.setScalar(0.24);
    pedPetal.position.set(Math.cos(pa) * 0.046, 0.055, Math.sin(pa) * 0.046);
    fig.add(pedPetal);
  }

  // 2. Draped Dhoti, Muscular Torso, Pleated Front Sash, Mekhala Girdle & Sacred Thread
  const body = new THREE.Mesh(geos.dvarapalaBodyGeo, carvedMat);
  body.position.y = 0.056;
  body.scale.set(1.06, 1.0, 0.78);
  body.castShadow = true;

  const sashFold = new THREE.Mesh(geos.dvarapalaSashGeo, graniteMat);
  sashFold.position.set(0, 0.194, 0.026);
  sashFold.rotation.x = -0.10;

  // Ornate Mekhala waist belt with beaded studs + central lotus clasp
  const mekhala = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0065, 8, 18), bronzeMat);
  mekhala.rotation.x = Math.PI * 0.5;
  mekhala.scale.set(1.06, 0.78, 1.0);
  mekhala.position.y = 0.198;
  const beltClasp = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), graniteMat);
  beltClasp.scale.set(1.0, 1.0, 0.55);
  beltClasp.position.set(0, 0.198, 0.033);
  for (let b = -3; b <= 3; b++) {
    if (b === 0) continue;
    const ba = b * 0.34;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 6, 5), carvedMat);
    stud.position.set(Math.sin(ba) * 0.038, 0.198, Math.cos(ba) * 0.029);
    fig.add(stud);
  }

  // Pectoral Hara collar necklace (flush around neck/collar), Yajnopavita sacred thread & Vanamala garland
  const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0046, 8, 18), bronzeMat);
  necklace.rotation.x = Math.PI * 0.44;
  necklace.position.set(0, 0.304, 0.004);
  const chestMedallion = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 8, 6), graniteMat);
  chestMedallion.scale.set(0.95, 1.15, 0.55);
  chestMedallion.position.set(0, 0.285, 0.033);

  const yajnopavita = new THREE.Mesh(geos.dvarapalaYajnopavitaGeo, bronzeMat);
  const garland = new THREE.Mesh(geos.dvarapalaGarlandGeo, graniteMat);
  const garlandPendant = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), bronzeMat);
  garlandPendant.scale.set(0.9, 1.25, 0.6);
  garlandPendant.position.set(0, 0.205, 0.041);
  fig.add(body, sashFold, mekhala, beltClasp, necklace, chestMedallion, yajnopavita, garland, garlandPendant);

  // Carved feet & Nupura anklets resting cleanly on lotus plinth
  for (const fx of [-0.017, 0.017]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), carvedMat);
    foot.scale.set(0.82, 0.48, 1.45);
    foot.position.set(fx, 0.060, 0.018);
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 6, 10), bronzeMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(fx, 0.068, 0.014);
    fig.add(foot, anklet);
  }

  // 3. Articulated Curved Arms (TubeGeometry), Keyura Armlets, Bangles, Hands & Fluted Gada Mace
  const innerArmGeo = sideSign < 0 ? geos.dvarapalaArmInnerLGeo : geos.dvarapalaArmInnerRGeo;
  const outerArmGeo = sideSign < 0 ? geos.dvarapalaArmOuterLGeo : geos.dvarapalaArmOuterRGeo;
  const innerArm = new THREE.Mesh(innerArmGeo, carvedMat);
  const outerArm = new THREE.Mesh(outerArmGeo, carvedMat);

  // Shoulders + Keyura armlet rings
  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 8, 6), carvedMat);
    shoulder.position.set(sx * 0.044, 0.278, 0.002);
    const keyura = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0034, 6, 10), bronzeMat);
    keyura.rotation.x = Math.PI * 0.45;
    keyura.rotation.y = sx * 0.35;
    keyura.position.set(sx * 0.056, 0.256, 0.006);
    fig.add(shoulder, keyura);
  }

  // Inner hand raised in Abhaya Mudra blessing gesture (palm + sculpted fingers + wrist bangle)
  const innerX = -sideSign * 0.046;
  const innerBangle = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 6, 10), bronzeMat);
  innerBangle.rotation.x = Math.PI * 0.35;
  innerBangle.position.set(innerX, 0.242, 0.042);
  const abhayaPalm = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), carvedMat);
  abhayaPalm.scale.set(0.88, 1.15, 0.52);
  abhayaPalm.position.set(innerX, 0.252, 0.047);
  for (let fi = -1.5; fi <= 1.5; fi += 1) {
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0022, 0.011, 5), carvedMat);
    finger.position.set(innerX + fi * 0.0036, 0.264 - Math.abs(fi) * 0.0012, 0.048);
    fig.add(finger);
  }

  // Outer hand gripping the vertical ornate Gada mace shaft
  const outerX = sideSign * 0.060;
  const outerBangle = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 6, 10), bronzeMat);
  outerBangle.rotation.x = Math.PI * 0.35;
  outerBangle.position.set(outerX, 0.256, 0.032);
  const outerFist = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), carvedMat);
  outerFist.scale.set(0.95, 1.05, 1.15);
  outerFist.position.set(outerX, 0.256, 0.036);

  // Ornate Nepali Gada Mace (turned bronze ferrule, ringed shaft, fluted lotus-bulb head)
  const staffX = sideSign * 0.062;
  const staffZ = 0.036;
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.013, 0.022, 10), bronzeMat);
  ferrule.position.set(staffX, 0.048, staffZ);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0075, 0.255, 10), bronzeMat);
  staff.position.set(staffX, 0.184, staffZ);
  for (const gy of [0.11, 0.22, 0.29]) {
    const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0028, 6, 10), graniteMat);
    gripRing.rotation.x = Math.PI * 0.5;
    gripRing.position.set(staffX, gy, staffZ);
    fig.add(gripRing);
  }
  const gadaHead = new THREE.Mesh(geos.dvarapalaGadaGeo, graniteMat);
  gadaHead.position.set(staffX, 0.305, staffZ);
  fig.add(innerArm, outerArm, innerBangle, abhayaPalm, outerBangle, outerFist, ferrule, staff, gadaHead);

  // 4. Sculpted Neck, Detailed Face, Kundala Earrings, Tiered Karanda-Mukut Crown & Prabhamandala Halo
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.026, 10), carvedMat);
  neck.position.set(0, 0.320, 0.003);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.030, 14, 12), carvedMat);
  head.scale.set(0.92, 1.08, 0.88);
  head.position.set(0, 0.348, 0.005);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.0046, 0.013, 6), carvedMat);
  nose.position.set(0, 0.346, 0.031);
  nose.rotation.x = 0.35;

  const lips = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5), graniteMat);
  lips.scale.set(1.35, 0.42, 0.55);
  lips.position.set(0, 0.333, 0.028);

  const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 6, 6), basaltMat);
  thirdEye.scale.set(0.75, 1.25, 0.55);
  thirdEye.position.set(0, 0.360, 0.030);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 6, 6), basaltMat);
    eye.scale.set(1.2, 0.65, 0.55);
    eye.position.set(sx * 0.010, 0.350, 0.028);
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 5, 8, Math.PI), graniteMat);
    brow.position.set(sx * 0.010, 0.354, 0.027);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 6, 5), carvedMat);
    ear.scale.set(0.55, 1.1, 0.7);
    ear.position.set(sx * 0.028, 0.347, 0.004);
    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0028, 6, 12), bronzeMat);
    kundala.position.set(sx * 0.030, 0.336, 0.005);
    // Flowing stone Pataka ribbons draping gracefully down behind ears
    const pataka = new THREE.Mesh(geos.cuppedLotusPetalGeo, graniteMat);
    pataka.scale.set(0.20, 0.28, 0.22);
    pataka.position.set(sx * 0.032, 0.358, -0.011);
    pataka.rotation.z = sx * 2.75;
    fig.add(eye, brow, ear, kundala, pataka);
  }

  // Tiered Karanda-Mukut Crown with beaded diadem & lotus crest jewel
  const crownDiadem = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0052, 6, 16), bronzeMat);
  crownDiadem.rotation.x = Math.PI * 0.5;
  crownDiadem.position.set(0, 0.371, 0.005);
  const crownCrest = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 8, 6), graniteMat);
  crownCrest.position.set(0, 0.377, 0.032);
  const crown = new THREE.Mesh(geos.dvarapalaMukutGeo, graniteMat);
  crown.position.set(0, 0.372, 0.005);

  // Ornate Prabhamandala double-ring halo with 9 radiating carved lotus-flame tips
  const haloBack = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.008, 18), basaltMat);
  haloBack.rotation.x = Math.PI * 0.5;
  haloBack.position.set(0, 0.362, -0.024);
  const haloRim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0072, 8, 22), graniteMat);
  haloRim.position.set(0, 0.362, -0.020);
  const haloInnerRim = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.0038, 6, 18), bronzeMat);
  haloInnerRim.position.set(0, 0.362, -0.019);

  for (let hp = 0; hp < 9; hp++) {
    const ha = -0.22 + (hp / 8) * (Math.PI + 0.44);
    const tip = new THREE.Mesh(geos.cuppedLotusPetalGeo, carvedMat);
    tip.scale.set(0.20, 0.24, 0.22);
    tip.position.set(Math.cos(ha) * 0.054, 0.362 + Math.sin(ha) * 0.054, -0.021);
    tip.rotation.z = ha - Math.PI * 0.5;
    fig.add(tip);
  }

  fig.add(
    neck,
    head,
    nose,
    lips,
    thirdEye,
    crownDiadem,
    crownCrest,
    crown,
    haloBack,
    haloRim,
    haloInnerRim,
  );

  return fig;
}

/**
 * Multi-part carved 18-petal Padma Lotus & Poorna-Kalash Corner Bollard
 * (2-tier chamfered plinth, waisted basalt drum, double-ring 3D cupped petals, bronze pearl belt, Kalash urn & turned bud).
 */
function buildCornerLotusBollard(
  carvedMat: THREE.Material,
  graniteMat: THREE.Material,
  basaltMat: THREE.Material,
  bronzeMat: THREE.Material,
  geos: SharedShikharaGeometries,
): THREE.Group {
  const bollard = new THREE.Group();
  bollard.name = 'CornerLotusBollard';

  // 1. Two-tier non-coplanar chamfered stone plinth (fits cleanly on Upapitha corner ledge)
  const sqPad1 = new THREE.Mesh(new THREE.BoxGeometry(0.224, 0.024, 0.224), basaltMat);
  sqPad1.position.y = 0.012;
  const sqPad2 = new THREE.Mesh(new THREE.BoxGeometry(0.192, 0.020, 0.192), graniteMat);
  sqPad2.position.y = 0.034;
  bollard.add(sqPad1, sqPad2);

  // 2. Turned 24-segment waisted basalt lotus drum (y = 0.044..0.108)
  const drum = new THREE.Mesh(geos.bollardDrumGeo, basaltMat);
  drum.position.y = 0.044;
  bollard.add(drum);

  // 3. Double ring of 3D cupped sculpted lotus petals (10 outer sandstone + 8 inner granite petals)
  for (let p = 0; p < 10; p++) {
    const pa = (p / 10) * Math.PI * 2;
    const petal = new THREE.Mesh(geos.cuppedLotusPetalGeo, p % 2 === 0 ? carvedMat : graniteMat);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = Math.PI * 0.5 - pa;
    petal.rotation.x = 0.50;
    petal.scale.setScalar(0.68);
    petal.position.set(Math.cos(pa) * 0.072, 0.068, Math.sin(pa) * 0.072);
    bollard.add(petal);
  }
  for (let p = 0; p < 8; p++) {
    const pa = ((p + 0.5) / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(geos.cuppedLotusPetalGeo, carvedMat);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = Math.PI * 0.5 - pa;
    petal.rotation.x = 0.34;
    petal.scale.setScalar(0.56);
    petal.position.set(Math.cos(pa) * 0.062, 0.092, Math.sin(pa) * 0.062);
    bollard.add(petal);
  }

  // 4. Aged-bronze astragal belt studded with 8 carved pearl beads
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.0085, 8, 20), bronzeMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.position.y = 0.116;
  bollard.add(belt);

  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 6), graniteMat);
    pearl.position.set(Math.cos(ba) * 0.081, 0.116, Math.sin(ba) * 0.081);
    bollard.add(pearl);
  }

  // 5. Turned Poorna-Kalash urn body, bronze belly ring & multi-tiered lotus-bud finial
  const kalash = new THREE.Mesh(geos.bollardKalashGeo, carvedMat);
  kalash.position.y = 0.118;
  const bellyBand = new THREE.Mesh(new THREE.TorusGeometry(0.077, 0.0065, 8, 20), bronzeMat);
  bellyBand.rotation.x = Math.PI * 0.5;
  bellyBand.position.y = 0.158;
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0062, 6, 16), graniteMat);
  neckCollar.rotation.x = Math.PI * 0.5;
  neckCollar.position.y = 0.212;
  const budFinial = new THREE.Mesh(geos.bollardFinialGeo, graniteMat);
  budFinial.position.y = 0.222;
  bollard.add(kalash, bellyBand, neckCollar, budFinial);

  return bollard;
}

/**
 * Multi-part carved stone diagonal Makara rainspout gargoyle (Pranali):
 * - Octagonal wall escutcheon & 10-petal lotus bezel + underside S-scroll corbel
 * - Beveled stone U-trough channel with recessed dark wet basalt water bed & flared drip lip
 * - Contoured Makara head with cranial flame-crest, lidded eyes, flared cheek scrolls,
 *   open sculpted jaws with 4 curved corner fangs, swept-back aquatic ear-fins, and ringed S-curved trunk
 */
function buildCornerMakaraSpout(
  carvedMat: THREE.Material,
  graniteMat: THREE.Material,
  basaltMat: THREE.Material,
  geos: SharedShikharaGeometries,
): THREE.Group {
  const spout = new THREE.Group();
  spout.name = 'CornerMakaraSpout';

  // 1. Wall Escutcheon Collar & 10-Petal Carved Lotus Bezel
  const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.128, 0.045, 8), graniteMat);
  escutcheon.rotation.x = Math.PI * 0.5;
  escutcheon.rotation.z = Math.PI / 8;
  escutcheon.position.set(0, 0.005, 0.032);
  spout.add(escutcheon);

  for (let p = 0; p < 10; p++) {
    const pa = (p / 10) * Math.PI * 2;
    const petal = new THREE.Mesh(geos.lotusPetalGeo, p % 2 === 0 ? carvedMat : graniteMat);
    petal.scale.setScalar(0.42);
    petal.position.set(Math.cos(pa) * 0.088, 0.005 + Math.sin(pa) * 0.088, 0.056);
    petal.rotation.z = pa - Math.PI * 0.5;
    petal.rotation.x = 0.25;
    spout.add(petal);
  }

  // 2. Sculpted Stone U-Trough Pranali Channel, Recessed Wet Bed, Drip Lip & Underside Corbel
  const channel = new THREE.Mesh(geos.makaraChannelGeo, graniteMat);
  channel.position.set(0, -0.006, 0.02);
  channel.castShadow = true;

  const wetBed = new THREE.Mesh(geos.makaraWetBedGeo, basaltMat);
  wetBed.position.set(0, -0.006, 0.022);

  const corbel = new THREE.Mesh(geos.makaraCorbelGeo, graniteMat);
  corbel.position.set(0, -0.044, 0.04);

  const dripLip = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.042, 0.022, 12, 1, false, -Math.PI * 0.5, Math.PI), graniteMat);
  dripLip.rotation.z = Math.PI;
  dripLip.rotation.x = 0.22;
  dripLip.position.set(0, -0.045, 0.36);
  spout.add(channel, wetBed, corbel, dripLip);

  // 3. Anatomical Sculpted Makara Head, Open Mandible Jaws, Fangs & Oral Throat
  const head = new THREE.Mesh(geos.makaraHeadGeo, carvedMat);
  head.scale.set(1.04, 0.88, 1.18);
  head.position.set(0, 0.022, 0.285);
  head.castShadow = true;

  const crest = new THREE.Mesh(geos.makaraCrestFinGeo, graniteMat);
  crest.position.set(0, 0.072, 0.275);

  const lowerJaw = new THREE.Mesh(geos.makaraLowerJawGeo, graniteMat);
  lowerJaw.position.set(0, -0.024, 0.295);
  lowerJaw.rotation.x = 0.16;

  const throatCavity = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8), basaltMat);
  throatCavity.scale.set(0.82, 0.62, 1.15);
  throatCavity.position.set(0, -0.006, 0.315);
  spout.add(head, crest, lowerJaw, throatCavity);

  // 4. Sweeping Ringed Proboscis Trunk & Curled Lotus-Bud Tip
  const trunk = new THREE.Mesh(geos.makaraTrunkGeo, carvedMat);
  trunk.castShadow = true;
  spout.add(trunk);

  const trunkCollarGeo = new THREE.TorusGeometry(0.023, 0.005, 6, 12);
  for (const [ty, tz, rx] of [
    [0.036, 0.395, 0.42],
    [0.088, 0.440, 1.35],
    [0.132, 0.412, 2.25],
  ]) {
    const collar = new THREE.Mesh(trunkCollarGeo, graniteMat);
    collar.position.set(0, ty, tz);
    collar.rotation.x = rx;
    spout.add(collar);
  }
  const trunkTipBud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), carvedMat);
  trunkTipBud.position.set(0, 0.114, 0.360);
  spout.add(trunkTipBud);

  // 5. Bilateral Lidded Eyes, Cheek Scrolls, Scrolled Aquatic Ear-Fins & 4 Curved Corner Fangs
  const browGeo = new THREE.TorusGeometry(0.021, 0.0065, 6, 10, Math.PI);
  const eyeGeo = new THREE.SphereGeometry(0.013, 8, 8);
  const cheekGeo = new THREE.SphereGeometry(0.026, 8, 6);

  for (const sx of [-1, 1] as const) {
    const brow = new THREE.Mesh(browGeo, graniteMat);
    brow.position.set(sx * 0.056, 0.044, 0.305);
    brow.rotation.y = sx * 0.48;
    brow.rotation.z = sx * -0.18;

    const eye = new THREE.Mesh(eyeGeo, basaltMat);
    eye.position.set(sx * 0.054, 0.038, 0.308);

    const cheek = new THREE.Mesh(cheekGeo, carvedMat);
    cheek.scale.set(0.75, 0.85, 1.25);
    cheek.position.set(sx * 0.064, 0.012, 0.258);

    const earFin = new THREE.Mesh(geos.makaraEarFinGeo, graniteMat);
    earFin.position.set(sx * 0.058, 0.040, 0.258);
    earFin.rotation.order = 'YXZ';
    earFin.rotation.y = sx > 0 ? Math.PI * 0.30 : Math.PI * 0.70;
    earFin.rotation.x = -0.18;

    const upperFang = new THREE.Mesh(geos.makaraTuskGeo, carvedMat);
    upperFang.position.set(sx * 0.034, 0.002, 0.368);
    upperFang.rotation.x = Math.PI - 0.18;

    const lowerFang = new THREE.Mesh(geos.makaraTuskGeo, carvedMat);
    lowerFang.scale.setScalar(0.85);
    lowerFang.position.set(sx * 0.028, -0.028, 0.376);
    lowerFang.rotation.x = 0.22;

    spout.add(brow, eye, cheek, earFin, upperFang, lowerFang);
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

  // 4 Sculpted 18-petal Padma Lotus & Poorna-Kalash Corner Bollards seated cleanly on Upapitha corner ledge (ZERO Khura clipping!)
  for (const cx of [-1.985, 1.985]) {
    for (const cz of [-1.985, 1.985]) {
      const bollard = buildCornerLotusBollard(carvedMat, graniteMat, basaltMat, bronzeMat, geos);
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

    // Front doorway threshold Sculpted Brass Padma Diyo Offering Chalice with Living Sacred Jyoti Fire (dir === 0 -> +Z courtyard side)
    if (dir === 0) {
      const diyoGroup = new THREE.Group();
      diyoGroup.name = 'ThresholdPadmaDiyoLamp';
      diyoGroup.position.set(0, 0.72, 1.375);

      const chalice = new THREE.Mesh(geos.diyoChaliceGeo, goldMat);
      chalice.castShadow = true;

      // Turned bronze pedestal collar + beaded rim ring
      const waistCollar = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0055, 8, 20), bronzeMat);
      waistCollar.rotation.x = Math.PI * 0.5;
      waistCollar.position.y = 0.036;

      const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.0045, 8, 24), bronzeMat);
      lipRing.rotation.x = Math.PI * 0.5;
      lipRing.position.y = 0.081;

      // 8 sculpted bronze lotus petals cradling the exterior underside of the golden ghee bowl
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        const bPetal = new THREE.Mesh(geos.cuppedLotusPetalGeo, bronzeMat);
        bPetal.rotation.order = 'YXZ';
        bPetal.rotation.y = Math.PI * 0.5 - pa;
        bPetal.rotation.x = 0.94;
        bPetal.scale.setScalar(0.30);
        bPetal.position.set(Math.cos(pa) * 0.038, 0.045, Math.sin(pa) * 0.038);
        diyoGroup.add(bPetal);
      }

      // Concave molten ghee pool + brass wick holder ring + braided cotton wick + glowing ember + animated FBM sacred fire
      const fireRig = createRealisticDiyoFireRig({
        flameRadius: 0.028,
        flameHeight: 0.118,
        includeGheeBowlRadius: 0.064,
        includeWick: true,
        haloScale: 0.92,
        wickLeanZ: 0.04,
      });
      fireRig.position.y = 0.072;

      const wickRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0028, 6, 14), bronzeMat);
      wickRing.rotation.x = Math.PI * 0.5;
      wickRing.position.y = 0.074;

      diyoGroup.add(chalice, waistCollar, lipRing, wickRing, fireRig);
      portal.add(diyoGroup);
      shikhara.userData.thresholdDiyoLocalPos = new THREE.Vector3(0, 0.86, 1.375);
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
      const spout = buildCornerMakaraSpout(carvedMat, graniteMat, basaltMat, geos);
      spout.position.set(cx * 1.50, 3.03, cz * 1.50);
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
