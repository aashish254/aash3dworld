import * as THREE from 'three';
import {
  createDetailedGajurSpire,
  createRealisticDiyoFireRig,
  weldLatheSeamNormals,
} from './janakiMandirCraft';
import {
  createCarvedLotusPetalGeometry,
  createMarigoldFloretGeometry,
} from './mayaDeviSculptureGeo';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import {
  buildDetailedStairwayPujaThali,
  buildSculptedPadmaDiyoLamp,
  getTempleDetailsSharedCache,
} from './pashupatinathTempleDetails';
import {
  createAnimatedMilkPoolMaterial,
  createAnimatedMilkStreamMaterial,
  createAnimatedSpoutMilkMaterial,
  createAnimatedYoniMilkTrenchMaterial,
  createCobraEyeCorneaGeometry,
  createCobraMouthPalateGeometry,
  createCurvedCobraFangGeometry,
  createFloatingRosePetalGeometry,
  createForkedCobraTongueGeometry,
  createMilkPoolMeniscusGeometry,
  createMultiPetalMarigoldGeometry,
  createRealisticBelLeafGeometry,
  createRealisticCobraDiademGeometry,
  createRealisticCobraHeadGeometry,
  createRealisticCobraHoodGeometry,
  createRealisticCobraHoodRimGeometry,
  createRealisticCobraJawGeometry,
  createRealisticJasmineBlossomGeometry,
  createRealisticMilkStreamGeometry,
  createRealisticNagaBellyMaterial,
  createRealisticNagaEyeMaterial,
  createRealisticNagaSilverMaterial,
  createRealisticSerpentBodyGeometry,
  createSplashCrownGeometry,
  getRealisticBowlFloraMaterials,
} from './pashupatinathGarbhagrihaRealism';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

export interface GarbhagrihaMaterials {
  shaligramWetMat: THREE.MeshPhysicalMaterial;
  carvedFaceBasaltMat: THREE.MeshPhysicalMaterial;
  nagaScaleSilverMat: THREE.MeshStandardMaterial;
  nagaBellyGoldMat: THREE.MeshStandardMaterial;
  nagaEyeRubyMat: THREE.MeshPhysicalMaterial;
  nagaEyeAmberMat: THREE.MeshPhysicalMaterial;
  nagaPalateMat: THREE.MeshPhysicalMaterial;
  cofferTimberMat: THREE.MeshStandardMaterial;
  sanctumMandalaFloorMat: THREE.MeshPhysicalMaterial;
  abhishekaWaterMat: THREE.MeshPhysicalMaterial;
  milkStreamMat: THREE.MeshPhysicalMaterial;
  crimsonSilkMat: THREE.MeshStandardMaterial;
  vibhutiAshMat: THREE.MeshStandardMaterial;
  chandanPasteMat: THREE.MeshStandardMaterial;
  rudrakshaMat: THREE.MeshStandardMaterial;
  rubyGemMat: THREE.MeshPhysicalMaterial;
  emeraldGemMat: THREE.MeshPhysicalMaterial;
  jasmineWhiteMat: THREE.MeshStandardMaterial;
  copperKundMat: THREE.MeshStandardMaterial;
  darkCavityBronzeMat: THREE.MeshStandardMaterial;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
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

function hash2d(x: number, y: number, seed = 43): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const src = ctx ? ctx.getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
  const [out, outCtx] = makeCanvas(w, h);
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
  outCtx.putImageData(img, 0, 0);
  return out;
}

