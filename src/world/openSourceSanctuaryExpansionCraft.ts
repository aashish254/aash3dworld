import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial } from './meshOptimization';
import { OPEN_SOURCE_EXPANSION_COURTS, SanctuaryExpansionCourtSpec } from './portfolioCampusData';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { ProceduralTextureSet } from './proceduralTextures';

export interface ExpansionSharedHelpers {
  getAccentMat: (
    textures: ProceduralTextureSet,
    hex: string,
    emissiveIntensity?: number,
    metalness?: number,
    roughness?: number,
  ) => THREE.MeshStandardMaterial;
  getPolishedBrassMat: (textures: ProceduralTextureSet) => THREE.MeshStandardMaterial;
  getHonedBasaltMat: (textures: ProceduralTextureSet) => THREE.MeshStandardMaterial;
  getCharcoalObsidianMat: (textures: ProceduralTextureSet) => THREE.MeshStandardMaterial;
  buildCagedCrystalLantern: (
    textures: ProceduralTextureSet,
    mats: PortfolioCampusMaterials,
    accentMat: THREE.Material,
    scale?: number,
    withGlass?: boolean,
    withPointLight?: boolean,
    metalOverride?: THREE.Material,
    darkOverride?: THREE.Material,
    gentleCrystal?: boolean,
  ) => THREE.Group;
  buildPortalLanternObelisk: (
    textures: ProceduralTextureSet,
    mats: PortfolioCampusMaterials,
    accentMat: THREE.Material,
    obeliskH: number,
  ) => THREE.Group;
  addFramedBoardToGroup: (
    parent: THREE.Group,
    w: number,
    h: number,
    boardMat: THREE.Material,
    frameMat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotY?: number,
    doubleSided?: boolean,
    textures?: ProceduralTextureSet,
  ) => THREE.Group;
  addShiningCrystalCore: (
    parent: THREE.Object3D,
    textures: ProceduralTextureSet,
    accentHex: string,
    radius: number,
    scaleX: number,
    scaleY: number,
    scaleZ: number,
    yOffset?: number,
  ) => THREE.Group;
  drawRoundedPanel: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    topHex: string,
    botHex: string,
    borderHex: string,
  ) => void;
  fitCenterText: (
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxW: number,
    fontFamily: string,
    startPx: number,
    weight?: string,
  ) => void;
}

/**
 * Wall-less paved basalt courtyard deck + perimeter inlay seam for the two
 * Trademark & Attribution Disclaimer sections (no parapet walls, no corner piers, no portal arch).
 */
function buildWallLessSectionPad(
  textures: ProceduralTextureSet,
  spec: SanctuaryExpansionCourtSpec,
  helpers: ExpansionSharedHelpers,
): THREE.Group {
  const g = new THREE.Group();
  const hx = spec.courtHalfX;
  const hz = spec.courtHalfZ;

  const accentMat = helpers.getAccentMat(textures, spec.accent, 0.72, 0.24, 0.22);
  const darkBasalt = helpers.getHonedBasaltMat(textures);

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.045, hz * 2), darkBasalt);
  floorDeck.position.y = 0.022;
  floorDeck.receiveShadow = true;
  g.add(floorDeck);

  const nsTrimW = hx * 2 - 0.98;
  const ewTrimD = hz * 2 - 1.22;
  for (const sz of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(nsTrimW, 0.02, 0.12), accentMat);
    seam.position.set(0, 0.05, sz * (hz - 0.55));
    g.add(seam);
  }
  for (const sx of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, ewTrimD), accentMat);
    seam.position.set(sx * (hx - 0.55), 0.05, 0);
    g.add(seam);
  }

  return g;
}

/**
 * High-Resolution Colossal Trademark & Attribution Disclaimer Board Material
 */
