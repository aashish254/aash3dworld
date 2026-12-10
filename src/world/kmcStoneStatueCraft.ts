import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { addGroundedLeafyShrub } from './botanicalCraft';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

function paintChiselledGranite(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  darkTone = false,
): void {
  const rand = mulberry32(seed);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (darkTone) {
    g.addColorStop(0, '#5a616b');
    g.addColorStop(1, '#464c54');
  } else {
    g.addColorStop(0, '#d7d9dc');
    g.addColorStop(0.6, '#cccfd2');
    g.addColorStop(1, '#bfc3c7');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Mineral mottling
  for (let i = 0; i < 260; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 10 + rand() * 30;
    const base = darkTone ? 72 : 190;
    const v = Math.floor(base + (rand() - 0.5) * 32);
    ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 3}, 0.14)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine salt-and-pepper granite speckles
  const count = Math.floor((w * h) / 32);
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const sz = 1 + rand() * 2;
    const pick = rand();
    if (pick < 0.36) {
      const v = Math.floor((darkTone ? 24 : 52) + rand() * 42);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 4}, 0.45)`;
    } else if (pick < 0.7) {
      const v = Math.floor((darkTone ? 128 : 228) + rand() * 26);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v - 2}, 0.38)`;
    } else {
      const v = Math.floor((darkTone ? 88 : 156) + rand() * 34);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.28)`;
    }
    ctx.fillRect(x, y, sz, sz);
  }
}

function createKmcMonumentMaterials(textures: ProceduralTextureSet) {
  const lightGraniteTex = getCachedTexture('kmc-statue-light-granite-color', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintChiselledGranite(ctx, 512, 512, 6201, false);
    // Crisp ashlar stone block joints
    ctx.fillStyle = 'rgba(54, 58, 64, 0.46)';
    ctx.fillRect(0, 254, 512, 4);
    ctx.fillRect(254, 0, 4, 254);
    ctx.fillRect(126, 258, 4, 254);
    ctx.fillRect(382, 258, 4, 254);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const stoneBumpTex = getCachedTexture('kmc-statue-stone-bump', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(6202);
    ctx.fillStyle = '#848484';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const v = Math.floor(104 + rand() * 56);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  });

  const lightGraniteMat = getCachedMaterial(textures, 'kmc-statue-light-granite-mat', () =>
    new THREE.MeshStandardMaterial({
      map: lightGraniteTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.025,
      roughness: 0.82,
      metalness: 0.06,
    }),
  );

  const darkGraniteTex = getCachedTexture('kmc-statue-dark-granite-color', () => {
    const [c, ctx] = makeCanvas(512, 512);
    paintChiselledGranite(ctx, 512, 512, 6203, true);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const darkGraniteMat = getCachedMaterial(textures, 'kmc-statue-dark-granite-mat', () =>
    new THREE.MeshStandardMaterial({
      map: darkGraniteTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.028,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  // Carved Front Stone Inscription Plaque ("KATHMANDU MODEL SECONDARY SCHOOL / Bagbazar, Kathmandu")
  const frontPlaqueColor = getCachedTexture('kmc-statue-front-plaque-color', () => {
    const [c, ctx] = makeCanvas(1024, 384);
    const [bc, bCtx] = makeCanvas(1024, 384);
    paintChiselledGranite(ctx, 1024, 384, 6310, false);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 384);

    // Chiselled recessed border groove
    ctx.strokeStyle = 'rgba(42, 46, 54, 0.6)';
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, 1024 - 44, 384 - 44);
    ctx.strokeStyle = 'rgba(232, 136, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, 1024 - 64, 384 - 64);

    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 6;
    bCtx.strokeRect(22, 22, 1024 - 44, 384 - 44);

    const drawCarved = (
      text: string,
      y: number,
      font: string,
      fillHex: string,
    ) => {
      ctx.save();
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(18, 22, 28, 0.45)';
      ctx.fillText(text, 515, y + 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillText(text, 511, y - 1);
      ctx.fillStyle = fillHex;
      ctx.fillText(text, 512, y);
      ctx.restore();

      bCtx.save();
      bCtx.font = font;
      bCtx.textAlign = 'center';
      bCtx.textBaseline = 'middle';
      bCtx.fillStyle = '#f5f5f5';
      bCtx.fillText(text, 512, y);
      bCtx.restore();
    };

    drawCarved('KATHMANDU MODEL', 106, 'bold 64px "Arial Narrow", Impact, sans-serif', '#d97706');
    drawCarved('SECONDARY SCHOOL', 184, 'bold 64px "Arial Narrow", Impact, sans-serif', '#d97706');
    drawCarved('Bagbazar, Kathmandu  ·  +2 Science (2020–2022)', 282, 'bold 34px sans-serif', '#1f2937');

    getCachedTexture('kmc-statue-front-plaque-bump', () => {
      const bt = new THREE.CanvasTexture(bc);
      bt.anisotropy = 8;
      bt.needsUpdate = true;
      return bt;
    });

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const frontPlaqueBump = getCachedTexture('kmc-statue-front-plaque-bump', () => {
    const [bc, bCtx] = makeCanvas(1024, 384);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 384);
    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 6;
    bCtx.strokeRect(22, 22, 1024 - 44, 384 - 44);
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillStyle = '#f5f5f5';
    bCtx.font = 'bold 64px "Arial Narrow", Impact, sans-serif';
    bCtx.fillText('KATHMANDU MODEL', 512, 106);
    bCtx.fillText('SECONDARY SCHOOL', 512, 184);
    bCtx.font = 'bold 34px sans-serif';
    bCtx.fillText('Bagbazar, Kathmandu  ·  +2 Science (2020–2022)', 512, 282);
    const bt = new THREE.CanvasTexture(bc);
    bt.anisotropy = 8;
    bt.needsUpdate = true;
    return bt;
  });

  const frontPlaqueMat = getCachedMaterial(textures, 'kmc-statue-front-plaque-mat', () =>
    new THREE.MeshStandardMaterial({
      map: frontPlaqueColor,
      bumpMap: frontPlaqueBump,
      bumpScale: 0.042,
      roughness: 0.74,
      metalness: 0.08,
    }),
  );

  // Stone-textured architectural ribbon materials matching exact KMC logo colors
  const makeRibbonStoneMat = (key: string, hex: number) =>
    getCachedMaterial(textures, key, () =>
      new THREE.MeshStandardMaterial({
        color: hex,
        bumpMap: stoneBumpTex,
        bumpScale: 0.012,
        roughness: 0.48,
        metalness: 0.14,
      }),
    );

  const navyRibbonMat = makeRibbonStoneMat('kmc-ribbon-navy-mat', 0x0b4a8c);
  const cyanRibbonMat = makeRibbonStoneMat('kmc-ribbon-cyan-mat', 0x009cb3);
  const orangeRibbonMat = makeRibbonStoneMat('kmc-ribbon-orange-mat', 0xe88816);
  const ceruleanRibbonMat = makeRibbonStoneMat('kmc-ribbon-cerulean-mat', 0x127d9e);

  const hedgeDeepMat = getCachedMaterial(textures, 'kmc-hedge-deep-mat', () =>
    new THREE.MeshStandardMaterial({ color: 0x356426, roughness: 0.84 }),
  );
  const marigoldMat = getCachedMaterial(textures, 'kmc-marigold-mat', () =>
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.56 }),
  );
  const rhododendronMat = getCachedMaterial(textures, 'kmc-rhododendron-mat', () =>
    new THREE.MeshStandardMaterial({ color: 0xd42652, roughness: 0.56 }),
  );

  return {
    lightGraniteMat,
    darkGraniteMat,
    frontPlaqueMat,
    navyRibbonMat,
    cyanRibbonMat,
    orangeRibbonMat,
    ceruleanRibbonMat,
    hedgeDeepMat,
    marigoldMat,
    rhododendronMat,
  };
}

/**
 * Builds the 4 sculpted 3D beveled ExtrudeGeometry ribbons of the KMC emblem.
 */
function buildKmcLogo3DSculpture(
  darkStoneMat: THREE.Material,
  ribbonMats: {
    navy: THREE.Material;
    cyan: THREE.Material;
    orange: THREE.Material;
    cerulean: THREE.Material;
  },
): THREE.Group {
  const logoGroup = new THREE.Group();

  // 1. Left Navy Chevron ('K' left wing)
  const navyShape = new THREE.Shape();
  navyShape.moveTo(-0.36, 1.44);
  navyShape.lineTo(-0.62, 1.44);
  navyShape.quadraticCurveTo(-0.76, 1.43, -0.88, 1.3);
  navyShape.lineTo(-1.38, 0.72);
  navyShape.lineTo(-0.84, 0.12);
  navyShape.quadraticCurveTo(-0.72, 0.01, -0.58, 0.0);
  navyShape.lineTo(-0.3, 0.0);
  navyShape.lineTo(-0.92, 0.72);
  navyShape.lineTo(-0.36, 1.44);

  // 2. Inner-Left Cyan/Teal Sweeping Ribbon
  const cyanShape = new THREE.Shape();
  cyanShape.moveTo(-0.66, 0.68);
  cyanShape.lineTo(-0.4, 0.68);
  cyanShape.bezierCurveTo(-0.18, 0.67, -0.02, 0.34, 0.2, 0.0);
  cyanShape.lineTo(-0.08, 0.0);
  cyanShape.bezierCurveTo(-0.24, 0.26, -0.4, 0.5, -0.66, 0.68);

  // 3. Center Vibrant Amber-Orange Sweeping Ribbon
  const orangeShape = new THREE.Shape();
  orangeShape.moveTo(-0.32, 1.12);
  orangeShape.lineTo(-0.08, 1.12);
  orangeShape.bezierCurveTo(0.18, 1.11, 0.44, 0.62, 0.78, 0.0);
  orangeShape.lineTo(0.48, 0.0);
  orangeShape.bezierCurveTo(0.18, 0.52, -0.06, 0.92, -0.32, 1.12);

  // 4. Rightmost Tall Ocean Cerulean Sweeping Ribbon
  const ceruleanShape = new THREE.Shape();
  ceruleanShape.moveTo(0.04, 1.44);
  ceruleanShape.lineTo(0.32, 1.44);
  ceruleanShape.bezierCurveTo(0.62, 1.42, 0.96, 0.8, 1.38, 0.0);
  ceruleanShape.lineTo(1.08, 0.0);
  ceruleanShape.bezierCurveTo(0.68, 0.7, 0.34, 1.24, 0.04, 1.44);

  const specs: Array<[THREE.Shape, THREE.Material]> = [
    [navyShape, ribbonMats.navy],
    [cyanShape, ribbonMats.cyan],
    [orangeShape, ribbonMats.orange],
    [ceruleanShape, ribbonMats.cerulean],
  ];

  for (const [shape, mat] of specs) {
    // Solid carved granite backing core so side & rear angles read like chiseled stone
    const coreGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
      curveSegments: 24,
    });
    const coreMesh = new THREE.Mesh(coreGeo, darkStoneMat);
    coreMesh.position.z = -0.18;
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;

    // Front & back proud sculpted colored mineral-stone faces
    const faceGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 24,
    });
    const faceMesh = new THREE.Mesh(faceGeo, mat);
    faceMesh.position.z = -0.21;
    faceMesh.castShadow = true;
    faceMesh.receiveShadow = true;

    logoGroup.add(coreMesh, faceMesh);
  }

  return logoGroup;
}

/**
 * Builds the freestanding sculpted KMC Stone Statue Monument in the NE Quad
 * (strictly open outdoor stone sculpture + landscaped granite plinth, no building).
 */
export function buildKmcStoneStatue(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): THREE.Group {
  const kmcMats = createKmcMonumentMaterials(textures);
  const root = new THREE.Group();
  root.position.set(14.8, 0.1, -16.0);
  root.rotation.y = -0.28;

  // 1. Stepped Chiselled Stone Terrace Base & Landscaped Planter Bed
  const outerApron = new THREE.Mesh(
    new THREE.BoxGeometry(5.3, 0.16, 3.7),
    kmcMats.lightGraniteMat,
  );
  outerApron.position.set(0, 0.08, 0.08);
  outerApron.castShadow = true;
  outerApron.receiveShadow = true;
  root.add(outerApron);

  // Low granite planter curb wrapping terrace edges
  const turfBed = new THREE.Mesh(
    new THREE.BoxGeometry(4.9, 0.14, 3.3),
    mats.quadLawnMat,
  );
  turfBed.position.set(0, 0.19, 0.08);
  turfBed.receiveShadow = true;
  root.add(turfBed);

  // Corner & front grounded Nepalese marigold / rhododendron shrub clusters
  const shrubPositions: Array<[number, number]> = [
    [-2.05, 1.32], [-1.55, 1.42], [1.55, 1.42], [2.05, 1.32],
    [-2.15, -1.05], [2.15, -1.05],
  ];
  shrubPositions.forEach(([sx, sz], idx) => {
    addGroundedLeafyShrub(root, sx, 0.255, sz, 0.54, mats.botanical, 8124 + idx * 31, {
      withMulchMound: true,
      withRocks: false,
      withBorderFerns: true,
      flowerKind: idx % 2 === 0 ? 'marigold' : 'hibiscus',
      flowerCount: 5,
      cardCount: 16,
    });
  });

  // 2. Two-Step Sculpted Dark-Slate & Pale-Granite Memorial Pedestal
  const stepOne = new THREE.Mesh(
    new THREE.BoxGeometry(3.86, 0.38, 1.72),
    kmcMats.darkGraniteMat,
  );
  stepOne.position.set(0, 0.35, -0.05);
  stepOne.castShadow = true;
  stepOne.receiveShadow = true;

  const stepCornice = new THREE.Mesh(
    new THREE.BoxGeometry(3.98, 0.09, 1.84),
    kmcMats.lightGraniteMat,
  );
  stepCornice.position.set(0, 0.585, -0.05);
  stepCornice.castShadow = true;
  root.add(stepOne, stepCornice);

  // Upper carved granite pedestal block holding the stone inscription plaque
  const pedW = 3.18;
  const pedH = 0.88;
  const pedD = 1.32;
  const upperPed = new THREE.Mesh(
    new THREE.BoxGeometry(pedW, pedH, pedD),
    kmcMats.lightGraniteMat,
  );
  upperPed.position.set(0, 0.63 + pedH * 0.5, -0.05);
  upperPed.castShadow = true;
  upperPed.receiveShadow = true;

  const pedCap = new THREE.Mesh(
    new THREE.BoxGeometry(pedW + 0.16, 0.11, pedD + 0.16),
    kmcMats.darkGraniteMat,
  );
  pedCap.position.set(0, 0.63 + pedH + 0.055, -0.05);
  pedCap.castShadow = true;
  root.add(upperPed, pedCap);

  // Front & rear carved stone inscription tablets
  const frontPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.84, 0.74),
    kmcMats.frontPlaqueMat,
  );
  frontPlaque.position.set(0, 0.63 + pedH * 0.5, -0.05 + pedD * 0.5 + 0.01);
  frontPlaque.receiveShadow = true;

  const rearPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.64),
    kmcMats.frontPlaqueMat,
  );
  rearPlaque.position.set(0, 0.63 + pedH * 0.5, -0.05 - pedD * 0.5 - 0.01);
  rearPlaque.rotation.y = Math.PI;
  root.add(frontPlaque, rearPlaque);

  // Low sculpted granite shoulder bolsters flanking left & right of pedestal
  for (const bx of [-1.88, 1.88]) {
    const bolster = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.64, 1.06),
      kmcMats.lightGraniteMat,
    );
    bolster.position.set(bx, 0.63 + 0.32, -0.05);
    bolster.castShadow = true;
    const bCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.08, 1.12),
      kmcMats.darkGraniteMat,
    );
    bCap.position.set(bx, 0.63 + 0.68, -0.05);
    const urnBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.1, 0.16, 12),
      mats.brassMat,
    );
    urnBowl.position.set(bx, 0.63 + 0.8, -0.05);
    root.add(bolster, bCap, urnBowl);
  }

  // 2 Architectural ground uplights aimed at the stone sculpture
  for (const ux of [-1.25, 1.25]) {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.2, 10),
      kmcMats.darkGraniteMat,
    );
    can.position.set(ux, 0.32, 1.24);
    can.rotation.x = -0.35;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), mats.warmLampMat);
    lens.position.set(ux, 0.41, 1.2);
    lens.rotation.x = -Math.PI / 2 - 0.35;
    root.add(can, lens);
  }

  // 3. Sculpted Dark-Granite Saddle Plinth & 3D Extruded KMC Emblem Sculpture
  const saddleBaseY = 0.63 + pedH + 0.11; // 1.62m
  const saddle = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 0.16, 0.72),
    kmcMats.darkGraniteMat,
  );
  saddle.position.set(0, saddleBaseY + 0.08, -0.05);
  saddle.castShadow = true;
  saddle.receiveShadow = true;
  root.add(saddle);

  const kmcLogo3D = buildKmcLogo3DSculpture(kmcMats.darkGraniteMat, {
    navy: kmcMats.navyRibbonMat,
    cyan: kmcMats.cyanRibbonMat,
    orange: kmcMats.orangeRibbonMat,
    cerulean: kmcMats.ceruleanRibbonMat,
  });
  kmcLogo3D.position.set(0, saddleBaseY + 0.15, -0.05);
  kmcLogo3D.scale.set(1.04, 1.04, 1.04);
  root.add(kmcLogo3D);

  return root;
}
