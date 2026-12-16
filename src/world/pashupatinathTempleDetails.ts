import * as THREE from 'three';
import {
  createDetailedGajurSpire,
  createRealisticDiyoFireRig,
  weldLatheSeamNormals,
} from './janakiMandirCraft';
import {
  createCarvedLotusPetalGeometry,
  createMarigoldFloretGeometry,
  createSculptedDhotiGeometry,
  createSculptedTorsoGeometry,
  createTaperedLimbGeometry,
} from './mayaDeviSculptureGeo';
import { getCachedMaterial, getCachedTexture, mergeStaticMeshesByMaterial } from './meshOptimization';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import { createNewariFlameGeo } from './pashupatinathWestGate';

/**
 * Mirrors a BufferGeometry across X=0 and flips triangle winding so FrontSide
 * rendering and vertex normals stay outward-facing without negative scale matrices.
 */
export function mirrorGeometryX(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = src.clone();
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, -pos.getX(i));
  }
  pos.needsUpdate = true;
  if (geo.index) {
    const idx = geo.index.array as number[] | Uint16Array | Uint32Array;
    for (let i = 0; i < idx.length; i += 3) {
      const tmp = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = tmp;
    }
    geo.index.needsUpdate = true;
  } else {
    for (const name of Object.keys(geo.attributes)) {
      const attr = geo.getAttribute(name);
      const itemSize = attr.itemSize;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < attr.count; i += 3) {
        const i1 = (i + 1) * itemSize;
        const i2 = (i + 2) * itemSize;
        for (let k = 0; k < itemSize; k++) {
          const tmp = arr[i1 + k];
          arr[i1 + k] = arr[i2 + k];
          arr[i2 + k] = tmp;
        }
      }
      attr.needsUpdate = true;
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared high-craft geometries and curated botanical/ritual materials for the
 * Pashupatinath Main Pagoda Temple's architectural & sculptural details.
 */
export interface TempleDetailsSharedCache {
  thaliGeo: THREE.BufferGeometry;
  katoriGeo: THREE.BufferGeometry;
  mangoLeafGeo: THREE.BufferGeometry;
  belLeafletGeo: THREE.BufferGeometry;
  marigoldFloretGeo: THREE.BufferGeometry;
  jasmineStarGeo: THREE.BufferGeometry;
  calyxGeo: THREE.BufferGeometry;
  cuppedLotusPetalGeo: THREE.BufferGeometry;
  diyoChaliceGeo: THREE.BufferGeometry;
  diyoHandleGeo: THREE.BufferGeometry;
  diyoSpoutGeo: THREE.BufferGeometry;
  purnaKalashGeo: THREE.BufferGeometry;
  coconutGeo: THREE.BufferGeometry;
  miniKalashGeo: THREE.BufferGeometry;
  // Shared botanical/ritual materials
  mangoLeafMat: THREE.MeshStandardMaterial;
  belPatraMat: THREE.MeshStandardMaterial;
  coconutHuskMat: THREE.MeshStandardMaterial;
  calyxMat: THREE.MeshStandardMaterial;
  saffronMarigoldMat: THREE.MeshStandardMaterial;
  goldMarigoldMat: THREE.MeshStandardMaterial;
  haldiPowderMat: THREE.MeshStandardMaterial;
  akshataRiceMat: THREE.MeshStandardMaterial;
  jasminePetalMat: THREE.MeshStandardMaterial;
  silkCordMat: THREE.MeshStandardMaterial;
}

function makeDetailCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (typeof document === 'undefined') {
    const noop = () => {};
    const fakeData = { data: new Uint8ClampedArray(w * h * 4) };
    const fakeGrad = { addColorStop: noop };
    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      globalAlpha: 1,
      fillRect: noop,
      strokeRect: noop,
      clearRect: noop,
      rect: noop,
      clip: noop,
      beginPath: noop,
      arc: noop,
      ellipse: noop,
      moveTo: noop,
      lineTo: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      closePath: noop,
      fill: noop,
      stroke: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      setLineDash: noop,
      save: noop,
      restore: noop,
      createLinearGradient: () => fakeGrad,
      createRadialGradient: () => fakeGrad,
      getImageData: () => fakeData,
      createImageData: () => fakeData,
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    return [{ width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement, fakeCtx];
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

function hashDetail2d(x: number, y: number, seed = 29): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function buildDetailTex(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  repX = 1,
  repY = 1,
  clamp = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a double-sided sculpted arched mango leaf (Aamrapatra) with petiole,
 * raised central midrib ridge, gentle lateral V-fold, organic margin wave, and 0..1 UVs.
 */
function createSculptedMangoLeafGeometry(): THREE.BufferGeometry {
  const uSegs = 8;
  const vSegs = 14;
  const length = 0.098;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    let halfW: number;
    if (v < 0.08) {
      halfW = THREE.MathUtils.lerp(0.0020, 0.0036, v / 0.08);
    } else {
      const t = (v - 0.08) / 0.92;
      halfW = 0.0034 * (1 - t) + 0.0215 * Math.pow(Math.sin(Math.pow(t, 0.72) * Math.PI), 0.88);
    }

    // Natural arch: lifts smoothly from Kalash neck then droops gracefully outward
    const archY = Math.sin(v * Math.PI * 0.72) * 0.008 - Math.pow(v, 2.05) * 0.025;
    const z = v * length;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const uNorm = (u - 0.5) * 2.0; // -1 .. +1
      const x = uNorm * halfW;

      const vFold = Math.abs(uNorm) * 0.0036 * (1 - 0.50 * v);
      const midrib = Math.exp(-Math.pow(uNorm / 0.16, 2)) * 0.0022 * (1 - 0.65 * v);
      const wave = Math.sin(v * Math.PI * 5.0) * 0.0010 * (uNorm * uNorm) * Math.sin(v * Math.PI);
      const y = archY + vFold + midrib + wave;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu + 1;
      const d = (iv + 1) * stride + iu;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an arched, spoon-cupped, midribbed obovate Bilva (Bel Patra) leaflet
 * with petiole stem and clean [0..1] UV coordinates along +Z.
 */
function createSculptedBelLeafletGeometry(): THREE.BufferGeometry {
  const uSegs = 8;
  const vSegs = 12;
  const length = 0.056;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    let halfW: number;
    if (v < 0.08) {
      halfW = THREE.MathUtils.lerp(0.0014, 0.0024, v / 0.08);
    } else {
      const t = (v - 0.08) / 0.92;
      // Obovate Bel Patra taper: broader belly at v ~ 0.45 tapering smoothly to acuminate apex
      halfW = 0.0022 * (1 - t) + 0.020 * Math.sin(Math.pow(t, 0.78) * Math.PI);
    }

    const archY = Math.sin(v * Math.PI * 0.85) * 0.0038 - Math.pow(v, 2.2) * 0.0045;
    const z = v * length;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const uNorm = (u - 0.5) * 2.0;
      const x = uNorm * halfW;
      const cup = Math.abs(uNorm) * 0.0024 * Math.sin(v * Math.PI);
      const midrib = Math.exp(-Math.pow(uNorm / 0.18, 2)) * 0.0016 * (1 - 0.55 * v);
      const y = archY + cup + midrib;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu + 1;
      const d = (iv + 1) * stride + iu;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an open 5-petal Chameli (Jasmine) star blossom geometry.
 */
function createJasmineStarGeometry(radius = 0.018): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let p = 0; p < 5; p++) {
    const ang = (p / 5) * Math.PI * 2;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const perpX = -sinA;
    const perpZ = cosA;

    const baseIdx = positions.length / 3;
    const segs = 4;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const len = t * radius;
      const w = radius * 0.24 * Math.sin(Math.pow(t, 0.72) * Math.PI);
      const cupY = 0.0028 * Math.sin(t * Math.PI * 0.85) - 0.0015 * t * t;
      for (const side of [-1, 1]) {
        const px = cosA * len + perpX * side * w;
        const pz = sinA * len + perpZ * side * w;
        positions.push(px, cupY + Math.abs(side) * 0.0012 * t, pz);
        uvs.push(side * 0.5 + 0.5, t);
      }
    }
    for (let s = 0; s < segs; s++) {
      const a = baseIdx + s * 2;
      const b = a + 1;
      const c = a + 3;
      const d = a + 2;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an organic three-lobed sacred puja Coconut (Nariwal) seated cleanly
 * inside the Purna-Kalash mouth (y: 0.465 .. 0.855) with pointed fibrous apex.
 */
function createSculptedCoconutGeometry(): THREE.BufferGeometry {
  const latSegs = 28;
  const lonSegs = 36;
  const yBot = 0.465;
  const yTop = 0.855;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= latSegs; iy++) {
    const v = iy / latSegs; // 0 = base in throat, 1 = pointed husk tip
    const y = THREE.MathUtils.lerp(yBot, yTop, v);
    // Asymmetric ovoid coconut profile: plump lower belly peaking around v=0.32, tapering smoothly to apex
    const sinProfile = Math.sin(Math.pow(v, 0.78) * Math.PI);
    const tipPinch = v > 0.76 ? 1.0 - 0.24 * Math.pow((v - 0.76) / 0.24, 1.4) : 1.0;
    const baseR = 0.132 * Math.pow(Math.max(0, sinProfile), 0.74) * tipPinch;

    for (let ix = 0; ix <= lonSegs; ix++) {
      const u = ix / lonSegs;
      const theta = u * Math.PI * 2;
      // Subtle 3-ridge triangular coconut husk symmetry + organic fiber undulation
      const lobeMask = Math.sin(v * Math.PI);
      const triLobe = 1.0 + 0.042 * Math.cos(3.0 * theta + 0.2) * lobeMask;
      const ridgeMicro = 1.0 + 0.012 * Math.sin(9.0 * theta + v * 3.1) * lobeMask;
      const r = iy === 0 || iy === latSegs ? 0 : baseR * triLobe * ridgeMicro;

      positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      uvs.push(u, v);
    }
  }

  const stride = lonSegs + 1;
  for (let iy = 0; iy < latSegs; iy++) {
    for (let ix = 0; ix < lonSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix + 1;
      const d = (iy + 1) * stride + ix;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

let cachedDetailsCache: TempleDetailsSharedCache | null = null;

export function getTempleDetailsSharedCache(
  mats: PashupatinathPbrMaterials,
): TempleDetailsSharedCache {
  if (cachedDetailsCache) return cachedDetailsCache;

  // 1. Engraved Lathe-turned Brass Puja Thali Saucer (28-seg welded normals, flat base y=0)
  const thaliPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.126, 0.005),
    new THREE.Vector2(0.156, 0.016),
    new THREE.Vector2(0.172, 0.028),
    new THREE.Vector2(0.178, 0.032),
    new THREE.Vector2(0.168, 0.035),
    new THREE.Vector2(0.152, 0.022),
    new THREE.Vector2(0.122, 0.011),
    new THREE.Vector2(0.0, 0.009),
  ];
  const thaliGeo = weldLatheSeamNormals(new THREE.LatheGeometry(thaliPts, 28), 28);

  // Miniature turned brass Katori powder bowl (for Sindoor & Haldi)
  const katoriPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.032, 0.014),
    new THREE.Vector2(0.035, 0.024),
    new THREE.Vector2(0.031, 0.025),
    new THREE.Vector2(0.026, 0.012),
    new THREE.Vector2(0.0, 0.009),
  ];
  const katoriGeo = weldLatheSeamNormals(new THREE.LatheGeometry(katoriPts, 20), 20);

  // Sculpted arched & midribbed Mango leaf (Aamrapatra) with botanical UV mapping
  const mangoLeafGeo = createSculptedMangoLeafGeometry();

  // Botanically cupped, midribbed obovate Bilva (Bel Patra) leaflet
  const belLeafletGeo = createSculptedBelLeafletGeometry();

  const marigoldFloretGeo = createMarigoldFloretGeometry(0.028);
  const jasmineStarGeo = createJasmineStarGeometry(0.017);
  const calyxGeo = new THREE.CylinderGeometry(0.015, 0.006, 0.012, 8);
  const cuppedLotusPetalGeo = createCarvedLotusPetalGeometry(0.115, 0.135, 0.036);

  // 2. Sculpted 28-segment Padma-Diyo Oil Chalice with stepped base & flared scalloped bowl
  const diyoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.098, 0.016),
    new THREE.Vector2(0.068, 0.034),
    new THREE.Vector2(0.034, 0.062),
    new THREE.Vector2(0.048, 0.088),
    new THREE.Vector2(0.036, 0.112),
    new THREE.Vector2(0.088, 0.138),
    new THREE.Vector2(0.128, 0.172),
    new THREE.Vector2(0.132, 0.184),
    new THREE.Vector2(0.116, 0.186),
    new THREE.Vector2(0.092, 0.156),
    new THREE.Vector2(0.0, 0.146),
  ];
  const diyoChaliceGeo = weldLatheSeamNormals(new THREE.LatheGeometry(diyoPts, 28), 28);

  // Curved S-scroll Sukunda thumb handle for Padma-Diyo
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.068, -0.034),
    new THREE.Vector3(0, 0.118, -0.108),
    new THREE.Vector3(0, 0.184, -0.118),
    new THREE.Vector3(0, 0.178, -0.096),
  ]);
  const diyoHandleGeo = new THREE.TubeGeometry(handleCurve, 14, 0.010, 8, false);

  // Pinched boat-shaped Diyo wick spout lip
  const spoutShape = new THREE.Shape();
  spoutShape.moveTo(-0.036, 0);
  spoutShape.quadraticCurveTo(-0.028, 0.045, 0, 0.074);
  spoutShape.quadraticCurveTo(0.028, 0.045, 0.036, 0);
  spoutShape.closePath();
  const diyoSpoutGeo = new THREE.ExtrudeGeometry(spoutShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  diyoSpoutGeo.rotateX(Math.PI * 0.44);
  diyoSpoutGeo.computeVertexNormals();

  // 3. Monumental 32-segment Purna-Kalash Metallic Urn (ends cleanly at flared rim + shaded inner throat; coconut sits inside!)
  const purnaPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.195, 0.0),
    new THREE.Vector2(0.205, 0.035),
    new THREE.Vector2(0.145, 0.075),
    new THREE.Vector2(0.225, 0.155),
    new THREE.Vector2(0.258, 0.255),
    new THREE.Vector2(0.232, 0.345),
    new THREE.Vector2(0.142, 0.415),
    new THREE.Vector2(0.108, 0.465),
    new THREE.Vector2(0.168, 0.515),
    new THREE.Vector2(0.184, 0.540),
    new THREE.Vector2(0.152, 0.546),
    new THREE.Vector2(0.104, 0.502),
    new THREE.Vector2(0.0, 0.455),
  ];
  const purnaKalashGeo = weldLatheSeamNormals(new THREE.LatheGeometry(purnaPts, 32), 32);
  const coconutGeo = createSculptedCoconutGeometry();

  // Miniature 24-segment turned Corner Pancha-Ratna Kalash Urn
  const miniPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.058, 0.015),
    new THREE.Vector2(0.036, 0.038),
    new THREE.Vector2(0.064, 0.078),
    new THREE.Vector2(0.068, 0.118),
    new THREE.Vector2(0.042, 0.152),
    new THREE.Vector2(0.054, 0.172),
    new THREE.Vector2(0.028, 0.205),
    new THREE.Vector2(0.014, 0.245),
    new THREE.Vector2(0.0, 0.285),
  ];
  const miniKalashGeo = weldLatheSeamNormals(new THREE.LatheGeometry(miniPts, 24), 24);

  // Botanical Veined Mango-Leaf Albedo + Bump/Roughness Textures
  const mangoLeafAlbedo = getCachedTexture('pashupati-mango-leaf-albedo-v2', () => {
    const w = 256;
    const h = 512;
    const [c, ctx] = makeDetailCanvas(w, h);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#1a4c21');
    grad.addColorStop(0.45, '#286c2c');
    grad.addColorStop(0.85, '#3b8032');
    grad.addColorStop(1.0, '#4d923a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle glossy lamina mottling
    for (let i = 0; i < 180; i++) {
      const rx = hashDetail2d(i, 3, 17) * w;
      const ry = hashDetail2d(i, 11, 31) * h;
      const rad = 8 + hashDetail2d(i, 19, 43) * 18;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(84, 152, 58, 0.10)' : 'rgba(18, 52, 22, 0.12)';
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lighter organic leaf margin rim
    ctx.strokeStyle = 'rgba(122, 178, 72, 0.42)';
    ctx.lineWidth = 10;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // 13 pairs of curved arcuate lateral veins branching from the central midrib
    for (let p = 0; p < 13; p++) {
      const t = 0.09 + (p / 13) * 0.81;
      const yStart = (1 - t) * h; // UV v=0 at bottom of canvas
      const yEnd = Math.max(12, yStart - 46 * (1 - t * 0.45));
      for (const dir of [-1, 1]) {
        // Dark vein shadow edge
        ctx.strokeStyle = 'rgba(16, 48, 20, 0.34)';
        ctx.lineWidth = 3.2 - t * 1.4;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, yStart + 2);
        ctx.quadraticCurveTo(w * 0.5 + dir * (w * 0.24), yStart - 12, w * 0.5 + dir * (w * 0.48), yEnd + 2);
        ctx.stroke();

        // Pale chartreuse lateral vein
        ctx.strokeStyle = 'rgba(136, 194, 82, 0.72)';
        ctx.lineWidth = 2.2 - t * 1.0;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, yStart);
        ctx.quadraticCurveTo(w * 0.5 + dir * (w * 0.24), yStart - 14, w * 0.5 + dir * (w * 0.48), yEnd);
        ctx.stroke();
      }
    }

    // Central midrib tapering smoothly from stem (bottom) to tip (top)
    const midGrad = ctx.createLinearGradient(0, h, 0, 0);
    midGrad.addColorStop(0.0, '#96cc62');
    midGrad.addColorStop(0.65, '#82bb54');
    midGrad.addColorStop(1.0, '#629c3f');
    ctx.strokeStyle = midGrad;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h);
    ctx.lineTo(w * 0.5, 4);
    ctx.stroke();

    return buildDetailTex(c, true, 1, 1, true);
  });

  const mangoLeafBump = getCachedTexture('pashupati-mango-leaf-bump-v2', () => {
    const w = 256;
    const h = 512;
    const [c, ctx] = makeDetailCanvas(w, h);
    ctx.fillStyle = '#686868';
    ctx.fillRect(0, 0, w, h);
    for (let p = 0; p < 13; p++) {
      const t = 0.09 + (p / 13) * 0.81;
      const yStart = (1 - t) * h;
      const yEnd = Math.max(12, yStart - 46 * (1 - t * 0.45));
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = '#b4b4b4';
        ctx.lineWidth = 2.6 - t * 1.0;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, yStart);
        ctx.quadraticCurveTo(w * 0.5 + dir * (w * 0.24), yStart - 14, w * 0.5 + dir * (w * 0.48), yEnd);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#ececec';
    ctx.lineWidth = 8.0;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h);
    ctx.lineTo(w * 0.5, 4);
    ctx.stroke();
    return buildDetailTex(c, false, 1, 1, true);
  });

  const mangoLeafMat = getCachedMaterial(mats, 'pashupati-temple-mango-leaf-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mangoLeafAlbedo,
      bumpMap: mangoLeafBump,
      bumpScale: 0.008,
      roughnessMap: mangoLeafBump,
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  // Fibrous Sacred Coconut (Nariwal) Husk Albedo + Bump/Roughness Textures
  const coconutAlbedo = getCachedTexture('pashupati-coconut-husk-albedo-v2', () => {
    const w = 256;
    const h = 256;
    const [c, ctx] = makeDetailCanvas(w, h);
    const baseGrad = ctx.createLinearGradient(0, h, 0, 0);
    baseGrad.addColorStop(0.0, '#422614');
    baseGrad.addColorStop(0.42, '#5a361d');
    baseGrad.addColorStop(0.78, '#4c2c17');
    baseGrad.addColorStop(1.0, '#361d0d');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Rich vertical & slightly braided coconut coir fiber striations
    for (let i = 0; i < 620; i++) {
      const fx = hashDetail2d(i, 7, 53) * w;
      const fy = hashDetail2d(i, 17, 71) * h;
      const flen = 18 + hashDetail2d(i, 23, 89) * 52;
      const sway = (hashDetail2d(i, 31, 97) - 0.5) * 8;
      const tone = hashDetail2d(i, 41, 103);
      ctx.strokeStyle =
        tone > 0.62
          ? 'rgba(138, 92, 54, 0.36)'
          : tone > 0.28
            ? 'rgba(78, 46, 25, 0.42)'
            : 'rgba(34, 17, 8, 0.48)';
      ctx.lineWidth = 0.8 + hashDetail2d(i, 47, 113) * 1.4;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + sway, fy - flen * 0.5, fx + sway * 0.4, fy - flen);
      ctx.stroke();
    }

    // Subtle dark fibrous tuft shading near pointed apex (top of canvas)
    const apexShade = ctx.createLinearGradient(0, 0, 0, h * 0.24);
    apexShade.addColorStop(0, 'rgba(32, 16, 8, 0.58)');
    apexShade.addColorStop(1, 'rgba(32, 16, 8, 0.0)');
    ctx.fillStyle = apexShade;
    ctx.fillRect(0, 0, w, h * 0.24);

    return buildDetailTex(c, true, 2, 1, false);
  });

  const coconutBump = getCachedTexture('pashupati-coconut-husk-bump-v2', () => {
    const w = 256;
    const h = 256;
    const [c, ctx] = makeDetailCanvas(w, h);
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 680; i++) {
      const fx = hashDetail2d(i, 7, 53) * w;
      const fy = hashDetail2d(i, 17, 71) * h;
      const flen = 18 + hashDetail2d(i, 23, 89) * 52;
      const sway = (hashDetail2d(i, 31, 97) - 0.5) * 8;
      const bright = hashDetail2d(i, 59, 131) > 0.45 ? '#c6c6c6' : '#303030';
      ctx.strokeStyle = bright;
      ctx.lineWidth = 1.0 + hashDetail2d(i, 47, 113) * 1.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + sway, fy - flen * 0.5, fx + sway * 0.4, fy - flen);
      ctx.stroke();
    }
    return buildDetailTex(c, false, 2, 1, false);
  });

  const coconutHuskMat = getCachedMaterial(mats, 'pashupati-coconut-husk-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: coconutAlbedo,
      bumpMap: coconutBump,
      bumpScale: 0.022,
      roughnessMap: coconutBump,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  const belPatraMat = getCachedMaterial(mats, 'pashupati-temple-bel-patra-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xdff5d2,
      map: mangoLeafAlbedo,
      bumpMap: mangoLeafBump,
      bumpScale: 0.006,
      roughness: 0.36,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  // Procedural Marigold Petal Rib Texture (deep throat -> vibrant fluted petal crest)
  const marigoldBump = getCachedTexture('pashupati-marigold-petal-bump-v2', () => {
    const w = 128;
    const h = 128;
    const [c, ctx] = makeDetailCanvas(w, h);
    ctx.fillStyle = '#787878';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const x = (i / 42) * w;
      ctx.strokeStyle = i % 2 === 0 ? '#dfdfdf' : '#3a3a3a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (i % 3) - 1, h);
      ctx.stroke();
    }
    return buildDetailTex(c, false, 3, 2, false);
  });

  const makeMarigoldAlbedo = (key: string, deep: string, mid: string, tip: string) =>
    getCachedTexture(key, () => {
      const w = 128;
      const h = 128;
      const [c, ctx] = makeDetailCanvas(w, h);
      const grad = ctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0.0, deep);
      grad.addColorStop(0.55, mid);
      grad.addColorStop(1.0, tip);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 36; i++) {
        const x = (i / 36) * w;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 240, 180, 0.24)' : 'rgba(110, 28, 0, 0.28)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      return buildDetailTex(c, true, 3, 2, false);
    });

  const saffronMarigoldAlbedo = makeMarigoldAlbedo('pashupati-marigold-saffron-albedo-v2', '#9c2c04', '#e85d08', '#ff8c24');
  const goldMarigoldAlbedo = makeMarigoldAlbedo('pashupati-marigold-gold-albedo-v2', '#b35c04', '#f29f12', '#ffd23f');

  const calyxMat = getCachedMaterial(mats, 'pashupati-temple-calyx-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x26632c,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const saffronMarigoldMat = getCachedMaterial(mats, 'pashupati-temple-saffron-marigold-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: saffronMarigoldAlbedo,
      bumpMap: marigoldBump,
      bumpScale: 0.010,
      emissive: 0x5c2204,
      emissiveIntensity: 0.08,
      roughness: 0.66,
    }),
  );
  const goldMarigoldMat = getCachedMaterial(mats, 'pashupati-temple-gold-marigold-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: goldMarigoldAlbedo,
      bumpMap: marigoldBump,
      bumpScale: 0.010,
      emissive: 0x613805,
      emissiveIntensity: 0.08,
      roughness: 0.64,
    }),
  );

  // Granular Powder Micro-Bump for Haldi / Akshata Rice
  const powderGrainBump = getCachedTexture('pashupati-powder-grain-bump-v2', () => {
    const w = 128;
    const h = 128;
    const [c, ctx] = makeDetailCanvas(w, h);
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) {
      const gx = hashDetail2d(i, 3, 61) * w;
      const gy = hashDetail2d(i, 9, 73) * h;
      const r = 1.2 + hashDetail2d(i, 17, 89) * 2.2;
      ctx.fillStyle = i % 2 === 0 ? '#dadada' : '#3a3a3a';
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildDetailTex(c, false, 2, 2, false);
  });

  const haldiPowderMat = getCachedMaterial(mats, 'pashupati-temple-haldi-powder-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe69f14,
      bumpMap: powderGrainBump,
      bumpScale: 0.008,
      roughness: 0.90,
      metalness: 0.0,
    }),
  );
  const akshataRiceMat = getCachedMaterial(mats, 'pashupati-temple-akshata-rice-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf6f3ea,
      bumpMap: powderGrainBump,
      bumpScale: 0.014,
      roughness: 0.58,
      metalness: 0.02,
    }),
  );
  const jasminePetalMat = getCachedMaterial(mats, 'pashupati-temple-jasmine-petal-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xfcfbf7,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.06,
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const silkCordMat = getCachedMaterial(mats, 'pashupati-temple-garland-cord-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xa61c1c,
      roughness: 0.80,
      metalness: 0.02,
    }),
  );

  cachedDetailsCache = {
    thaliGeo,
    katoriGeo,
    mangoLeafGeo,
    belLeafletGeo,
    marigoldFloretGeo,
    jasmineStarGeo,
    calyxGeo,
    cuppedLotusPetalGeo,
    diyoChaliceGeo,
    diyoHandleGeo,
    diyoSpoutGeo,
    purnaKalashGeo,
    coconutGeo,
    miniKalashGeo,
    mangoLeafMat,
    belPatraMat,
    coconutHuskMat,
    calyxMat,
    saffronMarigoldMat,
    goldMarigoldMat,
    haldiPowderMat,
    akshataRiceMat,
    jasminePetalMat,
    silkCordMat,
  };
  return cachedDetailsCache;
}