function buildTex(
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
 * Procedurally synthesized high-detail PBR materials tailored exclusively for
 * the Pashupatinath Garbhagriha inner sanctum (glistening Shaligram basalt,
 * scaled Vasuki silver, seamless Sal ceiling timber, honed slate mandala floor,
 * and translucent Abhisheka water).
 */
export function getGarbhagrihaMaterials(mats: PashupatinathPbrMaterials): GarbhagrihaMaterials {
  return {
    shaligramWetMat: getCachedMaterial(mats, 'pashupati-garbha-shaligram-wet-mat-v2', () => {
      const s = 256;
      const [hCanvas, hCtx] = makeCanvas(s, s);
      hCtx.fillStyle = '#808080';
      hCtx.fillRect(0, 0, s, s);
      // Fine fossil basalt grain & vertical wet Abhisheka water micro-channels
      for (let i = 0; i < 3600; i++) {
        const x = hash2d(i, 3, 71) * s;
        const y = hash2d(i, 7, 83) * s;
        const v = 120 + Math.round(hash2d(i, 11, 97) * 16);
        hCtx.fillStyle = `rgba(${v},${v},${v},0.28)`;
        hCtx.fillRect(x, y, 1.2, 2.0);
      }
      for (let k = 0; k < 28; k++) {
        const sx = hash2d(k, 19, 109) * s;
        const sy = hash2d(k, 23, 113) * s;
        hCtx.strokeStyle = 'rgba(156,156,156,0.22)';
        hCtx.lineWidth = 1.6;
        hCtx.beginPath();
        hCtx.moveTo(sx, sy);
        hCtx.bezierCurveTo(sx + 8, sy + 28, sx - 6, sy + 58, sx + 3, sy + 92);
        hCtx.stroke();
      }
      const normalTex = getCachedTexture('pashupati-garbha-shaligram-normal-v2', () =>
        buildTex(heightCanvasToNormal(hCanvas, 0.72), false, 2, 2),
      );

      const [rCanvas, rCtx] = makeCanvas(s, s);
      rCtx.fillStyle = '#262626'; // slick polished black obsidian
      rCtx.fillRect(0, 0, s, s);
      for (let k = 0; k < 32; k++) {
        const sx = hash2d(k, 29, 127) * s;
        const grad = rCtx.createLinearGradient(sx, 0, sx + 9, s);
        grad.addColorStop(0, '#101010');
        grad.addColorStop(0.5, '#0c0c0c');
        grad.addColorStop(1, '#343434');
        rCtx.fillStyle = grad;
        rCtx.fillRect(sx, 0, 9, s);
      }
      const roughTex = getCachedTexture('pashupati-garbha-shaligram-rough-v2', () =>
        buildTex(rCanvas, false, 2, 1),
      );

      return new THREE.MeshPhysicalMaterial({
        color: 0x020203,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.12, 0.12),
        roughnessMap: roughTex,
        roughness: 0.16,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 0.28,
      });
    }),

    carvedFaceBasaltMat: getCachedMaterial(mats, 'pashupati-garbha-face-basalt-mat-v2', () => {
      const s = 256;
      const [hCanvas, hCtx] = makeCanvas(s, s);
      hCtx.fillStyle = '#808080';
      hCtx.fillRect(0, 0, s, s);
      for (let i = 0; i < 6500; i++) {
        const x = hash2d(i, 5, 137) * s;
        const y = hash2d(i, 13, 149) * s;
        const v = 122 + Math.round(hash2d(i, 17, 151) * 14);
        hCtx.fillStyle = `rgba(${v},${v},${v},0.28)`;
        hCtx.fillRect(x, y, 1.0, 1.0);
      }
      const normalTex = getCachedTexture('pashupati-garbha-face-normal-v2', () =>
        buildTex(heightCanvasToNormal(hCanvas, 0.55), false, 2, 2),
      );
      return new THREE.MeshPhysicalMaterial({
        color: 0x080a0f,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.14, 0.14),
        roughness: 0.22,
        metalness: 0.04,
        clearcoat: 0.90,
        clearcoatRoughness: 0.10,
        envMapIntensity: 0.54,
      });
    }),

    nagaScaleSilverMat: createRealisticNagaSilverMaterial(mats),

    nagaBellyGoldMat: createRealisticNagaBellyMaterial(mats),

    nagaEyeRubyMat: createRealisticNagaEyeMaterial(mats, true),

    nagaEyeAmberMat: createRealisticNagaEyeMaterial(mats, false),

    nagaPalateMat: getCachedMaterial(mats, 'pashupati-naga-mouth-palate-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x3b0c14,
        roughness: 0.14,
        metalness: 0.02,
        clearcoat: 0.92,
        clearcoatRoughness: 0.06,
      }),
    ),

    cofferTimberMat: getCachedMaterial(mats, 'pashupati-garbha-coffer-timber-mat', () => {
      const s = 512;
      const [aCanvas, aCtx] = makeCanvas(s, s);
      const [hCanvas, hCtx] = makeCanvas(s, s);
      aCtx.fillStyle = '#472515';
      aCtx.fillRect(0, 0, s, s);
      hCtx.fillStyle = '#808080';
      hCtx.fillRect(0, 0, s, s);

      // Seamless longitudinal Nepali Sal-wood grain (zero horizontal rectangular stripe boxes!)
      for (let x = 0; x < s; x += 2) {
        const grain = Math.sin(x * 0.08) * 0.5 + hash2d(x, 3, 211) * 0.5;
        aCtx.fillStyle =
          grain > 0.55 ? 'rgba(98, 56, 32, 0.36)' : 'rgba(30, 14, 7, 0.38)';
        aCtx.fillRect(x, 0, 2, s);
        const hv = Math.round(114 + grain * 34);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(x, 0, 2, s);
      }
      // Subtle organic wood cathedral streaks along Y
      for (let k = 0; k < 28; k++) {
        const kx = hash2d(k, 1, 223) * s;
        const kw = 10 + hash2d(k, 2, 227) * 20;
        aCtx.strokeStyle = 'rgba(26, 12, 6, 0.22)';
        aCtx.lineWidth = 1.5;
        aCtx.beginPath();
        aCtx.ellipse(kx, (k * 37) % s, kw, 82, 0, 0, Math.PI * 2);
        aCtx.stroke();
      }

      const albedoTex = getCachedTexture('pashupati-garbha-timber-albedo', () =>
        buildTex(aCanvas, true, 2, 2),
      );
      const normalTex = getCachedTexture('pashupati-garbha-timber-normal', () =>
        buildTex(heightCanvasToNormal(hCanvas, 1.3), false, 2, 2),
      );
      return new THREE.MeshStandardMaterial({
        map: albedoTex,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0x86583a,
        roughness: 0.82,
        metalness: 0.04,
        envMapIntensity: 0.22,
      });
    }),

    sanctumMandalaFloorMat: getCachedMaterial(mats, 'pashupati-garbha-slate-floor-mat', () => {
      const s = 512;
      const [aCanvas, aCtx] = makeCanvas(s, s);
      const [hCanvas, hCtx] = makeCanvas(s, s);
      const [rCanvas, rCtx] = makeCanvas(s, s);
      aCtx.fillStyle = '#1d2229';
      aCtx.fillRect(0, 0, s, s);
      hCtx.fillStyle = '#808080';
      hCtx.fillRect(0, 0, s, s);
      rCtx.fillStyle = '#4e4e4e'; // honed damp satin slate
      rCtx.fillRect(0, 0, s, s);

      // Honed dark Kathmandu slate slabs with subtle radial/diagonal veins & damp sheen patches
      for (let i = 0; i < 9000; i++) {
        const x = hash2d(i, 7, 311) * s;
        const y = hash2d(i, 11, 313) * s;
        const v = 34 + Math.round(hash2d(i, 13, 317) * 24);
        aCtx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 9}, 0.25)`;
        aCtx.fillRect(x, y, 1.5, 1.5);
        const hv = 122 + Math.round(hash2d(i, 17, 331) * 14);
        hCtx.fillStyle = `rgba(${hv},${hv},${hv},0.28)`;
        hCtx.fillRect(x, y, 1.5, 1.5);
      }
      // Subtle stone mineral veins + warm temple oil patina
      for (let v = 0; v < 18; v++) {
        const vx = hash2d(v, 5, 347) * s;
        const vy = hash2d(v, 9, 349) * s;
        aCtx.strokeStyle = v % 3 === 0 ? 'rgba(92, 84, 70, 0.16)' : 'rgba(65, 74, 88, 0.18)';
        aCtx.lineWidth = 1.6;
        aCtx.beginPath();
        aCtx.moveTo(vx, vy);
        aCtx.quadraticCurveTo(vx + 45, vy + 24, vx + 95, vy - 14);
        aCtx.stroke();
      }
      // Wet Abhisheka water sheen patches
      for (let p = 0; p < 10; p++) {
        const px = hash2d(p, 1, 353) * s;
        const py = hash2d(p, 2, 359) * s;
        const rad = 32 + hash2d(p, 3, 367) * 48;
        const rg = rCtx.createRadialGradient(px, py, 2, px, py, rad);
        rg.addColorStop(0, '#242424');
        rg.addColorStop(1, '#5c5c5c');
        rCtx.fillStyle = rg;
        rCtx.beginPath();
        rCtx.arc(px, py, rad, 0, Math.PI * 2);
        rCtx.fill();
      }

      const albedoTex = getCachedTexture('pashupati-garbha-slate-albedo', () =>
        buildTex(aCanvas, true, 3, 3),
      );
      const normalTex = getCachedTexture('pashupati-garbha-slate-normal', () =>
        buildTex(heightCanvasToNormal(hCanvas, 0.55), false, 3, 3),
      );
      const roughTex = getCachedTexture('pashupati-garbha-slate-rough', () =>
        buildTex(rCanvas, false, 3, 3),
      );
      return new THREE.MeshPhysicalMaterial({
        map: albedoTex,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.22, 0.22),
        roughnessMap: roughTex,
        color: 0x9aa4b2,
        roughness: 0.88,
        metalness: 0.08,
        clearcoat: 0.36,
        clearcoatRoughness: 0.24,
        envMapIntensity: 0.48,
      });
    }),

    abhishekaWaterMat: getCachedMaterial(mats, 'pashupati-garbha-abhisheka-water-mat-v2', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xf2f7fd,
        emissive: 0xdbeafe,
        emissiveIntensity: 0.14,
        transparent: true,
        opacity: 0.88,
        roughness: 0.05,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.333,
      }),
    ),

    milkStreamMat: getCachedMaterial(mats, 'pashupati-garbha-milk-stream-mat-v2', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xfbf7ec,
        emissive: 0xfff3d6,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.90,
        roughness: 0.03,
        metalness: 0.01,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        sheen: 0.28,
        sheenRoughness: 0.35,
        sheenColor: new THREE.Color(0xfffaf0),
        ior: 1.35,
      }),
    ),

    crimsonSilkMat: getCachedMaterial(mats, 'pashupati-garbha-crimson-silk-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0x9b1b1b,
        roughness: 0.76,
        metalness: 0.04,
      }),
    ),

    vibhutiAshMat: getCachedMaterial(mats, 'pashupati-garbha-vibhuti-ash-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xe2e8f0,
        emissiveIntensity: 0.14,
        roughness: 0.90,
        metalness: 0.0,
      }),
    ),

    chandanPasteMat: getCachedMaterial(mats, 'pashupati-garbha-chandan-paste-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf4c44e,
        emissive: 0x78350f,
        emissiveIntensity: 0.10,
        roughness: 0.80,
        metalness: 0.02,
      }),
    ),

    rudrakshaMat: getCachedMaterial(mats, 'pashupati-garbha-rudraksha-mat-v2', () => {
      const s = 128;
      const [aCanvas, aCtx] = makeCanvas(s, s);
      const [hCanvas, hCtx] = makeCanvas(s, s);
      aCtx.fillStyle = '#5a2510';
      aCtx.fillRect(0, 0, s, s);
      hCtx.fillStyle = '#808080';
      hCtx.fillRect(0, 0, s, s);

      // 5 vertical Panchamukhi Rudraksha mukha clefts + organic granular tubercles
      for (let m = 0; m < 5; m++) {
        const mx = (m / 5) * s + s * 0.1;
        aCtx.strokeStyle = '#2d1006';
        aCtx.lineWidth = 3.2;
        aCtx.beginPath();
        aCtx.moveTo(mx, 0);
        aCtx.lineTo(mx, s);
        aCtx.stroke();

        hCtx.strokeStyle = '#181818';
        hCtx.lineWidth = 3.6;
        hCtx.beginPath();
        hCtx.moveTo(mx, 0);
        hCtx.lineTo(mx, s);
        hCtx.stroke();
      }
      for (let i = 0; i < 650; i++) {
        const bx = hash2d(i, 5, 41) * s;
        const by = hash2d(i, 11, 59) * s;
        const rad = 1.4 + hash2d(i, 17, 73) * 2.2;
        aCtx.fillStyle = i % 2 === 0 ? 'rgba(128, 62, 28, 0.45)' : 'rgba(54, 20, 8, 0.45)';
        aCtx.beginPath();
        aCtx.arc(bx, by, rad, 0, Math.PI * 2);
        aCtx.fill();

        hCtx.fillStyle = i % 2 === 0 ? '#e4e4e4' : '#585858';
        hCtx.beginPath();
        hCtx.arc(bx, by, rad, 0, Math.PI * 2);
        hCtx.fill();
      }

      const albedoTex = getCachedTexture('pashupati-garbha-rudraksha-albedo-v2', () =>
        buildTex(aCanvas, true, 1, 1),
      );
      const normalTex = getCachedTexture('pashupati-garbha-rudraksha-normal-v2', () =>
        buildTex(heightCanvasToNormal(hCanvas, 2.1), false, 1, 1),
      );
      return new THREE.MeshStandardMaterial({
        map: albedoTex,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.85, 0.85),
        color: 0x8f4c28,
        roughness: 0.62,
        metalness: 0.04,
      });
    }),

    rubyGemMat: getCachedMaterial(mats, 'pashupati-garbha-ruby-gem-mat', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xc81e1e,
        emissive: 0x6b0f0f,
        emissiveIntensity: 0.42,
        roughness: 0.10,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      }),
    ),

    emeraldGemMat: getCachedMaterial(mats, 'pashupati-garbha-emerald-gem-mat', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x059669,
        emissive: 0x064e3b,
        emissiveIntensity: 0.28,
        roughness: 0.12,
        metalness: 0.05,
        clearcoat: 1.0,
      }),
    ),

    jasmineWhiteMat: getCachedMaterial(mats, 'pashupati-garbha-jasmine-white-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0xfafaf9,
        emissive: 0xfef3c7,
        emissiveIntensity: 0.08,
        roughness: 0.56,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    ),

    copperKundMat: getCachedMaterial(mats, 'pashupati-garbha-copper-kund-mat-v2', () => {
      const s = 256;
      const [aCanvas, aCtx] = makeCanvas(s, s);
      const [hCanvas, hCtx] = makeCanvas(s, s);
      aCtx.fillStyle = '#bf6130';
      aCtx.fillRect(0, 0, s, s);
      hCtx.fillStyle = '#808080';
      hCtx.fillRect(0, 0, s, s);

      // Authentic hand-hammered Nepalese Tamra copper planishing dimples
      const rows = 16;
      const cols = 16;
      const rH = s / rows;
      const cW = s / cols;
      for (let r = 0; r <= rows; r++) {
        const off = (r % 2) * (cW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const cx = c * cW + off + cW * 0.5 + (hash2d(r, c, 13) - 0.5) * 4;
          const cy = r * rH + rH * 0.5 + (hash2d(c, r, 29) - 0.5) * 4;
          const rad = cW * 0.54;
          const gA = aCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
          gA.addColorStop(0, '#d97a46');
          gA.addColorStop(0.75, '#b65a2c');
          gA.addColorStop(1, '#7c3615');
          aCtx.fillStyle = gA;
          aCtx.beginPath();
          aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
          aCtx.fill();

          const gH = hCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
          gH.addColorStop(0, '#5a5a5a'); // concave hammer dimple center
          gH.addColorStop(0.78, '#b2b2b2');
          gH.addColorStop(1, '#e6e6e6'); // raised facet ridge
          hCtx.fillStyle = gH;
          hCtx.beginPath();
          hCtx.arc(cx, cy, rad, 0, Math.PI * 2);
          hCtx.fill();
        }
      }

      const albedoTex = getCachedTexture('pashupati-garbha-copper-albedo-v2', () =>
        buildTex(aCanvas, true, 3, 2),
      );
      const normalTex = getCachedTexture('pashupati-garbha-copper-normal-v2', () =>
        buildTex(heightCanvasToNormal(hCanvas, 1.5), false, 3, 2),
      );
      return new THREE.MeshStandardMaterial({
        map: albedoTex,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0xd98350,
        metalness: 0.88,
        roughness: 0.25,
        envMapIntensity: 0.85,
      });
    }),

    darkCavityBronzeMat: getCachedMaterial(mats, 'pashupati-garbha-dark-cavity-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0x261d14,
        metalness: 0.62,
        roughness: 0.56,
      }),
    ),
  };
}

interface GarbhagrihaGeoCache {
  faceGeo: THREE.BufferGeometry;
  earPinnaGeo: THREE.BufferGeometry;
  tripundraArcGeo: THREE.BufferGeometry;
  lingamTripundraBarGeo: THREE.BufferGeometry;
  thirdEyeBezelGeo: THREE.BufferGeometry;
  thirdEyeGemGeo: THREE.BufferGeometry;
  crownBaseGeo: THREE.BufferGeometry;
  crownTierGeo: THREE.BufferGeometry;
  jatamukutaLockGeo: THREE.BufferGeometry;
  peethSilverBaseGeo: THREE.BufferGeometry;
  peethGoldWaistGeo: THREE.BufferGeometry;
  peethSilverTrayGeo: THREE.BufferGeometry;
  jaladhariSpoutGeo: THREE.BufferGeometry;
  jaladhariRimGeo: THREE.BufferGeometry;
  jaladhariWaterGeo: THREE.BufferGeometry;
  copperKundGeo: THREE.BufferGeometry;
  kundPourStreamGeo: THREE.BufferGeometry;
  milkPoolGeo: THREE.BufferGeometry;
  splashCrownGeo: THREE.BufferGeometry;
  lingamCoreGeo: THREE.BufferGeometry;
  rudrakshaBeadGeo: THREE.BufferGeometry;
  crescentMoonGeo: THREE.BufferGeometry;
  cobraHoodGeo: THREE.BufferGeometry;
  cobraBellyShieldGeo: THREE.BufferGeometry;
  cobraHoodRimGeo: THREE.BufferGeometry;
  cobraHeadGeo: THREE.BufferGeometry;
  cobraJawGeo: THREE.BufferGeometry;
  cobraPalateGeo: THREE.BufferGeometry;
  cobraEyeGeo: THREE.BufferGeometry;
  cobraFangGeo: THREE.BufferGeometry;
  cobraCrownGeo: THREE.BufferGeometry;
  cobraTongueGeo: THREE.BufferGeometry;
  kalashVesselGeo: THREE.BufferGeometry;
  kalashNozzleGeo: THREE.BufferGeometry;
  chainLinkGeo: THREE.BufferGeometry;
  dropletGeo: THREE.BufferGeometry;
  splashRingGeo: THREE.BufferGeometry;
  bellBodyGeo: THREE.BufferGeometry;
  bellShoulderPetalGeo: THREE.BufferGeometry;
  bellClapperBallGeo: THREE.BufferGeometry;
  bellTasselGeo: THREE.BufferGeometry;
  lotusPetalLargeGeo: THREE.BufferGeometry;
  lotusPetalMedGeo: THREE.BufferGeometry;
  marigoldLargeGeo: THREE.BufferGeometry;
  marigoldSaffronGeo: THREE.BufferGeometry;
  marigoldGoldGeo: THREE.BufferGeometry;
  jasmineBlossomGeo: THREE.BufferGeometry;
  rosePetalCrimsonGeo: THREE.BufferGeometry;
  lotusPetalFloatGeo: THREE.BufferGeometry;
  belLeafFloatGeo: THREE.BufferGeometry;
  jasmineBudGeo: THREE.BufferGeometry;
  jasmineStarLargeGeo: THREE.BufferGeometry;
  dhaturaCorollaGeo: THREE.BufferGeometry;
  dhaturaCalyxGeo: THREE.BufferGeometry;
  balusterGeo: THREE.BufferGeometry;
  railingWheelGeo: THREE.BufferGeometry;
  pillarLotusBaseGeo: THREE.BufferGeometry;
  pillarShaftGeo: THREE.BufferGeometry;
  ceilingLotusBossGeo: THREE.BufferGeometry;
}

let cachedGarbhaGeo: GarbhagrihaGeoCache | null = null;

/**
 * Generates an anatomically sculpted meditative Chaturmukha Shiva head relief
 * emerging smoothly from the Lingam cylinder (serene lotus eyelids, arched brows,
 * aquiline nose with nostrils, sculpted lips/chin, malar cheeks).
 */
function createSculptedChaturmukhaFaceGeo(): THREE.BufferGeometry {
  const latSegs = 64;
  const lonSegs = 72;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  for (let iy = 0; iy <= latSegs; iy++) {
    const v = iy / latSegs; // 0 = neck base, 1 = crown top
    const y = -0.28 + v * 0.58; // [-0.28 .. +0.30]

    // Grounded cylindrical neck merging seamlessly into Lingam shaft at z=0.495 (front z >= 0.65 > 0.585)
    const nt = THREE.MathUtils.clamp(v / 0.22, 0, 1);
    const neckRx = THREE.MathUtils.lerp(0.142, 0.156, nt);
    const neckRz = THREE.MathUtils.lerp(0.158, 0.168, nt);

    // Classical 1.28:1 vertical oval divine face proportions (width 0.34m vs face height 0.44m)
    const hv = THREE.MathUtils.clamp((v - 0.15) / 0.85, 0, 1);
    const oval = Math.sin(Math.pow(hv, 0.78) * Math.PI);
    const jawTaper = 0.74 + 0.26 * smoothstep(0.06, 0.52, hv);
    const headRx = 0.172 * Math.pow(Math.max(0, oval), 0.66) * jawTaper + 0.012 * (1 - hv);
    const headRz = 0.188 * Math.pow(Math.max(0, oval), 0.50) * (0.85 + 0.15 * smoothstep(0.05, 0.45, hv));

    const headBlend = smoothstep(0.13, 0.25, v);
    const rx = THREE.MathUtils.lerp(neckRx, headRx, headBlend);
    const rz = THREE.MathUtils.lerp(neckRz, headRz, headBlend);

    for (let ix = 0; ix <= lonSegs; ix++) {
      const u = ix / lonSegs;
      const theta = (u - 0.5) * Math.PI * 2; // 0 = front (+Z)
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let x = sinT * rx;
      let z = cosT * rz;

      if (cosT > 0.02 && v >= 0.15 && v <= 0.92) {
        const frontMask = Math.pow(Math.max(0, cosT), 1.25);
        const vMask = smoothstep(0.16, 0.23, v) * (1 - smoothstep(0.85, 0.92, v));
        const xAbs = Math.abs(sinT);

        // Full malar cheekbones
        const cheekWeight =
          Math.exp(-Math.pow((v - 0.47) / 0.09, 2)) *
          Math.exp(-Math.pow((xAbs - 0.36) / 0.22, 2));
        z += cheekWeight * 0.022 * vMask;
        x += Math.sign(sinT) * cheekWeight * 0.005 * vMask;

        // Orbital sockets + meditative Padmapalasha half-closed eyelids (NO cartoon eyeball spheres!)
        const socketWeight =
          Math.exp(-Math.pow((v - 0.565) / 0.055, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.15, 2));
        z -= socketWeight * 0.018;

        const eyeNormX = (xAbs - 0.28) / 0.115;
        const eyeArch = Math.max(0, 1 - eyeNormX * eyeNormX);
        const upperLid =
          Math.exp(-Math.pow((v - (0.566 + 0.009 * eyeArch)) / 0.019, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.105, 2));
        const eyeGlobe =
          Math.exp(-Math.pow((v - 0.555) / 0.021, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.095, 2));
        const lowerLid =
          Math.exp(-Math.pow((v - 0.532) / 0.017, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.092, 2));
        const lidCrease =
          Math.exp(-Math.pow((v - (0.546 + 0.002 * eyeArch)) / 0.009, 2)) *
          Math.exp(-Math.pow((xAbs - 0.28) / 0.094, 2));
        z += upperLid * 0.019 + eyeGlobe * 0.015 + lowerLid * 0.012 - lidCrease * 0.009;

        // Noble arched brow ridges merging into nasal bridge
        const browY = 0.635 - 0.022 * Math.pow((xAbs - 0.26) / 0.24, 2);
        const browWeight =
          Math.exp(-Math.pow((v - browY) / 0.020, 2)) *
          Math.exp(-Math.pow((xAbs - 0.26) / 0.21, 2));
        z += browWeight * 0.020;

        // Aquiline classical nasal bridge, rounded nasal tip & flaring nostrils
        const bridgeMask = smoothstep(0.415, 0.470, v) * (1 - smoothstep(0.595, 0.648, v));
        const noseBridge = bridgeMask * Math.exp(-Math.pow(xAbs / 0.075, 2));
        const noseTip =
          Math.exp(-Math.pow((v - 0.442) / 0.032, 2)) * Math.exp(-Math.pow(xAbs / 0.088, 2));
        const nostrilWing =
          Math.exp(-Math.pow((v - 0.430) / 0.022, 2)) *
          Math.exp(-Math.pow((xAbs - 0.106) / 0.052, 2));
        const philtrum =
          Math.exp(-Math.pow((v - 0.394) / 0.018, 2)) * Math.exp(-Math.pow(xAbs / 0.038, 2));
        z += noseBridge * 0.042 + noseTip * 0.044 + nostrilWing * 0.021 - philtrum * 0.007;

        // Sculpted lips (cupid's bow, calm parting line, lower lip) & rounded chin
        const mouthMound =
          Math.exp(-Math.pow((v - 0.338) / 0.052, 2)) * Math.exp(-Math.pow(xAbs / 0.195, 2));
        const bowArch = 0.005 * Math.cos(Math.min(1, xAbs / 0.12) * Math.PI);
        const upperLip =
          Math.exp(-Math.pow((v - (0.358 + bowArch * 0.5)) / 0.019, 2)) *
          Math.exp(-Math.pow(xAbs / 0.145, 2));
        const smileLift = 0.005 * Math.pow(Math.min(1, xAbs / 0.15), 2);
        const lipParting =
          Math.exp(-Math.pow((v - (0.338 + smileLift)) / 0.010, 2)) *
          Math.exp(-Math.pow(xAbs / 0.140, 2));
        const lowerLip =
          Math.exp(-Math.pow((v - 0.312) / 0.020, 2)) * Math.exp(-Math.pow(xAbs / 0.122, 2));
        const chinCleft =
          Math.exp(-Math.pow((v - 0.280) / 0.018, 2)) * Math.exp(-Math.pow(xAbs / 0.140, 2));
        const chinWeight =
          Math.exp(-Math.pow((v - 0.232) / 0.048, 2)) * Math.exp(-Math.pow(xAbs / 0.20, 2));
        z +=
          (mouthMound * 0.018 +
            upperLip * 0.021 -
            lipParting * 0.013 +
            lowerLip * 0.023 -
            chinCleft * 0.010 +
            chinWeight * 0.032) *
          vMask;

        // Broad serene forehead plane
        const foreheadWeight = Math.exp(-Math.pow((v - 0.728) / 0.11, 2)) * frontMask;
        z += foreheadWeight * 0.017;
      }

      if (iy === latSegs || iy === 0) {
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

/**
 * Generates a closed, seam-welded tapered organic tube along a CatmullRomCurve3
 * using smooth Parallel-Transport frames (no blunt open pipe ends).
 */
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegs: number,
  radialSegs: number,
  radiusFn: (t: number) => number,
  capStart = true,
  capEnd = true,
): THREE.BufferGeometry {
  const pts = curve.getSpacedPoints(tubularSegs);
  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegs; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegs).normalize());
  }

  // Parallel transport frames so curves never twist-flip
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const t0 = tangents[0];
  const ref = Math.abs(t0.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(t0, ref).normalize();
  const b0 = new THREE.Vector3().crossVectors(t0, n0).normalize();
  normals.push(n0);
  binormals.push(b0);

  for (let i = 1; i <= tubularSegs; i++) {
    const prevN = normals[i - 1].clone();
    const axis = new THREE.Vector3().crossVectors(tangents[i - 1], tangents[i]);
    if (axis.lengthSq() > 1e-8) {
      axis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1));
      prevN.applyAxisAngle(axis, angle).normalize();
    }
    const bi = new THREE.Vector3().crossVectors(tangents[i], prevN).normalize();
    normals.push(prevN);
    binormals.push(bi);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const r = Math.max(0.001, radiusFn(t));
    const p = pts[i];
    const n = normals[i];
    const b = binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const vx = p.x + (n.x * cosT + b.x * sinT) * r;
      const vy = p.y + (n.y * cosT + b.y * sinT) * r;
      const vz = p.z + (n.z * cosT + b.z * sinT) * r;
      positions.push(vx, vy, vz);
      uvs.push(u, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  if (capStart) {
    const tipIdx = positions.length / 3;
    const tipPos = pts[0].clone().addScaledVector(tangents[0], -radiusFn(0) * 1.15);
    positions.push(tipPos.x, tipPos.y, tipPos.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(tipIdx, j + 1, j);
    }
  }
  if (capEnd) {
    const endRing = tubularSegs * stride;
    const tipIdx = positions.length / 3;
    const tipPos = pts[tubularSegs].clone().addScaledVector(tangents[tubularSegs], radiusFn(1) * 0.9);
    positions.push(tipPos.x, tipPos.y, tipPos.z);
    uvs.push(0.5, 1);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(endRing + j, endRing + j + 1, tipIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getGarbhagrihaGeoCache(): GarbhagrihaGeoCache {
  if (cachedGarbhaGeo) return cachedGarbhaGeo;

  // 1. Sculpted Chaturmukha Face + Ears + Tripundra + Crowns
  const faceGeo = createSculptedChaturmukhaFaceGeo();

  // Elongated earlobe + continuous upper pinna so earrings attach flush
  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0.062);
  earShape.bezierCurveTo(0.036, 0.072, 0.048, 0.02, 0.038, -0.032);
  earShape.bezierCurveTo(0.030, -0.072, 0.012, -0.078, 0, -0.056);
  earShape.closePath();
  const earPinnaGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 12,
  });
  earPinnaGeo.translate(0, 0, -0.012);
  earPinnaGeo.rotateY(Math.PI * 0.5);
  earPinnaGeo.computeVertexNormals();

  // Contoured curved forehead Tripundra ash arc hugging face curvature
  const tripundraCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.115, 0, -0.018),
    new THREE.Vector3(-0.058, 0.004, 0.016),
    new THREE.Vector3(0, 0.006, 0.026),
    new THREE.Vector3(0.058, 0.004, 0.016),
    new THREE.Vector3(0.115, 0, -0.018),
  ]);
  const tripundraArcGeo = new THREE.TubeGeometry(tripundraCurve, 18, 0.0075, 7, false);

  // Sacred Shiva Lingam Shaft Tripundra Bars (bold solid rounded-end white Vibhuti ash bars hugging r=0.596)
  const tripundraPts: THREE.Vector3[] = [];
  const barArcR = 0.596;
  for (let s = 0; s <= 10; s++) {
    const theta = THREE.MathUtils.lerp(-0.37, 0.37, s / 10);
    tripundraPts.push(
      new THREE.Vector3(
        Math.sin(theta) * barArcR,
        0,
        Math.cos(theta) * barArcR - barArcR,
      ),
    );
  }
  const lingamTripundraCurve = new THREE.CatmullRomCurve3(tripundraPts);
  const lingamTripundraBarGeo = createTaperedTubeGeometry(
    lingamTripundraCurve,
    32,
    12,
    (t) => 0.022 * (0.82 + 0.18 * Math.sin(t * Math.PI)),
    true,
    true,
  );

  const eyeShape = new THREE.Shape();
  eyeShape.moveTo(0, -0.028);
  eyeShape.quadraticCurveTo(0.020, 0, 0, 0.028);
  eyeShape.quadraticCurveTo(-0.020, 0, 0, -0.028);
  const thirdEyeBezelGeo = new THREE.ExtrudeGeometry(eyeShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 10,
  });
  thirdEyeBezelGeo.computeVertexNormals();
  const thirdEyeGemGeo = new THREE.SphereGeometry(0.014, 10, 10);
  thirdEyeGemGeo.scale(0.85, 1.45, 0.65);

  const crownBaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.168, 0.0),
        new THREE.Vector2(0.178, 0.028),
        new THREE.Vector2(0.154, 0.062),
        new THREE.Vector2(0.158, 0.082),
        new THREE.Vector2(0.120, 0.105),
        new THREE.Vector2(0.0, 0.11),
      ],
      28,
    ),
    28,
  );
  const crownTierGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.115, 0.0),
        new THREE.Vector2(0.088, 0.068),
        new THREE.Vector2(0.056, 0.125),
        new THREE.Vector2(0.030, 0.175),
        new THREE.Vector2(0.010, 0.220),
        new THREE.Vector2(0.0, 0.238),
      ],
      24,
    ),
    24,
  );
  const lockCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0.04),
    new THREE.Vector3(0, 0.055, 0.012),
    new THREE.Vector3(0, 0.098, -0.045),
    new THREE.Vector3(0, 0.118, -0.095),
  ]);
  const jatamukutaLockGeo = new THREE.TubeGeometry(lockCurve, 10, 0.022, 8, false);

  // 2. Tiered 36-seg Welded Yoni-Peeth & Sculpted Gomukha Jaladhari Channel + Fluted Copper Kund
  const peethSilverBaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(1.76, 0.0),
        new THREE.Vector2(1.76, 0.09),
        new THREE.Vector2(1.68, 0.14),
        new THREE.Vector2(1.64, 0.24),
        new THREE.Vector2(1.52, 0.34),
        new THREE.Vector2(1.46, 0.38),
        new THREE.Vector2(0.0, 0.38),
      ],
      36,
    ),
    36,
  );

  const peethGoldWaistGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.37),
        new THREE.Vector2(1.46, 0.37),
        new THREE.Vector2(1.36, 0.44),
        new THREE.Vector2(1.38, 0.52),
        new THREE.Vector2(1.46, 0.57),
        new THREE.Vector2(1.42, 0.62),
        new THREE.Vector2(0.0, 0.62),
      ],
      36,
    ),
    36,
  );

  const peethSilverTrayGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.61),
        new THREE.Vector2(1.38, 0.61),
        new THREE.Vector2(1.32, 0.72),
        new THREE.Vector2(1.24, 0.75),
        new THREE.Vector2(1.16, 0.74),
        new THREE.Vector2(1.06, 0.68), // Recessed Abhisheka water trench
        new THREE.Vector2(0.68, 0.68),
        new THREE.Vector2(0.62, 0.74),
        new THREE.Vector2(0.0, 0.74),
      ],
      36,
    ),
    36,
  );

  // U-channel extruded Jaladhari water spout along -Z with rounded tapered nose
  const uShape = new THREE.Shape();
  uShape.moveTo(-0.27, 0.0);
  uShape.lineTo(0.27, 0.0);
  uShape.lineTo(0.245, 0.165);
  uShape.lineTo(0.165, 0.165);
  uShape.lineTo(0.145, 0.068);
  uShape.lineTo(-0.145, 0.068);
  uShape.lineTo(-0.165, 0.165);
  uShape.lineTo(-0.245, 0.165);
  uShape.closePath();
  const jaladhariSpoutGeo = new THREE.ExtrudeGeometry(uShape, {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Gently taper & curve down spout tip toward Copper Kund
  const spPos = jaladhariSpoutGeo.attributes.position;
  for (let i = 0; i < spPos.count; i++) {
    const z = spPos.getZ(i);
    const t = THREE.MathUtils.clamp(z / 0.85, 0, 1);
    const taper = 1.0 - 0.24 * Math.pow(t, 1.25);
    spPos.setX(i, spPos.getX(i) * taper);
    spPos.setY(i, spPos.getY(i) - 0.028 * Math.pow(t, 1.8));
  }
  jaladhariSpoutGeo.computeVertexNormals();

  // Symmetric dual gold rail moldings centered around x=0 so taper stays 100% symmetrical!
  const rimLeftShape = new THREE.Shape();
  rimLeftShape.moveTo(-0.265, 0.162);
  rimLeftShape.lineTo(-0.158, 0.162);
  rimLeftShape.lineTo(-0.158, 0.194);
  rimLeftShape.lineTo(-0.265, 0.194);
  rimLeftShape.closePath();
  const rimRightShape = new THREE.Shape();
  rimRightShape.moveTo(0.158, 0.162);
  rimRightShape.lineTo(0.265, 0.162);
  rimRightShape.lineTo(0.265, 0.194);
  rimRightShape.lineTo(0.158, 0.194);
  rimRightShape.closePath();
  const jaladhariRimGeo = new THREE.ExtrudeGeometry([rimLeftShape, rimRightShape], {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const rpPos = jaladhariRimGeo.attributes.position;
  for (let i = 0; i < rpPos.count; i++) {
    const z = rpPos.getZ(i);
    const t = THREE.MathUtils.clamp(z / 0.85, 0, 1);
    const taper = 1.0 - 0.24 * Math.pow(t, 1.25);
    rpPos.setX(i, rpPos.getX(i) * taper);
    rpPos.setY(i, rpPos.getY(i) - 0.028 * Math.pow(t, 1.8));
  }
  jaladhariRimGeo.computeVertexNormals();

  // Tapered milky-white water ribbon flowing cleanly down the sloped trough to its exit lip
  const waterShape = new THREE.Shape();
  waterShape.moveTo(-0.138, 0.068);
  waterShape.lineTo(0.138, 0.068);
  waterShape.lineTo(0.138, 0.095);
  waterShape.lineTo(-0.138, 0.095);
  waterShape.closePath();
  const jaladhariWaterGeo = new THREE.ExtrudeGeometry(waterShape, {
    depth: 0.855,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  const jwPos = jaladhariWaterGeo.attributes.position;
  for (let i = 0; i < jwPos.count; i++) {
    const z = jwPos.getZ(i);
    const t = THREE.MathUtils.clamp(z / 0.855, 0, 1);
    const taper = 1.0 - 0.25 * Math.pow(t, 1.25);
    jwPos.setX(i, jwPos.getX(i) * taper);
    jwPos.setY(i, jwPos.getY(i) - 0.032 * Math.pow(t, 1.7));
  }
  jaladhariWaterGeo.computeVertexNormals();

  // Turned hammered Nepalese Tamra Copper Kund vessel with lotus foot, waisted shoulder & rolled collar
  const copperKundGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.22, 0.0),
        new THREE.Vector2(0.25, 0.025),
        new THREE.Vector2(0.20, 0.055),
        new THREE.Vector2(0.27, 0.095),
        new THREE.Vector2(0.36, 0.175),
        new THREE.Vector2(0.385, 0.235),
        new THREE.Vector2(0.365, 0.285),
        new THREE.Vector2(0.418, 0.320),
        new THREE.Vector2(0.432, 0.335),
        new THREE.Vector2(0.402, 0.342),
        new THREE.Vector2(0.352, 0.295),
        new THREE.Vector2(0.340, 0.225),
        new THREE.Vector2(0.285, 0.110),
        new THREE.Vector2(0.185, 0.065),
        new THREE.Vector2(0.0, 0.058),
      ],
      36,
    ),
    36,
  );

  // Continuous gravity-accelerated parabolic Panchamrit milk stream spilling into Copper Kund
  const kundPourStreamGeo = createRealisticMilkStreamGeometry();
  const milkPoolGeo = createMilkPoolMeniscusGeometry(0.344);
  const splashCrownGeo = createSplashCrownGeometry();

  // 3. Continuous 48-seg Welded Shaligram Shiva Lingam Core (seamless dome!)
  const lingamPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.72),
    new THREE.Vector2(0.64, 0.72),
    new THREE.Vector2(0.62, 0.92),
    new THREE.Vector2(0.59, 1.48),
    new THREE.Vector2(0.57, 2.02),
    new THREE.Vector2(0.56, 2.30),
  ];
  for (let i = 1; i <= 14; i++) {
    const phi = (i / 14) * (Math.PI * 0.5);
    const r = Math.cos(phi) * 0.56;
    const y = 2.30 + Math.sin(phi) * 0.60;
    lingamPts.push(new THREE.Vector2(i === 14 ? 0.0 : r, y));
  }
  const lingamCoreGeo = weldLatheSeamNormals(new THREE.LatheGeometry(lingamPts, 48), 48);

  // Sculpted 5-grooved Panchamukhi Rudraksha seed bead
  const rudrakshaBeadGeo = new THREE.SphereGeometry(0.036, 20, 14);
  const rp = rudrakshaBeadGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i);
    const y = rp.getY(i);
    const z = rp.getZ(i);
    const r = Math.hypot(x, y, z) || 1;
    const ang = Math.atan2(z, x);
    const eq = Math.sqrt(Math.max(0, 1 - (y / r) * (y / r)));
    const lobe = 0.88 + 0.14 * Math.abs(Math.sin(ang * 2.5)) * eq;
    rp.setXYZ(i, x * lobe, y * 1.12, z * lobe);
  }
  rudrakshaBeadGeo.computeVertexNormals();

  // Tapered Crescent Moon (Chandra)
  const moonShape = new THREE.Shape();
  moonShape.moveTo(-0.17, 0.08);
  moonShape.quadraticCurveTo(0, -0.11, 0.17, 0.08);
  moonShape.quadraticCurveTo(0, -0.02, -0.17, 0.08);
  const crescentMoonGeo = new THREE.ExtrudeGeometry(moonShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  crescentMoonGeo.translate(0, 0, -0.013);
  crescentMoonGeo.computeVertexNormals();

  // 4. Anatomical Vasuki Naga Hoods, Filigree Rim, Sculpted Skull, Eyes, Fangs, Forked Tongue & Makuta Diadem
  const cobraHoodGeo = createRealisticCobraHoodGeometry(false);
  const cobraBellyShieldGeo = createRealisticCobraHoodGeometry(true);
  const cobraHoodRimGeo = createRealisticCobraHoodRimGeometry();
  const cobraHeadGeo = createRealisticCobraHeadGeometry();
  const cobraJawGeo = createRealisticCobraJawGeometry();
  const cobraPalateGeo = createCobraMouthPalateGeometry();
  const cobraEyeGeo = createCobraEyeCorneaGeometry(0.0145);
  const cobraFangGeo = createCurvedCobraFangGeometry();
  const cobraCrownGeo = createRealisticCobraDiademGeometry();
  const cobraTongueGeo = createForkedCobraTongueGeometry();

  // 5. Abhisheka Galantika Kalash, Chain Links & Translucent Teardrop
  const kalashVesselGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.34),
        new THREE.Vector2(0.075, -0.31),
        new THREE.Vector2(0.18, -0.22),
        new THREE.Vector2(0.32, -0.06),
        new THREE.Vector2(0.35, 0.08),
        new THREE.Vector2(0.29, 0.22),
        new THREE.Vector2(0.16, 0.31),
        new THREE.Vector2(0.145, 0.36),
        new THREE.Vector2(0.24, 0.43),
        new THREE.Vector2(0.26, 0.46),
        new THREE.Vector2(0.22, 0.47),
        new THREE.Vector2(0.14, 0.40),
        new THREE.Vector2(0.0, 0.36),
      ],
      40,
    ),
    40,
  );

  const kalashNozzleGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.095, 0.0),
        new THREE.Vector2(0.062, -0.055),
        new THREE.Vector2(0.036, -0.105),
        new THREE.Vector2(0.018, -0.155),
        new THREE.Vector2(0.008, -0.185),
        new THREE.Vector2(0.0, -0.195),
      ],
      24,
    ),
    24,
  );

  const chainLinkGeo = new THREE.TorusGeometry(0.036, 0.011, 8, 16);

  // Elongated natural falling milk/water droplet
  const dropletGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.042),
        new THREE.Vector2(0.026, -0.032),
        new THREE.Vector2(0.034, -0.012),
        new THREE.Vector2(0.028, 0.014),
        new THREE.Vector2(0.014, 0.042),
        new THREE.Vector2(0.0, 0.068),
      ],
      18,
    ),
    18,
  );

  const splashRingGeo = new THREE.RingGeometry(0.04, 0.14, 28);
  splashRingGeo.rotateX(-Math.PI * 0.5);

  // 6. Sanctuary Corner Ghanta Bell (36-seg welded Lathe with hollow interior cavity!)
  const bellBodyGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.15),
        new THREE.Vector2(0.115, -0.19),
        new THREE.Vector2(0.155, -0.38),
        new THREE.Vector2(0.205, -0.58),
        new THREE.Vector2(0.325, -0.82),
        new THREE.Vector2(0.355, -0.86),
        new THREE.Vector2(0.398, -0.86),
        new THREE.Vector2(0.415, -0.825),
        new THREE.Vector2(0.372, -0.775),
        new THREE.Vector2(0.268, -0.60),
        new THREE.Vector2(0.222, -0.41),
        new THREE.Vector2(0.198, -0.24),
        new THREE.Vector2(0.165, -0.115),
        new THREE.Vector2(0.105, -0.045),
        new THREE.Vector2(0.0, -0.02),
      ],
      36,
    ),
    36,
  );
  const bellShoulderPetalGeo = createCarvedLotusPetalGeometry(0.056, 0.11, 0.016);
  const bellClapperBallGeo = new THREE.SphereGeometry(0.068, 16, 12);
  const bellTasselGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.022, -0.02),
        new THREE.Vector2(0.016, -0.05),
        new THREE.Vector2(0.036, -0.13),
        new THREE.Vector2(0.042, -0.17),
        new THREE.Vector2(0.0, -0.175),
      ],
      16,
    ),
    16,
  );

  // 7. Botanical & Architectural Details
  const lotusPetalLargeGeo = createCarvedLotusPetalGeometry(0.19, 0.24, 0.045);
  const lotusPetalMedGeo = createCarvedLotusPetalGeometry(0.13, 0.16, 0.034);
  const marigoldLargeGeo = createMarigoldFloretGeometry(0.066);
  const marigoldSaffronGeo = createMultiPetalMarigoldGeometry(0.046, 'saffron');
  const marigoldGoldGeo = createMultiPetalMarigoldGeometry(0.042, 'gold');
  const jasmineBlossomGeo = createRealisticJasmineBlossomGeometry(0.034);
  const rosePetalCrimsonGeo = createFloatingRosePetalGeometry(0.044, 0.054, 'crimson');
  const lotusPetalFloatGeo = createFloatingRosePetalGeometry(0.048, 0.058, 'lotus-pink');
  const belLeafFloatGeo = createRealisticBelLeafGeometry(0.050, 0.020);
  const jasmineBudGeo = new THREE.SphereGeometry(0.022, 10, 8);
  jasmineBudGeo.scale(0.82, 1.38, 0.82);

  // Open 5-petal Jasmine (Chameli) star flower for garlands & Kund
  const jasmineStarLargeGeo = new THREE.BufferGeometry();
  {
    const jPos: number[] = [];
    const jUv: number[] = [];
    const jIdx: number[] = [];
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const perpX = -sinA;
      const perpZ = cosA;
      const base = jPos.length / 3;
      const segs = 5;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const len = t * 0.046;
        const w = 0.011 * Math.sin(Math.pow(t, 0.72) * Math.PI);
        const yOff = 0.008 * Math.sin(t * Math.PI * 0.8) - 0.004 * t * t;
        for (const side of [-1, 1]) {
          jPos.push(cosA * len + perpX * side * w, yOff + Math.abs(side) * 0.003 * t, sinA * len + perpZ * side * w);
          jUv.push(side * 0.5 + 0.5, t);
        }
      }
      for (let s = 0; s < segs; s++) {
        const a = base + s * 2;
        const b = a + 1;
        const c = a + 3;
        const d = a + 2;
        jIdx.push(a, c, b, a, d, c);
      }
    }
    jasmineStarLargeGeo.setAttribute('position', new THREE.Float32BufferAttribute(jPos, 3));
    jasmineStarLargeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(jUv, 2));
    jasmineStarLargeGeo.setIndex(jIdx);
    jasmineStarLargeGeo.computeVertexNormals();
  }

  // Fluted 5-pointed Star Trumpet Dhatura Blossom Corolla (replaces smooth cone!)
  const dhaturaCorollaGeo = new THREE.BufferGeometry();
  {
    const vSegs = 16;
    const uSegs = 40;
    const dPos: number[] = [];
    const dUv: number[] = [];
    const dIdx: number[] = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 = base stem throat .. 1 = 5-pointed star rim
      const y = v * 0.115;
      const baseR = 0.009 + 0.048 * Math.pow(v, 1.55);
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const theta = u * Math.PI * 2;
        const pleat = 0.5 + 0.5 * Math.cos(theta * 5.0);
        const starTip = Math.pow(pleat, 1.45) * 0.018 * Math.pow(v, 1.6);
        const r = baseR + starTip;
        const tipLift = Math.pow(pleat, 2.0) * 0.012 * Math.pow(v, 2.2);
        dPos.push(Math.cos(theta) * r, y + tipLift, Math.sin(theta) * r);
        dUv.push(u, v);
      }
    }
    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = (iv + 1) * stride + iu + 1;
        const d = (iv + 1) * stride + iu;
        dIdx.push(a, c, b, a, d, c);
      }
    }
    dhaturaCorollaGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
    dhaturaCorollaGeo.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2));
    dhaturaCorollaGeo.setIndex(dIdx);
    dhaturaCorollaGeo.computeVertexNormals();
  }
  const dhaturaCalyxGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.015),
        new THREE.Vector2(0.004, -0.012),
        new THREE.Vector2(0.008, 0.005),
        new THREE.Vector2(0.016, 0.036),
        new THREE.Vector2(0.013, 0.042),
        new THREE.Vector2(0.0, 0.025),
      ],
      10,
    ),
    10,
  );

  // 24-seg Garbhagriha Railing Baluster + Dharmachakra Wheel
  const balusterGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.068, 0.0),
        new THREE.Vector2(0.072, 0.045),
        new THREE.Vector2(0.052, 0.09),
        new THREE.Vector2(0.036, 0.18),
        new THREE.Vector2(0.066, 0.30),
        new THREE.Vector2(0.072, 0.36),
        new THREE.Vector2(0.042, 0.44),
        new THREE.Vector2(0.036, 0.54),
        new THREE.Vector2(0.064, 0.64),
        new THREE.Vector2(0.048, 0.72),
        new THREE.Vector2(0.062, 0.76),
        new THREE.Vector2(0.046, 0.78),
      ],
      24,
    ),
    24,
  );
  const railingWheelGeo = new THREE.TorusGeometry(0.115, 0.014, 8, 20);

  // Carved Sal Pillar Lotus Base + Fluted Shaft + Ceiling Boss
  const pillarLotusBaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.40, 0.0),
        new THREE.Vector2(0.41, 0.05),
        new THREE.Vector2(0.36, 0.13),
        new THREE.Vector2(0.32, 0.21),
        new THREE.Vector2(0.35, 0.26),
        new THREE.Vector2(0.28, 0.30),
        new THREE.Vector2(0.0, 0.30),
      ],
      16,
    ),
    16,
  );
  const pillarShaftGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.275, 0.0),
        new THREE.Vector2(0.275, 0.35),
        new THREE.Vector2(0.295, 0.42),
        new THREE.Vector2(0.262, 0.49),
        new THREE.Vector2(0.254, 2.58),
        new THREE.Vector2(0.285, 2.66),
        new THREE.Vector2(0.250, 2.74),
        new THREE.Vector2(0.240, 5.18),
        new THREE.Vector2(0.278, 5.28),
        new THREE.Vector2(0.245, 5.48),
      ],
      16,
    ),
    16,
  );
  const ceilingLotusBossGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.16),
        new THREE.Vector2(0.052, -0.115),
        new THREE.Vector2(0.155, -0.072),
        new THREE.Vector2(0.255, -0.028),
        new THREE.Vector2(0.280, 0.0),
        new THREE.Vector2(0.0, 0.0),
      ],
      16,
    ),
    16,
  );

  cachedGarbhaGeo = {
    faceGeo,
    earPinnaGeo,
    tripundraArcGeo,
    lingamTripundraBarGeo,
    thirdEyeBezelGeo,
    thirdEyeGemGeo,
    crownBaseGeo,
    crownTierGeo,
    jatamukutaLockGeo,
    peethSilverBaseGeo,
    peethGoldWaistGeo,
    peethSilverTrayGeo,
    jaladhariSpoutGeo,
    jaladhariRimGeo,
    jaladhariWaterGeo,
    copperKundGeo,
    kundPourStreamGeo,
    milkPoolGeo,
    splashCrownGeo,
    lingamCoreGeo,
    rudrakshaBeadGeo,
    crescentMoonGeo,
    cobraHoodGeo,
    cobraBellyShieldGeo,
    cobraHoodRimGeo,
    cobraHeadGeo,
    cobraJawGeo,
    cobraPalateGeo,
    cobraEyeGeo,
    cobraFangGeo,
    cobraCrownGeo,
    cobraTongueGeo,
    kalashVesselGeo,
    kalashNozzleGeo,
    chainLinkGeo,
    dropletGeo,
    splashRingGeo,
    bellBodyGeo,
    bellShoulderPetalGeo,
    bellClapperBallGeo,
    bellTasselGeo,
    lotusPetalLargeGeo,
    lotusPetalMedGeo,
    marigoldLargeGeo,
    marigoldSaffronGeo,
    marigoldGoldGeo,
    jasmineBlossomGeo,
    rosePetalCrimsonGeo,
    lotusPetalFloatGeo,
    belLeafFloatGeo,
    jasmineBudGeo,
    jasmineStarLargeGeo,
    dhaturaCorollaGeo,
    dhaturaCalyxGeo,
    balusterGeo,
    railingWheelGeo,
    pillarLotusBaseGeo,
    pillarShaftGeo,
    ceilingLotusBossGeo,
  };
  return cachedGarbhaGeo;
}

/**
 * Helper: places interlocking 3D alternating 90-degree torus chain links
 * cleanly along a catenary curve between `start` and `end`.
 */
function addCatenaryChainLinks(
  parent: THREE.Group,
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag: number,
  linkCount: number,
  linkGeo: THREE.BufferGeometry,
  mat: THREE.Material,
  scale = 1.0,
): void {
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  mid.y -= sag;
  const curve = new THREE.CatmullRomCurve3([start, mid, end]);
  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  for (let i = 0; i < linkCount; i++) {
    const t = (i + 0.5) / linkCount;
    const pos = curve.getPointAt(t);
    curve.getTangentAt(t, tangent).normalize();
    quat.setFromUnitVectors(up, tangent);

    const link = new THREE.Mesh(linkGeo, mat);
    link.position.copy(pos);
    link.quaternion.copy(quat);
    if (i % 2 === 1) {
      link.rotateY(Math.PI * 0.5);
    }
    link.scale.setScalar(scale);
    parent.add(link);
  }
}

/**
 * Hyper-detailed Chaturmukha Shiva Lingam, Tiered Silver/Gold Yoni-Peeth with
 * Sculpted Jaladhari & Copper Kund, Botanical Bilva/Marigold/Jasmine Offerings,
 * 7-Hooded Scale-Textured Vasuki Naga Canopy, and Suspended Abhisheka Kalash
 * with Catenary 3D Chains & Ceiling Suspension Medallion.
 */
export function buildDetailedChaturmukhaShivaLingamAssembly(mats: PashupatinathPbrMaterials): {
  sanctumGroup: THREE.Group;
  kalashY: number;
  dropletStartY: number;
  dropletEndY: number;
  droplet: THREE.Mesh;
  splashRing: THREE.Mesh;
  kundDropletStartY: number;
  kundDropletEndY: number;
  kundDroplet: THREE.Mesh;
  kundSplashRing: THREE.Mesh;
  updateRealism: (elapsed: number) => void;
} {
  const sanctumGroup = new THREE.Group();
  sanctumGroup.name = 'PashupatiChaturmukhaGarbhagriha';
  const gm = getGarbhagrihaMaterials(mats);
  const gc = getGarbhagrihaGeoCache();
  const dc = getTempleDetailsSharedCache(mats);
  const floraMats = getRealisticBowlFloraMaterials(mats);
  const milkPoolShader = createAnimatedMilkPoolMaterial();
  const milkStreamShader = createAnimatedMilkStreamMaterial();
  const spoutMilkShader = createAnimatedSpoutMilkMaterial();
  const trenchMilkShader = createAnimatedYoniMilkTrenchMaterial();
  const gold = mats.castGoldSculptureMat;
  const silver = mats.castSilverSculptureMat;
  const repSilver = mats.repousseSilverMat;
  const bronze = mats.agedBronzeMat;

  // =========================================================================
  // 1. TIERED SILVER & CAST-GOLD YONI-PEETH (JALADHARI) + POURING SPOUT + KUND
  // =========================================================================
  const yoniGroup = new THREE.Group();
  yoniGroup.name = 'PashupatiYoniPeeth';
  const peethBase = new THREE.Mesh(gc.peethSilverBaseGeo, repSilver);
  peethBase.castShadow = true;
  peethBase.receiveShadow = true;
  const peethWaist = new THREE.Mesh(gc.peethGoldWaistGeo, gold);
  peethWaist.castShadow = true;
  peethWaist.receiveShadow = true;
  const peethTray = new THREE.Mesh(gc.peethSilverTrayGeo, silver);
  peethTray.receiveShadow = true;

  // Braided golden Naga-mekhala rim & glistening Panchamrit milk-water pool in Yoni trench
  const peethRim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.085, 12, 42), gold);
  peethRim.rotation.x = Math.PI * 0.5;
  peethRim.position.y = 0.65;
  const trenchWater = new THREE.Mesh(new THREE.RingGeometry(0.68, 1.12, 48), trenchMilkShader.material);
  trenchWater.rotation.x = -Math.PI * 0.5;
  trenchWater.position.y = 0.70;
  trenchWater.userData.noMerge = true;
  trenchWater.userData.noSpin = true;
  yoniGroup.add(peethBase, peethWaist, peethTray, peethRim, trenchWater);

  // Double-tier 24 lower cupped lotus petals seated flush along silver skirt + 24 upper golden lotus petals
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const petalLow = new THREE.Mesh(gc.lotusPetalLargeGeo, gold);
    petalLow.position.set(Math.sin(a) * 1.69, 0.125, Math.cos(a) * 1.69);
    petalLow.rotation.order = 'YXZ';
    petalLow.rotation.y = a;
    petalLow.rotation.x = -0.46;
    yoniGroup.add(petalLow);

    const a2 = a + Math.PI / 24;
    const petalHi = new THREE.Mesh(gc.lotusPetalMedGeo, repSilver);
    petalHi.position.set(Math.sin(a2) * 1.48, 0.395, Math.cos(a2) * 1.48);
    petalHi.rotation.order = 'YXZ';
    petalHi.rotation.y = a2;
    petalHi.rotation.x = -0.06;
    petalHi.scale.setScalar(0.84);
    yoniGroup.add(petalHi);
  }

  // North-pointing (-Z) Sculpted Gomukha Jaladhari Water Spout + Symmetric Gold Rim + Flowing Milk Bed
  const spoutGroup = new THREE.Group();
  spoutGroup.position.set(0, 0.52, -1.14);
  spoutGroup.rotation.y = Math.PI; // extrudes +Z local -> -Z world (North)
  const spoutChannel = new THREE.Mesh(gc.jaladhariSpoutGeo, gm.carvedFaceBasaltMat);
  spoutChannel.castShadow = true;
  const spoutRimBoth = new THREE.Mesh(gc.jaladhariRimGeo, gold);
  const spoutWater = new THREE.Mesh(gc.jaladhariWaterGeo, spoutMilkShader.material);
  spoutWater.userData.noMerge = true;
  spoutWater.userData.noSpin = true;
  // Sculpted upturned golden under-lip scroll cradling the open spout tip beneath the pour stream
  const spoutUnderLip = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.020, 10, 20, Math.PI), gold);
  spoutUnderLip.rotation.z = Math.PI;
  spoutUnderLip.rotation.x = 0.25;
  spoutUnderLip.position.set(0, 0.032, 0.845);
  spoutGroup.add(spoutChannel, spoutRimBoth, spoutWater, spoutUnderLip);
  for (const sx of [-1, 1]) {
    const cheekScroll = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 8, 16), gold);
    cheekScroll.rotation.y = Math.PI * 0.5;
    cheekScroll.position.set(sx * 0.214, 0.088, 0.68);
    spoutGroup.add(cheekScroll);
  }
  yoniGroup.add(spoutGroup);

  // Continuous Parabolic Flowing Panchamrit Milk-Water Stream pouring from Jaladhari Lip into Copper Kund
  const pourStream = new THREE.Mesh(gc.kundPourStreamGeo, milkStreamShader.material);
  pourStream.castShadow = false;
  pourStream.userData.noMerge = true;
  pourStream.userData.noSpin = true;
  yoniGroup.add(pourStream);

  // Detailed Repoussé Hammered Tamra Copper Abhisheka Kund Collection Pot beneath Spout
  const kundGroup = new THREE.Group();
  kundGroup.name = 'PashupatiCopperKund';
  kundGroup.position.set(0, 0.0, -2.08);
  const kundBody = new THREE.Mesh(gc.copperKundGeo, gm.copperKundMat);
  kundBody.castShadow = true;
  kundBody.receiveShadow = true;
  kundGroup.add(kundBody);

  // Stepped Cast-Brass Lotus Foot Ring, Mid-Belly Engraved Girdle & Rolled Rim Collar
  const kundFootRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.016, 10, 32), gold);
  kundFootRing.rotation.x = Math.PI * 0.5;
  kundFootRing.position.y = 0.030;
  const kundBellyBand = new THREE.Mesh(new THREE.TorusGeometry(0.386, 0.015, 10, 36), gold);
  kundBellyBand.rotation.x = Math.PI * 0.5;
  kundBellyBand.position.y = 0.235;
  const kundRimBead = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.018, 12, 36), gold);
  kundRimBead.rotation.x = Math.PI * 0.5;
  kundRimBead.position.y = 0.332;
  kundGroup.add(kundFootRing, kundBellyBand, kundRimBead);

  // 16 Repoussé Gadroon Fluted Ribs embossing the Copper Belly + Twin Brass Ring Handles
  const ribGeo = new THREE.SphereGeometry(0.022, 8, 8);
  ribGeo.scale(0.85, 3.2, 0.45);
  for (let r = 0; r < 16; r++) {
    const a = (r / 16) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, gm.copperKundMat);
    rib.position.set(Math.sin(a) * 0.365, 0.165, Math.cos(a) * 0.365);
    rib.rotation.y = a;
    rib.rotation.x = -0.34;
    kundGroup.add(rib);
  }
  for (const sx of [-1, 1]) {
    const lugBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.024, 12), bronze);
    lugBoss.rotation.z = Math.PI * 0.5;
    lugBoss.position.set(sx * 0.392, 0.245, 0);
    const handleRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 10, 20), gold);
    handleRing.rotation.y = Math.PI * 0.5;
    handleRing.rotation.x = sx * 0.25;
    handleRing.position.set(sx * 0.422, 0.198, 0);
    kundGroup.add(lugBoss, handleRing);
  }

  // Creamy Luminous Panchamrit Milk-Water Pool inside Copper Kund (with meniscus, concentric ripples & foam)
  const kundWater = new THREE.Mesh(gc.milkPoolGeo, milkPoolShader.material);
  kundWater.position.y = 0.242;
  kundWater.receiveShadow = true;
  kundWater.userData.noMerge = true;
  kundWater.userData.noSpin = true;
  kundGroup.add(kundWater);

  // Sculpted Splash Crown Collar at impact center (0, 0.242, 0) + 26 glossy 3D aeration foam pearls
  const splashCrown = new THREE.Mesh(gc.splashCrownGeo, milkStreamShader.material);
  splashCrown.position.y = 0.242;
  splashCrown.userData.noMerge = true;
  splashCrown.userData.noSpin = true;
  kundGroup.add(splashCrown);

  const foamGroup = new THREE.Group();
  foamGroup.userData.noMerge = true;
  foamGroup.userData.noSpin = true;
  const bubbleBaseGeo = new THREE.SphereGeometry(1, 10, 8);
  const bubbleAnimList: Array<{
    mesh: THREE.Mesh;
    baseAngle: number;
    baseRadius: number;
    phase: number;
    speed: number;
    baseScale: number;
  }> = [];
  for (let b = 0; b < 26; b++) {
    const a = b * 2.39996 + 0.15;
    const rad = 0.022 + Math.pow((b % 13) / 12, 1.35) * 0.082;
    const bScale = 0.0026 + hash2d(b, 3, 401) * 0.0054;
    const bubble = new THREE.Mesh(bubbleBaseGeo, floraMats.foamBubbleMat);
    bubble.scale.set(bScale, bScale * 0.65, bScale);
    bubble.position.set(Math.cos(a) * rad, 0.2425, Math.sin(a) * rad);
    bubble.userData.noMerge = true;
    bubble.userData.noSpin = true;
    foamGroup.add(bubble);
    bubbleAnimList.push({
      mesh: bubble,
      baseAngle: a,
      baseRadius: rad,
      phase: b * 0.63,
      speed: 0.22 + (b % 5) * 0.05,
      baseScale: bScale,
    });
  }
  kundGroup.add(foamGroup);

  // Lush Botanical Multi-Petal Sayapatri Marigolds, Layered Chameli Jasmine, Crimson-Rose Petals & Bel Patra Sprigs
  const floatingFloraGroup = new THREE.Group();
  floatingFloraGroup.userData.noMerge = true;
  floatingFloraGroup.userData.noSpin = true;
  const floraFloatList: Array<{
    obj: THREE.Object3D;
    baseY: number;
    baseRotX: number;
    baseRotZ: number;
    phase: number;
  }> = [];

  const marigoldOfferings: Array<{
    x: number;
    z: number;
    variant: 'saffron' | 'gold';
    scale: number;
    rotY: number;
    tiltX: number;
    tiltZ: number;
  }> = [
    { x: -0.185, z: 0.085, variant: 'saffron', scale: 1.08, rotY: 0.4, tiltX: 0.06, tiltZ: -0.05 },
    { x: 0.175, z: 0.105, variant: 'gold', scale: 0.94, rotY: 1.8, tiltX: -0.04, tiltZ: 0.07 },
    { x: -0.195, z: -0.125, variant: 'gold', scale: 1.12, rotY: 2.9, tiltX: 0.05, tiltZ: 0.04 },
    { x: 0.015, z: -0.235, variant: 'saffron', scale: 0.98, rotY: 4.1, tiltX: -0.06, tiltZ: -0.03 },
    { x: 0.215, z: -0.115, variant: 'saffron', scale: 0.86, rotY: 5.2, tiltX: 0.04, tiltZ: 0.06 },
  ];
  for (let m = 0; m < marigoldOfferings.length; m++) {
    const spec = marigoldOfferings[m];
    const mGrp = new THREE.Group();
    const blossom = new THREE.Mesh(
      spec.variant === 'saffron' ? gc.marigoldSaffronGeo : gc.marigoldGoldGeo,
      floraMats.flowerVertexMat,
    );
    const calyx = new THREE.Mesh(gc.dhaturaCalyxGeo, dc.calyxMat);
    calyx.scale.set(0.85, 0.35, 0.85);
    calyx.position.y = -0.004;
    mGrp.add(calyx, blossom);
    mGrp.position.set(spec.x, 0.2435, spec.z);
    mGrp.rotation.set(spec.tiltX, spec.rotY, spec.tiltZ);
    mGrp.scale.setScalar(spec.scale);
    floatingFloraGroup.add(mGrp);
    floraFloatList.push({
      obj: mGrp,
      baseY: 0.2435,
      baseRotX: spec.tiltX,
      baseRotZ: spec.tiltZ,
      phase: m * 1.25,
    });
  }

  // 5 Crisp Layered 7+5-Petal Chameli Jasmine Blossoms with saffron-green throat & golden stamen center
  const stamenGeo = new THREE.SphereGeometry(0.0052, 8, 6);
  for (const [idx, [jx, jz, ja, jScale]] of (
    [
      [-0.105, 0.165, 0.5, 0.92],
      [0.145, 0.015, 1.4, 0.85],
      [-0.115, -0.205, 2.3, 0.96],
      [0.135, -0.205, 3.1, 0.82],
      [-0.255, -0.015, 0.9, 0.88],
    ] as Array<[number, number, number, number]>
  ).entries()) {
    const jGrp = new THREE.Group();
    const jFlower = new THREE.Mesh(gc.jasmineBlossomGeo, floraMats.flowerVertexMat);
    const jEye = new THREE.Mesh(stamenGeo, dc.saffronMarigoldMat);
    jEye.position.y = 0.0065;
    jGrp.add(jFlower, jEye);
    jGrp.position.set(jx, 0.244, jz);
    jGrp.rotation.set(0.04 * (idx % 2 === 0 ? 1 : -1), ja, 0.03);
    jGrp.scale.setScalar(jScale);
    floatingFloraGroup.add(jGrp);
    floraFloatList.push({
      obj: jGrp,
      baseY: 0.244,
      baseRotX: jGrp.rotation.x,
      baseRotZ: jGrp.rotation.z,
      phase: idx * 1.4 + 0.5,
    });
  }

  // 9 Floating Curled Crimson-Rose & Blush-Pink Lotus Petals for authentic Abhisheka color richness
  const floatingPetals: Array<[number, number, number, 'crimson' | 'lotus-pink', number]> = [
    [-0.145, -0.025, 0.65, 'crimson', 1.0],
    [0.095, 0.165, 2.1, 'crimson', 0.92],
    [-0.065, -0.145, 4.0, 'lotus-pink', 1.05],
    [0.245, 0.035, 1.3, 'crimson', 0.88],
    [-0.245, 0.045, 3.4, 'lotus-pink', 0.94],
    [0.085, -0.135, 5.1, 'crimson', 0.96],
    [-0.165, -0.215, 0.2, 'crimson', 0.86],
    [0.195, -0.185, 2.7, 'lotus-pink', 0.90],
    [-0.025, 0.225, 1.85, 'crimson', 0.95],
  ];
  for (let p = 0; p < floatingPetals.length; p++) {
    const [px, pz, pa, kind, sc] = floatingPetals[p];
    const petalMesh = new THREE.Mesh(
      kind === 'crimson' ? gc.rosePetalCrimsonGeo : gc.lotusPetalFloatGeo,
      floraMats.flowerVertexMat,
    );
    petalMesh.position.set(px, 0.2428, pz);
    petalMesh.rotation.set(0.03, pa, -0.03);
    petalMesh.scale.setScalar(sc);
    floatingFloraGroup.add(petalMesh);
    floraFloatList.push({
      obj: petalMesh,
      baseY: 0.2428,
      baseRotX: 0.03,
      baseRotZ: -0.03,
      phase: p * 0.88 + 0.2,
    });
  }

  // 3 Authentic 3-Leaflet Veined Wet Bel Patra (Bilva) Sprigs floating gently on the milk
  const belSprigSpecs: Array<[number, number, number, number]> = [
    [0.115, 0.175, -0.75, 1.05],
    [-0.145, -0.145, 1.85, 0.95],
    [0.235, -0.045, 0.45, 0.92],
  ];
  for (let bs = 0; bs < belSprigSpecs.length; bs++) {
    const [bx, bz, ba, bsc] = belSprigSpecs[bs];
    const sprig = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0018, 0.024, 6), dc.calyxMat);
    stem.rotation.x = Math.PI * 0.5;
    stem.position.set(0, 0.0015, -0.011);
    sprig.add(stem);
    for (const [lx, lz, rotY, lsc] of [
      [0, 0.0, 0, 1.06],
      [-0.008, -0.003, 0.95, 0.82],
      [0.008, -0.003, -0.95, 0.82],
    ] as Array<[number, number, number, number]>) {
      const lf = new THREE.Mesh(gc.belLeafFloatGeo, floraMats.wetBelPatraMat);
      lf.position.set(lx, 0, lz);
      lf.rotation.y = rotY;
      lf.scale.setScalar(lsc);
      sprig.add(lf);
    }
    sprig.position.set(bx, 0.2432, bz);
    sprig.rotation.set(0.02, ba, -0.02);
    sprig.scale.setScalar(bsc);
    floatingFloraGroup.add(sprig);
    floraFloatList.push({
      obj: sprig,
      baseY: 0.2432,
      baseRotX: 0.02,
      baseRotZ: -0.02,
      phase: bs * 1.9 + 0.9,
    });
  }

  kundGroup.add(floatingFloraGroup);

  yoniGroup.add(kundGroup);
  sanctumGroup.add(yoniGroup);

  // Animated Falling Milk Droplet & Expanding Kund Ripple Ring
  const kundDropletStartY = 0.56;
  const kundDropletEndY = 0.248;
  const kundDroplet = new THREE.Mesh(gc.dropletGeo, gm.milkStreamMat);
  kundDroplet.scale.setScalar(0.76);
  kundDroplet.position.set(0, kundDropletStartY, -2.04);
  kundDroplet.userData.noMerge = true;
  kundDroplet.userData.noSpin = true;
  sanctumGroup.add(kundDroplet);

  const kundSplashMat = gm.milkStreamMat.clone();
  kundSplashMat.depthWrite = false;
  const kundSplashRing = new THREE.Mesh(gc.splashRingGeo, kundSplashMat);
  kundSplashRing.position.set(0, 0.246, -2.08);
  kundSplashRing.userData.noMerge = true;
  kundSplashRing.userData.noSpin = true;
  sanctumGroup.add(kundSplashRing);

  // =========================================================================
  // 2. GLOSSY JET-BLACK SHALIGRAM SHIVA LINGAM + RUDRAKSHA + TRIPUNDRA-KUMKUM
  // =========================================================================
  const lingamCore = new THREE.Mesh(gc.lingamCoreGeo, gm.shaligramWetMat);
  lingamCore.name = 'PashupatiShaligramLingam';
  lingamCore.castShadow = true;
  lingamCore.receiveShadow = true;
  sanctumGroup.add(lingamCore);

  // Sculpted Golden Nagabandha Base Collar + 28 Panchamukhi Rudraksha Beads with Gold Caps
  const lingamCollar = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.068, 12, 32), gold);
  lingamCollar.rotation.x = Math.PI * 0.5;
  lingamCollar.position.y = 0.78;
  sanctumGroup.add(lingamCollar);

  const capGeo = new THREE.TorusGeometry(0.022, 0.005, 6, 12);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const bx = Math.cos(a) * 0.655;
    const bz = Math.sin(a) * 0.655;
    const bead = new THREE.Mesh(gc.rudrakshaBeadGeo, gm.rudrakshaMat);
    bead.position.set(bx, 0.855, bz);
    bead.rotation.set(0.3, -a, Math.PI * 0.5);
    const cap = new THREE.Mesh(capGeo, gold);
    cap.position.set(bx, 0.855, bz);
    cap.rotation.y = -a;
    sanctumGroup.add(bead, cap);
  }

  // Smooth Obsidian Shiva Lingam Sacred 3-Bar Vibhuti Tripundra + Gold-Rimmed Crimson Kumkum Bindi (no facial reliefs)
  const lingamTilakGroup = new THREE.Group();
  lingamTilakGroup.name = 'PashupatiLingamTripundra';
  lingamTilakGroup.position.set(-0.595, 1.72, 0);
  lingamTilakGroup.rotation.order = 'YXZ';
  lingamTilakGroup.rotation.y = -Math.PI * 0.5;
  lingamTilakGroup.rotation.x = -0.037;
  for (let t = -1; t <= 1; t++) {
    const bar = new THREE.Mesh(gc.lingamTripundraBarGeo, gm.vibhutiAshMat);
    bar.position.set(0, t * 0.078, 0);
    lingamTilakGroup.add(bar);
  }
  const lingamBindiRim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0075, 10, 28), gold);
  lingamBindiRim.position.set(0, 0, 0.023);
  const lingamBindiCore = new THREE.Mesh(new THREE.SphereGeometry(0.049, 20, 14), mats.sindoorMat);
  lingamBindiCore.scale.set(1, 1, 0.34);
  lingamBindiCore.position.set(0, 0, 0.024);
  lingamTilakGroup.add(lingamBindiRim, lingamBindiCore);
  sanctumGroup.add(lingamTilakGroup);

  // Subtle Sculpted Silver Crescent Moon (Chandra) resting organically on upper-left shoulder
  const moonCrescent = new THREE.Mesh(gc.crescentMoonGeo, silver);
  moonCrescent.position.set(-0.22, 2.74, 0.25);
  moonCrescent.scale.setScalar(0.85);
  moonCrescent.rotation.order = 'YXZ';
  moonCrescent.rotation.y = -Math.PI * 0.25;
  moonCrescent.rotation.x = -0.45;
  moonCrescent.rotation.z = 0.35;
  sanctumGroup.add(moonCrescent);

  // =========================================================================
  // 4. DENSE BOTANICAL MARIGOLD + JASMINE STAR GARLANDS, BEL PATRA & DHATURA
  // =========================================================================
  const garlandSpecs: Array<{
    y: number;
    r: number;
    count: number;
    sagAmp: number;
    tiltX: number;
    tiltZ: number;
  }> = [
    { y: 2.26, r: 0.615, count: 44, sagAmp: 0.022, tiltX: 0.05, tiltZ: -0.04 },
    { y: 1.14, r: 0.655, count: 50, sagAmp: 0.025, tiltX: -0.03, tiltZ: 0.04 },
    { y: 0.78, r: 1.15, count: 72, sagAmp: 0.014, tiltX: 0, tiltZ: 0 },
  ];

  for (const spec of garlandSpecs) {
    const ring = new THREE.Group();
    ring.position.y = spec.y;
    ring.rotation.set(spec.tiltX, 0, spec.tiltZ);

    // Crimson silk garland cord underneath tightly packed blossoms
    const cord = new THREE.Mesh(new THREE.TorusGeometry(spec.r, 0.011, 8, 48), gm.crimsonSilkMat);
    cord.rotation.x = Math.PI * 0.5;
    ring.add(cord);

    for (let i = 0; i < spec.count; i++) {
      const a = (i / spec.count) * Math.PI * 2;
      const dy = -Math.abs(Math.sin(a * 2)) * spec.sagAmp;
      const cx = Math.cos(a) * spec.r;
      const cz = Math.sin(a) * spec.r;

      if (i % 4 === 2) {
        // Cluster of open 5-petal white Chameli Jasmine star blossoms + buds
        const star = new THREE.Mesh(gc.jasmineStarLargeGeo, gm.jasmineWhiteMat);
        star.position.set(cx, dy + 0.008, cz);
        star.rotation.order = 'YXZ';
        star.rotation.y = -a;
        star.rotation.x = 0.65;
        const jCenter = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), dc.goldMarigoldMat);
        jCenter.position.set(cx * 1.01, dy + 0.010, cz * 1.01);
        ring.add(star, jCenter);
        for (const [ox, oy, oz] of [
          [-0.018, -0.008, 0.014],
          [0.018, -0.008, -0.014],
        ]) {
          const jBud = new THREE.Mesh(gc.jasmineBudGeo, gm.jasmineWhiteMat);
          jBud.position.set(cx + ox, dy + oy, cz + oz);
          jBud.rotation.set(i * 0.5, a, i * 0.7);
          ring.add(jBud);
        }
      } else {
        const calyx = new THREE.Mesh(dc.calyxGeo, dc.calyxMat);
        calyx.position.set(cx * 0.96, dy - 0.008, cz * 0.96);
        calyx.rotation.z = Math.cos(a) * 0.75;
        calyx.scale.setScalar(1.35);
        const puff = new THREE.Mesh(
          gc.marigoldLargeGeo,
          i % 3 === 0 ? dc.goldMarigoldMat : dc.saffronMarigoldMat,
        );
        puff.position.set(cx, dy, cz);
        puff.rotation.set(i * 0.7, a, i * 0.5);
        const s = 0.94 + ((i * 7) % 5) * 0.05;
        puff.scale.set(s * 1.06, s * 0.86, s * 1.06);
        ring.add(calyx, puff);
      }
    }
    sanctumGroup.add(ring);
  }

  // 12 Sculpted 3-Leaflet Bilva (Bel Patra) Sprigs + shared petiole stems hugging the black dome
  for (let b = 0; b < 12; b++) {
    const a = (b / 12) * Math.PI * 2;
    const phi = 0.56 + (b % 2) * 0.24;
    const r = Math.cos(phi) * 0.562 + 0.010;
    const domeY = 2.30 + Math.sin(phi) * 0.602 + 0.010;
    const belCluster = new THREE.Group();
    belCluster.position.set(Math.cos(a) * r, domeY, Math.sin(a) * r);
    belCluster.rotation.order = 'YXZ';
    belCluster.rotation.y = -a + Math.PI * 0.5;
    belCluster.rotation.x = phi * 0.76;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0028, 0.032, 6), dc.calyxMat);
    stem.rotation.x = Math.PI * 0.5;
    stem.position.set(0, 0.002, -0.014);
    belCluster.add(stem);

    for (const [bx, bz, rotY, sc] of [
      [0, 0.014, 0, 1.48],
      [-0.024, 0.002, 0.88, 1.18],
      [0.024, 0.002, -0.88, 1.18],
    ] as Array<[number, number, number, number]>) {
      const lf = new THREE.Mesh(dc.belLeafletGeo, dc.belPatraMat);
      lf.position.set(bx, 0, bz);
      lf.rotation.y = rotY;
      lf.scale.setScalar(sc);
      belCluster.add(lf);
    }
    sanctumGroup.add(belCluster);
  }

  // 4 Fluted 5-Pointed Star Dhatura Blossoms (with ribbed green calyx & stamens) placed clear of Vasuki!
  const dhaturaAngles = [Math.PI * 0.78, Math.PI * 1.22, Math.PI * 0.45, -Math.PI * 0.45];
  for (const a of dhaturaAngles) {
    const dhaturaGrp = new THREE.Group();
    dhaturaGrp.position.set(Math.cos(a) * 0.41, 2.74, Math.sin(a) * 0.41);
    dhaturaGrp.rotation.order = 'YXZ';
    dhaturaGrp.rotation.y = -a + Math.PI * 0.5;
    dhaturaGrp.rotation.x = 0.78;

    const calyxCup = new THREE.Mesh(gc.dhaturaCalyxGeo, dc.calyxMat);
    const corolla = new THREE.Mesh(gc.dhaturaCorollaGeo, gm.jasmineWhiteMat);
    dhaturaGrp.add(calyxCup, corolla);
    for (let st = 0; st < 5; st++) {
      const sa = (st / 5) * Math.PI * 2;
      const stamen = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), dc.goldMarigoldMat);
      stamen.position.set(Math.cos(sa) * 0.012, 0.095, Math.sin(sa) * 0.012);
      dhaturaGrp.add(stamen);
    }
    sanctumGroup.add(dhaturaGrp);
  }

  // =========================================================================
  // 5. ANATOMICAL 7-HOODED KEELED SILVER & ANTIQUE GOLD VASUKI NAGA CANOPY
  // =========================================================================
  const nagaGroup = new THREE.Group();
  nagaGroup.name = 'PashupatiVasukiNaga';

  // Continuous coiled serpent body with keeled dorsal spine ridge & tapered tail
  const bodyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.755, -0.78),
    new THREE.Vector3(0.46, 0.77, -0.58),
    new THREE.Vector3(0.76, 0.82, -0.05),
    new THREE.Vector3(0.72, 0.96, 0.54),
    new THREE.Vector3(0.86, 1.30, 0.34),
    new THREE.Vector3(0.94, 1.94, 0.12),
    new THREE.Vector3(0.86, 2.58, 0.0),
    new THREE.Vector3(0.52, 2.94, 0.0),
    new THREE.Vector3(0.18, 3.04, 0.0),
  ]);
  const mainBodyGeo = createRealisticSerpentBodyGeometry(bodyCurve, 96, 20, (t) => {
    if (t < 0.24) {
      return THREE.MathUtils.lerp(0.0035, 0.070, Math.pow(t / 0.24, 0.75));
    }
    if (t > 0.84) {
      return THREE.MathUtils.lerp(0.088, 0.074, (t - 0.84) / 0.16);
    }
    return 0.070 + 0.018 * Math.sin(((t - 0.24) / 0.60) * Math.PI);
  });
  const mainBody = new THREE.Mesh(mainBodyGeo, gm.nagaScaleSilverMat);
  mainBody.castShadow = true;
  nagaGroup.add(mainBody);

  // Tapered antique-gold crescent scute ventral belly strip inset cleanly along inner arch
  const bellyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.77, 1.30, 0.28),
    new THREE.Vector3(0.86, 1.94, 0.10),
    new THREE.Vector3(0.79, 2.56, 0.0),
    new THREE.Vector3(0.46, 2.89, 0.0),
    new THREE.Vector3(0.16, 2.99, 0.0),
  ]);
  const bellyStripGeo = createTaperedTubeGeometry(
    bellyCurve,
    42,
    12,
    (t) => 0.040 * Math.sin(t * Math.PI * 0.92 + 0.15),
    true,
    true,
  );
  const bellyStrip = new THREE.Mesh(bellyStripGeo, gm.nagaBellyGoldMat);
  nagaGroup.add(bellyStrip);

  // Ornate Nepalese Lotus-Collar Hub concealing the 7-neck bifurcation (replaces flat donut)
  const collarHubSphere = new THREE.Mesh(new THREE.SphereGeometry(0.094, 22, 16), gm.nagaScaleSilverMat);
  collarHubSphere.position.set(0.18, 3.03, 0);
  const nagaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.015, 10, 28), bronze);
  nagaCollar.position.set(0.185, 3.03, 0);
  nagaCollar.rotation.y = Math.PI * 0.5;
  nagaCollar.rotation.x = 0.22;
  nagaGroup.add(collarHubSphere, nagaCollar);
  for (let cp = 0; cp < 10; cp++) {
    const ca = (cp / 10) * Math.PI * 2;
    const collarPetal = new THREE.Mesh(gc.lotusPetalMedGeo, gold);
    collarPetal.position.set(0.165, 3.03 + Math.cos(ca) * 0.088, Math.sin(ca) * 0.088);
    collarPetal.rotation.order = 'YXZ';
    collarPetal.rotation.y = -Math.PI * 0.5;
    collarPetal.rotation.z = ca;
    collarPetal.rotation.x = -0.35;
    collarPetal.scale.setScalar(0.32);
    nagaGroup.add(collarPetal);
  }

  // 7 Continuous Keeled Muscular Necks + Ribbed Cobra Hoods + Anatomical Skulls, Slit-Pupil Eyes, Fangs & Makuta Diadems
  const hoodHub = new THREE.Vector3(0.18, 3.03, 0);
  for (let h = -3; h <= 3; h++) {
    const fanAngle = h * 0.25;
    const scaleH = 1.0 - Math.abs(h) * 0.065;
    const hoodX = 0.10 + Math.abs(h) * 0.065;
    const hoodY = 3.12 + Math.cos(fanAngle) * 0.12 - Math.abs(h) * 0.035;
    const hoodZ = Math.sin(fanAngle) * 0.62;

    // Tapered keeled serpent neck entering cleanly inside the lower hood throat
    const neckEnd = new THREE.Vector3(hoodX, hoodY + 0.09, hoodZ);
    const neckMid = new THREE.Vector3(
      (hoodHub.x + neckEnd.x) * 0.5 + 0.05,
      (hoodHub.y + neckEnd.y) * 0.5 - 0.02,
      neckEnd.z * 0.55,
    );
    const neckGeo = createRealisticSerpentBodyGeometry(
      new THREE.CatmullRomCurve3([hoodHub, neckMid, neckEnd]),
      22,
      14,
      (t) => THREE.MathUtils.lerp(0.048, 0.036 * scaleH, t),
    );
    const neckTube = new THREE.Mesh(neckGeo, gm.nagaScaleSilverMat);
    nagaGroup.add(neckTube);

    // Matching ventral scute strip curving up the underside of each fanning neck
    const neckBellyGeo = createTaperedTubeGeometry(
      new THREE.CatmullRomCurve3([
        hoodHub.clone().add(new THREE.Vector3(-0.024, -0.012, 0)),
        neckMid.clone().add(new THREE.Vector3(-0.024, -0.010, 0)),
        neckEnd.clone().add(new THREE.Vector3(-0.018, 0.0, 0)),
      ]),
      14,
      8,
      (t) => THREE.MathUtils.lerp(0.020, 0.024 * scaleH, t),
      true,
      true,
    );
    const neckBelly = new THREE.Mesh(neckBellyGeo, gm.nagaBellyGoldMat);
    nagaGroup.add(neckBelly);

    const singleHood = new THREE.Group();
    singleHood.position.set(hoodX, hoodY, hoodZ);
    singleHood.rotation.order = 'YXZ';
    singleHood.rotation.y = -Math.PI * 0.5 - fanAngle * 0.48;
    singleHood.rotation.x = 0.22;
    singleHood.scale.setScalar(scaleH);

    // Ribbed pear-profile 3D dorsal hood + scalloped ventral scute shield + delicate bronze-gold edge piping
    const dorsalHood = new THREE.Mesh(gc.cobraHoodGeo, gm.nagaScaleSilverMat);
    dorsalHood.castShadow = true;
    const bellyShield = new THREE.Mesh(gc.cobraBellyShieldGeo, gm.nagaBellyGoldMat);
    const hoodRim = new THREE.Mesh(gc.cobraHoodRimGeo, bronze);
    singleHood.add(dorsalHood, bellyShield, hoodRim);

    // Articulated Cobra Skull Group so brow ridges, orbital sockets, slit eyes, palate, fangs, tongue & Makuta crown align cleanly
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.47, 0.112);
    headGroup.rotation.x = 0.34;

    const head = new THREE.Mesh(gc.cobraHeadGeo, gm.nagaScaleSilverMat);
    const palate = new THREE.Mesh(gc.cobraPalateGeo, gm.nagaPalateMat);
    palate.position.set(0, -0.020, 0.036);

    const lowerJaw = new THREE.Mesh(gc.cobraJawGeo, gm.nagaBellyGoldMat);
    lowerJaw.position.set(0, -0.044, 0.008);
    lowerJaw.rotation.x = 0.16;

    const crest = new THREE.Mesh(gc.cobraCrownGeo, gold);
    crest.position.set(0, 0.046, -0.016);
    crest.rotation.x = -0.16;

    const tongue = new THREE.Mesh(gc.cobraTongueGeo, gm.crimsonSilkMat);
    tongue.position.set(0, -0.024, 0.106);
    tongue.rotation.x = 0.12;

    const eyeMat = h === 0 ? gm.nagaEyeRubyMat : gm.nagaEyeAmberMat;
    for (const sx of [-1, 1]) {
      const eyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0032, 8, 16), bronze);
      eyeRim.position.set(sx * 0.050, 0.005, 0.049);
      eyeRim.rotation.y = sx * 0.62;
      eyeRim.rotation.x = -0.10;

      const eye = new THREE.Mesh(gc.cobraEyeGeo, eyeMat);
      eye.position.set(sx * 0.052, 0.005, 0.051);
      eye.rotation.y = sx * 0.62;
      eye.rotation.x = -0.08;

      const fang = new THREE.Mesh(gc.cobraFangGeo, gm.jasmineWhiteMat);
      fang.position.set(sx * 0.022, -0.022, 0.104);
      fang.rotation.x = -0.14;
      headGroup.add(eyeRim, eye, fang);
    }

    if (h === 0) {
      // Royal Ruby Nagamani Cabochon in filigree golden lotus collet on crown front
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0065, 8, 20), gold);
      bezel.position.set(0, 0.072, 0.030);
      bezel.rotation.x = -0.14;
      const nagamani = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 2), gm.rubyGemMat);
      nagamani.scale.set(0.95, 1.15, 0.72);
      nagamani.position.set(0, 0.072, 0.033);
      headGroup.add(bezel, nagamani);
    } else {
      const sideGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.013, 1), gm.emeraldGemMat);
      sideGem.scale.set(0.9, 1.15, 0.7);
      sideGem.position.set(0, 0.066, 0.024);
      headGroup.add(sideGem);
    }

    headGroup.add(head, palate, lowerJaw, crest, tongue);
    singleHood.add(headGroup);
    nagaGroup.add(singleHood);
  }
  sanctumGroup.add(nagaGroup);

  // =========================================================================
  // 6. SUSPENDED ABHISHEKA GALANTIKA KALASH + 4 CATENARY 3D CHAINS + CANOPY
  // =========================================================================
  const kalashY = 4.68;
  const ceilingY = 6.42;

  // Overhead 4-Arm Suspension Spider Canopy at ceiling center
  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = ceilingY;
  const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.14, 24), gm.cofferTimberMat);
  const hubGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 10, 28), gold);
  hubGoldRim.rotation.x = Math.PI * 0.5;
  hubGoldRim.position.y = -0.04;
  const centerBoss = new THREE.Mesh(gc.ceilingLotusBossGeo, gold);
  centerBoss.position.y = -0.05;
  canopyGroup.add(centerHub, hubGoldRim, centerBoss);

  // 4 carved timber & gold radial suspension arms tying the central hub cleanly into the Mandala Ring (r = 2.58m)
  for (let rArm = 0; rArm < 4; rArm++) {
    const a = (rArm * Math.PI) / 2 + Math.PI * 0.25;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.25), gm.cofferTimberMat);
    arm.position.set(Math.cos(a) * 1.46, 0.02, Math.sin(a) * 1.46);
    arm.rotation.y = -a + Math.PI * 0.5;
    const armTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 2.20), gold);
    armTrim.position.set(Math.cos(a) * 1.46, -0.05, Math.sin(a) * 1.46);
    armTrim.rotation.y = -a + Math.PI * 0.5;
    canopyGroup.add(arm, armTrim);
  }

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cp = new THREE.Mesh(gc.lotusPetalMedGeo, gold);
    cp.position.set(Math.sin(a) * 0.36, -0.04, Math.cos(a) * 0.36);
    cp.rotation.order = 'YXZ';
    cp.rotation.y = a;
    cp.rotation.x = Math.PI * 0.42;
    canopyGroup.add(cp);
  }
  sanctumGroup.add(canopyGroup);

  // 40-seg Welded Lathe Repoussé Silver & Gold Galantika Kalash Vessel
  const kalashGroup = new THREE.Group();
  kalashGroup.name = 'PashupatiAbhishekaKalash';
  kalashGroup.position.y = kalashY;

  const kalashBody = new THREE.Mesh(gc.kalashVesselGeo, repSilver);
  kalashBody.castShadow = true;
  const kalashBellyBand = new THREE.Mesh(new THREE.TorusGeometry(0.352, 0.022, 10, 36), gold);
  kalashBellyBand.rotation.x = Math.PI * 0.5;
  kalashBellyBand.position.y = 0.06;
  const kalashNeckBand = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.018, 10, 28), gold);
  kalashNeckBand.rotation.x = Math.PI * 0.5;
  kalashNeckBand.position.y = 0.34;
  const kalashRim = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.024, 10, 32), gold);
  kalashRim.rotation.x = Math.PI * 0.5;
  kalashRim.position.y = 0.455;
  const kalashNozzle = new THREE.Mesh(gc.kalashNozzleGeo, gold);
  kalashNozzle.position.y = -0.32;
  kalashGroup.add(kalashBody, kalashBellyBand, kalashNeckBand, kalashRim, kalashNozzle);

  // 12 sculpted gold lotus petals cradling the lower Kalash belly
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const kp = new THREE.Mesh(gc.lotusPetalMedGeo, gold);
    kp.scale.set(0.65, 0.72, 0.65);
    kp.position.set(Math.sin(a) * 0.255, -0.15, Math.cos(a) * 0.255);
    kp.rotation.order = 'YXZ';
    kp.rotation.y = a;
    kp.rotation.x = 0.46;
    kalashGroup.add(kp);
  }

  // 8 sacred mango leaves fanned cleanly out of the top Kalash mouth + milky water surface
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(dc.mangoLeafGeo, dc.mangoLeafMat);
    leaf.position.set(Math.cos(a) * 0.14, 0.43, Math.sin(a) * 0.14);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI * 0.5;
    leaf.rotation.x = -0.38;
    leaf.scale.setScalar(1.35);
    kalashGroup.add(leaf);
  }
  const kalashWaterTop = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), gm.milkStreamMat);
  kalashWaterTop.rotation.x = -Math.PI * 0.5;
  kalashWaterTop.position.y = 0.40;
  kalashGroup.add(kalashWaterTop);

  sanctumGroup.add(kalashGroup);

  // 4 Catenary-Draped Articulated 3D Bronze/Gold Link Chains connecting Ceiling Hooks -> Kalash Shoulder Rings
  for (let c = 0; c < 4; c++) {
    const a = (c * Math.PI) / 2 + Math.PI * 0.25;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);

    const hookPos = new THREE.Vector3(cosA * 0.62, ceilingY - 0.08, sinA * 0.62);
    const shoulderPos = new THREE.Vector3(cosA * 0.30, kalashY + 0.24, sinA * 0.30);

    // Ceiling suspension hook & boss
    const ceilingBracket = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 16), gold);
    ceilingBracket.position.copy(hookPos);
    ceilingBracket.rotation.y = -a;
    // Kalash shoulder lug loop
    const lugLoop = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 8, 16), gold);
    lugLoop.position.copy(shoulderPos);
    lugLoop.rotation.y = -a;
    // Mid-chain ornamental swivel lotus bead
    const midPos = new THREE.Vector3().addVectors(hookPos, shoulderPos).multiplyScalar(0.5);
    midPos.y -= 0.04;
    const swivelBead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), gold);
    swivelBead.scale.set(1, 1.35, 1);
    swivelBead.position.copy(midPos);

    sanctumGroup.add(ceilingBracket, lugLoop, swivelBead);
    addCatenaryChainLinks(
      sanctumGroup,
      hookPos,
      shoulderPos,
      0.04,
      20,
      gc.chainLinkGeo,
      c % 2 === 0 ? gold : bronze,
      1.08,
    );
  }

  // Translucent Teardrop Abhisheka Milk/Water Droplet + Crown Impact Ripple Ring
  const dropletStartY = kalashY - 0.53;
  const dropletEndY = 2.91;
  const droplet = new THREE.Mesh(gc.dropletGeo, gm.milkStreamMat);
  droplet.position.set(0, dropletStartY, 0);
  droplet.userData.noMerge = true;
  droplet.userData.noSpin = true;
  sanctumGroup.add(droplet);

  const splashMat = gm.milkStreamMat.clone();
  splashMat.depthWrite = false;
  const splashRing = new THREE.Mesh(gc.splashRingGeo, splashMat);
  splashRing.position.set(0, dropletEndY + 0.005, 0);
  splashRing.userData.noMerge = true;
  splashRing.userData.noSpin = true;
  sanctumGroup.add(splashRing);

  const updateRealism = (elapsed: number) => {
    milkPoolShader.uniforms.uTime.value = elapsed;
    milkStreamShader.uniforms.uTime.value = elapsed;
    spoutMilkShader.uniforms.uTime.value = elapsed;
    trenchMilkShader.uniforms.uTime.value = elapsed;

    const pulse = 1.0 + 0.08 * Math.sin(elapsed * 8.5);
    splashCrown.scale.set(pulse, 0.92 + 0.22 * Math.sin(elapsed * 11.2), pulse);

    for (let i = 0; i < bubbleAnimList.length; i++) {
      const b = bubbleAnimList[i];
      const ang = b.baseAngle + elapsed * b.speed;
      const rad = b.baseRadius + Math.sin(elapsed * 1.4 + b.phase) * 0.006;
      b.mesh.position.set(
        Math.cos(ang) * rad,
        0.2425 + Math.sin(elapsed * 3.8 + b.phase) * 0.0008,
        Math.sin(ang) * rad,
      );
      const s = b.baseScale * (0.90 + 0.14 * Math.sin(elapsed * 2.6 + b.phase));
      b.mesh.scale.set(s, s * 0.65, s);
    }

    for (let i = 0; i < floraFloatList.length; i++) {
      const fl = floraFloatList[i];
      fl.obj.position.y = fl.baseY + Math.sin(elapsed * 2.1 + fl.phase) * 0.0014;
      fl.obj.rotation.x = fl.baseRotX + Math.sin(elapsed * 1.6 + fl.phase) * 0.022;
      fl.obj.rotation.z = fl.baseRotZ + Math.cos(elapsed * 1.4 + fl.phase) * 0.022;
    }
  };

  return {
    sanctumGroup,
    kalashY,
    dropletStartY,
    dropletEndY,
    droplet,
    splashRing,
    kundDropletStartY,
    kundDropletEndY,
    kundDroplet,
    kundSplashRing,
    updateRealism,
  };
}

/**
 * Builds a single Museum-Grade Hanging Bronze Sanctuary Ghanta Bell for the
 * 4 Pradakshina corners: ceiling rosette -> articulated 3D link chain -> forged
 * clevis eye at `swingPivot` (zero solid rod piercing bell!) -> 36-seg welded
 * Lathe bell with hollowed cavity, 14 shoulder lotus petals, internal suspended
 * bronze clapper (`clapperPivot`), and braided crimson silk pull-cord + tassel.
 */
export function buildSanctuaryCornerGhantaBell(
  bx: number,
  bz: number,
  wallBaseY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const gm = getGarbhagrihaMaterials(mats);
  const gc = getGarbhagrihaGeoCache();
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  const bellGroup = new THREE.Group();
  bellGroup.name = 'PashupatiSanctuaryGhantaBell';
  bellGroup.position.set(bx, wallBaseY + 4.85, bz);
  bellGroup.userData.noMerge = true;
  bellGroup.userData.nonCollidable = true;

  // 1. Ceiling Sal-Wood Rosette + Bronze Anchor Ring at wallBaseY + 6.42 (local y = +1.57)
  const ceilingAnchorY = 1.56;
  const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 16), gm.cofferTimberMat);
  rosette.position.y = ceilingAnchorY;
  const anchorRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.015, 8, 16), bronze);
  anchorRing.position.y = ceilingAnchorY - 0.04;
  bellGroup.add(rosette, anchorRing);

  // 2. Articulated Forged Bronze 3D Link Chain ending cleanly ABOVE swingPivot (y = 0.14)!
  const swingPivotY = 0.08;
  addCatenaryChainLinks(
    bellGroup,
    new THREE.Vector3(0, ceilingAnchorY - 0.06, 0),
    new THREE.Vector3(0, swingPivotY + 0.05, 0),
    0.0,
    22,
    gc.chainLinkGeo,
    bronze,
    0.92,
  );

  // 3. Swing Pivot anchored cleanly at crown suspension clevis
  const swingPivot = new THREE.Group();
  swingPivot.position.y = swingPivotY;
  swingPivot.userData.noMerge = true;

  // Sculpted Gilded Vajra / Garuda Shackle & Crown Collar
  const shackleLoop = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 10, 20), gold);
  shackleLoop.position.y = 0.015;
  const crownCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.125, 0.055, 20), gold);
  crownCollar.position.y = -0.042;
  swingPivot.add(shackleLoop, crownCollar);

  // 36-seg Welded Lathe Aged-Bronze Bell Body (with hollowed acoustic interior!)
  const bellBody = new THREE.Mesh(gc.bellBodyGeo, bronze);
  bellBody.castShadow = true;
  bellBody.receiveShadow = true;
  swingPivot.add(bellBody);

  // Dark acoustic interior cap at apex inside bell so underside looks deep & hollow
  const innerDarkCap = new THREE.Mesh(
    new THREE.CircleGeometry(0.145, 20),
    gm.darkCavityBronzeMat,
  );
  innerDarkCap.rotation.x = Math.PI * 0.5;
  innerDarkCap.position.y = -0.22;
  swingPivot.add(innerDarkCap);

  // Embossed Gilded Relief Bands & Soundbow Lip Ring
  for (const [ry, rr, tubeR] of [
    [-0.19, 0.184, 0.013],
    [-0.39, 0.214, 0.012],
    [-0.48, 0.238, 0.012],
    [-0.815, 0.378, 0.015],
  ] as Array<[number, number, number]>) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(rr, tubeR, 10, 32), gold);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    swingPivot.add(band);
  }

  // 14 Sculpted Lotus Petals draping from Bell Shoulder
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const petalPivot = new THREE.Group();
    petalPivot.rotation.y = a;
    const petal = new THREE.Mesh(gc.bellShoulderPetalGeo, gold);
    petal.position.set(0, -0.205, 0.188);
    petal.rotation.x = Math.PI - 0.18;
    petalPivot.add(petal);
    swingPivot.add(petalPivot);
  }

  // 8 Raised Waist Medallions
  const bossGeo = new THREE.OctahedronGeometry(0.018, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const boss = new THREE.Mesh(bossGeo, gold);
    boss.position.set(Math.sin(a) * 0.232, -0.435, Math.cos(a) * 0.232);
    swingPivot.add(boss);
  }

  // 4. Suspended Internal Clapper Pendulum (hung strictly INSIDE acoustic bell cavity!)
  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.24;
  clapperPivot.userData.noMerge = true;

  const clapperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.56, 10), bronze);
  clapperRod.position.y = -0.28;
  const clapperBall = new THREE.Mesh(gc.bellClapperBallGeo, gold);
  clapperBall.position.y = -0.56; // aligned cleanly inside soundbow at -0.80

  // Braided Crimson Silk Pull-Cord + Golden Tassel hanging cleanly below soundbow
  const pullCord = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.42, 8), gm.crimsonSilkMat);
  pullCord.position.y = -0.80;
  const cordKnot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), gold);
  cordKnot.position.y = -1.01;
  const tassel = new THREE.Mesh(gc.bellTasselGeo, gm.crimsonSilkMat);
  tassel.position.y = -1.01;

  clapperPivot.add(clapperRod, clapperBall, pullCord, cordKnot, tassel);
  swingPivot.add(clapperPivot);
  bellGroup.add(swingPivot);

  bellGroup.userData.bellSwingPivot = swingPivot;
  bellGroup.userData.bellClapperPivot = clapperPivot;
  return bellGroup;
}

/**
 * Ornate Waist-High Carved Sal-Wood & Openwork Turned-Brass Garbhagriha Railing
 * with Dharmachakra Lotus Grilles & Padmapitha Purna-Kalash Corner Finials.
 */
export function buildDetailedGarbhagrihaRailing(
  railR: number,
  wallBaseY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'PashupatiGarbhagrihaRailing';
  const gm = getGarbhagrihaMaterials(mats);
  const gc = getGarbhagrihaGeoCache();
  const dc = getTempleDetailsSharedCache(mats);
  const wood = gm.cofferTimberMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  for (let side = 0; side < 4; side++) {
    const rFace = new THREE.Group();
    rFace.rotation.y = (side * Math.PI) / 2;
    const len = railR * 2 - 0.34;

    // Stepped stone plinth + carved Sal-wood sill curb + recessed gilded bronze trim
    const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.28), mats.granitePlinthMat);
    stoneBase.position.set(0, wallBaseY + 0.04, railR);
    stoneBase.receiveShadow = true;

    const woodCurb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.22), wood);
    woodCurb.position.set(0, wallBaseY + 0.16, railR);
    woodCurb.castShadow = true;
    woodCurb.receiveShadow = true;

    for (const sz of [-1, 1]) {
      const curbTrim = new THREE.Mesh(new THREE.BoxGeometry(len, 0.032, 0.018), bronze);
      curbTrim.position.set(0, wallBaseY + 0.16, railR + sz * 0.115);
      rFace.add(curbTrim);
    }

    // Fluted Brass Top & Mid Handrails
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, len, 16), gold);
    topRail.rotation.z = Math.PI * 0.5;
    topRail.position.set(0, wallBaseY + 1.04, railR);
    topRail.castShadow = true;

    const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, len, 14), gold);
    midRail.rotation.z = Math.PI * 0.5;
    midRail.position.set(0, wallBaseY + 0.62, railR);

    rFace.add(stoneBase, woodCurb, topRail, midRail);

    // 5 Turned Brass Balusters + Openwork Dharmachakra Lotus Grilles between bays
    const xs = [-2.10, -1.26, -0.42, 0.42, 1.26, 2.10];
    for (const bx of xs) {
      const socket = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.042, 0.15), bronze);
      socket.position.set(bx, wallBaseY + 0.26, railR);
      const bal = new THREE.Mesh(gc.balusterGeo, gold);
      bal.position.set(bx, wallBaseY + 0.24, railR);
      bal.castShadow = true;
      rFace.add(socket, bal);
    }

    // Pierced openwork brass lotus wheels between baluster pairs (5 center bays + 2 end bays)
    const bayCenters = [-2.42, -1.68, -0.84, 0.0, 0.84, 1.68, 2.42];
    for (let b = 0; b < bayCenters.length; b++) {
      const cx = bayCenters[b];
      const bayW = b === 0 || b === bayCenters.length - 1 ? 0.36 : 0.62;
      const wheel = new THREE.Mesh(gc.railingWheelGeo, bronze);
      wheel.position.set(cx, wallBaseY + 0.83, railR);
      wheel.scale.setScalar(b === 0 || b === bayCenters.length - 1 ? 0.72 : 1.0);
      rFace.add(wheel);

      // Horizontal & vertical filigree bars framing each wheel
      const barH = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, bayW, 6), gold);
      barH.rotation.z = Math.PI * 0.5;
      barH.position.set(cx, wallBaseY + 0.83, railR);
      const barV = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.36, 6), gold);
      barV.position.set(cx, wallBaseY + 0.83, railR);
      const centerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), gold);
      centerBoss.position.set(cx, wallBaseY + 0.83, railR);
      rFace.add(barH, barV, centerBoss);
    }

    grp.add(rFace);
  }

  // 4 Carved Sal-Wood & Brass Corner Newel Pilasters crowned with Padmapitha Purna-Kalash Finials
  const cornerKalashSpire = createDetailedGajurSpire(gold, bronze, 0.24, 0.9);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const postGrp = new THREE.Group();
      postGrp.position.set(sx * railR, wallBaseY, sz * railR);

      const postPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), mats.granitePlinthMat);
      postPlinth.position.y = 0.07;
      const postShaft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.96, 0.26), wood);
      postShaft.position.y = 0.62;
      postShaft.castShadow = true;
      const postCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.32), bronze);
      postCap.position.y = 1.135;

      // Brass rosettes on outer corner faces
      for (let side = 0; side < 4; side++) {
        const ra = (side * Math.PI) / 2;
        const ros = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 16), gold);
        ros.position.set(Math.sin(ra) * 0.136, 0.82, Math.cos(ra) * 0.136);
        ros.rotation.y = ra;
        postGrp.add(ros);
      }

      // Seated Padmapitha Lotus Cushion + Embracing Petals + Turned Brass Kalash + Gajur Spire Finial
      const lotusPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.115, 0.042, 24), bronze);
      lotusPlinth.position.y = 1.191;
      postGrp.add(lotusPlinth);
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        const lp = new THREE.Mesh(dc.cuppedLotusPetalGeo, bronze);
        lp.scale.set(0.46, 0.48, 0.52);
        lp.position.set(Math.sin(a) * 0.068, 1.202, Math.cos(a) * 0.068);
        lp.rotation.order = 'YXZ';
        lp.rotation.y = a;
        lp.rotation.x = 0.22;
        postGrp.add(lp);
      }
      const kalashUrn = new THREE.Mesh(dc.miniKalashGeo, gold);
      kalashUrn.scale.setScalar(1.25);
      kalashUrn.position.y = 1.204;
      const spire = cornerKalashSpire.clone();
      spire.position.y = 1.50;
      postGrp.add(postPlinth, postShaft, postCap, kalashUrn, spire);
      grp.add(postGrp);
    }
  }

  return grp;
}

/**
 * Builds one of the 16 Carved Octagonal Sal-Wood Sanctuary Pillars with
 * granite plinth, 16-petal lotus base, bronze relief ferrules, and Newari Metha bracket capital.
 */
export function buildSanctumOctagonalPillar(
  px: number,
  pz: number,
  wallBaseY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const gm = getGarbhagrihaMaterials(mats);
  const gc = getGarbhagrihaGeoCache();
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const wood = gm.cofferTimberMat;

  const pillar = new THREE.Group();
  pillar.position.set(px, wallBaseY, pz);

  const sqBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.82), mats.granitePlinthMat);
  sqBase.position.y = 0.11;
  sqBase.receiveShadow = true;

  const lotusBase = new THREE.Mesh(gc.pillarLotusBaseGeo, mats.sandstoneCopingMat);
  lotusBase.position.y = 0.22;
  lotusBase.castShadow = true;

  const baseFerrule = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.026, 8, 20), bronze);
  baseFerrule.rotation.x = Math.PI * 0.5;
  baseFerrule.position.y = 0.53;

  const shaft = new THREE.Mesh(gc.pillarShaftGeo, wood);
  shaft.position.y = 0.52;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const midCollar = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.024, 8, 20), gold);
  midCollar.rotation.x = Math.PI * 0.5;
  midCollar.position.y = 3.18;

  const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.036, 10, 20), gold);
  neckBand.rotation.x = Math.PI * 0.5;
  neckBand.position.y = 5.96;

  // Multi-tiered Newari Metha Bracket Capital with scrolled pendant drops
  const abacusLow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.76), wood);
  abacusLow.position.y = 6.08;
  const abacusMid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.92), wood);
  abacusMid.position.y = 6.22;
  const bracketX = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.16, 0.36), wood);
  bracketX.position.y = 6.36;
  const bracketZ = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 1.34), wood);
  bracketZ.position.y = 6.36;

  // Carved gilded lotus pendants beneath the 4 bracket ends
  for (const [ox, oz] of [
    [-0.56, 0],
    [0.56, 0],
    [0, -0.56],
    [0, 0.56],
  ]) {
    const drop = new THREE.Mesh(gc.ceilingLotusBossGeo, gold);
    drop.scale.setScalar(0.45);
    drop.position.set(ox, 6.28, oz);
    pillar.add(drop);
  }

  pillar.add(
    sqBase,
    lotusBase,
    baseFerrule,
    shaft,
    midCollar,
    neckBand,
    abacusLow,
    abacusMid,
    bracketX,
    bracketZ,
  );
  return pillar;
}

/**
 * Builds the 3D Coffered Sal-Wood Sanctuary Ceiling with Ninal main girders,
 * Dhalin cross-joists, gilded lotus coffer bosses, and carved Ashtamangala Mandala Ring
 * (completely replacing the striped flat boxes).
 */
export function buildCofferedSanctumCeiling(
  wallBaseY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const gm = getGarbhagrihaMaterials(mats);
  const gc = getGarbhagrihaGeoCache();
  const gold = mats.castGoldSculptureMat;
  const wood = gm.cofferTimberMat;
  const ceilingGrp = new THREE.Group();
  ceilingGrp.name = 'PashupatiCofferedCeiling';

  const deckY = wallBaseY + 6.56;

  // 1. Solid upper plank backing surrounding the central Mandala skylight shaft ([-7.2..7.2], hole [-2.55..2.55])
  for (const [cx, cz, sx, sz] of [
    [0, -4.875, 14.4, 4.65],
    [0, 4.875, 14.4, 4.65],
    [-4.875, 0, 4.65, 5.10],
    [4.875, 0, 4.65, 5.10],
  ] as Array<[number, number, number, number]>) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.12, sz), wood);
    deck.position.set(cx, deckY, cz);
    deck.receiveShadow = true;
    ceilingGrp.add(deck);
  }

  // Seamless circular-oculus timber surround bridging square [-2.60..+2.60] bay into r=2.52 circular Mandala ring
  const oculusShape = new THREE.Shape();
  oculusShape.moveTo(-2.62, -2.62);
  oculusShape.lineTo(2.62, -2.62);
  oculusShape.lineTo(2.62, 2.62);
  oculusShape.lineTo(-2.62, 2.62);
  oculusShape.closePath();
  const oculusHole = new THREE.Path();
  oculusHole.absarc(0, 0, 2.52, 0, Math.PI * 2, true);
  oculusShape.holes.push(oculusHole);
  const oculusSoffitGeo = new THREE.ExtrudeGeometry(oculusShape, {
    depth: 0.12,
    bevelEnabled: false,
    curveSegments: 36,
  });
  oculusSoffitGeo.rotateX(Math.PI * 0.5);
  oculusSoffitGeo.computeVertexNormals();
  const oculusSoffit = new THREE.Mesh(oculusSoffitGeo, wood);
  oculusSoffit.position.y = deckY + 0.06;
  ceilingGrp.add(oculusSoffit);

  // 2. Main Ninal Sal-Wood Girder Beams along the pillar grid lines (±2.55, ±5.25)
  const beamY = wallBaseY + 6.41;
  for (const u of [-5.25, -2.55, 2.55, 5.25]) {
    const beamX = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.24, 0.30), wood);
    beamX.position.set(0, beamY, u);
    ceilingGrp.add(beamX);

    // Split Z girders around the central Mandala opening when |u| < 3.0 (embed cleanly into deck with distinct Y!)
    if (Math.abs(u) < 3.0) {
      for (const sz of [-1, 1]) {
        const beamZSeg = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.21, 4.54), wood);
        beamZSeg.position.set(u, beamY, sz * 4.86);
        ceilingGrp.add(beamZSeg);
      }
    } else {
      const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.21, 14.2), wood);
      beamZ.position.set(u, beamY, 0);
      ceilingGrp.add(beamZ);
    }
  }

  // Enclosed Recessed Wood-and-Gold Lantern Coffer Dome above the central Mandala oculus (blocks exterior stripes!)
  const lanternRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 5.6), wood);
  lanternRoof.position.set(0, wallBaseY + 7.18, 0);
  ceilingGrp.add(lanternRoof);
  for (const [sx, sz, wx, wz] of [
    [0, -2.75, 5.4, 0.16],
    [0, 2.75, 5.4, 0.16],
    [-2.75, 0, 0.16, 5.2],
    [2.75, 0, 0.16, 5.2],
  ] as Array<[number, number, number, number]>) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(wx, 0.64, wz), wood);
    skirt.position.set(sx, wallBaseY + 6.86, sz);
    ceilingGrp.add(skirt);
  }
  const lanternSunburst = new THREE.Mesh(gc.ceilingLotusBossGeo, gold);
  lanternSunburst.scale.setScalar(2.4);
  lanternSunburst.position.set(0, wallBaseY + 7.11, 0);
  ceilingGrp.add(lanternSunburst);

  // 3. Carved Gilded Lotus Ceiling Bosses centered in the 12 ambulatory coffer bays
  const bayCoords = [
    [-3.9, -3.9],
    [0, -3.9],
    [3.9, -3.9],
    [-3.9, 3.9],
    [0, 3.9],
    [3.9, 3.9],
    [-3.9, 0],
    [3.9, 0],
    [-6.1, -3.9],
    [6.1, -3.9],
    [-6.1, 3.9],
    [6.1, 3.9],
  ];
  for (const [bx, bz] of bayCoords) {
    const boss = new THREE.Mesh(gc.ceilingLotusBossGeo, gold);
    boss.position.set(bx, deckY - 0.06, bz);
    ceilingGrp.add(boss);
  }

  // 4. Sculpted Ashtamangala Mandala Ring Framing the Central Kalash Oculus (r = 2.58m)
  const mandalaY = wallBaseY + 6.38;
  const woodRing = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.16, 12, 42), wood);
  woodRing.rotation.x = Math.PI * 0.5;
  woodRing.position.y = mandalaY + 0.05;
  const goldInnerRing = new THREE.Mesh(new THREE.TorusGeometry(2.40, 0.062, 10, 42), gold);
  goldInnerRing.rotation.x = Math.PI * 0.5;
  goldInnerRing.position.y = mandalaY - 0.04;
  const goldOuterRing = new THREE.Mesh(new THREE.TorusGeometry(2.76, 0.055, 10, 42), gold);
  goldOuterRing.rotation.x = Math.PI * 0.5;
  goldOuterRing.position.y = mandalaY - 0.02;
  ceilingGrp.add(woodRing, goldInnerRing, goldOuterRing);

  // 16 carved gilded lotus petals & Ashtamangala rosettes ringing the Mandala
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(gc.lotusPetalMedGeo, gold);
    petal.scale.set(1.15, 1.30, 1.15);
    petal.position.set(Math.sin(a) * 2.48, mandalaY - 0.05, Math.cos(a) * 2.48);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = Math.PI * 0.45;
    ceilingGrp.add(petal);
  }

  return ceilingGrp;
}

/**
 * Wall-Bracket Brass Padma-Diyo Sconce with Realistic Shader Flame for interior doorways.
 */
export function buildInteriorPortalSconce(mats: PashupatinathPbrMaterials): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'PashupatiInteriorDiyoSconce';
  const bronze = mats.agedBronzeMat;
  const gold = mats.castGoldSculptureMat;

  // Sculpted cylindrical lotus wall rosette (avoids any BoxGeometry coplanar overlap in sanctumWalls!)
  const wallPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.035, 16), bronze);
  wallPlate.rotation.x = Math.PI * 0.5;
  wallPlate.position.z = 0.018;

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0.025),
    new THREE.Vector3(0, -0.04, -0.11),
    new THREE.Vector3(0, 0.02, -0.22),
  ]);
  const bracketArm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.018, 8, false), gold);

  const lamp = buildSculptedPadmaDiyoLamp(mats, {
    scale: 0.92,
    includeHandle: false,
    flameHeight: 0.145,
    flameRadius: 0.030,
    haloScale: 0.44,
  });
  lamp.position.set(0, 0.01, -0.22);
  lamp.rotation.y = Math.PI; // spout faces inward toward Garbhagriha

  grp.add(wallPlate, bracketArm, lamp);
  return grp;
}

/**
 * Seamless Honed Slate Sanctum Floor Overlay + 8-Petal Inlaid Brass Mandala
 * + Grounded Corner Ritual Offerings (Pancha-Arati standing lamps, Puja Thalis,
 * Copper Abhishek Kalash pots, Brass Shankha, and Incense Dhupauro).
 */
export function buildSanctumFloorMandalaAndOfferings(
  wallBaseY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'PashupatiSanctumFloorMandala';
  const gm = getGarbhagrihaMaterials(mats);
  const dc = getTempleDetailsSharedCache(mats);
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  // 1. Honed Black Kathmandu Slate Inner Floor (flush at wallBaseY + 0.002 over core floor!)
  const slateFloor = new THREE.Mesh(
    new THREE.BoxGeometry(14.35, 0.014, 14.35),
    gm.sanctumMandalaFloorMat,
  );
  slateFloor.position.y = wallBaseY - 0.003;
  slateFloor.receiveShadow = true;
  grp.add(slateFloor);

  // 2. Concentric Inlaid Brass Mandala Rings & 8 Cardinal Spokes
  for (const r of [2.15, 3.25, 5.4, 7.05]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.048, r + 0.048, 64), gold);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = wallBaseY + 0.006;
    grp.add(ring);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const spoke = new THREE.Mesh(new THREE.PlaneGeometry(0.065, 3.8), bronze);
    spoke.rotation.order = 'YXZ';
    spoke.rotation.y = -a;
    spoke.rotation.x = -Math.PI * 0.5;
    spoke.position.set(Math.sin(a) * 4.45, wallBaseY + 0.0055, Math.cos(a) * 4.45);
    grp.add(spoke);
  }

  // 3. Standing Brass Pancha-Arati Floor Lamps inside front/back Garbhagriha corners
  for (const [lx, lz] of [
    [-2.24, 2.24],
    [2.24, 2.24],
  ]) {
    const lampGrp = new THREE.Group();
    lampGrp.position.set(lx, wallBaseY, lz);

    const standPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.20, 0.0),
      new THREE.Vector2(0.21, 0.03),
      new THREE.Vector2(0.11, 0.08),
      new THREE.Vector2(0.045, 0.14),
      new THREE.Vector2(0.036, 0.58),
      new THREE.Vector2(0.068, 0.65),
      new THREE.Vector2(0.038, 0.72),
      new THREE.Vector2(0.14, 0.80),
      new THREE.Vector2(0.16, 0.84),
      new THREE.Vector2(0.0, 0.82),
    ];
    const stand = new THREE.Mesh(
      weldLatheSeamNormals(new THREE.LatheGeometry(standPts, 24), 24),
      bronze,
    );
    stand.castShadow = true;
    lampGrp.add(stand);

    const topDiyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.96,
      includeHandle: false,
      flameHeight: 0.14,
      flameRadius: 0.028,
      haloScale: 0.46,
    });
    topDiyo.position.y = 0.82;
    lampGrp.add(topDiyo);

    // 4 flanking mini-diyo arms
    for (let k = 0; k < 4; k++) {
      const ka = (k * Math.PI) / 2 + Math.PI * 0.25;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.18, 8), gold);
      arm.rotation.z = Math.PI * 0.35;
      arm.rotation.y = ka;
      arm.position.set(Math.cos(ka) * 0.09, 0.74, Math.sin(ka) * 0.09);
      const miniFire = createRealisticDiyoFireRig({
        flameRadius: 0.016,
        flameHeight: 0.072,
        includeGheeBowlRadius: 0.032,
        includeWick: true,
        haloScale: 0.34,
      });
      miniFire.position.set(Math.cos(ka) * 0.165, 0.80, Math.sin(ka) * 0.165);
      lampGrp.add(arm, miniFire);
    }

    grp.add(lampGrp);
  }

  // 4. Copper Abhishek Kalash Vessel + Puja Thalis + Brass Dhupauro Incense Burner (outside walkways!)
  const abhishekPot = new THREE.Group();
  abhishekPot.position.set(2.15, wallBaseY, -2.15);
  const potMesh = new THREE.Mesh(dc.purnaKalashGeo, gm.copperKundMat);
  potMesh.scale.setScalar(0.68);
  potMesh.castShadow = true;
  const coconut = new THREE.Mesh(dc.coconutGeo, dc.coconutHuskMat);
  coconut.scale.setScalar(0.68);
  abhishekPot.add(potMesh, coconut);
  grp.add(abhishekPot);

  for (const [tx, tz, rotY] of [
    [-2.05, -2.05, 0.7],
    [-2.18, 0.95, 1.3],
    [2.18, -0.95, -1.1],
  ] as Array<[number, number, number]>) {
    const thali = buildDetailedStairwayPujaThali(mats);
    thali.position.set(tx, wallBaseY + 0.004, tz);
    thali.rotation.y = rotY;
    thali.scale.setScalar(1.22);
    grp.add(thali);
  }

  return grp;
}
