import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';

export interface StratMateMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  roseGlass: THREE.MeshPhysicalMaterial;
  cyanGlass: THREE.MeshPhysicalMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
}

export interface StratMateBuildOptions {
  textures: ProceduralTextureSet;
  bundle: StratMateMaterialBundle;
  accentMat: THREE.MeshStandardMaterial;
  roseAlloy: THREE.MeshStandardMaterial;
  cyanAccentMat: THREE.MeshStandardMaterial;
  amberAccentMat: THREE.MeshStandardMaterial;
  emeraldAccentMat: THREE.MeshStandardMaterial;
  stageZ: number;
  faceDir: number;
  makeChamferedSlab: (
    halfW: number,
    halfD: number,
    chamfer: number,
    height: number,
    bevel?: number,
  ) => THREE.BufferGeometry;
  addAnimatedGroup: (
    node: THREE.Object3D,
    onUpdate: (env: { elapsed: number }) => void,
  ) => void;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _tmpPt = new THREE.Vector3();

function makeStrutBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radiusTop: number,
  radiusBottom: number,
  radialSegments: number,
  mat: THREE.Material,
): THREE.Mesh {
  _vDir.subVectors(b, a);
  const len = _vDir.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, Math.max(0.001, len), radialSegments),
    mat,
  );
  _vMid.addVectors(a, b).multiplyScalar(0.5);
  mesh.position.copy(_vMid);
  if (len > 0.0001) {
    _vDir.multiplyScalar(1 / len);
    mesh.quaternion.setFromUnitVectors(UP_AXIS, _vDir);
  }
  return mesh;
}

/**
 * Etched tactical hex sector tile texture (top face of each war-table hex cell).
 */
function getHexTileMat(
  textures: ProceduralTextureSet,
  sectorCode: string,
  accentHex: string,
  isCenter: boolean,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`stratmate-hex-${sectorCode}-v1`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const cx = 128;
    const cy = 128;

    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 128);
    bg.addColorStop(0.0, isCenter ? '#3a1230' : '#181022');
    bg.addColorStop(0.65, '#0e0a16');
    bg.addColorStop(1.0, '#06050c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle radar rings + crosshairs
    ctx.strokeStyle = isCenter ? 'rgba(244, 114, 182, 0.48)' : 'rgba(244, 114, 182, 0.24)';
    ctx.lineWidth = 2;
    for (const r of [38, 70, 102]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(217, 179, 108, 0.26)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, 18);
    ctx.lineTo(cx, 238);
    ctx.moveTo(18, cy);
    ctx.lineTo(238, cy);
    ctx.stroke();

    // Accent corner chevron bracket
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, isCenter ? 84 : 78, -0.45, 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, isCenter ? 84 : 78, Math.PI - 0.45, Math.PI + 0.45);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fdf2f8';
    ctx.fillText(sectorCode, cx, cy + (isCenter ? 54 : 50));

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `stratmate-hex-mat-${sectorCode}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: isCenter ? 0.42 : 0.28,
      roughness: 0.24,
      metalness: 0.42,
    }),
  );
}

/**
 * Miniature Expo / React Native mobile phone screen showing a live UTC alliance schedule grid.
 */
function getMobileSlateScreenMat(
  textures: ProceduralTextureSet,
  id: 'left' | 'right',
  title: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`stratmate-mobile-${id}-v1`, () => {
    const [c, ctx] = makeCanvas(160, 256);
    ctx.fillStyle = '#090714';
    ctx.fillRect(0, 0, 160, 256);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 152, 248);

    // Header status bar
    ctx.fillStyle = '#1e102a';
    ctx.fillRect(8, 8, 144, 34);
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fce7f3';
    ctx.fillText(title, 80, 26);

    // Gantt / UTC timezone conflict-solver bars
    const rows: Array<[number, number, number, string]> = [
      [58, 18, 84, '#f472b6'],
      [88, 42, 92, '#22d3ee'],
      [118, 22, 62, '#34d399'],
      [148, 60, 76, '#f59e0b'],
      [178, 16, 118, '#f472b6'],
      [208, 38, 80, '#22d3ee'],
    ];
    for (const [ry, rx, rw, col] of rows) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(14, ry, 132, 18);
      ctx.fillStyle = col;
      ctx.fillRect(rx, ry + 2, rw, 14);
    }

    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f9a8d4';
    ctx.fillText('NEON SYNC · LIVE', 80, 239);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `stratmate-mobile-mat-${id}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.30,
    }),
  );
}