/**
 * Component 1: Ceremonial Brass Puja Thali Plate & Sacred Shiva Offerings
 * - Welded 28-segment Lathe brass saucer with stepped foot & rolled lip
 * - Concentric dark-bronze inner engraved ring
 * - 5 fanned Aamrapatra mango leaves + 3-leaflet Shiva Bilva (Bel Patra) sprig
 * - 11 layered ruffled Sayapatri marigold florets in saffron & gold with green calyxes
 * - Twin turned brass Katori bowls with Sindoor vermilion & Haldi turmeric cones
 * - Miniature turned brass Kapur-Diyo flame lamp with animated shader fire rig
 */
export function buildDetailedStairwayPujaThali(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const grp = new THREE.Group();
  grp.name = 'PashupatiStairPujaThali';

  // 1. Engraved Brass Saucer & Inner Patina Ring
  const plate = new THREE.Mesh(dc.thaliGeo, gold);
  plate.castShadow = true;
  plate.receiveShadow = true;
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.0038, 8, 32), bronze);
  innerRing.rotation.x = Math.PI * 0.5;
  innerRing.position.y = 0.011;
  grp.add(plate, innerRing);

  // 2. Five Fanned Mango Leaves (Aamrapatra) tucked flat along left-rear perimeter clear of bowls
  for (let l = 0; l < 5; l++) {
    const la = Math.PI * 0.72 + (l / 4) * Math.PI * 0.82;
    const leaf = new THREE.Mesh(dc.mangoLeafGeo, dc.mangoLeafMat);
    leaf.position.set(Math.cos(la) * 0.052, 0.0125, Math.sin(la) * 0.052);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -la + Math.PI * 0.5;
    leaf.rotation.x = -0.10;
    leaf.scale.setScalar(0.84);
    grp.add(leaf);
  }

  // 3. Auspicious 3-Leaflet Bilva (Bel Patra) Sprig with shared stem seated atop left edge of floral bed
  const belGroup = new THREE.Group();
  belGroup.position.set(-0.072, 0.030, 0.024);
  belGroup.rotation.order = 'YXZ';
  belGroup.rotation.y = 0.82;
  belGroup.rotation.x = 0.16;
  const belStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0018, 0.022, 6), dc.calyxMat);
  belStem.rotation.x = Math.PI * 0.5;
  belStem.position.set(0, 0.001, -0.008);
  belGroup.add(belStem);
  for (const [bx, bz, rotY, sc] of [
    [0, 0.008, 0, 1.05],
    [-0.016, 0.002, 0.88, 0.84],
    [0.016, 0.002, -0.88, 0.84],
  ] as Array<[number, number, number, number]>) {
    const lf = new THREE.Mesh(dc.belLeafletGeo, dc.belPatraMat);
    lf.position.set(bx, 0, bz);
    lf.rotation.y = rotY;
    lf.rotation.x = -0.06;
    lf.scale.setScalar(sc);
    belGroup.add(lf);
  }
  grp.add(belGroup);

  // 4. Lush Mound of 11 Ruffled Sayapatri Marigold Blossoms + Green Calyx Cups
  const blossomLayout: Array<[number, number, number, number, boolean]> = [
    [-0.014, -0.014, 0.036, 1.04, true],
    [0.020, -0.024, 0.032, 0.92, false],
    [-0.048, 0.004, 0.030, 0.90, false],
    [-0.018, 0.022, 0.031, 0.94, true],
    [0.014, 0.016, 0.028, 0.86, false],
    [-0.046, -0.042, 0.028, 0.86, true],
    [-0.006, -0.054, 0.028, 0.88, false],
    [0.034, -0.056, 0.027, 0.82, true],
    [-0.078, -0.014, 0.026, 0.80, false],
    [-0.008, 0.054, 0.026, 0.82, true],
    [-0.014, -0.002, 0.056, 0.96, false],
  ];
  for (let i = 0; i < blossomLayout.length; i++) {
    const [fx, fz, fy, sc, isSaffron] = blossomLayout[i];
    const calyx = new THREE.Mesh(dc.calyxGeo, dc.calyxMat);
    calyx.position.set(fx, fy - 0.011, fz);
    calyx.scale.setScalar(sc);
    const bloom = new THREE.Mesh(
      dc.marigoldFloretGeo,
      isSaffron ? dc.saffronMarigoldMat : dc.goldMarigoldMat,
    );
    bloom.position.set(fx, fy, fz);
    bloom.rotation.set(i * 0.4, i * 1.1, i * 0.3);
    bloom.scale.setScalar(sc);
    bloom.castShadow = true;
    grp.add(calyx, bloom);
  }

  // 5. Open 5-Petal White Chameli Jasmine Star Blossoms tucked around the floral cluster
  for (const [jx, jy, jz, rotY] of [
    [0.024, 0.044, -0.004, 0.3],
    [-0.044, 0.038, -0.024, 1.1],
    [-0.026, 0.042, 0.038, 2.0],
    [0.008, 0.036, -0.044, 0.7],
    [-0.062, 0.028, -0.058, 1.5],
  ] as Array<[number, number, number, number]>) {
    const star = new THREE.Mesh(dc.jasmineStarGeo, dc.jasminePetalMat);
    star.position.set(jx, jy, jz);
    star.rotation.y = rotY;
    const stamen = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 6, 6), dc.goldMarigoldMat);
    stamen.position.set(jx, jy + 0.0025, jz);
    grp.add(star, stamen);
  }

  // 6. Three Turned Brass Katori Bowls holding Sindoor Vermilion, Haldi Turmeric & Akshata Rice
  const katoriSpecs: Array<[number, number, THREE.Material]> = [
    [0.088, -0.018, mats.sindoorMat],
    [0.078, 0.054, dc.haldiPowderMat],
    [0.018, 0.092, dc.akshataRiceMat],
  ];
  for (const [kx, kz, powderMat] of katoriSpecs) {
    const cup = new THREE.Mesh(dc.katoriGeo, bronze);
    cup.position.set(kx, 0.011, kz);
    cup.scale.setScalar(0.92);
    const mound = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.022, 16), powderMat);
    mound.position.set(kx, 0.029, kz);
    grp.add(cup, mound);
  }

  // 7. Miniature Spiral Carved Brass Shankha (Sacred Conch) resting at back-left rim
  const shankha = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.012, 0.008),
        new THREE.Vector2(0.016, 0.024),
        new THREE.Vector2(0.011, 0.042),
        new THREE.Vector2(0.004, 0.056),
        new THREE.Vector2(0.0, 0.062),
      ],
      14,
    ),
    dc.akshataRiceMat,
  );
  shankha.position.set(-0.082, 0.022, -0.062);
  shankha.rotation.set(Math.PI * 0.48, 0.4, 0.55);
  grp.add(shankha);

  // 8. Miniature Turned Brass Kapur-Diyo Flame Lamp at Front Edge of Thali
  const miniDiyoX = -0.054;
  const miniDiyoZ = 0.088;
  const miniDiyoBowl = new THREE.Mesh(dc.katoriGeo, gold);
  miniDiyoBowl.scale.set(1.12, 1.04, 1.12);
  miniDiyoBowl.position.set(miniDiyoX, 0.011, miniDiyoZ);
  grp.add(miniDiyoBowl);

  const miniFlame = createRealisticDiyoFireRig({
    flameRadius: 0.012,
    flameHeight: 0.054,
    includeGheeBowlRadius: 0.028,
    includeWick: true,
    haloScale: 0.42,
    wickLeanZ: 0.04,
  });
  miniFlame.position.set(miniDiyoX, 0.030, miniDiyoZ);
  grp.add(miniFlame);

  return grp;
}

interface NewelSculptureGeoCache {
  makaraHeadGeo: THREE.BufferGeometry;
  makaraLowerJawGeo: THREE.BufferGeometry;
  makaraTrunkGeo: THREE.BufferGeometry;
  makaraEarFinGeo: THREE.BufferGeometry;
  makaraCrestGeo: THREE.BufferGeometry;
  makaraFangGeo: THREE.BufferGeometry;
  makaraScrollBracketGeo: THREE.BufferGeometry;
  garlandCordGeo: THREE.BufferGeometry;
  garlandCurve: THREE.CatmullRomCurve3;
  tasselGeo: THREE.BufferGeometry;
}

let cachedNewelGeo: NewelSculptureGeoCache | null = null;

function getNewelSculptureGeoCache(): NewelSculptureGeoCache {
  if (cachedNewelGeo) return cachedNewelGeo;

  // Sculpted Makara upper cranium with cheek bones & snout bridge
  const makaraHeadGeo = new THREE.SphereGeometry(0.115, 16, 12);
  const hp = makaraHeadGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i);
    const y = hp.getY(i);
    const z = hp.getZ(i);
    const snoutExtend = z > 0 ? 1.28 : 0.95;
    const browRidge = y > 0.02 && z > 0.02 ? 0.018 * Math.cos(x * 16) : 0;
    hp.setXYZ(i, x * 1.04, y * 0.88 + browRidge, z * snoutExtend);
  }
  makaraHeadGeo.computeVertexNormals();

  // Open sculpted lower mandible jaw
  const jawShape = new THREE.Shape();
  jawShape.moveTo(-0.088, 0);
  jawShape.quadraticCurveTo(-0.078, 0.14, 0, 0.175);
  jawShape.quadraticCurveTo(0.078, 0.14, 0.088, 0);
  jawShape.closePath();
  const makaraLowerJawGeo = new THREE.ExtrudeGeometry(jawShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 10,
  });
  makaraLowerJawGeo.rotateX(Math.PI * 0.5);
  makaraLowerJawGeo.computeVertexNormals();

  // S-curved upturned Makara elephant proboscis trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.028, 0.13),
    new THREE.Vector3(0, 0.068, 0.25),
    new THREE.Vector3(0, 0.148, 0.305),
    new THREE.Vector3(0, 0.228, 0.255),
    new THREE.Vector3(0, 0.246, 0.178),
    new THREE.Vector3(0, 0.205, 0.155),
  ]);
  const makaraTrunkGeo = new THREE.TubeGeometry(trunkCurve, 18, 0.044, 10, false);

  // Swept-back aquatic ear-fin scroll
  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0);
  earShape.bezierCurveTo(0.055, 0.06, 0.125, 0.05, 0.145, -0.02);
  earShape.bezierCurveTo(0.110, -0.055, 0.045, -0.045, 0, -0.018);
  earShape.closePath();
  const makaraEarFinGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: 8,
  });
  makaraEarFinGeo.computeVertexNormals();

  // Dorsal cranial flame crest along Makara snout
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.025, 0);
  crestShape.quadraticCurveTo(-0.015, 0.075, 0.018, 0.105);
  crestShape.quadraticCurveTo(0.032, 0.055, 0.025, 0);
  crestShape.closePath();
  const makaraCrestGeo = new THREE.ExtrudeGeometry(crestShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 8,
  });
  makaraCrestGeo.translate(0, 0, -0.012);
  makaraCrestGeo.rotateY(Math.PI * 0.5);
  makaraCrestGeo.computeVertexNormals();

  const makaraFangGeo = new THREE.ConeGeometry(0.014, 0.048, 8);

  // Scroll bracket cheeks cradling the Makara neck against the newel stone face
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(0, 0);
  cheekShape.lineTo(0, 0.34);
  cheekShape.bezierCurveTo(0.12, 0.34, 0.22, 0.26, 0.22, 0.14);
  cheekShape.bezierCurveTo(0.22, 0.04, 0.12, 0.0, 0.06, 0.0);
  cheekShape.closePath();
  const makaraScrollBracketGeo = new THREE.ExtrudeGeometry(cheekShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 10,
  });
  makaraScrollBracketGeo.translate(0, 0, -0.0325);
  makaraScrollBracketGeo.rotateY(-Math.PI * 0.5);
  makaraScrollBracketGeo.computeVertexNormals();

  // Graceful catenary cord for Purna-Kalash Pancha-Ratna marigold garlands
  const garlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.255, 0.22, 0.0),
    new THREE.Vector3(-0.135, 0.115, 0.036),
    new THREE.Vector3(0.0, 0.078, 0.048),
    new THREE.Vector3(0.135, 0.115, 0.036),
    new THREE.Vector3(0.255, 0.22, 0.0),
  ]);
  const garlandCordGeo = new THREE.TubeGeometry(garlandCurve, 16, 0.0085, 6, false);

  const tasselGeo = new THREE.ConeGeometry(0.018, 0.065, 8);
  tasselGeo.translate(0, -0.0325, 0);

  cachedNewelGeo = {
    makaraHeadGeo,
    makaraLowerJawGeo,
    makaraTrunkGeo,
    makaraEarFinGeo,
    makaraCrestGeo,
    makaraFangGeo,
    makaraScrollBracketGeo,
    garlandCordGeo,
    garlandCurve,
    tasselGeo,
  };
  return cachedNewelGeo;
}

/**
 * Component 2A: Turned 28-segment Brass Padma-Diyo Oil Lamp with sculpted lotus bowl,
 * pinched wick spout, S-scroll handle, molten ghee pool, cotton wick & realistic shader flame.
 */
export function buildSculptedPadmaDiyoLamp(
  mats: PashupatinathPbrMaterials,
  options: {
    scale?: number;
    includeHandle?: boolean;
    flameHeight?: number;
    flameRadius?: number;
    haloScale?: number;
  } = {},
): THREE.Group {
  const {
    scale = 1.0,
    includeHandle = true,
    flameHeight = 0.132,
    flameRadius = 0.026,
    haloScale = 0.46,
  } = options;
  const dc = getTempleDetailsSharedCache(mats);
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const lamp = new THREE.Group();
  lamp.name = 'PashupatiPadmaDiyo';

  // Turned 28-segment Padma-Diyo chalice
  const chalice = new THREE.Mesh(dc.diyoChaliceGeo, gold);
  chalice.castShadow = true;
  lamp.add(chalice);

  // Chased aged-bronze waist collar & foot ring
  const waistCollar = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 8, 22), bronze);
  waistCollar.rotation.x = Math.PI * 0.5;
  waistCollar.position.y = 0.088;
  const bowlRimBead = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.008, 6, 26), bronze);
  bowlRimBead.rotation.x = Math.PI * 0.5;
  bowlRimBead.position.y = 0.178;
  lamp.add(waistCollar, bowlRimBead);

  // 8 sculpted bronze lotus petals cradling the oil bowl
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, p % 2 === 0 ? bronze : gold);
    petal.scale.set(0.46, 0.42, 0.42);
    petal.position.set(Math.sin(a) * 0.072, 0.122, Math.cos(a) * 0.072);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = 0.72;
    lamp.add(petal);
  }

  // Pinched boat-shaped wick spout lip (+Z)
  const spout = new THREE.Mesh(dc.diyoSpoutGeo, gold);
  spout.position.set(0, 0.166, 0.105);
  lamp.add(spout);

  if (includeHandle) {
    const handle = new THREE.Mesh(dc.diyoHandleGeo, bronze);
    const thumbFinial = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), gold);
    thumbFinial.position.set(0, 0.184, -0.118);
    lamp.add(handle, thumbFinial);
  }

  // Volumetric Shader Flame + Molten Ghee Meniscus + Braided Charred Cotton Wick
  const fireRig = createRealisticDiyoFireRig({
    flameRadius,
    flameHeight,
    includeGheeBowlRadius: 0.086,
    includeWick: true,
    haloScale,
    wickLeanZ: 0.07,
  });
  fireRig.position.set(0, 0.156, 0.025);
  lamp.add(fireRig);

  lamp.scale.setScalar(scale);
  return lamp;
}

/**
 * Component 2B: Carved Newari Stone Makara Console Bracket (replaces blunt black wheel on newel front).
 */
export function buildSculptedNewelMakaraCorbel(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const ng = getNewelSculptureGeoCache();
  const stone = mats.sculptedElephantStoneMat;
  const carved = mats.gateBasaltShaftMat;
  const basalt = mats.blackBasaltMat;
  const paleStone = mats.creamPolychromeMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  const grp = new THREE.Group();
  grp.name = 'PashupatiNewelMakaraCorbel';

  // 1. Stepped Mounting Tenon Bridging Cleanly into Newel Waist + Proud Sculpted Stone Backplate
  const mountBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.16), mats.granitePlinthMat);
  mountBlock.position.set(0, 0.30, -0.08);
  mountBlock.castShadow = true;

  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.04), carved);
  backPlate.position.set(0, 0.22, 0.01);
  backPlate.castShadow = true;

  for (const sx of [-1, 1]) {
    const bracket = new THREE.Mesh(ng.makaraScrollBracketGeo, carved);
    bracket.position.set(sx * 0.115, 0.02, 0.032);
    bracket.castShadow = true;
    grp.add(bracket);
  }

  // 2. Sculpted 7-Petal Stone & Bronze Neck Collar Framing the Makara Throat
  for (let p = 0; p < 7; p++) {
    const a = ((p / 6) - 0.5) * Math.PI * 1.15;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, p % 2 === 0 ? carved : bronze);
    petal.scale.set(0.62, 0.62, 0.56);
    petal.position.set(Math.sin(a) * 0.105, 0.21 + Math.cos(a) * 0.095, 0.085);
    petal.rotation.order = 'ZYX';
    petal.rotation.z = -a;
    petal.rotation.x = 0.35;
    grp.add(petal);
  }

  // 3. Anatomical Makara Head, Dorsal Flame Crest, Open Mandibles & Corner Fangs
  const headCenterY = 0.235;
  const headCenterZ = 0.185;
  const cranium = new THREE.Mesh(ng.makaraHeadGeo, stone);
  cranium.position.set(0, headCenterY, headCenterZ);
  cranium.castShadow = true;

  const crest = new THREE.Mesh(ng.makaraCrestGeo, carved);
  crest.position.set(0, headCenterY + 0.088, headCenterZ - 0.01);

  const lowerJaw = new THREE.Mesh(ng.makaraLowerJawGeo, carved);
  lowerJaw.position.set(0, headCenterY - 0.082, headCenterZ - 0.05);
  lowerJaw.rotation.x = 0.24;

  const throatCavity = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), basalt);
  throatCavity.scale.set(0.88, 0.65, 1.15);
  throatCavity.position.set(0, headCenterY - 0.036, headCenterZ + 0.03);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), mats.dachiAppaBrickMat);
  tongue.scale.set(0.85, 0.35, 1.45);
  tongue.position.set(0, headCenterY - 0.065, headCenterZ + 0.065);

  grp.add(mountBlock, backPlate, cranium, crest, lowerJaw, throatCavity, tongue);

  // 4. Sweeping S-Curved Elephant Proboscis Trunk with 4 Carved Stone Rings & Lotus Tip
  const trunkBaseY = headCenterY - 0.03;
  const trunkBaseZ = headCenterZ - 0.05;
  const trunk = new THREE.Mesh(ng.makaraTrunkGeo, stone);
  trunk.position.set(0, trunkBaseY, trunkBaseZ);
  trunk.castShadow = true;
  grp.add(trunk);

  const ringTorusGeo = new THREE.TorusGeometry(0.047, 0.0085, 8, 14);
  for (const [ty, tz, rx] of [
    [0.052, 0.21, 0.55],
    [0.115, 0.292, 1.25],
    [0.190, 0.282, 2.05],
    [0.242, 0.215, 2.75],
  ]) {
    const ring = new THREE.Mesh(ringTorusGeo, bronze);
    ring.position.set(0, trunkBaseY + ty, trunkBaseZ + tz);
    ring.rotation.x = rx;
    grp.add(ring);
  }
  const trunkBud = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8), gold);
  trunkBud.scale.set(1.0, 1.25, 1.0);
  trunkBud.position.set(0, trunkBaseY + 0.20, trunkBaseZ + 0.155);
  grp.add(trunkBud);

  // 5. Bilateral Brow Ridges, Lidded Eyes, Cheek Spiral Bosses, Ear-Fins & 4 Curved Fangs
  const browGeo = new THREE.TorusGeometry(0.030, 0.007, 6, 12, Math.PI);
  const eyeSocketGeo = new THREE.SphereGeometry(0.022, 10, 8);
  const pupilGeo = new THREE.SphereGeometry(0.013, 8, 8);
  const cheekScrollGeo = new THREE.TorusGeometry(0.028, 0.0085, 6, 12);

  for (const sx of [-1, 1] as const) {
    const brow = new THREE.Mesh(browGeo, carved);
    brow.position.set(sx * 0.088, headCenterY + 0.038, headCenterZ + 0.040);
    brow.rotation.order = 'YXZ';
    brow.rotation.y = sx * 0.52;
    brow.rotation.z = sx * -0.14;

    const eye = new THREE.Mesh(eyeSocketGeo, paleStone);
    eye.scale.set(0.88, 0.80, 0.95);
    eye.position.set(sx * 0.090, headCenterY + 0.024, headCenterZ + 0.044);

    const pupil = new THREE.Mesh(pupilGeo, basalt);
    pupil.position.set(sx * 0.100, headCenterY + 0.024, headCenterZ + 0.056);

    const cheek = new THREE.Mesh(cheekScrollGeo, bronze);
    cheek.rotation.y = sx * Math.PI * 0.42;
    cheek.position.set(sx * 0.105, headCenterY - 0.028, headCenterZ - 0.012);

    const earFin = new THREE.Mesh(ng.makaraEarFinGeo, carved);
    earFin.position.set(sx * 0.098, headCenterY + 0.032, headCenterZ - 0.042);
    earFin.rotation.order = 'YXZ';
    earFin.rotation.y = sx > 0 ? Math.PI * 0.34 : Math.PI * 0.66;
    earFin.rotation.x = -0.15;

    const upperFang = new THREE.Mesh(ng.makaraFangGeo, paleStone);
    upperFang.position.set(sx * 0.056, headCenterY - 0.028, headCenterZ + 0.082);
    upperFang.rotation.x = Math.PI - 0.18;

    const lowerFang = new THREE.Mesh(ng.makaraFangGeo, paleStone);
    lowerFang.scale.setScalar(0.85);
    lowerFang.position.set(sx * 0.048, headCenterY - 0.092, headCenterZ + 0.072);
    lowerFang.rotation.x = 0.24;

    grp.add(brow, eye, pupil, cheek, earFin, upperFang, lowerFang);
  }

  return grp;
}

/**
 * Component 2C: Recessed Newari Brick & Ashtamangala 8-Petal Lotus Rosette Panel
 * for stairway newel and balustrade dado panels.
 */
export function buildAshtamangalaRosetteMedallion(
  mats: PashupatinathPbrMaterials,
  radiusScale = 1.0,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const bronze = mats.agedBronzeMat;
  const gold = mats.castGoldSculptureMat;
  const ros = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.082 * radiusScale, 0.011 * radiusScale, 8, 20),
    bronze,
  );
  ros.add(outerRing);

  // 8 radiating cupped brass lotus petals
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, p % 2 === 0 ? gold : bronze);
    petal.scale.setScalar(0.40 * radiusScale);
    petal.position.set(Math.cos(a) * 0.032 * radiusScale, Math.sin(a) * 0.032 * radiusScale, 0.008 * radiusScale);
    petal.rotation.order = 'ZYX';
    petal.rotation.z = a - Math.PI * 0.5;
    petal.rotation.x = -0.22;
    ros.add(petal);
  }

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.026 * radiusScale, 0.006 * radiusScale, 6, 14),
    bronze,
  );
  innerRing.position.z = 0.012 * radiusScale;
  const centerPod = new THREE.Mesh(new THREE.SphereGeometry(0.020 * radiusScale, 10, 8), gold);
  centerPod.scale.set(1, 1, 0.55);
  centerPod.position.z = 0.016 * radiusScale;
  ros.add(innerRing, centerPod);

  return ros;
}

