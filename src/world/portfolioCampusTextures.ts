import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import { OpenSourceOrgSteleMeta, ProjectPavilionSpec } from './portfolioCampusData';
import { BotanicalMaterialBundle, getBotanicalMaterialBundle } from './botanicalCraft';
import { drawNepalTelecomLogo2D } from './nepalTelecomCraft';
import { drawNovaSoftwareLogo2D } from './novaSoftwareCraft';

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
  ossMasterBannerMat: THREE.MeshStandardMaterial;
  layaPavilionMat: THREE.MeshStandardMaterial;
  codeCharityMat: THREE.MeshStandardMaterial;
  novaStudioMat: THREE.MeshStandardMaterial;
  nepalTelecomMat: THREE.MeshStandardMaterial;
  contactDispatchMat: THREE.MeshStandardMaterial;
  botanical: BotanicalMaterialBundle;
  textures: ProceduralTextureSet;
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
      color: 0xc99c4a,
      roughness: 0.38,
      metalness: 0.78,
    }),
  );

  const wroughtIronMat = getCachedMaterial(textures, 'east-iron-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x202731,
      roughness: 0.36,
      metalness: 0.85,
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
      color: 0xfff3cc,
      emissive: 0xffb949,
      emissiveIntensity: 1.88,
      roughness: 0.16,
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
      ctx.fillText('Inspect 8 bespoke kinetic system sculptures across the plaza', w / 2, 424);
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
      ctx.fillText('GITHUB OPEN SOURCE RECORD · 13 DEC 2026', w / 2, 92);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 58px Georgia, serif';
      ctx.fillText('400 External PRs · 32 Repos · 21 Owners', w / 2, 195);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 30px monospace';
      ctx.fillText('434 Total Merged  ·  code-charity Member  ·  locvel Admin', w / 2, 286);
      ctx.fillStyle = '#d1fae5';
      ctx.font = '25px sans-serif';
      ctx.fillText('NandhaKishorM/laya (322) · Meta (18) · Apple (9) · Microsoft (9) · freeCodeCamp (8)', w / 2, 372);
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
      ctx.fillText('323 Merged PRs · 533 Commits', w / 2, 208);
      ctx.fillStyle = '#d1fae5';
      ctx.font = '28px sans-serif';
      ctx.fillText('Lead Outside Contributor · Fail-Closed Abstention & Evals', w / 2, 300);
      ctx.fillText('TypeScript Batch Routing, MCP Tools & Engine Parity', w / 2, 355);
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
      ctx.fillText('JOINED ORGS · code-charity & locvel', w / 2, 102);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.fillText('code-charity Member · locvel Admin', w / 2, 198);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '27px monospace';
      ctx.fillText('code-charity/youtube (#4364) · locvel/voite (4 PRs)', w / 2, 294);
      ctx.fillText('locvel/.github (3 PRs) · 21 Upstream Owners', w / 2, 348);
    },
    0xffffff,
  );

  const novaStudioMat = makeBoardMat(
    'east-nova-studio',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#0e192b', '#070e19', '#dc1e1e');

      // Authentic Scarlet & White/Black Nova Software Company Pvt. Ltd. Crest Badge
      ctx.fillStyle = 'rgba(220, 30, 30, 0.16)';
      ctx.fillRect(42, 66, 210, 380);
      ctx.strokeStyle = 'rgba(220, 30, 30, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(42, 66, 210, 380);
      drawNovaSoftwareLogo2D(ctx, 147, 256, 168, '#dc1e1e');

      ctx.fillStyle = 'rgba(186, 195, 207, 0.40)';
      ctx.fillRect(272, 74, 3, h - 148);

      const textCenterX = 626;
      const maxTextW = 668;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 21px monospace';
      ctx.fillText('FULL-TIME ENGINEERING ROLE · 17 JULY 2026 – PRESENT', textCenterX, 118, maxTextW);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.fillText('Nova Software Company Pvt. Ltd.', textCenterX, 204, maxTextW);
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 29px sans-serif';
      ctx.fillText('Software Developer (Full-Time)', textCenterX, 282, maxTextW);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '23px sans-serif';
      ctx.fillText('Shipping core features, production reviews & reliability security', textCenterX, 366, maxTextW);
    },
    0xffffff,
  );

  const nepalTelecomMat = makeBoardMat(
    'east-nepal-telecom',
    1024,
    512,
    (ctx, w, h) => {
      drawRoundedFrame(ctx, w, h, '#10242c', '#071419', '#06b6d4');

      // Integrated Nepal Telecom Golden Emblem on authentic #003893 Nepal Telecom Blue crest
      ctx.fillStyle = '#003893';
      ctx.fillRect(46, 56, 168, 400);
      ctx.strokeStyle = 'rgba(246, 200, 68, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(46, 56, 168, 400);
      drawNepalTelecomLogo2D(ctx, 130, 348, 76, '#f6c844', '#003893');
      ctx.fillStyle = 'rgba(219, 176, 74, 0.42)';
      ctx.fillRect(228, 66, 3, h - 132);

      const textCenterX = 604;
      const maxTextW = 680;
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 21px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NEPAL TELECOM · WIRE LINE DIRECTORATE, CHHAUNI', textCenterX, 114, maxTextW);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('Wire Line & Customer Service Intern', textCenterX, 206, maxTextW);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('20 May – 20 Jun 2025 · Kathmandu · Ref No. 203', textCenterX, 286, maxTextW);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '23px sans-serif';
      ctx.fillText('FTTH / ODN Fiber Splicing · Transmission Mux · DC/UPS', textCenterX, 370, maxTextW);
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
      `east-project-screen-${spec.id}-v2`,
      1024,
      576,
      (ctx, w, h) => {
        drawRoundedFrame(ctx, w, h, '#0d1524', '#050912', spec.accent);

        // Subtle architectural engineering grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
        ctx.lineWidth = 1;
        for (let gx = 48; gx < w - 48; gx += 48) {
          ctx.beginPath();
          ctx.moveTo(gx, 42);
          ctx.lineTo(gx, h - 42);
          ctx.stroke();
        }
        for (let gy = 48; gy < h - 48; gy += 48) {
          ctx.beginPath();
          ctx.moveTo(42, gy);
          ctx.lineTo(w - 42, gy);
          ctx.stroke();
        }

        // Precision corner framing reticles
        ctx.strokeStyle = spec.accent;
        ctx.lineWidth = 3;
        for (const [cx, cy, sx, sy] of [
          [42, 42, 1, 1],
          [w - 42, 42, -1, 1],
          [42, h - 42, 1, -1],
          [w - 42, h - 42, -1, -1],
        ]) {
          ctx.beginPath();
          ctx.moveTo(cx + sx * 26, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy + sy * 26);
          ctx.stroke();
        }

        ctx.fillStyle = spec.accent;
        ctx.font = 'bold 26px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(spec.tag.toUpperCase(), w / 2, 108);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 78px Georgia, serif';
        ctx.fillText(spec.name, w / 2, 214);

        // Horizontal brass-accent rule
        ctx.fillStyle = 'rgba(201, 156, 74, 0.45)';
        ctx.fillRect(140, 248, w - 280, 2);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 31px monospace';
        ctx.fillText(spec.stack, w / 2, 314);

        // Minimal telemetry waveform trace
        ctx.strokeStyle = spec.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const px = 128 + (i / 32) * (w - 256);
          const py = 400 + Math.sin(i * 0.78 + spec.name.length) * 24;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(spec.metric, w / 2, 494);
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

  const CERT_ORIGINAL_ASSET_URLS: Record<string, string> = {
    ibm: '/assets/aistudio/gen-ai-ibm-watsonx-1400_812a41ee.webp',
    ms: '/assets/aistudio/career-essentials-sysadmin-1400_1ccfe269.webp',
    tata: '/assets/aistudio/tata-genai-data-analytics-1400_692e73aa.webp',
    'deloitte-da': '/assets/aistudio/deloitte-data-analytics-1400_6cde30ba.webp',
    'deloitte-tech': '/assets/aistudio/deloitte-technology-1400_f3be451c.webp',
    'deloitte-cyber': '/assets/aistudio/deloitte-cyber-1400_239082aa.webp',
  };

  const drawMuseumCertBackdrop = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    accent: string,
  ): void => {
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 60, w * 0.5, h * 0.5, w * 0.72);
    bgGrad.addColorStop(0, '#18202c');
    bgGrad.addColorStop(0.68, '#101620');
    bgGrad.addColorStop(1, '#0a0e16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle matte bronze museum passe-partout outer fillet
    ctx.strokeStyle = '#755e38';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);
  };

  const getCertPlaqueMat = (
    id: string,
    title: string,
    issuer: string,
    date: string,
    accent: string,
  ): THREE.MeshStandardMaterial => {
    const key = `east-cert-plaque-${id}-v3`;
    const tex = getCachedTexture(key, () => {
      const w = 1600;
      const h = 1044;
      const [canvas, ctx] = makeCanvas(w, h);

      drawMuseumCertBackdrop(ctx, w, h, accent);

      // Synchronous baseline paper layout (for headless tests & initial decode frame)
      const paperX = 68;
      const paperY = 62;
      const paperW = w - paperX * 2;
      const paperH = h - paperY * 2;
      ctx.fillStyle = '#f8f7f3';
      ctx.fillRect(paperX, paperY, paperW, paperH);
      ctx.strokeStyle = '#755e38';
      ctx.lineWidth = 4;
      ctx.strokeRect(paperX, paperY, paperW, paperH);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 28px monospace';
      ctx.fillText(`${issuer.toUpperCase()}  ·  ${date.toUpperCase()}`, w / 2, paperY + 140, paperW - 120);

      ctx.fillStyle = '#0f172a';
      drawFittedCenteredText(ctx, title, w / 2, paperY + 340, paperW - 140, 'Georgia, serif', 64, 'bold');

      ctx.fillStyle = '#475569';
      ctx.font = '32px Georgia, serif';
      ctx.fillText('Awarded to Aashish Kumar Mahato', w / 2, paperY + 470, paperW - 140);

      ctx.fillStyle = '#64748b';
      ctx.font = '24px sans-serif';
      ctx.fillText('Certificate of Completion', w / 2, paperY + 560, paperW - 140);

      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.needsUpdate = true;

      const assetUrl = CERT_ORIGINAL_ASSET_URLS[id];
      if (assetUrl && typeof Image !== 'undefined') {
        const img = new Image();
        img.onload = () => {
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          if (!iw || !ih) return;

          drawMuseumCertBackdrop(ctx, w, h, accent);

          const padX = 52;
          const padY = 46;
          const maxW = w - padX * 2;
          const maxH = h - padY * 2;
          const scale = Math.min(maxW / iw, maxH / ih);
          const dw = Math.round(iw * scale);
          const dh = Math.round(ih * scale);
          const dx = Math.round((w - dw) * 0.5);
          const dy = Math.round((h - dh) * 0.5);

          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 6;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(dx, dy, dw, dh);
          ctx.restore();

          ctx.drawImage(img, dx, dy, dw, dh);

          ctx.strokeStyle = '#7b643b';
          ctx.lineWidth = 3;
          ctx.strokeRect(dx - 1.5, dy - 1.5, dw + 3, dh + 3);

          t.needsUpdate = true;
        };
        img.src = assetUrl;
      }

      return t;
    });

    return getCachedMaterial(textures, `${key}-mat`, () =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissiveMap: tex,
        emissive: 0xfff8ef,
        emissiveIntensity: 0.14,
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.18,
      }),
    );
  };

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
    ossMasterBannerMat,
    layaPavilionMat,
    codeCharityMat,
    novaStudioMat,
    nepalTelecomMat,
    contactDispatchMat,
    botanical: getBotanicalMaterialBundle(textures),
    textures,
    getProjectScreenMat,
    getOrgSteleMat,
    getCertPlaqueMat,
    getChannelPylonMat,
  };
}
