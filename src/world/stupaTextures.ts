import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';

export interface StupaPbrMaterials {
  stupaDomeChhyonMat: THREE.MeshStandardMaterial;
  whiteStuccoMat: THREE.MeshStandardMaterial;
  gildedCopperMat: THREE.MeshStandardMaterial;
  gildedSpireRingMat: THREE.MeshStandardMaterial;
  prayerWheelBrassMat: THREE.MeshStandardMaterial;
  harmikaEyesMat: THREE.MeshStandardMaterial;
  valanceClothMat: THREE.MeshStandardMaterial;
  graniteFlagstoneMat: THREE.MeshStandardMaterial;
  mossyCarvedStoneMat: THREE.MeshStandardMaterial;
  dachiBrickMat: THREE.MeshStandardMaterial;
  sandstoneCopingMat: THREE.MeshStandardMaterial;
  jhingatiRoofMat: THREE.MeshStandardMaterial;
  wroughtIronMat: THREE.MeshStandardMaterial;
  tibetanVermilionWoodMat: THREE.MeshStandardMaterial;
  deepTeakWoodMat: THREE.MeshStandardMaterial;
  monasteryFloorMat: THREE.MeshStandardMaterial;
  crimsonCushionMat: THREE.MeshStandardMaterial;
  thangkaArtMat: THREE.MeshStandardMaterial;
  buddhaGoldMat: THREE.MeshStandardMaterial;
  pondWaterStoneMat: THREE.MeshStandardMaterial;
  boudhaPlaqueMat: THREE.MeshStandardMaterial;
  butterFlameMat: THREE.MeshStandardMaterial;
  butterHaloMat: THREE.MeshBasicMaterial;
  marigoldMat: THREE.MeshStandardMaterial;
  sindoorMat: THREE.MeshStandardMaterial;
  newariWallPlasterMat: THREE.MeshStandardMaterial;
  carvedTeakWoodMat: THREE.MeshStandardMaterial;
  carvedBasaltMat: THREE.MeshStandardMaterial;
  graniteCurbMat: THREE.MeshStandardMaterial;
  agedBronzeMat: THREE.MeshStandardMaterial;
  turquoiseCabochonMat: THREE.MeshStandardMaterial;
  coralCabochonMat: THREE.MeshStandardMaterial;
  koraHouseWindowGlassMat: THREE.MeshStandardMaterial;
  amberLanternGlassMat: THREE.MeshStandardMaterial;
  snowLionMarbleMat: THREE.MeshStandardMaterial;
  tibetanFriezeWoodMat: THREE.MeshStandardMaterial;
  buddhaFaceMat: THREE.MeshStandardMaterial;
  buddhaIndigoHairMat: THREE.MeshStandardMaterial;
  buddhaBrocadeTrimMat: THREE.MeshStandardMaterial;
  buddhaPedestalGrooveMat: THREE.MeshStandardMaterial;
  hammeredBronzeBowlMat: THREE.MeshStandardMaterial;
  engravedManiBrassMat: THREE.MeshStandardMaterial;
  crimsonBrocadeMat: THREE.MeshStandardMaterial;
  pleatedBannerClothMat: THREE.MeshStandardMaterial;
  ricePaperLanternMat: THREE.MeshStandardMaterial;
  meltedGheeMat: THREE.MeshPhysicalMaterial;
  flameCoreMat: THREE.MeshBasicMaterial;
  flameOuterMat: THREE.MeshBasicMaterial;
  flameHaloMat: THREE.MeshBasicMaterial;
  incenseEmberMat: THREE.MeshStandardMaterial;
  incenseAshMat: THREE.MeshStandardMaterial;
  incenseSmokeMat: THREE.MeshBasicMaterial;
  suedeLeatherMat: THREE.MeshStandardMaterial;
  turquoiseVeinedMat: THREE.MeshStandardMaterial;
  coralNaturalMat: THREE.MeshStandardMaterial;
  incenseStickMat: THREE.MeshStandardMaterial;
  bambooSplitMat: THREE.MeshStandardMaterial;
  thangkaScrollBrocadeMat: THREE.MeshStandardMaterial;
  rolledParchmentSpiralMat: THREE.MeshStandardMaterial;
  darkVelvetLinerMat: THREE.MeshStandardMaterial;
  repousseSpireGoldMat: THREE.MeshStandardMaterial;
  harmikaGoldMat: THREE.MeshStandardMaterial;
  valanceBrocadeMat: THREE.MeshPhysicalMaterial;
  mandalaTerraceFloorMat: THREE.MeshStandardMaterial;
  harmikaCrimsonValanceMat: THREE.MeshPhysicalMaterial;
  koraCurtainClothMat: THREE.MeshPhysicalMaterial;
  courtyardFoliageMat: THREE.MeshStandardMaterial;
  pechaFolioMat: THREE.MeshStandardMaterial;
  ngaDrumHeadMat: THREE.MeshStandardMaterial;
  monasteryRunnerMat: THREE.MeshStandardMaterial;
  saffronSilkMat: THREE.MeshPhysicalMaterial;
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
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      fillRect: noop,
      clearRect: noop,
      strokeRect: noop,
      fillText: noop,
      beginPath: noop,
      arc: noop,
      ellipse: noop,
      rect: noop,
      moveTo: noop,
      lineTo: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      closePath: noop,
      clip: noop,
      fill: noop,
      stroke: noop,
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      createLinearGradient: () => fakeGrad,
      createRadialGradient: () => fakeGrad,
      getImageData: () => fakeData,
      createImageData: () => fakeData,
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    return [
      { width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement,
      fakeCtx,
    ];
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

function hash2d(x: number, y: number, seed = 67): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.6): HTMLCanvasElement {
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
 * Generates and globally caches singleton PBR textures & materials for Boudhanath and Swayambhunath:
 * - Weathered White Lime Stucco + Saffron-Ochre Chhyon Lotus Wash
 * - Repoussé Gilded Copper (metalness: 0.92, roughness: 0.20)
 * - 1024x1024 High-DPI Hand-Painted Buddha Wisdom Eyes + Nepali "१"
 * - Kathmandu Granite Flagstones & Ancient Mossy Stone
 * - Tibetan Monastery Vermilion/Teak Wood, Thangkas, 12-Zodiac Dharmadhatu Mandala & Heritage Plaques
 */
export function getStupaPbrMaterials(textures: ProceduralTextureSet): StupaPbrMaterials {
  // 1. Fine Hand-Troweled Lime Stucco Surface (Normal + Roughness) + Authentic Chhyon Dome Albedo
  const limeStuccoHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, s, s);
    // Fine trowel brush strokes & mineral plaster grit (no giant blotchy circles)
    for (let i = 0; i < 6500; i++) {
      const px = hash2d(i, 1, 13) * s;
      const py = hash2d(i, 2, 29) * s;
      const rx = 2.0 + hash2d(i, 3, 41) * 7.5;
      const ry = 1.0 + hash2d(i, 5, 47) * 2.8;
      const v = Math.round(182 + hash2d(i, 4, 53) * 44);
      ctx.fillStyle = `rgba(${v},${v},${v},0.13)`;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, (hash2d(i, 7, 59) - 0.5) * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  })();