/**
 * Component 2D: Full 360-deg Padmapitha Lotus Throne + Smooth 32-Seg Purna-Kalash Pancha-Ratna
 * + 4 Corner Mini-Kalashes + Draped Beaded Sayapatri Marigold Blossom Garlands.
 */
export function buildPurnaKalashPanchaRatna(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const ng = getNewelSculptureGeoCache();
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const carved = mats.gateCapitalStoneMat;

  const grp = new THREE.Group();
  grp.name = 'PashupatiPurnaKalashPanchaRatna';

  // 1. Chamfered Square Stone Cushion & Aged-Bronze Padma Drum (flush on y = 0)
  const stonePad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.034, 0.62), carved);
  stonePad.position.y = 0.017;
  stonePad.castShadow = true;

  const padmaDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.285, 0.095, 24), bronze);
  padmaDrum.position.y = 0.082;
  const padmaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.020, 8, 24), gold);
  padmaCollar.rotation.x = Math.PI * 0.5;
  padmaCollar.position.y = 0.128;
  grp.add(stonePad, padmaDrum, padmaCollar);

  // 2. Seamless Double-Tier Cupped Lotus Petal Crown (16 outer bronze/gold + 12 upper gold petals)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, i % 2 === 0 ? bronze : gold);
    petal.scale.set(0.84, 0.80, 0.72);
    petal.position.set(Math.sin(a) * 0.258, 0.095, Math.cos(a) * 0.258);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = Math.PI - 0.52;
    grp.add(petal);
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, gold);
    petal.scale.set(0.76, 0.74, 0.68);
    petal.position.set(Math.sin(a) * 0.222, 0.115, Math.cos(a) * 0.222);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = 0.42;
    grp.add(petal);
  }

  // 3. Smooth 32-Segment Welded Repoussé Purna-Kalash Urn + Belly Pearl Band + Sacred Coconut + Mango Leaf Crown
  const kalashY = 0.130;
  const kalash = new THREE.Mesh(dc.purnaKalashGeo, gold);
  kalash.position.y = kalashY;
  kalash.castShadow = true;

  const coconut = new THREE.Mesh(dc.coconutGeo, dc.coconutHuskMat);
  coconut.name = 'PurnaKalashCoconut';
  coconut.position.y = kalashY;
  coconut.castShadow = true;
  coconut.receiveShadow = true;

  const bellyBand = new THREE.Mesh(new THREE.TorusGeometry(0.254, 0.015, 8, 28), bronze);
  bellyBand.rotation.x = Math.PI * 0.5;
  bellyBand.position.y = kalashY + 0.255;

  const pearlGeo = new THREE.SphereGeometry(0.014, 8, 6);
  for (let b = 0; b < 12; b++) {
    const ba = (b / 12) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, gold);
    pearl.position.set(Math.cos(ba) * 0.264, kalashY + 0.255, Math.sin(ba) * 0.264);
    grp.add(pearl);
  }

  // Ring of 8 veined arched mango leaves emerging cleanly over the Kalash neck rim around the coconut
  for (let m = 0; m < 8; m++) {
    const ma = (m / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(dc.mangoLeafGeo, dc.mangoLeafMat);
    leaf.name = 'PurnaKalashMangoLeaf';
    leaf.scale.setScalar(1.38);
    leaf.position.set(Math.cos(ma) * 0.128, kalashY + 0.546, Math.sin(ma) * 0.128);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -ma + Math.PI * 0.5;
    leaf.rotation.x = 0.08;
    grp.add(leaf);
  }
  grp.add(kalash, coconut, bellyBand);

  // 4. Four Corner Pancha-Ratna Mini-Kalash Finials with Lotus Bases & Silk Tassels
  for (const cx of [-0.238, 0.238]) {
    for (const cz of [-0.238, 0.238]) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.064, 0.048, 16), bronze);
      ped.position.set(cx, 0.058, cz);
      const miniUrn = new THREE.Mesh(dc.miniKalashGeo, gold);
      miniUrn.position.set(cx, 0.082, cz);
      miniUrn.castShadow = true;

      // Neck ribbon collar & hanging crimson silk tassel
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 6, 14), dc.silkCordMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(cx, 0.232, cz);

      const tassel = new THREE.Mesh(ng.tasselGeo, dc.silkCordMat);
      tassel.position.set(cx + Math.sign(cx) * 0.040, 0.226, cz + Math.sign(cz) * 0.040);
      tassel.rotation.z = Math.sign(cx) * 0.12;
      grp.add(ped, miniUrn, collar, tassel);
    }
  }

  // 5. Four Draped Lush Beaded Sayapatri Marigold Blossom Garlands + Green Leaves
  for (let gSide = 0; gSide < 4; gSide++) {
    const garlandFace = new THREE.Group();
    garlandFace.rotation.y = (gSide * Math.PI) / 2;
    garlandFace.position.y = 0.018;

    const cord = new THREE.Mesh(ng.garlandCordGeo, dc.silkCordMat);
    cord.position.z = 0.242;
    garlandFace.add(cord);

    const blossomCount = 9;
    for (let b = 0; b < blossomCount; b++) {
      const t = (b + 0.5) / blossomCount;
      const pt = ng.garlandCurve.getPointAt(t);
      const calyx = new THREE.Mesh(dc.calyxGeo, dc.calyxMat);
      calyx.position.set(pt.x, pt.y - 0.006, 0.242 + pt.z - 0.006);
      calyx.rotation.x = -Math.PI * 0.35;
      calyx.scale.setScalar(0.92);

      const blossom = new THREE.Mesh(
        dc.marigoldFloretGeo,
        b % 2 === 0 ? dc.saffronMarigoldMat : dc.goldMarigoldMat,
      );
      blossom.position.set(pt.x, pt.y, 0.242 + pt.z);
      blossom.rotation.set(b * 0.5, b * 1.2, b * 0.4);
      blossom.scale.setScalar(b === 4 ? 1.06 : 0.90);
      blossom.castShadow = true;
      garlandFace.add(calyx, blossom);

      if (b % 2 === 1) {
        const accentLeaf = new THREE.Mesh(dc.mangoLeafGeo, dc.mangoLeafMat);
        accentLeaf.scale.set(0.55, 0.55, 0.55);
        accentLeaf.position.set(pt.x, pt.y - 0.012, 0.242 + pt.z + 0.012);
        accentLeaf.rotation.order = 'YXZ';
        accentLeaf.rotation.y = (b - 4) * 0.22;
        accentLeaf.rotation.x = 0.22;
        garlandFace.add(accentLeaf);
      }
    }
    grp.add(garlandFace);
  }

  return grp;
}

let cachedBalusterFinialGeo: THREE.BufferGeometry | null = null;
function getBalusterFinialGeo(): THREE.BufferGeometry {
  if (cachedBalusterFinialGeo) return cachedBalusterFinialGeo;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.048, 0.014),
    new THREE.Vector2(0.032, 0.030),
    new THREE.Vector2(0.056, 0.058),
    new THREE.Vector2(0.058, 0.088),
    new THREE.Vector2(0.032, 0.118),
    new THREE.Vector2(0.040, 0.135),
    new THREE.Vector2(0.018, 0.168),
    new THREE.Vector2(0.0, 0.205),
  ];
  cachedBalusterFinialGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 24), 24);
  return cachedBalusterFinialGeo;
}

/**
 * Component 3A: Ornate Multi-Tiered Newari Carved Dado Panel (stepped basalt frame,
 * chamfered stone bezel, recessed Dachi Appa brick inlay, Ashtamangala rosette & corner brass studs).
 * Oriented in local YZ plane facing +X * faceSign.
 */
export function buildCarvedBrickDadoPanel(
  lenZ: number,
  hY: number,
  faceSign: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const panel = new THREE.Group();
  const basalt = mats.gateBasaltShaftMat;
  const carved = mats.gateCapitalStoneMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  // Outer stepped basalt frame
  const outerFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, hY + 0.07, lenZ + 0.09),
    basalt,
  );
  outerFrame.position.x = faceSign * 0.009;

  // Inner chamfered sandstone molding
  const innerBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, hY + 0.03, lenZ + 0.045),
    carved,
  );
  innerBezel.position.x = faceSign * 0.016;

  // Recessed Dachi Appa terracotta brick dado bed
  const brickPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, hY, lenZ),
    mats.dachiAppaBrickMat,
  );
  brickPanel.position.x = faceSign * 0.022;
  brickPanel.receiveShadow = true;
  panel.add(outerFrame, innerBezel, brickPanel);

  // Central sculpted 8-petal Ashtamangala Lotus Rosette Medallion
  const rosScale = Math.min(1.12, Math.max(0.76, hY / 0.25));
  const rosette = buildAshtamangalaRosetteMedallion(mats, rosScale);
  rosette.position.x = faceSign * 0.032;
  rosette.rotation.y = faceSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  panel.add(rosette);

  // 4 Corner Brass Lotus Studs anchoring the dado frame
  const studGeo = new THREE.SphereGeometry(0.014, 8, 6);
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const stud = new THREE.Mesh(studGeo, sz * sy > 0 ? gold : bronze);
      stud.scale.set(0.55, 1, 1);
      stud.position.set(
        faceSign * 0.028,
        sy * (hY * 0.5 - 0.018),
        sz * (lenZ * 0.5 - 0.024),
      );
      panel.add(stud);
    }
  }

  return panel;
}

/**
 * Component 3B: Turned 24-segment Gajur Finial & Collar Base for Brass Stair Handrail ends.
 */
export function buildBalustradeHandrailFinial(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const grp = new THREE.Group();
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 8, 20), bronze);
  collar.rotation.x = Math.PI * 0.5;
  const finial = new THREE.Mesh(getBalusterFinialGeo(), gold);
  finial.castShadow = true;
  grp.add(collar, finial);
  return grp;
}

/**
 * Component 3C: Low Carved Double-Lotus Collar Ring framing the Western Simha Lion Newels
 * (replaces spiky dark petals around the Simha pedestal).
 */
export function buildSimhaNewelLotusCollar(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const carved = mats.gateCapitalStoneMat;
  const grp = new THREE.Group();

  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.032, 0.68), carved);
  pad.position.y = 0.016;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.020, 8, 24), bronze);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.036;
  grp.add(pad, ring);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, i % 2 === 0 ? bronze : gold);
    petal.scale.set(0.68, 0.58, 0.56);
    petal.position.set(Math.sin(a) * 0.285, 0.026, Math.cos(a) * 0.285);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = Math.PI * 0.42;
    grp.add(petal);
  }
  return grp;
}

interface WindowNicheGeoCache {
  nicheColonnetteGeo: THREE.BufferGeometry;
  nicheBracketGeo: THREE.BufferGeometry;
  nicheCuspedArchGeo: THREE.BufferGeometry;
  nicheFlameGeo: THREE.BufferGeometry;
  winColonnetteGeo: THREE.BufferGeometry;
  winCorbelGeo: THREE.BufferGeometry;
  winToranaCrestGeo: THREE.BufferGeometry;
  winWingBracketGeo: THREE.BufferGeometry;
  winWingBracketLeftGeo: THREE.BufferGeometry;
  winFlameGeo: THREE.BufferGeometry;
}

let cachedWindowNicheGeo: WindowNicheGeoCache | null = null;

function getWindowNicheGeoCache(): WindowNicheGeoCache {
  if (cachedWindowNicheGeo) return cachedWindowNicheGeo;

  // Turned 16-seg Sal-wood Ghata-Pallava colonnette for Gwakhap niche
  const nColPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.050, 0.03),
    new THREE.Vector2(0.036, 0.07),
    new THREE.Vector2(0.054, 0.11),
    new THREE.Vector2(0.034, 0.15),
    new THREE.Vector2(0.031, 0.36),
    new THREE.Vector2(0.044, 0.39),
    new THREE.Vector2(0.030, 0.42),
    new THREE.Vector2(0.028, 0.62),
    new THREE.Vector2(0.048, 0.66),
    new THREE.Vector2(0.032, 0.78),
    new THREE.Vector2(0.056, 0.84),
    new THREE.Vector2(0.052, 0.88),
    new THREE.Vector2(0.0, 0.88),
  ];
  const nicheColonnetteGeo = weldLatheSeamNormals(new THREE.LatheGeometry(nColPts, 18), 18);

  // Scrolled wooden sill corbel bracket
  const nbShape = new THREE.Shape();
  nbShape.moveTo(0, 0);
  nbShape.lineTo(0.11, 0);
  nbShape.bezierCurveTo(0.12, -0.08, 0.04, -0.10, 0.02, -0.15);
  nbShape.lineTo(0, -0.15);
  nbShape.closePath();
  const nicheBracketGeo = new THREE.ExtrudeGeometry(nbShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 10,
  });
  nicheBracketGeo.translate(0, 0, -0.03);
  nicheBracketGeo.rotateY(-Math.PI * 0.5);
  nicheBracketGeo.computeVertexNormals();

  // Multi-lobed Newari cusped arch tympanum inside Gwakhap niche (high-res smooth curves)
  const archShape = new THREE.Shape();
  const outerR = 0.275;
  const innerR = 0.205;
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) archShape.moveTo(x, y);
    else archShape.lineTo(x, y);
  }
  for (let i = 48; i >= 0; i--) {
    const a = (i / 48) * Math.PI;
    const cusp = Math.pow(Math.abs(Math.sin(a * 3.0)), 1.35) * 0.024;
    const r = innerR - cusp;
    archShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  archShape.closePath();
  const nicheCuspedArchGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 24,
  });
  nicheCuspedArchGeo.computeVertexNormals();

  const nicheFlameGeo = createNewariFlameGeo(0.068, 0.026, 0.012);

  // Turned 16-seg Sal-wood Ankhi Jhya Window Colonnette (1.56m tall)
  const wColPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.076, 0.05),
    new THREE.Vector2(0.052, 0.11),
    new THREE.Vector2(0.075, 0.18),
    new THREE.Vector2(0.050, 0.24),
    new THREE.Vector2(0.048, 0.72),
    new THREE.Vector2(0.068, 0.78),
    new THREE.Vector2(0.046, 0.84),
    new THREE.Vector2(0.044, 1.32),
    new THREE.Vector2(0.074, 1.38),
    new THREE.Vector2(0.048, 1.44),
    new THREE.Vector2(0.082, 1.52),
    new THREE.Vector2(0.076, 1.56),
    new THREE.Vector2(0.0, 1.56),
  ];
  const winColonnetteGeo = weldLatheSeamNormals(new THREE.LatheGeometry(wColPts, 16), 16);

  // Carved Sal-wood under-sill scroll corbel
  const wcShape = new THREE.Shape();
  wcShape.moveTo(0, 0);
  wcShape.lineTo(0.16, 0);
  wcShape.bezierCurveTo(0.17, -0.09, 0.06, -0.14, 0.02, -0.20);
  wcShape.lineTo(0, -0.20);
  wcShape.closePath();
  const winCorbelGeo = new THREE.ExtrudeGeometry(wcShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 8,
  });
  winCorbelGeo.translate(0, 0, -0.0425);
  winCorbelGeo.rotateY(-Math.PI * 0.5);
  winCorbelGeo.computeVertexNormals();

  // Ornate gilded multi-lobed Newari Torana crest crowning Ankhi Jhya window
  const wtShape = new THREE.Shape();
  const wtOut = 0.56;
  const wtIn = 0.42;
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI;
    const r = wtOut + Math.sin(a) * 0.06;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.92;
    if (i === 0) wtShape.moveTo(x, y);
    else wtShape.lineTo(x, y);
  }
  for (let i = 28; i >= 0; i--) {
    const a = (i / 28) * Math.PI;
    const cusp = Math.abs(Math.sin(a * 5.0)) * 0.035;
    const r = wtIn - cusp;
    wtShape.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.92);
  }
  wtShape.closePath();
  const winToranaCrestGeo = new THREE.ExtrudeGeometry(wtShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  });
  winToranaCrestGeo.computeVertexNormals();

  // Stepped raking timber wing bracket flanking window lintels
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.26, 0);
  wingShape.bezierCurveTo(0.24, -0.14, 0.14, -0.22, 0.0, -0.32);
  wingShape.closePath();
  const winWingBracketGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 8,
  });
  winWingBracketGeo.translate(0, 0, -0.07);
  winWingBracketGeo.computeVertexNormals();
  const winWingBracketLeftGeo = mirrorGeometryX(winWingBracketGeo);

  const winFlameGeo = createNewariFlameGeo(0.115, 0.042, 0.018);

  cachedWindowNicheGeo = {
    nicheColonnetteGeo,
    nicheBracketGeo,
    nicheCuspedArchGeo,
    nicheFlameGeo,
    winColonnetteGeo,
    winCorbelGeo,
    winToranaCrestGeo,
    winWingBracketGeo,
    winWingBracketLeftGeo,
    winFlameGeo,
  };
  return cachedWindowNicheGeo;
}

/**
 * Component 4: Recessed Gwakhap Brick & Carved-Timber Wall Niche holding a
 * Turned 28-seg Padma-Diyo Oil Lamp with volumetric shader flame, carved colonnettes,
 * stepped dentil lintel cornice & pierced gilded Makara-Torana cusped arch.
 */
export function buildDetailedGwakhapDiyoNiche(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const wg = getWindowNicheGeoCache();
  const wood = mats.carvedSalWoodMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const niche = new THREE.Group();
  niche.name = 'PashupatiGwakhapDiyoNiche';

  // 1. Deep Stepped Alcove Back & Warm Ember Inner Backing (replaces flat black slab)
  const outerBrickBacking = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.90, 0.03), mats.dachiAppaSootMat);
  outerBrickBacking.position.set(0, 0.04, 0.005);
  const innerChamber = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.84, 0.04), mats.blackBasaltMat);
  innerChamber.position.set(0, 0.03, 0.025);
  const innerTimberArchBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.74, 0.02), wood);
  innerTimberArchBack.position.set(0, 0.03, 0.042);

  // Carved bronze mandala plaque behind lamp flame
  const backRosette = buildAshtamangalaRosetteMedallion(mats, 1.15);
  backRosette.position.set(0, 0.04, 0.056);
  niche.add(outerBrickBacking, innerChamber, innerTimberArchBack, backRosette);

  // 2. Stepped Jambs + Turned Ghata-Pallava Colonnettes
  for (const sx of [-1, 1] as const) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.94, 0.20), wood);
    jamb.position.set(sx * 0.36, 0.050, 0.08);
    const innerReveal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.91, 0.14), wood);
    innerReveal.position.set(sx * 0.275, 0.050, 0.07);
    const col = new THREE.Mesh(wg.nicheColonnetteGeo, wood);
    col.position.set(sx * 0.31, -0.415, 0.16);
    col.castShadow = true;
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 6, 14), gold);
    brassRing.rotation.x = Math.PI * 0.5;
    brassRing.position.set(sx * 0.31, 0.02, 0.16);
    niche.add(jamb, innerReveal, col, brassRing);
  }

  // 3. Stepped Sill + Brass Drip Tray + 3 Underside Carved Brackets
  const sillTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.32), wood);
  sillTop.position.set(0, -0.46, 0.13);
  sillTop.receiveShadow = true;
  const sillLower = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.24), wood);
  sillLower.position.set(0, -0.53, 0.10);
  const brassSillTray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.22), bronze);
  brassSillTray.position.set(0, -0.415, 0.17);
  niche.add(sillTop, sillLower, brassSillTray);

  for (const bx of [-0.30, 0, 0.30]) {
    const brk = new THREE.Mesh(wg.nicheBracketGeo, wood);
    brk.position.set(bx, -0.50, 0.12);
    niche.add(brk);
  }

  // 4. Stepped Projecting Double Lintel Cornice + 7 Carved Wooden Dentils + Finial
  // Placed strictly above cusped Torana arch (max y ~ 0.425) with clean visual relief!
  const lintel1 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.085, 0.25), wood);
  lintel1.position.set(0, 0.560, 0.108);
  const lintel2 = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.08, 0.30), wood);
  lintel2.position.set(0, 0.640, 0.13);
  niche.add(lintel1, lintel2);

  const dentilGeo = new THREE.BoxGeometry(0.052, 0.050, 0.08);
  for (let d = -3; d <= 3; d++) {
    const dentil = new THREE.Mesh(dentilGeo, d % 2 === 0 ? gold : wood);
    dentil.position.set(d * 0.125, 0.498, 0.175);
    niche.add(dentil);
  }

  // 5. Pierced Gilded Newari Cusped Makara-Torana Arch Crest + Kirtimukha Boss + Flame Halo
  const cuspedArch = new THREE.Mesh(wg.nicheCuspedArchGeo, gold);
  cuspedArch.position.set(0, 0.085, 0.115);
  niche.add(cuspedArch);

  const archInnerRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.010, 8, 32, Math.PI),
    bronze,
  );
  archInnerRim.position.set(0, 0.085, 0.142);
  niche.add(archInnerRim);

  for (const sx of [-1, 1] as const) {
    const haunchCoil = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 6, 12), bronze);
    haunchCoil.position.set(sx * 0.24, 0.085, 0.145);
    niche.add(haunchCoil);
  }

  for (let f = -3; f <= 3; f++) {
    const ang = (f / 4) * Math.PI * 0.44;
    const fl = new THREE.Mesh(wg.nicheFlameGeo, f === 0 ? gold : bronze);
    fl.position.set(Math.sin(ang) * 0.282, 0.085 + Math.cos(ang) * 0.282, 0.125);
    fl.rotation.z = -ang;
    niche.add(fl);
  }
  const kirtiBoss = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), gold);
  kirtiBoss.scale.set(1.15, 0.92, 0.72);
  kirtiBoss.position.set(0, 0.34, 0.148);
  const crestSpire = new THREE.Mesh(dc.miniKalashGeo, gold);
  crestSpire.scale.setScalar(0.56);
  crestSpire.position.set(0, 0.680, 0.14);
  niche.add(kirtiBoss, crestSpire);

  // 6. Sculpted 28-segment Brass Padma-Diyo Oil Lamp with Realistic Shader Flame
  const diyoLamp = buildSculptedPadmaDiyoLamp(mats, {
    scale: 0.96,
    includeHandle: false,
    flameHeight: 0.142,
    flameRadius: 0.028,
    haloScale: 0.44,
  });
  diyoLamp.position.set(0, -0.408, 0.175);
  niche.add(diyoLamp);

  return niche;
}

/**
 * Component 5: Authentic Newari Carved Sal-Wood Ankhi Jhya / Tikijhya Lattice Window
 * with turned Ghata-Pallava colonnettes, scrolled underside corbels, dentil frieze,
 * wing brackets, dense diamond lattice with Ashtamangala lotus rosettes, and
 * sculpted gilded Makara-Torana crest crowned with a turned Kalash pinnacle.
 */