function getUtcBadgeMat(
  textures: ProceduralTextureSet,
  label: string,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`stratmate-utc-${label}-v1`, () => {
    const [c, ctx] = makeCanvas(160, 64);
    ctx.fillStyle = '#120918';
    ctx.fillRect(0, 0, 160, 64);
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 150, 54);
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f9a8d4';
    ctx.fillText(label, 80, 33);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `stratmate-utc-mat-${label}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xf472b6,
      emissiveIntensity: 0.36,
      roughness: 0.28,
      metalness: 0.38,
    }),
  );
}

function getStratMateNameplateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('stratmate-nameplate-v1', () => {
    const [c, ctx] = makeCanvas(448, 108);
    ctx.fillStyle = '#110818';
    ctx.fillRect(0, 0, 448, 108);
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 436, 96);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 420, 80);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 27px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f9a8d4';
    ctx.fillText('STRATMATE · EXPO RN', 224, 41);
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f3d9a4';
    ctx.fillText('ALLIANCE TACTICAL PLANNER', 224, 74);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'stratmate-nameplate-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xf472b6,
      emissiveIntensity: 0.38,
      roughness: 0.26,
      metalness: 0.42,
    }),
  );
}

function getUplinkBeamMat(textures: ProceduralTextureSet): THREE.MeshBasicMaterial {
  const tex = getCachedTexture('stratmate-uplink-beam-v1', () => {
    const [c, ctx] = makeCanvas(32, 128);
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.48)');
    grad.addColorStop(0.75, 'rgba(255,255,255,0.52)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

  return getCachedMaterial(textures, 'stratmate-uplink-beam-mat-v1', () =>
    new THREE.MeshBasicMaterial({
      map: tex,
      color: 0xf472b6,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

/**
 * Builds the ultra-detailed StratMate Orbital Alliance Command War-Table & Synchronized UTC Relay.
 * Grounded flush at y = 0 inside the returned group placed at the dais top (y = 0.49).
 * Strictly contained inside StratMate's stageGlow inner radius (R = 2.216) for zero clipping.
 */
export function buildStratMateMonument(court: THREE.Group, opts: StratMateBuildOptions): void {
  const {
    textures,
    bundle: b,
    accentMat,
    roseAlloy,
    cyanAccentMat,
    amberAccentMat,
    emeraldAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab,
    addAnimatedGroup,
  } = opts;

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const nameplateMat = getStratMateNameplateMat(textures);
  const uplinkMat = getUplinkBeamMat(textures);

  // =========================================================================
  // 1. STEPPED HEX-COMMAND PLINTH, NEON SYNC SUMP & HYDRAULIC TILT PEDESTAL
  //    Strictly R <= 1.88 < stageGlow inner safe radius (2.216)!
  // =========================================================================
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.66, 0.14, 12), b.gunmetal);
  basePlate.position.y = 0.07;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  const baseBrass = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.036, 8, 36), b.brass);
  baseBrass.rotation.x = Math.PI / 2;
  baseBrass.position.y = 0.145;
  const baseCopper = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.022, 6, 36), b.copper);
  baseCopper.rotation.x = Math.PI / 2;
  baseCopper.position.y = 0.022;
  g.add(basePlate, baseBrass, baseCopper);

  // 12 Hex Perimeter Anchor Bolts
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.044, 6), b.titanium);
    bolt.position.set(Math.cos(a) * 1.44, 0.155, Math.sin(a) * 1.44);
    g.add(bolt);
  }

  // Sculpted ribbed hexagonal command pedestal housing an exposed Neon Postgres Sync Core
  const pedLower = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 0.28, 6), b.basalt);
  pedLower.position.y = 0.28;
  pedLower.castShadow = true;
  const pedGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.36, 12), b.roseGlass);
  pedGlass.position.y = 0.60;
  pedGlass.renderOrder = 2;
  const neonCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
  neonCore.userData.noMerge = true;
  neonCore.position.y = 0.60;
  const neonRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.020, 8, 24), cyanAccentMat);
  neonRing.userData.noMerge = true;
  neonRing.rotation.x = Math.PI / 2;
  neonRing.position.y = 0.60;
  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.20, 6), b.gunmetal);
  pedCap.position.y = 0.88;
  const pedTrim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.032, 6, 6), b.brass);
  pedTrim.rotation.x = Math.PI / 2;
  pedTrim.rotation.z = Math.PI / 6;
  pedTrim.position.y = 0.42;
  g.add(pedLower, pedGlass, neonCore, neonRing, pedCap, pedTrim);

  // 6 vertical machined brass structural corner ribs wrapping the Neon core chamber
  for (let ri = 0; ri < 6; ri++) {
    const ra = (ri / 6) * Math.PI * 2 + Math.PI / 6;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.46, 6), b.brass);
    rib.position.set(Math.cos(ra) * 0.58, 0.60, Math.sin(ra) * 0.58);
    g.add(rib);
  }

  // 4 Copper/Brass hydraulic pitch actuators computed to terminate flush on tableTilt's underside (y = 1.18, Rx = -0.22)
  const tiltSin = Math.sin(0.22);
  const tiltCos = Math.cos(0.22);
  const underLocalY = -0.065;
  const attachAtTable = (ax: number, az: number): THREE.Vector3 =>
    new THREE.Vector3(
      ax,
      1.18 + underLocalY * tiltCos + az * tiltSin,
      -underLocalY * tiltSin + az * tiltCos,
    );
  for (const sx of [-1, 1]) {
    const frontTop = attachAtTable(sx * 0.56, 0.72);
    const rearTop = attachAtTable(sx * 0.56, -0.72);
    const frontClevis = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), b.brass);
    frontClevis.position.copy(frontTop);
    const rearClevis = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), b.brass);
    rearClevis.position.copy(rearTop);
    g.add(
      makeStrutBetween(new THREE.Vector3(sx * 0.48, 0.42, 0.36), frontTop, 0.026, 0.036, 8, b.copper),
      makeStrutBetween(new THREE.Vector3(sx * 0.48, 0.42, -0.36), rearTop, 0.026, 0.036, 8, b.brass),
      frontClevis,
      rearClevis,
    );
  }

  // Front angled brass & obsidian nameplate plaque (face strictly proud of brass backing!)
  const plateG = new THREE.Group();
  plateG.position.set(0, 0.46, 1.44);
  plateG.rotation.x = -0.36;
  const pBack = new THREE.Mesh(makeChamferedSlab(0.46, 0.125, 0.03, 0.04, 0.008), b.brass);
  pBack.rotation.x = Math.PI / 2;
  pBack.position.z = -0.02;
  const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.21), nameplateMat);
  pFace.position.z = 0.024;
  plateG.add(pBack, pFace);
  const stemL = makeStrutBetween(
    new THREE.Vector3(-0.30, 0.12, 1.40),
    new THREE.Vector3(-0.30, 0.44, 1.42),
    0.022,
    0.026,
    8,
    b.gunmetal,
  );
  const stemR = makeStrutBetween(
    new THREE.Vector3(0.30, 0.12, 1.40),
    new THREE.Vector3(0.30, 0.44, 1.42),
    0.022,
    0.026,
    8,
    b.gunmetal,
  );
  g.add(plateG, stemL, stemR);

  // =========================================================================
  // 2. TILTED HOLOGRAPHIC HEX-GRID WAR-TABLE, UTC RING & MOBILE SLATES
  // =========================================================================
  const tableTilt = new THREE.Group();
  tableTilt.position.y = 1.18;
  tableTilt.rotation.x = -0.22;
  g.add(tableTilt);

  // Beveled under-table machined truss platter backing so underside looks detailed from every angle
  const underDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.24, 0.08, 12), b.gunmetal);
  underDeck.position.y = -0.02;
  underDeck.castShadow = true;
  const underRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.030, 6, 24), b.copper);
  underRing.rotation.x = Math.PI / 2;
  underRing.position.y = -0.04;
  tableTilt.add(underDeck, underRing);

  // Dual-Track Rotating Brass UTC Timezone Azimuth Ring with 24 ticks & cardinal UTC plaques
  const azimuthGroup = new THREE.Group();
  azimuthGroup.userData.noMerge = true;
  azimuthGroup.position.y = 0.08;
  const azimuthOuter = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.036, 8, 44), b.brass);
  azimuthOuter.rotation.x = Math.PI / 2;
  const azimuthInner = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.022, 6, 40), b.titanium);
  azimuthInner.rotation.x = Math.PI / 2;
  azimuthGroup.add(azimuthOuter, azimuthInner);
  for (let ai = 0; ai < 24; ai++) {
    const a = (ai / 24) * Math.PI * 2;
    const major = ai % 6 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(major ? 0.046 : 0.022, major ? 0.068 : 0.038, major ? 0.14 : 0.08),
      major ? accentMat : b.copper,
    );
    tick.position.set(Math.cos(a) * 1.50, 0.01, Math.sin(a) * 1.50);
    tick.rotation.y = -a + Math.PI / 2;
    azimuthGroup.add(tick);
  }
  const utcLabels: Array<[number, string]> = [
    [Math.PI * 0.5, 'UTC 00'],
    [0, 'UTC 06'],
    [-Math.PI * 0.5, 'UTC 12'],
    [Math.PI, 'UTC 18'],
  ];
  for (const [ua, label] of utcLabels) {
    const uG = new THREE.Group();
    uG.position.set(Math.cos(ua) * 1.62, 0.06, Math.sin(ua) * 1.62);
    uG.rotation.y = -ua + Math.PI / 2;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.11, 0.022), b.gunmetal);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.098), getUtcBadgeMat(textures, label));
    face.position.z = 0.013;
    uG.add(back, face);
    azimuthGroup.add(uG);
  }
  tableTilt.add(azimuthGroup);

  // 7 Bespoke Etched Tactical Hex Sector Tiles with Multi-Part Role Totems!
  const hexSpecs: Array<{
    x: number;
    z: number;
    h: number;
    code: string;
    hex: string;
    roleMat: THREE.MeshStandardMaterial;
    hasTotem: boolean;
  }> = [
    { x: 0, z: 0, h: 0.22, code: 'HQ-00', hex: '#f472b6', roleMat: accentMat, hasTotem: true },
    { x: 0.88, z: 0, h: 0.15, code: 'ALP-1', hex: '#22d3ee', roleMat: cyanAccentMat, hasTotem: true },
    { x: -0.88, z: 0, h: 0.15, code: 'BRV-2', hex: '#34d399', roleMat: emeraldAccentMat, hasTotem: true },
    { x: 0.44, z: 0.76, h: 0.17, code: 'CHR-3', hex: '#f59e0b', roleMat: amberAccentMat, hasTotem: true },
    { x: -0.44, z: 0.76, h: 0.13, code: 'DLT-4', hex: '#f472b6', roleMat: accentMat, hasTotem: false },
    { x: 0.44, z: -0.76, h: 0.13, code: 'ECH-5', hex: '#22d3ee', roleMat: cyanAccentMat, hasTotem: false },
    { x: -0.44, z: -0.76, h: 0.17, code: 'APX-6', hex: '#f472b6', roleMat: accentMat, hasTotem: true },
  ];

  const syncCurves: THREE.CatmullRomCurve3[] = [];
  const totemGems: THREE.Mesh[] = [];

  for (let hi = 0; hi < hexSpecs.length; hi++) {
    const hs = hexSpecs[hi];
    const isCenter = hi === 0;
    const tileBody = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, hs.h, 6), b.obsidianGlass);
    tileBody.position.set(hs.x, hs.h * 0.5, hs.z);
    const tileTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.44, 6),
      getHexTileMat(textures, hs.code, hs.hex, isCenter),
    );
    tileTop.rotation.x = -Math.PI / 2;
    tileTop.rotation.z = Math.PI / 6;
    tileTop.position.set(hs.x, hs.h + 0.008, hs.z);
    const edge = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.024, 6, 6),
      isCenter ? accentMat : b.brass,
    );
    edge.rotation.x = Math.PI / 2;
    edge.rotation.z = Math.PI / 6;
    edge.position.set(hs.x, hs.h + 0.012, hs.z);
    tableTilt.add(tileBody, tileTop, edge);

    if (hs.hasTotem) {
      if (isCenter) {
        // Ornate 6-buttressed Command HQ Citadel with window slits, corner masts, brass cradle claws & micro-halo
        const hqPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 6), b.gunmetal);
        hqPlinth.position.set(hs.x, hs.h + 0.03, hs.z);
        const hqBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.14, 6), b.brass);
        hqBase.position.set(hs.x, hs.h + 0.13, hs.z);
        const hqDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.175, 0.16, 6), b.titanium);
        hqDeck.position.set(hs.x, hs.h + 0.27, hs.z);
        const hqCollar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 18), b.brass);
        hqCollar.rotation.x = Math.PI / 2;
        hqCollar.position.set(hs.x, hs.h + 0.35, hs.z);
        const hqLightRing = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.010, 6, 18), accentMat);
        hqLightRing.rotation.x = Math.PI / 2;
        hqLightRing.position.set(hs.x, hs.h + 0.365, hs.z);
        const hqGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), accentMat);
        hqGem.userData.noMerge = true;
        hqGem.position.set(hs.x, hs.h + 0.56, hs.z);
        const hqMicroRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.010, 6, 20), b.brass);
        hqMicroRing.position.set(hs.x, hs.h + 0.56, hs.z);
        hqMicroRing.rotation.x = Math.PI / 2.6;
        totemGems.push(hqGem);
        tableTilt.add(hqPlinth, hqBase, hqDeck, hqCollar, hqLightRing, hqGem, hqMicroRing);
        // 4 curved brass claw prongs cradling the HQ crystal + 4 corner micro-antenna masts
        for (let ma = 0; ma < 4; ma++) {
          const ang = (ma / 4) * Math.PI * 2 + Math.PI / 4;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.24, 6), b.copper);
          mast.position.set(hs.x + ca * 0.20, hs.h + 0.22, hs.z + sa * 0.20);
          const mastTip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), accentMat);
          mastTip.position.set(hs.x + ca * 0.20, hs.h + 0.35, hs.z + sa * 0.20);
          const claw = makeStrutBetween(
            new THREE.Vector3(hs.x + ca * 0.14, hs.h + 0.36, hs.z + sa * 0.14),
            new THREE.Vector3(hs.x + ca * 0.16, hs.h + 0.54, hs.z + sa * 0.16),
            0.010,
            0.014,
            6,
            b.brass,
          );
          tableTilt.add(mast, mastTip, claw);
        }
      } else {
        // Ultra-Detailed Squad Tactical Unit Totem (stepped base + fluted turret + 4 crystal cradle prongs + mini radar dish)
        const pFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.06, 8), b.gunmetal);
        pFoot.position.set(hs.x, hs.h + 0.03, hs.z);
        const pBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.012, 6, 18), hs.roleMat);
        pBaseRing.rotation.x = Math.PI / 2;
        pBaseRing.position.set(hs.x, hs.h + 0.062, hs.z);
        const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.105, 0.23, 8), roseAlloy);
        pBody.position.set(hs.x, hs.h + 0.175, hs.z);
        const pCollar = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.014, 6, 16), b.brass);
        pCollar.rotation.x = Math.PI / 2;
        pCollar.position.set(hs.x, hs.h + 0.29, hs.z);
        const pHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.080, 0), hs.roleMat);
        pHead.userData.noMerge = true;
        pHead.position.set(hs.x, hs.h + 0.44, hs.z);
        // 4 fine vertical titanium emitter prongs holding the role crystal cleanly above the collar
        for (let pi = 0; pi < 4; pi++) {
          const pa = (pi / 4) * Math.PI * 2;
          const prong = makeStrutBetween(
            new THREE.Vector3(hs.x + Math.cos(pa) * 0.075, hs.h + 0.29, hs.z + Math.sin(pa) * 0.075),
            new THREE.Vector3(hs.x + Math.cos(pa) * 0.062, hs.h + 0.42, hs.z + Math.sin(pa) * 0.062),
            0.007,
            0.010,
            6,
            b.titanium,
          );
          tableTilt.add(prong);
        }
        // Angled miniature parabolic comms dish on brass boom
        const dishStem = makeStrutBetween(
          new THREE.Vector3(hs.x + 0.06, hs.h + 0.19, hs.z),
          new THREE.Vector3(hs.x + 0.135, hs.h + 0.27, hs.z),
          0.010,
          0.010,
          6,
          b.brass,
        );
        const miniDish = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.032, 10, 1, true), b.titanium);
        miniDish.position.set(hs.x + 0.145, hs.h + 0.28, hs.z);
        miniDish.rotation.z = -0.9;
        miniDish.rotation.y = Math.PI * 0.25;
        totemGems.push(pHead);
        tableTilt.add(pFoot, pBaseRing, pBody, pCollar, pHead, dishStem, miniDish);

        // Luminous curved alliance broadcast arc linking HQ → active squad sector!
        const arc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, hexSpecs[0].h + 0.56, 0),
          new THREE.Vector3(hs.x * 0.5, Math.max(hexSpecs[0].h, hs.h) + 0.92, hs.z * 0.5),
          new THREE.Vector3(hs.x, hs.h + 0.44, hs.z),
        ]);
        syncCurves.push(arc);
        const arcMesh = new THREE.Mesh(new THREE.TubeGeometry(arc, 22, 0.011, 6, false), hs.roleMat);
        tableTilt.add(arcMesh);
      }
    } else {
      // Low-profile tactical terrain & depot props on staging hex tiles (DLT-4, ECH-5)
      for (let bi = 0; bi < 3; bi++) {
        const ba = (bi / 3) * Math.PI * 2 + 0.4;
        const bunker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.08), bi === 0 ? b.brass : b.titanium);
        bunker.position.set(hs.x + Math.cos(ba) * 0.16, hs.h + 0.025, hs.z + Math.sin(ba) * 0.16);
        bunker.rotation.y = -ba;
        const pip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), hs.roleMat);
        pip.position.set(bunker.position.x, hs.h + 0.056, bunker.position.z);
        tableTilt.add(bunker, pip);
      }
    }
  }

  // Animated broadcast order packets gliding cleanly along the HQ → Squad arcs
  const orderBeads: THREE.Mesh[] = [];
  for (let oi = 0; oi < syncCurves.length; oi++) {
    const bead = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), oi % 2 === 0 ? accentMat : cyanAccentMat);
    bead.userData.noMerge = true;
    orderBeads.push(bead);
    tableTilt.add(bead);
  }

  // Twin Docked Miniature Expo / React Native Mobile Slates (detailed front screen + machined rear camera island!)
  const slateConfigs: Array<[number, 'left' | 'right', string, string]> = [
    [-1.18, 'left', 'SQUADS', '#f472b6'],
    [1.18, 'right', 'UTC GRID', '#22d3ee'],
  ];
  for (const [sx, id, title, hex] of slateConfigs) {
    const dockArm = makeStrutBetween(
      new THREE.Vector3(sx * 0.86, 0.02, 0.84),
      new THREE.Vector3(sx, 0.24, 1.06),
      0.022,
      0.026,
      8,
      b.brass,
    );
    const slateG = new THREE.Group();
    slateG.position.set(sx, 0.36, 1.08);
    slateG.rotation.y = sx < 0 ? 0.36 : -0.36;
    slateG.rotation.x = -0.26;
    const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.032), b.titanium);
    const phoneRim = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.46, 0.018), b.brass);
    phoneRim.position.z = -0.004;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.39),
      getMobileSlateScreenMat(textures, id, title, hex),
    );
    screen.position.z = 0.019;
    // Detailed machined rear smartphone casing so it looks sharp from behind too!
    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.41, 0.008), b.gunmetal);
    backPlate.position.z = -0.019;
    const camBump = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.105, 0.016), b.brass);
    camBump.position.set(-0.068, 0.125, -0.026);
    for (const [lx, ly] of [
      [-0.088, 0.148],
      [-0.088, 0.102],
      [-0.048, 0.125],
    ]) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 10), b.obsidianGlass);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(lx, ly, -0.033);
      slateG.add(lens);
    }
    const rearBadge = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 12),
      sx < 0 ? accentMat : cyanAccentMat,
    );
    rearBadge.rotation.y = Math.PI;
    rearBadge.position.set(0, -0.02, -0.025);
    slateG.add(phoneBody, phoneRim, screen, backPlate, camBump, rearBadge);
    tableTilt.add(dockArm, slateG);
  }

  // =========================================================================
  // 3. TWIN TRUSS-WEBBED ORBITAL ALLIANCE RELAY ARCHES (R = 1.84, outer 2.00 < 2.216)
  // =========================================================================
  for (const angle of [Math.PI * 0.25, -Math.PI * 0.25]) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 1.88, 0.06, sin * 1.88),
      new THREE.Vector3(cos * 1.86, 2.38, sin * 1.86),
      new THREE.Vector3(0, 3.74, 0),
      new THREE.Vector3(-cos * 1.86, 2.38, -sin * 1.86),
      new THREE.Vector3(-cos * 1.88, 0.06, -sin * 1.88),
    ]);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 1.72, 0.06, sin * 1.72),
      new THREE.Vector3(cos * 1.68, 2.26, sin * 1.68),
      new THREE.Vector3(0, 3.56, 0),
      new THREE.Vector3(-cos * 1.68, 2.26, -sin * 1.68),
      new THREE.Vector3(-cos * 1.72, 0.06, -sin * 1.72),
    ]);

    const outerTube = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 34, 0.046, 8, false), b.titanium);
    outerTube.castShadow = true;
    const innerTube = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 30, 0.026, 6, false), b.copper);
    g.add(outerTube, innerTube);

    // Optical data conduit hugging inner truss climbing to orbital crown
    const conduit = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 28, 0.012, 6, false), accentMat);
    conduit.position.y = 0.03;
    g.add(conduit);

    // 4 Chamfered anchor turret shoes bolted cleanly on dais (outer R = 1.80 + 0.16 = 1.96 < 2.216)
    for (const sgn of [-1, 1]) {
      const fx = sgn * cos * 1.80;
      const fz = sgn * sin * 1.80;
      const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.16, 8), b.gunmetal);
      shoe.position.set(fx, 0.08, fz);
      const shoeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.12, 0.08, 8), b.brass);
      shoeCollar.position.set(fx, 0.18, fz);
      g.add(shoe, shoeCollar);
    }

    // 11 Tangent-aligned brass collars & diagonal Warren-truss cross-webbing
    let prevOut: THREE.Vector3 | null = null;
    for (let st = 0; st <= 10; st++) {
      const t = 0.06 + (st / 10) * 0.88;
      if (Math.abs(t - 0.5) < 0.05) continue;
      const pOut = outerCurve.getPointAt(t);
      const pIn = innerCurve.getPointAt(t);
      const tan = outerCurve.getTangentAt(t).normalize();
      _quat.setFromUnitVectors(UP_AXIS, tan);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.060, 0.05, 8), b.brass);
      collar.position.copy(pOut);
      collar.quaternion.copy(_quat);
      g.add(collar);
      g.add(makeStrutBetween(pOut, pIn, 0.015, 0.015, 6, b.brass));
      if (prevOut && prevOut.distanceTo(pOut) < 0.9) {
        g.add(makeStrutBetween(prevOut, pIn, 0.012, 0.012, 6, b.gunmetal));
      }
      prevOut = pOut;
    }
  }

  // =========================================================================
  // 4. ORBITAL ALLIANCE RELAY CROWN, 3 SATELLITES & UPLINK BEAM
  // =========================================================================
  const relayHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 12), b.brass);
  relayHub.position.set(0, 3.68, 0);
  g.add(relayHub);

  // Soft additive holographic uplink beam linking orbital crown straight down to Center HQ!
  const beamLen = 1.72;
  const uplinkBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, beamLen, 12, 1, true), uplinkMat);
  uplinkBeam.position.set(0, 2.74, 0);
  uplinkBeam.renderOrder = 4;
  g.add(uplinkBeam);

  const relayCrown = new THREE.Group();
  relayCrown.userData.noMerge = true;
  relayCrown.position.y = 3.74;

  // Wide brass satellite ring carrying 3 miniature solar-winged relay satellites
  const satRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.032, 8, 36), b.brass);
  satRing.rotation.x = Math.PI / 2;
  relayCrown.add(satRing);

  const satColors = [accentMat, cyanAccentMat, amberAccentMat];
  for (let si = 0; si < 3; si++) {
    const sa = (si / 3) * Math.PI * 2;
    const satG = new THREE.Group();
    satG.position.set(Math.cos(sa) * 0.84, 0, Math.sin(sa) * 0.84);
    satG.rotation.y = -sa;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.10), b.titanium);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.20), b.cyanGlass);
    wingL.position.z = -0.14;
    const wingR = wingL.clone();
    wingR.position.z = 0.14;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), satColors[si]);
    beacon.position.y = 0.08;
    satG.add(core, wingL, wingR, beacon);
    relayCrown.add(satG);
  }

  // Middle inclined anodized rose ring + inner titanium sync ring
  const crownRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.026, 8, 28), roseAlloy);
  crownRing2.rotation.z = Math.PI / 4;
  const crownRing3 = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.018, 6, 24), b.titanium);
  crownRing3.rotation.x = Math.PI / 3;
  const crownDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
  crownDiamond.userData.noMerge = true;

  // Phased-array titanium antenna mast with 3 diminishing dish collars & pulsing spire beacon
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.042, 1.06, 8), b.titanium);
  mast.position.y = 0.56;
  relayCrown.add(crownRing2, crownRing3, crownDiamond, mast);
  for (let di = 0; di < 3; di++) {
    const dish = new THREE.Mesh(new THREE.TorusGeometry(0.18 - di * 0.042, 0.014, 6, 18), b.brass);
    dish.rotation.x = Math.PI / 2;
    dish.position.y = 0.42 + di * 0.20;
    relayCrown.add(dish);
  }
  const spireBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), accentMat);
  spireBeacon.userData.noMerge = true;
  spireBeacon.position.y = 1.12;
  relayCrown.add(spireBeacon);
  g.add(relayCrown);

  // =========================================================================
  // 5. ZERO-GC CHOREOGRAPHED KINETIC ANIMATION LOOP
  // =========================================================================
  const animRoot = new THREE.Group();
  animRoot.userData.noMerge = true;
  g.add(animRoot);

  addAnimatedGroup(animRoot, ({ elapsed }) => {
    relayCrown.rotation.y = elapsed * 0.78;
    crownRing2.rotation.x = elapsed * 0.65;
    crownRing3.rotation.z = -elapsed * 1.05;
    crownDiamond.position.y = Math.sin(elapsed * 2.0) * 0.07;
    crownDiamond.rotation.y = -elapsed * 1.3;

    // Rotating UTC timezone azimuth bezel + Neon Postgres sump heart
    azimuthGroup.rotation.y = -elapsed * 0.22;
    neonCore.rotation.y = elapsed * 1.4;
    neonCore.rotation.x = elapsed * 0.85;
    neonRing.rotation.z = -elapsed * 1.1;

    // Subtle hover & spin on tactical command HQ and squad unit gems
    for (let ti = 0; ti < totemGems.length; ti++) {
      totemGems[ti].rotation.y = elapsed * 1.3 + ti * 0.7;
    }

    // Live Alliance Broadcast order packets racing HQ → active sectors
    for (let oi = 0; oi < orderBeads.length; oi++) {
      const t = (elapsed * 0.46 + oi * 0.25) % 1;
      syncCurves[oi].getPointAt(t, _tmpPt);
      orderBeads[oi].position.copy(_tmpPt);
    }

    const pulse = 1.0 + Math.sin(elapsed * 4.2) * 0.10;
    spireBeacon.scale.setScalar(pulse);
  });

  court.add(g);
}