function getMonumentalTrademarkBoardMaterial(
  textures: ProceduralTextureSet,
  accentHex: string,
  helpers: ExpansionSharedHelpers,
): THREE.MeshStandardMaterial {
  const safeAccent = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(textures, `oss-monumental-trademark-board-${safeAccent}-v1`, () => {
    const [c, ctx] = makeCanvas(1536, 960);
    helpers.drawRoundedPanel(ctx, 1536, 960, '#071422', '#030911', accentHex);

    // Subtle telemetry grid
    ctx.strokeStyle = `${accentHex}18`;
    ctx.lineWidth = 1.5;
    for (let x = 52; x < 1484; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 46);
      ctx.lineTo(x, 914);
      ctx.stroke();
    }
    for (let y = 46; y < 914; y += 44) {
      ctx.beginPath();
      ctx.moveTo(52, y);
      ctx.lineTo(1484, y);
      ctx.stroke();
    }

    // Registered trademark emblem shield
    ctx.save();
    ctx.translate(122, 114);
    ctx.fillStyle = '#0d262b';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(44, -34);
    ctx.lineTo(40, 16);
    ctx.quadraticCurveTo(0, 52, 0, 56);
    ctx.quadraticCurveTo(0, 52, -40, 16);
    ctx.lineTo(-44, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('®', 0, 12);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = accentHex;
    helpers.fitCenterText(
      ctx,
      'OPEN SOURCE SANCTUARY · LEGAL & ATTRIBUTION NOTICE',
      198,
      82,
      1280,
      'monospace',
      23,
      'bold',
    );
    ctx.fillStyle = '#ffffff';
    helpers.fitCenterText(
      ctx,
      'Trademark & Attribution Disclaimer',
      198,
      142,
      1280,
      'Georgia, serif',
      54,
      'bold',
    );

    // Card 1: Ownership & Non-Endorsement
    ctx.fillStyle = '#0b1d2f';
    ctx.fillRect(62, 186, 1412, 294);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(62, 186, 1412, 294);

    ctx.fillStyle = '#112f38';
    ctx.fillRect(64, 188, 1408, 56);
    ctx.fillStyle = accentHex;
    ctx.fillRect(64, 188, 14, 56);
    ctx.fillStyle = '#e0f2fe';
    helpers.fitCenterText(
      ctx,
      'TRADEMARK OWNERSHIP · IDENTIFICATION PURPOSE ONLY',
      102,
      225,
      1330,
      'monospace',
      22,
      'bold',
    );

    ctx.fillStyle = '#f8fafc';
    const para1Lines = [
      'All product names, logos, and brands displayed in this experience are the property',
      'of their respective owners. They are used strictly for identification purposes to',
      'showcase verified, merged open-source contributions and do not imply',
      'endorsement, sponsorship, affiliation, or employment.',
    ];
    para1Lines.forEach((line, idx) => {
      helpers.fitCenterText(ctx, line, 102, 292 + idx * 46, 1330, 'sans-serif', 32, '600');
    });

    // Card 2: Removal / Update Contact Notice
    ctx.fillStyle = '#0e1b30';
    ctx.fillRect(62, 502, 1412, 228);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(62, 502, 1412, 228);

    ctx.fillStyle = '#122b49';
    ctx.fillRect(64, 504, 1408, 52);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(64, 504, 14, 52);
    ctx.fillStyle = '#cffafe';
    helpers.fitCenterText(
      ctx,
      'ORGANIZATION REPRESENTATIVE? PROMPT LOGO REMOVAL OR UPDATE',
      102,
      539,
      1330,
      'monospace',
      21,
      'bold',
    );

    ctx.fillStyle = '#e2e8f0';
    const para2Lines = [
      'If you represent any of these organizations and would like a logo removed or',
      'updated, please reach out through my email or any of the social links listed',
      'in the Contact section, and I will promptly comply.',
    ];
    para2Lines.forEach((line, idx) => {
      helpers.fitCenterText(ctx, line, 102, 604 + idx * 45, 1330, 'sans-serif', 31, '600');
    });

    // Card 3: Contact Details Strip
    ctx.fillStyle = '#081322';
    ctx.fillRect(62, 754, 1412, 160);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 754, 1412, 160);

    ctx.fillStyle = '#fbbf24';
    helpers.fitCenterText(ctx, 'EMAIL', 102, 804, 150, 'monospace', 22, 'bold');
    ctx.fillStyle = '#ffffff';
    helpers.fitCenterText(ctx, 'aashishmahato254@gmail.com', 252, 804, 560, 'monospace', 24, 'bold');

    ctx.fillStyle = '#38bdf8';
    helpers.fitCenterText(ctx, 'GITHUB', 824, 804, 140, 'monospace', 22, 'bold');
    ctx.fillStyle = '#e0f2fe';
    helpers.fitCenterText(ctx, 'github.com/aashish254', 964, 804, 460, 'monospace', 23, 'bold');

    ctx.fillStyle = '#38bdf8';
    helpers.fitCenterText(ctx, 'LINKEDIN', 102, 854, 150, 'monospace', 21, 'bold');
    ctx.fillStyle = '#e0f2fe';
    helpers.fitCenterText(
      ctx,
      'linkedin.com/in/aashish-mahato-572611257',
      252,
      854,
      560,
      'monospace',
      21,
      'bold',
    );

    ctx.fillStyle = '#34d399';
    helpers.fitCenterText(ctx, 'CONTACT PLAZA', 824, 854, 210, 'monospace', 21, 'bold');
    ctx.fillStyle = '#d1fae5';
    helpers.fitCenterText(ctx, 'aashishkumarmahato.com.np', 1044, 854, 400, 'monospace', 21, 'bold');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    helpers.fitCenterText(
      ctx,
      'ALL TRADEMARKS & LOGOS REMAIN PROPERTY OF THEIR RESPECTIVE OWNERS',
      768,
      896,
      1360,
      'monospace',
      17,
      'bold',
    );

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.22,
    });
  });
}

