import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';

export interface SpilloverMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  emeraldGlass: THREE.MeshPhysicalMaterial;
  cyanGlass: THREE.MeshPhysicalMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
}

export interface SpilloverBuildOptions {
  textures: ProceduralTextureSet;
  bundle: SpilloverMaterialBundle;
  accentMat: THREE.MeshStandardMaterial;
  emeraldAlloy: THREE.MeshStandardMaterial;
  cyanAccentMat: THREE.MeshStandardMaterial;
  amberAccentMat: THREE.MeshStandardMaterial;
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

function makeHandWheel(
  radius: number,
  rimMat: THREE.Material,
  spokeMat: THREE.Material,
): THREE.Group {
  const wg = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.16, 8, 18), rimMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, radius * 0.28, 10), spokeMat);
  hub.rotation.x = Math.PI / 2;
  wg.add(rim, hub);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.08, radius * 0.08, radius * 1.88, 6), spokeMat);
    spoke.rotation.z = a;
    wg.add(spoke);
  }
  return wg;
}

/**
 * Engraved 256×256 analog Google Drive vault quota pressure dial.
 */
function getVaultQuotaDialMat(
  textures: ProceduralTextureSet,
  id: 'src' | 'dst',
  label: string,
  fillRatio: number,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`spillover-quota-dial-${id}-v1`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const cx = 128;
    const cy = 128;

    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 126);
    bg.addColorStop(0.0, '#102420');
    bg.addColorStop(0.7, '#081414');
    bg.addColorStop(1.0, '#04090a');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 124, 0, Math.PI * 2);
    ctx.fill();

    // Brass bezel ring
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Gauge arc from 135° to 405°
    const startA = Math.PI * 0.75;
    const spanA = Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 18;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, startA, startA + spanA);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, startA, startA + spanA * fillRatio);
    ctx.stroke();

    // 12 radial ticks
    for (let i = 0; i <= 12; i++) {
      const a = startA + (i / 12) * spanA;
      const major = i % 3 === 0;
      ctx.strokeStyle = major ? '#f3d9a4' : 'rgba(203, 213, 225, 0.65)';
      ctx.lineWidth = major ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (major ? 64 : 71), cy + Math.sin(a) * (major ? 64 : 71));
      ctx.lineTo(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillStyle = accentHex;
    ctx.fillText(`${Math.round(fillRatio * 100)}%`, cx, cy - 10);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(label, cx, cy + 54);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `spillover-quota-dial-mat-${id}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.36,
      roughness: 0.24,
      metalness: 0.36,
    }),
  );
}

/**
 * Compact curved/flat dome badge plaque texture ("DRIVE A · SRC" / "DRIVE B · DST").
 */
function getVaultBadgeMat(
  textures: ProceduralTextureSet,
  id: 'src' | 'dst',
  label: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`spillover-vault-badge-${id}-v1`, () => {
    const [c, ctx] = makeCanvas(256, 72);
    ctx.fillStyle = '#071412';
    ctx.fillRect(0, 0, 256, 72);
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 246, 62);
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 18, 10, 36);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ecfdf5';
    ctx.fillText(label, 138, 37);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `spillover-vault-badge-mat-${id}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.38,
      roughness: 0.28,
      metalness: 0.38,
    }),
  );
}

/**
 * Cylindrical SQLite WAL transaction journal band texture wrapping the central ledger drum.
 */
function getWalBandMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('spillover-wal-band-v1', () => {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = '#061214';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 6, 512, 116);
    ctx.strokeStyle = 'rgba(217, 179, 108, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(512, 44);
    ctx.moveTo(0, 84);
    ctx.lineTo(512, 84);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('SQLITE WAL  ·  SHA-256 VERIFY  ·  2PC', 256, 26);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText('TX 9F4A..C1  →  PARITY OK  ·  TX 0B8E..7D', 256, 65);
    ctx.fillStyle = '#f3d9a4';
    ctx.fillText('DRIVE A  ⇄  BIN-PACK  ⇄  DRIVE B', 256, 103);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'spillover-wal-band-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x34d399,
      emissiveIntensity: 0.36,
      roughness: 0.28,
      metalness: 0.40,
    }),
  );
}