export function buildDetailedAnkhiJhyaWindow(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const wg = getWindowNicheGeoCache();
  const win = new THREE.Group();
  win.name = 'PashupatiAnkhiJhyaWindow';

  const wood = mats.carvedSalWoodMat;
  const latticeMat = mats.salLatticeMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  // 1. Stepped Dark Recessed Alcove + Warm Sanctum Ember Glow Backing
  const recess = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.72, 0.08), mats.blackBasaltMat);
  recess.position.set(0, 0, 0.02);
  const warmBackGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 1.48),
    new THREE.MeshBasicMaterial({ color: 0x3b1d0a }),
  );
  warmBackGlow.position.set(0, 0, 0.068);
  win.add(recess, warmBackGlow);

  // 2. Carved Outer Jamb Posts + 16-Seg Turned Sal-Wood Ghata-Pallava Colonnettes
  for (const sx of [-1, 1] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.84, 0.22), wood);
    post.position.set(sx * 0.87, 0, 0.08);
    post.castShadow = true;

    const pilasterTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.72, 0.04), bronze);
    pilasterTrim.position.set(sx * 0.87, 0, 0.195);

    const col = new THREE.Mesh(wg.winColonnetteGeo, wood);
    col.scale.y = 1.82 / 1.56;
    col.position.set(sx * 0.71, -0.91, 0.15);
    col.castShadow = true;

    const midBand = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), gold);
    midBand.rotation.x = Math.PI * 0.5;
    midBand.position.set(sx * 0.71, 0, 0.15);

    win.add(post, pilasterTrim, col, midBand);
  }

  // 3. Stepped Carved Bottom Sill, Scrolled Brackets & Pendant Lotus Apron
  const sillMain = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.13, 0.32), wood);
  sillMain.position.set(0, -0.975, 0.11);
  sillMain.receiveShadow = true;
  const sillLower = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.10, 0.24), wood);
  sillLower.position.set(0, -1.09, 0.09);
  win.add(sillMain, sillLower);

  for (const bx of [-0.78, -0.26, 0.26, 0.78]) {
    const corbel = new THREE.Mesh(wg.winCorbelGeo, wood);
    corbel.position.set(bx, -1.12, 0.12);
    const lotusDrop = new THREE.Mesh(dc.cuppedLotusPetalGeo, bronze);
    lotusDrop.scale.set(0.45, 0.45, 0.45);
    lotusDrop.position.set(bx, -1.16, 0.20);
    lotusDrop.rotation.x = Math.PI * 0.85;
    win.add(corbel, lotusDrop);
  }

  // 4. Stepped Projecting Double Lintel Cornice, Wing Brackets & Carved Dentil Frieze
  const lintel1 = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.13, 0.28), wood);
  lintel1.position.set(0, 0.985, 0.10);
  const lintel2 = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.12, 0.36), wood);
  lintel2.position.set(0, 1.11, 0.14);
  const crownCap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.10, 0.28), wood);
  crownCap.position.set(0, 1.22, 0.13);
  win.add(lintel1, lintel2, crownCap);

  for (const sx of [-1, 1] as const) {
    const wing = new THREE.Mesh(
      sx < 0 ? wg.winWingBracketLeftGeo : wg.winWingBracketGeo,
      wood,
    );
    wing.position.set(sx * 0.96, 1.05, 0.14);
    win.add(wing);
  }

  const dentilGeo = new THREE.BoxGeometry(0.08, 0.08, 0.10);
  for (let d = -5; d <= 5; d++) {
    const dentil = new THREE.Mesh(dentilGeo, d % 2 === 0 ? gold : wood);
    dentil.position.set(d * 0.19, 0.89, 0.20);
    win.add(dentil);
  }

  // 5. Ornate Sculpted Gilded Newari Mini-Torana Tympanum Crest (replaces plain torus+sphere)
  const toranaY = 1.27;
  const toranaZ = 0.14;
  const toranaArch = new THREE.Mesh(wg.winToranaCrestGeo, gold);
  toranaArch.position.set(0, toranaY, toranaZ);
  toranaArch.castShadow = true;
  win.add(toranaArch);

  // Central bronze medallion backing inside the Mini-Torana arch opening
  const toranaMedallion = buildAshtamangalaRosetteMedallion(mats, 1.45);
  toranaMedallion.position.set(0, toranaY + 0.18, toranaZ + 0.01);
  win.add(toranaMedallion);

  // 9 radiating flame-scroll finials arcing along the outer Torana crest
  for (let f = -4; f <= 4; f++) {
    const ang = (f / 5) * Math.PI * 0.45;
    const fl = new THREE.Mesh(wg.winFlameGeo, f === 0 ? gold : bronze);
    fl.position.set(
      Math.sin(ang) * 0.58,
      toranaY + Math.cos(ang) * 0.54,
      toranaZ + 0.02,
    );
    fl.rotation.z = -ang;
    win.add(fl);
  }

  // Central Kirtimukha relief boss + 24-seg turned golden Kalash summit spire
  const kirti = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), gold);
  kirti.scale.set(1.22, 0.92, 0.72);
  kirti.position.set(0, toranaY + 0.49, toranaZ + 0.04);
  const crestKalash = new THREE.Mesh(dc.miniKalashGeo, gold);
  crestKalash.scale.setScalar(0.86);
  crestKalash.position.set(0, toranaY + 0.54, toranaZ + 0.03);
  win.add(kirti, crestKalash);

  // Flanking golden Makara cheek scrolls at Torana base corners
  const earScrollGeo = new THREE.TorusGeometry(0.068, 0.018, 6, 14);
  for (const sx of [-1, 1]) {
    const scroll = new THREE.Mesh(earScrollGeo, bronze);
    scroll.position.set(sx * 0.55, toranaY + 0.04, toranaZ + 0.03);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), gold);
    bead.position.set(sx * 0.55, toranaY + 0.04, toranaZ + 0.045);
    win.add(scroll, bead);
  }

  // 6. Dense 3D Diagonal Tikijhya Latticework + 8-Petal Lotus Rosettes in All 4 Quadrants
  // (Authentic carpenter lap-joint Z offsets prevent Z-fighting at every rail/slat crossing)
  const innerFrameH = new THREE.BoxGeometry(1.30, 0.065, 0.082);
  const innerFrameV = new THREE.BoxGeometry(0.065, 1.56, 0.070);
  for (const sy of [-0.74, 0, 0.74]) {
    const bar = new THREE.Mesh(innerFrameH, latticeMat);
    bar.position.set(0, sy, 0.109);
    win.add(bar);
  }
  for (const sx of [-0.62, 0, 0.62]) {
    const bar = new THREE.Mesh(innerFrameV, latticeMat);
    bar.position.set(sx, 0, 0.101);
    win.add(bar);
  }

  const slatGeo = new THREE.BoxGeometry(0.032, 0.74, 0.036);
  for (const qx of [-0.31, 0.31]) {
    for (const qy of [-0.37, 0.37]) {
      for (const rotZ of [-0.72, 0.72]) {
        const slatZ = rotZ < 0 ? 0.090 : 0.102;
        for (const off of [-0.15, 0.0, 0.15]) {
          const slat = new THREE.Mesh(slatGeo, latticeMat);
          slat.position.set(qx + off * 0.55, qy, slatZ);
          slat.rotation.z = rotZ;
          win.add(slat);
        }
      }
      const rosette = buildAshtamangalaRosetteMedallion(mats, 0.92);
      rosette.position.set(qx, qy, 0.122);
      win.add(rosette);
    }
  }

  return win;
}

interface TundalStrutGeoCache {
  topScrollGeo: THREE.BufferGeometry;
  botScrollGeo: THREE.BufferGeometry;
  canopyArchGeo: THREE.BufferGeometry;
  lotusBaseGeo: THREE.BufferGeometry;
  dhotiGeo: THREE.BufferGeometry;
  dhotiSashGeo: THREE.BufferGeometry;
  torsoGeo: THREE.BufferGeometry;
  armLeftGeo: THREE.BufferGeometry;
  armRightGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  earLeftGeo: THREE.BufferGeometry;
  earRightGeo: THREE.BufferGeometry;
  mukutGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
}

let cachedTundalGeo: TundalStrutGeoCache | null = null;

function getTundalStrutGeoCache(): TundalStrutGeoCache {
  if (cachedTundalGeo) return cachedTundalGeo;

  // Compact scrolled top eave console bracket (sits strictly at upper strut tip, never swallows crown)
  const topShape = new THREE.Shape();
  topShape.moveTo(-0.08, 0);
  topShape.lineTo(0.15, 0);
  topShape.bezierCurveTo(0.16, -0.10, 0.08, -0.16, 0.02, -0.20);
  topShape.lineTo(-0.08, -0.20);
  topShape.closePath();
  const topScrollGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 8,
  });
  topScrollGeo.translate(0, 0, -0.11);
  topScrollGeo.rotateY(-Math.PI * 0.5);
  topScrollGeo.computeVertexNormals();

  // Compact scrolled bottom Makara/foliate console bracket (sits strictly below lotus pedestal)
  const botShape = new THREE.Shape();
  botShape.moveTo(-0.08, 0);
  botShape.lineTo(0.14, 0);
  botShape.bezierCurveTo(0.14, 0.10, 0.07, 0.16, 0.01, 0.20);
  botShape.lineTo(-0.08, 0.20);
  botShape.closePath();
  const botScrollGeo = new THREE.ExtrudeGeometry(botShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 8,
  });
  botScrollGeo.translate(0, 0, -0.11);
  botScrollGeo.rotateY(-Math.PI * 0.5);
  botScrollGeo.computeVertexNormals();

  // Carved foliate Kalpavriksha canopy arch arching cleanly above & behind the deity's crown
  const canShape = new THREE.Shape();
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    const x = Math.cos(a) * 0.24;
    const y = Math.sin(a) * 0.15;
    if (i === 0) canShape.moveTo(x, y);
    else canShape.lineTo(x, y);
  }
  for (let i = 16; i >= 0; i--) {
    const a = (i / 16) * Math.PI;
    const cusp = Math.abs(Math.sin(a * 3)) * 0.022;
    canShape.lineTo(Math.cos(a) * (0.165 - cusp), Math.sin(a) * (0.095 - cusp));
  }
  canShape.closePath();
  const canopyArchGeo = new THREE.ExtrudeGeometry(canShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 6,
  });
  canopyArchGeo.translate(0, 0, -0.03);
  canopyArchGeo.computeVertexNormals();

  // Turned bronze Padmapitha lotus base drum
  const lpPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.145, 0.03),
    new THREE.Vector2(0.095, 0.075),
    new THREE.Vector2(0.155, 0.115),
    new THREE.Vector2(0.135, 0.140),
    new THREE.Vector2(0.0, 0.140),
  ];
  const lotusBaseGeo = weldLatheSeamNormals(new THREE.LatheGeometry(lpPts, 16), 16);

  // Fluted pleated dhoti skirt (16-seg Lathe with subtle vertical pleat modulation)
  const dhotiPts = [
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.106, 0.04),
    new THREE.Vector2(0.120, 0.18),
    new THREE.Vector2(0.112, 0.34),
    new THREE.Vector2(0.088, 0.46),
    new THREE.Vector2(0.0, 0.46),
  ];
  const dhotiGeo = new THREE.LatheGeometry(dhotiPts, 16);
  const dp = dhotiGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i);
    const y = dp.getY(i);
    const z = dp.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.02 && y < 0.44) {
      const ang = Math.atan2(z, x);
      const pleat = 1.0 + 0.065 * Math.cos(ang * 8.0) * (1 - y / 0.50);
      dp.setXYZ(i, x * pleat, y, z * pleat);
    }
  }
  dhotiGeo.computeVertexNormals();
  weldLatheSeamNormals(dhotiGeo, 16);

  // Sculpted central golden Patuka sash pleat draped down the dhoti front
  const dhotiSashGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0.096),
      new THREE.Vector3(0, 0.28, 0.126),
      new THREE.Vector3(0, 0.12, 0.128),
      new THREE.Vector3(0, 0.02, 0.102),
    ]),
    (t) => THREE.MathUtils.lerp(0.026, 0.042, t),
    8,
    8,
  );

  // Sculpted anatomical torso with closed chest relief, shoulders & tapered golden neck
  const torsoGeo = createSculptedTorsoGeometry({
    height: 0.46,
    waistRadius: 0.070,
    hipRadius: 0.088,
    chestRadius: 0.110,
    shoulderRadius: 0.120,
    neckRadius: 0.048,
    bustProjection: 0.022,
    tribhangaSway: 0.010,
    isChild: false,
  });

  // Tapered articulated arms curving gracefully to hold lotus mudras
  const armRightGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.114, 0.36, 0.005),
      new THREE.Vector3(0.172, 0.22, 0.042),
      new THREE.Vector3(0.138, 0.16, 0.118),
    ]),
    (t) => THREE.MathUtils.lerp(0.033, 0.020, t),
    10,
    8,
  );
  const armLeftGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.114, 0.36, 0.005),
      new THREE.Vector3(-0.172, 0.22, 0.042),
      new THREE.Vector3(-0.120, 0.31, 0.125),
    ]),
    (t) => THREE.MathUtils.lerp(0.033, 0.020, t),
    10,
    8,
  );

  // Classical Newari carved deity head with C1 neck, jaw, serene brows, eyelids & smiling lips
  const headGeo = createCarvedDvarapalaHeadGeo(28, 32);
  headGeo.scale(0.78, 0.78, 0.78);
  headGeo.computeVertexNormals();

  const makeTundalEarGeo = (sx: -1 | 1) => {
    const earShape = new THREE.Shape();
    earShape.moveTo(0, 0.028);
    earShape.bezierCurveTo(sx * 0.020, 0.032, sx * 0.024, 0.008, sx * 0.017, -0.017);
    earShape.bezierCurveTo(sx * 0.013, -0.035, sx * 0.004, -0.042, 0, -0.032);
    earShape.closePath();
    const ear = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 1,
      curveSegments: 8,
    });
    ear.translate(0, 0, -0.006);
    ear.computeVertexNormals();
    return ear;
  };
  const earLeftGeo = makeTundalEarGeo(-1);
  const earRightGeo = makeTundalEarGeo(1);

  // Multi-tiered turned Karanda-Mukut crown (16-seg)
  const mPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.094, 0.028),
    new THREE.Vector2(0.074, 0.072),
    new THREE.Vector2(0.082, 0.108),
    new THREE.Vector2(0.054, 0.155),
    new THREE.Vector2(0.060, 0.185),
    new THREE.Vector2(0.026, 0.235),
    new THREE.Vector2(0.0, 0.280),
  ];
  const mukutGeo = weldLatheSeamNormals(new THREE.LatheGeometry(mPts, 16), 16);

  const flameGeo = createNewariFlameGeo(0.068, 0.024, 0.011);

  cachedTundalGeo = {
    topScrollGeo,
    botScrollGeo,
    canopyArchGeo,
    lotusBaseGeo,
    dhotiGeo,
    dhotiSashGeo,
    torsoGeo,
    armLeftGeo,
    armRightGeo,
    headGeo,
    earLeftGeo,
    earRightGeo,
    mukutGeo,
    flameGeo,
  };
  return cachedTundalGeo;
}

/**
 * Component 6: Carved 45-degree Sal-Wood Tundal Strut with High-Relief
 * Salabhanjika / Ashtamatrika Deity, Padmapitha lotus base, pleated crimson dhoti
 * with golden Patuka sash, continuous sculpted neck & carved Newari face,
 * articulated tapered arms with miniature lotus mudras, Karanda-Mukut crown,
 * pierced Prabhamandala flame halo & carved foliage canopy arch cleanly framed
 * between end brackets.
 */
export function buildDetailedTundalStrut(
  strutLen: number,
  isLower: boolean,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const tg = getTundalStrutGeoCache();
  const grp = new THREE.Group();
  grp.name = 'PashupatiCarvedTundalStrut';

  const wood = mats.carvedSalWoodMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const red = mats.crimsonTrimMat;

  const w = isLower ? 0.25 : 0.21;
  const d = isLower ? 0.26 : 0.22;

  // Proportional relief & bracket scales so short (0.95m-1.12m) & tall (2.4m-3.4m) struts both fit cleanly
  const dScale = Math.min(isLower ? 1.04 : 0.84, strutLen * 0.33);
  const bracketScale = Math.min(isLower ? 0.95 : 0.78, strutLen * 0.30);

  // 1. Chamfered Carved Sal-Wood Beam + Shallow Mandorla Stele Backing + End Console Brackets
  const beam = new THREE.Mesh(new THREE.BoxGeometry(w, strutLen, d), wood);
  beam.castShadow = true;

  const steleHeight = Math.min(strutLen * 0.66, Math.max(0.42, 1.56 * dScale));
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.036, steleHeight, 0.036), wood);
  backTrim.position.set(0, 0, d * 0.50);

  const topBracket = new THREE.Mesh(tg.topScrollGeo, wood);
  topBracket.name = 'TundalTopBracket';
  topBracket.scale.setScalar(bracketScale);
  topBracket.position.set(0, strutLen * 0.50, 0);

  const botBracket = new THREE.Mesh(tg.botScrollGeo, wood);
  botBracket.name = 'TundalBotBracket';
  botBracket.scale.setScalar(bracketScale);
  botBracket.position.set(0, -strutLen * 0.50, 0);

  const footCollar = new THREE.Mesh(
    new THREE.TorusGeometry(isLower ? 0.132 : 0.108, 0.015, 6, 14),
    bronze,
  );
  footCollar.rotation.x = Math.PI * 0.5;
  footCollar.position.set(0, -strutLen * 0.42, 0.015);

  const dropFinial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), bronze);
  dropFinial.scale.set(1, 1.35, 1);
  dropFinial.scale.multiplyScalar(bracketScale);
  dropFinial.position.set(0, strutLen * 0.50 - 0.16 * bracketScale, d * 0.50 + 0.06 * bracketScale);

  grp.add(beam, backTrim, topBracket, botBracket, footCollar, dropFinial);

  // 2. Sculpted High-Relief Ashtamatrika / Salabhanjika Deity Assembly (proud along +Z, zero bracket clipping)
  const deity = new THREE.Group();
  deity.scale.setScalar(dScale);
  deity.position.set(0, 0.0, d * 0.50 + 0.062 * dScale);

  // Double-tier Padmapitha Lotus Base + 5 Front-Facing Cupped Lotus Petals
  const lotusBase = new THREE.Mesh(tg.lotusBaseGeo, bronze);
  lotusBase.name = 'TundalLotusBase';
  lotusBase.position.y = -0.70;
  deity.add(lotusBase);

  for (let p = -2; p <= 2; p++) {
    const a = p * 0.38;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, p % 2 === 0 ? gold : bronze);
    petal.scale.set(0.40, 0.40, 0.36);
    petal.position.set(Math.sin(a) * 0.132, -0.62, Math.cos(a) * 0.132);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = 0.42;
    deity.add(petal);
  }

  // Pleated Crimson Dhoti Skirt, Ornate Golden Mekhala Waist Girdle & Central Golden Patuka Sash
  const dhoti = new THREE.Mesh(tg.dhotiGeo, red);
  dhoti.position.y = -0.56;
  const dhotiSash = new THREE.Mesh(tg.dhotiSashGeo, gold);
  dhotiSash.position.y = -0.56;
  const mekhala = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.017, 6, 16), gold);
  mekhala.rotation.x = Math.PI * 0.5;
  mekhala.position.y = -0.105;
  const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), gold);
  clasp.position.set(0, -0.105, 0.104);
  deity.add(dhoti, dhotiSash, mekhala, clasp);

  // Sculpted Anatomical Torso (closed waist-to-neck mesh), Kanthi Necklace & Shoulder Pauldrons
  const torso = new THREE.Mesh(tg.torsoGeo, gold);
  torso.position.y = -0.11;
  const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.013, 6, 16), bronze);
  necklace.rotation.x = Math.PI * 0.36;
  necklace.position.set(0, 0.285, 0.032);
  const chestPendant = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), gold);
  chestPendant.scale.set(0.9, 1.25, 0.7);
  chestPendant.position.set(0, 0.228, 0.114);
  deity.add(torso, necklace, chestPendant);

  const pauldronGeo = new THREE.SphereGeometry(0.042, 8, 6);
  const armletGeo = new THREE.TorusGeometry(0.030, 0.008, 6, 12);
  const bangleGeo = new THREE.TorusGeometry(0.023, 0.007, 6, 12);
  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Mesh(pauldronGeo, bronze);
    pauldron.scale.set(1.05, 0.78, 1.0);
    pauldron.position.set(sx * 0.118, 0.255, 0.005);
    const armlet = new THREE.Mesh(armletGeo, bronze);
    armlet.rotation.x = Math.PI * 0.45;
    armlet.rotation.y = sx * 0.25;
    armlet.position.set(sx * 0.156, 0.175, 0.030);
    deity.add(pauldron, armlet);
  }

  // Articulated Tapered Arms + Wrist Bangles + Miniature Sculpted Padma Lotus Mudras
  const armR = new THREE.Mesh(tg.armRightGeo, gold);
  armR.position.y = -0.11;
  const armL = new THREE.Mesh(tg.armLeftGeo, gold);
  armL.position.y = -0.11;
  const rightBangle = new THREE.Mesh(bangleGeo, bronze);
  rightBangle.rotation.x = Math.PI * 0.25;
  rightBangle.position.set(0.145, 0.062, 0.104);
  const leftBangle = new THREE.Mesh(bangleGeo, bronze);
  leftBangle.rotation.x = Math.PI * 0.25;
  leftBangle.position.set(-0.130, 0.188, 0.112);
  deity.add(armR, armL, rightBangle, leftBangle);

  // Miniature 3-petal cupped lotus flowers held at each hand tip
  const lotusBudGeo = new THREE.SphereGeometry(0.018, 8, 6);
  for (const [hx, hy, hz, stemRot] of [
    [0.138, 0.052, 0.122, -0.22],
    [-0.120, 0.202, 0.130, 0.22],
  ] as Array<[number, number, number, number]>) {
    const handGroup = new THREE.Group();
    handGroup.position.set(hx, hy, hz);
    handGroup.rotation.z = stemRot;
    const handPalm = new THREE.Mesh(lotusBudGeo, gold);
    handPalm.scale.set(1.1, 0.9, 1.0);
    handGroup.add(handPalm);
    for (let lp = -1; lp <= 1; lp++) {
      const fPetal = new THREE.Mesh(dc.cuppedLotusPetalGeo, lp === 0 ? red : gold);
      fPetal.scale.set(0.24, 0.28, 0.22);
      fPetal.position.set(lp * 0.016, 0.016, 0.012);
      fPetal.rotation.set(0.28, lp * 0.45, 0);
      handGroup.add(fPetal);
    }
    deity.add(handGroup);
  }

  // Carved Cast-Gold Head (with continuous neck), Ears, Kundala Rings, Tilak & Karanda-Mukut Crown
  const head = new THREE.Mesh(tg.headGeo, gold);
  head.name = 'TundalDeityHead';
  head.position.set(0, 0.445, 0.014);
  head.rotation.x = 0.08;
  const earL = new THREE.Mesh(tg.earLeftGeo, gold);
  earL.position.set(-0.086, 0.445, 0.014);
  const earR = new THREE.Mesh(tg.earRightGeo, gold);
  earR.position.set(0.086, 0.445, 0.014);

  const tilak = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), red);
  tilak.scale.set(0.85, 1.35, 0.65);
  tilak.position.set(0, 0.478, 0.114);

  const kundalaGeo = new THREE.TorusGeometry(0.022, 0.007, 6, 12);
  for (const sx of [-1, 1]) {
    const earRing = new THREE.Mesh(kundalaGeo, bronze);
    earRing.rotation.y = Math.PI * 0.5;
    earRing.position.set(sx * 0.095, 0.402, 0.014);
    deity.add(earRing);
  }

  const diademBand = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.010, 6, 16), bronze);
  diademBand.rotation.x = Math.PI * 0.5 + 0.08;
  diademBand.position.set(0, 0.506, 0.018);
  const diademJewel = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), red);
  diademJewel.position.set(0, 0.520, 0.102);

  const crown = new THREE.Mesh(tg.mukutGeo, gold);
  crown.name = 'TundalDeityCrown';
  crown.position.set(0, 0.508, 0.018);
  crown.rotation.x = 0.08;
  deity.add(head, earL, earR, tilak, diademBand, diademJewel, crown);

  // Pierced Prabhamandala Halo Ring + 5 Flame Tips + Kalpavriksha Canopy Arch Framing Behind Crown
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.017, 6, 18), gold);
  halo.position.set(0, 0.50, -0.042);
  deity.add(halo);
  for (let f = -2; f <= 2; f++) {
    const a = f * 0.42;
    const fl = new THREE.Mesh(tg.flameGeo, f === 0 ? gold : bronze);
    fl.position.set(Math.sin(a) * 0.202, 0.50 + Math.cos(a) * 0.202, -0.042);
    fl.rotation.z = -a;
    deity.add(fl);
  }

  const canopy = new THREE.Mesh(tg.canopyArchGeo, wood);
  canopy.position.set(0, 0.77, -0.045);
  deity.add(canopy);

  grp.add(deity);
  return grp;
}

const ELEPHANT_BODY_R = 0.46;
const ELEPHANT_BODY_Z_SCALE = 1.28;
const ELEPHANT_HEAD_R = 0.32;
const ELEPHANT_BORDER_THETA = 1.42;
const ELEPHANT_BORDER_Z_HALF = 0.365;
const ELEPHANT_BORDER_OFFSET = 0.011;
const ELEPHANT_JHUL_OFFSET = 0.019;

function deformElephantBodyLocal(x: number, y: number, z: number): THREE.Vector3 {
  const zn = z / ELEPHANT_BODY_R; // -1 rear .. +1 chest
  const yn = y / ELEPHANT_BODY_R;
  const shoulderSwell = Math.exp(-Math.pow((zn - 0.55) / 0.42, 2)) * 0.055;
  const haunchSwell = Math.exp(-Math.pow((zn + 0.62) / 0.38, 2)) * 0.032;
  const spineArch = yn > 0.2 ? Math.exp(-Math.pow(x / 0.14, 2)) * 0.025 * (1 - Math.abs(zn) * 0.5) : 0;
  const bellyDroop = yn < -0.2 ? -0.025 * Math.cos(zn * Math.PI * 0.45) : 0;
  return new THREE.Vector3(
    x * (0.88 + shoulderSwell * 0.45 + haunchSwell * 0.35),
    y * 0.85 + shoulderSwell * 0.65 + spineArch + bellyDroop,
    z * ELEPHANT_BODY_Z_SCALE,
  );
}

function sampleElephantBodySurface(
  theta: number,
  zLocal: number,
  outwardOffset: number,
): { point: THREE.Vector3; normal: THREE.Vector3 } {
  const maxZ = ELEPHANT_BODY_R * ELEPHANT_BODY_Z_SCALE * 0.992;
  const zClamped = THREE.MathUtils.clamp(zLocal, -maxZ, maxZ);
  const evalAt = (th: number, zl: number) => {
    const z0 = zl / ELEPHANT_BODY_Z_SCALE;
    const rSlice = Math.sqrt(Math.max(0.0001, ELEPHANT_BODY_R * ELEPHANT_BODY_R - z0 * z0));
    return deformElephantBodyLocal(Math.sin(th) * rSlice, Math.cos(th) * rSlice, z0);
  };
  const epsTh = 0.008;
  const epsZ = 0.008;
  const p = evalAt(theta, zClamped);
  const pTh = evalAt(theta + epsTh, zClamped).sub(evalAt(theta - epsTh, zClamped));
  const pZ = evalAt(theta, Math.min(maxZ, zClamped + epsZ)).sub(
    evalAt(theta, Math.max(-maxZ, zClamped - epsZ)),
  );
  // (+Z) x (+theta) points outward from the torso
  const normal = new THREE.Vector3().crossVectors(pZ, pTh).normalize();
  return {
    point: p.clone().addScaledVector(normal, outwardOffset),
    normal,
  };
}