/**
 * Massive Monumental Trademark & Attribution Disclaimer Structure (~8.8m tall, matching PR/Org monuments)
 * Aligned squarely toward the West Main Gate (-87.5, 0) via spec.rotY.
 */
function buildMonumentalDisclaimerStructure(
  parent: THREE.Group,
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  spec: SanctuaryExpansionCourtSpec,
  helpers: ExpansionSharedHelpers,
  animatedNodes: THREE.Object3D[],
): void {
  const darkBasalt = helpers.getHonedBasaltMat(textures);
  const obsidianMat = helpers.getCharcoalObsidianMat(textures);
  const cleanBrass = helpers.getPolishedBrassMat(textures);
  const accentMat = helpers.getAccentMat(textures, spec.accent, 0.88, 0.24, 0.18);
  const goldMat = helpers.getAccentMat(textures, '#fbbf24', 0.72, 0.28, 0.2);

  const monument = new THREE.Group();
  monument.position.set(0, 0.04, 0);
  monument.rotation.y = spec.rotY;

  // 1. Three-tier Monumental Basalt & Champagne-Brass Stepped Dais (7.6m x 3.5m base, 1.38m pedestal)
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.30, 3.5), darkBasalt);
  step1.position.y = 0.15;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const seam1 = new THREE.Mesh(new THREE.BoxGeometry(7.38, 0.045, 3.28), accentMat);
  seam1.position.y = 0.32;

  const step2 = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.34, 2.7), obsidianMat);
  step2.position.y = 0.51;
  step2.castShadow = true;
  step2.receiveShadow = true;

  const brassPlinthCap = new THREE.Mesh(new THREE.BoxGeometry(7.14, 0.09, 2.84), cleanBrass);
  brassPlinthCap.position.y = 0.72;

  const subBoardPedestal = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.58, 1.12), darkBasalt);
  subBoardPedestal.position.y = 1.05;
  subBoardPedestal.castShadow = true;

  const subBoardCap = new THREE.Mesh(new THREE.BoxGeometry(6.28, 0.10, 1.26), cleanBrass);
  subBoardCap.position.y = 1.39;

  monument.add(step1, seam1, step2, brassPlinthCap, subBoardPedestal, subBoardCap);

  // 4 Corner Dais Lantern Bollards
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.58, 12), cleanBrass);
      ped.position.set(sx * 3.3, 1.03, sz * 1.22);
      const lantern = helpers.buildCagedCrystalLantern(textures, mats, accentMat, 0.9, true);
      lantern.position.set(sx * 3.3, 1.32, sz * 1.22);
      monument.add(ped, lantern);
    }
  }

  // 2. Twin Fluted Flanking Cathedral Pylons + Flying Buttress Braces rising to y = 6.7m
  for (const sx of [-1, 1] as const) {
    const px = sx * 3.32;
    const pylonBase = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.40, 0.78), cleanBrass);
    pylonBase.position.set(px, 0.95, 0);
    const pylonBody = new THREE.Mesh(new THREE.BoxGeometry(0.50, 5.4, 0.58), darkBasalt);
    pylonBody.position.set(px, 3.82, 0);
    pylonBody.castShadow = true;

    const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.09, 4.95, 0.62), accentMat);
    inlay.position.set(px, 3.82, 0);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.56, 5.1, 0.15), mats.brushedAluminumMat);
    rib.position.set(px, 3.82, 0);
    const pylonCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.20, 0.78), cleanBrass);
    pylonCap.position.set(px, 6.62, 0);

    const spireLantern = helpers.buildCagedCrystalLantern(textures, mats, accentMat, 1.22, true);
    spireLantern.position.set(px, 6.72, 0);

    // Swept Flying Buttress Arch supporting outer flank
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 3.55, 1.12, 0),
      new THREE.Vector3(sx * 3.96, 3.0, 0),
      new THREE.Vector3(sx * 3.42, 5.15, 0),
    ]);
    const brace = new THREE.Mesh(
      new THREE.TubeGeometry(braceCurve, 20, 0.115, 8, false),
      cleanBrass,
    );
    brace.castShadow = true;

    monument.add(pylonBase, pylonBody, inlay, rib, pylonCap, spireLantern, brace);
  }

  // 3. Colossal Double-Sided Illuminated Trademark & Attribution Board (6.0m x 3.85m, center y = 3.58m)
  const boardMat = getMonumentalTrademarkBoardMaterial(textures, spec.accent, helpers);
  helpers.addFramedBoardToGroup(
    monument,
    6.0,
    3.85,
    boardMat,
    cleanBrass,
    0,
    3.58,
    0,
    0,
    true,
    textures,
  );

  // 4. Architectural Entablature Arch Beam + Front/Rear Gallery Picture-Light Hoods
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.36, 0.62), darkBasalt);
  entablature.position.y = 5.92;
  entablature.castShadow = true;
  const entabTrim = new THREE.Mesh(new THREE.BoxGeometry(7.52, 0.13, 0.70), cleanBrass);
  entabTrim.position.y = 6.16;
  const entabGlow = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.055, 0.66), accentMat);
  entabGlow.position.y = 5.72;
  monument.add(entablature, entabTrim, entabGlow);

  for (const sz of [-1, 1] as const) {
    for (const lxOff of [-2.05, -0.68, 0.68, 2.05] as const) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.04, 10), cleanBrass);
      flange.rotation.x = Math.PI / 2;
      flange.position.set(lxOff, 5.92, sz * 0.32);
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lxOff, 5.92, sz * 0.30),
        new THREE.Vector3(lxOff, 6.02, sz * 0.68),
        new THREE.Vector3(lxOff, 5.68, sz * 0.82),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.026, 8, false), cleanBrass);
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.075, 0.44, 10), cleanBrass);
      hood.rotation.z = Math.PI / 2;
      hood.position.set(lxOff, 5.68, sz * 0.82);
      monument.add(flange, arm, hood);
    }
  }

  // 5. Kinetic Sovereign Registered-Trademark Crown Crest (y = 7.45m..8.8m)
  const crestPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.66, 0.40, 12), cleanBrass);
  crestPedestal.position.y = 6.42;
  monument.add(crestPedestal);

  const crestRotator = new THREE.Group();
  crestRotator.position.set(0, 7.62, 0);
  crestRotator.userData.noMerge = true;
  crestRotator.userData.noSpin = true;

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 12, 36), cleanBrass);
  const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.045, 10, 32), accentMat);
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.038, 10, 36), goldMat);
  orbitRing.rotation.x = Math.PI / 3;
  const centerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), accentMat);
  const centerTrim = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), mats.brushedAluminumMat);

  crestRotator.add(outerRing, innerHalo, orbitRing, centerCore, centerTrim);
  crestRotator.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    crestRotator.rotation.y = t * 0.45;
    orbitRing.rotation.z = t * 0.65;
  };
  monument.add(crestRotator);
  animatedNodes.push(crestRotator);

  parent.add(monument);
}

export function buildOpenSourceExpansionCourts(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  helpers: ExpansionSharedHelpers,
): { group: THREE.Group; animatedNodes: THREE.Object3D[] } {
  const root = new THREE.Group();
  const animatedNodes: THREE.Object3D[] = [];

  for (const spec of OPEN_SOURCE_EXPANSION_COURTS) {
    const courtGroup = new THREE.Group();
    courtGroup.position.set(spec.lx, 0.1, spec.lz);

    courtGroup.add(buildWallLessSectionPad(textures, spec, helpers));
    buildMonumentalDisclaimerStructure(courtGroup, textures, mats, spec, helpers, animatedNodes);

    root.add(courtGroup);
  }

  return { group: root, animatedNodes };
}
