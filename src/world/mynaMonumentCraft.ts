import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';

export interface MynaMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  cyanGlass: THREE.MeshPhysicalMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
  tensorDiscMat: THREE.MeshStandardMaterial;
}

export interface MynaBuildOptions {
  textures: ProceduralTextureSet;
  bundle: MynaMaterialBundle;
  accentMat: THREE.MeshStandardMaterial;
  cyanAlloy: THREE.MeshStandardMaterial;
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
 * Tapered beveled feather blade geometry extending along +X from root (x = 0) to tip (x = length).
 */
function makeFeatherGeometry(length: number, baseWidth: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -baseWidth * 0.34);
  shape.quadraticCurveTo(length * 0.38, -baseWidth * 0.62, length * 0.82, -baseWidth * 0.30);
  shape.lineTo(length, 0.0);
  shape.quadraticCurveTo(length * 0.78, baseWidth * 0.56, length * 0.28, baseWidth * 0.44);
  shape.lineTo(0, baseWidth * 0.24);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: Math.min(0.010, baseWidth * 0.08),
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Center blade thickness on local Z = 0
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

/**
 * High-resolution 512×512 procedural silicon-wafer & vinyl byte-offset pointer-probe platter texture.
 * Highlights 4 targeted single-pass DataView slice arcs while leaving unread regions dark ("zero re-read").
 */
function getPointerProbeDiscMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('myna-pointer-probe-disc-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const cx = 256;
    const cy = 256;

    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 256);
    bg.addColorStop(0.0, '#071422');
    bg.addColorStop(0.45, '#09111c');
    bg.addColorStop(0.88, '#05080f');
    bg.addColorStop(1.0, '#020408');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 255, 0, Math.PI * 2);
    ctx.fill();

    // Concentric micro-groove tracks simulating byte-stream sectors on a turntable/wafer
    for (let r = 68; r < 242; r += 5) {
      ctx.strokeStyle = r % 20 === 0 ? 'rgba(34, 211, 238, 0.22)' : 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = r % 20 === 0 ? 1.4 : 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4 Targeted Single-Pass Pointer-Probe Offset Slice Arcs (bright!) vs dark unread gaps
    const slices: Array<[number, number, number, number, string, string]> = [
      [196, 224, -0.55, 0.12, '#22d3ee', '0x0000 HDR'],
      [158, 186, 0.72, 1.38, '#f59e0b', '0x0400 META'],
      [118, 148, 2.24, 3.05, '#38bdf8', '0x1F80 TENS'],
      [82, 110, 4.10, 4.82, '#34d399', '0x7FF0 FOOT'],
    ];
    for (const [rIn, rOut, a0, a1, col, label] of slices) {
      const rMid = (rIn + rOut) * 0.5;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.26;
      ctx.lineWidth = rOut - rIn;
      ctx.beginPath();
      ctx.arc(cx, cy, rMid, a0, a1);
      ctx.stroke();
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rOut, a0, a1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, rIn, a0, a1);
      ctx.stroke();

      // Label at midpoint angle
      const am = (a0 + a1) * 0.5;
      ctx.translate(cx + Math.cos(am) * rMid, cy + Math.sin(am) * rMid);
      ctx.rotate(am + Math.PI / 2);
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // Fine strobe / hexadecimal timing ticks around outer ring
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const major = i % 4 === 0;
      ctx.strokeStyle = major ? '#67e8f9' : 'rgba(217, 179, 108, 0.52)';
      ctx.lineWidth = major ? 2.6 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (major ? 228 : 235), cy + Math.sin(a) * (major ? 228 : 235));
      ctx.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
      ctx.stroke();
    }

    // Subtle radial crosshair hairlines
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.lineWidth = 1.2;
    for (let q = 0; q < 4; q++) {
      const qa = (q * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(qa) * 64, cy + Math.sin(qa) * 64);
      ctx.lineTo(cx + Math.cos(qa) * 228, cy + Math.sin(qa) * 228);
      ctx.stroke();
    }

    // Inner brushed brass label ring
    ctx.fillStyle = '#0c1522';
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('ONNX WEB', cx, cy - 18);
    ctx.fillStyle = '#f3d9a4';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('ZERO RE-READ', cx, cy + 20);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'myna-pointer-probe-disc-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.34,
      roughness: 0.24,
      metalness: 0.56,
    }),
  );
}

/**
 * Engraved front brass & obsidian nameplate escutcheon.
 */
function getMynaNameplateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('myna-nameplate-v1', () => {
    const [c, ctx] = makeCanvas(448, 112);
    ctx.fillStyle = '#070f1a';
    ctx.fillRect(0, 0, 448, 112);
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 436, 100);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 420, 84);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('MYNA · ONNX WEB', 224, 42);
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f3d9a4';
    ctx.fillText('ZERO-RE-READ POINTER PROBE', 224, 76);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'myna-nameplate-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.36,
      roughness: 0.26,
      metalness: 0.44,
    }),
  );
}

/**
 * Compact 3-state routing pod badge texture (HDR / ROUTE / SKIP).
 */