function deformElephantHeadLocal(x: number, y: number, z: number): THREE.Vector3 {
  const xn = x / ELEPHANT_HEAD_R;
  const yn = y / ELEPHANT_HEAD_R;
  const zn = z / ELEPHANT_HEAD_R;
  // Twin prominent Kumbha frontal domes on upper forehead
  const kumbha =
    yn > 0.15 && zn > 0.0
      ? Math.exp(-Math.pow((Math.abs(xn) - 0.36) / 0.32, 2)) *
        Math.exp(-Math.pow((yn - 0.55) / 0.35, 2)) *
        0.048
      : 0;
  // Orbital brow ridges & tapered jaw below cheeks
  const brow =
    zn > 0.25
      ? Math.exp(-Math.pow((Math.abs(xn) - 0.52) / 0.22, 2)) *
        Math.exp(-Math.pow((yn - 0.12) / 0.18, 2)) *
        0.032
      : 0;
  const jawNarrow = yn < -0.2 ? 1.0 + yn * 0.28 : 1.0;
  return new THREE.Vector3(
    x * 0.96 * jawNarrow,
    y * 1.08 + kumbha * 0.65,
    z * 0.98 + kumbha * 0.55 + brow,
  );
}

function sampleElephantHeadSurface(
  yaw: number,
  pitch: number,
  outwardOffset: number,
): { point: THREE.Vector3; normal: THREE.Vector3 } {
  const evalAt = (yw: number, pt: number) => {
    const cp = Math.cos(pt);
    return deformElephantHeadLocal(
      Math.sin(yw) * cp * ELEPHANT_HEAD_R,
      Math.sin(pt) * ELEPHANT_HEAD_R,
      Math.cos(yw) * cp * ELEPHANT_HEAD_R,
    );
  };
  const eps = 0.01;
  const p = evalAt(yaw, pitch);
  const pYaw = evalAt(yaw + eps, pitch).sub(evalAt(yaw - eps, pitch));
  const pPitch = evalAt(yaw, pitch + eps).sub(evalAt(yaw, pitch - eps));
  const normal = new THREE.Vector3().crossVectors(pYaw, pPitch).normalize();
  return {
    point: p.clone().addScaledVector(normal, outwardOffset),
    normal,
  };
}

interface GuardianElephantGeoCache {
  bodyGeo: THREE.BufferGeometry;
  legGeo: THREE.BufferGeometry;
  tailGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  earGeo: THREE.BufferGeometry;
  earLeftGeo: THREE.BufferGeometry;
  earInnerGeo: THREE.BufferGeometry;
  earInnerLeftGeo: THREE.BufferGeometry;
  tuskLeftGeo: THREE.BufferGeometry;
  tuskRightGeo: THREE.BufferGeometry;
  trunkGeo: THREE.BufferGeometry;
  trunkCurve: THREE.CatmullRomCurve3;
  caparisonGeo: THREE.BufferGeometry;
  caparisonBorderGeo: THREE.BufferGeometry;
  caparisonRimGeo: THREE.BufferGeometry;
  spineRibbonGeo: THREE.BufferGeometry;
  girthBeltGeo: THREE.BufferGeometry;
  chestStrapGeo: THREE.BufferGeometry;
  chestBellAnchor: THREE.Vector3;
  diademBandGeo: THREE.BufferGeometry;
  diademCenter: { point: THREE.Vector3; normal: THREE.Vector3 };
  toenailGeo: THREE.BufferGeometry;
}

let cachedElephantGeo: GuardianElephantGeoCache | null = null;

function getGuardianElephantGeoCache(): GuardianElephantGeoCache {
  if (cachedElephantGeo) return cachedElephantGeo;

  // 1. Sculpted Anatomical Elephant Body (32x22): shoulder humps, sloping spine, barrel ribs & haunches
  const bodyGeo = new THREE.SphereGeometry(ELEPHANT_BODY_R, 32, 22);
  const bp = bodyGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const d = deformElephantBodyLocal(bp.getX(i), bp.getY(i), bp.getZ(i));
    bp.setXYZ(i, d.x, d.y, d.z);
  }
  bodyGeo.computeVertexNormals();

  // 2. Sculpted Columnar Elephant Leg (20-seg Lathe: flared foot -> ankle -> knee -> smoothly domed thigh)
  const legPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.158, 0.035),
    new THREE.Vector2(0.132, 0.085),
    new THREE.Vector2(0.118, 0.175),
    new THREE.Vector2(0.128, 0.275),
    new THREE.Vector2(0.122, 0.345),
    new THREE.Vector2(0.142, 0.435),
    new THREE.Vector2(0.134, 0.505),
    new THREE.Vector2(0.114, 0.565),
    new THREE.Vector2(0.078, 0.612),
    new THREE.Vector2(0.0, 0.635),
  ];
  const legGeo = weldLatheSeamNormals(new THREE.LatheGeometry(legPts, 20), 20);

  // 3. Tapered Curved Tail (cleanly arched outside rear haunch without pinching)
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.56, -0.58),
    new THREE.Vector3(0.03, 0.42, -0.66),
    new THREE.Vector3(0.04, 0.25, -0.66),
    new THREE.Vector3(0.03, 0.13, -0.63),
  ]);
  const tailGeo = createTaperedLimbGeometry(
    tailCurve,
    (t) => THREE.MathUtils.lerp(0.038, 0.015, t),
    12,
    8,
  );

  // 4. Sculpted Elephant Head with Twin Frontal Kumbha Domes, Brow Ridges & Cheekbones
  const headGeo = new THREE.SphereGeometry(ELEPHANT_HEAD_R, 26, 20);
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const d = deformElephantHeadLocal(hp.getX(i), hp.getY(i), hp.getZ(i));
    hp.setXYZ(i, d.x, d.y, d.z);
  }
  headGeo.computeVertexNormals();

  // 5. Sculpted Broad Flared Elephant Ear (refined carved profile) + Inner Ridge
  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0.04);
  earShape.bezierCurveTo(0.18, 0.20, 0.34, 0.12, 0.32, -0.10);
  earShape.bezierCurveTo(0.30, -0.26, 0.16, -0.36, 0.04, -0.28);
  earShape.lineTo(0, -0.18);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.020,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.010,
    bevelThickness: 0.009,
    curveSegments: 12,
  });
  earGeo.computeVertexNormals();

  const innerEarShape = new THREE.Shape();
  innerEarShape.moveTo(0.04, 0.0);
  innerEarShape.bezierCurveTo(0.14, 0.10, 0.22, 0.05, 0.21, -0.10);
  innerEarShape.bezierCurveTo(0.18, -0.20, 0.10, -0.25, 0.04, -0.18);
  innerEarShape.closePath();
  const earInnerGeo = new THREE.ExtrudeGeometry(innerEarShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    curveSegments: 10,
  });
  earInnerGeo.computeVertexNormals();

  // 6. Tapered Curved Ivory Tusks
  const makeTusk = (sx: number) =>
    createTaperedLimbGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.125, 0.65, 0.67),
        new THREE.Vector3(sx * 0.175, 0.56, 0.85),
        new THREE.Vector3(sx * 0.165, 0.63, 1.02),
        new THREE.Vector3(sx * 0.125, 0.77, 1.13),
      ]),
      (t) => THREE.MathUtils.lerp(0.038, 0.006, Math.pow(t, 1.15)),
      16,
      10,
    );
  const tuskLeftGeo = makeTusk(-1);
  const tuskRightGeo = makeTusk(1);

  // 7. Muscular S-Curved Tapered Elephant Proboscis Trunk extending forward to cradle Kalash
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.72, 0.72),
    new THREE.Vector3(0, 0.54, 0.88),
    new THREE.Vector3(0, 0.34, 0.95),
    new THREE.Vector3(0, 0.24, 1.01),
    new THREE.Vector3(0, 0.33, 1.12),
    new THREE.Vector3(0, 0.42, 1.10),
  ]);
  const trunkGeo = createTaperedLimbGeometry(
    trunkCurve,
    (t) => THREE.MathUtils.lerp(0.112, 0.042, Math.pow(t, 0.85)),
    24,
    16,
  );

  // 8. Contoured Saddle Caparison (Jhul), Embossed Border & Piping Hugging True Deformed Torso
  const makeCaparisonShell = (
    uSegs: number,
    vSegs: number,
    radOffset: number,
    zHalf: number,
    maxTheta: number,
  ): THREE.BufferGeometry => {
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const z = (v * 2 - 1) * zHalf;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const th = (u * 2 - 1) * maxTheta; // 0 = top spine, +/- = flanks
        const { point } = sampleElephantBodySurface(th, z, radOffset);
        pos.push(point.x, point.y, point.z);
        uvs.push(u, v);
      }
    }
    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = (iv + 1) * stride + iu + 1;
        const d = (iv + 1) * stride + iu;
        idx.push(a, d, b, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const caparisonGeo = makeCaparisonShell(26, 14, ELEPHANT_JHUL_OFFSET, 0.330, 1.33);
  const caparisonBorderGeo = makeCaparisonShell(
    28,
    16,
    ELEPHANT_BORDER_OFFSET,
    ELEPHANT_BORDER_Z_HALF,
    ELEPHANT_BORDER_THETA,
  );

  // Thick gold piping loop along all 4 perimeter hems of caparisonBorderGeo (seals edge gap cleanly)
  const rimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const z = -ELEPHANT_BORDER_Z_HALF + (i / 14) * ELEPHANT_BORDER_Z_HALF * 2;
    rimPts.push(sampleElephantBodySurface(ELEPHANT_BORDER_THETA, z, 0.008).point);
  }
  for (let i = 1; i <= 18; i++) {
    const th = ELEPHANT_BORDER_THETA - (i / 18) * ELEPHANT_BORDER_THETA * 2;
    rimPts.push(sampleElephantBodySurface(th, ELEPHANT_BORDER_Z_HALF, 0.008).point);
  }
  for (let i = 1; i <= 14; i++) {
    const z = ELEPHANT_BORDER_Z_HALF - (i / 14) * ELEPHANT_BORDER_Z_HALF * 2;
    rimPts.push(sampleElephantBodySurface(-ELEPHANT_BORDER_THETA, z, 0.008).point);
  }
  for (let i = 1; i < 18; i++) {
    const th = -ELEPHANT_BORDER_THETA + (i / 18) * ELEPHANT_BORDER_THETA * 2;
    rimPts.push(sampleElephantBodySurface(th, -ELEPHANT_BORDER_Z_HALF, 0.008).point);
  }
  const caparisonRimGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(rimPts, true, 'catmullrom', 0.25),
    96,
    0.011,
    8,
    true,
  );

  // Dorsal spine ribbon hugging the exact top ridge of the crimson blanket
  const spinePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const z = -ELEPHANT_BORDER_Z_HALF + (i / 14) * ELEPHANT_BORDER_Z_HALF * 2;
    spinePts.push(sampleElephantBodySurface(0, z, ELEPHANT_JHUL_OFFSET + 0.006).point);
  }
  const spineRibbonGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(spinePts),
    24,
    0.011,
    8,
    false,
  );

  // Snug closed belly girth strap following the exact deformed cross-section at z = 0
  const girthPts: THREE.Vector3[] = [];
  for (let i = 0; i < 36; i++) {
    const th = (i / 36) * Math.PI * 2;
    girthPts.push(sampleElephantBodySurface(th, 0, 0.008).point);
  }
  const girthBeltGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(girthPts, true),
    48,
    0.018,
    8,
    true,
  );

  // Sweeping chest collar strap from left front blanket hem -> under throat/chest -> right front blanket hem
  const chestSpherePt = (xFrac: number, yFrac: number, outward: number) => {
    const x0 = xFrac * ELEPHANT_BODY_R;
    const y0 = yFrac * ELEPHANT_BODY_R;
    const z0 = Math.sqrt(Math.max(0.0001, ELEPHANT_BODY_R * ELEPHANT_BODY_R - x0 * x0 - y0 * y0));
    const p = deformElephantBodyLocal(x0, y0, z0);
    const n = p.clone().normalize();
    return p.addScaledVector(n, outward);
  };
  const chestPts: THREE.Vector3[] = [
    sampleElephantBodySurface(-ELEPHANT_BORDER_THETA, ELEPHANT_BORDER_Z_HALF - 0.01, 0.010).point,
    chestSpherePt(-0.62, -0.22, 0.010),
    chestSpherePt(-0.34, -0.44, 0.011),
    chestSpherePt(0.0, -0.52, 0.012),
    chestSpherePt(0.34, -0.44, 0.011),
    chestSpherePt(0.62, -0.22, 0.010),
    sampleElephantBodySurface(ELEPHANT_BORDER_THETA, ELEPHANT_BORDER_Z_HALF - 0.01, 0.010).point,
  ];
  const chestStrapCurve = new THREE.CatmullRomCurve3(chestPts);
  const chestStrapGeo = new THREE.TubeGeometry(chestStrapCurve, 32, 0.015, 8, false);
  const chestBellAnchor = chestStrapCurve.getPointAt(0.5);

  // Forehead Shira-Patta gold crown band hugging Kumbha brow (never pokes through skull apex)
  const diademPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const yaw = THREE.MathUtils.lerp(-1.05, 1.05, t);
    const pitch = THREE.MathUtils.lerp(0.36, 0.56, Math.cos(yaw * 1.15));
    diademPts.push(sampleElephantHeadSurface(yaw, pitch, 0.012).point);
  }
  const diademBandGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(diademPts),
    28,
    0.014,
    8,
    false,
  );
  const diademCenter = sampleElephantHeadSurface(0, 0.56, 0.014);

  const toenailGeo = new THREE.SphereGeometry(0.026, 8, 6);
  toenailGeo.scale(1.1, 0.85, 0.65);

  const earLeftGeo = mirrorGeometryX(earGeo);
  const earInnerLeftGeo = mirrorGeometryX(earInnerGeo);

  cachedElephantGeo = {
    bodyGeo,
    legGeo,
    tailGeo,
    headGeo,
    earGeo,
    earLeftGeo,
    earInnerGeo,
    earInnerLeftGeo,
    tuskLeftGeo,
    tuskRightGeo,
    trunkGeo,
    trunkCurve,
    caparisonGeo,
    caparisonBorderGeo,
    caparisonRimGeo,
    spineRibbonGeo,
    girthBeltGeo,
    chestStrapGeo,
    chestBellAnchor,
    diademBandGeo,
    diademCenter,
    toenailGeo,
  };
  return cachedElephantGeo;
}

/**
 * Component 7: Museum-Grade Sculpted Newari Royal Guardian Elephant on a
 * 3-Tier Carved Padmapitha Pedestal, with anatomical body, 4 contoured legs with toenails
 * & ankle bells, twin-Kumbha skull, flared ears with tassels, banded ivory tusks,
 * ringed proboscis trunk holding a 24-seg turned Golden Kalash, and fringed crimson caparison.
 */
export function buildDetailedGuardianElephant(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const eg = getGuardianElephantGeoCache();
  const elephant = new THREE.Group();
  elephant.name = 'PashupatiGuardianElephant';

  const stone = mats.sculptedElephantStoneMat;
  const pedStone = mats.granitePlinthMat;
  const carve = mats.gateBasaltShaftMat;
  const pedCapMat = mats.gateCapitalStoneMat;
  const basalt = mats.blackBasaltMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const ivory = mats.creamPolychromeMat;

  // 1. Carved 3-Tier Padmapitha Pedestal with Corner Pilasters & Ashtamangala Rosettes
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 1.38), pedStone);
  pedBase.position.y = 0.08;
  pedBase.castShadow = true;
  pedBase.receiveShadow = true;

  const pedNeck = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 1.28), pedCapMat);
  pedNeck.position.y = 0.19;

  const pedWaist = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.18), pedStone);
  pedWaist.position.y = 0.29;
  pedWaist.castShadow = true;

  const pedCap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.28), pedCapMat);
  pedCap.position.y = 0.40;
  pedCap.receiveShadow = true;
  elephant.add(pedBase, pedNeck, pedWaist, pedCap);

  // Corner pilasters & side Ashtamangala lotus medallions on pedestal waist
  for (const px of [-0.55, 0.55]) {
    for (const pz of [-0.55, 0.55]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.14), pedCapMat);
      pil.position.set(px, 0.29, pz);
      elephant.add(pil);
    }
  }
  for (let side = 0; side < 4; side++) {
    const dado = buildCarvedBrickDadoPanel(0.56, 0.10, 1, mats);
    const a = (side * Math.PI) / 2;
    dado.position.set(Math.cos(a) * 0.59, 0.29, Math.sin(a) * 0.59);
    dado.rotation.y = -a;
    elephant.add(dado);
  }

  const bY = 0.44;

  const bodyCenterY = bY + 0.60;
  const bodyCenterZ = -0.02;

  // 2. Sculpted Anatomical Body & Whisked Tail (mortar-free carved stone)
  const body = new THREE.Mesh(eg.bodyGeo, stone);
  body.position.set(0, bodyCenterY, bodyCenterZ);
  body.castShadow = true;
  body.receiveShadow = true;

  const tail = new THREE.Mesh(eg.tailGeo, stone);
  tail.position.y = bY;
  const tailTuft = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.10, 8), carve);
  tailTuft.position.set(0.03, bY + 0.11, -0.63);
  elephant.add(body, tail, tailTuft);

  // 3. Four Sculpted Columnar Legs (tucked cleanly under barrel torso) with Toenails & Ankle Bells
  const bellBeadGeo = new THREE.SphereGeometry(0.018, 6, 6);
  const legRingGeo = new THREE.TorusGeometry(0.136, 0.016, 6, 16);
  for (const lx of [-0.225, 0.225]) {
    for (const lz of [-0.31, 0.31]) {
      const leg = new THREE.Mesh(eg.legGeo, stone);
      leg.position.set(lx, bY, lz);
      leg.castShadow = true;

      const anklet = new THREE.Mesh(legRingGeo, gold);
      anklet.rotation.x = Math.PI * 0.5;
      anklet.position.set(lx, bY + 0.095, lz);
      elephant.add(leg, anklet);

      // 6 jingle beads around each anklet
      for (let jb = 0; jb < 6; jb++) {
        const ja = (jb / 6) * Math.PI * 2;
        const bead = new THREE.Mesh(bellBeadGeo, bronze);
        bead.position.set(lx + Math.cos(ja) * 0.146, bY + 0.088, lz + Math.sin(ja) * 0.146);
        elephant.add(bead);
      }

      // 4 carved ivory toenails along the front arc of each foot pad
      for (let tn = 0; tn < 4; tn++) {
        const ta = ((tn - 1.5) / 3) * 0.85;
        const nail = new THREE.Mesh(eg.toenailGeo, ivory);
        nail.position.set(
          lx + Math.sin(ta) * 0.145,
          bY + 0.022,
          lz + Math.cos(ta) * 0.145,
        );
        elephant.add(nail);
      }
    }
  }

  // 4. Contoured Royal Crimson Caparison (Jhul), Embossed Gold Border, Piping, Spine Ridge & Belly Girth
  const jhul = new THREE.Mesh(eg.caparisonGeo, mats.crimsonTrimMat);
  jhul.position.set(0, bodyCenterY, bodyCenterZ);
  jhul.castShadow = true;
  const jhulBorder = new THREE.Mesh(eg.caparisonBorderGeo, gold);
  jhulBorder.position.set(0, bodyCenterY, bodyCenterZ);
  const jhulRim = new THREE.Mesh(eg.caparisonRimGeo, gold);
  jhulRim.position.set(0, bodyCenterY, bodyCenterZ);
  const spineRibbon = new THREE.Mesh(eg.spineRibbonGeo, gold);
  spineRibbon.position.set(0, bodyCenterY, bodyCenterZ);
  elephant.add(jhul, jhulBorder, jhulRim, spineRibbon);

  // Hanging golden bullion fringe tassels anchored flush on border hem + side medallions centered on crimson flank
  const fringeGeo = new THREE.ConeGeometry(0.015, 0.068, 6);
  const fringeKnotGeo = new THREE.SphereGeometry(0.013, 6, 5);
  const zAxis = new THREE.Vector3(0, 0, 1);
  for (const sx of [-1, 1]) {
    const flankSample = sampleElephantBodySurface(sx * 0.82, 0, ELEPHANT_JHUL_OFFSET + 0.008);
    const flankRosette = buildAshtamangalaRosetteMedallion(mats, 0.92);
    flankRosette.position.set(
      flankSample.point.x,
      bodyCenterY + flankSample.point.y,
      bodyCenterZ + flankSample.point.z,
    );
    flankRosette.quaternion.setFromUnitVectors(zAxis, flankSample.normal);
    elephant.add(flankRosette);

    for (let f = 0; f < 6; f++) {
      const fz = -0.28 + (f / 5) * 0.56;
      const hemAnchor = sampleElephantBodySurface(sx * ELEPHANT_BORDER_THETA, fz, ELEPHANT_BORDER_OFFSET);
      const ax = hemAnchor.point.x;
      const ay = bodyCenterY + hemAnchor.point.y;
      const az = bodyCenterZ + hemAnchor.point.z;

      const knot = new THREE.Mesh(fringeKnotGeo, gold);
      knot.position.set(ax, ay, az);

      const tassel = new THREE.Mesh(fringeGeo, f % 2 === 0 ? gold : bronze);
      tassel.rotation.x = Math.PI;
      tassel.position.set(ax + sx * 0.008, ay - 0.032, az);
      elephant.add(knot, tassel);
    }
  }

  // Snug belly girth strap + sweeping front chest collar strap with suspended bronze bell
  const girthBelt = new THREE.Mesh(eg.girthBeltGeo, bronze);
  girthBelt.position.set(0, bodyCenterY, bodyCenterZ);
  const chestStrap = new THREE.Mesh(eg.chestStrapGeo, gold);
  chestStrap.position.set(0, bodyCenterY, bodyCenterZ);
  const chestBellLink = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0045, 6, 12), bronze);
  chestBellLink.position.set(
    eg.chestBellAnchor.x,
    bodyCenterY + eg.chestBellAnchor.y - 0.018,
    bodyCenterZ + eg.chestBellAnchor.z + 0.004,
  );
  chestBellLink.rotation.y = Math.PI * 0.5;
  const chestBell = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.068, 10), bronze);
  chestBell.position.set(
    eg.chestBellAnchor.x,
    bodyCenterY + eg.chestBellAnchor.y - 0.052,
    bodyCenterZ + eg.chestBellAnchor.z + 0.004,
  );
  const chestClapper = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), gold);
  chestClapper.position.set(
    eg.chestBellAnchor.x,
    bodyCenterY + eg.chestBellAnchor.y - 0.086,
    bodyCenterZ + eg.chestBellAnchor.z + 0.004,
  );
  elephant.add(girthBelt, chestStrap, chestBellLink, chestBell, chestClapper);

  // 5. Anatomical Head, Brow Ridges, Front-Visible Expressive Eyes, Flared Ears & Crown Diadem
  const headCenterY = bY + 0.80;
  const headCenterZ = 0.50;
  const head = new THREE.Mesh(eg.headGeo, stone);
  head.position.set(0, headCenterY, headCenterZ);
  head.castShadow = true;
  elephant.add(head);

  // Forehead Shira-Patta Crown Band & Central Crest Medallion flush on brow
  const diadem = new THREE.Mesh(eg.diademBandGeo, gold);
  diadem.position.set(0, headCenterY, headCenterZ);
  const diademRos = buildAshtamangalaRosetteMedallion(mats, 0.62);
  diademRos.position.set(
    eg.diademCenter.point.x,
    headCenterY + eg.diademCenter.point.y,
    headCenterZ + eg.diademCenter.point.z,
  );
  diademRos.quaternion.setFromUnitVectors(zAxis, eg.diademCenter.normal);
  const diademGem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mats.sindoorMat);
  diademGem.scale.set(1.0, 1.25, 0.65);
  diademGem.position
    .copy(diademRos.position)
    .addScaledVector(eg.diademCenter.normal, 0.016);
  diademGem.quaternion.copy(diademRos.quaternion);
  elephant.add(diadem, diademRos, diademGem);

  // Bilateral Front-Visible Lidded Eyes, Ears, Golden Ear Medallions, Tassels & Banded Tusks
  const eyeScleraGeo = new THREE.SphereGeometry(0.027, 12, 10);
  const eyeIrisGeo = new THREE.SphereGeometry(0.017, 10, 8);
  const eyeHighlightGeo = new THREE.SphereGeometry(0.0055, 6, 6);
  const upperLidGeo = new THREE.TorusGeometry(0.030, 0.0075, 8, 12, Math.PI);
  const lowerLidGeo = new THREE.TorusGeometry(0.028, 0.0055, 6, 10, Math.PI);
  const tuskCollarGeo = new THREE.TorusGeometry(0.044, 0.012, 6, 12);
  const tuskBandGeo = new THREE.TorusGeometry(0.031, 0.008, 6, 12);

  for (const sx of [-1, 1] as const) {
    // Expressive front-3/4 eye assembly mounted flush on orbital cheek surface
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(sx * 0.168, headCenterY + 0.052, headCenterZ + 0.260);
    eyeGrp.rotation.y = sx * 0.48;

    const sclera = new THREE.Mesh(eyeScleraGeo, ivory);
    sclera.scale.set(1.12, 0.82, 0.78);

    const iris = new THREE.Mesh(eyeIrisGeo, basalt);
    iris.position.set(0, 0, 0.012);

    const catchlight = new THREE.Mesh(eyeHighlightGeo, ivory);
    catchlight.position.set(sx * 0.004, 0.005, 0.025);

    const upperLid = new THREE.Mesh(upperLidGeo, carve);
    upperLid.position.set(0, 0.004, 0.005);

    const lowerLid = new THREE.Mesh(lowerLidGeo, carve);
    lowerLid.rotation.z = Math.PI;
    lowerLid.position.set(0, -0.003, 0.005);

    eyeGrp.add(sclera, iris, catchlight, upperLid, lowerLid);
    elephant.add(eyeGrp);

    // Flared Sculpted Ear + Inner Auricle + Golden Ear Medallion + Tassel seated flush on lobe
    const earGrp = new THREE.Group();
    earGrp.position.set(sx * 0.24, bY + 0.88, 0.42);
    earGrp.rotation.y = sx * -0.46;
    const outerEar = new THREE.Mesh(sx < 0 ? eg.earLeftGeo : eg.earGeo, stone);
    const innerEar = new THREE.Mesh(sx < 0 ? eg.earInnerLeftGeo : eg.earInnerGeo, carve);
    innerEar.position.set(sx * 0.03, -0.02, 0.025);
    const earStud = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), gold);
    earStud.position.set(sx * 0.10, -0.18, 0.034);
    const earTassel = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.078, 8), mats.crimsonTrimMat);
    earTassel.rotation.x = Math.PI;
    earTassel.position.set(sx * 0.10, -0.238, 0.034);
    earGrp.add(outerEar, innerEar, earStud, earTassel);
    elephant.add(earGrp);

    // Sculpted Tapered Tusk + Fleshy Collar + Twin Gilded Danta-Bandha Tusk Rings
    const tuskMesh = new THREE.Mesh(sx < 0 ? eg.tuskLeftGeo : eg.tuskRightGeo, ivory);
    tuskMesh.position.y = bY;
    tuskMesh.castShadow = true;
    const sheath = new THREE.Mesh(tuskCollarGeo, carve);
    sheath.position.set(sx * 0.125, bY + 0.64, 0.68);
    sheath.rotation.x = -0.25;
    const band1 = new THREE.Mesh(tuskBandGeo, gold);
    band1.position.set(sx * 0.172, bY + 0.565, 0.86);
    band1.rotation.x = 0.15;
    const band2 = new THREE.Mesh(tuskBandGeo, gold);
    band2.scale.setScalar(0.84);
    band2.position.set(sx * 0.162, bY + 0.645, 1.02);
    band2.rotation.x = -0.65;
    elephant.add(tuskMesh, sheath, band1, band2);
  }

  // 6. Muscular Ringed S-Curved Trunk Holding a 24-Seg Turned Golden Kalash Urn Forward
  const trunk = new THREE.Mesh(eg.trunkGeo, stone);
  trunk.position.y = bY;
  trunk.castShadow = true;
  elephant.add(trunk);

  // 8 subtle skin-fold wrinkle rings hugging the outer curve of the trunk (smooth sculpted stone)
  for (let w = 1; w <= 8; w++) {
    const t = 0.14 + ((w - 1) / 7) * 0.54;
    const pt = eg.trunkCurve.getPointAt(t);
    const tan = eg.trunkCurve.getTangentAt(t);
    const rad = THREE.MathUtils.lerp(0.112, 0.042, Math.pow(t, 0.85)) - 0.002;
    const fold = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.0065, 6, 16), carve);
    fold.position.set(pt.x, bY + pt.y, pt.z);
    fold.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
    elephant.add(fold);
  }

  // 24-Segment Turned Golden Kalash Cradled Cleanly Forward on Upturned Trunk Tip
  const heldCradle = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 6, 14), bronze);
  heldCradle.rotation.x = Math.PI * 0.5 + 0.05;
  heldCradle.position.set(0, bY + 0.42, 1.10);
  const heldKalash = new THREE.Mesh(dc.miniKalashGeo, gold);
  heldKalash.scale.setScalar(0.95);
  heldKalash.rotation.x = 0.05;
  heldKalash.position.set(0, bY + 0.43, 1.105);
  heldKalash.castShadow = true;
  const heldBelCollar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.010, 6, 16), bronze);
  heldBelCollar.rotation.x = Math.PI * 0.5 + 0.05;
  heldBelCollar.position.set(0, bY + 0.525, 1.11);
  elephant.add(heldCradle, heldKalash, heldBelCollar);

  return elephant;
}

