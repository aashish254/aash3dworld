import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BagmatiPrecinctMaterials,
  getFloralBlossomGeos,
  makeWorldScaledBox,
} from './pashupatinathBagmatiBridgeCraft';

const PLANTER_FOLIAGE_TIME = { value: 0 };

export function updatePlanterBotanyTime(elapsed: number): void {
  PLANTER_FOLIAGE_TIME.value = elapsed;
}

function hash01(a: number, b: number, seed = 37): number {
  const n = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeBotanyCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  return [c, ctx];
}

function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.2): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = srcCtx.getImageData(0, 0, w, h).data;
  const [out, dstCtx] = makeBotanyCanvas(w, h)!;
  const img = dstCtx.createImageData(w, h);
  const dst = img.data;
  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };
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
      let nx = -dx * strength;
      let ny = -dy * strength;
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
  dstCtx.putImageData(img, 0, 0);
  return out;
}

const _texCache = new Map<string, THREE.CanvasTexture>();
function makeCachedTex(
  key: string,
  canvas: HTMLCanvasElement,
  srgb: boolean,
  clamp = true,
  repX = 1,
  repY = 1,
): THREE.CanvasTexture {
  const hit = _texCache.get(key);
  if (hit) return hit;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

function paintDetailedLeaf(
  ctx: CanvasRenderingContext2D,
  hCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  len: number,
  wid: number,
  baseHex: string,
  midHex: string,
  tipHex: string,
  veinRgba: string,
  serrated = true,
): void {
  const drawBladePath = (target: CanvasRenderingContext2D) => {
    target.beginPath();
    target.moveTo(0, 0);
    if (serrated) {
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const wFactor = Math.sin(Math.pow(t, 0.72) * Math.PI) * wid;
        const tooth = s < steps ? 1.09 : 1.0;
        const prevT = (s - 0.5) / steps;
        const prevW = Math.sin(Math.pow(prevT, 0.72) * Math.PI) * wid * 0.88;
        target.quadraticCurveTo(-prevW, -len * prevT, -wFactor * tooth, -len * t);
      }
      target.lineTo(0, -len * 1.05);
      for (let s = steps; s >= 1; s--) {
        const t = s / steps;
        const wFactor = Math.sin(Math.pow(t, 0.72) * Math.PI) * wid;
        const tooth = s < steps ? 1.09 : 1.0;
        const nextT = (s - 0.5) / steps;
        const nextW = Math.sin(Math.pow(nextT, 0.72) * Math.PI) * wid * 0.88;
        target.quadraticCurveTo(wFactor * tooth, -len * t, nextW, -len * nextT);
      }
      target.closePath();
    } else {
      target.bezierCurveTo(-wid, -len * 0.25, -wid * 0.86, -len * 0.72, 0, -len);
      target.bezierCurveTo(wid * 0.86, -len * 0.72, wid, -len * 0.25, 0, 0);
      target.closePath();
    }
  };

  for (const [target, isHeight] of [
    [ctx, false],
    [hCtx, true],
  ] as const) {
    target.save();
    target.translate(cx, cy);
    target.rotate(angle);

    if (!isHeight) {
      const grad = target.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, baseHex);
      grad.addColorStop(0.55, midHex);
      grad.addColorStop(1, tipHex);
      target.fillStyle = grad;
      drawBladePath(target);
      target.fill();

      // Subtle sunlit leaf margin edge
      target.strokeStyle = 'rgba(18, 44, 16, 0.45)';
      target.lineWidth = 1.2;
      target.stroke();

      // Central midrib & branching lateral pinnate veins
      target.strokeStyle = veinRgba;
      target.lineWidth = Math.max(1.2, wid * 0.085);
      target.lineCap = 'round';
      target.beginPath();
      target.moveTo(0, 1);
      target.lineTo(0, -len * 0.94);
      target.stroke();

      target.lineWidth = Math.max(0.8, wid * 0.045);
      for (let v = 1; v <= 6; v++) {
        const t = 0.14 + v * 0.125;
        const vy = -len * t;
        const vw = wid * 0.72 * Math.sin(t * Math.PI);
        target.beginPath();
        target.moveTo(0, vy);
        target.quadraticCurveTo(-vw * 0.55, vy - len * 0.03, -vw, vy - len * 0.10);
        target.moveTo(0, vy);
        target.quadraticCurveTo(vw * 0.55, vy - len * 0.03, vw, vy - len * 0.10);
        target.stroke();
      }
    } else {
      target.fillStyle = '#9c9c9c';
      drawBladePath(target);
      target.fill();
      target.strokeStyle = '#e0e0e0';
      target.lineWidth = Math.max(1.8, wid * 0.11);
      target.beginPath();
      target.moveTo(0, 1);
      target.lineTo(0, -len * 0.94);
      target.stroke();
      target.lineWidth = Math.max(1.0, wid * 0.06);
      for (let v = 1; v <= 6; v++) {
        const t = 0.14 + v * 0.125;
        const vy = -len * t;
        const vw = wid * 0.72 * Math.sin(t * Math.PI);
        target.beginPath();
        target.moveTo(0, vy);
        target.lineTo(-vw, vy - len * 0.10);
        target.moveTo(0, vy);
        target.lineTo(vw, vy - len * 0.10);
        target.stroke();
      }
    }
    target.restore();
  }
}

export interface PlanterBotanyMaterials {
  soilMat: THREE.MeshStandardMaterial;
  barkMat: THREE.MeshStandardMaterial;
  shrubSprigMat: THREE.MeshStandardMaterial;
  fernFrondMat: THREE.MeshStandardMaterial;
  marigoldSprigMat: THREE.MeshStandardMaterial;
  pebbleMat: THREE.MeshStandardMaterial;
  jasminePetalMat: THREE.MeshStandardMaterial;
  hibiscusPetalMat: THREE.MeshStandardMaterial;
}

let cachedBotanyMats: PlanterBotanyMaterials | null = null;