function getRouteBadgeMat(
  textures: ProceduralTextureSet,
  label: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`myna-route-badge-${label}-v1`, () => {
    const [c, ctx] = makeCanvas(160, 64);
    ctx.fillStyle = '#07111c';
    ctx.fillRect(0, 0, 160, 64);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 150, 54);
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 18, 9, 28);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(label, 92, 33);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `myna-route-badge-mat-${label}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.40,
      roughness: 0.28,
      metalness: 0.36,
    }),
  );
}

/**
 * Soft additive vertical cyan beam for the pointer-probe laser read cone.
 */
function getProbeLaserMat(textures: ProceduralTextureSet): THREE.MeshBasicMaterial {
  const tex = getCachedTexture('myna-probe-laser-v1', () => {
    const [c, ctx] = makeCanvas(32, 96);
    const grad = ctx.createLinearGradient(0, 0, 0, 96);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.48)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 96);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

  return getCachedMaterial(textures, 'myna-probe-laser-mat-v1', () =>
    new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

/**
 * Builds the ultra-detailed Myna Mechanical Automaton & Zero-Re-Read ONNX Pointer-Probe Turntable.
 * Grounded flush at y = 0 inside the returned group placed at the dais top (y = 0.49).
 * Strictly contained inside Myna's stageGlow inner radius (R = 2.036) for zero clipping.
 */
export function buildMynaMonument(court: THREE.Group, opts: MynaBuildOptions): void {
  const {
    textures,
    bundle: b,
    accentMat,
    cyanAlloy,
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

  const discMat = getPointerProbeDiscMat(textures);
  const nameplateMat = getMynaNameplateMat(textures);
  const probeLaserMat = getProbeLaserMat(textures);

  // Subtle amber-gold material echoing the Hill Myna's signature golden wattles & beak rim
  const mynaGoldMat = getCachedMaterial(textures, 'myna-wattle-gold-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.22,
      roughness: 0.30,
      metalness: 0.48,
    }),
  );

  // =========================================================================
  // 1. STEPPED ISOLATION PLINTH, OUTRIGGER FEET & DAMPING SUSPENSION
  //    Strictly R <= 1.88 < stageGlow inner safe radius (2.036)!
  // =========================================================================
  const baseCurb = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.58, 0.16, 20), b.gunmetal);
  baseCurb.position.y = 0.08;
  baseCurb.castShadow = true;
  baseCurb.receiveShadow = true;
  const baseBrassRing = new THREE.Mesh(new THREE.TorusGeometry(1.49, 0.036, 8, 40), b.brass);
  baseBrassRing.rotation.x = Math.PI / 2;
  baseBrassRing.position.y = 0.165;
  const baseLowerRing = new THREE.Mesh(new THREE.TorusGeometry(1.59, 0.024, 6, 40), b.copper);
  baseLowerRing.rotation.x = Math.PI / 2;
  baseLowerRing.position.y = 0.025;
  g.add(baseCurb, baseBrassRing, baseLowerRing);

  // 16 Hex perimeter anchor bolts
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.044, 6), b.titanium);
    bolt.position.set(Math.cos(a) * 1.40, 0.175, Math.sin(a) * 1.40);
    g.add(bolt);
  }

  // 4 Buttressed cast-iron outrigger isolator feet (outer tip R = 1.74 + 0.11 = 1.85 < 2.036)
  for (let fi = 0; fi < 4; fi++) {
    const fa = fi * (Math.PI / 2) + Math.PI / 4;
    const fx = Math.cos(fa) * 1.66;
    const fz = Math.sin(fa) * 1.66;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.08, 10), b.brass);
    pad.position.set(fx, 0.04, fz);
    const footCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.08, 10), b.gunmetal);
    footCap.position.set(fx, 0.11, fz);
    const strut = makeStrutBetween(
      new THREE.Vector3(fx, 0.12, fz),
      new THREE.Vector3(Math.cos(fa) * 1.18, 0.56, Math.sin(fa) * 1.18),
      0.036,
      0.048,
      8,
      b.brass,
    );
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.026, 0.05, 8), b.copper);
    cup.position.set(fx * 0.96, 0.17, fz * 0.96);
    g.add(pad, footCap, strut, cup);
  }

  // Central machined conical spindle chassis pedestal
  const chassisPed = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.94, 0.72, 18), b.basalt);
  chassisPed.position.y = 0.52;
  chassisPed.castShadow = true;
  chassisPed.receiveShadow = true;
  const chassisWaist = new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.038, 8, 32), b.copper);
  chassisWaist.rotation.x = Math.PI / 2;
  chassisWaist.position.y = 0.52;
  const chassisCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.10, 18), b.brass);
  chassisCollar.position.y = 0.88;
  g.add(chassisPed, chassisWaist, chassisCollar);

  // 3 Angled pneumatic coil suspension pillars around chassis supporting the platter deck
  for (let si = 0; si < 3; si++) {
    const sa = (si / 3) * Math.PI * 2 + Math.PI / 6;
    const lx = Math.cos(sa) * 1.16;
    const lz = Math.sin(sa) * 1.16;
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.10, 10), b.brass);
    socket.position.set(lx, 0.21, lz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.66, 10), b.titanium);
    shaft.position.set(lx, 0.56, lz);
    shaft.castShadow = true;
    for (let ri = 0; ri < 4; ri++) {
      const springCoil = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.017, 6, 14), b.copper);
      springCoil.rotation.x = Math.PI / 2;
      springCoil.position.set(lx, 0.34 + ri * 0.12, lz);
      g.add(springCoil);
    }
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.09, 10), b.brass);
    topCap.position.set(lx, 0.88, lz);
    const brace = makeStrutBetween(
      new THREE.Vector3(lx, 0.76, lz),
      new THREE.Vector3(Math.cos(sa) * 0.72, 0.24, Math.sin(sa) * 0.72),
      0.022,
      0.022,
      6,
      b.brass,
    );
    g.add(socket, shaft, topCap, brace);
  }

  // Front angled brass & obsidian nameplate escutcheon (face strictly proud of backing!)
  const plateG = new THREE.Group();
  plateG.position.set(0, 0.44, 1.38);
  plateG.rotation.x = -0.34;
  const pBack = new THREE.Mesh(makeChamferedSlab(0.46, 0.13, 0.03, 0.04, 0.008), b.brass);
  pBack.rotation.x = Math.PI / 2;
  pBack.position.z = -0.02;
  const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.215), nameplateMat);
  pFace.position.z = 0.024;
  plateG.add(pBack, pFace);
  // Stems built in bench space anchored squarely into baseCurb flat top (y = 0.16, R = 1.37 < 1.44)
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
  // 2. PRECISION POINTER-PROBE TURNTABLE PLATTER & STROBE TIMING TOWER
  // =========================================================================
  const platterY = 1.00;
  const platterChassis = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.38, 0.16, 40), b.gunmetal);
  platterChassis.position.y = platterY;
  platterChassis.castShadow = true;
  platterChassis.receiveShadow = true;
  const platterBrassRim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.046, 10, 48), b.brass);
  platterBrassRim.rotation.x = Math.PI / 2;
  platterBrassRim.position.y = platterY + 0.055;
  const platterCopperLip = new THREE.Mesh(new THREE.TorusGeometry(1.40, 0.024, 8, 44), b.copper);
  platterCopperLip.rotation.x = Math.PI / 2;
  platterCopperLip.position.y = platterY - 0.075;
  g.add(platterChassis, platterBrassRim, platterCopperLip);

  // 36 machined brass & cyan strobe timing notches circling the platter skirt
  for (let ni = 0; ni < 36; ni++) {
    const na = (ni / 36) * Math.PI * 2;
    const isMajor = ni % 6 === 0;
    const notch = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.026 : 0.016, isMajor ? 0.068 : 0.042, 0.036),
      isMajor ? accentMat : b.titanium,
    );
    notch.position.set(Math.cos(na) * 1.49, platterY - 0.005, Math.sin(na) * 1.49);
    notch.rotation.y = -na + Math.PI / 2;
    g.add(notch);
  }

  // Rotating Silicon-Wafer / Byte-Offset Tensor Disc
  const rotatingPlatter = new THREE.Group();
  rotatingPlatter.userData.noMerge = true;
  rotatingPlatter.position.y = platterY + 0.095;

  const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.036, 48), discMat);
  discMesh.receiveShadow = true;
  const innerClampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.08, 16), b.brass);
  innerClampBase.position.y = 0.05;
  const innerClampCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 24), b.copper);
  innerClampCollar.rotation.x = Math.PI / 2;
  innerClampCollar.position.y = 0.085;
  const spindleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.22, 12), b.titanium);
  spindleCap.position.y = 0.14;
  const onnxSpindleGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat);
  onnxSpindleGem.position.y = 0.30;
  rotatingPlatter.add(discMesh, innerClampBase, innerClampCollar, spindleCap, onnxSpindleGem);

  // 4 Miniature raised brass/glass index tabs marking the 4 byte-offset probe arcs
  const sliceTabAngles = [-0.22, 1.05, 2.64, 4.46];
  const sliceTabMats = [accentMat, amberAccentMat, cyanAlloy, emeraldAccentMat];
  for (let ti = 0; ti < 4; ti++) {
    const ta = sliceTabAngles[ti];
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.12), sliceTabMats[ti]);
    tab.position.set(Math.cos(ta) * 1.24, 0.038, Math.sin(ta) * 1.24);
    tab.rotation.y = -ta + Math.PI / 2;
    rotatingPlatter.add(tab);
  }
  g.add(rotatingPlatter);

  // Illuminated Optical Strobe Tower + Knurled Speed Selector Bezel (Front-Left Deck Edge, outside R=1.32 disc)
  const strobePos = new THREE.Vector3(-1.28, 0, 0.84);
  const strobeBasePad = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.12, 10), b.gunmetal);
  strobeBasePad.position.set(strobePos.x, 0.06, strobePos.z);
  const strobeFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 10), b.brass);
  strobeFoot.position.set(strobePos.x, 1.12, strobePos.z);
  const strobeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.30, 10), b.gunmetal);
  strobeBody.position.set(strobePos.x, 1.30, strobePos.z);
  const strobeHood = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.09, 10), b.copper);
  strobeHood.position.set(strobePos.x, 1.44, strobePos.z);
  const strobeLamp = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), accentMat);
  strobeLamp.userData.noMerge = true;
  strobeLamp.position.set(strobePos.x, 1.50, strobePos.z);
  // Heavy stem anchoring strobe tower straight down into its grounded dais pad
  const strobeLeg = makeStrutBetween(
    new THREE.Vector3(strobePos.x, 0.10, strobePos.z),
    new THREE.Vector3(strobePos.x, 1.10, strobePos.z),
    0.046,
    0.058,
    8,
    b.gunmetal,
  );
  // Knurled selector dial next to strobe, grounded via its own brass pedestal stem
  const knobFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.06, 16), b.brass);
  knobFoot.position.set(-1.02, 1.10, 1.14);
  const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.09, 14), b.titanium);
  knobCap.position.set(-1.02, 1.16, 1.14);
  const knobStem = makeStrutBetween(
    new THREE.Vector3(-0.98, 0.14, 1.10),
    new THREE.Vector3(-1.02, 1.08, 1.14),
    0.032,
    0.042,
    8,
    b.gunmetal,
  );
  g.add(strobeBasePad, strobeFoot, strobeBody, strobeHood, strobeLamp, strobeLeg, knobFoot, knobCap, knobStem);

  // =========================================================================
  // 3. PRECISION GIMBALED S-CURVED POINTER-PROBE TONEARM (RIGHT SIDE)
  //    Anchored cleanly outside the R=1.32 spinning disc yet inside R=2.036 stageGlow!
  // =========================================================================
  const armBaseX = 1.56;
  const armBaseZ = -0.44;
  const armPivotPos = new THREE.Vector3(armBaseX, 1.88, armBaseZ);

  // Grounded heavy brass armboard turret pod sitting flush on the dais (outer R = 1.84 < 2.036)
  const armPodFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.16, 14), b.gunmetal);
  armPodFoot.position.set(armBaseX, 0.08, armBaseZ);
  armPodFoot.castShadow = true;
  const armPodTrim = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.024, 8, 20), b.brass);
  armPodTrim.rotation.x = Math.PI / 2;
  armPodTrim.position.set(armBaseX, 0.155, armBaseZ);
  const armTurretLeg = makeStrutBetween(
    new THREE.Vector3(armBaseX, 0.14, armBaseZ),
    new THREE.Vector3(armBaseX, 1.16, armBaseZ),
    0.105,
    0.14,
    12,
    b.gunmetal,
  );
  const armVtaCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.24, 16), b.brass);
  armVtaCollar.position.set(armBaseX, 1.24, armBaseZ);
  const armPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.135, 0.56, 14), b.titanium);
  armPillar.position.set(armBaseX, 1.56, armBaseZ);
  const armCueRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.020, 8, 20), b.copper);
  armCueRing.rotation.x = Math.PI / 2;
  armCueRing.position.set(armBaseX, 1.44, armBaseZ);
  // Anti-skate weight arm & tiny suspended brass bob tucked neatly inside safe radius
  const antiSkateRod = makeStrutBetween(
    new THREE.Vector3(armBaseX, 1.72, armBaseZ),
    new THREE.Vector3(armBaseX + 0.14, 1.72, armBaseZ - 0.18),
    0.012,
    0.012,
    6,
    b.brass,
  );
  const antiSkateWeight = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 10), b.copper);
  antiSkateWeight.position.set(armBaseX + 0.12, 1.58, armBaseZ - 0.16);
  const antiSkateWire = makeStrutBetween(
    new THREE.Vector3(armBaseX + 0.12, 1.72, armBaseZ - 0.16),
    new THREE.Vector3(armBaseX + 0.12, 1.62, armBaseZ - 0.16),
    0.006,
    0.006,
    6,
    b.titanium,
  );
  g.add(armPodFoot, armPodTrim, armTurretLeg, armVtaCollar, armPillar, armCueRing, antiSkateRod, antiSkateWeight, antiSkateWire);

  // Sweeping S-Curved Tonearm & Diamond Stylus Assembly
  const probeArmGroup = new THREE.Group();
  probeArmGroup.userData.noMerge = true;
  probeArmGroup.position.copy(armPivotPos);

  const gimbalOuter = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 10, 24), b.brass);
  const gimbalInner = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 8, 20), b.titanium);
  gimbalInner.rotation.y = Math.PI / 2;
  const pivotAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.36, 10), b.copper);
  pivotAxle.rotation.z = Math.PI / 2;
  probeArmGroup.add(gimbalOuter, gimbalInner, pivotAxle);

  // Rear stepped copper counterweight with glowing cyan balance ring
  const tailStub = makeStrutBetween(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, 0.02, -0.16),
    0.028,
    0.028,
    8,
    b.titanium,
  );
  const cwBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.22, 16), b.copper);
  cwBody.rotation.z = Math.PI / 2;
  cwBody.rotation.y = -0.46;
  cwBody.position.set(0.28, 0.02, -0.14);
  const cwRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.015, 6, 20), accentMat);
  cwRing.rotation.y = Math.PI / 2 - 0.46;
  cwRing.position.set(0.24, 0.02, -0.12);
  probeArmGroup.add(tailStub, cwBody, cwRing);

  // Smooth S-curved hollow titanium tonearm wand leading out over the glowing byte-offset tracks
  const wandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.34, -0.02, 0.34),
    new THREE.Vector3(-0.68, -0.06, 0.36),
    new THREE.Vector3(-0.96, -0.12, 0.78),
    new THREE.Vector3(-1.12, -0.22, 1.14),
  ]);
  const wandTube = new THREE.Mesh(new THREE.TubeGeometry(wandCurve, 28, 0.032, 10, false), b.titanium);
  wandTube.castShadow = true;
  // Twin fine copper signal-lead capillaries hugging the wand
  const wandCollar1 = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 6, 12), b.brass);
  wandCollar1.position.copy(wandCurve.getPointAt(0.32));
  wandCollar1.rotation.y = 0.6;
  const wandCollar2 = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 6, 12), b.brass);
  wandCollar2.position.copy(wandCurve.getPointAt(0.70));
  wandCollar2.rotation.y = 0.9;
  probeArmGroup.add(wandTube, wandCollar1, wandCollar2);

  // Precision Headshell Cartridge & Sapphire Pointer-Probe Laser Stylus
  const tipPos = wandCurve.getPointAt(1.0);
  const headShellG = new THREE.Group();
  headShellG.position.copy(tipPos);
  headShellG.rotation.y = -0.68;
  const hsBody = new THREE.Mesh(makeChamferedSlab(0.085, 0.14, 0.024, 0.068, 0.01), b.gunmetal);
  hsBody.position.set(0, -0.05, 0.04);
  const hsRim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.24), b.brass);
  hsRim.position.set(0, 0.015, 0.04);
  const fingerLift = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.010, 6, 10, Math.PI), b.copper);
  fingerLift.position.set(0.10, -0.02, 0.06);
  fingerLift.rotation.x = Math.PI / 2;
  const stylusHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.040, 0.16, 10), b.titanium);
  stylusHousing.position.set(0, -0.13, 0.06);
  const stylusCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.20, 6), accentMat);
  stylusCrystal.rotation.x = Math.PI;
  stylusCrystal.position.set(0, -0.29, 0.06);
  // Soft cyan additive read beam converging cleanly from crystal tip (y=1.27) straight to disc top (y=1.113)
  const laserCone = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.064, 0.20, 12, 1, true), probeLaserMat);
  laserCone.position.set(0, -0.45, 0.06);
  laserCone.renderOrder = 4;
  headShellG.add(hsBody, hsRim, fingerLift, stylusHousing, stylusCrystal, laserCone);
  probeArmGroup.add(headShellG);
  g.add(probeArmGroup);

  // =========================================================================
  // 4. REAR STRUCTURAL PERCH GANTRY & ASTRONOMICAL ROUTING HALO
  // =========================================================================
  const perchZ = -0.92;
  // Twin curved arched brass gantry legs bolted solidly into baseCurb top (y = 0.14)
  for (const sx of [-1, 1]) {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.84, 0.14, -1.04),
      new THREE.Vector3(sx * 0.78, 0.88, -1.10),
      new THREE.Vector3(sx * 0.48, 1.48, -0.96),
      new THREE.Vector3(sx * 0.30, 1.72, perchZ),
    ]);
    const legTube = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 18, 0.048, 8, false), b.brass);
    legTube.castShadow = true;
    const footFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 10), b.gunmetal);
    footFlange.position.set(sx * 0.84, 0.18, -1.04);
    const trussBrace = makeStrutBetween(
      new THREE.Vector3(sx * 0.74, 0.92, -1.08),
      new THREE.Vector3(sx * 0.28, 1.18, -0.82),
      0.020,
      0.020,
      6,
      b.copper,
    );
    g.add(legTube, footFlange, trussBrace);
  }
  // Horizontal copper perch bar gripped by the mechanical Myna's talons
  const perchBar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.82, 12), b.copper);
  perchBar.rotation.z = Math.PI / 2;
  perchBar.position.set(0, 1.72, perchZ);
  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), b.brass);
    cap.position.set(sx * 0.42, 1.72, perchZ);
    g.add(cap);
  }
  g.add(perchBar);

  // Rear Astronomical Protractor Decision Halo framing the bird's crest
  const haloG = new THREE.Group();
  haloG.position.set(0, 2.74, -1.16);
  const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.024, 8, 48), b.brass);
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.016, 6, 40), b.titanium);
  haloG.add(haloOuter, haloInner);
  for (let hi = 0; hi < 24; hi++) {
    const ha = (hi / 24) * Math.PI * 2;
    const maj = hi % 4 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(maj ? 0.028 : 0.014, maj ? 0.09 : 0.045, 0.022),
      maj ? accentMat : b.copper,
    );
    tick.position.set(Math.cos(ha) * 1.06, Math.sin(ha) * 1.06, 0);
    tick.rotation.z = ha - Math.PI / 2;
    haloG.add(tick);
  }
  // Support struts tying halo into perch gantry
  for (const sx of [-1, 1]) {
    g.add(
      makeStrutBetween(
        new THREE.Vector3(sx * 0.30, 1.72, perchZ),
        new THREE.Vector3(sx * 0.62, 1.88, -1.16),
        0.022,
        0.022,
        6,
        b.brass,
      ),
    );
  }

  // 3 Compact Routing Decision Node Plaques on the Halo (HDR · ROUTE · SKIP)
  const routeNodes: Array<[number, string, string, THREE.MeshStandardMaterial]> = [
    [Math.PI * 0.80, 'HDR', '#22d3ee', accentMat],
    [Math.PI * 0.50, 'ROUTE', '#34d399', emeraldAccentMat],
    [Math.PI * 0.20, 'SKIP', '#f59e0b', amberAccentMat],
  ];
  for (const [ra, label, hex, gemMat] of routeNodes) {
    const nx = Math.cos(ra) * 1.28;
    const ny = Math.sin(ra) * 1.28;
    const rBadge = new THREE.Group();
    rBadge.position.set(nx, ny, 0.06);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.026), b.gunmetal);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.145, 0.012), b.brass);
    rim.position.z = -0.01;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.115), getRouteBadgeMat(textures, label, hex));
    face.position.z = 0.016;
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), gemMat);
    pin.position.set(0, -0.095, 0.01);
    rBadge.add(back, rim, face, pin);
    haloG.add(rBadge);
  }
  g.add(haloG);

  // =========================================================================
  // 5. HERO CENTERPIECE: ARTICULATED MECHANICAL HILL MYNA AUTOMATON
  // =========================================================================
  const birdG = new THREE.Group();
  birdG.position.set(0, 1.72, perchZ);
  g.add(birdG);

  // Articulated brass legs & 3-toe mechanical talons gripping the horizontal copper perch
  for (const sx of [-1, 1]) {
    const hip = new THREE.Vector3(sx * 0.16, 0.34, 0.02);
    const knee = new THREE.Vector3(sx * 0.17, 0.18, -0.04);
    const ankle = new THREE.Vector3(sx * 0.15, 0.03, 0.01);
    birdG.add(
      makeStrutBetween(hip, knee, 0.034, 0.026, 8, b.brass),
      makeStrutBetween(knee, ankle, 0.024, 0.020, 8, b.brass),
    );
    const jointBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), b.copper);
    jointBall.position.copy(knee);
    birdG.add(jointBall);
    // 3 forward curved talons + 1 rear hallux talon wrapping around perch bar
    for (const toeAngle of [-0.28, 0, 0.28]) {
      const toe = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.014, 6, 10, Math.PI * 0.9), mynaGoldMat);
      toe.position.set(sx * 0.15 + Math.sin(toeAngle) * 0.045, 0.01, 0.0);
      toe.rotation.y = Math.PI / 2 + toeAngle;
      toe.rotation.z = -0.3;
      birdG.add(toe);
    }
  }

  // Swept Torso Group tilted forward peering attentively down at the pointer-probe platter
  const torsoG = new THREE.Group();
  torsoG.position.set(0, 0.42, 0.02);
  torsoG.rotation.x = 0.28;
  birdG.add(torsoG);

  // Organic LatheGeometry Avian Fuselage Hull
  const bodyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.04, -0.18),
    new THREE.Vector2(0.18, -0.02),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.28, 0.86),
    new THREE.Vector2(0.20, 1.08),
    new THREE.Vector2(0.14, 1.18),
  ];
  const torsoHull = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 18), b.gunmetal);
  torsoHull.castShadow = true;
  torsoG.add(torsoHull);

  // Layered overlapping machined-brass & titanium breast armor plates wrapping chest contour
  for (let pi = 0; pi < 5; pi++) {
    const py = 0.18 + pi * 0.15;
    const pr = 0.29 + Math.sin((pi / 4) * Math.PI) * 0.036;
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(pr, 0.026, 6, 16, Math.PI * 0.92),
      pi % 2 === 0 ? b.brass : b.titanium,
    );
    band.rotation.x = Math.PI / 2 + 0.12;
    band.rotation.z = Math.PI * 0.04;
    band.position.set(0, py, 0.04);
    torsoG.add(band);
  }

  // Exposed Transparent Cyan-Glass Chest Cavity housing the Spinning ONNX Neural Core!
  const chestFrame = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.024, 8, 24), b.brass);
  chestFrame.position.set(0, 0.62, 0.27);
  const chestGlass = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), b.cyanGlass);
  chestGlass.scale.set(1, 1, 0.58);
  chestGlass.position.set(0, 0.62, 0.26);
  chestGlass.renderOrder = 3;
  const onnxHeartCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), accentMat);
  onnxHeartCore.userData.noMerge = true;
  onnxHeartCore.position.set(0, 0.62, 0.25);
  const onnxHeartRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 6, 20), mynaGoldMat);
  onnxHeartRing.userData.noMerge = true;
  onnxHeartRing.position.set(0, 0.62, 0.25);
  torsoG.add(chestFrame, chestGlass, onnxHeartCore, onnxHeartRing);

  // Dorsal spine truss & copper neural conduits running down into the perch hub
  for (let di = 0; di < 5; di++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.14), b.copper);
    fin.position.set(0, 0.16 + di * 0.20, -0.29 - (di === 2 ? 0.02 : 0));
    fin.rotation.x = -0.35;
    torsoG.add(fin);
  }
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.96, -0.18),
    new THREE.Vector3(0.12, 0.52, -0.30),
    new THREE.Vector3(0.06, 0.04, -0.22),
  ]);
  const conduitL = new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 14, 0.018, 6, false), accentMat);
  const conduitR = conduitL.clone();
  conduitR.scale.x = -1;
  torsoG.add(conduitL, conduitR);

  // Layered Fanned Tail-Feather Stabilizer Blades (5 overlapping beveled vanes sweeping down & back)
  const tailGeo = makeFeatherGeometry(0.92, 0.18, 0.022);
  const tailG = new THREE.Group();
  tailG.position.set(0, -0.04, -0.18);
  tailG.rotation.x = -0.68;
  for (let ti = -2; ti <= 2; ti++) {
    const tfG = new THREE.Group();
    tfG.rotation.y = Math.PI / 2 + ti * 0.18;
    const vane = new THREE.Mesh(tailGeo, Math.abs(ti) % 2 === 0 ? b.gunmetal : cyanAlloy);
    vane.rotation.x = Math.PI / 2;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.018, 0.032), b.brass);
    spine.position.set(0.42, 0, 0);
    tfG.add(vane, spine);
    tailG.add(tfG);
  }
  torsoG.add(tailG);

  // Expressive Articulated Hill Myna Head (golden wattles, crest crown, aperture eyes, hinged beak)
  const headG = new THREE.Group();
  headG.userData.noMerge = true;
  headG.position.set(0, 1.24, 0.06);
  headG.rotation.x = -0.10;
  torsoG.add(headG);

  const craniumPts: THREE.Vector2[] = [
    new THREE.Vector2(0.14, -0.08),
    new THREE.Vector2(0.20, 0.06),
    new THREE.Vector2(0.21, 0.18),
    new THREE.Vector2(0.17, 0.30),
    new THREE.Vector2(0.08, 0.36),
    new THREE.Vector2(0.01, 0.37),
  ];
  const cranium = new THREE.Mesh(new THREE.LatheGeometry(craniumPts, 16), b.gunmetal);
  cranium.scale.set(0.96, 1.0, 1.12);
  cranium.castShadow = true;
  headG.add(cranium);

  // Swept-back 3-blade machined crest crown atop the Myna's head
  const crestGeo = makeFeatherGeometry(0.38, 0.08, 0.016);
  for (let ci = 0; ci < 3; ci++) {
    const cf = new THREE.Mesh(crestGeo, ci === 1 ? accentMat : b.brass);
    cf.position.set(0, 0.32 - ci * 0.03, 0.02 - ci * 0.06);
    cf.rotation.y = Math.PI / 2;
    cf.rotation.z = 0.42 - ci * 0.16;
    headG.add(cf);
  }

  // Distinctive Hill Myna golden-amber cheek wattles curling behind each optic eye
  for (const sx of [-1, 1]) {
    const wattleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.18, 0.14, 0.04),
      new THREE.Vector3(sx * 0.22, 0.10, -0.08),
      new THREE.Vector3(sx * 0.16, 0.04, -0.18),
    ]);
    const wattle = new THREE.Mesh(new THREE.TubeGeometry(wattleCurve, 12, 0.028, 8, false), mynaGoldMat);
    headG.add(wattle);

    // Recessed brass aperture optical camera eye + glowing cyan lens iris
    const eyeSocket = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.018, 8, 16), b.brass);
    eyeSocket.position.set(sx * 0.165, 0.18, 0.12);
    eyeSocket.rotation.y = sx * 1.15;
    const eyeIris = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), accentMat);
    eyeIris.position.set(sx * 0.172, 0.18, 0.125);
    headG.add(eyeSocket, eyeIris);
  }

  // Sharp curved two-part amber-gold hinged beak with copper collar seam
  const beakCollar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 6, 14), b.copper);
  beakCollar.position.set(0, 0.12, 0.22);
  const beakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.38, 6), mynaGoldMat);
  beakUpper.rotation.x = Math.PI / 2 + 0.16;
  beakUpper.scale.set(0.86, 1.0, 0.72);
  beakUpper.position.set(0, 0.14, 0.38);
  const beakLower = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.28, 6), b.brass);
  beakLower.rotation.x = Math.PI / 2 + 0.04;
  beakLower.scale.set(0.80, 1.0, 0.56);
  beakLower.position.set(0, 0.08, 0.34);
  headG.add(beakCollar, beakUpper, beakLower);

  // =========================================================================
  // 6. BREATHING MULTI-TIER MECHANICAL WINGS (7 Primary + 5 Secondary + 5 Coverts)
  // =========================================================================
  const wingPivotGroups: THREE.Group[] = [];
  const primaryFeatherGeo = makeFeatherGeometry(1.72, 0.18, 0.024);
  const secondaryFeatherGeo = makeFeatherGeometry(1.18, 0.17, 0.022);
  const covertFeatherGeo = makeFeatherGeometry(0.58, 0.15, 0.026);

  for (const sx of [-1, 1]) {
    const wingG = new THREE.Group();
    wingG.userData.noMerge = true;
    wingG.position.set(sx * 0.28, 0.84, -0.02);
    // Sweep wings gracefully upward and slightly back
    wingG.rotation.y = -sx * 0.24;
    wingG.rotation.x = -0.14;
    torsoG.add(wingG);
    wingPivotGroups.push(wingG);

    // Shoulder ball-joint housing + hydraulic copper actuator rod
    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), b.brass);
    const shoulderCollar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 16), b.copper);
    shoulderCollar.rotation.y = Math.PI / 2;
    wingG.add(shoulderBall, shoulderCollar);

    // Swept leading-edge brass arm spar running up the wing arch
    const sparCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.02),
      new THREE.Vector3(sx * 0.44, 0.36, 0.05),
      new THREE.Vector3(sx * 0.86, 0.68, 0.02),
      new THREE.Vector3(sx * 1.18, 0.88, -0.02),
    ]);
    const sparTube = new THREE.Mesh(new THREE.TubeGeometry(sparCurve, 18, 0.036, 8, false), b.brass);
    wingG.add(sparTube);

    // Stratum 1: 7 Dramatic Primary Flight Feathers (Extruded airfoil vanes + brass rachis + cyan edge)
    for (let pi = 0; pi < 7; pi++) {
      const f = pi / 6;
      const anchor = sparCurve.getPointAt(0.28 + f * 0.72);
      const bladeG = new THREE.Group();
      bladeG.position.copy(anchor);
      // Mirror feather outward along sx by rotating around Y if sx < 0
      bladeG.rotation.y = sx > 0 ? 0 : Math.PI;
      bladeG.rotation.z = 0.08 + f * 0.72;
      bladeG.rotation.x = -0.08 + f * 0.06;

      const scaleLen = 0.76 + Math.sin(f * Math.PI * 0.85) * 0.32;
      const vane = new THREE.Mesh(primaryFeatherGeo, pi % 2 === 0 ? cyanAlloy : b.cyanGlass);
      vane.scale.set(scaleLen, 1, 1);
      vane.castShadow = true;

      const rachis = new THREE.Mesh(new THREE.BoxGeometry(1.62 * scaleLen, 0.020, 0.036), b.brass);
      rachis.position.set(0.81 * scaleLen, 0.008, 0);

      const hingeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.06, 8), b.copper);
      hingeCollar.rotation.z = Math.PI / 2;

      const tipCap = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 4), accentMat);
      tipCap.rotation.z = -Math.PI / 2;
      tipCap.position.set(1.70 * scaleLen, 0, 0);

      bladeG.add(vane, rachis, hingeCollar, tipCap);
      wingG.add(bladeG);
    }

    // Stratum 2: 5 Mid-Tier Secondary Flight Feathers tucked behind/below primaries
    for (let si = 0; si < 5; si++) {
      const f = si / 4;
      const anchor = sparCurve.getPointAt(0.14 + f * 0.60);
      const sG = new THREE.Group();
      sG.position.set(anchor.x, anchor.y - 0.06, anchor.z - 0.06);
      sG.rotation.y = sx > 0 ? -0.10 : Math.PI + 0.10;
      sG.rotation.z = -0.22 + f * 0.56;
      const vane = new THREE.Mesh(secondaryFeatherGeo, si % 2 === 0 ? b.titanium : b.cyanGlass);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.016, 0.030), b.copper);
      spine.position.set(0.53, 0, 0);
      sG.add(vane, spine);
      wingG.add(sG);
    }

    // Stratum 3: 5 Overlapping Upper Wing Covert Armor Plates hugging the shoulder spar
    for (let ci = 0; ci < 5; ci++) {
      const f = ci / 4;
      const anchor = sparCurve.getPointAt(0.06 + f * 0.56);
      const cG = new THREE.Group();
      cG.position.set(anchor.x, anchor.y + 0.04, anchor.z + 0.06);
      cG.rotation.y = sx > 0 ? 0.06 : Math.PI - 0.06;
      cG.rotation.z = -0.08 + f * 0.48;
      const plate = new THREE.Mesh(covertFeatherGeo, ci % 2 === 0 ? b.brass : b.gunmetal);
      const trimDot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), mynaGoldMat);
      trimDot.position.set(0.14, 0, 0.022);
      cG.add(plate, trimDot);
      wingG.add(cG);
    }
  }

  // =========================================================================
  // 7. ZERO-GC CHOREOGRAPHED KINETIC ANIMATION LOOP
  // =========================================================================
  const animRoot = new THREE.Group();
  animRoot.userData.noMerge = true;
  g.add(animRoot);

  addAnimatedGroup(animRoot, ({ elapsed }) => {
    // Smooth constant silicon-wafer byte-stream rotation
    rotatingPlatter.rotation.y = elapsed * 0.58;
    onnxSpindleGem.rotation.y = -elapsed * 1.4;

    // Gentle non-repeating pointer-probe sweep seeking across the 4 targeted byte offsets
    probeArmGroup.rotation.y = 0.04 + Math.sin(elapsed * 0.92) * 0.20 + Math.sin(elapsed * 2.15) * 0.04;
    probeArmGroup.rotation.x = Math.sin(elapsed * 1.8) * 0.015;

    // Spinning quantized ONNX neural heart inside the Myna's glass chest window
    onnxHeartCore.rotation.y = elapsed * 1.6;
    onnxHeartCore.rotation.x = elapsed * 0.95;
    onnxHeartRing.rotation.z = -elapsed * 1.25;

    // Expressive slow head-tracking scan following the sweeping pointer-probe stylus
    headG.rotation.y = Math.sin(elapsed * 0.92) * 0.26;
    headG.rotation.x = -0.10 + Math.sin(elapsed * 0.6) * 0.04;

    // Subtle living rhythmic spread/fold across both multi-tier articulated wings
    const wingLift = Math.sin(elapsed * 1.15) * 0.055;
    wingPivotGroups[0].rotation.z = -wingLift;
    wingPivotGroups[1].rotation.z = wingLift;

    // Precision strobe lamp heartbeat pulsing in sync with the turntable timing notches
    const strobePulse = 1.0 + Math.max(0, Math.sin(elapsed * 12.0)) * 0.14;
    strobeLamp.scale.setScalar(strobePulse);
  });

  court.add(g);
}
