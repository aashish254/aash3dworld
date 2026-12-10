import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import { OpenSourceOrgSteleMeta, ProjectPavilionSpec } from './portfolioCampusData';
import { BotanicalMaterialBundle, getBotanicalMaterialBundle } from './botanicalCraft';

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
      strokeText: noop,
      measureText: (txt: string) => ({ width: txt.length * 14 }),
      setLineDash: noop,
      beginPath: noop,
      arc: noop,
      ellipse: noop,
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

function makePlaqueTex(
  _textures: ProceduralTextureSet,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  return getCachedTexture(key, () => {
    const [canvas, ctx] = makeCanvas(w, h);
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  });
}

function drawRoundedFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgTop: string,
  bgBot: string,
  borderColor: string,
): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, w - 40, h - 40);
}

function drawFittedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  family: string,
  startPx: number,
  weight = 'bold',
): void {
  let px = startPx;
  while (px > 16) {
    ctx.font = `${weight} ${px}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= 2;
  }
  ctx.font = `${weight} ${px}px ${family}`;
  ctx.fillText(text, x, y, maxWidth);
}

export interface PortfolioCampusMaterials {
  granitePlazaMat: THREE.MeshStandardMaterial;
  slatePlazaMat: THREE.MeshStandardMaterial;
  sandstoneMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  whitePlasterMat: THREE.MeshStandardMaterial;
  copperDomeMat: THREE.MeshStandardMaterial;
  obsidianSteelMat: THREE.MeshStandardMaterial;
  brushedAluminumMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  wroughtIronMat: THREE.MeshStandardMaterial;
  crimsonGateMat: THREE.MeshStandardMaterial;
  emeraldAccentMat: THREE.MeshStandardMaterial;
  cyanAccentMat: THREE.MeshStandardMaterial;
  amberAccentMat: THREE.MeshStandardMaterial;
  violetAccentMat: THREE.MeshStandardMaterial;
  warmLampMat: THREE.MeshStandardMaterial;
  cleanGlassMat: THREE.MeshPhysicalMaterial;
  windowBayMat: THREE.MeshStandardMaterial;
  clockFaceMat: THREE.MeshStandardMaterial;
  planterLeafMat: THREE.MeshStandardMaterial;
  planterBloomMat: THREE.MeshStandardMaterial;
  terracottaMat: THREE.MeshStandardMaterial;
  quadLawnMat: THREE.MeshStandardMaterial;
  teakWoodMat: THREE.MeshStandardMaterial;
  poolWaterMat: THREE.MeshPhysicalMaterial;
  crimsonLeafMat: THREE.MeshStandardMaterial;
  vitBannerMat: THREE.MeshStandardMaterial;
  kmssBannerMat: THREE.MeshStandardMaterial;
  eduCurriculumMat: THREE.MeshStandardMaterial;
  eduSystemsMat: THREE.MeshStandardMaterial;
  eduResearchVitMat: THREE.MeshStandardMaterial;
  eduBsafePatentMat: THREE.MeshStandardMaterial;
  eduOriginPatentMat: THREE.MeshStandardMaterial;
  foundryHubMat: THREE.MeshStandardMaterial;
  bsafePatentMat: THREE.MeshStandardMaterial;
  originPatentMat: THREE.MeshStandardMaterial;
  researchPaperMat: THREE.MeshStandardMaterial;
  ossMasterBannerMat: THREE.MeshStandardMaterial;
  layaPavilionMat: THREE.MeshStandardMaterial;
  codeCharityMat: THREE.MeshStandardMaterial;
  novaStudioMat: THREE.MeshStandardMaterial;
  nepalTelecomMat: THREE.MeshStandardMaterial;
  contactDispatchMat: THREE.MeshStandardMaterial;
  botanical: BotanicalMaterialBundle;
  getProjectScreenMat: (spec: ProjectPavilionSpec) => THREE.MeshStandardMaterial;
  getOrgSteleMat: (stele: OpenSourceOrgSteleMeta) => THREE.MeshStandardMaterial;
  getCertPlaqueMat: (id: string, title: string, issuer: string, date: string, accent: string) => THREE.MeshStandardMaterial;
  getChannelPylonMat: (id: string, title: string, handle: string, accent: string) => THREE.MeshStandardMaterial;
}

export function createPortfolioCampusMaterials(
  textures: ProceduralTextureSet,
): PortfolioCampusMaterials {
  const cloneTexRepeat = (base: THREE.Texture, rx: number, ry: number, key: string) =>
    getCachedTexture(key, () => {
      const t = base.clone();
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.colorSpace = base.colorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });

  const granitePlazaMap = cloneTexRepeat(textures.cobbleMap, 10, 10, 'east-granite-plaza-map');
  const granitePlazaNorm = cloneTexRepeat(textures.cobbleNormal, 10, 10, 'east-granite-plaza-norm');
  const granitePlazaRough = cloneTexRepeat(textures.cobbleRough, 10, 10, 'east-granite-plaza-rough');

  const granitePlazaMat = getCachedMaterial(textures, 'east-granite-plaza-mat', () =>
    new THREE.MeshStandardMaterial({
      map: granitePlazaMap,
      normalMap: granitePlazaNorm,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: granitePlazaRough,
      color: 0xe6dfd3,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );

  const slatePlazaMat = getCachedMaterial(textures, 'east-slate-plaza-mat', () =>
    new THREE.MeshStandardMaterial({
      map: granitePlazaMap,
      normalMap: granitePlazaNorm,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughnessMap: granitePlazaRough,
      color: 0x9aa3b2,
      roughness: 0.86,
      metalness: 0.12,
    }),
  );

  const sandstoneMat = getCachedMaterial(textures, 'east-sandstone-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneMap,
      normalMap: textures.sandstoneNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.sandstoneRough,
      aoMap: textures.sandstoneAo,
      aoMapIntensity: 0.85,
      color: 0xf7efe0,
      roughness: 0.9,
    }),
  );

  const brickMat = getCachedMaterial(textures, 'east-brick-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.brickMap,
      normalMap: textures.brickNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.brickRough,
      aoMap: textures.brickAo,
      aoMapIntensity: 0.82,
      color: 0xffffff,
      roughness: 0.92,
    }),
  );

  const whitePlasterMat = getCachedMaterial(textures, 'east-white-plaster-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.whiteStuccoMap,
      normalMap: textures.whiteStuccoNormal,
      roughnessMap: textures.whiteStuccoRough,
      color: 0xf4f6f9,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );

  const copperDomeMat = getCachedMaterial(textures, 'east-copper-dome-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x457364,
      roughness: 0.44,
      metalness: 0.42,
    }),
  );

  const obsidianSteelMat = getCachedMaterial(textures, 'east-obsidian-steel-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1e2632,
      roughness: 0.38,
      metalness: 0.68,
    }),
  );

  const brushedAluminumMat = getCachedMaterial(textures, 'east-aluminum-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xbac3cf,
      roughness: 0.28,
      metalness: 0.86,
    }),
  );

  const brassMat = getCachedMaterial(textures, 'east-brass-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.agedBronzeMap,
      normalMap: textures.agedBronzeNormal,
      roughnessMap: textures.agedBronzeRough,
      color: 0xd9a84a,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const wroughtIronMat = getCachedMaterial(textures, 'east-iron-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x20262f,
      roughness: 0.42,
      metalness: 0.82,
    }),
  );

  const crimsonGateMat = getCachedMaterial(textures, 'east-crimson-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x992522,
      roughness: 0.46,
      metalness: 0.16,
    }),
  );

  const emeraldAccentMat = getCachedMaterial(textures, 'east-emerald-emissive', () =>
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    }),
  );

  const cyanAccentMat = getCachedMaterial(textures, 'east-cyan-emissive', () =>
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    }),
  );

  const amberAccentMat = getCachedMaterial(textures, 'east-amber-emissive', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.15,
      roughness: 0.24,
    }),
  );

  const violetAccentMat = getCachedMaterial(textures, 'east-violet-emissive', () =>
    new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x7c3aed,
      emissiveIntensity: 1.05,
      roughness: 0.24,
    }),
  );

  const warmLampMat = getCachedMaterial(textures, 'east-warm-lamp-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffefc2,
      emissive: 0xffb347,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
  );

  const cleanGlassMat = getCachedMaterial(textures, 'east-clean-glass-mat', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.5,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );

  const windowBayMat = getCachedMaterial(textures, 'east-window-bay-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.windowGlassMap,
      roughness: 0.16,
      metalness: 0.65,
    }),
  );

  const clockFaceMat = getCachedMaterial(textures, 'east-clock-dial-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.clockFaceMap,
      emissive: 0xffe4b3,
      emissiveIntensity: 0.26,
      roughness: 0.3,
    }),
  );

  const planterLeafMat = getCachedMaterial(textures, 'east-planter-leaf-mat', () =>
    new THREE.MeshStandardMaterial({ color: 0x4f7c34, roughness: 0.78 }),
  );
  const planterBloomMat = getCachedMaterial(textures, 'east-planter-bloom-mat', () =>
    new THREE.MeshStandardMaterial({ color: 0xf4a226, roughness: 0.6 }),
  );
  const terracottaMat = getCachedMaterial(textures, 'east-terracotta-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.terracottaMap,
      normalMap: textures.terracottaNormal,
      roughnessMap: textures.terracottaRough,
      color: 0xc26c48,
      roughness: 0.8,
    }),
  );

  const quadLawnMap = cloneTexRepeat(textures.meadowMap, 4, 4, 'east-quad-lawn-map');
  const quadLawnNorm = cloneTexRepeat(textures.meadowNormal, 4, 4, 'east-quad-lawn-norm');
  const quadLawnRough = cloneTexRepeat(textures.meadowRough, 4, 4, 'east-quad-lawn-rough');
  const quadLawnMat = getCachedMaterial(textures, 'east-quad-lawn-mat', () =>
    new THREE.MeshStandardMaterial({
      map: quadLawnMap,
      normalMap: quadLawnNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: quadLawnRough,
      color: 0x9fc982,
      roughness: 0.92,
      metalness: 0.01,
    }),
  );

  const teakWoodMat = getCachedMaterial(textures, 'east-teak-wood-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0x7c4a28,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );

  const poolWaterMat = getCachedMaterial(textures, 'east-pool-water-mat', () =>
    new THREE.MeshPhysicalMaterial({
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: 0x0e7490,
      roughness: 0.08,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  );

  const crimsonLeafMat = getCachedMaterial(textures, 'east-crimson-leaf-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x9f2820,
      roughness: 0.8,
      metalness: 0.02,
    }),
  );

  const makeBoardMat = (
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    emissiveHex = 0x111827,
  ): THREE.MeshStandardMaterial => {
    const tex = makePlaqueTex(textures, key, w, h, draw);
    return getCachedMaterial(textures, `${key}-mat`, () =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: emissiveHex,
        emissiveIntensity: 0.28,
        roughness: 0.38,
        metalness: 0.12,
      }),
    );
  };

  const vitBannerMat = makeBoardMat(
    'east-vit-banner',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#261412', '#170d0c', '#e08b44');
      const maxTextW = w - 104;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      drawFittedCenteredText(ctx, 'VELLORE INSTITUTE OF TECHNOLOGY (VIT)', w / 2, 112, maxTextW, 'Georgia, serif', 32, 'bold');
      ctx.fillStyle = '#fff5e4';
      drawFittedCenteredText(ctx, 'B.Tech in Computer Science & Engineering', w / 2, 212, maxTextW, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#fca5a5';
      drawFittedCenteredText(ctx, 'SEPTEMBER 2022 – MAY 2026  ·  VELLORE, INDIA', w / 2, 294, maxTextW, 'monospace', 30, '600');
      ctx.fillStyle = '#d1d5db';
      drawFittedCenteredText(ctx, 'Operating Systems · Compilers · Distributed Systems · Applied ML', w / 2, 378, maxTextW, 'sans-serif', 26, 'normal');
    },
    0xffffff,
  );

  const kmssBannerMat = makeBoardMat(
    'east-kmss-banner',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#182436', '#0f172a', '#d97706');
      const maxTextW = w - 104;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f59e0b';
      drawFittedCenteredText(ctx, 'KATHMANDU MODEL SECONDARY SCHOOL (KMSS)', w / 2, 112, maxTextW, 'Georgia, serif', 32, 'bold');
      ctx.fillStyle = '#f8fafc';
      drawFittedCenteredText(ctx, 'Higher Secondary · +2 Science', w / 2, 212, maxTextW, 'Georgia, serif', 50, 'bold');
      ctx.fillStyle = '#93c5fd';
      drawFittedCenteredText(ctx, '2020 – 2022  ·  BAGBAZAR, KATHMANDU, NEPAL', w / 2, 294, maxTextW, 'monospace', 30, '600');
      ctx.fillStyle = '#cbd5e1';
      drawFittedCenteredText(ctx, 'Physics · Chemistry · Mathematics · Computer Foundations', w / 2, 378, maxTextW, 'sans-serif', 26, 'normal');
    },
    0xffffff,
  );

  const eduCurriculumMat = makeBoardMat(
    'east-edu-curriculum',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#13201b', '#0b1411', '#34d399');
      const maxTextW = w - 104;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#6ee7b7';
      drawFittedCenteredText(ctx, 'ACADEMIC & ENGINEERING FOUNDATIONS', w / 2, 96, maxTextW, 'monospace', 32, 'bold');
      const cols = [
        ['VIT VELLORE · B.TECH CSE', 'Systems Architecture · AI Tooling'],
        ['RESEARCH & PATENTS AT VIT', 'B-SAFE.AI (IN202641010439) · OriginLayer'],
        ['KMSS KATHMANDU · +2 SCIENCE', 'Bagbazar Academic Merit · 2020–2022'],
      ];
      cols.forEach((c, idx) => {
        const y = 185 + idx * 95;
        ctx.fillStyle = '#f8fafc';
        drawFittedCenteredText(ctx, c[0], w / 2, y, maxTextW, 'Georgia, serif', 32, 'bold');
        ctx.fillStyle = '#94a3b8';
        drawFittedCenteredText(ctx, c[1], w / 2, y + 36, maxTextW, 'sans-serif', 25, 'normal');
      });
    },
    0xffffff,
  );

  const eduSystemsMat = makeBoardMat(
    'east-edu-systems',
    896,
    448,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#162032', '#0a101b', '#38bdf8');
      const maxTextW = w - 96;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      drawFittedCenteredText(ctx, 'COURSEWORK · CORE COMPUTER SCIENCE', w / 2, 88, maxTextW, 'monospace', 26, 'bold');
      ctx.fillStyle = '#f8fafc';
      drawFittedCenteredText(ctx, 'Operating Systems & Compilers', w / 2, 174, maxTextW, 'Georgia, serif', 40, 'bold');
      ctx.fillStyle = '#cbd5e1';
      drawFittedCenteredText(ctx, 'Distributed Consensus · Concurrency · Linux Internals', w / 2, 246, maxTextW, 'sans-serif', 25, 'normal');
      ctx.fillStyle = '#38bdf8';
      drawFittedCenteredText(ctx, 'C++ · Rust · Go · Python · Low-Level Runtime Engineering', w / 2, 336, maxTextW, 'monospace', 24, 'bold');
    },
    0xffffff,
  );

  const eduResearchVitMat = makeBoardMat(
    'east-edu-research-vit',
    896,
    448,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#1f1635', '#0d0919', '#c084fc');
      const maxTextW = w - 96;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e9d5ff';
      drawFittedCenteredText(ctx, 'UNDERGRADUATE RESEARCH & PATENTS AT VIT', w / 2, 88, maxTextW, 'monospace', 26, 'bold');
      ctx.fillStyle = '#ffffff';
      drawFittedCenteredText(ctx, 'Two Published Indian Patents', w / 2, 174, maxTextW, 'Georgia, serif', 38, 'bold');
      ctx.fillStyle = '#fde68a';
      drawFittedCenteredText(ctx, 'B-SAFE.AI (IN202641010439) · OriginLayer (IN202641117426)', w / 2, 250, maxTextW, 'monospace', 24, 'bold');
      ctx.fillStyle = '#cbd5e1';
      drawFittedCenteredText(ctx, 'Co-authored AI Forensic Authorship Paper with Dr. Yokesh Babu S.', w / 2, 336, maxTextW, 'sans-serif', 24, 'normal');
    },
    0xffffff,
  );

  const eduBsafePatentMat = makeBoardMat(
    'east-edu-bsafe-patent-v1',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#0f2426', '#071315', '#2dd4bf');
      const maxTextW = w - 104;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5eead4';
      drawFittedCenteredText(ctx, 'PATENT I · BIO-MEDICAL ENGINEERING · UNDER EXAMINATION', w / 2, 86, maxTextW, 'monospace', 25, 'bold');
      ctx.fillStyle = '#ffffff';
      drawFittedCenteredText(ctx, 'B-SAFE.AI · Breath Sensor Array', w / 2, 166, maxTextW, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#fde68a';
      drawFittedCenteredText(ctx, 'App No. 202641010439 · Co-Inventor · VIT Vellore', w / 2, 240, maxTextW, 'monospace', 27, 'bold');
      ctx.fillStyle = '#e2e8f0';
      drawFittedCenteredText(ctx, 'Secured Breath Sensor Array Framework for Non-Invasive Disease Diagnosis Using GenAI', w / 2, 316, maxTextW, 'sans-serif', 24, 'normal');
      ctx.fillStyle = '#99f6e4';
      drawFittedCenteredText(ctx, 'Filed 1 Feb 2026 · Pub 13 Feb 2026 · RFE 12 Sep 2026 · Guide: Dr. Yokesh Babu Sundaresan', w / 2, 396, maxTextW, 'monospace', 21, 'normal');
    },
    0xffffff,
  );

  const eduOriginPatentMat = makeBoardMat(
    'east-edu-origin-patent-v1',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#102138', '#07101c', '#38bdf8');
      const maxTextW = w - 104;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      drawFittedCenteredText(ctx, 'PATENT II · COMPUTER SCIENCE · PUBLISHED (U/S 11A)', w / 2, 86, maxTextW, 'monospace', 25, 'bold');
      ctx.fillStyle = '#ffffff';
      drawFittedCenteredText(ctx, 'OriginLayer · Forensic Image System', w / 2, 166, maxTextW, 'Georgia, serif', 44, 'bold');
      ctx.fillStyle = '#fde68a';
      drawFittedCenteredText(ctx, 'App No. 202641117426 · Co-Inventor · VIT Vellore', w / 2, 240, maxTextW, 'monospace', 27, 'bold');
      ctx.fillStyle = '#e2e8f0';
      drawFittedCenteredText(ctx, 'Forensic Image Analysis for Detection, Localization & Source Attribution of AI Content', w / 2, 316, maxTextW, 'sans-serif', 24, 'normal');
      ctx.fillStyle = '#bae6fd';
      drawFittedCenteredText(ctx, 'Filed 30 Sep 2026 · Pub 9 Oct 2026 · Awaiting Examination · Guide: Dr. E S Madhan', w / 2, 396, maxTextW, 'monospace', 21, 'normal');
    },
    0xffffff,
  );

  const foundryHubMat = makeBoardMat(
    'east-foundry-hub',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#0f172a', '#060a14', '#38bdf8');
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOCAL-FIRST SYSTEMS FOUNDRY · 8 FLAGSHIP BUILDS', w / 2, 98);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 46px Georgia, serif';
      ctx.fillText('AI Systems · Security Firewalls · Forensics', w / 2, 185);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '28px monospace';
      ctx.fillText('AniFlow · AgentVault · Limen · burn', w / 2, 286);
      ctx.fillText('OriginLayer · Myna · Spillover · StratMate', w / 2, 344);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '24px sans-serif';
      ctx.fillText('Walk every perimeter pavilion to inspect each build', w / 2, 424);
    },
    0xffffff,
  );

  const bsafePatentMat = makeBoardMat(
    'east-bsafe-patent',
    1024,
    640,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#1a1230', '#0c081a', '#a78bfa');
      ctx.fillStyle = '#c4b5fd';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('INDIAN PATENT APPLICATION · UNDER EXAMINATION', w / 2, 96);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 60px Georgia, serif';
      ctx.fillText('B-SAFE.AI', w / 2, 195);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 38px monospace';
      ctx.fillText('IN202641010439 A1  ·  App 202641010439', w / 2, 275);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '28px sans-serif';
      ctx.fillText('Filed: 1 Feb 2026  ·  Published: 13 Feb 2026', w / 2, 355);
      ctx.fillText('VIT Vellore  ·  Advisor: Dr. Yokesh Babu Sundaresan', w / 2, 415);
      ctx.fillStyle = '#93c5fd';
      ctx.font = '26px sans-serif';
      ctx.fillText('Secured Breath Sensor Array + GenAI Non-Invasive Diagnosis', w / 2, 505);
    },
    0xffffff,
  );

  const originPatentMat = makeBoardMat(
    'east-origin-patent',
    1024,
    640,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#102235', '#07101b', '#38bdf8');
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('INDIAN PATENT APPLICATION · PUBLISHED', w / 2, 96);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 60px Georgia, serif';
      ctx.fillText('OriginLayer', w / 2, 195);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 38px monospace';
      ctx.fillText('IN202641117426 A1  ·  App 202641117426', w / 2, 275);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '28px sans-serif';
      ctx.fillText('Filed: 30 Sep 2026  ·  Published: 9 Oct 2026', w / 2, 355);
      ctx.fillText('VIT Vellore  ·  Mentor: Dr. E S Madhan', w / 2, 415);
      ctx.fillStyle = '#a5f3fc';
      ctx.font = '26px sans-serif';
      ctx.fillText('Multi-Signal DCT Forensic Detection & Attribution', w / 2, 505);
    },
    0xffffff,
  );

  const researchPaperMat = makeBoardMat(
    'east-research-paper',
    1024,
    640,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#1c1917', '#0c0a09', '#f59e0b');
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CO-AUTHORED RESEARCH PAPER · AI FORENSICS', w / 2, 86);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('Trustworthy Multi-Modal Forensic Detection of', w / 2, 172);
      ctx.fillText('AI-Generated Images via Dynamic Reliability-Weighted', w / 2, 224);
      ctx.fillText('Fusion & Disagreement-Aware Confidence Calibration', w / 2, 276);
      ctx.fillStyle = '#e7e5e4';
      ctx.font = '26px sans-serif';
      ctx.fillText('Rahul Yadav · Bibek Gami · Aashish Kumar Mahato · Prof. Madhan E S', w / 2, 376);
      ctx.fillStyle = '#fdba74';
      ctx.font = '24px monospace';
      ctx.fillText('7 Parallel Forensic Checks · Calibrated Abstention', w / 2, 466);
    },
    0xffffff,
  );

  const ossMasterBannerMat = makeBoardMat(
    'east-oss-master',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#06201a', '#03120e', '#10b981');
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('UPSTREAM OPEN SOURCE LEDGER · AS OF 9 NOV 2026', w / 2, 92);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 62px Georgia, serif';
      ctx.fillText('380 Merged PRs · 28 Repos · 21 Owners', w / 2, 195);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 32px monospace';
      ctx.fillText('code-charity Member  ·  NandhaKishorM/laya (320 PRs)', w / 2, 286);
      ctx.fillStyle = '#d1fae5';
      ctx.font = '26px sans-serif';
      ctx.fillText('Apple · Meta · Microsoft · freeCodeCamp · MDN · OpenClaw · StablyAI', w / 2, 372);
    },
    0xffffff,
  );

  const layaPavilionMat = makeBoardMat(
    'east-laya-pavilion',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#0d231d', '#06130f', '#10b981');
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 32px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NandhaKishorM / laya  ·  NandhaKishorM / vegaml', w / 2, 102);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.fillText('321 Merged PRs', w / 2, 208);
      ctx.fillStyle = '#d1fae5';
      ctx.font = '28px sans-serif';
      ctx.fillText('Fail-Closed Abstention · SHA-256 Map Pin Checks', w / 2, 300);
      ctx.fillText('TypeScript Batch Routing & Engine Parity', w / 2, 355);
    },
    0xffffff,
  );

  const codeCharityMat = makeBoardMat(
    'east-code-charity',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#10242e', '#08131a', '#22d3ee');
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('code-charity GUILD  &  AI AGENT ECOSYSTEM', w / 2, 102);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 46px Georgia, serif';
      ctx.fillText('code-charity Member · 21 Upstream Owners', w / 2, 198);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '27px monospace';
      ctx.fillText('openclaw · andrewyng/openworker · MemPalace', w / 2, 294);
      ctx.fillText('headroomlabs-ai · paperclipai · stablyai/orca', w / 2, 348);
    },
    0xffffff,
  );

  const novaStudioMat = makeBoardMat(
    'east-nova-studio',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#0f2136', '#08121f', '#38bdf8');
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('FULL-TIME ENGINEERING ROLE · 17 JULY 2026 – PRESENT', w / 2, 100);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 52px Georgia, serif';
      ctx.fillText('Nova Software Company Pvt. Ltd.', w / 2, 198);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('Software Developer (Full-Time)', w / 2, 276);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '27px sans-serif';
      ctx.fillText('Shipping core features, production reviews & reliability security', w / 2, 366);
    },
    0xffffff,
  );

  const nepalTelecomMat = makeBoardMat(
    'east-nepal-telecom',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#10242c', '#071419', '#06b6d4');
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NEPAL TELECOM  ·  WIRE LINE DIRECTORATE, CHHAUNI', w / 2, 100);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px Georgia, serif';
      ctx.fillText('Wire Line & Customer Service Intern', w / 2, 198);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 30px monospace';
      ctx.fillText('20 May – 20 Jun 2025  ·  Kathmandu  ·  Ref No. 203', w / 2, 276);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '27px sans-serif';
      ctx.fillText('FTTH / ODN Fiber Splicing · Transmission Mux · DC/UPS Power', w / 2, 366);
    },
    0xffffff,
  );

  const contactDispatchMat = makeBoardMat(
    'east-contact-dispatch',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#2c1210', '#160807', '#f59e0b');
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('KATHMANDU SIGNAL HUB  ·  UTC+05:45 (ASIA/KATHMANDU)', w / 2, 96);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 54px Georgia, serif';
      ctx.fillText('Aashish Kumar Mahato (Ash)', w / 2, 192);
      ctx.fillStyle = '#fed7aa';
      ctx.font = 'bold 32px monospace';
      ctx.fillText('aashishmahato254@gmail.com', w / 2, 278);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '26px sans-serif';
      ctx.fillText('GitHub @aashish254 · LeetCode @aashish124 · YouTube @Altosity', w / 2, 364);
      ctx.fillStyle = '#fde68a';
      ctx.font = '24px sans-serif';
      ctx.fillText('Gaighat & Kathmandu, Nepal  ·  Open to High-Impact Systems Roles', w / 2, 430);
    },
    0xffffff,
  );

  const getProjectScreenMat = (spec: ProjectPavilionSpec): THREE.MeshStandardMaterial =>
    makeBoardMat(
      `east-project-screen-${spec.id}`,
      768,
      512,
      (ctx, w, h) => {
        drawRoundedFrame(ctx, w, h, '#0f172a', '#060a14', spec.accent);
        ctx.fillStyle = spec.accent;
        ctx.font = 'bold 26px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(spec.tag.toUpperCase(), w / 2, 86);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 64px Georgia, serif';
        ctx.fillText(spec.name, w / 2, 184);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 28px monospace';
        ctx.fillText(spec.stack, w / 2, 276);

        // Minimal diagnostic waveform bar
        ctx.strokeStyle = spec.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const px = 96 + (i / 24) * (w - 192);
          const py = 352 + Math.sin(i * 0.9 + spec.name.length) * 22;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '26px sans-serif';
        ctx.fillText(spec.metric, w / 2, 434);
      },
      0xffffff,
    );

  const getOrgSteleMat = (stele: OpenSourceOrgSteleMeta): THREE.MeshStandardMaterial =>
    makeBoardMat(
      `east-org-stele-${stele.id}`,
      512,
      512,
      (ctx, w, h) => {
        drawRoundedFrame(ctx, w, h, '#0e1726', '#070b14', stele.accent);
        ctx.fillStyle = stele.accent;
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${stele.prs} MERGED PR${stele.prs > 1 ? 's' : ''}`, w / 2, 118);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 42px Georgia, serif';
        ctx.fillText(stele.owner, w / 2, 224);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '26px monospace';
        ctx.fillText(stele.repo, w / 2, 316);

        ctx.fillStyle = stele.accent;
        ctx.fillRect(w / 2 - 70, 384, 140, 8);
      },
      0xffffff,
    );

  const getCertPlaqueMat = (
    id: string,
    title: string,
    issuer: string,
    date: string,
    accent: string,
  ): THREE.MeshStandardMaterial =>
    makeBoardMat(
      `east-cert-plaque-${id}`,
      640,
      384,
      (ctx, w, h) => {
        drawRoundedFrame(ctx, w, h, '#131d2e', '#0a101b', accent);
        ctx.fillStyle = accent;
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`CERTIFIED · ${date.toUpperCase()}`, w / 2, 78);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.fillText(title, w / 2, 178);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '26px sans-serif';
        ctx.fillText(issuer, w / 2, 272);
      },
      0xffffff,
    );

  const getChannelPylonMat = (
    id: string,
    title: string,
    handle: string,
    accent: string,
  ): THREE.MeshStandardMaterial =>
    makeBoardMat(
      `east-channel-pylon-${id}`,
      512,
      384,
      (ctx, w, h) => {
        drawRoundedFrame(ctx, w, h, '#1a1210', '#0c0807', accent);
        ctx.fillStyle = accent;
        ctx.font = 'bold 26px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(title.toUpperCase(), w / 2, 112);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.fillText(handle, w / 2, 214);

        ctx.fillStyle = '#fde68a';
        ctx.font = '22px monospace';
        ctx.fillText('DIRECT SIGNAL LINK', w / 2, 304);
      },
      0xffffff,
    );

  return {
    granitePlazaMat,
    slatePlazaMat,
    sandstoneMat,
    brickMat,
    whitePlasterMat,
    copperDomeMat,
    obsidianSteelMat,
    brushedAluminumMat,
    brassMat,
    wroughtIronMat,
    crimsonGateMat,
    emeraldAccentMat,
    cyanAccentMat,
    amberAccentMat,
    violetAccentMat,
    warmLampMat,
    cleanGlassMat,
    windowBayMat,
    clockFaceMat,
    planterLeafMat,
    planterBloomMat,
    terracottaMat,
    quadLawnMat,
    teakWoodMat,
    poolWaterMat,
    crimsonLeafMat,
    vitBannerMat,
    kmssBannerMat,
    eduCurriculumMat,
    eduSystemsMat,
    eduResearchVitMat,
    eduBsafePatentMat,
    eduOriginPatentMat,
    foundryHubMat,
    bsafePatentMat,
    originPatentMat,
    researchPaperMat,
    ossMasterBannerMat,
    layaPavilionMat,
    codeCharityMat,
    novaStudioMat,
    nepalTelecomMat,
    contactDispatchMat,
    botanical: getBotanicalMaterialBundle(textures),
    getProjectScreenMat,
    getOrgSteleMat,
    getCertPlaqueMat,
    getChannelPylonMat,
  };
}