/**
 * Engraved front brass & obsidian escutcheon plaque ("SPILLOVER · v0.1.0").
 */
function getSpilloverNameplateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('spillover-nameplate-v1', () => {
    const [c, ctx] = makeCanvas(448, 108);
    ctx.fillStyle = '#061210';
    ctx.fillRect(0, 0, 448, 108);
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 436, 96);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.80)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 420, 80);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 27px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('SPILLOVER · v0.1.0', 224, 41);
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f3d9a4';
    ctx.fillText('SQLITE WAL · SHA-256 REBALANCER', 224, 74);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'spillover-nameplate-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x34d399,
      emissiveIntensity: 0.36,
      roughness: 0.26,
      metalness: 0.42,
    }),
  );
}

/**
 * Builds the ultra-detailed Spillover Dual-Vault Cloud Hydro-Siphon & Atomic SHA-256 Verifier.
 * Grounded flush at y = 0 inside the returned group placed at the dais top (y = 0.49).
 * Strictly contained inside Spillover's stageGlow inner radius (R = 2.036) for zero clipping.
 */
export function buildSpilloverMonument(court: THREE.Group, opts: SpilloverBuildOptions): void {
  const {
    textures,
    bundle: b,
    accentMat,
    emeraldAlloy,
    cyanAccentMat,
    amberAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab,
    addAnimatedGroup,
  } = opts;

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const walBandMat = getWalBandMat(textures);
  const nameplateMat = getSpilloverNameplateMat(textures);

  // =========================================================================
  // 1. STEPPED PUMP-HOUSE MANIFOLD DECK & RETURN PIPING (Strictly R <= 1.88 < 2.036!)
  // =========================================================================
  const deckBase = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.86, 0.14, 24), b.gunmetal);
  deckBase.position.y = 0.07;
  deckBase.castShadow = true;
  deckBase.receiveShadow = true;
  const deckBrassRing = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.036, 8, 44), b.brass);
  deckBrassRing.rotation.x = Math.PI / 2;
  deckBrassRing.position.y = 0.145;
  const deckCopperLip = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.022, 6, 44), b.copper);
  deckCopperLip.rotation.x = Math.PI / 2;
  deckCopperLip.position.y = 0.022;
  const deckInlay = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.66, 0.024, 24), b.basalt);
  deckInlay.position.y = 0.148;
  deckInlay.receiveShadow = true;
  g.add(deckBase, deckBrassRing, deckCopperLip, deckInlay);

  // 16 Hex anchor bolts circling the flat manifold deck
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.044, 6), b.titanium);
    bolt.position.set(Math.cos(a) * 1.68, 0.16, Math.sin(a) * 1.68);
    g.add(bolt);
  }

  // Rear copper recirculation return manifold pipe linking Vault B → Central WAL → Vault A
  const returnCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.06, 0.36, -0.44),
    new THREE.Vector3(0.68, 0.36, -0.68),
    new THREE.Vector3(0.0, 0.36, -0.72),
    new THREE.Vector3(-0.68, 0.36, -0.68),
    new THREE.Vector3(-1.06, 0.36, -0.44),
  ]);
  const returnPipe = new THREE.Mesh(new THREE.TubeGeometry(returnCurve, 26, 0.046, 10, false), b.copper);
  for (const rt of [0.22, 0.50, 0.78]) {
    const rp = returnCurve.getPointAt(rt);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.08, 10), b.brass);
    collar.position.copy(rp);
    collar.rotation.z = Math.PI / 2;
    g.add(collar);
  }
  const rearWheel = makeHandWheel(0.11, b.brass, b.copper);
  rearWheel.position.set(0, 0.48, -0.72);
  const rearWheelStem = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.12, 8), b.titanium);
  rearWheelStem.position.set(0, 0.42, -0.72);
  g.add(returnPipe, rearWheel, rearWheelStem);

  // Angled Front Brass & Obsidian Escutcheon Nameplate (face strictly proud of backing!)
  const plateG = new THREE.Group();
  plateG.position.set(0, 0.44, 1.38);
  plateG.rotation.x = -0.34;
  const pBack = new THREE.Mesh(makeChamferedSlab(0.46, 0.125, 0.03, 0.04, 0.008), b.brass);
  pBack.rotation.x = Math.PI / 2;
  pBack.position.z = -0.02;
  const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.21), nameplateMat);
  pFace.position.z = 0.024;
  plateG.add(pBack, pFace);
  // Stanchions planted cleanly on deckInlay top (y = 0.16, R = 1.37 < 1.66)
  const stemL = makeStrutBetween(
    new THREE.Vector3(-0.30, 0.14, 1.34),
    new THREE.Vector3(-0.30, 0.42, 1.36),
    0.022,
    0.026,
    8,
    b.gunmetal,
  );
  const stemR = makeStrutBetween(
    new THREE.Vector3(0.30, 0.14, 1.34),
    new THREE.Vector3(0.30, 0.42, 1.36),
    0.022,
    0.026,
    8,
    b.gunmetal,
  );
  g.add(plateG, stemL, stemR);

  // =========================================================================
  // 2. TWIN ASYMMETRIC PRESSURIZED GOOGLE DRIVE VAULT TOWERS (x = ±1.06)
  //    Outer tank edge = 1.06 + 0.56 = 1.62; side valves <= 1.80 < 2.036!
  // =========================================================================
  const impellers: THREE.Group[] = [];
  const levelFloats: Array<{ mesh: THREE.Mesh; baseY: number; amp: number; phase: number }> = [];
  const dialNeedles: THREE.Group[] = [];
  const vaultDiskGroups: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];

  const domePts: THREE.Vector2[] = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.56, 0.08),
    new THREE.Vector2(0.50, 0.22),
    new THREE.Vector2(0.36, 0.34),
    new THREE.Vector2(0.18, 0.40),
    new THREE.Vector2(0.01, 0.42),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 24);

  const buildVaultVessel = (
    vx: number,
    vh: number,
    diskCount: number,
    phase: number,
    id: 'src' | 'dst',
    badgeLabel: string,
    dialLabel: string,
    fillRatio: number,
    dialHex: string,
  ) => {
    const sx = vx < 0 ? -1 : 1;
    const vg = new THREE.Group();
    vg.position.set(vx, 0.15, 0);

    // Flanged stepped gunmetal & brass vessel foot (max bottom R = 0.62 -> outer 1.68 < 2.036)
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.24, 16), b.gunmetal);
    foot.position.y = 0.12;
    foot.castShadow = true;
    const footTrim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.028, 8, 28), b.brass);
    footTrim.rotation.x = Math.PI / 2;
    footTrim.position.y = 0.24;
    const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 18), b.copper);
    baseFlange.position.y = 0.26;
    vg.add(foot, footTrim, baseFlange);

    // 10 Hex flange bolts around lower vessel collar
    for (let bi = 0; bi < 10; bi++) {
      const ba = (bi / 10) * Math.PI * 2;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6), b.titanium);
      nut.position.set(Math.cos(ba) * 0.55, 0.295, Math.sin(ba) * 0.55);
      vg.add(nut);
    }

    // Main pressurized emerald-glass storage chamber
    const glassH = vh;
    const glassChamber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, glassH, 24),
      b.emeraldGlass,
    );
    glassChamber.position.y = 0.28 + glassH * 0.5;
    glassChamber.renderOrder = 2;
    vg.add(glassChamber);

    // 3 External brass structural containment hoop bands wrapping the glass wall
    for (let hi = 0; hi < 3; hi++) {
      const hy = 0.28 + glassH * (0.25 + hi * 0.25);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.495, 0.016, 6, 32), b.brass);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      vg.add(hoop);
    }

    // 6 External brass tie-rods with top/bottom hex turnbuckle nuts
    for (let si = 0; si < 6; si++) {
      const a = (si / 6) * Math.PI * 2 + Math.PI / 6;
      const rx = Math.cos(a) * 0.535;
      const rz = Math.sin(a) * 0.535;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, glassH + 0.14, 8), b.brass);
      rod.position.set(rx, 0.28 + glassH * 0.5, rz);
      const nutTop = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.055, 6), b.titanium);
      nutTop.position.set(rx, 0.28 + glassH + 0.09, rz);
      vg.add(rod, nutTop);
    }

    // Riveted LatheGeometry Domed Copper Pressure Bonnet
    const topFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.09, 20), b.brass);
    topFlange.position.y = 0.28 + glassH + 0.04;
    const dome = new THREE.Mesh(domeGeo, b.copper);
    dome.scale.set(0.96, 1.0, 0.96);
    dome.position.y = 0.28 + glassH + 0.08;
    dome.castShadow = true;
    const domeRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.022, 8, 28), b.brass);
    domeRing.rotation.x = Math.PI / 2;
    domeRing.position.y = 0.28 + glassH + 0.10;
    vg.add(topFlange, dome, domeRing);

    // Pressure-relief safety vent valve atop outer shoulder of dome
    const reliefStem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.18, 8), b.brass);
    reliefStem.position.set(sx * 0.30, 0.28 + glassH + 0.44, 0.10);
    const reliefCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.06, 10), b.titanium);
    reliefCap.position.set(sx * 0.30, 0.28 + glassH + 0.54, 0.10);
    vg.add(reliefStem, reliefCap);

    // Curved front nameplate badge mounted on the brass dome collar facing the viewer
    const badgeG = new THREE.Group();
    badgeG.position.set(0, 0.28 + glassH + 0.04, 0.59);
    const bBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.024), b.gunmetal);
    const bRim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.146, 0.012), b.brass);
    bRim.position.z = -0.01;
    const bFace = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.115), getVaultBadgeMat(textures, id, badgeLabel, dialHex));
    bFace.position.z = 0.015;
    badgeG.add(bBack, bRim, bFace);
    vg.add(badgeG);

    // Analog Quota Pressure Dial on lower front skirt with animated brass needle!
    const dialG = new THREE.Group();
    dialG.position.set(0, 0.18, 0.62);
    dialG.rotation.x = -0.18;
    const dialBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.05, 18), b.brass);
    dialBezel.rotation.x = Math.PI / 2;
    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.132, 20),
      getVaultQuotaDialMat(textures, id, dialLabel, fillRatio, dialHex),
    );
    dialFace.position.z = 0.028;
    const needlePivot = new THREE.Group();
    needlePivot.userData.noMerge = true;
    needlePivot.position.z = 0.036;
    const needleBar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.092, 0.008), b.copper);
    needleBar.position.y = 0.038;
    const needleHub = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), b.brass);
    needlePivot.add(needleBar, needleHub);
    dialNeedles.push(needlePivot);
    dialG.add(dialBezel, dialFace, needlePivot);
    vg.add(dialG);

    // Side Transfer Gate Hand-Wheel Valve mounted on inner/front-outer shoulder (<= 1.80 < 2.036)
    const valveX = sx * 0.60;
    const valveStub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.16, 8), b.copper);
    valveStub.rotation.z = Math.PI / 2;
    valveStub.position.set(valveX, 0.50, 0.04);
    const wheel = makeHandWheel(0.115, b.brass, b.titanium);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(valveX + sx * 0.09, 0.50, 0.04);
    vg.add(valveStub, wheel);

    // External Front Sight-Glass Level Column + Check Valves + Bobbing Float Bead
    const levelX = -sx * 0.56;
    const levelH = glassH * 0.78;
    const levelY0 = 0.42;
    const levelTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, levelH, 10), b.cyanGlass);
    levelTube.position.set(levelX, levelY0 + levelH * 0.5, 0.28);
    levelTube.renderOrder = 3;
    for (const vy of [levelY0, levelY0 + levelH]) {
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.07, 8), b.brass);
      valve.position.set(levelX, vy, 0.28);
      const tap = makeStrutBetween(
        new THREE.Vector3(levelX, vy, 0.28),
        new THREE.Vector3(-sx * 0.44, vy, 0.20),
        0.018,
        0.018,
        6,
        b.copper,
      );
      vg.add(valve, tap);
    }
    const floatBead = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), accentMat);
    floatBead.userData.noMerge = true;
    floatBead.position.set(levelX, levelY0 + levelH * 0.5, 0.28);
    levelFloats.push({ mesh: floatBead, baseY: levelY0 + levelH * 0.5, amp: levelH * 0.30, phase });
    vg.add(levelTube, floatBead);

    // Internal Rotating Centrifugal Auger Impeller & Bin-Packed File-Chunk Platters
    const impG = new THREE.Group();
    impG.userData.noMerge = true;
    impG.position.y = 0.38;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, glassH * 0.88, 10), b.titanium);
    shaft.position.y = glassH * 0.44;
    impG.add(shaft);
    // 6 helical auger baffle paddles
    for (let bi = 0; bi < 6; bi++) {
      const ba = (bi / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.024), b.brass);
      fin.position.set(Math.cos(ba) * 0.16, 0.10 + bi * (glassH * 0.12), Math.sin(ba) * 0.16);
      fin.rotation.y = -ba + 0.45;
      fin.rotation.z = 0.24;
      impG.add(fin);
    }
    impellers.push(impG);
    vg.add(impG);

    // Animated rising/falling bin-packed storage chunk platters inside the vault
    const diskStackG = new THREE.Group();
    diskStackG.userData.noMerge = true;
    const diskStep = (glassH - 0.38) / Math.max(diskCount, 6);
    for (let di = 0; di < diskCount; di++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.056, 20), emeraldAlloy);
      disc.position.y = 0.52 + di * diskStep;
      const discRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.015, 6, 22), accentMat);
      discRim.rotation.x = Math.PI / 2;
      disc.add(discRim);
      // 3 miniature copper sector wedges visually depicting packed Drive blobs
      for (let wi = 0; wi < 3; wi++) {
        const wa = (wi / 3) * Math.PI * 2 + di * 0.55;
        const block = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.14), wi === 0 ? b.brass : b.titanium);
        block.position.set(Math.cos(wa) * 0.20, 0.036, Math.sin(wa) * 0.20);
        block.rotation.y = -wa;
        disc.add(block);
      }
      diskStackG.add(disc);
    }
    vaultDiskGroups.push({ group: diskStackG, baseY: 0, phase });
    vg.add(diskStackG);

    g.add(vg);
  };

  buildVaultVessel(-1.06, 2.24, 6, 0, 'src', 'DRIVE A · SRC', 'SRC A', 0.88, '#34d399');
  buildVaultVessel(1.06, 1.92, 4, Math.PI, 'dst', 'DRIVE B · DST', 'DST B', 0.42, '#22d3ee');

  // =========================================================================
  // 3. ARCHED GLASS SIPHON CONDUIT & DUAL RESUMABLE COPPER RELAY ARCHES
  //    Chunks visibly stream INSIDE the clear central glass siphon sleeve!
  // =========================================================================
  const mainArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.06, 2.86, 0),
    new THREE.Vector3(-0.62, 3.68, 0),
    new THREE.Vector3(0.0, 3.92, 0),
    new THREE.Vector3(0.62, 3.62, 0),
    new THREE.Vector3(1.06, 2.54, 0),
  ]);
  const mainGlassPipe = new THREE.Mesh(
    new THREE.TubeGeometry(mainArchCurve, 34, 0.095, 14, false),
    b.emeraldGlass,
  );
  mainGlassPipe.renderOrder = 3;
  g.add(mainGlassPipe);

  // 7 Tangent-aligned brass pipe-clamp collars circling the clear glass siphon pipe
  for (let ci = 0; ci < 7; ci++) {
    const t = 0.08 + (ci / 6) * 0.84;
    const pt = mainArchCurve.getPointAt(t);
    const tan = mainArchCurve.getTangentAt(t).normalize();
    _quat.setFromUnitVectors(UP_AXIS, tan);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 6, 18), b.brass);
    clamp.position.copy(pt);
    clamp.quaternion.copy(_quat);
    clamp.rotateX(Math.PI / 2);
    g.add(clamp);
  }

  // Apex SHA-256 Junction Valve Tower crowning the central arch (y = 3.92)
  const apexPos = mainArchCurve.getPointAt(0.5);
  const apexBox = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12), b.brass);
  apexBox.position.copy(apexPos);
  apexBox.rotation.z = Math.PI / 2;
  const apexTower = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.084, 0.28, 10), b.gunmetal);
  apexTower.position.set(apexPos.x, apexPos.y + 0.18, apexPos.z);
  const apexBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat);
  apexBeacon.userData.noMerge = true;
  apexBeacon.position.set(apexPos.x, apexPos.y + 0.36, apexPos.z);
  const apexWheel = makeHandWheel(0.10, b.copper, b.brass);
  apexWheel.position.set(apexPos.x, apexPos.y + 0.16, apexPos.z + 0.14);
  g.add(apexBox, apexTower, apexBeacon, apexWheel);

  // Twin flanking brushed-copper resumable chunk & checksum ACK relay arches (z = ±0.26)
  const auxCurves: THREE.CatmullRomCurve3[] = [];
  for (const sz of [-1, 1]) {
    const zOff = sz * 0.26;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.06, 2.82, zOff * 0.72),
      new THREE.Vector3(-0.62, 3.38, zOff),
      new THREE.Vector3(0.0, 3.56, zOff),
      new THREE.Vector3(0.62, 3.30, zOff),
      new THREE.Vector3(1.06, 2.50, zOff * 0.72),
    ]);
    auxCurves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.036, 8, false), b.copper);
    tube.castShadow = true;
    g.add(tube);

    // Flanged dome boots & Warren-truss tie struts anchoring each aux arch to the main glass arch
    for (const [bx, by] of [
      [-1.06, 2.82],
      [1.06, 2.50],
    ]) {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.12, 10), b.brass);
      boot.position.set(bx, by - 0.02, zOff * 0.72);
      g.add(boot);
    }
    for (let st = 1; st <= 3; st++) {
      const t = st * 0.25;
      g.add(makeStrutBetween(curve.getPointAt(t), mainArchCurve.getPointAt(t), 0.014, 0.014, 6, b.brass));
    }
  }

  // Luminous chunk-packets gliding INSIDE the clear glass siphon + ACK pulses on aux lines
  const mainPackets: THREE.Mesh[] = [];
  for (let pi = 0; pi < 6; pi++) {
    const mat = pi % 3 === 0 ? cyanAccentMat : pi % 3 === 1 ? accentMat : amberAccentMat;
    const pkt = new THREE.Mesh(new THREE.OctahedronGeometry(0.064, 0), mat);
    pkt.userData.noMerge = true;
    mainPackets.push(pkt);
    g.add(pkt);
  }
  const ackBeads: THREE.Mesh[] = [];
  for (let ai = 0; ai < 4; ai++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), ai % 2 === 0 ? cyanAccentMat : accentMat);
    bead.userData.noMerge = true;
    ackBeads.push(bead);
    g.add(bead);
  }

  // =========================================================================
  // 4. HERO CENTERPIECE: ATOMIC SQLITE WAL JOURNAL & SHA-256 2PC VERIFIER
  // =========================================================================
  const walBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.14, 14), b.gunmetal);
  walBase.position.set(0, 0.22, 0);
  const walBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.42, 24, 1, true),
    walBandMat,
  );
  walBand.position.set(0, 0.50, 0);
  const walCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.42, 18), b.basalt);
  walCore.position.set(0, 0.50, 0);
  const walCap = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.38, 0.10, 14), b.brass);
  walCap.position.set(0, 0.74, 0);
  g.add(walBase, walCore, walBand, walCap);

  // Exposed Glass Merkle Checksum Chamber framed by 4 slender brass columns (y = 0.78..1.68)
  const merkleGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.90, 20), b.cyanGlass);
  merkleGlass.position.set(0, 1.23, 0);
  merkleGlass.renderOrder = 2;
  const merkleCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.12, 14), b.brass);
  merkleCrown.position.set(0, 1.72, 0);
  g.add(merkleGlass, merkleCrown);

  for (let ci = 0; ci < 4; ci++) {
    const ca = ci * (Math.PI / 2) + Math.PI / 4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.94, 8), b.brass);
    col.position.set(Math.cos(ca) * 0.31, 1.24, Math.sin(ca) * 0.31);
    g.add(col);
  }

  // Spinning double-helix Merkle Hash Drum inside the glass chamber
  const merkleHelix = new THREE.Group();
  merkleHelix.userData.noMerge = true;
  merkleHelix.position.set(0, 1.23, 0);
  const merkleSpindle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.86, 8), b.titanium);
  merkleHelix.add(merkleSpindle);
  for (let hi = 0; hi < 7; hi++) {
    const ha = hi * 0.88;
    const hy = -0.34 + hi * 0.11;
    const nodeA = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), accentMat);
    nodeA.position.set(Math.cos(ha) * 0.14, hy, Math.sin(ha) * 0.14);
    const nodeB = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), cyanAccentMat);
    nodeB.position.set(-Math.cos(ha) * 0.14, hy, -Math.sin(ha) * 0.14);
    const rung = makeStrutBetween(nodeA.position, nodeB.position, 0.009, 0.009, 6, b.brass);
    merkleHelix.add(nodeA, nodeB, rung);
  }
  const verifyScanRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 6, 24), accentMat);
  verifyScanRing.userData.noMerge = true;
  verifyScanRing.rotation.x = Math.PI / 2;
  verifyScanRing.position.set(0, 1.23, 0);
  g.add(merkleHelix, verifyScanRing);

  // Subtle Two-Phase Commit Balance Beam rocking directly above the crown flange (y = 1.90)
  const beamPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.18, 10), b.gunmetal);
  beamPost.position.set(0, 1.84, 0);
  const balanceBeam = new THREE.Group();
  balanceBeam.userData.noMerge = true;
  balanceBeam.position.set(0, 1.94, 0);
  const beamBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.036, 0.046), b.brass);
  const beamPivot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), b.copper);
  balanceBeam.add(beamBar, beamPivot);
  for (const sx of [-1, 1]) {
    const pan = new THREE.Mesh(new THREE.OctahedronGeometry(0.064, 0), sx < 0 ? accentMat : cyanAccentMat);
    pan.position.set(sx * 0.44, 0.04, 0);
    balanceBeam.add(pan);
  }
  g.add(beamPost, balanceBeam);

  // Grounded brass cradle fork supporting the Triple-Gimbal SHA-256 Commit Core with clear space above the beam
  const gyroPed = makeStrutBetween(
    new THREE.Vector3(0, 1.94, 0),
    new THREE.Vector3(0, 2.06, 0),
    0.040,
    0.048,
    8,
    b.brass,
  );
  const gyroSaddle = new THREE.Mesh(
    new THREE.TorusGeometry(0.49, 0.020, 6, 20, Math.PI),
    b.brass,
  );
  gyroSaddle.position.set(0, 2.52, 0);
  gyroSaddle.rotation.z = Math.PI;
  const gyroG = new THREE.Group();
  gyroG.userData.noMerge = true;
  gyroG.position.set(0, 2.52, 0);
  const hashRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.026, 8, 32), b.brass);
  for (let ti = 0; ti < 8; ti++) {
    const ta = (ti / 8) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 0.038), b.copper);
    node.position.set(Math.cos(ta) * 0.44, Math.sin(ta) * 0.44, 0);
    hashRing1.add(node);
  }
  const hashRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 28), b.titanium);
  const hashRing3 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.016, 8, 24), b.copper);
  const hashCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
  gyroG.add(hashRing1, hashRing2, hashRing3, hashCore);
  g.add(gyroPed, gyroSaddle, gyroG);

  // =========================================================================
  // 5. ZERO-GC CHOREOGRAPHED KINETIC ANIMATION LOOP
  // =========================================================================
  const animRoot = new THREE.Group();
  animRoot.userData.noMerge = true;
  g.add(animRoot);

  addAnimatedGroup(animRoot, ({ elapsed }) => {
    // Triple counter-rotating SHA-256 commit gimbals & core
    hashRing1.rotation.y = elapsed * 0.72;
    hashRing2.rotation.x = -elapsed * 0.96;
    hashRing3.rotation.z = elapsed * 1.18;
    hashCore.rotation.y = -elapsed * 1.35;
    hashCore.rotation.x = elapsed * 0.7;

    // Two-phase commit balance beam subtly rocking between Vault A & Vault B
    const bal = Math.sin(elapsed * 0.85);
    balanceBeam.rotation.z = bal * 0.14;

    // Merkle helix drum spin + vertical verification scan ring sweep
    merkleHelix.rotation.y = elapsed * 1.25;
    verifyScanRing.position.y = 1.23 + Math.sin(elapsed * 1.9) * 0.34;
    apexBeacon.rotation.y = elapsed * 1.8;

    // Counter-rotating internal augers & reciprocal Drive A/B quota balance motion
    for (let i = 0; i < impellers.length; i++) {
      impellers[i].rotation.y = (i === 0 ? 1 : -1) * elapsed * 1.85;
    }
    for (const fl of levelFloats) {
      fl.mesh.position.y = fl.baseY + Math.sin(elapsed * 0.95 + fl.phase) * fl.amp;
    }
    for (let vi = 0; vi < vaultDiskGroups.length; vi++) {
      const vd = vaultDiskGroups[vi];
      vd.group.position.y = vd.baseY + Math.sin(elapsed * 0.85 + vd.phase) * 0.08;
    }
    // Analog quota dial needles swing oppositely (draining A ↔ filling B!)
    dialNeedles[0].rotation.z = -1.25 + bal * 0.42;
    dialNeedles[1].rotation.z = 0.65 - bal * 0.42;

    // Glowing chunk packets visibly streaming INSIDE the clear central emerald glass siphon arch
    for (let pi = 0; pi < mainPackets.length; pi++) {
      const t = (elapsed * 0.30 + pi / mainPackets.length) % 1;
      mainArchCurve.getPointAt(t, _tmpPt);
      mainPackets[pi].position.copy(_tmpPt);
      mainPackets[pi].rotation.y = elapsed * 2.1 + pi;
      mainPackets[pi].rotation.x = elapsed * 1.4;
    }
    // Return ACK checksum pulses gliding smoothly along the twin copper relay arches
    for (let ai = 0; ai < ackBeads.length; ai++) {
      const curve = auxCurves[ai % auxCurves.length];
      const dir = ai % 2 === 0 ? 1 : -1;
      const raw = (elapsed * 0.38 + ai / ackBeads.length) % 1;
      const t = dir > 0 ? raw : 1 - raw;
      curve.getPointAt(t, _tmpPt);
      ackBeads[ai].position.copy(_tmpPt);
    }
  });

  court.add(g);
}