interface DvarapalaGeoCache {
  padmaDrumGeo: THREE.BufferGeometry;
  legLeftGeo: THREE.BufferGeometry;
  legRightGeo: THREE.BufferGeometry;
  footGeo: THREE.BufferGeometry;
  dhotiGeo: THREE.BufferGeometry;
  dhotiHemGeo: THREE.BufferGeometry;
  dhotiSashGeo: THREE.BufferGeometry;
  mekhalaGeo: THREE.BufferGeometry;
  festoonLeftGeo: THREE.BufferGeometry;
  festoonLeftInnerGeo: THREE.BufferGeometry;
  festoonRightGeo: THREE.BufferGeometry;
  festoonRightInnerGeo: THREE.BufferGeometry;
  festoonLeftBeads: THREE.Vector3[];
  festoonRightBeads: THREE.Vector3[];
  festoonLeftDropPos: THREE.Vector3;
  festoonRightDropPos: THREE.Vector3;
  beltBeadPositions: THREE.Vector3[];
  beltAnchorPositions: THREE.Vector3[];
  torsoGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  earLeftGeo: THREE.BufferGeometry;
  earRightGeo: THREE.BufferGeometry;
  mukutGeo: THREE.BufferGeometry;
  gadaHeadGeo: THREE.BufferGeometry;
  gadaShaftGeo: THREE.BufferGeometry;
  patakaRibbonGeo: THREE.BufferGeometry;
  patakaRibbonLeftGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
  yajnoLeftPrimaryGeo: THREE.BufferGeometry;
  yajnoLeftBraidGeo: THREE.BufferGeometry;
  yajnoRightPrimaryGeo: THREE.BufferGeometry;
  yajnoRightBraidGeo: THREE.BufferGeometry;
  yajnoLeftBeads: THREE.Vector3[];
  yajnoRightBeads: THREE.Vector3[];
  yajnoLeftKnotPos: THREE.Vector3;
  yajnoRightKnotPos: THREE.Vector3;
  yajnoLeftHipPos: THREE.Vector3;
  yajnoRightHipPos: THREE.Vector3;
  haraNecklaceGeo: THREE.BufferGeometry;
  haraDropPositions: THREE.Vector3[];
  chestMedallionPos: THREE.Vector3;
  palmGeo: THREE.BufferGeometry;
  armMacePosGeo: THREE.BufferGeometry;
  armMaceNegGeo: THREE.BufferGeometry;
  armAbhayaPosGeo: THREE.BufferGeometry;
  armAbhayaNegGeo: THREE.BufferGeometry;
}

let cachedDvarapalaGeo: DvarapalaGeoCache | null = null;

/**
 * Evaluates the exact outer surface of the Dvarapala torso (torso.position.y = baseY + 0.63)
 * in baseY-local coordinates so Yajnopavita & Hara ornaments hug the silver chest with zero clipping.
 */
function evalDvarapalaTorsoSurface(v: number, theta: number, extraOut = 0): THREE.Vector3 {
  const height = 0.72;
  const waistRadius = 0.195;
  const hipRadius = 0.220;
  const chestRadius = 0.265;
  const shoulderRadius = 0.285;
  const neckRadius = 0.095;
  const bustProjection = 0.028;

  const y = 0.63 + v * height;
  let rx: number;
  let rz: number;
  if (v < 0.28) {
    const t = v / 0.28;
    rx = THREE.MathUtils.lerp(hipRadius, waistRadius, Math.sin(t * Math.PI * 0.5));
    rz = rx * 0.72;
  } else if (v < 0.68) {
    const t = (v - 0.28) / 0.40;
    rx = THREE.MathUtils.lerp(waistRadius, chestRadius, t * t * (3 - 2 * t));
    rz = rx * 0.70;
  } else if (v < 0.86) {
    const t = (v - 0.68) / 0.18;
    rx = THREE.MathUtils.lerp(chestRadius, shoulderRadius, Math.sin(t * Math.PI * 0.5));
    rz = THREE.MathUtils.lerp(chestRadius * 0.70, shoulderRadius * 0.54, t);
  } else {
    const t = (v - 0.86) / 0.14;
    rx = THREE.MathUtils.lerp(shoulderRadius, neckRadius, Math.pow(t, 0.75));
    rz = THREE.MathUtils.lerp(shoulderRadius * 0.54, neckRadius, Math.pow(t, 0.75));
  }

  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const backCurveZ = Math.sin(v * Math.PI) * 0.015;
  let x = sinT * rx;
  let z = backCurveZ + cosT * rz;

  if (cosT > 0.05) {
    const bustYWeight = Math.exp(-Math.pow((v - 0.58) / 0.13, 2));
    const xSpread = Math.abs(sinT);
    const bustXWeight = Math.exp(-Math.pow((xSpread - 0.42) / 0.28, 2));
    z += bustYWeight * bustXWeight * bustProjection * Math.pow(cosT, 1.2);

    const sashDist = Math.abs(v - (0.30 + (sinT + 0.6) * 0.34));
    const sashRidge = Math.exp(-Math.pow(sashDist / 0.035, 2)) * Math.max(0, cosT);
    z += sashRidge * 0.008;
  }
  if (cosT < -0.25 && v > 0.1 && v < 0.85) {
    const spineDip = Math.exp(-Math.pow(sinT / 0.16, 2)) * (-cosT);
    z += spineDip * 0.012;
  }

  // Push outward along horizontal radial normal (plus slight Y lift near shoulder crest)
  const nx = sinT;
  const nz = cosT;
  const nLen = Math.hypot(nx, nz) || 1;
  x += (nx / nLen) * extraOut;
  z += (nz / nLen) * extraOut;
  const shoulderLift = v > 0.82 ? ((v - 0.82) / 0.18) * extraOut * 0.85 : 0;
  return new THREE.Vector3(x, y + shoulderLift, z);
}

/**
 * Evaluates the exact outer surface of the crimson Dhoti (dhoti.position.y = baseY + 0.25)
 * in baseY-local coordinates so Mekhala belt, Urudama thigh festoons, sash & hem fit with zero clipping.
 */
function evalDvarapalaDhotiSurface(v: number, theta: number, extraOut = 0): THREE.Vector3 {
  const height = 0.46;
  const ankleRadius = 0.245;
  const hipRadius = 0.275;
  const waistRadius = 0.215;
  const pleatCount = 6;
  const thighSep = 0.022;

  const y = 0.25 + v * height;
  let rx: number;
  if (v < 0.14) {
    rx = THREE.MathUtils.lerp(ankleRadius * 0.94, ankleRadius, v / 0.14);
  } else if (v < 0.78) {
    const t = (v - 0.14) / 0.64;
    rx = THREE.MathUtils.lerp(ankleRadius, hipRadius, Math.pow(t, 0.85));
  } else {
    const t = (v - 0.78) / 0.22;
    rx = THREE.MathUtils.lerp(hipRadius, waistRadius, t * t * (3 - 2 * t));
  }
  const rz = rx * 0.74;

  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const legPresence = Math.sin(Math.min(1, v / 0.88) * Math.PI) * Math.abs(cosT);
  const legSeparationDip = -Math.exp(-Math.pow(sinT / 0.15, 2)) * thighSep * 1.35 * legPresence;
  const thighSwell = Math.exp(-Math.pow((Math.abs(sinT) - 0.48) / 0.27, 2)) * thighSep * 1.12 * legPresence;
  const drapeArch = Math.sin((v * 4.5 - 0.28 * (1.0 - Math.abs(sinT))) * Math.PI);
  const waveFold = drapeArch * 0.0044 * Math.sin(v * Math.PI) * Math.max(0, cosT);
  const centerPleatMask = Math.exp(-Math.pow(sinT / 0.25, 2)) * Math.max(0, cosT) * (1 - v * 0.22);
  const centerPleatRipples = Math.cos(sinT * Math.PI * pleatCount * 3.4) * 0.0115 * centerPleatMask;
  const sideGather =
    Math.exp(-Math.pow((Math.abs(sinT) - 0.82) / 0.17, 2)) *
    Math.cos(sinT * 20.0) *
    0.0048 *
    (1 - v * 0.35);

  let x = sinT * (rx + thighSwell * 0.24);
  let z = cosT * rz + Math.sign(cosT) * (legSeparationDip + thighSwell + waveFold + centerPleatRipples + sideGather);

  const nLen = Math.hypot(sinT, cosT) || 1;
  x += (sinT / nLen) * extraOut;
  z += (cosT / nLen) * extraOut;
  return new THREE.Vector3(x, y, z);
}

/**
 * Generates a high-resolution classical Newari/Malla carved cast-gold Dvarapala head
 * with smooth C1 cheek/jaw contours (zero horizontal fold creases), broad serene
 * arched brows, lotus-petal meditative eyelids, crisp aquiline nose, and full sculpted lips.
 */