  const limeStuccoNormal = getCachedTexture('stupa-lime-stucco-normal-v2', () =>
    buildTex(heightCanvasToNormal(limeStuccoHeight, 1.25), false, 8, 6),
  );
  const limeStuccoRough = getCachedTexture('stupa-lime-stucco-rough-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#e2e2e2';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) {
      const v = Math.round(212 + hash2d(i, 6, 71) * 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hash2d(i, 1, 79) * s, hash2d(i, 2, 83) * s, 3, 2);
    }
    return buildTex(c, false, 8, 6);
  });

  // Whitewashed Anda dome with soft turmeric-saffron Chhyon lotus washes & natural rainwater streaks matching real Boudhanath
  const chhyonDomeAlbedo = getCachedTexture('stupa-anda-chhyon-albedo-v3', () => {
    const w = 1024;
    const h = 512;
    const [c, ctx] = makeCanvas(w, h);
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0.0, '#f3ede0');
    baseGrad.addColorStop(0.28, '#faf8f2');
    baseGrad.addColorStop(0.84, '#f4f0e7');
    baseGrad.addColorStop(1.0, '#dcd5c6');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Fine troweled limewash plaster grain (subtle warm/cool ivory variation)
    for (let i = 0; i < 5800; i++) {
      const px = hash2d(i, 3, 19) * w;
      const py = hash2d(i, 7, 37) * h;
      const rx = 2.2 + hash2d(i, 9, 43) * 7.5;
      const ry = 1.2 + hash2d(i, 11, 51) * 2.8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(182,174,158,0.06)';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle brushed limewash courses across the hemisphere
    for (let y = 16; y < h - 16; y += 20) {
      ctx.fillStyle = y % 40 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(162,154,140,0.032)';
      ctx.fillRect(0, y, w, 4);
    }

    // Soft authentic Boudhanath 24-petal Turmeric/Saffron Chhyon lotus washes poured gently from Harmika crown
    const petals = 24;
    const bayW = w / petals;
    for (let p = 0; p < petals; p++) {
      const cx = (p + 0.5) * bayW;
      const leftX = p * bayW;
      const rightX = (p + 1) * bayW;

      const petalGrad = ctx.createLinearGradient(cx, 0, cx, h * 0.42);
      petalGrad.addColorStop(0.0, 'rgba(184, 126, 22, 0.88)');
      petalGrad.addColorStop(0.28, 'rgba(216, 158, 44, 0.72)');
      petalGrad.addColorStop(0.68, 'rgba(210, 152, 46, 0.28)');
      petalGrad.addColorStop(1.0, 'rgba(208, 150, 48, 0.0)');
      ctx.fillStyle = petalGrad;
      ctx.beginPath();
      ctx.moveTo(leftX, 0);
      ctx.lineTo(rightX, 0);
      ctx.lineTo(rightX, h * 0.12);
      ctx.quadraticCurveTo(cx, h * 0.40, leftX, h * 0.12);
      ctx.closePath();
      ctx.fill();

      // Organic hand-poured Chhyon scalloped wash rim
      ctx.strokeStyle = 'rgba(196, 134, 24, 0.52)';
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(leftX, h * 0.09);
      ctx.quadraticCurveTo(cx, h * 0.35, rightX, h * 0.09);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 166, 52, 0.34)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(leftX, h * 0.14);
      ctx.quadraticCurveTo(cx, h * 0.42, rightX, h * 0.14);
      ctx.stroke();

      // Delicate monsoon ochre/dust rivulets running cleanly down from petals onto mid-dome
      for (let s = 0; s < 5; s++) {
        const sx = leftX + (0.10 + s * 0.20) * bayW;
        const streakStart = h * (0.14 + hash2d(p, s, 61) * 0.14);
        const streakLen = h * (0.42 + hash2d(p, s, 91) * 0.36);
        const sg = ctx.createLinearGradient(sx, streakStart, sx, streakLen);
        sg.addColorStop(0, 'rgba(176, 128, 48, 0.26)');
        sg.addColorStop(0.5, 'rgba(148, 118, 72, 0.12)');
        sg.addColorStop(1, 'rgba(148, 118, 72, 0.0)');
        ctx.fillStyle = sg;
        ctx.fillRect(sx - 1.5, streakStart, 3, streakLen - streakStart);
      }
    }

    // Subtle olive/soot monsoon patina near crown & dome skirt (seen in real Boudhanath photos)
    const crownPatina = ctx.createLinearGradient(0, 0, 0, h * 0.18);
    crownPatina.addColorStop(0, 'rgba(168, 114, 18, 0.85)');
    crownPatina.addColorStop(0.55, 'rgba(178, 132, 42, 0.38)');
    crownPatina.addColorStop(1, 'rgba(178, 132, 42, 0.0)');
    ctx.fillStyle = crownPatina;
    ctx.fillRect(0, 0, w, h * 0.18);

    const skirtGrad = ctx.createLinearGradient(0, h * 0.78, 0, h);
    skirtGrad.addColorStop(0, 'rgba(104, 102, 86, 0.0)');
    skirtGrad.addColorStop(0.6, 'rgba(104, 98, 78, 0.14)');
    skirtGrad.addColorStop(1, 'rgba(82, 78, 68, 0.32)');
    ctx.fillStyle = skirtGrad;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);

    return buildTex(c, true, 1, 1);
  });

  // 2. Repoussé Gilded Copper (metalness: 0.90, roughness: 0.22) + Dedicated Bhumi Spire Repoussé
  const copperAlbedo = getCachedTexture('stupa-gold-copper-albedo', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#eab93d');
    g.addColorStop(0.5, '#f9d666');
    g.addColorStop(1, '#d19822');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);

    const bays = 8;
    const bw = s / bays;
    for (let b = 0; b < bays; b++) {
      const x = b * bw;
      ctx.fillStyle = 'rgba(130, 82, 10, 0.36)';
      ctx.fillRect(x, 0, 4, s);
      ctx.fillStyle = 'rgba(255, 245, 195, 0.48)';
      ctx.fillRect(x + 4, 0, 3, s);
      for (let y = 32; y < s; y += 64) {
        ctx.strokeStyle = 'rgba(148, 92, 14, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + bw * 0.5, y, 13, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,185,0.16)' : 'rgba(140,86,14,0.14)';
      ctx.beginPath();
      ctx.arc(hash2d(i, 3, 21) * s, hash2d(i, 7, 33) * s, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 2, 2);
  });

  const copperHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    const bays = 8;
    const bw = s / bays;
    for (let b = 0; b < bays; b++) {
      const x = b * bw;
      ctx.fillStyle = '#efefef';
      ctx.fillRect(x, 0, 6, s);
      for (let y = 32; y < s; y += 64) {
        ctx.strokeStyle = '#d4d4d4';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + bw * 0.5, y, 13, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return c;
  })();

  const copperNormal = getCachedTexture('stupa-gold-copper-normal', () =>
    buildTex(heightCanvasToNormal(copperHeight, 2.5), false, 2, 2),
  );
  const copperRough = getCachedTexture('stupa-gold-copper-rough', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#333333'; // ~0.20 roughness
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 500; i++) {
      const v = 32 + Math.round(hash2d(i, 5, 41) * 28);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hash2d(i, 1, 51) * s, hash2d(i, 2, 61) * s, 4, 4);
    }
    return buildTex(c, false, 2, 2);
  });

  // High-craft Repoussé Gilded Copper for 13-Step Bhumis & Chhatra Canopy (embossed plates, rivets & lotus friezes)
  const repousseSpireAlbedo = getCachedTexture('stupa-repousse-spire-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#efc146');
    g.addColorStop(0.45, '#fbe078');
    g.addColorStop(1, '#d39720');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);

    // Subtle hammered gold peens
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 200, 0.16)' : 'rgba(116, 70, 8, 0.13)';
      ctx.beginPath();
      ctx.arc(hash2d(i, 2, 101) * s, hash2d(i, 8, 107) * s, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Embossed vertical copper sheet joints + rivet lines + Tibetan lotus petal band
    const panels = 8;
    const pw = s / panels;
    for (let p = 0; p < panels; p++) {
      const px = p * pw;
      ctx.fillStyle = 'rgba(92, 52, 6, 0.45)';
      ctx.fillRect(px, 0, 3, s);
      ctx.fillStyle = 'rgba(255, 244, 180, 0.55)';
      ctx.fillRect(px + 3, 0, 2, s);
      // Rivets along seam
      for (let ry = 16; ry < s; ry += 32) {
        ctx.fillStyle = '#8b510b';
        ctx.beginPath();
        ctx.arc(px + 9, ry, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(px + 8.3, ry - 0.6, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Chased lotus rosette medallion in each plate bay
      for (let ry = 64; ry < s; ry += 128) {
        const cx = px + pw * 0.5;
        ctx.strokeStyle = 'rgba(124, 72, 10, 0.42)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, ry, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 242, 180, 0.5)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, ry, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Horizontal lower embossed lotus frieze & beaded trim
    ctx.fillStyle = 'rgba(105, 58, 8, 0.32)';
    ctx.fillRect(0, s - 38, s, 38);
    for (let x = 16; x < s; x += 32) {
      ctx.strokeStyle = 'rgba(255, 236, 160, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, s - 12, 13, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    return buildTex(c, true, 2, 1);
  });

  const repousseSpireHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    const panels = 8;
    const pw = s / panels;
    for (let p = 0; p < panels; p++) {
      const px = p * pw;
      ctx.fillStyle = '#484848';
      ctx.fillRect(px, 0, 3, s);
      ctx.fillStyle = '#dadada';
      ctx.fillRect(px + 3, 0, 3, s);
      for (let ry = 16; ry < s; ry += 32) {
        ctx.fillStyle = '#f2f2f2';
        ctx.beginPath();
        ctx.arc(px + 9, ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let ry = 64; ry < s; ry += 128) {
        ctx.strokeStyle = '#cfcfcf';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px + pw * 0.5, ry, 15, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (let x = 16; x < s; x += 32) {
      ctx.strokeStyle = '#dbdbdb';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, s - 12, 13, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    return c;
  })();

  const repousseSpireNormal = getCachedTexture('stupa-repousse-spire-normal-v2', () =>
    buildTex(heightCanvasToNormal(repousseSpireHeight, 2.3), false, 2, 1),
  );
  const repousseSpireRough = getCachedTexture('stupa-repousse-spire-rough-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#3c3c3c'; // ~0.235 roughness so gold gleams gently even from indirect bounce
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const v = 42 + Math.round(hash2d(i, 4, 83) * 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hash2d(i, 1, 89) * s, hash2d(i, 2, 97) * s, 3, 3);
    }
    return buildTex(c, false, 2, 1);
  });

  // 3. Hand-Painted & Embossed Buddha Wisdom Eyes Texture (1024x1024 High-DPI matching real Boudhanath Harmika)
  const harmikaEyesTex = getCachedTexture('stupa-harmika-wisdom-eyes-1024-v3', () => {
    const s = 1024;
    const [c, ctx] = makeCanvas(s, s);

    // Luminous gilded copper plate backdrop matching sunlit gold Harmika
    const bg = ctx.createLinearGradient(0, 0, s, s);
    bg.addColorStop(0, '#ebb536');
    bg.addColorStop(0.5, '#fde47d');
    bg.addColorStop(1, '#d89a1f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Subtle repoussé gold panel seams & hammered luster
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,205,0.13)' : 'rgba(118,70,8,0.08)';
      ctx.beginPath();
      ctx.arc(hash2d(i, 3, 13) * s, hash2d(i, 7, 29) * s, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let x = 256; x < s; x += 256) {
      ctx.fillStyle = 'rgba(110, 64, 6, 0.22)';
      ctx.fillRect(x - 1, 80, 2, s - 120);
    }

    // Refined gold border trim
    ctx.strokeStyle = '#8b510b';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, s - 24, s - 24);
    ctx.strokeStyle = '#fef3b8';
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, s - 48, s - 48);

    // Centered Urna (Third Eye) - Crimson circle with delicate gold halo matching Boudhanath photos
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(512, 242, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(512, 242, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(512, 242, 12, 0, Math.PI * 2);
    ctx.fill();

    // Symmetrical serene half-closed Buddha Wisdom Eyes (wide almond eyes, vivid cobalt irises, crisp black rims)
    const drawEye = (cx: number, cy: number, flipX: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(flipX, 1);

      // Sweeping dark indigo-black lotus-leaf eyebrow
      ctx.strokeStyle = '#090f1d';
      ctx.lineWidth = 30;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-195, -130);
      ctx.bezierCurveTo(-92, -212, 74, -210, 200, -116);
      ctx.stroke();

      // Subtle gold rim gleam above brow
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-185, -145);
      ctx.bezierCurveTo(-88, -224, 74, -222, 190, -132);
      ctx.stroke();

      // Pure white almond sclera
      ctx.beginPath();
      ctx.moveTo(-202, 8);
      ctx.bezierCurveTo(-88, -92, 98, -82, 198, 12);
      ctx.bezierCurveTo(98, 82, -88, 84, -202, 8);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.save();
      ctx.clip();

      const lidShade = ctx.createLinearGradient(0, -72, 0, 18);
      lidShade.addColorStop(0, 'rgba(15, 23, 42, 0.16)');
      lidShade.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
      ctx.fillStyle = lidShade;
      ctx.fillRect(-210, -92, 420, 118);

      // Deep royal-cobalt Boudhanath iris
      const irisGrad = ctx.createRadialGradient(0, -2, 14, 0, -2, 66);
      irisGrad.addColorStop(0, '#0b1e59');
      irisGrad.addColorStop(0.55, '#1e40af');
      irisGrad.addColorStop(0.88, '#1d4ed8');
      irisGrad.addColorStop(1, '#09112b');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(0, -2, 62, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#070b14';
      ctx.beginPath();
      ctx.arc(0, -2, 29, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-14, -18, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Bold black kohl eye outline + upper lid fold
      ctx.strokeStyle = '#090f1d';
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(-202, 8);
      ctx.bezierCurveTo(-88, -92, 98, -82, 198, 12);
      ctx.bezierCurveTo(98, 82, -88, 84, -202, 8);
      ctx.closePath();
      ctx.stroke();

      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-182, -20);
      ctx.bezierCurveTo(-78, -110, 92, -104, 184, -14);
      ctx.stroke();

      ctx.restore();
    };

    drawEye(286, 446, 1);
    drawEye(738, 446, -1);

    // Iconic clean bold white-centered curly Nepali numeral "१" (Ek) outlined in indigo-black
    ctx.strokeStyle = '#090f1d';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.arc(512, 646, 56, Math.PI * 0.22, Math.PI * 2.04, true);
    ctx.bezierCurveTo(570, 720, 494, 804, 456, 892);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(512, 646, 56, Math.PI * 0.22, Math.PI * 2.04, true);
    ctx.bezierCurveTo(570, 720, 494, 804, 456, 892);
    ctx.stroke();

    return buildTex(c, true, 1, 1, true);
  });

  const harmikaEyesHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#dcdcdc';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, s - 20, s - 20);
    ctx.fillStyle = '#606060';
    ctx.fillRect(21, 21, s - 42, 37);
    for (let x = 43; x < s - 30; x += 32) {
      ctx.fillStyle = '#e8e8e8';
      ctx.beginPath();
      ctx.arc(x, 39, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.ellipse(256, 138, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(256 + sx * 111, 232);
      ctx.scale(sx, 1);
      ctx.strokeStyle = '#d4d4d4';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-92, -67);
      ctx.bezierCurveTo(-45, -107, 35, -107, 97, -60);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-97, 4);
      ctx.bezierCurveTo(-42, -44, 47, -39, 96, 7);
      ctx.bezierCurveTo(47, 38, -42, 39, -97, 4);
      ctx.closePath();
      ctx.strokeStyle = '#c8c8c8';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = '#dfdfdf';
    ctx.lineCap = 'round';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(256, 325, 27, Math.PI * 0.25, Math.PI * 2.05, true);
    ctx.bezierCurveTo(284, 360, 247, 400, 228, 439);
    ctx.stroke();
    return c;
  })();

  const harmikaEyesNormal = getCachedTexture('stupa-harmika-eyes-normal-v2', () =>
    buildTex(heightCanvasToNormal(harmikaEyesHeight, 2.0), false, 1, 1, true),
  );

  // 4. Five-Color Harmika & Chhatra Silk Brocade Valance Banner Texture (1024x256)
  const valanceTex = getCachedTexture('stupa-harmika-valance-v3', () => {
    const w = 1024;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    const colors = ['#1d4ed8', '#f6f2e7', '#b91c1c', '#15803d', '#e5a912'];
    const bandW = w / 10;
    for (let i = 0; i < 10; i++) {
      const x = i * bandW;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, 0, bandW + 1, h);

      // Deep pleated cloth drape fold gradient
      const fold = ctx.createLinearGradient(x, 0, x + bandW, 0);
      fold.addColorStop(0.0, 'rgba(0,0,0,0.28)');
      fold.addColorStop(0.28, 'rgba(255,255,255,0.14)');
      fold.addColorStop(0.55, 'rgba(0,0,0,0.03)');
      fold.addColorStop(0.84, 'rgba(0,0,0,0.12)');
      fold.addColorStop(1.0, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = fold;
      ctx.fillRect(x, 0, bandW, h);

      // Woven golden brocade Dharma medallion in each silk panel
      const cx = x + bandW * 0.5;
      const cy = h * 0.52;
      ctx.strokeStyle = 'rgba(246, 204, 86, 0.52)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.stroke();

      // Gold brocade vertical piping seam
      ctx.fillStyle = 'rgba(245, 196, 72, 0.55)';
      ctx.fillRect(x + 2, 26, 3, h - 68);
    }
    // Fine silk brocade weave crosshatch
    ctx.fillStyle = 'rgba(20, 14, 10, 0.08)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 1, h);

    // Upper gold brocade belt + lower crimson-gold lotus-scalloped border
    ctx.fillStyle = '#cf8e18';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, 26, w, 4);

    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, h - 46, w, 46);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, h - 48, w, 4);
    for (let x = 16; x < w; x += 32) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x, h - 22, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 2, 1);
  });

  // 4b. Gathered Deep-Crimson & Gold Tibetan Harmika Canopy Awning Cloth (matches real Boudhanath Harmika top valance)
  const harmikaCrimsonValanceTex = getCachedTexture('stupa-harmika-crimson-valance-v1', () => {
    const w = 1024;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    // Rich gathered crimson cloth body
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#991b1b');
    bg.addColorStop(0.52, '#b91c1c');
    bg.addColorStop(0.76, '#7f1d1d');
    bg.addColorStop(1.0, '#166534');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Deep vertical cloth drape folds
    const folds = 24;
    const fw = w / folds;
    for (let i = 0; i < folds; i++) {
      const fx = i * fw;
      const fg = ctx.createLinearGradient(fx, 0, fx + fw, 0);
      fg.addColorStop(0.0, 'rgba(0,0,0,0.34)');
      fg.addColorStop(0.35, 'rgba(255,220,180,0.12)');
      fg.addColorStop(0.70, 'rgba(0,0,0,0.10)');
      fg.addColorStop(1.0, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = fg;
      ctx.fillRect(fx, 0, fw, h);
    }

    // Gold top cornice border + lower saffron/green layered silk fringe trim
    ctx.fillStyle = '#d99a1e';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, h - 54, w, 28);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, h - 58, w, 5);
    return buildTex(c, true, 1, 1);
  });

  // 4c. Gathered Saffron-Yellow & Crimson Brocade Curtain Cloth for Outer Kora 108 Prayer-Wheel Bays
  const koraCurtainTex = getCachedTexture('stupa-kora-prayer-curtain-v2', () => {
    const w = 512;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);

    // Rich woven saffron-gold Tibetan silk field
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0.0, '#eab308');
    baseGrad.addColorStop(0.45, '#f5c427');
    baseGrad.addColorStop(0.85, '#df9c0a');
    baseGrad.addColorStop(1.0, '#c88008');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Vertical silk fold shading + woven twill micro-striations
    const pleats = 20;
    const pw = w / pleats;
    for (let i = 0; i < pleats; i++) {
      const px = i * pw;
      const pg = ctx.createLinearGradient(px, 0, px + pw, 0);
      pg.addColorStop(0.0, 'rgba(110, 52, 4, 0.34)');
      pg.addColorStop(0.32, 'rgba(255, 250, 205, 0.28)');
      pg.addColorStop(0.65, 'rgba(245, 190, 40, 0.06)');
      pg.addColorStop(1.0, 'rgba(110, 52, 4, 0.36)');
      ctx.fillStyle = pg;
      ctx.fillRect(px, 0, pw, h);
    }
    ctx.fillStyle = 'rgba(255, 245, 200, 0.08)';
    for (let sy = 4; sy < h; sy += 5) {
      ctx.fillRect(0, sy, w, 1);
    }

    // Subtle saffron lotus-scroll damask medallions across cloth body
    ctx.strokeStyle = 'rgba(165, 86, 6, 0.22)';
    ctx.lineWidth = 1.4;
    for (let mx = 32; mx < w; mx += 64) {
      for (let my = 96; my <= 168; my += 64) {
        ctx.beginPath();
        ctx.arc(mx, my, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(mx, my, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Ornate Tibetan Crimson-Maroon Top Pelmet Band + Gold Brocade Medallions
    ctx.fillStyle = '#7e1417';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#f6cf5d';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, 44, w, 5);
    ctx.fillStyle = '#925b10';
    ctx.fillRect(0, 49, w, 2);
    for (let x = 24; x < w; x += 48) {
      ctx.strokeStyle = '#f6cf5d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, 24, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(x, 24, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lower Crimson & Gold Tibetan Key-Fret Hem Trim
    ctx.fillStyle = '#8b161a';
    ctx.fillRect(0, h - 34, w, 34);
    ctx.fillStyle = '#f6cf5d';
    ctx.fillRect(0, h - 38, w, 4);
    ctx.fillRect(0, h - 7, w, 3);
    ctx.strokeStyle = '#f6cf5d';
    ctx.lineWidth = 1.6;
    for (let x = 12; x < w; x += 24) {
      ctx.strokeRect(x - 6, h - 28, 12, 14);
    }

    return buildTex(c, true, 1, 1, true);
  });

  // 5. Engraved Brass Mani Prayer Wheel Texture
  const prayerWheelTex = getCachedTexture('stupa-mani-wheel-albedo', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const bg = ctx.createLinearGradient(0, 0, 256, 0);
    bg.addColorStop(0, '#b7811f');
    bg.addColorStop(0.5, '#eec154');
    bg.addColorStop(1, '#9d6a14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);
    // Horizontal copper bands & embossed Mantra calligraphy rows
    ctx.fillStyle = '#6b2016';
    ctx.fillRect(0, 18, 256, 20);
    ctx.fillRect(0, 218, 256, 20);
    ctx.fillStyle = '#472808';
    for (let row = 58; row < 200; row += 38) {
      for (let x = 10; x < 246; x += 26) {
        ctx.fillRect(x, row, 18, 18);
        ctx.clearRect?.(0, 0, 0, 0);
        ctx.fillStyle = '#fce08b';
        ctx.fillRect(x + 4, row + 4, 10, 10);
        ctx.fillStyle = '#472808';
      }
    }
    return buildTex(c, true, 1, 1);
  });

  // 6. Authentic Kathmandu Grey-Tan Weathered Stone Courtyard Flagstones + Terracotta Mandala Terrace Deck
  const flagstoneAlbedo = getCachedTexture('stupa-granite-flagstone-albedo-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    // Subtle hairline grey stone joints (no thick black checkerboard grids!)
    ctx.fillStyle = '#5a5b58';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 6;
    const sh = s / rows;
    const sw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (sw * 0.44);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 109);
        const n2 = hash2d(col, r, 179);
        const sx = col * sw + stagger + 1.5;
        const sy = r * sh + 1.5;
        const w = sw - 3;
        const h = sh - 3;
        // Warm Kathmandu grey-buff limestone/quartzite slabs (#858580 .. #a8a296)
        const base = Math.round(132 + n * 28);
        const warm = Math.round((n2 - 0.5) * 14);
        ctx.fillStyle = `rgb(${base + warm + 4}, ${base + Math.round(warm * 0.5)}, ${base - 4})`;
        ctx.fillRect(sx, sy, w, h);

        // Soft stone mineral grain highlight inside slab
        ctx.fillStyle = n2 > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(72,70,66,0.08)';
        ctx.fillRect(sx + 2, sy + 2, w - 4, h * 0.45);
      }
    }
    // Fine natural foot-worn patina & sparse subtle marigold dust
    for (let i = 0; i < 14; i++) {
      const px = hash2d(i, 3, 211) * s;
      const py = hash2d(i, 7, 223) * s;
      const rad = 6 + hash2d(i, 1, 233) * 16;
      const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
      g.addColorStop(0, i % 3 === 0 ? 'rgba(222, 144, 34, 0.14)' : 'rgba(218, 214, 206, 0.12)');
      g.addColorStop(1, 'rgba(200, 180, 140, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 16, 16);
  });

  const flagstoneHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#5c5c5c';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 6;
    const sh = s / rows;
    const sw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (sw * 0.44);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 109);
        const hv = Math.round(182 + n * 44);
        ctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        ctx.fillRect(col * sw + stagger + 1.5, r * sh + 1.5, sw - 3, sh - 3);
      }
    }
    return c;
  })();

  const flagstoneNormal = getCachedTexture('stupa-granite-flagstone-normal-v3', () =>
    buildTex(heightCanvasToNormal(flagstoneHeight, 1.35), false, 16, 16),
  );
  const flagstoneRough = getCachedTexture('stupa-granite-flagstone-rough-v3', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#cacaca';
    ctx.fillRect(0, 0, s, s);
    return buildTex(c, false, 16, 16);
  });

  // 6b. Real Boudhanath Terracotta / Red-Surkhi Paver Mandala Terrace Deck with Whitewash Runoff & Normal/Roughness
  const mandalaTerraceHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#6c6c6c';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 4;
    const sh = s / rows;
    const sw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = r % 2 === 0 ? 0 : sw * 0.5;
      for (let col = -1; col <= cols; col++) {
        const idxCol = ((col % cols) + cols) % cols;
        const baseH = Math.round(168 + hash2d(idxCol, r, 19) * 34);
        const x0 = col * sw + stagger + 2.2;
        const y0 = r * sh + 2.2;
        const bw = sw - 4.4;
        const bh = sh - 4.4;
        ctx.fillStyle = `rgb(${baseH},${baseH},${baseH})`;
        ctx.fillRect(x0, y0, bw, bh);
        // Subtle chamfered inner stone face
        const innerH = Math.min(240, baseH + 14);
        ctx.fillStyle = `rgb(${innerH},${innerH},${innerH})`;
        ctx.fillRect(x0 + 3, y0 + 3, bw - 6, bh - 6);
      }
    }
    return c;
  })();

  const mandalaTerraceAlbedo = getCachedTexture('stupa-mandala-terrace-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#5c3429';
    ctx.fillRect(0, 0, s, s);

    const rows = 8;
    const cols = 4;
    const sh = s / rows;
    const sw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = r % 2 === 0 ? 0 : sw * 0.5;
      for (let col = -1; col <= cols; col++) {
        const idxCol = ((col % cols) + cols) % cols;
        const n0 = hash2d(idxCol, r, 41);
        const n1 = hash2d(idxCol, r, 89);
        const cr = Math.round(122 + n0 * 32 - n1 * 10);
        const cg = Math.round(64 + n0 * 18 - n1 * 6);
        const cb = Math.round(48 + n0 * 14);
        const x0 = col * sw + stagger + 2.2;
        const y0 = r * sh + 2.2;
        const bw = sw - 4.4;
        const bh = sh - 4.4;
        const g = ctx.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
        g.addColorStop(0, `rgb(${Math.min(255, cr + 10)},${Math.min(255, cg + 7)},${Math.min(255, cb + 5)})`);
        g.addColorStop(1, `rgb(${Math.max(40, cr - 10)},${Math.max(20, cg - 7)},${Math.max(16, cb - 5)})`);
        ctx.fillStyle = g;
        ctx.fillRect(x0, y0, bw, bh);
        // Fine edge lime mortar highlight
        ctx.strokeStyle = 'rgba(222, 206, 190, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x0 + 0.6, y0 + 0.6, bw - 1.2, bh - 1.2);
      }
    }

    // Wrap-safe terracotta mineral grit & foot-trodden dust
    for (let i = 0; i < 2800; i++) {
      const px = hash2d(i, 2, 31) * s;
      const py = hash2d(i, 5, 47) * s;
      const rx = 1.4 + hash2d(i, 7, 61) * 4.5;
      const ry = 1.1 + hash2d(i, 9, 73) * 3.4;
      const ang = hash2d(i, 4, 83) * Math.PI;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(232, 220, 205, 0.10)' : 'rgba(72, 30, 22, 0.13)';
      for (const ox of [-s, 0, s]) {
        if (px + ox < -12 || px + ox > s + 12) continue;
        for (const oy of [-s, 0, s]) {
          if (py + oy < -12 || py + oy > s + 12) continue;
          ctx.beginPath();
          ctx.ellipse(px + ox, py + oy, rx, ry, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Authentic Boudhanath monsoon lime whitewash drip haze (wrap-safe)
    for (let i = 0; i < 26; i++) {
      const sx = hash2d(i, 1, 97) * s;
      const sy = hash2d(i, 2, 103) * s;
      const len = 26 + hash2d(i, 3, 113) * 64;
      const ang = (hash2d(i, 4, 127) - 0.5) * 0.48;
      const h = 5 + hash2d(i, 6, 139) * 6;
      for (const ox of [-s, 0, s]) {
        for (const oy of [-s, 0, s]) {
          if (sx + ox < -len || sx + ox > s + len || sy + oy < -len || sy + oy > s + len) continue;
          ctx.save();
          ctx.translate(sx + ox, sy + oy);
          ctx.rotate(ang);
          const wg = ctx.createLinearGradient(0, 0, len, 0);
          wg.addColorStop(0.0, 'rgba(242, 238, 228, 0.30)');
          wg.addColorStop(0.5, 'rgba(236, 232, 220, 0.14)');
          wg.addColorStop(1.0, 'rgba(236, 232, 220, 0.0)');
          ctx.fillStyle = wg;
          ctx.fillRect(0, -h * 0.5, len, h);
          ctx.restore();
        }
      }
    }
    return buildTex(c, true, 1, 1);
  });

  const mandalaTerraceNormal = getCachedTexture('stupa-mandala-terrace-normal-v2', () =>
    buildTex(heightCanvasToNormal(mandalaTerraceHeight, 1.55), false, 1, 1),
  );
  const mandalaTerraceRough = getCachedTexture('stupa-mandala-terrace-rough-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#c4c4c4';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const px = hash2d(i, 3, 21) * s;
      const py = hash2d(i, 7, 37) * s;
      const v = Math.round(176 + hash2d(i, 5, 53) * 52);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(px, py, 6, 4);
    }
    return buildTex(c, false, 1, 1);
  });

  // 7. Ancient Mossy Carved Volcanic Stone (Chaityas, Swayambhu 365 stairs, Hilltop Parapets)
  const mossyStoneAlbedo = getCachedTexture('stupa-mossy-stone-albedo', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#5c5b57';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      const px = hash2d(i, 2, 17) * s;
      const py = hash2d(i, 5, 31) * s;
      const v = Math.round(74 + hash2d(i, 8, 43) * 44);
      ctx.fillStyle = `rgba(${v},${v},${v - 4},0.35)`;
      ctx.fillRect(px, py, 6, 4);
    }
    // Mossy lichen patches + subtle Sindoor ritual flecks
    for (let i = 0; i < 42; i++) {
      const mx = hash2d(i, 1, 73) * s;
      const my = hash2d(i, 4, 89) * s;
      const r = 10 + hash2d(i, 9, 97) * 26;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, r);
      mg.addColorStop(0, i % 7 === 0 ? 'rgba(186, 42, 26, 0.24)' : 'rgba(66, 92, 46, 0.42)');
      mg.addColorStop(1, 'rgba(66, 92, 46, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 3, 3);
  });

  // 8. Red Dachi Appa Brick (tapered polished clay bricks + fine recessed lime-surkhi mortar)
  const brickAlbedo = getCachedTexture('stupa-dachi-brick-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#22120e';
    ctx.fillRect(0, 0, s, s);
    const rows = 16;
    const cols = 6;
    const bh = s / rows;
    const bw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const n = hash2d(col, r, 17);
        const n2 = hash2d(col, r, 53);
        const red = Math.round(118 + n * 36 + (n2 - 0.5) * 14);
        const grn = Math.round(34 + n * 16);
        const blu = Math.round(24 + n * 11);
        const bx = col * bw + stagger + 1.5;
        const by = r * bh + 1.5;
        const w = bw - 3.0;
        const h = bh - 3.0;
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(bx, by, w, h);
        // Subtle kiln-fired highlight along upper bevel & kiln soot edge
        ctx.fillStyle = 'rgba(255, 196, 160, 0.08)';
        ctx.fillRect(bx + 1, by + 1, w - 2, 2.5);
        ctx.fillStyle = 'rgba(20, 6, 4, 0.16)';
        ctx.fillRect(bx + 1, by + h - 2.5, w - 2, 2.0);
      }
    }
    return buildTex(c, true, 1, 1);
  });
  const dachiBrickHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#282828';
    ctx.fillRect(0, 0, s, s);
    const rows = 16;
    const cols = 6;
    const bh = s / rows;
    const bw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const hv = Math.round(186 + hash2d(col, r, 17) * 44);
        ctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        ctx.fillRect(col * bw + stagger + 1.8, r * bh + 1.8, bw - 3.6, bh - 3.6);
      }
    }
    return c;
  })();
  const brickNormal = getCachedTexture('stupa-dachi-brick-normal-v2', () =>
    buildTex(heightCanvasToNormal(dachiBrickHeight, 2.35), false, 1, 1),
  );
  const brickRough = getCachedTexture('stupa-dachi-brick-rough-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#b8b8b8';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      const v = Math.round(168 + hash2d(i, 3, 91) * 52);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hash2d(i, 1, 97) * s, hash2d(i, 2, 101) * s, 6, 3);
    }
    return buildTex(c, false, 1, 1);
  });

  // 8b. Overlapping Scalloped Jhingati Terracotta Clay Roof Tiles (Albedo + Normal + Roughness)
  const jhingatiAlbedo = getCachedTexture('stupa-jhingati-tile-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#3c1b15';
    ctx.fillRect(0, 0, s, s);
    const rows = 16;
    const cols = 14;
    const th = s / rows;
    const tw = s / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * th;
      const stagger = (r % 2) * (tw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + stagger;
        const n = hash2d(col, r, 151);
        const n2 = hash2d(col, r, 211);
        const red = Math.round(98 + n * 38);
        const grn = Math.round(44 + n * 18);
        const blu = Math.round(32 + n * 13);
        const tileGrad = ctx.createLinearGradient(x, y, x + tw, y);
        tileGrad.addColorStop(0.0, `rgb(${Math.round(red * 0.72)}, ${Math.round(grn * 0.72)}, ${Math.round(blu * 0.72)})`);
        tileGrad.addColorStop(0.45, `rgb(${red}, ${grn}, ${blu})`);
        tileGrad.addColorStop(0.85, `rgb(${Math.round(red * 0.85)}, ${Math.round(grn * 0.85)}, ${Math.round(blu * 0.85)})`);
        tileGrad.addColorStop(1.0, `rgb(${Math.round(red * 0.58)}, ${Math.round(grn * 0.58)}, ${Math.round(blu * 0.58)})`);
        ctx.fillStyle = tileGrad;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + 1);
        ctx.lineTo(x + tw - 1, y + 1);
        ctx.lineTo(x + tw - 1, y + th - 4);
        ctx.quadraticCurveTo(x + tw * 0.5, y + th + 3, x + 1, y + th - 4);
        ctx.closePath();
        ctx.fill();
        if (n2 > 0.76) {
          ctx.fillStyle = 'rgba(54, 72, 34, 0.24)';
          ctx.fillRect(x + 3, y + th * 0.55, tw * 0.45, th * 0.35);
        }
      }
    }
    return buildTex(c, true, 3, 2);
  });
  const jhingatiHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#323232';
    ctx.fillRect(0, 0, s, s);
    const rows = 16;
    const cols = 14;
    const th = s / rows;
    const tw = s / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * th;
      const stagger = (r % 2) * (tw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + stagger;
        const g = ctx.createLinearGradient(x, y, x + tw, y);
        g.addColorStop(0.0, '#6a6a6a');
        g.addColorStop(0.5, '#dcdcdc');
        g.addColorStop(1.0, '#5a5a5a');
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);
        ctx.fillStyle = 'rgba(20,20,20,0.5)';
        ctx.fillRect(x, y + th - 2.5, tw, 2.5);
      }
    }
    return c;
  })();
  const jhingatiNormal = getCachedTexture('stupa-jhingati-tile-normal-v2', () =>
    buildTex(heightCanvasToNormal(jhingatiHeight, 2.4), false, 3, 2),
  );

  // 9. Tibetan Monastery Vermilion Lacquered Wood (smooth hand-rubbed cinnabar lacquer with organic curved grain)
  const tibetanWoodTex = getCachedTexture('stupa-tibetan-vermilion-wood-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const baseG = ctx.createLinearGradient(0, 0, s, s);
    baseG.addColorStop(0.0, '#781b15');
    baseG.addColorStop(0.5, '#862018');
    baseG.addColorStop(1.0, '#6c1611');
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, s, s);

    // Subtle soft curved wood undertones (no harsh horizontal zebra striping)
    for (let i = 0; i < 480; i++) {
      const fx = hash2d(i, 1, 19) * s;
      const fy = hash2d(i, 2, 37) * s;
      const len = 24 + hash2d(i, 3, 53) * 68;
      const bend = (hash2d(i, 4, 71) - 0.5) * 9;
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(42, 8, 6, 0.16)' : 'rgba(156, 46, 32, 0.14)';
      ctx.lineWidth = 1.0 + hash2d(i, 5, 83) * 1.4;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + len * 0.5, fy + bend, fx + len, fy + bend * 0.4);
      ctx.stroke();
    }
    // Delicate warm lacquer patina clouds
    for (let i = 0; i < 42; i++) {
      const px = hash2d(i, 6, 97) * s;
      const py = hash2d(i, 7, 109) * s;
      const rad = 18 + hash2d(i, 8, 127) * 42;
      const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(165, 42, 28, 0.08)' : 'rgba(38, 6, 5, 0.10)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 1, 1);
  });

  // 9b. Carved Tibetan Gold-and-Crimson Entablature Frieze Wood (used specifically on frieze trim bands)
  const tibetanFriezeTex = getCachedTexture('stupa-tibetan-frieze-wood-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#681510';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#d49b28';
    ctx.fillRect(0, 0, s, 42);
    ctx.fillRect(0, s - 42, s, 42);
    ctx.fillStyle = '#420d09';
    for (let x = 16; x < s; x += 48) {
      ctx.fillRect(x, 10, 28, 22);
      ctx.fillRect(x, s - 32, 28, 22);
      // Decorative lotus/endless-knot motif along mid-band
      ctx.strokeStyle = '#dfaa38';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, s * 0.5 - 38, 28, 76);
      ctx.fillStyle = '#dfaa38';
      ctx.beginPath();
      ctx.arc(x + 16, s * 0.5, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#420d09';
    }
    return buildTex(c, true, 1, 1);
  });

  // 10. Detailed Silk Thangka Scroll Painting Texture (512x1024 Brocade + Mandala Shakyamuni)
  const thangkaTex = getCachedTexture('stupa-thangka-silk-art-v2', () => {
    const w = 512;
    const h = 1024;
    const [c, ctx] = makeCanvas(w, h);

    // 1. Royal Indigo Silk-Brocade Matting with woven damask lotus medallions
    const silkBg = ctx.createLinearGradient(0, 0, w, h);
    silkBg.addColorStop(0, '#13285c');
    silkBg.addColorStop(0.5, '#193576');
    silkBg.addColorStop(1, '#0e1f49');
    ctx.fillStyle = silkBg;
    ctx.fillRect(0, 0, w, h);

    // Fine silk weave crosshatch
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);

    // Subtle gold-thread damask medallions across outer silk border
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.22)';
    ctx.lineWidth = 1.6;
    for (let gy = 26; gy < h; gy += 52) {
      for (let gx = 26; gx < w; gx += 52) {
        ctx.beginPath();
        ctx.arc(gx, gy, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gx, gy, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Outer gilt piping & dual crimson/gold rainbow inner framing ("gong-sa")
    ctx.strokeStyle = '#d99a26';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    // Lower Sacred Crimson-Gold Brocade Door Apron ("Thangka Go-Chag")
    ctx.fillStyle = '#8b1616';
    ctx.fillRect(104, 836, 304, 154);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 5;
    ctx.strokeRect(104, 836, 304, 154);
    // Gold dragon/floral filigree motif inside apron
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 2.5;
    for (let ax = 148; ax <= 364; ax += 54) {
      ctx.beginPath();
      ctx.arc(ax, 913, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ax, 913, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rainbow silk frame borders around central painted cotton canvas
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(46, 74, 420, 738);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(58, 86, 396, 714);
    ctx.fillStyle = '#140c08';
    ctx.fillRect(66, 94, 380, 698);

    // 2. Central Painted Himalayan Sanctuary Landscape
    const fx = 70;
    const fy = 98;
    const fw = 372;
    const fh = 690;
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    const skyGrad = ctx.createLinearGradient(0, fy, 0, fy + fh);
    skyGrad.addColorStop(0.0, '#092252');
    skyGrad.addColorStop(0.45, '#124e78');
    skyGrad.addColorStop(0.70, '#1e6b6b');
    skyGrad.addColorStop(1.0, '#144230');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(fx, fy, fw, fh);

    // Sun & Crescent Moon upper auspicious orbs + scrolling clouds
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(fx + 54, fy + 58, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(fx + fw - 54, fy + 58, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c2c60';
    ctx.beginPath();
    ctx.arc(fx + fw - 48, fy + 54, 13, 0, Math.PI * 2);
    ctx.fill();

    // Auspicious Tibetan swirl clouds
    const drawCloud = (cx: number, cy: number, dir: number) => {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.84)';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.arc(cx + dir * 20, cy + 4, 14, 0, Math.PI * 2);
      ctx.arc(cx - dir * 18, cy + 6, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    drawCloud(fx + 96, fy + 105, 1);
    drawCloud(fx + fw - 96, fy + 115, -1);

    // Snow-capped Himalayan Mountain Range across lower-mid backdrop
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.moveTo(fx, fy + 520);
    ctx.lineTo(fx + 74, fy + 405);
    ctx.lineTo(fx + 148, fy + 468);
    ctx.lineTo(fx + 228, fy + 382);
    ctx.lineTo(fx + 306, fy + 455);
    ctx.lineTo(fx + fw, fy + 392);
    ctx.lineTo(fx + fw, fy + fh);
    ctx.lineTo(fx, fy + fh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    for (const [px, py] of [
      [fx + 74, fy + 405],
      [fx + 228, fy + 382],
      [fx + fw - 10, fy + 396],
    ]) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 28, py + 44);
      ctx.lineTo(px, py + 34);
      ctx.lineTo(px + 26, py + 46);
      ctx.closePath();
      ctx.fill();
    }

    // Lush alpine terrace + emerald lotus pond floor
    const groundGrad = ctx.createLinearGradient(0, fy + 475, 0, fy + fh);
    groundGrad.addColorStop(0, '#1e5e46');
    groundGrad.addColorStop(0.6, '#134031');
    groundGrad.addColorStop(1, '#0c2920');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(fx, fy + 485, fw, fh - 485);

    // 3. Geometric Sacred Mandala Nimbus & Radiating Rays behind Deity
    const cx = w * 0.5;
    const bodyCy = fy + 322;

    // Outer gold concentric mandala halo
    const auraGrad = ctx.createRadialGradient(cx, bodyCy, 20, cx, bodyCy, 165);
    auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    auraGrad.addColorStop(0.55, 'rgba(234, 179, 8, 0.55)');
    auraGrad.addColorStop(1, 'rgba(234, 179, 8, 0.0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, bodyCy, 165, 0, Math.PI * 2);
    ctx.fill();

    // 24 Delicate gold sun-rays
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 24; r++) {
      const a = (r / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 68, bodyCy + Math.sin(a) * 68);
      ctx.lineTo(cx + Math.cos(a) * 144, bodyCy + Math.sin(a) * 144);
      ctx.stroke();
    }

    // Body Prabhamandala Arch (Crimson + Gold rim)
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, bodyCy + 16, 114, 148, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner Emerald/Turquoise Head Nimbus
    ctx.fillStyle = '#0f766e';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, bodyCy - 74, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Multi-Petal Pink-and-Gold Lotus Throne
    const lotusY = bodyCy + 154;
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(cx, lotusY + 26, 108, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let p = -5; p <= 5; p++) {
      const px = cx + p * 18;
      const py = lotusY + Math.abs(p) * 2.2;
      ctx.fillStyle = Math.abs(p) % 2 === 0 ? '#e11d48' : '#fb7185';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(px, py, 16, 30, p * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Gold lotus seat cushion
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, lotusY - 12, 84, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 5. Shakyamuni Buddha Seated Figure (Crossed legs, Sanghati Crimson-Gold Robe, Ushnisha)
    // Crossed Vajra legs & robe fold
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, lotusY - 26, 76, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Torso & draped golden sanghati sash
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(cx - 42, lotusY - 24);
    ctx.quadraticCurveTo(cx - 46, bodyCy - 20, cx - 26, bodyCy - 38);
    ctx.lineTo(cx + 26, bodyCy - 38);
    ctx.quadraticCurveTo(cx + 46, bodyCy - 20, cx + 42, lotusY - 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(cx - 32, bodyCy - 36);
    ctx.lineTo(cx + 38, lotusY - 30);
    ctx.lineTo(cx - 38, lotusY - 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dhyana hands & Lapis Patra Alms Bowl
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(cx, lotusY - 40, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e40af';
    ctx.beginPath();
    ctx.arc(cx, lotusY - 50, 15, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.stroke();

    // Head, Elongated Ears, Blue Hair Crown & Ushnisha
    const headY = bodyCy - 72;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(cx - 30, headY + 6, 6, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, headY + 6, 6, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.ellipse(cx, headY, 27, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(cx, headY - 12, 26, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, headY - 38, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, headY - 50, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Delicate facial features
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    for (const ex of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(cx + ex, headY - 3, 5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, headY - 11, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // 6. Flanking Offering Stupas / Altar Bowls along bottom meadow
    for (const sx of [-104, 104]) {
      const oy = fy + 592;
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.moveTo(cx + sx - 26, oy + 40);
      ctx.lineTo(cx + sx + 26, oy + 40);
      ctx.lineTo(cx + sx + 18, oy + 18);
      ctx.lineTo(cx + sx - 18, oy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx + sx, oy + 6, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(cx + sx - 8, oy - 10);
      ctx.lineTo(cx + sx + 8, oy - 10);
      ctx.lineTo(cx + sx, oy - 36);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    return buildTex(c, true, 1, 1, true);
  });

  // 11. Heritage Plaque
  const makePlaqueTex = (
    key: string,
    title: string,
    subtitle: string,
    detail: string,
    mantra: string,
  ) =>
    getCachedTexture(key, () => {
      const [c, ctx] = makeCanvas(1024, 512);
      ctx.fillStyle = '#1b1410';
      ctx.fillRect(0, 0, 1024, 512);
      ctx.strokeStyle = '#d4a23a';
      ctx.lineWidth = 14;
      ctx.strokeRect(20, 20, 984, 472);
      ctx.strokeStyle = '#9c6e18';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, 952, 440);

      ctx.fillStyle = '#f3c95b';
      ctx.font = 'bold 46px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 512, 145);

      ctx.fillStyle = '#f7e6bd';
      ctx.font = '600 31px Georgia, serif';
      ctx.fillText(subtitle, 512, 224);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '25px sans-serif';
      ctx.fillText(detail, 512, 306);

      ctx.fillStyle = '#e5b84b';
      ctx.font = 'italic 24px Georgia, serif';
      ctx.fillText(mantra, 512, 392);
      return buildTex(c, true, 1, 1, true);
    });

  const boudhaPlaqueTex = makePlaqueTex(
    'boudha-unesco-plaque',
    'BOUDHANATH STUPA',
    'Kathmandu, Nepal · UNESCO World Heritage',
    'Three-Tier Mandala Plinth · 108 Prayer Wheels · Walking Tibetan Gompa',
    'ॐ मणि पद्मे हूँ · Kora Dwar Entrance',
  );

  // 12. Warm Polished-Gold Gautam Buddha Face UV Texture (512x512 matching front-projected head UVs)
  const buddhaFaceTex = getCachedTexture('stupa-buddha-face-uv-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    // Rich warm Nepalese fire-gilded gold skin gradient (seamless with polished gold neck/torso)
    const skinGrad = ctx.createRadialGradient(256, 250, 36, 256, 258, 244);
    skinGrad.addColorStop(0.0, '#f3ca55');
    skinGrad.addColorStop(0.50, '#dca52d');
    skinGrad.addColorStop(0.84, '#be851e');
    skinGrad.addColorStop(1.0, '#9d6a14');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, s, s);

    // Sculptural orbital, cheekbone & nose-side shading for crisp anatomical depth
    for (const sx of [-1, 1]) {
      const eyeSocket = ctx.createRadialGradient(256 + sx * 68, 246, 8, 256 + sx * 68, 248, 52);
      eyeSocket.addColorStop(0, 'rgba(112, 68, 12, 0.34)');
      eyeSocket.addColorStop(1, 'rgba(112, 68, 12, 0)');
      ctx.fillStyle = eyeSocket;
      ctx.beginPath();
      ctx.arc(256 + sx * 68, 248, 52, 0, Math.PI * 2);
      ctx.fill();

      const cheekHighlight = ctx.createRadialGradient(256 + sx * 92, 304, 4, 256 + sx * 92, 304, 46);
      cheekHighlight.addColorStop(0, 'rgba(255, 232, 132, 0.34)');
      cheekHighlight.addColorStop(1, 'rgba(255, 232, 132, 0)');
      ctx.fillStyle = cheekHighlight;
      ctx.beginPath();
      ctx.arc(256 + sx * 92, 304, 46, 0, Math.PI * 2);
      ctx.fill();

      // Subtle side-of-nose shadow
      ctx.fillStyle = 'rgba(118, 70, 12, 0.24)';
      ctx.beginPath();
      ctx.ellipse(256 + sx * 19, 278, 8, 34, sx * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    // Refined straight nose bridge highlight & crisp under-tip / nostril shadows
    const noseGlow = ctx.createLinearGradient(256, 224, 256, 316);
    noseGlow.addColorStop(0, 'rgba(255, 242, 178, 0.32)');
    noseGlow.addColorStop(1, 'rgba(255, 242, 178, 0.52)');
    ctx.fillStyle = noseGlow;
    ctx.beginPath();
    ctx.ellipse(256, 272, 10, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(98, 54, 8, 0.44)';
    ctx.beginPath();
    ctx.ellipse(256, 322, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(256 + sx * 20, 316, 8.5, 5, sx * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Auspicious Dark Blue-Black Swirling Urna Mark between brows (cy = 198)
    ctx.strokeStyle = '#0d1526';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(256, 198, 9.5, 0.15, Math.PI * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#0d1526';
    ctx.beginPath();
    ctx.arc(256, 198, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Symmetrical Gently Arched Eyebrows & Serene Half-Closed Meditative Eyes
    for (const sx of [-1, 1]) {
      // Crisp tapered eyebrow (cy ~ 226)
      ctx.strokeStyle = '#0e131e';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(256 + sx * 19, 234);
      ctx.quadraticCurveTo(256 + sx * 64, 211, 256 + sx * 116, 229);
      ctx.stroke();

      // Downward-gazing almond eye (ex = 256 ± 68, ey = 256)
      const ex = 256 + sx * 68;
      const ey = 256;

      // Clear ivory sclera crescent
      ctx.fillStyle = '#f8f3e6';
      ctx.beginPath();
      ctx.moveTo(ex - sx * 39, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 10, ex + sx * 37, ey + 2);
      ctx.quadraticCurveTo(ex, ey + 14, ex - sx * 39, ey + 2);
      ctx.closePath();
      ctx.fill();

      // Calm dark iris looking gently downward
      ctx.fillStyle = '#120f0d';
      ctx.beginPath();
      ctx.arc(ex, ey + 2.5, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(ex - 3, ey - 0.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Smooth golden drooping upper eyelid hood covering top half of eye
      ctx.fillStyle = '#dca52d';
      ctx.beginPath();
      ctx.moveTo(ex - sx * 42, ey + 1);
      ctx.quadraticCurveTo(ex, ey - 20, ex + sx * 40, ey + 1);
      ctx.quadraticCurveTo(ex, ey - 5, ex - sx * 42, ey + 1);
      ctx.closePath();
      ctx.fill();

      // Upper eyelid crease shadow
      ctx.strokeStyle = 'rgba(104, 60, 10, 0.45)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - sx * 36, ey - 6);
      ctx.quadraticCurveTo(ex, ey - 19, ex + sx * 34, ey - 5);
      ctx.stroke();

      // Crisp dark upper lash line with calm downward-medial slope
      ctx.strokeStyle = '#0e121c';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(ex - sx * 41, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 6, ex + sx * 39, ey + 3);
      ctx.stroke();

      // Subtle fine lower lid line
      ctx.strokeStyle = 'rgba(84, 48, 10, 0.58)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ex - sx * 30, ey + 8);
      ctx.quadraticCurveTo(ex, ey + 15, ex + sx * 28, ey + 7);
      ctx.stroke();
    }

    // Small Muted-Red Bow Lips with Soft Closed Serene Smile (cy = 358)
    const mouthY = 358;
    ctx.fillStyle = '#a82a24';
    ctx.beginPath();
    ctx.moveTo(216, mouthY + 1);
    ctx.quadraticCurveTo(237, mouthY - 12, 256, mouthY - 6);
    ctx.quadraticCurveTo(275, mouthY - 12, 296, mouthY + 1);
    ctx.quadraticCurveTo(256, mouthY + 4, 216, mouthY + 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#bd3b32';
    ctx.beginPath();
    ctx.moveTo(219, mouthY + 2);
    ctx.quadraticCurveTo(256, mouthY + 21, 293, mouthY + 2);
    ctx.quadraticCurveTo(256, mouthY + 5, 219, mouthY + 2);
    ctx.closePath();
    ctx.fill();

    // Gentle upward-curved closed smile parting line & soft corner dimples
    ctx.strokeStyle = '#601410';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(214, mouthY);
    ctx.quadraticCurveTo(256, mouthY + 6, 298, mouthY);
    ctx.stroke();

    // Subtle chin dimple shadow underneath lips
    ctx.fillStyle = 'rgba(105, 62, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(256, 384, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    return buildTex(c, true, 1, 1, true);
  });

  // 13. Chased Tibetan Darker-Gold Engraved Scroll Trim Texture (robe edges & cuffs)
  const buddhaBrocadeTex = getCachedTexture('stupa-buddha-brocade-trim-v2', () => {
    const w = 512;
    const h = 128;
    const [c, ctx] = makeCanvas(w, h);
    ctx.fillStyle = '#996a18';
    ctx.fillRect(0, 0, w, h);
    // Double slightly brighter gilt edge lines framing darker chased scroll band
    ctx.fillStyle = '#e8bd4b';
    ctx.fillRect(0, 4, w, 12);
    ctx.fillRect(0, h - 16, w, 12);
    ctx.fillStyle = '#5c3c09';
    ctx.fillRect(0, 18, w, 5);
    ctx.fillRect(0, h - 23, w, 5);

    // Repeating chased Tibetan scroll-vine motif
    ctx.strokeStyle = '#dfb140';
    ctx.lineWidth = 4.5;
    for (let x = 24; x < w; x += 48) {
      ctx.beginPath();
      ctx.arc(x, h * 0.5, 20, 0.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#ebd06b';
      ctx.beginPath();
      ctx.arc(x, h * 0.5, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 4, 1);
  });

  // 14. Fine Hand-Hammered Tibetan Singing Bowl Bronze (dense circular peens, zero stretched ovals!)
  const hammeredBronzeHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    // Subtle concentric hand-lathed brush grooves along U
    for (let y = 0; y < s; y += 3) {
      const v = Math.round(124 + (hash2d(1, y, 71) - 0.5) * 14);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, s, 2);
    }
    // 3,200 tiny isotropic hammered peen indentations (pre-compressed horizontally by 0.55 to compensate 2:1 lathe UV circumference)
    for (let i = 0; i < 3200; i++) {
      const px = hash2d(i, 2, 11) * s;
      const py = hash2d(i, 5, 23) * s;
      const rx = 2.0 + hash2d(i, 7, 37) * 2.2;
      const ry = rx * 1.75;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, ry);
      grad.addColorStop(0, 'rgba(72,72,72,0.42)');
      grad.addColorStop(0.75, 'rgba(155,155,155,0.22)');
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  })();
  const hammeredBronzeNormal = getCachedTexture('stupa-hammered-bowl-normal-v2', () =>
    buildTex(heightCanvasToNormal(hammeredBronzeHeight, 1.35), false, 3, 1.5),
  );
  const hammeredBronzeAlbedo = getCachedTexture('stupa-hammered-bowl-albedo-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#c89228');
    g.addColorStop(0.5, '#e6b84c');
    g.addColorStop(1, '#b67d1b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    // Warm subtle patina & spinning sheen bands
    for (let y = 0; y < s; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255, 240, 180, 0.08)' : 'rgba(92, 54, 10, 0.08)';
      ctx.fillRect(0, y, s, 3);
    }
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,165,0.09)' : 'rgba(85,48,8,0.09)';
      ctx.beginPath();
      ctx.arc(hash2d(i, 3, 91) * s, hash2d(i, 9, 97) * s, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 3, 1.5);
  });

  // 15. Engraved Nepalese Brass Prayer Wheel Drum Texture (Om Mani Padme Hum glyphs + beaded borders)
  const engravedManiTex = getCachedTexture('stupa-engraved-mani-brass-v3', () => {
    const w = 512;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0.0, '#b07b1d');
    bg.addColorStop(0.28, '#ecc04e');
    bg.addColorStop(0.62, '#fae07e');
    bg.addColorStop(1.0, '#ad7819');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Top & bottom cinnabar-lacquered recesses framed by raised gold pearl moldings
    for (const cy of [18, h - 18]) {
      ctx.fillStyle = '#6f1812';
      ctx.fillRect(0, cy - 11, w, 22);
      ctx.fillStyle = '#fae078';
      for (let x = 8; x < w; x += 16) {
        ctx.beginPath();
        ctx.arc(x, cy - 13, 3.5, 0, Math.PI * 2);
        ctx.arc(x, cy + 13, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center warm burnished bronze recessed frieze holding embossed Tibetan mantra glyphs
    const friezeGrad = ctx.createLinearGradient(0, 48, 0, h - 48);
    friezeGrad.addColorStop(0.0, '#5a320b');
    friezeGrad.addColorStop(0.5, '#7c4814');
    friezeGrad.addColorStop(1.0, '#552e0a');
    ctx.fillStyle = friezeGrad;
    ctx.fillRect(0, 48, w, h - 96);
    ctx.fillStyle = '#b47a1f';
    ctx.fillRect(0, 43, w, 6);
    ctx.fillRect(0, h - 49, w, 6);

    // Six ornate mantra glyph cartouches around circumference
    const glyphs = ['ॐ', 'म', 'णि', 'प', 'द्मे', 'हूँ'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const bayW = w / 6;
    for (let i = 0; i < 6; i++) {
      const gx = (i + 0.5) * bayW;
      // Cartouche filigree arch
      ctx.strokeStyle = '#e5b33e';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(i * bayW + 6, 56, bayW - 12, h - 112);

      // Raised gold mantra calligraphy with relief shadow
      ctx.font = 'bold 64px Georgia, serif';
      ctx.fillStyle = '#2d1604';
      ctx.fillText(glyphs[i], gx + 2, h * 0.5 + 3);
      ctx.fillStyle = '#fde27c';
      ctx.fillText(glyphs[i], gx, h * 0.5);

      // Tiny corner lotus studs
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.fillStyle = '#f5cf63';
          ctx.beginPath();
          ctx.arc(gx + sx * (bayW * 0.5 - 12), h * 0.5 + sy * 54, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    return buildTex(c, true, 1, 1, true);
  });

  // 16. Woven Silk Damask Normal & Crimson Brocade Cushion/Pad Albedo
  const silkWeaveHeight = (() => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? '#9c9c9c' : '#6a6a6a';
      ctx.fillRect(0, y, s, 2);
    }
    for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(175,175,175,0.45)' : 'rgba(90,90,90,0.45)';
      ctx.fillRect(x, 0, 2, s);
    }
    return c;
  })();
  const silkWeaveNormal = getCachedTexture('stupa-silk-weave-normal-v2', () =>
    buildTex(heightCanvasToNormal(silkWeaveHeight, 0.9), false, 4, 4),
  );

  const crimsonBrocadeAlbedo = getCachedTexture('stupa-crimson-brocade-v2', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const bg = ctx.createRadialGradient(s * 0.5, s * 0.5, 40, s * 0.5, s * 0.5, s * 0.7);
    bg.addColorStop(0, '#9b1c1f');
    bg.addColorStop(1, '#5d0f12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Repeating Tibetan gold-thread lotus medallion brocade pattern
    const step = 128;
    for (let gy = step * 0.5; gy < s; gy += step) {
      for (let gx = step * 0.5; gx < s; gx += step) {
        ctx.strokeStyle = 'rgba(232, 184, 64, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(gx, gy, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gx, gy, 22, 0, Math.PI * 2);
        ctx.stroke();
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2;
          ctx.fillStyle = 'rgba(245, 204, 88, 0.28)';
          ctx.beginPath();
          ctx.ellipse(gx + Math.cos(a) * 30, gy + Math.sin(a) * 30, 8, 4, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(250, 214, 106, 0.52)';
        ctx.beginPath();
        ctx.arc(gx, gy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Fine silk threads
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let y = 0; y < s; y += 4) ctx.fillRect(0, y, s, 1);
    return buildTex(c, true, 2, 2);
  });

  // 17. Five-Color Tibetan Pleated Silk Temple Banner (Ashtamangala Damask, Double Gold Piping & Ornate Brocade Yoke)
  const pleatedBannerTex = getCachedTexture('stupa-pleated-banner-silk-v3', () => {
    const w = 512;
    const h = 1024;
    const [c, ctx] = makeCanvas(w, h);
    const colors = ['#1b3b8c', '#f6f1e4', '#8f181c', '#135e33', '#d97a08'];
    const bandW = w / 5;
    for (let i = 0; i < 5; i++) {
      const x = i * bandW;
      ctx.fillStyle = colors[i];
      ctx.fillRect(x, 0, bandW + 1, h);

      // Subtle silk sheen gradient + woven twill shading across each strip
      const g = ctx.createLinearGradient(x, 0, x + bandW, 0);
      g.addColorStop(0.0, 'rgba(0,0,0,0.24)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.14)');
      g.addColorStop(0.68, 'rgba(0,0,0,0.05)');
      g.addColorStop(1.0, 'rgba(0,0,0,0.26)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, bandW, h);

      // Fine silk weft micro-striations
      ctx.fillStyle = i === 1 ? 'rgba(90,72,45,0.06)' : 'rgba(255,244,210,0.05)';
      for (let sy = 4; sy < h; sy += 6) {
        ctx.fillRect(x, sy, bandW, 1);
      }

      // Rich Ashtamangala lotus & endless-knot damask medallions down every silk stripe
      const strokeGold = i === 1 ? 'rgba(176, 128, 36, 0.34)' : 'rgba(255, 236, 175, 0.28)';
      const strokeInner = i === 1 ? 'rgba(138, 32, 32, 0.24)' : 'rgba(255, 224, 140, 0.18)';
      const cx = x + bandW * 0.5;
      for (let cy = 128; cy < h - 110; cy += 108) {
        // Outer 8-petal lotus ring
        ctx.strokeStyle = strokeGold;
        ctx.lineWidth = 1.6;
        for (let p = 0; p < 8; p++) {
          const pa = (p / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            cx + Math.cos(pa) * 15,
            cy + Math.sin(pa) * 15,
            7,
            4,
            pa,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        // Central diamond endless-knot motif
        ctx.strokeStyle = strokeInner;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11);
        ctx.lineTo(cx + 11, cy);
        ctx.lineTo(cx, cy + 11);
        ctx.lineTo(cx - 11, cy);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.stroke();

        // Connecting cloud-scroll filigree between medallions
        ctx.strokeStyle = strokeGold;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 8, cy + 54, 6, 0, Math.PI);
        ctx.arc(cx + 8, cy + 54, 6, Math.PI, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp double-line metallic gold brocade piping between stripes
      ctx.fillStyle = '#e8bd54';
      ctx.fillRect(x, 0, 3.5, h);
      ctx.fillStyle = '#8a5a12';
      ctx.fillRect(x + 3.5, 0, 1.5, h);
    }
    // Rightmost border gold piping
    ctx.fillStyle = '#e8bd54';
    ctx.fillRect(w - 4, 0, 4, h);

    // Ornate Top Crimson-and-Gold Tibetan Brocade Header Yoke
    ctx.fillStyle = '#6e1417';
    ctx.fillRect(0, 0, w, 74);
    ctx.fillStyle = '#e8bd54';
    ctx.fillRect(0, 66, w, 8);
    ctx.fillRect(0, 0, w, 6);
    for (let x = 26; x < w; x += 52) {
      ctx.strokeStyle = '#f2cc6c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, 34, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(x, 34, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Elaborate Lower Gold-Embroidered Brocade Border & Lotus Key Fret
    ctx.fillStyle = '#6e1417';
    ctx.fillRect(0, h - 92, w, 92);
    ctx.fillStyle = '#e8bd54';
    ctx.fillRect(0, h - 98, w, 7);
    ctx.fillRect(0, h - 14, w, 5);
    for (let x = 24; x < w; x += 48) {
      ctx.strokeStyle = '#f2cc6c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, h - 52, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f5d278';
      ctx.beginPath();
      ctx.arc(x, h - 52, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 1, 1, true);
  });

  // 18. Handmade Nepali Lokta Rice-Paper Lantern Panel Texture
  const ricePaperTex = getCachedTexture('stupa-lokta-rice-paper-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    const rg = ctx.createRadialGradient(s * 0.5, s * 0.56, 12, s * 0.5, s * 0.5, s * 0.65);
    rg.addColorStop(0.0, '#fff7dc');
    rg.addColorStop(0.45, '#fde2a4');
    rg.addColorStop(0.82, '#e8a852');
    rg.addColorStop(1.0, '#b56e28');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, s, s);
    // Delicate natural mulberry paper filaments
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 260; i++) {
      const fx = hash2d(i, 1, 31) * s;
      const fy = hash2d(i, 2, 47) * s;
      const ang = hash2d(i, 3, 61) * Math.PI * 2;
      const len = 8 + hash2d(i, 4, 73) * 18;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,250,235,0.32)' : 'rgba(130,78,26,0.20)';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(
        fx + Math.cos(ang + 0.3) * len * 0.5,
        fy + Math.sin(ang + 0.3) * len * 0.5,
        fx + Math.cos(ang) * len,
        fy + Math.sin(ang) * len,
      );
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1, true);
  });

  // 19. Realistic Multi-Layer Fire Textures (Inner Core + Feathered Flame Tongue + Atmospheric Glow + Smoke)
  const flameCoreTex = getCachedTexture('stupa-flame-core-tex-v2', () => {
    const w = 128;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    ctx.clearRect(0, 0, w, h);
    const fg = ctx.createRadialGradient(w * 0.5, h * 0.64, 4, w * 0.5, h * 0.54, h * 0.44);
    fg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    fg.addColorStop(0.32, 'rgba(254, 248, 210, 0.95)');
    fg.addColorStop(0.62, 'rgba(253, 210, 90, 0.65)');
    fg.addColorStop(0.84, 'rgba(130, 195, 255, 0.25)');
    fg.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.06);
    ctx.bezierCurveTo(w * 0.85, h * 0.48, w * 0.84, h * 0.90, w * 0.5, h * 0.95);
    ctx.bezierCurveTo(w * 0.16, h * 0.90, w * 0.15, h * 0.48, w * 0.5, h * 0.06);
    ctx.closePath();
    ctx.fill();
    // Subtle hot blue-violet combustion bowl at flame base
    const baseBlue = ctx.createRadialGradient(w * 0.5, h * 0.82, 2, w * 0.5, h * 0.82, 28);
    baseBlue.addColorStop(0, 'rgba(96, 165, 250, 0.9)');
    baseBlue.addColorStop(1, 'rgba(96, 165, 250, 0)');
    ctx.fillStyle = baseBlue;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.82, 28, 0, Math.PI * 2);
    ctx.fill();
    return buildTex(c, true, 1, 1, true);
  });

  const flameOuterTex = getCachedTexture('stupa-flame-outer-tex-v2', () => {
    const w = 128;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    ctx.clearRect(0, 0, w, h);
    const og = ctx.createLinearGradient(0, h * 0.95, 0, h * 0.04);
    og.addColorStop(0.0, 'rgba(255, 190, 60, 0.20)');
    og.addColorStop(0.22, 'rgba(255, 152, 28, 0.92)');
    og.addColorStop(0.55, 'rgba(249, 98, 18, 0.78)');
    og.addColorStop(0.82, 'rgba(210, 48, 12, 0.34)');
    og.addColorStop(1.0, 'rgba(160, 20, 4, 0.0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.moveTo(w * 0.50, h * 0.04);
    ctx.bezierCurveTo(w * 0.64, h * 0.24, w * 0.92, h * 0.52, w * 0.88, h * 0.82);
    ctx.bezierCurveTo(w * 0.82, h * 0.97, w * 0.18, h * 0.97, w * 0.12, h * 0.82);
    ctx.bezierCurveTo(w * 0.08, h * 0.52, w * 0.36, h * 0.24, w * 0.50, h * 0.04);
    ctx.closePath();
    ctx.fill();
    return buildTex(c, true, 1, 1, true);
  });

  const flameHaloTex = getCachedTexture('stupa-flame-halo-tex-v2', () => {
    const s = 128;
    const [c, ctx] = makeCanvas(s, s);
    ctx.clearRect(0, 0, s, s);
    const rg = ctx.createRadialGradient(s * 0.5, s * 0.5, 2, s * 0.5, s * 0.5, s * 0.48);
    rg.addColorStop(0.0, 'rgba(255, 224, 140, 0.85)');
    rg.addColorStop(0.28, 'rgba(255, 154, 44, 0.42)');
    rg.addColorStop(0.65, 'rgba(234, 88, 12, 0.12)');
    rg.addColorStop(1.0, 'rgba(234, 88, 12, 0.0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, s, s);
    return buildTex(c, true, 1, 1, true);
  });

  const incenseSmokeTex = getCachedTexture('stupa-incense-smoke-tex-v2', () => {
    const w = 128;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    ctx.clearRect(0, 0, w, h);
    const sg = ctx.createLinearGradient(0, h, 0, 0);
    sg.addColorStop(0.0, 'rgba(203, 213, 225, 0.0)');
    sg.addColorStop(0.14, 'rgba(218, 226, 236, 0.55)');
    sg.addColorStop(0.55, 'rgba(200, 212, 226, 0.36)');
    sg.addColorStop(1.0, 'rgba(180, 195, 210, 0.0)');
    ctx.strokeStyle = sg;
    ctx.lineCap = 'round';
    // Dual intertwined wisps
    for (let k = 0; k < 2; k++) {
      ctx.lineWidth = k === 0 ? 12 : 7;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.94);
      ctx.bezierCurveTo(
        w * (k === 0 ? 0.25 : 0.72),
        h * 0.68,
        w * (k === 0 ? 0.76 : 0.28),
        h * 0.36,
        w * (k === 0 ? 0.42 : 0.58),
        h * 0.06,
      );
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1, true);
  });

  // 20. Veined Tibetan Turquoise & Natural Oxblood Coral Bead Textures
  const turquoiseVeinedTex = getCachedTexture('stupa-turquoise-veined-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    const tg = ctx.createRadialGradient(s * 0.4, s * 0.35, 16, s * 0.5, s * 0.5, s * 0.7);
    tg.addColorStop(0, '#2dd4bf');
    tg.addColorStop(0.55, '#0d9488');
    tg.addColorStop(1, '#0f5c58');
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, s, s);
    // Natural mineral matrix veins
    ctx.strokeStyle = 'rgba(22, 28, 36, 0.46)';
    ctx.lineWidth = 2.0;
    for (let i = 0; i < 42; i++) {
      const vx = hash2d(i, 2, 17) * s;
      const vy = hash2d(i, 5, 29) * s;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.quadraticCurveTo(
        vx + (hash2d(i, 6, 41) - 0.5) * 44,
        vy + (hash2d(i, 7, 53) - 0.5) * 44,
        vx + (hash2d(i, 8, 67) - 0.5) * 64,
        vy + (hash2d(i, 9, 79) - 0.5) * 64,
      );
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1);
  });

  const coralNaturalTex = getCachedTexture('stupa-coral-natural-v2', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    const cg = ctx.createRadialGradient(s * 0.38, s * 0.35, 12, s * 0.5, s * 0.5, s * 0.7);
    cg.addColorStop(0, '#ef4444');
    cg.addColorStop(0.55, '#b91c1c');
    cg.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, s, s);
    // Subtle natural organic coral grain striations
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.14)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 36; i++) {
      const y = hash2d(i, 3, 19) * s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(s * 0.5, y + (hash2d(i, 4, 23) - 0.5) * 18, s, y);
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1);
  });

  // 21. Fine Oiled Himalayan Rosewood / Carved Teak Grain (eliminates coarse horizontal stripes)
  const rosewoodHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      const wave = Math.sin(y * 0.045) * 28 + Math.cos(y * 0.11) * 12;
      const ring = Math.sin((y + wave) * 0.18);
      const val = Math.round(126 + ring * 26 + (hash2d(1, y, 47) - 0.5) * 18);
      ctx.fillStyle = `rgb(${val},${val},${val})`;
      ctx.fillRect(0, y, s, 2);
    }
    for (let i = 0; i < 480; i++) {
      const px = hash2d(i, 1, 17) * s;
      const py = hash2d(i, 2, 31) * s;
      const len = 14 + hash2d(i, 3, 59) * 34;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(42,42,42,0.55)' : 'rgba(175,175,175,0.28)';
      ctx.lineWidth = 1.0 + hash2d(i, 4, 71) * 0.8;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + len * 0.5, py + (hash2d(i, 5, 83) - 0.5) * 3.0, px + len, py);
      ctx.stroke();
    }
    return c;
  })();
  const rosewoodAlbedo = getCachedTexture('stupa-rosewood-albedo-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const bg = ctx.createLinearGradient(0, 0, s, s);
    bg.addColorStop(0.0, '#4d2b18');
    bg.addColorStop(0.5, '#5b331d');
    bg.addColorStop(1.0, '#442514');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    for (let y = 0; y < s; y += 2) {
      const n = hash2d(3, y, 91) - 0.5;
      const cathedral = Math.sin(y * 0.052 + Math.sin(y * 0.017) * 3.0);
      const r = Math.round(74 + cathedral * 16 + n * 10);
      const g = Math.round(41 + cathedral * 10 + n * 6);
      const b = Math.round(23 + cathedral * 6 + n * 4);
      ctx.fillStyle = `rgba(${r},${g},${b},0.62)`;
      ctx.fillRect(0, y, s, 2);
    }
    // Delicate natural wood fiber streaks & satin pores (curved organic grain, never straight zebra lines)
    for (let i = 0; i < 650; i++) {
      const fx = hash2d(i, 1, 13) * s;
      const fy = hash2d(i, 2, 29) * s;
      const len = 18 + hash2d(i, 3, 41) * 56;
      const bend = (hash2d(i, 4, 53) - 0.5) * 6;
      ctx.strokeStyle =
        i % 4 === 0
          ? 'rgba(26, 13, 7, 0.42)'
          : i % 4 === 1
            ? 'rgba(128, 76, 42, 0.24)'
            : 'rgba(42, 21, 11, 0.26)';
      ctx.lineWidth = 0.8 + hash2d(i, 5, 67) * 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + len * 0.5, fy + bend, fx + len, fy + bend * 0.4);
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1);
  });
  const rosewoodNormal = getCachedTexture('stupa-rosewood-normal-v3', () =>
    buildTex(heightCanvasToNormal(rosewoodHeight, 0.85), false, 1, 1),
  );
  const rosewoodRough = getCachedTexture('stupa-rosewood-rough-v3', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#787878';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) {
      const v = Math.round(92 + hash2d(i, 6, 103) * 62);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hash2d(i, 1, 107) * s, hash2d(i, 2, 113) * s, 14, 1.6);
    }
    return buildTex(c, false, 1, 1);
  });

  // 22. Powdery Speckled Incense Ash Albedo & Micro-Relief Normal
  const incenseAshHeight = (() => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) {
      const px = hash2d(i, 1, 19) * s;
      const py = hash2d(i, 2, 37) * s;
      const r = 0.8 + hash2d(i, 3, 53) * 2.4;
      const v = Math.round(90 + hash2d(i, 4, 71) * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  })();
  const incenseAshAlbedo = getCachedTexture('stupa-incense-ash-albedo-v3', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    const ag = ctx.createRadialGradient(s * 0.5, s * 0.5, 16, s * 0.5, s * 0.5, s * 0.68);
    ag.addColorStop(0.0, '#d8d3ca');
    ag.addColorStop(0.65, '#c4beb4');
    ag.addColorStop(1.0, '#9e978d');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2400; i++) {
      const px = hash2d(i, 1, 23) * s;
      const py = hash2d(i, 2, 41) * s;
      const r = 0.6 + hash2d(i, 3, 61) * 1.9;
      const roll = hash2d(i, 4, 83);
      ctx.fillStyle =
        roll < 0.24
          ? 'rgba(54, 49, 44, 0.55)'
          : roll < 0.62
            ? 'rgba(242, 238, 230, 0.45)'
            : 'rgba(148, 142, 134, 0.35)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 1, 1);
  });
  const incenseAshNormal = getCachedTexture('stupa-incense-ash-normal-v3', () =>
    buildTex(heightCanvasToNormal(incenseAshHeight, 1.35), false, 1, 1),
  );

  // 23. Hand-Rolled Tibetan Masala Sandalwood Incense Stick Albedo
  const incenseStickAlbedo = getCachedTexture('stupa-incense-stick-albedo-v3', () => {
    const w = 128;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    ctx.fillStyle = '#6f3e21';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const px = hash2d(i, 1, 11) * w;
      const py = hash2d(i, 2, 29) * h;
      const r = 0.7 + hash2d(i, 3, 47) * 1.6;
      const roll = hash2d(i, 4, 67);
      ctx.fillStyle =
        roll < 0.32
          ? 'rgba(48, 22, 10, 0.52)'
          : roll < 0.70
            ? 'rgba(154, 96, 48, 0.44)'
            : 'rgba(196, 134, 72, 0.28)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return buildTex(c, true, 1, 3);
  });

  // 24. Rolled Thangka Silk Brocade Wrap Texture (Deep Indigo & Crimson Damask with Gold Medallions)
  const thangkaScrollBrocadeTex = getCachedTexture('stupa-thangka-scroll-brocade-v4', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#1d2d5c';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#6f181c';
    ctx.fillRect(0, 0, s, 44);
    ctx.fillRect(0, s - 44, s, 44);
    ctx.fillStyle = '#deb24a';
    ctx.fillRect(0, 42, s, 5);
    ctx.fillRect(0, s - 47, s, 5);
    for (let y = 78; y < s - 60; y += 52) {
      for (let x = 32; x < s; x += 64) {
        const cx = x + (Math.floor(y / 52) % 2 === 0 ? 0 : 32);
        ctx.strokeStyle = 'rgba(232, 188, 84, 0.48)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx % s, y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx % s, y, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return buildTex(c, true, 1, 1);
  });

  // 25. Rolled Thangka Handmade Nepali Cotton Parchment Spiral Texture
  const rolledParchmentSpiralTex = getCachedTexture('stupa-rolled-parchment-spiral-v4', () => {
    const s = 256;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#ede0c4';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      const px = hash2d(i, 7, 13) * s;
      const py = hash2d(i, 9, 37) * s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(176,148,108,0.18)' : 'rgba(255,248,232,0.22)';
      ctx.fillRect(px, py, 3, 2);
    }
    ctx.strokeStyle = 'rgba(128, 96, 58, 0.34)';
    ctx.lineWidth = 1.4;
    for (let r = 16; r < 116; r += 11) {
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    return buildTex(c, true, 1, 1);
  });

  // 26. Oiled Himalayan Hardwood Monastery Plank Floor (staggered planks, warm amber-walnut tone, zero moiré stripes)
  const monasteryFloorHeight = (() => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 3;
    const ph = s / rows;
    const pw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = ((r * 37) % 100) / 100 * pw;
      for (let col = -1; col <= cols; col++) {
        const px = col * pw + stagger;
        const py = r * ph;
        const n = hash2d(col + 5, r + 3, 19);
        const v = Math.round(176 + n * 38);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(px + 2, py + 1.5, pw - 4, ph - 3);
      }
    }
    return c;
  })();

  const monasteryFloorAlbedo = getCachedTexture('stupa-monastery-floor-albedo-v3', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#2d180c';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 3;
    const ph = s / rows;
    const pw = s / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = ((r * 37) % 100) / 100 * pw;
      for (let col = -1; col <= cols; col++) {
        const px = col * pw + stagger;
        const py = r * ph;
        const idx = ((col % cols) + cols) % cols;
        const n0 = hash2d(idx, r, 31);
        const n1 = hash2d(idx, r, 73);
        const cr = Math.round(92 + n0 * 28 - n1 * 10);
        const cg = Math.round(52 + n0 * 16 - n1 * 6);
        const cb = Math.round(28 + n0 * 9);
        const plankGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        plankGrad.addColorStop(0.0, `rgb(${cr + 6},${cg + 4},${cb + 2})`);
        plankGrad.addColorStop(0.55, `rgb(${cr},${cg},${cb})`);
        plankGrad.addColorStop(1.0, `rgb(${Math.max(20, cr - 8)},${Math.max(12, cg - 5)},${Math.max(6, cb - 3)})`);
        ctx.fillStyle = plankGrad;
        ctx.fillRect(px + 1.8, py + 1.5, pw - 3.6, ph - 3.0);

        // Organic wood grain wisps per plank
        for (let g = 0; g < 14; g++) {
          const gy = py + 5 + hash2d(col * 17 + r, g, 41) * (ph - 10);
          const gx = px + 6 + hash2d(col * 17 + r, g, 59) * (pw * 0.45);
          const glen = 22 + hash2d(col * 17 + r, g, 83) * (pw * 0.45);
          const bend = (hash2d(col * 17 + r, g, 97) - 0.5) * 6;
          ctx.strokeStyle = g % 2 === 0 ? 'rgba(32, 15, 6, 0.18)' : 'rgba(154, 96, 52, 0.14)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + glen * 0.5, gy + bend, gx + glen, gy + bend * 0.3);
          ctx.stroke();
        }
        // Subtle bevel edge highlight on board upper lip
        ctx.fillStyle = 'rgba(220, 172, 118, 0.08)';
        ctx.fillRect(px + 2, py + 1.5, pw - 4, 1.5);
      }
    }
    return buildTex(c, true, 1, 1);
  });
  const monasteryFloorNormal = getCachedTexture('stupa-monastery-floor-normal-v3', () =>
    buildTex(heightCanvasToNormal(monasteryFloorHeight, 1.15), false, 1, 1),
  );

  // 27. Tibetan Pecha Scripture Leaf Stack Texture (warm handmade lokta paper pages stacked horizontally)
  const pechaFolioTex = getCachedTexture('stupa-pecha-folio-pages-v1', () => {
    const w = 512;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    const pg = ctx.createLinearGradient(0, 0, 0, h);
    pg.addColorStop(0.0, '#dcc69c');
    pg.addColorStop(0.15, '#efe2c4');
    pg.addColorStop(0.5, '#f5ebd3');
    pg.addColorStop(0.85, '#eadab8');
    pg.addColorStop(1.0, '#cbb286');
    ctx.fillStyle = pg;
    ctx.fillRect(0, 0, w, h);

    // Subtle vermilion page-edge ritual paint wash on traditional Pecha folio stack
    ctx.fillStyle = 'rgba(155, 36, 26, 0.10)';
    ctx.fillRect(0, 0, w, h);

    // Fine horizontal stacked paper leaf lines + organic variation
    for (let y = 3; y < h; y += 5) {
      const dark = hash2d(1, y, 53);
      ctx.fillStyle =
        dark > 0.55
          ? 'rgba(104, 72, 40, 0.26)'
          : 'rgba(255, 250, 238, 0.22)';
      ctx.fillRect(0, y, w, 1.4);
    }
    return buildTex(c, true, 1, 1, true);
  });

  // 28. Stretched Yak-Hide Nga-chen Monastery Drumhead Texture (natural vellum with Tibetan Gankyil emblem)
  const ngaDrumHeadTex = getCachedTexture('stupa-nga-drumhead-v1', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    const rg = ctx.createRadialGradient(s * 0.5, s * 0.5, 24, s * 0.5, s * 0.5, s * 0.5);
    rg.addColorStop(0.0, '#f3e5c7');
    rg.addColorStop(0.58, '#e8d2a7');
    rg.addColorStop(0.84, '#cda872');
    rg.addColorStop(1.0, '#9a7141');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, s, s);

    // Organic translucent parchment/rawhide mottling
    for (let i = 0; i < 900; i++) {
      const px = hash2d(i, 1, 17) * s;
      const py = hash2d(i, 2, 31) * s;
      const r = 3 + hash2d(i, 3, 47) * 12;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(164, 122, 72, 0.05)' : 'rgba(255, 248, 232, 0.06)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer gilt & cinnabar painted frame ring on drumskin
    const cx = s * 0.5;
    const cy = s * 0.5;
    ctx.strokeStyle = 'rgba(138, 28, 22, 0.72)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.41, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(212, 162, 46, 0.78)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.392, 0, Math.PI * 2);
    ctx.stroke();

    // Central Sacred 3-Fold Tibetan Gankyil (Wheel of Joy) Medallion
    const gRad = s * 0.145;
    ctx.strokeStyle = '#9e1c18';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, gRad + 6, 0, Math.PI * 2);
    ctx.stroke();

    const swirlColors = ['#b91c1c', '#1d4ed8', '#d97706'];
    for (let k = 0; k < 3; k++) {
      const a0 = (k / 3) * Math.PI * 2;
      const a1 = ((k + 1) / 3) * Math.PI * 2;
      ctx.fillStyle = swirlColors[k];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, gRad, a0, a1);
      ctx.closePath();
      ctx.fill();

      // Inner comma lobe
      const am = (a0 + a1) * 0.5;
      ctx.fillStyle = swirlColors[k];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(am) * (gRad * 0.5), cy + Math.sin(am) * (gRad * 0.5), gRad * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ebc14b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, gRad, 0, Math.PI * 2);
    ctx.stroke();

    return buildTex(c, true, 1, 1, true);
  });

  // 29. Woven Tibetan Sanctuary Runner Carpet Texture (crimson pile, sapphire & gold key-fret frame)
  const monasteryRunnerTex = getCachedTexture('stupa-monastery-runner-v1', () => {
    const s = 512;
    const [c, ctx] = makeCanvas(s, s);
    // Rich madder wool field
    const bg = ctx.createRadialGradient(s * 0.5, s * 0.5, 20, s * 0.5, s * 0.5, s * 0.68);
    bg.addColorStop(0.0, '#8d191c');
    bg.addColorStop(1.0, '#621013');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Subtle woven wool tuft texture
    for (let y = 0; y < s; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 224, 178, 0.045)' : 'rgba(28, 4, 4, 0.07)';
      ctx.fillRect(0, y, s, 1.5);
    }
    for (let x = 0; x < s; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255, 220, 170, 0.03)' : 'rgba(22, 4, 4, 0.05)';
      ctx.fillRect(x, 0, 1.5, s);
    }

    // Traditional central saffron-gold endless-knot medallion motif
    for (let gy = 128; gy <= 384; gy += 256) {
      for (let gx = 128; gx <= 384; gx += 256) {
        ctx.strokeStyle = 'rgba(236, 186, 62, 0.48)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(gx, gy, 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(30, 58, 138, 0.55)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(gx, gy, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(244, 204, 86, 0.65)';
        ctx.lineWidth = 3;
        ctx.strokeRect(gx - 22, gy - 22, 44, 44);
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(Math.PI * 0.25);
        ctx.strokeRect(-22, -22, 44, 44);
        ctx.restore();
      }
    }
    return buildTex(c, true, 1, 1);
  });

  // Materials (globally cached singletons)
  return {
    stupaDomeChhyonMat: getCachedMaterial(textures, 'stupa-dome-chhyon-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: chhyonDomeAlbedo,
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.24, 0.24),
        roughnessMap: limeStuccoRough,
        color: 0xffffff,
        roughness: 0.90,
        metalness: 0.01,
      }),
    ),
    whiteStuccoMat: getCachedMaterial(textures, 'stupa-white-stucco-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.22, 0.22),
        roughnessMap: limeStuccoRough,
        color: 0xf7f5ef,
        roughness: 0.87,
        metalness: 0.02,
      }),
    ),
    gildedCopperMat: getCachedMaterial(textures, 'stupa-gilded-copper-mat', () =>
      new THREE.MeshStandardMaterial({
        map: copperAlbedo,
        normalMap: copperNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: copperRough,
        color: 0xf8d468,
        metalness: 0.92,
        roughness: 0.20,
        side: THREE.DoubleSide,
      }),
    ),
    gildedSpireRingMat: getCachedMaterial(textures, 'stupa-gilded-spire-ring-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: repousseSpireAlbedo,
        normalMap: repousseSpireNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: repousseSpireRough,
        color: 0xf8d464,
        metalness: 0.88,
        roughness: 0.23,
      }),
    ),
    prayerWheelBrassMat: getCachedMaterial(textures, 'stupa-prayer-wheel-brass-mat', () =>
      new THREE.MeshStandardMaterial({
        map: prayerWheelTex,
        normalMap: copperNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xf4ca64,
        metalness: 0.86,
        roughness: 0.26,
      }),
    ),
    harmikaEyesMat: getCachedMaterial(textures, 'stupa-harmika-eyes-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: harmikaEyesTex,
        normalMap: harmikaEyesNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xffffff,
        metalness: 0.48,
        roughness: 0.28,
      }),
    ),
    valanceClothMat: getCachedMaterial(textures, 'stupa-valance-cloth-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: valanceTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.78,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    ),
    graniteFlagstoneMat: getCachedMaterial(textures, 'stupa-granite-flagstone-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: flagstoneAlbedo,
        normalMap: flagstoneNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughnessMap: flagstoneRough,
        color: 0xf2f0eb,
        roughness: 0.84,
        metalness: 0.03,
      }),
    ),
    mossyCarvedStoneMat: getCachedMaterial(textures, 'stupa-mossy-carved-stone-mat', () =>
      new THREE.MeshStandardMaterial({
        map: mossyStoneAlbedo,
        normalMap: flagstoneNormal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.88,
        metalness: 0.03,
      }),
    ),
    dachiBrickMat: getCachedMaterial(textures, 'stupa-dachi-brick-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: brickAlbedo,
        normalMap: brickNormal,
        normalScale: new THREE.Vector2(0.58, 0.58),
        roughnessMap: brickRough,
        roughness: 0.86,
        metalness: 0.02,
      }),
    ),
    sandstoneCopingMat: getCachedMaterial(textures, 'stupa-sandstone-coping-mat', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        color: 0xd2c0a0,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    jhingatiRoofMat: getCachedMaterial(textures, 'stupa-jhingati-roof-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: jhingatiAlbedo,
        normalMap: jhingatiNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.78,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    ),
    wroughtIronMat: getCachedMaterial(textures, 'stupa-wrought-iron-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0x20242b,
        roughness: 0.42,
        metalness: 0.86,
      }),
    ),
    tibetanVermilionWoodMat: getCachedMaterial(textures, 'stupa-tibetan-vermilion-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: tibetanWoodTex,
        normalMap: rosewoodNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.44,
        metalness: 0.04,
      }),
    ),
    tibetanFriezeWoodMat: getCachedMaterial(textures, 'stupa-tibetan-frieze-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: tibetanFriezeTex,
        normalMap: textures.woodNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.48,
        metalness: 0.14,
      }),
    ),
    deepTeakWoodMat: getCachedMaterial(textures, 'stupa-deep-teak-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: rosewoodAlbedo,
        normalMap: rosewoodNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: rosewoodRough,
        color: 0xc29068,
        roughness: 0.46,
        metalness: 0.04,
      }),
    ),
    carvedTeakWoodMat: getCachedMaterial(textures, 'stupa-carved-teak-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: rosewoodAlbedo,
        normalMap: rosewoodNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughnessMap: rosewoodRough,
        color: 0xa47452,
        roughness: 0.48,
        metalness: 0.03,
      }),
    ),
    carvedBasaltMat: getCachedMaterial(textures, 'stupa-carved-basalt-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        color: 0x353942,
        roughness: 0.62,
        metalness: 0.06,
      }),
    ),
    graniteCurbMat: getCachedMaterial(textures, 'stupa-granite-curb-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        normalMap: textures.sandstoneNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0x9aa2ad,
        roughness: 0.78,
        metalness: 0.03,
      }),
    ),
    agedBronzeMat: getCachedMaterial(textures, 'stupa-aged-bronze-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        map: copperAlbedo,
        normalMap: copperNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0x7c5c2a,
        metalness: 0.84,
        roughness: 0.36,
      }),
    ),
    turquoiseCabochonMat: getCachedMaterial(textures, 'stupa-turquoise-cabochon-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        color: 0x0f8a82,
        roughness: 0.24,
        metalness: 0.14,
      }),
    ),
    coralCabochonMat: getCachedMaterial(textures, 'stupa-coral-cabochon-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        color: 0xb92b24,
        roughness: 0.28,
        metalness: 0.08,
      }),
    ),
    koraHouseWindowGlassMat: getCachedMaterial(textures, 'stupa-kora-window-glass-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        color: 0x4b2a14,
        emissive: 0xd97706,
        emissiveIntensity: 0.36,
        roughness: 0.26,
        metalness: 0.12,
      }),
    ),
    amberLanternGlassMat: getCachedMaterial(textures, 'stupa-amber-lantern-glass-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        color: 0xffd584,
        emissive: 0xff9b28,
        emissiveIntensity: 1.25,
        transparent: true,
        opacity: 0.46,
        roughness: 0.14,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }),
    ),
    snowLionMarbleMat: getCachedMaterial(textures, 'stupa-snow-lion-marble-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        color: 0xf1ede4,
        roughness: 0.48,
        metalness: 0.03,
      }),
    ),
    monasteryFloorMat: getCachedMaterial(textures, 'stupa-monastery-floor-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: monasteryFloorAlbedo,
        normalMap: monasteryFloorNormal,
        normalScale: new THREE.Vector2(0.36, 0.36),
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.06,
      }),
    ),
    crimsonCushionMat: getCachedMaterial(textures, 'stupa-crimson-cushion-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.86,
        metalness: 0.02,
      }),
    ),
    thangkaArtMat: getCachedMaterial(textures, 'stupa-thangka-art-mat', () =>
      new THREE.MeshStandardMaterial({
        map: thangkaTex,
        roughness: 0.52,
        metalness: 0.12,
        side: THREE.DoubleSide,
      }),
    ),
    buddhaGoldMat: getCachedMaterial(textures, 'stupa-buddha-gold-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        color: 0xebb93d,
        metalness: 0.90,
        roughness: 0.22,
      }),
    ),
    buddhaFaceMat: getCachedMaterial(textures, 'stupa-buddha-face-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: buddhaFaceTex,
        color: 0xffffff,
        metalness: 0.62,
        roughness: 0.30,
      }),
    ),
    buddhaIndigoHairMat: getCachedMaterial(textures, 'stupa-buddha-indigo-hair-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.30, 0.30),
        color: 0x091328,
        emissive: 0x030816,
        emissiveIntensity: 0.55,
        metalness: 0.02,
        roughness: 0.92,
      }),
    ),
    buddhaBrocadeTrimMat: getCachedMaterial(textures, 'stupa-buddha-brocade-trim-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: buddhaBrocadeTex,
        normalMap: copperNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0xd49c2a,
        metalness: 0.86,
        roughness: 0.30,
      }),
    ),
    buddhaPedestalGrooveMat: getCachedMaterial(textures, 'stupa-buddha-pedestal-groove-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        color: 0x996a16,
        metalness: 0.85,
        roughness: 0.36,
      }),
    ),
    pondWaterStoneMat: getCachedMaterial(textures, 'stupa-pond-stone-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0xc2b8a8,
        normalMap: textures.sandstoneNormal,
        roughness: 0.72,
      }),
    ),
    boudhaPlaqueMat: getCachedMaterial(textures, 'boudha-plaque-mat', () =>
      new THREE.MeshStandardMaterial({
        map: boudhaPlaqueTex,
        roughness: 0.42,
        metalness: 0.22,
      }),
    ),
    butterFlameMat: getCachedMaterial(textures, 'stupa-butter-flame-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0xffeba0,
        emissive: 0xf59e0b,
        emissiveIntensity: 3.1,
        roughness: 0.15,
      }),
    ),
    butterHaloMat: getCachedMaterial(textures, 'stupa-butter-halo-mat', () =>
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    marigoldMat: getCachedMaterial(textures, 'stupa-marigold-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.16,
        roughness: 0.72,
      }),
    ),
    sindoorMat: getCachedMaterial(textures, 'stupa-sindoor-mat', () =>
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.14,
        roughness: 0.85,
      }),
    ),
    newariWallPlasterMat: getCachedMaterial(textures, 'stupa-newari-house-plaster-mat', () =>
      new THREE.MeshStandardMaterial({
        normalMap: limeStuccoNormal,
        color: 0xe6d6bc,
        roughness: 0.84,
        metalness: 0.02,
      }),
    ),
    hammeredBronzeBowlMat: getCachedMaterial(textures, 'stupa-hammered-bowl-mat-v3', () =>
      new THREE.MeshPhysicalMaterial({
        map: hammeredBronzeAlbedo,
        normalMap: hammeredBronzeNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0xf2c864,
        metalness: 0.92,
        roughness: 0.21,
        clearcoat: 0.24,
        clearcoatRoughness: 0.28,
        side: THREE.DoubleSide,
      }),
    ),
    engravedManiBrassMat: getCachedMaterial(textures, 'stupa-engraved-mani-brass-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: engravedManiTex,
        normalMap: hammeredBronzeNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        color: 0xfbe085,
        metalness: 0.85,
        roughness: 0.24,
      }),
    ),
    crimsonBrocadeMat: getCachedMaterial(textures, 'stupa-crimson-brocade-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: crimsonBrocadeAlbedo,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.14,
        side: THREE.DoubleSide,
      }),
    ),
    pleatedBannerClothMat: getCachedMaterial(textures, 'stupa-pleated-banner-cloth-mat-v3', () =>
      new THREE.MeshPhysicalMaterial({
        map: pleatedBannerTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xffffff,
        roughness: 0.62,
        metalness: 0.05,
        sheen: 0.55,
        sheenRoughness: 0.46,
        sheenColor: new THREE.Color(0xffe4a8),
        side: THREE.DoubleSide,
      }),
    ),
    ricePaperLanternMat: getCachedMaterial(textures, 'stupa-rice-paper-lantern-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: ricePaperTex,
        emissiveMap: ricePaperTex,
        color: 0xffe8c2,
        emissive: 0xff9326,
        emissiveIntensity: 0.78,
        roughness: 0.90,
        metalness: 0.0,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      }),
    ),
    meltedGheeMat: getCachedMaterial(textures, 'stupa-melted-ghee-mat-v2', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xdca024,
        emissive: 0x5c3204,
        emissiveIntensity: 0.28,
        roughness: 0.08,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
    ),
    flameCoreMat: getCachedMaterial(textures, 'stupa-flame-core-mat-v2', () =>
      new THREE.MeshBasicMaterial({
        map: flameCoreTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    ),
    flameOuterMat: getCachedMaterial(textures, 'stupa-flame-outer-mat-v2', () =>
      new THREE.MeshBasicMaterial({
        map: flameOuterTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    ),
    flameHaloMat: getCachedMaterial(textures, 'stupa-flame-halo-mat-v2', () =>
      new THREE.MeshBasicMaterial({
        map: flameHaloTex,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    ),
    incenseEmberMat: getCachedMaterial(textures, 'stupa-incense-ember-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        color: 0x260904,
        emissive: 0xff2b00,
        emissiveIntensity: 2.35,
        roughness: 0.90,
        metalness: 0.0,
      }),
    ),
    incenseAshMat: getCachedMaterial(textures, 'stupa-incense-ash-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: incenseAshAlbedo,
        normalMap: incenseAshNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xffffff,
        roughness: 0.98,
        metalness: 0.0,
      }),
    ),
    incenseSmokeMat: getCachedMaterial(textures, 'stupa-incense-smoke-mat-v2', () =>
      new THREE.MeshBasicMaterial({
        map: incenseSmokeTex,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    suedeLeatherMat: getCachedMaterial(textures, 'stupa-suede-leather-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        color: 0x7c4421,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    turquoiseVeinedMat: getCachedMaterial(textures, 'stupa-turquoise-veined-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: turquoiseVeinedTex,
        color: 0xffffff,
        roughness: 0.22,
        metalness: 0.08,
      }),
    ),
    coralNaturalMat: getCachedMaterial(textures, 'stupa-coral-natural-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: coralNaturalTex,
        color: 0xffffff,
        roughness: 0.20,
        metalness: 0.05,
      }),
    ),
    incenseStickMat: getCachedMaterial(textures, 'stupa-incense-stick-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        map: incenseStickAlbedo,
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    bambooSplitMat: getCachedMaterial(textures, 'stupa-bamboo-split-mat-v3', () =>
      new THREE.MeshStandardMaterial({
        normalMap: rosewoodNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        color: 0xc9a86c,
        roughness: 0.68,
        metalness: 0.0,
      }),
    ),
    thangkaScrollBrocadeMat: getCachedMaterial(textures, 'stupa-thangka-scroll-brocade-mat-v4', () =>
      new THREE.MeshPhysicalMaterial({
        map: thangkaScrollBrocadeTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.38, 0.38),
        color: 0xffffff,
        roughness: 0.64,
        metalness: 0.12,
        sheen: 0.45,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color(0xffdfa0),
      }),
    ),
    rolledParchmentSpiralMat: getCachedMaterial(textures, 'stupa-rolled-parchment-spiral-mat-v4', () =>
      new THREE.MeshStandardMaterial({
        map: rolledParchmentSpiralTex,
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.22, 0.22),
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.0,
      }),
    ),
    darkVelvetLinerMat: getCachedMaterial(textures, 'stupa-dark-velvet-liner-mat-v4', () =>
      new THREE.MeshStandardMaterial({
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.25, 0.25),
        color: 0x1b0b0c,
        roughness: 0.96,
        metalness: 0.0,
      }),
    ),
    repousseSpireGoldMat: getCachedMaterial(textures, 'stupa-repousse-spire-gold-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: repousseSpireAlbedo,
        normalMap: repousseSpireNormal,
        normalScale: new THREE.Vector2(0.62, 0.62),
        roughnessMap: repousseSpireRough,
        color: 0xfad86a,
        metalness: 0.86,
        roughness: 0.22,
        side: THREE.DoubleSide,
      }),
    ),
    harmikaGoldMat: getCachedMaterial(textures, 'stupa-harmika-gold-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: repousseSpireAlbedo,
        normalMap: copperNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: copperRough,
        color: 0xf7d058,
        metalness: 0.88,
        roughness: 0.22,
      }),
    ),
    valanceBrocadeMat: getCachedMaterial(textures, 'stupa-valance-brocade-mat-v2', () =>
      new THREE.MeshPhysicalMaterial({
        map: valanceTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.40, 0.40),
        color: 0xffffff,
        roughness: 0.68,
        metalness: 0.06,
        sheen: 0.50,
        sheenRoughness: 0.48,
        sheenColor: new THREE.Color(0xffe6a3),
        side: THREE.DoubleSide,
      }),
    ),
    mandalaTerraceFloorMat: getCachedMaterial(textures, 'stupa-mandala-terrace-floor-mat-v2', () =>
      new THREE.MeshStandardMaterial({
        map: mandalaTerraceAlbedo,
        normalMap: mandalaTerraceNormal,
        normalScale: new THREE.Vector2(0.62, 0.62),
        roughnessMap: mandalaTerraceRough,
        color: 0xffffff,
        roughness: 0.84,
        metalness: 0.02,
      }),
    ),
    harmikaCrimsonValanceMat: getCachedMaterial(textures, 'stupa-harmika-crimson-valance-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        map: harmikaCrimsonValanceTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.42, 0.42),
        color: 0xffffff,
        roughness: 0.70,
        metalness: 0.05,
        sheen: 0.48,
        sheenRoughness: 0.50,
        sheenColor: new THREE.Color(0xffd080),
        side: THREE.DoubleSide,
      }),
    ),
    koraCurtainClothMat: getCachedMaterial(textures, 'stupa-kora-curtain-cloth-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        map: koraCurtainTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.36, 0.36),
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.04,
        sheen: 0.42,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(0xfff1a8),
        side: THREE.DoubleSide,
      }),
    ),
    courtyardFoliageMat: getCachedMaterial(textures, 'stupa-courtyard-foliage-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        color: 0x355e28,
        roughness: 0.88,
        metalness: 0.01,
      }),
    ),
    pechaFolioMat: getCachedMaterial(textures, 'stupa-pecha-folio-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        map: pechaFolioTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    ngaDrumHeadMat: getCachedMaterial(textures, 'stupa-nga-drumhead-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        map: ngaDrumHeadTex,
        normalMap: limeStuccoNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        color: 0xffffff,
        roughness: 0.64,
        metalness: 0.02,
      }),
    ),
    monasteryRunnerMat: getCachedMaterial(textures, 'stupa-monastery-runner-mat-v1', () =>
      new THREE.MeshStandardMaterial({
        map: monasteryRunnerTex,
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
    saffronSilkMat: getCachedMaterial(textures, 'stupa-saffron-silk-mat-v1', () =>
      new THREE.MeshPhysicalMaterial({
        normalMap: silkWeaveNormal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        color: 0xd97706,
        roughness: 0.62,
        metalness: 0.04,
        sheen: 0.65,
        sheenRoughness: 0.42,
        sheenColor: new THREE.Color(0xfef08a),
        side: THREE.DoubleSide,
      }),
    ),
  };
}