function applyGentleLeafBreeze(mat: THREE.MeshStandardMaterial, key: string, amp = 0.018): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = PLANTER_FOLIAGE_TIME;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 pInst = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pInst = instanceMatrix * pInst;
        #endif
        float bPhase = pInst.x * 2.1 + pInst.z * 2.7 + pInst.y * 1.4;
        float tipMask = smoothstep(0.05, 0.92, uv.y);
        transformed.x += sin(uWindTime * 2.3 + bPhase) * ${amp.toFixed(4)} * tipMask;
        transformed.z += cos(uWindTime * 1.9 + bPhase * 1.2) * ${(amp * 0.8).toFixed(4)} * tipMask;`,
      );
  };
  mat.customProgramCacheKey = () => key;
}

export function getPlanterBotanyMaterials(): PlanterBotanyMaterials {
  if (cachedBotanyMats) return cachedBotanyMats;

  // 1. Rich Humus Garden Loam Soil, Bark Mulch, Moss & Fallen Petals (512x512)
  let soilMap: THREE.CanvasTexture | undefined;
  let soilNormal: THREE.CanvasTexture | undefined;
  const soilPair = makeBotanyCanvas(512, 512);
  if (soilPair) {
    const [sC, sCtx] = soilPair;
    const [shC, shCtx] = makeBotanyCanvas(512, 512)!;
    sCtx.fillStyle = '#241a12';
    sCtx.fillRect(0, 0, 512, 512);
    shCtx.fillStyle = '#7c7c7c';
    shCtx.fillRect(0, 0, 512, 512);

    // Organic soil crumbs & humus mottling
    for (let i = 0; i < 1600; i++) {
      const x = hash01(i, 3, 19) * 512;
      const y = hash01(i, 7, 43) * 512;
      const r = 1.4 + hash01(i, 11, 71) * 5.2;
      const t = hash01(i, 17, 97);
      sCtx.fillStyle =
        t < 0.14
          ? 'rgba(54, 86, 36, 0.56)' // garden moss patches
          : t < 0.30
            ? 'rgba(84, 58, 36, 0.58)' // shredded cedar mulch
            : t < 0.65
              ? 'rgba(54, 40, 28, 0.68)'
              : 'rgba(22, 16, 11, 0.76)';
      sCtx.beginPath();
      sCtx.arc(x, y, r, 0, Math.PI * 2);
      sCtx.fill();

      const hv = Math.round(70 + t * 145);
      shCtx.fillStyle = `rgba(${hv},${hv},${hv},0.65)`;
      shCtx.beginPath();
      shCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
      shCtx.fill();
    }

    // Dry twigs & shredded mulch slivers
    for (let i = 0; i < 220; i++) {
      const x = hash01(i, 23, 11) * 512;
      const y = hash01(i, 29, 31) * 512;
      const ang = hash01(i, 31, 59) * Math.PI;
      const len = 8 + hash01(i, 37, 83) * 18;
      sCtx.save();
      sCtx.translate(x, y);
      sCtx.rotate(ang);
      sCtx.fillStyle = i % 3 === 0 ? '#6e5236' : '#4a3522';
      sCtx.fillRect(-len * 0.5, -1.2, len, 2.4);
      sCtx.restore();

      shCtx.save();
      shCtx.translate(x, y);
      shCtx.rotate(ang);
      shCtx.fillStyle = '#cfcfcf';
      shCtx.fillRect(-len * 0.5, -1.2, len, 2.4);
      shCtx.restore();
    }

    soilMap = makeCachedTex('pashupati-planter-soil-albedo', sC, true, false, 2, 1.5);
    soilNormal = makeCachedTex('pashupati-planter-soil-normal', heightToNormalCanvas(shC, 2.4), false, false, 2, 1.5);
  }
  const soilMat = new THREE.MeshStandardMaterial({
    map: soilMap,
    normalMap: soilNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.96,
    metalness: 0.01,
  });

  // 2. Furrowed Shrub Bark Material (512x512)
  let barkMap: THREE.CanvasTexture | undefined;
  let barkNormal: THREE.CanvasTexture | undefined;
  const barkPair = makeBotanyCanvas(256, 256);
  if (barkPair) {
    const [bC, bCtx] = barkPair;
    const [bhC, bhCtx] = makeBotanyCanvas(256, 256)!;
    bCtx.fillStyle = '#4e3c2b';
    bCtx.fillRect(0, 0, 256, 256);
    bhCtx.fillStyle = '#808080';
    bhCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 320; i++) {
      const x = hash01(i, 3, 21) * 256;
      const y = hash01(i, 7, 43) * 256;
      const len = 45 + hash01(i, 11, 61) * 90;
      const wid = 1.1 + hash01(i, 17, 79) * 2.4;
      const isDark = i % 2 === 0;
      bCtx.strokeStyle = isDark ? 'rgba(30, 22, 16, 0.58)' : 'rgba(116, 94, 70, 0.44)';
      bCtx.lineWidth = wid;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.quadraticCurveTo(x + (hash01(i, 19, 91) - 0.5) * 8, y + len * 0.5, x, y + len);
      bCtx.stroke();

      bhCtx.strokeStyle = isDark ? '#3a3a3a' : '#d2d2d2';
      bhCtx.lineWidth = wid;
      bhCtx.beginPath();
      bhCtx.moveTo(x, y);
      bhCtx.lineTo(x, y + len);
      bhCtx.stroke();
    }
    barkMap = makeCachedTex('pashupati-shrub-bark-albedo', bC, true, false, 2, 2);
    barkNormal = makeCachedTex('pashupati-shrub-bark-normal', heightToNormalCanvas(bhC, 2.0), false, false, 2, 2);
  }
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkMap,
    normalMap: barkNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    color: 0xd0c2b2,
    roughness: 0.90,
    metalness: 0.02,
  });

  // 3. Lush Sacred Jasmine / Kamini / Tulsi Botanical Leaf Bough Texture (512x512 RGBA + Normal)
  let sprigMap: THREE.CanvasTexture | undefined;
  let sprigNormal: THREE.CanvasTexture | undefined;
  const sprigPair = makeBotanyCanvas(512, 512);
  if (sprigPair) {
    const [c, ctx] = sprigPair;
    const [hc, hCtx] = makeBotanyCanvas(512, 512)!;
    ctx.clearRect(0, 0, 512, 512);
    hCtx.fillStyle = '#787878';
    hCtx.fillRect(0, 0, 512, 512);

    // Branching dark woody shrub twigs anchored cleanly at bottom petiole
    const twigs: Array<[number, number, number, number, number, number, number]> = [
      [256, 510, 250, 320, 256, 72, 7.5],
      [256, 445, 162, 355, 76, 232, 5.2],
      [256, 430, 352, 345, 436, 224, 5.2],
      [253, 330, 174, 248, 114, 134, 4.4],
      [257, 315, 338, 238, 398, 128, 4.4],
      [254, 220, 198, 150, 168, 66, 3.4],
      [258, 212, 312, 146, 342, 64, 3.4],
    ];
    for (const [x0, y0, cx0, cy0, x1, y1, lw] of twigs) {
      ctx.strokeStyle = '#4e3924';
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx0, cy0, x1, y1);
      ctx.stroke();

      hCtx.strokeStyle = '#d4d4d4';
      hCtx.lineWidth = lw;
      hCtx.lineCap = 'round';
      hCtx.beginPath();
      hCtx.moveTo(x0, y0);
      hCtx.quadraticCurveTo(cx0, cy0, x1, y1);
      hCtx.stroke();
    }

    // 38 richly veined serrated & lanceolate leaves across deep-shadow, emerald & sunlit shoot tiers
    const leafSpecs: Array<[number, number, number, number, number, number]> = [];
    for (let i = 0; i < 38; i++) {
      const h = hash01(i, 13, 53);
      const t = i / 37;
      const side = (i % 7) - 3;
      const angle = side * 0.44 + (h - 0.5) * 0.24;
      const spread = 34 + (Math.abs(side) / 3) * 142 + (i % 2) * 16;
      const lx = 256 + Math.sin(angle * 1.05) * spread;
      const ly = 456 - t * 348 - Math.cos(angle) * 20;
      const len = 64 + hash01(i, 29, 77) * 34;
      const wid = 21 + hash01(i, 37, 89) * 10;
      leafSpecs.push([lx, ly, angle, len, wid, t]);
    }

    for (const [lx, ly, angle, len, wid, t] of leafSpecs) {
      const baseHex = t < 0.35 ? '#1b471a' : t < 0.72 ? '#275f23' : '#35742c';
      const midHex = t < 0.35 ? '#2b6725' : t < 0.72 ? '#3c7f30' : '#4f9638';
      const tipHex = t < 0.35 ? '#3e7f31' : t < 0.72 ? '#599d3b' : '#7cb84b';
      paintDetailedLeaf(
        ctx,
        hCtx,
        lx,
        ly,
        angle,
        len,
        wid,
        baseHex,
        midHex,
        tipHex,
        'rgba(176, 212, 114, 0.58)',
        true,
      );
    }

    sprigMap = makeCachedTex('pashupati-shrub-sprig-albedo-v1', c, true, true);
    sprigNormal = makeCachedTex('pashupati-shrub-sprig-normal-v1', heightToNormalCanvas(hc, 2.3), false, true);
  }

  const shrubSprigMat = new THREE.MeshStandardMaterial({
    map: sprigMap,
    normalMap: sprigNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.48,
    metalness: 0.02,
    color: 0xffffff,
  });
  applyGentleLeafBreeze(shrubSprigMat, 'pashupati-shrub-sprig-wind-v1', 0.022);

  // 4. Pinnate Sword-Fern Basal Frond Texture (512x512 RGBA + Normal)
  let fernMap: THREE.CanvasTexture | undefined;
  let fernNormal: THREE.CanvasTexture | undefined;
  const fernPair = makeBotanyCanvas(512, 512);
  if (fernPair) {
    const [fc, fCtx] = fernPair;
    const [fhc, fhCtx] = makeBotanyCanvas(512, 512)!;
    fCtx.clearRect(0, 0, 512, 512);
    fhCtx.fillStyle = '#787878';
    fhCtx.fillRect(0, 0, 512, 512);

    // Arching fern rachis
    fCtx.strokeStyle = '#3f5924';
    fCtx.lineWidth = 6.5;
    fCtx.lineCap = 'round';
    fCtx.beginPath();
    fCtx.moveTo(256, 510);
    fCtx.quadraticCurveTo(252, 260, 256, 22);
    fCtx.stroke();

    fhCtx.strokeStyle = '#d8d8d8';
    fhCtx.lineWidth = 6.5;
    fhCtx.beginPath();
    fhCtx.moveTo(256, 510);
    fhCtx.quadraticCurveTo(252, 260, 256, 22);
    fhCtx.stroke();

    for (let p = 0; p < 15; p++) {
      const t = p / 14;
      const py = 472 - t * 422;
      const envelope = Math.sin((0.12 + t * 0.86) * Math.PI);
      const pinLen = 46 + envelope * 155;
      const pinWid = 13 + envelope * 11;
      for (const sgn of [-1, 1] as const) {
        paintDetailedLeaf(
          fCtx,
          fhCtx,
          255 + sgn * 3,
          py + (sgn > 0 ? 6 : 0),
          sgn * (1.28 - t * 0.42),
          pinLen,
          pinWid,
          '#285c23',
          '#3e7c31',
          '#65a343',
          'rgba(182, 218, 122, 0.55)',
          true,
        );
      }
    }
    paintDetailedLeaf(
      fCtx,
      fhCtx,
      256,
      58,
      0,
      46,
      14,
      '#3a762c',
      '#589a3b',
      '#7ab84c',
      'rgba(192, 226, 130, 0.6)',
      true,
    );

    fernMap = makeCachedTex('pashupati-fern-frond-albedo-v1', fc, true, true);
    fernNormal = makeCachedTex('pashupati-fern-frond-normal-v1', heightToNormalCanvas(fhc, 2.2), false, true);
  }
  const fernFrondMat = new THREE.MeshStandardMaterial({
    map: fernMap,
    normalMap: fernNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.54,
    metalness: 0.02,
    color: 0xffffff,
  });
  applyGentleLeafBreeze(fernFrondMat, 'pashupati-fern-frond-wind-v1', 0.018);

  // 5. Feathery Pinnate Sayapatri Marigold Foliage Tuft (512x512 RGBA + Normal)
  let mgMap: THREE.CanvasTexture | undefined;
  let mgNormal: THREE.CanvasTexture | undefined;
  const mgPair = makeBotanyCanvas(512, 512);
  if (mgPair) {
    const [mc, mCtx] = mgPair;
    const [mhc, mhCtx] = makeBotanyCanvas(512, 512)!;
    mCtx.clearRect(0, 0, 512, 512);
    mhCtx.fillStyle = '#787878';
    mhCtx.fillRect(0, 0, 512, 512);

    const stems: Array<[number, number, number, number]> = [
      [256, 510, 256, 95],
      [256, 440, 132, 165],
      [256, 432, 380, 165],
      [256, 345, 174, 98],
      [256, 340, 338, 98],
    ];
    for (const [x0, y0, x1, y1] of stems) {
      mCtx.strokeStyle = '#3d6326';
      mCtx.lineWidth = 5.5;
      mCtx.lineCap = 'round';
      mCtx.beginPath();
      mCtx.moveTo(x0, y0);
      mCtx.lineTo(x1, y1);
      mCtx.stroke();

      mhCtx.strokeStyle = '#d0d0d0';
      mhCtx.lineWidth = 5.5;
      mhCtx.beginPath();
      mhCtx.moveTo(x0, y0);
      mhCtx.lineTo(x1, y1);
      mhCtx.stroke();

      const steps = 6;
      const baseAng = Math.atan2(x1 - x0, y0 - y1);
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const px = THREE.MathUtils.lerp(x0, x1, t);
        const py = THREE.MathUtils.lerp(y0, y1, t);
        for (const sgn of [-1, 1] as const) {
          paintDetailedLeaf(
            mCtx,
            mhCtx,
            px,
            py,
            baseAng + sgn * 0.72,
            48 - t * 14,
            11,
            '#2a5d22',
            '#3c7a2d',
            '#5b983b',
            'rgba(164, 206, 108, 0.5)',
            true,
          );
        }
      }
    }
    mgMap = makeCachedTex('pashupati-marigold-leaf-albedo-v1', mc, true, true);
    mgNormal = makeCachedTex('pashupati-marigold-leaf-normal-v1', heightToNormalCanvas(mhc, 2.0), false, true);
  }
  const marigoldSprigMat = new THREE.MeshStandardMaterial({
    map: mgMap,
    normalMap: mgNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0.01,
    color: 0xffffff,
  });
  applyGentleLeafBreeze(marigoldSprigMat, 'pashupati-marigold-leaf-wind-v1', 0.014);

  const pebbleMat = new THREE.MeshStandardMaterial({
    color: 0x7b7f7c,
    roughness: 0.84,
    metalness: 0.04,
  });

  const jasminePetalMat = new THREE.MeshStandardMaterial({
    color: 0xfaf5e6,
    emissive: 0x262014,
    emissiveIntensity: 0.08,
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const hibiscusPetalMat = new THREE.MeshStandardMaterial({
    color: 0xcf2b38,
    emissive: 0x2d0408,
    emissiveIntensity: 0.12,
    roughness: 0.46,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  cachedBotanyMats = {
    soilMat,
    barkMat,
    shrubSprigMat,
    fernFrondMat,
    marigoldSprigMat,
    pebbleMat,
    jasminePetalMat,
    hibiscusPetalMat,
  };
  return cachedBotanyMats;
}

// =============================================================================
// SCULPTED 3D BOTANICAL GEOMETRY PRIMITIVES
// =============================================================================

function prepBotanyGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const cnt = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

export function createTaperedWoodyBranchGeo(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubSegs = 8,
  radSegs = 6,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();
  const prevTan = curve.getTangentAt(0).normalize();
  const refAxis = Math.abs(prevTan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const nVec = new THREE.Vector3().crossVectors(prevTan, refAxis).normalize();
  const bVec = new THREE.Vector3().crossVectors(prevTan, nVec).normalize();
  const tan = new THREE.Vector3();
  const q = new THREE.Quaternion();

  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    curve.getPointAt(t, P);
    if (i > 0) {
      curve.getTangentAt(t, tan).normalize();
      q.setFromUnitVectors(prevTan, tan);
      nVec.applyQuaternion(q).normalize();
      bVec.crossVectors(tan, nVec).normalize();
      prevTan.copy(tan);
    }
    const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
    for (let j = 0; j <= radSegs; j++) {
      const ang = (j / radSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const knot = 1.0 + 0.08 * Math.sin(ang * 3 + t * 7.0);
      N.set(
        cos * nVec.x + sin * bVec.x,
        cos * nVec.y + sin * bVec.y,
        cos * nVec.z + sin * bVec.z,
      ).normalize();
      v.copy(P).addScaledVector(N, r * knot);
      positions.push(v.x, v.y, v.z);
      uvs.push(j / radSegs, t * 2.0);
    }
  }

  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = (radSegs + 1) * i + j;
      const b = (radSegs + 1) * (i + 1) + j;
      const c = (radSegs + 1) * (i + 1) + (j + 1);
      const d = (radSegs + 1) * i + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const endTan = curve.getTangentAt(1).normalize();
  const apex = points[points.length - 1].clone().addScaledVector(endTan, Math.max(0.008, rEnd * 1.4));
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  uvs.push(0.5, 2.1);
  const lastRing = (radSegs + 1) * tubSegs;
  for (let j = 0; j < radSegs; j++) {
    indices.push(lastRing + j, lastRing + j + 1, apexIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  nonIdx.computeVertexNormals();
  return nonIdx;
}

/**
 * 3-shoot intersecting cupped & gracefully arched 3D foliage rosette geometry
 * (replaces flat billboards and coarse spheres with multi-plane curved 3D volume).
 */
export function createMultiShoot3DBoughGeo(width: number, height: number, arch = 0.24, cup = 0.08): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const shoots: Array<{ yaw: number; pitch: number; scale: number }> = [
    { yaw: 0, pitch: 0.16, scale: 1.0 },
    { yaw: (Math.PI * 2) / 3 + 0.12, pitch: 0.28, scale: 0.92 },
    { yaw: (Math.PI * 4) / 3 - 0.10, pitch: 0.22, scale: 0.90 },
  ];

  for (const sh of shoots) {
    const plane = new THREE.PlaneGeometry(width * sh.scale, height * sh.scale, 4, 5);
    plane.translate(0, (height * sh.scale) * 0.5, 0);
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const v = Math.max(0, Math.min(1, y / (height * sh.scale)));
      const uNorm = x / (width * sh.scale * 0.5);
      const droopY = -Math.pow(v, 2.05) * (arch * 0.34);
      const bendZ = Math.pow(v, 1.45) * arch - uNorm * uNorm * cup * (0.35 + 0.65 * v);
      pos.setY(i, y + droopY);
      pos.setZ(i, pos.getZ(i) + bendZ);
    }
    plane.rotateX(sh.pitch);
    plane.rotateY(sh.yaw);
    plane.computeVertexNormals();
    parts.push(prepBotanyGeo(plane));
    plane.dispose();
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

export function createArchedFernBladeGeo(width: number, length: number, archDrop: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 3, 7);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = Math.max(0, Math.min(1, y / length));
    const uNorm = x / (width * 0.5);
    // Arch gracefully outward & droop cleanly near the outer tip
    const zOut = Math.pow(v, 1.15) * length * 0.72;
    const yArch = Math.sin(v * Math.PI * 0.85) * length * 0.24 - Math.pow(v, 2.3) * archDrop - uNorm * uNorm * 0.032;
    pos.setY(i, y * 0.42 + yArch);
    pos.setZ(i, pos.getZ(i) + zOut);
  }
  geo.computeVertexNormals();
  return prepBotanyGeo(geo);
}

export function createFivePetalCuppedBlossomGeo(radius = 0.032): THREE.BufferGeometry {
  const pShape = new THREE.Shape();
  pShape.moveTo(0, 0);
  pShape.bezierCurveTo(radius * 0.48, radius * 0.28, radius * 0.52, radius * 0.85, 0, radius);
  pShape.bezierCurveTo(-radius * 0.52, radius * 0.85, -radius * 0.48, radius * 0.28, 0, 0);
  const singlePetal = new THREE.ExtrudeGeometry(pShape, {
    depth: 0.0025,
    bevelEnabled: false,
    curveSegments: 5,
  });
  singlePetal.translate(0, 0, -0.00125);

  const parts: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);

  for (let p = 0; p < 5; p++) {
    const ang = (p / 5) * Math.PI * 2;
    const pg = prepBotanyGeo(singlePetal);
    e.set(1.06, ang, 0);
    q.setFromEuler(e);
    pos.set(Math.sin(ang) * radius * 0.16, 0.002, Math.cos(ang) * radius * 0.16);
    m.compose(pos, q, sc);
    pg.applyMatrix4(m);
    parts.push(pg);
  }
  singlePetal.dispose();

  const centerBud = prepBotanyGeo(new THREE.IcosahedronGeometry(radius * 0.22, 0));
  centerBud.translate(0, 0.007, 0);
  parts.push(centerBud);

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

export function createContouredRootMoundGeo(radius: number, height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, height),
    new THREE.Vector2(radius * 0.28, height * 0.88),
    new THREE.Vector2(radius * 0.56, height * 0.62),
    new THREE.Vector2(radius * 0.84, height * 0.26),
    new THREE.Vector2(radius, 0.0),
    new THREE.Vector2(0.001, 0.0),
  ];
  const geo = new THREE.LatheGeometry(pts, 14).toNonIndexed();
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const ripple = 1.0 + 0.14 * Math.sin(x * 9.5 + z * 7.2);
      pos.setX(i, x * ripple);
      pos.setZ(i, z * ripple);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export interface PlanterSectorSpec {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/**
 * Populates the 4 East Bank brick-curbed botanical garden beds with ultra-detailed,
 * organic multi-stemmed flowering shrubs, layered 3D arched leaf sprays, pinnate sword ferns,
 * sculpted 24-petal Sayapatri marigolds, Makhamali rosettes, cupped Chameli jasmine & hibiscus
 * blooms, rich humus loam mounds, and mossy river stones.
 */
export function buildEastBankBotanicalPlanters(
  planterSectors: ReadonlyArray<PlanterSectorSpec>,
  baseY: number,
  mats: { dachiAppaBrickMat: THREE.Material; granitePlinthMat: THREE.Material },
  pMats: BagmatiPrecinctMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'EastBankBotanicalGardenBeds';

  const bMats = getPlanterBotanyMaterials();
  const floralGeos = getFloralBlossomGeos();

  const woodParts: THREE.BufferGeometry[] = [];
  const moundParts: THREE.BufferGeometry[] = [];

  const boughTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
  const fernTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
  const mgLeafTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
  const goldBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const saffronBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const crimsonBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const jasmineBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const hibiscusBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const pebbleTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: THREE.Vector3; tone: number }> = [];

  const GOLDEN_ANGLE = 2.399963229728653;

  planterSectors.forEach(({ x0, x1, z0, z1 }, bedIdx) => {
    const pw = x1 - x0;
    const pd = z1 - z0;
    const pcx = (x0 + x1) * 0.5;
    const pcz = (z0 + z1) * 0.5;
    const curbT = 0.18;
    const curbH = 0.22;

    // 1. Disjoint Dachi Appa brick curb sides + granite coping caps
    for (const sz of [-1, 1]) {
      const strip = new THREE.Mesh(
        makeWorldScaledBox(pw, curbH, curbT, 0.9, 0.6),
        mats.dachiAppaBrickMat,
      );
      strip.position.set(pcx, baseY + curbH * 0.5, pcz + sz * (pd * 0.5 - curbT * 0.5));
      strip.castShadow = true;
      strip.receiveShadow = true;
      group.add(strip);

      const cap = new THREE.Mesh(
        makeWorldScaledBox(pw + 0.04, 0.04, curbT + 0.04, 0.9, 0.4),
        mats.granitePlinthMat,
      );
      cap.position.set(pcx, baseY + curbH + 0.02, pcz + sz * (pd * 0.5 - curbT * 0.5));
      cap.receiveShadow = true;
      group.add(cap);
    }
    for (const sx of [-1, 1]) {
      const sideD = pd - curbT * 2;
      const strip = new THREE.Mesh(
        makeWorldScaledBox(curbT, curbH, sideD, 0.9, 0.6),
        mats.dachiAppaBrickMat,
      );
      strip.position.set(pcx + sx * (pw * 0.5 - curbT * 0.5), baseY + curbH * 0.5, pcz);
      strip.castShadow = true;
      strip.receiveShadow = true;
      group.add(strip);

      const cap = new THREE.Mesh(
        makeWorldScaledBox(curbT + 0.04, 0.04, sideD - 0.04, 0.9, 0.4),
        mats.granitePlinthMat,
      );
      cap.position.set(pcx + sx * (pw * 0.5 - curbT * 0.5), baseY + curbH + 0.02, pcz);
      cap.receiveShadow = true;
      group.add(cap);
    }

    // 2. Dark Humus Loam Soil Floor (replaces gray stone bed!)
    const innerW = pw - curbT * 2;
    const innerD = pd - curbT * 2;
    const soilTopY = baseY + 0.16;
    const soil = new THREE.Mesh(
      makeWorldScaledBox(innerW, 0.16, innerD, 1.4, 1.4),
      bMats.soilMat,
    );
    soil.position.set(pcx, baseY + 0.08, pcz);
    soil.receiveShadow = true;
    group.add(soil);

    // 3. Hero Multi-Stemmed Flowering Shrubs + Fern Borders + Marigold Clusters
    const shrubCount = pw > 6.0 ? 5 : 3;
    const innerHalfZ = innerD * 0.5 - 0.36;

    for (let s = 0; s < shrubCount; s++) {
      const seed = bedIdx * 97 + s * 31 + 7;
      const frac = (s + 0.5) / shrubCount - 0.5;
      const sx = pcx + frac * (innerW - 1.32) + (hash01(seed, 3) - 0.5) * 0.16;
      const sz = pcz + (s % 2 === 0 ? 1 : -1) * Math.min(0.42, innerHalfZ * 0.48) + (hash01(seed, 7) - 0.5) * 0.14;
      const bushScale = 0.88 + hash01(seed, 11) * 0.24;

      // Sculpted root-crown soil mound
      const mound = createContouredRootMoundGeo(0.56 * bushScale, 0.085);
      mound.translate(sx, soilTopY - 0.005, sz);
      moundParts.push(mound);

      const crownY = soilTopY + 0.06;

      // 6 Crooked Multi-Order Woody Stems & Forking Secondary Twigs
      const stemCount = 6;
      for (let st = 0; st < stemCount; st++) {
        const stemAng = st * GOLDEN_ANGLE + hash01(seed, st * 7 + 5) * 0.45;
        const reach = (0.36 + hash01(seed, st * 11 + 2) * 0.22) * bushScale;
        const tipH = (0.44 + hash01(seed, st * 13 + 9) * 0.24) * bushScale;

        const p0 = new THREE.Vector3(sx + Math.cos(stemAng) * 0.04, crownY - 0.04, sz + Math.sin(stemAng) * 0.04);
        const pMid = new THREE.Vector3(
          sx + Math.cos(stemAng) * reach * 0.52,
          crownY + tipH * 0.46,
          sz + Math.sin(stemAng) * reach * 0.52,
        );
        const pTip = new THREE.Vector3(
          sx + Math.cos(stemAng + 0.16) * reach,
          crownY + tipH,
          sz + Math.sin(stemAng + 0.16) * reach,
        );
        woodParts.push(createTaperedWoodyBranchGeo([p0, pMid, pTip], 0.023 * bushScale, 0.006, 6, 5));

        // Mount curved 3D foliage bough sprays onto main stem fork & tip
        boughTransforms.push({
          pos: pMid.clone(),
          eul: new THREE.Euler(0.48 + hash01(seed, st * 19) * 0.2, stemAng, (hash01(seed, st * 23) - 0.5) * 0.3, 'YXZ'),
          scale: (0.48 + hash01(seed, st * 29) * 0.12) * bushScale,
          tone: 0.22 + hash01(seed, st * 31) * 0.24,
        });
        boughTransforms.push({
          pos: pTip.clone(),
          eul: new THREE.Euler(0.32 + hash01(seed, st * 37) * 0.22, stemAng + 0.2, (hash01(seed, st * 41) - 0.5) * 0.25, 'YXZ'),
          scale: (0.46 + hash01(seed, st * 43) * 0.14) * bushScale,
          tone: 0.55 + hash01(seed, st * 47) * 0.38,
        });

        // 2 Forked secondary twigs branching left & right off each main stem
        for (const sgn of [-1, 1] as const) {
          const twigAng = stemAng + sgn * (0.58 + hash01(seed, st * 53 + sgn) * 0.24);
          const twigLen = (0.24 + hash01(seed, st * 59 + sgn) * 0.14) * bushScale;
          const twigTip = new THREE.Vector3(
            pMid.x + Math.cos(twigAng) * twigLen,
            pMid.y + (0.14 + hash01(seed, st * 61 + sgn) * 0.14) * bushScale,
            pMid.z + Math.sin(twigAng) * twigLen,
          );
          woodParts.push(createTaperedWoodyBranchGeo([pMid, twigTip], 0.011 * bushScale, 0.004, 4, 4));

          const twigMid = pMid.clone().lerp(twigTip, 0.55);
          boughTransforms.push({
            pos: twigMid,
            eul: new THREE.Euler(0.56 + hash01(seed, st * 67 + sgn) * 0.2, twigAng, sgn * 0.16, 'YXZ'),
            scale: (0.42 + hash01(seed, st * 71 + sgn) * 0.14) * bushScale,
            tone: 0.35 + hash01(seed, st * 73 + sgn) * 0.45,
          });
          boughTransforms.push({
            pos: twigTip.clone(),
            eul: new THREE.Euler(0.38 + hash01(seed, st * 79 + sgn) * 0.24, twigAng, -sgn * 0.12, 'YXZ'),
            scale: (0.38 + hash01(seed, st * 83 + sgn) * 0.14) * bushScale,
            tone: 0.62 + hash01(seed, st * 89 + sgn) * 0.35,
          });

          // Delicate cupped 3D Chameli jasmine & scarlet hibiscus blossoms on outer shoot tips
          const bloomPick = (st + (sgn > 0 ? 1 : 0) + s) % 5;
          const bloomPos = twigTip.clone().add(new THREE.Vector3(
            Math.cos(twigAng) * 0.07 * bushScale,
            0.09 * bushScale,
            Math.sin(twigAng) * 0.07 * bushScale,
          ));
          const bloomEul = new THREE.Euler(
            0.35 + (hash01(seed, st * 97 + sgn) - 0.5) * 0.35,
            twigAng,
            (hash01(seed, st * 101 + sgn) - 0.5) * 0.3,
            'YXZ',
          );
          if (bloomPick === 0 || bloomPick === 2) {
            jasmineBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.05 + hash01(seed, st * 3) * 0.35 });
          } else if (bloomPick === 1) {
            hibiscusBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.15 + hash01(seed, st * 5) * 0.32 });
          } else if (bloomPick === 3) {
            crimsonBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.15 + hash01(seed, st * 7) * 0.3 });
          }
        }
      }

      // Inner shaded crown core boughs + upper asymmetrical crown shoots for lush fullness
      for (let c = 0; c < 6; c++) {
        const ca = c * GOLDEN_ANGLE + hash01(seed, c * 17) * 0.5;
        const isHigh = c >= 3;
        boughTransforms.push({
          pos: new THREE.Vector3(
            sx + Math.cos(ca) * (isHigh ? 0.11 : 0.08) * bushScale,
            crownY + (isHigh ? 0.44 : 0.24) * bushScale,
            sz + Math.sin(ca) * (isHigh ? 0.11 : 0.08) * bushScale,
          ),
          eul: new THREE.Euler(isHigh ? 0.18 : 0.42, ca, (hash01(seed, c * 43) - 0.5) * 0.2, 'YXZ'),
          scale: (isHigh ? 0.44 : 0.52) * bushScale,
          tone: isHigh ? 0.78 : 0.14,
        });
      }

      // 8 Radiating Pinnate Sword-Fern Fronds fanning around each shrub base
      for (let f = 0; f < 8; f++) {
        const fa = (f / 8) * Math.PI * 2 + hash01(seed, f * 13) * 0.38;
        fernTransforms.push({
          pos: new THREE.Vector3(sx + Math.cos(fa) * 0.20 * bushScale, soilTopY + 0.01, sz + Math.sin(fa) * 0.20 * bushScale),
          eul: new THREE.Euler(0.14 + hash01(seed, f * 17) * 0.18, fa, (hash01(seed, f * 23) - 0.5) * 0.15, 'YXZ'),
          scale: (0.72 + hash01(seed, f * 29) * 0.28) * bushScale,
          tone: 0.35 + hash01(seed, f * 31) * 0.45,
        });
      }

      // Foreground Sayapatri Marigold + Feathery Foliage Clumps between shrubs
      const mgOffsetZ = (s % 2 === 0 ? -1 : 1) * Math.min(0.72, innerHalfZ * 0.84);
      const mx = sx + (hash01(seed, 41) - 0.5) * 0.24;
      const mz = pcz + mgOffsetZ;
      for (let m = 0; m < 3; m++) {
        const ma = m * 2.094 + hash01(seed, m * 17);
        mgLeafTransforms.push({
          pos: new THREE.Vector3(mx + Math.cos(ma) * 0.08, soilTopY - 0.01, mz + Math.sin(ma) * 0.08),
          eul: new THREE.Euler(0.28 + hash01(seed, m * 19) * 0.15, ma, 0, 'YXZ'),
          scale: 0.34 + hash01(seed, m * 23) * 0.10,
          tone: 0.4 + hash01(seed, m * 29) * 0.4,
        });
        const bx = mx + Math.cos(ma + 0.2) * (0.14 + m * 0.03);
        const bz = mz + Math.sin(ma + 0.2) * (0.14 + m * 0.03);
        const bItem = {
          pos: new THREE.Vector3(bx, soilTopY + 0.20 + hash01(seed, m * 37) * 0.09, bz),
          eul: new THREE.Euler(0.24, ma, (hash01(seed, m * 41) - 0.5) * 0.3, 'YXZ'),
          scale: 1.45 + hash01(seed, m * 43) * 0.42,
        };
        if ((s + m) % 2 === 0) goldBloomTransforms.push(bItem);
        else saffronBloomTransforms.push(bItem);
      }
    }

    // 4. Planter Corner Fern Rosettes & River Stone Borders (eliminates bare rectangular corners!)
    for (const cxSign of [-1, 1]) {
      for (const czSign of [-1, 1]) {
        const rx = pcx + cxSign * (innerW * 0.5 - 0.36);
        const rz = pcz + czSign * (innerD * 0.5 - 0.34);
        const cSeed = bedIdx * 43 + (cxSign > 0 ? 1 : 0) * 11 + (czSign > 0 ? 1 : 0) * 17;
        for (let cf = 0; cf < 5; cf++) {
          const fa = (cf / 5) * Math.PI * 2 + hash01(cSeed, cf * 7);
          fernTransforms.push({
            pos: new THREE.Vector3(rx, soilTopY + 0.01, rz),
            eul: new THREE.Euler(0.18 + hash01(cSeed, cf * 11) * 0.16, fa, 0, 'YXZ'),
            scale: 0.56 + hash01(cSeed, cf * 13) * 0.22,
            tone: 0.25 + hash01(cSeed, cf * 19) * 0.5,
          });
        }
      }
    }

    // Smooth Mossy River Stones & Fallen Petals scattered on humus bed
    const pebbleCount = pw > 6.0 ? 14 : 9;
    for (let p = 0; p < pebbleCount; p++) {
      const pSeed = bedIdx * 61 + p * 19;
      const px = pcx + (hash01(pSeed, 3) - 0.5) * (innerW - 0.45);
      const pz = pcz + (hash01(pSeed, 7) - 0.5) * (innerD - 0.42);
      const sc = 0.72 + hash01(pSeed, 11) * 0.68;
      pebbleTransforms.push({
        pos: new THREE.Vector3(px, soilTopY + 0.015 * sc, pz),
        eul: new THREE.Euler(hash01(pSeed, 13) * 0.4, hash01(pSeed, 17) * Math.PI * 2, hash01(pSeed, 23) * 0.4),
        scale: new THREE.Vector3(sc * 1.25, sc * 0.52, sc * 0.95),
        tone: hash01(pSeed, 29),
      });
    }
  });

  // Merge organic root-crown soil mounds & woody shrub branch skeletons cleanly
  if (moundParts.length > 0) {
    const moundGeo = mergeGeometries(moundParts, false)!;
    moundParts.forEach((m) => m.dispose());
    const moundMesh = new THREE.Mesh(moundGeo, bMats.soilMat);
    moundMesh.receiveShadow = true;
    moundMesh.userData.nonCollidable = true;
    group.add(moundMesh);
  }

  if (woodParts.length > 0) {
    const woodGeo = mergeGeometries(woodParts, false)!;
    woodParts.forEach((w) => w.dispose());
    const woodMesh = new THREE.Mesh(woodGeo, bMats.barkMat);
    woodMesh.castShadow = true;
    woodMesh.receiveShadow = true;
    woodMesh.userData.nonCollidable = true;
    group.add(woodMesh);
  }

  // Helper to populate InstancedMesh cleanly with optional HSL / earth palette tinting
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const buildInstancedLayer = (
    name: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    items: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number | THREE.Vector3; tone?: number }>,
    tintMode: 'foliage' | 'stone' | 'none',
    castShadow = true,
  ) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    inst.name = name;
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    inst.userData.nonCollidable = true;
    inst.userData.noMerge = true;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.copy(it.pos);
      dummy.rotation.copy(it.eul);
      if (typeof it.scale === 'number') dummy.scale.setScalar(it.scale);
      else dummy.scale.copy(it.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      if (tintMode === 'foliage') {
        const t = it.tone ?? 0.5;
        // Rich natural chlorophyll luminance variation (kept near white so painted texture hues stay authentic)
        color.setRGB(0.76 + t * 0.28, 0.80 + t * 0.26, 0.72 + t * 0.22);
        inst.setColorAt(i, color);
      } else if (tintMode === 'stone') {
        const t = it.tone ?? 0.5;
        color.setRGB(0.68 + t * 0.30, 0.72 + t * 0.28, 0.66 + t * 0.24);
        inst.setColorAt(i, color);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  };

  const boughGeo = createMultiShoot3DBoughGeo(0.74, 0.76, 0.22, 0.085);
  const fernGeo = createArchedFernBladeGeo(0.28, 0.56, 0.12);
  const mgLeafGeo = createMultiShoot3DBoughGeo(0.64, 0.68, 0.16, 0.06);
  const jasmineGeo = createFivePetalCuppedBlossomGeo(0.032);
  const hibiscusGeo = createFivePetalCuppedBlossomGeo(0.044);
  const pebbleGeo = new THREE.IcosahedronGeometry(0.065, 1);

  buildInstancedLayer('PlanterShrubLeafBoughs', boughGeo, bMats.shrubSprigMat, boughTransforms, 'foliage', true);
  buildInstancedLayer('PlanterBasalFernFronds', fernGeo, bMats.fernFrondMat, fernTransforms, 'foliage', true);
  buildInstancedLayer('PlanterMarigoldFoliage', mgLeafGeo, bMats.marigoldSprigMat, mgLeafTransforms, 'foliage', true);
  buildInstancedLayer('PlanterMarigoldGoldBlooms', floralGeos.marigoldHeadGeo, pMats.marigoldGoldMat, goldBloomTransforms, 'none', true);
  buildInstancedLayer('PlanterMarigoldSaffronBlooms', floralGeos.marigoldHeadGeo, pMats.marigoldSaffronMat, saffronBloomTransforms, 'none', true);
  buildInstancedLayer('PlanterMakhamaliBlooms', floralGeos.makhamaliHeadGeo, pMats.makhamaliCrimsonMat, crimsonBloomTransforms, 'none', true);
  buildInstancedLayer('PlanterChameliJasmineBlooms', jasmineGeo, bMats.jasminePetalMat, jasmineBloomTransforms, 'none', false);
  buildInstancedLayer('PlanterScarletHibiscusBlooms', hibiscusGeo, bMats.hibiscusPetalMat, hibiscusBloomTransforms, 'none', false);
  buildInstancedLayer('PlanterRiverPebbles', pebbleGeo, bMats.pebbleMat, pebbleTransforms, 'stone', false);

  return group;
}