function createCarvedDvarapalaHeadGeo(
  latSegs = 72,
  lonSegs = 80,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  for (let iy = 0; iy <= latSegs; iy++) {
    const v = iy / latSegs; // 0 = neck base, 1 = crown top
    const y = -0.172 + v * 0.342; // [-0.172 .. +0.170]

    // C1-smooth neck-to-jaw-to-cranium profile (no piecewise corner creases across cheeks!)
    const nt = THREE.MathUtils.clamp(v / 0.18, 0, 1);
    const trivali = Math.sin(nt * Math.PI * 2.0) * 0.0014 * (1 - smoothstep(0.10, 0.18, v));
    const neckRx = THREE.MathUtils.lerp(0.068, 0.080, nt) + trivali;
    const neckRz = THREE.MathUtils.lerp(0.066, 0.082, nt) + trivali;

    const hv = THREE.MathUtils.clamp((v - 0.13) / 0.87, 0, 1);
    const oval = Math.sin(Math.pow(hv, 0.80) * Math.PI);
    const jawTaper = 0.78 + 0.22 * smoothstep(0.04, 0.52, hv);
    const headRx = 0.123 * Math.pow(Math.max(0.0, oval), 0.72) * jawTaper + 0.005 * (1 - hv);
    const headRz = 0.132 * Math.pow(Math.max(0.0, oval), 0.72) * jawTaper + 0.005 * (1 - hv);

    const headBlend = smoothstep(0.11, 0.22, v);
    const rx = THREE.MathUtils.lerp(neckRx, headRx, headBlend);
    const rz = THREE.MathUtils.lerp(neckRz, headRz, headBlend);

    for (let ix = 0; ix <= lonSegs; ix++) {
      const u = ix / lonSegs;
      const theta = (u - 0.5) * Math.PI * 2; // 0 = front (+Z)
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let x = sinT * rx;
      let z = cosT * rz;

      // Smooth classical Newari facial relief on front hemisphere (well-resolved relative to dv = 0.0139)
      if (cosT > 0.04 && v >= 0.15 && v <= 0.90) {
        const frontMask = Math.pow(Math.max(0, cosT), 1.32);
        const vMask = smoothstep(0.16, 0.22, v) * (1 - smoothstep(0.84, 0.91, v));
        const xAbs = Math.abs(sinT);

        // Soft full malar cheeks (no sharp crease!)
        const cheekWeight =
          Math.exp(-Math.pow((v - 0.470) / 0.092, 2)) *
          Math.exp(-Math.pow((xAbs - 0.37) / 0.22, 2));
        z += cheekWeight * 0.011 * vMask;
        x += Math.sign(sinT) * cheekWeight * 0.003 * vMask;

        // Gentle orbital plane & serene lotus-petal (Padmapalasha) sculpted eyelids
        const socketWeight =
          Math.exp(-Math.pow((v - 0.562) / 0.056, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.15, 2));
        z -= socketWeight * 0.0095;

        const eyeNormX = (xAbs - 0.28) / 0.11;
        const eyeArch = Math.max(0, 1 - eyeNormX * eyeNormX);
        const upperLid =
          Math.exp(-Math.pow((v - (0.562 + 0.008 * eyeArch)) / 0.018, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.102, 2));
        const eyeDome =
          Math.exp(-Math.pow((v - 0.553) / 0.020, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.095, 2));
        const lowerLid =
          Math.exp(-Math.pow((v - 0.530) / 0.018, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.092, 2));
        const lidParting =
          Math.exp(-Math.pow((v - (0.546 + 0.002 * eyeArch)) / 0.011, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.092, 2));
        z += upperLid * 0.010 + eyeDome * 0.008 + lowerLid * 0.0065 - lidParting * 0.0042;

        // Noble arched Newari brow ridge flowing cleanly into the nasal bridge
        const browY = 0.630 - 0.018 * Math.pow((xAbs - 0.26) / 0.24, 2);
        const browWeight =
          Math.exp(-Math.pow((v - browY) / 0.020, 2)) *
          Math.exp(-Math.pow((xAbs - 0.265) / 0.21, 2));
        z += browWeight * 0.011;

        // Classical straight aquiline nasal bridge, rounded tip, nostril wings & soft philtrum
        const bridgeMask = smoothstep(0.415, 0.468, v) * (1 - smoothstep(0.590, 0.642, v));
        const noseBridge = bridgeMask * Math.exp(-Math.pow(xAbs / 0.078, 2));
        const noseTip =
          Math.exp(-Math.pow((v - 0.442) / 0.032, 2)) * Math.exp(-Math.pow(xAbs / 0.088, 2));
        const nostrilFlare =
          Math.exp(-Math.pow((v - 0.432) / 0.022, 2)) *
          Math.exp(-Math.pow((xAbs - 0.104) / 0.052, 2));
        const philtrum =
          Math.exp(-Math.pow((v - 0.394) / 0.020, 2)) * Math.exp(-Math.pow(xAbs / 0.042, 2));
        z += noseBridge * 0.022 + noseTip * 0.023 + nostrilFlare * 0.0105 - philtrum * 0.0035;

        // Full sculpted mouth mound, cupid's bow upper lip, serene parting line, rounded lower lip & chin
        const mouthMound =
          Math.exp(-Math.pow((v - 0.338) / 0.052, 2)) * Math.exp(-Math.pow(xAbs / 0.195, 2));
        const bowArch = 0.004 * Math.cos(Math.min(1, xAbs / 0.12) * Math.PI);
        const upperLip =
          Math.exp(-Math.pow((v - (0.358 + bowArch * 0.5)) / 0.020, 2)) *
          Math.exp(-Math.pow(xAbs / 0.145, 2));
        const smileLift = 0.004 * Math.pow(Math.min(1, xAbs / 0.15), 2);
        const lipCrease =
          Math.exp(-Math.pow((v - (0.338 + smileLift)) / 0.011, 2)) *
          Math.exp(-Math.pow(xAbs / 0.140, 2));
        const lowerLip =
          Math.exp(-Math.pow((v - 0.314) / 0.021, 2)) * Math.exp(-Math.pow(xAbs / 0.122, 2));
        const chinCleft =
          Math.exp(-Math.pow((v - 0.282) / 0.020, 2)) * Math.exp(-Math.pow(xAbs / 0.145, 2));
        const chinWeight =
          Math.exp(-Math.pow((v - 0.236) / 0.048, 2)) * Math.exp(-Math.pow(xAbs / 0.21, 2));
        z +=
          (mouthMound * 0.0095 +
            upperLip * 0.0115 -
            lipCrease * 0.0068 +
            lowerLip * 0.0125 -
            chinCleft * 0.0055 +
            chinWeight * 0.0175) *
          vMask;

        // Smooth forehead plane
        const foreheadWeight = Math.exp(-Math.pow((v - 0.722) / 0.11, 2)) * frontMask;
        z += foreheadWeight * 0.009;
      }

      if (iy === latSegs) {
        x = 0;
        z = 0;
      }
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = lonSegs + 1;
  for (let iy = 0; iy < latSegs; iy++) {
    for (let ix = 0; ix < lonSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix + 1;
      const d = (iy + 1) * stride + ix;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getDvarapalaGeoCache(): DvarapalaGeoCache {
  if (cachedDvarapalaGeo) return cachedDvarapalaGeo;

  // 1. Turned 28-seg Aged-Bronze Padmapitha Throne Drum
  const pdPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.36, 0.028),
    new THREE.Vector2(0.24, 0.075),
    new THREE.Vector2(0.22, 0.115),
    new THREE.Vector2(0.31, 0.175),
    new THREE.Vector2(0.33, 0.205),
    new THREE.Vector2(0.0, 0.205),
  ];
  const padmaDrumGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pdPts, 28), 28);

  // 2. Sculpted Calves, Ankles & Contoured Anatomical Foot
  const legLeftGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.125, 0.42, 0.01),
      new THREE.Vector3(-0.122, 0.24, 0.015),
      new THREE.Vector3(-0.118, 0.05, 0.005),
    ]),
    (t) => 0.072 - 0.018 * t + 0.014 * Math.sin(t * Math.PI * 0.85),
    12,
    12,
  );
  const legRightGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.125, 0.42, 0.01),
      new THREE.Vector3(0.122, 0.24, 0.015),
      new THREE.Vector3(0.118, 0.05, 0.005),
    ]),
    (t) => 0.072 - 0.018 * t + 0.014 * Math.sin(t * Math.PI * 0.85),
    12,
    12,
  );

  // Sculpted anatomical foot (flat sole at y=0, high instep arch, broad forefoot)
  const footGeo = new THREE.SphereGeometry(0.055, 16, 12);
  const fp = footGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    let x = fp.getX(i);
    let y = fp.getY(i);
    let z = fp.getZ(i);
    const zNorm = z / 0.055; // -1 heel .. +1 toe base
    const widthScale = zNorm > 0 ? 1.02 + zNorm * 0.16 : 0.84;
    x *= widthScale;
    z *= 1.72;
    if (y < 0) {
      y *= 0.16; // flat sole resting firmly on throne
    } else {
      const archSlope = 0.68 - Math.max(0, zNorm) * 0.26;
      y *= archSlope;
    }
    fp.setXYZ(i, x, y + 0.008, z);
  }
  footGeo.computeVertexNormals();

  // 3. Pleated Crimson Paridhana Dhoti + Surface-Hugging Belt, Hem, Sash & Detailed Thigh Festoons
  const dhotiGeo = createSculptedDhotiGeometry({
    height: 0.46,
    ankleRadius: 0.245,
    hipRadius: 0.275,
    waistRadius: 0.215,
    pleatCount: 6,
    hipShiftX: 0,
    thighSeparation: 0.022,
  });

  // Closed golden Mekhala belt tube hugging the waist of the dhoti (v = 0.93)
  const beltPts: THREE.Vector3[] = [];
  for (let i = 0; i < 36; i++) {
    const th = (i / 36) * Math.PI * 2 - Math.PI;
    beltPts.push(evalDvarapalaDhotiSurface(0.93, th, 0.012));
  }
  const mekhalaGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beltPts, true), 44, 0.021, 8, true);

  const beltBeadPositions: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) {
    const th = (i / 24) * Math.PI * 2 - Math.PI;
    if (Math.abs(th) < 0.18) continue; // clear of Kirtimukha central clasp
    beltBeadPositions.push(evalDvarapalaDhotiSurface(0.93, th, 0.032));
  }

  // Lower golden brocade hem border hugging v = 0.03 all around the red dhoti
  const hemPts: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i++) {
    const th = (i / 40) * Math.PI * 2 - Math.PI;
    hemPts.push(evalDvarapalaDhotiSurface(0.03, th, 0.008));
  }
  const dhotiHemGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPts, true), 48, 0.011, 8, true);

  // Central pleated golden brocade Kachcha sash draping down front center (theta = 0, v = 0.89 -> 0.04)
  const sashPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const v = THREE.MathUtils.lerp(0.89, 0.04, i / 14);
    sashPts.push(evalDvarapalaDhotiSurface(v, 0, 0.010));
  }
  const dhotiSashGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3(sashPts),
    (t) => THREE.MathUtils.lerp(0.018, 0.028, Math.sin(t * Math.PI * 0.72)),
    18,
    8,
  );
  dhotiSashGeo.scale(1.65, 1.0, 0.45);
  dhotiSashGeo.computeVertexNormals();

  // Detailed Twin Urudama Thigh Festoons (primary + inner filigree chain + beads + hanging drop)
  const buildFestoon = (side: -1 | 1) => {
    const thStart = side * 0.24;
    const thMid = side * 0.66;
    const thEnd = side * 1.12;
    const primaryPts: THREE.Vector3[] = [];
    const innerPts: THREE.Vector3[] = [];
    const beadPts: THREE.Vector3[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const th = THREE.MathUtils.lerp(thStart, thEnd, t);
      const sag = Math.sin(t * Math.PI);
      const vPrim = 0.92 - sag * 0.44;
      const vInner = 0.92 - sag * 0.31;
      primaryPts.push(evalDvarapalaDhotiSurface(vPrim, th, 0.012));
      innerPts.push(evalDvarapalaDhotiSurface(vInner, th, 0.011));
    }
    for (let b = 1; b <= 7; b++) {
      const t = b / 8;
      const th = THREE.MathUtils.lerp(thStart, thEnd, t);
      const sag = Math.sin(t * Math.PI);
      const vPrim = 0.92 - sag * 0.44;
      beadPts.push(evalDvarapalaDhotiSurface(vPrim, th, 0.020));
    }
    const primaryGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(primaryPts), 22, 0.0095, 7, false);
    const innerGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerPts), 18, 0.0055, 6, false);
    const dropPos = evalDvarapalaDhotiSurface(0.46, thMid, 0.015);
    const anchorStart = evalDvarapalaDhotiSurface(0.92, thStart, 0.024);
    const anchorEnd = evalDvarapalaDhotiSurface(0.92, thEnd, 0.024);
    return { primaryGeo, innerGeo, beadPts, dropPos, anchorStart, anchorEnd };
  };

  const festL = buildFestoon(-1);
  const festR = buildFestoon(1);
  const beltAnchorPositions = [festL.anchorStart, festL.anchorEnd, festR.anchorStart, festR.anchorEnd];

  // 4. Anatomical Repoussé Silver Torso (broad shoulders, pectoral modeling, narrow waist)
  const torsoGeo = createSculptedTorsoGeometry({
    height: 0.72,
    waistRadius: 0.195,
    hipRadius: 0.220,
    chestRadius: 0.265,
    shoulderRadius: 0.285,
    neckRadius: 0.095,
    bustProjection: 0.028,
    tribhangaSway: 0.0,
    isChild: false,
  });

  // 5. Classical Carved Cast-Gold Head + Sculpted Ears
  const headGeo = createCarvedDvarapalaHeadGeo();
  const makeEarGeo = (sx: -1 | 1) => {
    const earShape = new THREE.Shape();
    earShape.moveTo(0, 0.036);
    earShape.bezierCurveTo(sx * 0.026, 0.042, sx * 0.032, 0.010, sx * 0.022, -0.022);
    earShape.bezierCurveTo(sx * 0.018, -0.046, sx * 0.006, -0.056, 0, -0.042);
    earShape.closePath();
    const ear = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 10,
    });
    ear.translate(0, 0, -0.008);
    ear.computeVertexNormals();
    return ear;
  };
  const earLeftGeo = makeEarGeo(-1);
  const earRightGeo = makeEarGeo(1);

  // 6. Multi-tiered 24-seg Ratna-Mukut Crown
  const mkPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.148, 0.0),
    new THREE.Vector2(0.168, 0.045),
    new THREE.Vector2(0.142, 0.085),
    new THREE.Vector2(0.154, 0.130),
    new THREE.Vector2(0.112, 0.205),
    new THREE.Vector2(0.122, 0.245),
    new THREE.Vector2(0.070, 0.335),
    new THREE.Vector2(0.080, 0.365),
    new THREE.Vector2(0.032, 0.435),
    new THREE.Vector2(0.0, 0.495),
  ];
  const mukutGeo = weldLatheSeamNormals(new THREE.LatheGeometry(mkPts, 24), 24);

  // 7. Fluted Lotus-Bulb Golden Gada Mace Head (24-seg melon-ribbed Lathe)
  const ghPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.068, 0.025),
    new THREE.Vector2(0.045, 0.055),
    new THREE.Vector2(0.122, 0.115),
    new THREE.Vector2(0.138, 0.185),
    new THREE.Vector2(0.108, 0.255),
    new THREE.Vector2(0.048, 0.305),
    new THREE.Vector2(0.062, 0.335),
    new THREE.Vector2(0.034, 0.365),
  ];
  const gadaHeadGeo = new THREE.LatheGeometry(ghPts, 24);
  const gp = gadaHeadGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i);
    const y = gp.getY(i);
    const z = gp.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.04 && y > 0.06 && y < 0.29) {
      const ang = Math.atan2(z, x);
      const flute = 1.0 + 0.075 * Math.cos(ang * 10.0) * Math.sin(((y - 0.06) / 0.23) * Math.PI);
      gp.setXYZ(i, x * flute, y, z * flute);
    }
  }
  gadaHeadGeo.computeVertexNormals();
  weldLatheSeamNormals(gadaHeadGeo, 24);

  const gadaShaftPts = [
    new THREE.Vector2(0.030, 0.0),
    new THREE.Vector2(0.036, 0.18),
    new THREE.Vector2(0.026, 0.45),
    new THREE.Vector2(0.040, 0.56),
    new THREE.Vector2(0.026, 0.68),
    new THREE.Vector2(0.024, 1.04),
    new THREE.Vector2(0.046, 1.10),
    new THREE.Vector2(0.028, 1.15),
    new THREE.Vector2(0.012, 1.24),
    new THREE.Vector2(0.0, 1.32),
  ];
  const gadaShaftGeo = weldLatheSeamNormals(new THREE.LatheGeometry(gadaShaftPts, 18), 18);

  // 8. Graceful 3D Swept Silk Pataka Ear Ribbon Sash
  const patakaRibbonGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.085, 0.018, -0.012),
      new THREE.Vector3(0.145, -0.065, -0.025),
      new THREE.Vector3(0.125, -0.175, -0.018),
      new THREE.Vector3(0.075, -0.285, 0.008),
    ]),
    (t) => THREE.MathUtils.lerp(0.024, 0.009, Math.pow(t, 0.9)),
    18,
    10,
  );
  patakaRibbonGeo.scale(1.0, 1.0, 0.42);
  patakaRibbonGeo.computeVertexNormals();
  const patakaRibbonLeftGeo = mirrorGeometryX(patakaRibbonGeo);

  const flameGeo = createNewariFlameGeo(0.115, 0.044, 0.018);

  // 9. Exact Surface-Hugging Braided Yajnopavita Sacred Thread (zero torso clipping!)
  const buildYajno = (s: number) => {
    // s = 1 -> drapes from left shoulder (-X) across chest (+Z) to right hip (+X), then around back (-Z)
    const anchors: Array<[number, number]> = [
      [0.86, -s * Math.PI * 0.46], // top of shoulder near collar
      [0.74, -s * Math.PI * 0.24], // upper chest / clavicle
      [0.54, -s * Math.PI * 0.02], // sternum center
      [0.32, s * Math.PI * 0.22],  // lower right ribs
      [0.10, s * Math.PI * 0.48],  // right hip above Mekhala
      [0.26, s * Math.PI * 0.78],  // right lower back
      [0.52, Math.PI],             // mid-back spine
      [0.76, -s * Math.PI * 0.72], // left scapula
    ];
    const densePts: THREE.Vector3[] = [];
    const nSegs = 40;
    for (let i = 0; i < nSegs; i++) {
      const u = (i / nSegs) * anchors.length;
      const idx0 = Math.floor(u) % anchors.length;
      const idx1 = (idx0 + 1) % anchors.length;
      const f = u - Math.floor(u);
      const sf = f * f * (3 - 2 * f);
      const v = THREE.MathUtils.lerp(anchors[idx0][0], anchors[idx1][0], sf);
      // Shortest angular interpolation on [-PI, PI]
      let dTh = anchors[idx1][1] - anchors[idx0][1];
      while (dTh > Math.PI) dTh -= Math.PI * 2;
      while (dTh < -Math.PI) dTh += Math.PI * 2;
      const th = anchors[idx0][1] + dTh * sf;
      densePts.push(evalDvarapalaTorsoSurface(v, th, 0.014));
    }
    const primaryCurve = new THREE.CatmullRomCurve3(densePts, true);
    const primaryGeo = new THREE.TubeGeometry(primaryCurve, 64, 0.010, 8, true);

    // Companion twisted braided strand spiraling slightly outside the primary cord
    const braidPts: THREE.Vector3[] = [];
    const bSegs = 64;
    for (let i = 0; i < bSegs; i++) {
      const t = i / bSegs;
      const u = t * anchors.length;
      const idx0 = Math.floor(u) % anchors.length;
      const idx1 = (idx0 + 1) % anchors.length;
      const f = u - Math.floor(u);
      const sf = f * f * (3 - 2 * f);
      const v = THREE.MathUtils.lerp(anchors[idx0][0], anchors[idx1][0], sf) + Math.sin(t * Math.PI * 28) * 0.011;
      let dTh = anchors[idx1][1] - anchors[idx0][1];
      while (dTh > Math.PI) dTh -= Math.PI * 2;
      while (dTh < -Math.PI) dTh += Math.PI * 2;
      const th = anchors[idx0][1] + dTh * sf + Math.cos(t * Math.PI * 28) * 0.018;
      braidPts.push(evalDvarapalaTorsoSurface(THREE.MathUtils.clamp(v, 0.04, 0.94), th, 0.019));
    }
    const braidGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(braidPts, true), 64, 0.006, 6, true);

    const beads: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      beads.push(primaryCurve.getPointAt(i / 16));
    }
    const knotPos = evalDvarapalaTorsoSurface(0.74, -s * Math.PI * 0.24, 0.020);
    const hipPos = evalDvarapalaTorsoSurface(0.10, s * Math.PI * 0.48, 0.020);
    return { primaryGeo, braidGeo, beads, knotPos, hipPos };
  };

  const yajL = buildYajno(-1);
  const yajR = buildYajno(1);

  // 10. Sculpted Hara Chest Necklace Hugging the Exact Torso Surface
  const haraPts: THREE.Vector3[] = [];
  const haraDropPositions: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const th = THREE.MathUtils.lerp(-Math.PI * 0.42, Math.PI * 0.42, t);
    const arch = Math.cos((t - 0.5) * Math.PI);
    const v = 0.86 - arch * 0.16; // dips gracefully to v = 0.70 on sternum
    haraPts.push(evalDvarapalaTorsoSurface(v, th, 0.015));
  }
  const haraNecklaceGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(haraPts), 24, 0.012, 8, false);
  for (let d = 0; d < 7; d++) {
    const t = 0.20 + (d / 6) * 0.60;
    const th = THREE.MathUtils.lerp(-Math.PI * 0.42, Math.PI * 0.42, t);
    const arch = Math.cos((t - 0.5) * Math.PI);
    const v = 0.86 - arch * 0.16 - 0.032;
    haraDropPositions.push(evalDvarapalaTorsoSurface(v, th, 0.017));
  }
  const chestMedallionPos = evalDvarapalaTorsoSurface(0.67, 0, 0.022);

  // 11. Beveled Anatomical Palm for Abhaya Mudra Blessing Hand (no sharp cube!)
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.024, -0.032);
  palmShape.quadraticCurveTo(-0.034, 0.0, -0.032, 0.030);
  palmShape.quadraticCurveTo(0.0, 0.042, 0.032, 0.030);
  palmShape.quadraticCurveTo(0.035, 0.0, 0.024, -0.032);
  palmShape.quadraticCurveTo(0.0, -0.038, -0.024, -0.032);
  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 12,
  });
  palmGeo.translate(0, 0, -0.008);
  palmGeo.computeVertexNormals();

  // 12. Tapered Articulated Arms
  const makeMaceArm = (s: number) =>
    createTaperedLimbGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.275, 1.18, 0.0),
        new THREE.Vector3(s * 0.375, 0.96, 0.05),
        new THREE.Vector3(s * 0.365, 0.88, 0.19),
      ]),
      (t) => THREE.MathUtils.lerp(0.064, 0.038, t) + 0.008 * Math.sin(t * Math.PI * 1.6),
      16,
      12,
    );
  const makeAbhayaArm = (s: number) =>
    createTaperedLimbGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-s * 0.275, 1.18, 0.0),
        new THREE.Vector3(-s * 0.365, 0.95, 0.10),
        new THREE.Vector3(-s * 0.252, 1.105, 0.232),
      ]),
      (t) => THREE.MathUtils.lerp(0.064, 0.036, t) + 0.008 * Math.sin(t * Math.PI * 1.6),
      16,
      12,
    );

  cachedDvarapalaGeo = {
    padmaDrumGeo,
    legLeftGeo,
    legRightGeo,
    footGeo,
    dhotiGeo,
    dhotiHemGeo,
    dhotiSashGeo,
    mekhalaGeo,
    festoonLeftGeo: festL.primaryGeo,
    festoonLeftInnerGeo: festL.innerGeo,
    festoonRightGeo: festR.primaryGeo,
    festoonRightInnerGeo: festR.innerGeo,
    festoonLeftBeads: festL.beadPts,
    festoonRightBeads: festR.beadPts,
    festoonLeftDropPos: festL.dropPos,
    festoonRightDropPos: festR.dropPos,
    beltBeadPositions,
    beltAnchorPositions,
    torsoGeo,
    headGeo,
    earLeftGeo,
    earRightGeo,
    mukutGeo,
    gadaHeadGeo,
    gadaShaftGeo,
    patakaRibbonGeo,
    patakaRibbonLeftGeo,
    flameGeo,
    yajnoLeftPrimaryGeo: yajL.primaryGeo,
    yajnoLeftBraidGeo: yajL.braidGeo,
    yajnoRightPrimaryGeo: yajR.primaryGeo,
    yajnoRightBraidGeo: yajR.braidGeo,
    yajnoLeftBeads: yajL.beads,
    yajnoRightBeads: yajR.beads,
    yajnoLeftKnotPos: yajL.knotPos,
    yajnoRightKnotPos: yajR.knotPos,
    yajnoLeftHipPos: yajL.hipPos,
    yajnoRightHipPos: yajR.hipPos,
    haraNecklaceGeo,
    haraDropPositions,
    chestMedallionPos,
    palmGeo,
    armMacePosGeo: makeMaceArm(1),
    armMaceNegGeo: makeMaceArm(-1),
    armAbhayaPosGeo: makeAbhayaArm(1),
    armAbhayaNegGeo: makeAbhayaArm(-1),
  };
  return cachedDvarapalaGeo;
}

/**
 * Component 8: Museum-Grade Repoussé Silver & Cast-Gold Dvarapala Temple Guardian
 * - Stepped granite/basalt plinth & 360-deg double-lotus Padmapitha throne
 * - Anatomical tapered silver calves, contoured feet w/ sculpted toes & beaded golden Nupura anklets
 * - Clinging pleated crimson Paridhana Dhoti w/ beaded golden Mekhala belt, Kirtimukha clasp,
 *   central brocade Kachcha sash, golden hem border & multi-strand beaded Urudama thigh festoons
 * - Sculpted anatomical silver torso w/ surface-hugging braided Yajnopavita, Brahma-Granthi knot,
 *   beaded Hara pectoral necklace w/ lotus-ruby chest medallion & lotus shoulder pauldrons
 * - Tapered arms w/ beveled 5-finger Abhaya Mudra blessing hand, clean wrist bangles & fluted Gada mace
 * - Carved classical cast-gold face (sculpted orbital sockets, carved almond eyelids, arched brows,
 *   aquiline nose & bow lips — zero eyeballs!), sculpted ears w/ Makara-Kundala ear-rings,
 *   5-tier Ratna-Mukut crown w/ Kalash finial & anchored Prabhamandala flame halo
 */
export function buildDetailedDvarapala(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const dc = getTempleDetailsSharedCache(mats);
  const dg = getDvarapalaGeoCache();
  const guard = new THREE.Group();
  guard.name = 'PashupatiDvarapala';

  const silver = mats.castSilverSculptureMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const stone = mats.granitePlinthMat;
  const basalt = mats.gateBasaltShaftMat;
  const carved = mats.sandstoneCopingMat;

  // 1. Stepped Carved Stone Pedestal & Seamless Double-Lotus Padmapitha Throne
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.86), stone);
  plinth.position.y = 0.11;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const plinthWaist = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.78), basalt);
  plinthWaist.position.y = 0.26;

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.76), carved);
  plinthCap.position.y = 0.33;
  plinthCap.receiveShadow = true;

  const padmaDrum = new THREE.Mesh(dg.padmaDrumGeo, bronze);
  padmaDrum.position.y = 0.36;
  padmaDrum.castShadow = true;

  const padmaTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.018, 8, 28), gold);
  padmaTopRing.rotation.x = Math.PI * 0.5;
  padmaTopRing.position.y = 0.562;
  guard.add(plinth, plinthWaist, plinthCap, padmaDrum, padmaTopRing);

  // Double-tier cupped lotus petals cradling the Padmapitha throne
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, i % 2 === 0 ? bronze : gold);
    petal.scale.set(0.88, 0.82, 0.78);
    petal.position.set(Math.sin(a) * 0.295, 0.445, Math.cos(a) * 0.295);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = Math.PI - 0.50;
    guard.add(petal);
  }
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, gold);
    petal.scale.set(0.78, 0.74, 0.70);
    petal.position.set(Math.sin(a) * 0.275, 0.468, Math.cos(a) * 0.275);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = 0.42;
    guard.add(petal);
  }

  const baseY = 0.565;

  // 2. Sculpted Calves, Contoured Anatomical Feet w/ Tapered Toes & Beaded Nupura Anklets
  const legL = new THREE.Mesh(dg.legLeftGeo, silver);
  legL.position.y = baseY;
  legL.castShadow = true;
  const legR = new THREE.Mesh(dg.legRightGeo, silver);
  legR.position.y = baseY;
  legR.castShadow = true;
  guard.add(legL, legR);

  const toeGeo = new THREE.CylinderGeometry(0.0085, 0.011, 0.032, 8);
  toeGeo.rotateX(Math.PI * 0.5);
  const ankletGeo = new THREE.TorusGeometry(0.066, 0.014, 8, 18);
  const smallBeadGeo = new THREE.SphereGeometry(0.011, 8, 6);
  for (const sx of [-1, 1]) {
    const anklet = new THREE.Mesh(ankletGeo, gold);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(sx * 0.12, baseY + 0.085, 0.01);
    guard.add(anklet);

    for (let ab = 0; ab < 8; ab++) {
      const ba = (ab / 8) * Math.PI * 2;
      const bell = new THREE.Mesh(smallBeadGeo, gold);
      bell.scale.setScalar(0.85);
      bell.position.set(sx * 0.12 + Math.sin(ba) * 0.072, baseY + 0.072, 0.01 + Math.cos(ba) * 0.072);
      guard.add(bell);
    }

    const foot = new THREE.Mesh(dg.footGeo, silver);
    foot.position.set(sx * 0.12, baseY + 0.005, 0.045);
    guard.add(foot);

    for (let t = 0; t < 5; t++) {
      const toeLenScale = t === 2 - sx * 2 ? 1.15 : 1.0 - Math.abs(t - 2) * 0.08;
      const toe = new THREE.Mesh(toeGeo, silver);
      toe.scale.set(0.92, 0.80, toeLenScale);
      toe.position.set(sx * 0.12 + (t - 2) * 0.019, baseY + 0.014, 0.124 - Math.abs(t - 2) * 0.005);
      guard.add(toe);
    }
  }

  // 3. Pleated Crimson Paridhana Dhoti + Ornate Golden Mekhala Belt, Brocade Hem, Sash & Urudama Festoons
  const dhoti = new THREE.Mesh(dg.dhotiGeo, mats.crimsonTrimMat);
  dhoti.position.y = baseY + 0.25;
  dhoti.castShadow = true;

  const mekhala = new THREE.Mesh(dg.mekhalaGeo, gold);
  mekhala.position.y = baseY;

  const dhotiHem = new THREE.Mesh(dg.dhotiHemGeo, gold);
  dhotiHem.position.y = baseY;

  const dhotiSash = new THREE.Mesh(dg.dhotiSashGeo, gold);
  dhotiSash.position.y = baseY;
  guard.add(dhoti, mekhala, dhotiHem, dhotiSash);

  // Embossed golden filigree bars + finial tassel along central Kachcha brocade sash
  for (let sb = 0; sb < 5; sb++) {
    const sv = 0.78 - sb * 0.15;
    const sp = evalDvarapalaDhotiSurface(sv, 0, 0.018);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.056 - sb * 0.003, 0.014, 0.014), gold);
    bar.position.set(sp.x, baseY + sp.y, sp.z);
    guard.add(bar);
  }

  // Beaded golden pearls ringing the Mekhala waist girdle + ornate Kirtimukha front clasp
  const beltBeadGeo = new THREE.SphereGeometry(0.013, 8, 6);
  for (const bp of dg.beltBeadPositions) {
    const bead = new THREE.Mesh(beltBeadGeo, gold);
    bead.position.set(bp.x, baseY + bp.y, bp.z);
    guard.add(bead);
  }

  const claspPos = evalDvarapalaDhotiSurface(0.93, 0, 0.022);
  const kirtiClaspFrame = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 8, 16), gold);
  kirtiClaspFrame.position.set(0, baseY + claspPos.y, claspPos.z + 0.004);
  const kirtiClasp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), gold);
  kirtiClasp.scale.set(1.25, 1.0, 0.65);
  kirtiClasp.position.set(0, baseY + claspPos.y, claspPos.z);
  const claspRuby = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), mats.sindoorMat);
  claspRuby.position.set(0, baseY + claspPos.y, claspPos.z + 0.020);
  guard.add(kirtiClaspFrame, kirtiClasp, claspRuby);

  // 4 Sculpted Rosette Anchor Clasps where the 2 Urudama Thigh Festoons attach cleanly to the Mekhala belt
  const anchorRingGeo = new THREE.TorusGeometry(0.018, 0.006, 6, 12);
  const anchorBossGeo = new THREE.SphereGeometry(0.014, 8, 6);
  for (const ap of dg.beltAnchorPositions) {
    const yaw = Math.atan2(ap.x, ap.z);
    const aRing = new THREE.Mesh(anchorRingGeo, gold);
    aRing.position.set(ap.x, baseY + ap.y, ap.z);
    aRing.rotation.y = yaw;
    const aBoss = new THREE.Mesh(anchorBossGeo, bronze);
    aBoss.position.set(ap.x * 1.02, baseY + ap.y, ap.z * 1.02);
    guard.add(aRing, aBoss);
  }

  // Twin Multi-Strand Beaded Golden Urudama Thigh Festoons + Hanging Lotus Pendant Drops
  const festLPrim = new THREE.Mesh(dg.festoonLeftGeo, gold);
  festLPrim.position.y = baseY;
  const festLInn = new THREE.Mesh(dg.festoonLeftInnerGeo, bronze);
  festLInn.position.y = baseY;
  const festRPrim = new THREE.Mesh(dg.festoonRightGeo, gold);
  festRPrim.position.y = baseY;
  const festRInn = new THREE.Mesh(dg.festoonRightInnerGeo, bronze);
  festRInn.position.y = baseY;
  guard.add(festLPrim, festLInn, festRPrim, festRInn);

  for (const bp of [...dg.festoonLeftBeads, ...dg.festoonRightBeads]) {
    const bead = new THREE.Mesh(smallBeadGeo, gold);
    bead.position.set(bp.x, baseY + bp.y, bp.z);
    guard.add(bead);
  }
  for (const dp of [dg.festoonLeftDropPos, dg.festoonRightDropPos]) {
    const dropYaw = Math.atan2(dp.x, dp.z);
    const dropGroup = new THREE.Group();
    dropGroup.position.set(dp.x, baseY + dp.y, dp.z);
    dropGroup.rotation.y = dropYaw;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.030, 8), gold);
    cap.position.y = -0.018;
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), mats.sindoorMat);
    gem.position.set(0, -0.036, 0.008);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.028, 8), gold);
    tip.rotation.x = Math.PI;
    tip.position.y = -0.052;
    dropGroup.add(cap, gem, tip);
    guard.add(dropGroup);
  }

  // 4. Anatomical Repoussé Silver Torso, Surface-Hugging Braided Yajnopavita & Hara Chest Necklace
  const torso = new THREE.Mesh(dg.torsoGeo, silver);
  torso.position.y = baseY + 0.63;
  torso.castShadow = true;

  const yajPrimary = new THREE.Mesh(
    sideSign > 0 ? dg.yajnoRightPrimaryGeo : dg.yajnoLeftPrimaryGeo,
    gold,
  );
  yajPrimary.position.y = baseY;
  const yajBraid = new THREE.Mesh(
    sideSign > 0 ? dg.yajnoRightBraidGeo : dg.yajnoLeftBraidGeo,
    gold,
  );
  yajBraid.position.y = baseY;
  guard.add(torso, yajPrimary, yajBraid);

  // Rudraksha / Golden Spacer Beads along the entire Yajnopavita path
  const yajBeads = sideSign > 0 ? dg.yajnoRightBeads : dg.yajnoLeftBeads;
  const yajBeadGeo = new THREE.SphereGeometry(0.012, 8, 6);
  for (let i = 0; i < yajBeads.length; i++) {
    const bp = yajBeads[i];
    const bead = new THREE.Mesh(yajBeadGeo, i % 3 === 0 ? bronze : gold);
    bead.position.set(bp.x, baseY + bp.y, bp.z);
    guard.add(bead);
  }

  // Brahma-Granthi Sacred Knot Clasp on upper chest & Lotus Hip Clasp
  const knotPos = sideSign > 0 ? dg.yajnoRightKnotPos : dg.yajnoLeftKnotPos;
  const knotYaw = Math.atan2(knotPos.x, knotPos.z);
  const granthi = new THREE.Group();
  granthi.position.set(knotPos.x, baseY + knotPos.y, knotPos.z);
  granthi.rotation.y = knotYaw;
  const knotLoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.006, 6, 12), gold);
  knotLoop1.rotation.z = 0.65;
  const knotLoop2 = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.006, 6, 12), gold);
  knotLoop2.rotation.z = -0.65;
  const knotGem = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), mats.sindoorMat);
  knotGem.position.z = 0.008;
  granthi.add(knotLoop1, knotLoop2, knotGem);
  guard.add(granthi);

  const hipPos = sideSign > 0 ? dg.yajnoRightHipPos : dg.yajnoLeftHipPos;
  const hipRosette = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 12), gold);
  hipRosette.position.set(hipPos.x, baseY + hipPos.y, hipPos.z);
  hipRosette.rotation.y = Math.atan2(hipPos.x, hipPos.z);
  guard.add(hipRosette);

  // Sculpted Kanthi Neck Collar + Beaded Hara Pectoral Necklace + Lotus-Mandala Chest Medallion
  const neckCollar1 = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.020, 8, 20), gold);
  neckCollar1.rotation.x = Math.PI * 0.44;
  neckCollar1.position.set(0, baseY + 1.295, 0.018);

  const hara = new THREE.Mesh(dg.haraNecklaceGeo, gold);
  hara.position.y = baseY;
  guard.add(neckCollar1, hara);

  const dropPearlGeo = new THREE.SphereGeometry(0.012, 8, 6);
  for (const hp of dg.haraDropPositions) {
    const drop = new THREE.Mesh(dropPearlGeo, gold);
    drop.scale.set(0.85, 1.35, 0.85);
    drop.position.set(hp.x, baseY + hp.y, hp.z);
    guard.add(drop);
  }

  const cm = dg.chestMedallionPos;
  const chestMedallion = new THREE.Group();
  chestMedallion.position.set(cm.x, baseY + cm.y, cm.z);
  const cmRim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 8, 16), gold);
  const cmPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 14), bronze);
  cmPlate.rotation.x = Math.PI * 0.5;
  const cmRuby = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), mats.sindoorMat);
  cmRuby.scale.set(1, 1.25, 0.65);
  cmRuby.position.z = 0.008;
  const cmDrop = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.026, 8), gold);
  cmDrop.rotation.x = Math.PI;
  cmDrop.position.y = -0.048;
  chestMedallion.add(cmRim, cmPlate, cmRuby, cmDrop);
  guard.add(chestMedallion);

  // Sculpted lotus-petal shoulder pauldrons (Skandhamala) & bicep armlets (Keyura)
  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Mesh(dc.cuppedLotusPetalGeo, gold);
    pauldron.scale.set(1.15, 1.05, 0.95);
    pauldron.position.set(sx * 0.285, baseY + 1.18, 0.0);
    pauldron.rotation.z = sx * -1.15;
    pauldron.rotation.y = sx * Math.PI * 0.5;
    const armlet = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 6, 14), gold);
    armlet.rotation.x = Math.PI * 0.45;
    armlet.rotation.z = sx * 0.35;
    armlet.position.set(sx * 0.325, baseY + 1.07, 0.025);
    guard.add(pauldron, armlet);
  }

  // 5. Tapered Articulated Arms + Clean Wrist Bangles + Sculpted Abhaya & Gripping Hands
  const maceArm = new THREE.Mesh(
    sideSign > 0 ? dg.armMacePosGeo : dg.armMaceNegGeo,
    silver,
  );
  maceArm.position.y = baseY;
  maceArm.castShadow = true;

  const abhayaArm = new THREE.Mesh(
    sideSign > 0 ? dg.armAbhayaPosGeo : dg.armAbhayaNegGeo,
    silver,
  );
  abhayaArm.position.y = baseY;
  abhayaArm.castShadow = true;
  guard.add(maceArm, abhayaArm);

  const bangleGeo = new THREE.TorusGeometry(0.042, 0.010, 8, 16);
  const maceBangle = new THREE.Mesh(bangleGeo, gold);
  maceBangle.rotation.x = Math.PI * 0.38;
  maceBangle.position.set(sideSign * 0.365, baseY + 0.905, 0.165);
  guard.add(maceBangle);

  // Twin Abhaya wrist bangles seated cleanly around forearm behind the sculpted palm (zero palm clipping!)
  for (let b = 0; b < 2; b++) {
    const abBangle = new THREE.Mesh(bangleGeo, gold);
    abBangle.rotation.set(Math.PI * 0.34, sideSign * -0.25, 0);
    abBangle.position.set(
      -sideSign * (0.262 + b * 0.012),
      baseY + 1.088 - b * 0.018,
      0.214 - b * 0.014,
    );
    guard.add(abBangle);
  }

  // Sculpted 5-Finger Beveled Abhaya Mudra Blessing Hand + Flush Inner Palm Dharma Chakra
  const abhayaHand = new THREE.Group();
  abhayaHand.position.set(-sideSign * 0.246, baseY + 1.152, 0.254);
  const palm = new THREE.Mesh(dg.palmGeo, silver);
  const palmChakra = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0042, 6, 14), gold);
  palmChakra.position.set(0, 0.002, 0.016);
  const palmDot = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), gold);
  palmDot.position.set(0, 0.002, 0.016);
  abhayaHand.add(palm, palmChakra, palmDot);

  const fingerLengths = [0.048, 0.056, 0.052, 0.042];
  const fingerBaseX = [-0.022, -0.0075, 0.0075, 0.022];
  const tipGeo = new THREE.SphereGeometry(0.0062, 8, 6);
  for (let f = 0; f < 4; f++) {
    const len = fingerLengths[f];
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0076, len, 8), silver);
    const fx = fingerBaseX[f];
    const fy = 0.036 + len * 0.48;
    fin.position.set(fx, fy, 0.001);
    const tip = new THREE.Mesh(tipGeo, silver);
    tip.position.set(fx, 0.036 + len, 0.001);
    abhayaHand.add(fin, tip);
  }
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0085, 0.040, 8), silver);
  thumb.position.set(sideSign * 0.038, 0.008, 0.008);
  thumb.rotation.z = sideSign * -0.52;
  const thumbTip = new THREE.Mesh(tipGeo, silver);
  thumbTip.position.set(sideSign * 0.048, 0.025, 0.008);
  abhayaHand.add(thumb, thumbTip);
  guard.add(abhayaHand);

  // Sculpted Gripping Hand Wrapping Around Gada Shaft
  const gripHand = new THREE.Group();
  gripHand.position.set(sideSign * 0.365, baseY + 0.88, 0.19);
  const gripKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), silver);
  gripKnuckle.scale.set(1.0, 1.1, 1.15);
  gripHand.add(gripKnuckle);
  for (let cf = 0; cf < 4; cf++) {
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0082, 6, 12, Math.PI * 1.25), silver);
    curl.rotation.x = Math.PI * 0.5;
    curl.position.y = (cf - 1.5) * 0.017;
    gripHand.add(curl);
  }
  guard.add(gripHand);

  // 6. Ornate Repoussé Golden Gada Ceremonial Mace Seated Solidly on Padmapitha Throne
  const gadaX = sideSign * 0.365;
  const gadaZ = 0.19;
  const gadaHead = new THREE.Mesh(dg.gadaHeadGeo, gold);
  gadaHead.position.set(gadaX, baseY + 0.02, gadaZ);
  gadaHead.castShadow = true;
  const gadaShaft = new THREE.Mesh(dg.gadaShaftGeo, gold);
  gadaShaft.position.set(gadaX, baseY + 0.34, gadaZ);
  gadaShaft.castShadow = true;
  const gadaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 6, 18), bronze);
  gadaCollar.rotation.x = Math.PI * 0.5;
  gadaCollar.position.set(gadaX, baseY + 0.20, gadaZ);
  guard.add(gadaHead, gadaShaft, gadaCollar);

  // 7. Carved Classical Cast-Gold Head (sculpted sockets, eyelids, brows, nose & lips — NO eyeballs!)
  const headY = baseY + 1.47;
  const head = new THREE.Mesh(dg.headGeo, gold);
  head.position.set(0, headY, 0.015);
  head.castShadow = true;
  guard.add(head);

  // Carved gold bezel frame + subtle flush Sindoor third-eye Tilak on forehead
  const urnaBezel = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 14), bronze);
  urnaBezel.scale.set(0.75, 1.35, 0.65);
  urnaBezel.position.set(0, headY + 0.068, 0.149);
  const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), mats.sindoorMat);
  thirdEye.scale.set(0.70, 1.30, 0.45);
  thirdEye.position.set(0, headY + 0.068, 0.151);
  guard.add(urnaBezel, thirdEye);

  // Sculpted Ears, Heavy Circular Makara-Kundala Ear-Rings & 3D Swept Silk Pataka Ribbons
  const kundalaGeo = new THREE.TorusGeometry(0.048, 0.013, 8, 16);
  for (const sx of [-1, 1] as const) {
    const earShell = new THREE.Mesh(sx < 0 ? dg.earLeftGeo : dg.earRightGeo, gold);
    earShell.position.set(sx * 0.122, headY - 0.012, 0.012);
    earShell.rotation.y = sx * -0.18;

    const earRing = new THREE.Mesh(kundalaGeo, gold);
    earRing.rotation.y = Math.PI * 0.5;
    earRing.position.set(sx * 0.148, headY - 0.056, 0.012);
    const earBead = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), bronze);
    earBead.position.set(sx * 0.148, headY - 0.102, 0.012);

    const pataka = new THREE.Mesh(
      sx < 0 ? dg.patakaRibbonLeftGeo : dg.patakaRibbonGeo,
      mats.crimsonTrimMat,
    );
    pataka.position.set(sx * 0.142, headY + 0.115, -0.012);
    pataka.rotation.y = sx * -0.25;
    guard.add(earShell, earRing, earBead, pataka);
  }

  // Turned 5-Tier Ratna-Mukut Crown with Beaded Diadem Band, Crest Jewel, Petals & Apex Finial
  const crown = new THREE.Mesh(dg.mukutGeo, gold);
  crown.position.set(0, headY + 0.105, 0.01);
  crown.castShadow = true;
  const diademRing = new THREE.Mesh(new THREE.TorusGeometry(0.150, 0.014, 8, 24), bronze);
  diademRing.rotation.x = Math.PI * 0.5;
  diademRing.position.set(0, headY + 0.115, 0.01);
  const crownDiademGem = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mats.sindoorMat);
  crownDiademGem.scale.set(1.0, 1.35, 0.65);
  crownDiademGem.position.set(0, headY + 0.16, 0.162);
  const crownTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), gold);
  crownTip.scale.set(0.85, 1.45, 0.85);
  crownTip.position.set(0, headY + 0.605, 0.01);
  guard.add(crown, diademRing, crownDiademGem, crownTip);

  // 5 crown crest lotus leaves ringing the Mukut brow
  for (let cp = -2; cp <= 2; cp++) {
    const ca = cp * 0.45;
    const cPetal = new THREE.Mesh(dc.cuppedLotusPetalGeo, cp === 0 ? gold : bronze);
    cPetal.scale.set(0.55, 0.68, 0.50);
    cPetal.position.set(Math.sin(ca) * 0.156, headY + 0.132, 0.01 + Math.cos(ca) * 0.156);
    cPetal.rotation.order = 'YXZ';
    cPetal.rotation.y = ca;
    cPetal.rotation.x = 0.22;
    guard.add(cPetal);
  }

  // Pierced Double-Ring Prabhamandala Flame Halo Anchored Behind Head & Shoulders
  const haloZ = -0.105;
  const haloY = headY + 0.04;
  const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.024, 8, 28), gold);
  outerHalo.position.set(0, haloY, haloZ);
  const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.016, 6, 24), bronze);
  innerHalo.position.set(0, haloY, haloZ);
  const haloMount = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.14, 8), bronze);
  haloMount.rotation.x = Math.PI * 0.5;
  haloMount.position.set(0, headY - 0.14, -0.055);
  guard.add(outerHalo, innerHalo, haloMount);

  const spokeBeadGeo = new THREE.SphereGeometry(0.016, 6, 6);
  for (let s = 0; s < 8; s++) {
    const sa = (s / 8) * Math.PI * 2;
    const bead = new THREE.Mesh(spokeBeadGeo, gold);
    bead.position.set(Math.sin(sa) * 0.305, haloY + Math.cos(sa) * 0.305, haloZ);
    guard.add(bead);
  }
  for (let i = -4; i <= 4; i++) {
    const ang = (i / 5) * Math.PI * 0.48;
    const fl = new THREE.Mesh(dg.flameGeo, i === 0 ? gold : bronze);
    fl.position.set(Math.sin(ang) * 0.375, haloY + Math.cos(ang) * 0.375, haloZ);
    fl.rotation.z = -ang;
    guard.add(fl);
  }

  return guard;
}

interface HangingLanternGeoCache {
  linkGeo: THREE.BufferGeometry;
  urnGeo: THREE.BufferGeometry;
  hoodOuterGeo: THREE.BufferGeometry;
  hoodInnerGeo: THREE.BufferGeometry;
  ribGeo: THREE.BufferGeometry;
  cageStrutGeo: THREE.BufferGeometry;
  glassPanelGeo: THREE.BufferGeometry;
  bellGeo: THREE.BufferGeometry;
  reservoirGeo: THREE.BufferGeometry;
  diyoSaucerGeo: THREE.BufferGeometry;
}

let cachedHangingLanternGeo: HangingLanternGeoCache | null = null;

function getHangingLanternGeoCache(): HangingLanternGeoCache {
  if (cachedHangingLanternGeo) return cachedHangingLanternGeo;

  const linkGeo = new THREE.TorusGeometry(0.018, 0.0052, 8, 16);
  linkGeo.scale(0.82, 1.32, 1.0);

  // Multi-tier Lathe-turned brass suspension Kalash urn crowning the canopy
  const urnPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.048, 0.018),
    new THREE.Vector2(0.026, 0.042),
    new THREE.Vector2(0.056, 0.075),
    new THREE.Vector2(0.052, 0.102),
    new THREE.Vector2(0.024, 0.128),
    new THREE.Vector2(0.032, 0.148),
    new THREE.Vector2(0.015, 0.168),
    new THREE.Vector2(0.0, 0.175),
  ];
  const urnGeo = weldLatheSeamNormals(new THREE.LatheGeometry(urnPts, 24), 24);

  // Swept concave-flared Nepalese octagonal Chhatri canopy hood
  const hoodPts: THREE.Vector2[] = [new THREE.Vector2(0.0, 0.118)];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = 0.018 + t * 0.228;
    const y = 0.118 * (1 - Math.pow(t, 0.68)) + Math.pow(t, 2.2) * 0.024;
    hoodPts.push(new THREE.Vector2(r, y));
  }
  const hoodOuterGeo = weldLatheSeamNormals(new THREE.LatheGeometry(hoodPts, 8), 8);

  const hoodInnerPts = hoodPts.map((pt) => new THREE.Vector2(pt.x * 0.96, pt.y - 0.009));
  const hoodInnerGeo = new THREE.LatheGeometry(hoodInnerPts, 8);
  const hiIdx = hoodInnerGeo.getIndex();
  if (hiIdx) {
    const arr = hiIdx.array as number[] | Uint16Array | Uint32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    hiIdx.needsUpdate = true;
  }
  hoodInnerGeo.computeVertexNormals();

  // Curved canopy spine rib with upturned lotus scroll tip
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.118, 0.018),
    new THREE.Vector3(0, 0.062, 0.110),
    new THREE.Vector3(0, 0.018, 0.205),
    new THREE.Vector3(0, 0.030, 0.252),
    new THREE.Vector3(0, 0.054, 0.262),
  ]);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 14, 0.0085, 6, false);

  // S-curved filigree bronze cage strut framing the faceted amber glass chamber
  const cageCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0.145),
    new THREE.Vector3(0, -0.055, 0.162),
    new THREE.Vector3(0, -0.145, 0.148),
    new THREE.Vector3(0, -0.228, 0.122),
  ]);
  const cageStrutGeo = new THREE.TubeGeometry(cageCurve, 14, 0.0075, 6, false);

  // Octagonal faceted glowing amber glass enclosure (translucent so inner diyo & flames shine through)
  const glassPanelGeo = new THREE.CylinderGeometry(0.122, 0.098, 0.215, 8, 1, true);

  // Miniature hanging bronze Kinkini canopy bell
  const bellPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.016, 0.012),
    new THREE.Vector2(0.013, 0.032),
    new THREE.Vector2(0.008, 0.048),
    new THREE.Vector2(0.0, 0.054),
  ];
  const bellGeo = weldLatheSeamNormals(new THREE.LatheGeometry(bellPts, 12), 12);

  // Turned brass lower lotus reservoir cup + tiered pendant acorn drop finial
  const resPts = [
    new THREE.Vector2(0.0, -0.195),
    new THREE.Vector2(0.012, -0.172),
    new THREE.Vector2(0.024, -0.135),
    new THREE.Vector2(0.018, -0.112),
    new THREE.Vector2(0.046, -0.088),
    new THREE.Vector2(0.038, -0.068),
    new THREE.Vector2(0.098, -0.036),
    new THREE.Vector2(0.126, -0.008),
    new THREE.Vector2(0.120, 0.005),
    new THREE.Vector2(0.0, 0.005),
  ];
  const reservoirGeo = weldLatheSeamNormals(new THREE.LatheGeometry(resPts, 24), 24);

  // Inner Padma-Diyo oil burner saucer visible through the glass chamber
  const saucerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.044, 0.010),
    new THREE.Vector2(0.022, 0.026),
    new THREE.Vector2(0.068, 0.048),
    new THREE.Vector2(0.074, 0.060),
    new THREE.Vector2(0.062, 0.062),
    new THREE.Vector2(0.0, 0.042),
  ];
  const diyoSaucerGeo = weldLatheSeamNormals(new THREE.LatheGeometry(saucerPts, 20), 20);

  cachedHangingLanternGeo = {
    linkGeo,
    urnGeo,
    hoodOuterGeo,
    hoodInnerGeo,
    ribGeo,
    cageStrutGeo,
    glassPanelGeo,
    bellGeo,
    reservoirGeo,
    diyoSaucerGeo,
  };
  return cachedHangingLanternGeo;
}

/**
 * Builds a hyper-detailed Nepalese Hanging Brass Temple Chandelier / Oil Lantern
 * (Diyo-Jharna) featuring articulated interlocking brass chain links, turned Kalash
 * suspension urn, concave octagonal Chhatri canopy with upturned spine ribs & 8 Kinkini
 * wind-bells, S-curved bronze filigree cage around warm translucent amber leaded glass,
 * an inner Padma-Diyo oil burner with volumetric flickering shader flames, and a lotus-cupped
 * turned brass pendant drop finial.
 */
export function buildDetailedHangingTempleLantern(
  dropLen: number,
  mats: PashupatinathPbrMaterials,
  options: { scale?: number } = {},
): THREE.Group {
  const { scale = 1.0 } = options;
  const dc = getTempleDetailsSharedCache(mats);
  const lg = getHangingLanternGeoCache();
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const gilded = mats.gildedTrimMat;

  const amberGlassMat = getCachedMaterial(mats, 'pashupati-hanging-lantern-amber-glass-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffd584,
      emissive: 0xff9b28,
      emissiveIntensity: 1.25,
      transparent: true,
      opacity: 0.44,
      roughness: 0.14,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
  );

  const root = new THREE.Group();
  root.name = 'PashupatiDetailedHangingLantern';
  root.userData.noMerge = true;

  // 1. Ceiling Brass Swivel Hook & Articulated Interlocking Chain Links
  const hookRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 16), bronze);
  hookRing.position.y = -0.012;
  root.add(hookRing);

  const chainDrop = Math.max(0.12, dropLen / scale);
  const linkPitch = 0.036;
  const linkCount = Math.max(3, Math.round(chainDrop / linkPitch));
  const actualPitch = chainDrop / linkCount;
  for (let i = 0; i < linkCount; i++) {
    const link = new THREE.Mesh(lg.linkGeo, i % 2 === 0 ? bronze : gilded);
    link.position.y = -0.018 - (i + 0.5) * actualPitch;
    if (i % 2 === 1) link.rotation.y = Math.PI * 0.5;
    root.add(link);
  }

  // Body assembly anchored at the bottom of the chain
  const body = new THREE.Group();
  body.position.y = -chainDrop - 0.165;

  // 2. Turned Brass Kalash Suspension Urn crowning the hood
  const urn = new THREE.Mesh(lg.urnGeo, gilded);
  urn.position.y = 0.105;
  const urnCollar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.007, 8, 18), bronze);
  urnCollar.rotation.x = Math.PI * 0.5;
  urnCollar.position.y = 0.188;
  body.add(urn, urnCollar);

  // 3. Concave Octagonal Chhatri Pagoda Hood + Inner Gilded Reflector + 8 Spine Ribs + 8 Kinkini Bells
  const hoodOuter = new THREE.Mesh(lg.hoodOuterGeo, bronze);
  hoodOuter.castShadow = true;
  const hoodInner = new THREE.Mesh(lg.hoodInnerGeo, gold);
  const hoodCrownRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 6, 16), gold);
  hoodCrownRing.rotation.x = Math.PI * 0.5;
  hoodCrownRing.position.y = 0.105;
  body.add(hoodOuter, hoodInner, hoodCrownRing);

  const cornerTipGeo = new THREE.SphereGeometry(0.013, 8, 6);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const armGrp = new THREE.Group();
    armGrp.rotation.y = ang;

    const rib = new THREE.Mesh(lg.ribGeo, gold);
    const tipBall = new THREE.Mesh(cornerTipGeo, gilded);
    tipBall.position.set(0, 0.058, 0.264);

    const bell = new THREE.Mesh(lg.bellGeo, bronze);
    bell.position.set(0, -0.046, 0.214);

    armGrp.add(rib, tipBall, bell);
    body.add(armGrp);
  }

  // 4. Open Bronze Filigree Cage, Chased Cornice Rings & Translucent Amber Glass Chamber
  const upperCornice = new THREE.Mesh(new THREE.TorusGeometry(0.144, 0.011, 8, 16), bronze);
  upperCornice.rotation.x = Math.PI * 0.5;
  upperCornice.position.y = -0.002;
  const upperGallery = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.007, 6, 16), gold);
  upperGallery.rotation.x = Math.PI * 0.5;
  upperGallery.position.y = -0.016;

  const midGuardRing = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.0055, 6, 20), gold);
  midGuardRing.rotation.x = Math.PI * 0.5;
  midGuardRing.position.y = -0.112;

  const lowerCornice = new THREE.Mesh(new THREE.TorusGeometry(0.124, 0.010, 8, 16), bronze);
  lowerCornice.rotation.x = Math.PI * 0.5;
  lowerCornice.position.y = -0.222;

  const glass = new THREE.Mesh(lg.glassPanelGeo, amberGlassMat);
  glass.position.y = -0.112;
  glass.userData.nonCollidable = true;

  body.add(upperCornice, upperGallery, midGuardRing, lowerCornice, glass);

  const cageBossGeo = new THREE.SphereGeometry(0.011, 6, 6);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const strutGrp = new THREE.Group();
    strutGrp.rotation.y = ang;

    const strut = new THREE.Mesh(lg.cageStrutGeo, bronze);
    const boss = new THREE.Mesh(cageBossGeo, gold);
    boss.position.set(0, -0.112, 0.158);

    strutGrp.add(strut, boss);
    body.add(strutGrp);
  }

  // 5. Inner Brass Padma-Diyo Oil Saucer & Realistic Multi-Wick Shader Flame
  const diyoSaucer = new THREE.Mesh(lg.diyoSaucerGeo, gold);
  diyoSaucer.position.y = -0.214;
  body.add(diyoSaucer);

  const innerFire = createRealisticDiyoFireRig({
    flameRadius: 0.024,
    flameHeight: 0.115,
    includeGheeBowlRadius: 0.056,
    includeWick: true,
    haloScale: 0.42,
    wickLeanZ: 0.01,
  });
  innerFire.position.y = -0.165;
  body.add(innerFire);

  // 6. Lower Lotus-Cradled Reservoir Bowl & Tiered Brass Acorn Pendant Drop Finial
  const reservoir = new THREE.Mesh(lg.reservoirGeo, gilded);
  reservoir.position.y = -0.224;
  const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.007, 6, 16), bronze);
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.y = -0.312;
  body.add(reservoir, waistRing);

  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(dc.cuppedLotusPetalGeo, p % 2 === 0 ? bronze : gold);
    petal.scale.set(0.42, 0.40, 0.36);
    petal.position.set(Math.sin(a) * 0.072, -0.272, Math.cos(a) * 0.072);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = Math.PI - 0.65;
    body.add(petal);
  }

  body.scale.setScalar(scale);
  root.add(body);
  mergeStaticMeshesByMaterial(root, { preserveCustomShaderMaterials: true });
  return root;
}







