import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';

export interface BurnMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
  crimsonGlass: THREE.MeshPhysicalMaterial;
  gaugeDialMat: THREE.MeshStandardMaterial;
}

export interface BurnBuildOptions {
  textures: ProceduralTextureSet;
  bundle: BurnMaterialBundle;
  accentMat: THREE.MeshStandardMaterial;
  amberAlloy: THREE.MeshStandardMaterial;
  crimsonAccentMat: THREE.MeshStandardMaterial;
  stageZ: number;
  faceDir: number;
  makeChamferedSlab: (
    halfW: number,
    halfD: number,
    chamfer: number,
    height: number,
    bevel?: number,
  ) => THREE.BufferGeometry;
  buildGear: (
    radius: number,
    rimWidth: number,
    thickness: number,
    toothCount: number,
    spokeCount: number,
    wheelMat: THREE.Material,
    hubMat: THREE.Material,
  ) => THREE.Group;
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
 * High-resolution ULP 1.0 Chronometer master dial with sunburst obsidian-bronze finish,
 * micro-unit percentage ticks, amber→orange→crimson hard-cutoff arc, and sub-dial borders.
 */
function getBurnMasterDialMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('foundry-burn-master-dial-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const cx = 256;
    const cy = 256;

    // Deep brushed obsidian-to-espresso radial gradient
    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 256);
    bg.addColorStop(0.0, '#1d140c');
    bg.addColorStop(0.45, '#110d0b');
    bg.addColorStop(0.82, '#0b0e14');
    bg.addColorStop(1.0, '#05070a');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 254, 0, Math.PI * 2);
    ctx.fill();

    // Subtle radial sunburst guilloché rays
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.055)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      ctx.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238);
      ctx.stroke();
    }

    // Concentric engraved brass chapter rings
    const rings: Array<[number, string, number]> = [
      [242, 'rgba(217, 179, 108, 0.85)', 4.5],
      [204, 'rgba(217, 179, 108, 0.55)', 2.2],
      [182, 'rgba(245, 158, 11, 0.28)', 1.5],
      [112, 'rgba(217, 179, 108, 0.45)', 2.0],
    ];
    for (const [r, stroke, lw] of rings) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sweeping Budget Governance Arc (0% -> 70% amber, 70% -> 85% orange, 85% -> 100% crimson cutoff)
    ctx.lineCap = 'butt';
    ctx.lineWidth = 14;
    const startA = -Math.PI * 0.5;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, 193, startA, startA + Math.PI * 2 * 0.70);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, 193, startA + Math.PI * 2 * 0.70, startA + Math.PI * 2 * 0.85);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(239, 68, 68, 0.96)';
    ctx.beginPath();
    ctx.arc(cx, cy, 193, startA + Math.PI * 2 * 0.85, startA + Math.PI * 2 * 0.992);
    ctx.stroke();

    // 60 precision outer micro-unit ticks
    for (let i = 0; i < 60; i++) {
      const a = startA + (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const isDanger = i >= 51;
      const r0 = major ? 209 : 220;
      const r1 = 236;
      ctx.strokeStyle = isDanger ? '#ef4444' : major ? '#fde68a' : 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = major ? 3.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Tabular percentage numerals around inner chapter ring
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels = ['00', '10', '20', '30', '40', '50', '60', '70', '80', '90'];
    for (let i = 0; i < labels.length; i++) {
      const a = startA + (i / 10) * Math.PI * 2;
      ctx.fillStyle = i >= 8 ? '#f87171' : '#fcd34d';
      ctx.fillText(labels[i], cx + Math.cos(a) * 161, cy + Math.sin(a) * 161);
    }

    // Recessed bezel rings around 9 o'clock (QUOTA) and 3 o'clock (RATE) sub-dials
    for (const sx of [-1, 1]) {
      const scx = cx + sx * 164;
      const scy = cy;
      ctx.fillStyle = '#070a0f';
      ctx.beginPath();
      ctx.arc(scx, scy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9b36c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(scx, scy, 44, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Recessed 6 o'clock tourbillon aperture ring
    ctx.fillStyle = '#040609';
    ctx.beginPath();
    ctx.arc(cx, cy + 148, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + 148, 54, 0, Math.PI * 2);
    ctx.stroke();

    // Engraved horological legends
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText('burn', cx, cy - 86);

    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('ULP 1.0 · LEDGER', cx, cy - 64);

    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('MICRO-UNIT · 0-DEP', cx, cy + 68);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'foundry-burn-master-dial-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.36,
      roughness: 0.24,
      metalness: 0.48,
    }),
  );
}

/**
 * Circular brass-and-obsidian sub-dial texture for the 9 o'clock (QUOTA) and 3 o'clock (RATE) meters.
 */
function getBurnSubDialMat(
  textures: ProceduralTextureSet,
  label: string,
  cacheSuffix: string,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`foundry-burn-subdial-${cacheSuffix}-v1`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const cx = 128;
    const cy = 128;

    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.arc(cx, cy, 124, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    // Sweeping gauge arc
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, 90, Math.PI * 0.75, Math.PI * 1.9);
    ctx.stroke();

    ctx.strokeStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 90, Math.PI * 1.9, Math.PI * 2.25);
    ctx.stroke();

    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * 0.75 + (i / 12) * Math.PI * 1.5;
      ctx.strokeStyle = i >= 10 ? '#f87171' : '#fef3c7';
      ctx.lineWidth = i % 3 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68);
      ctx.lineTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(label, cx, cy + 54);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `foundry-burn-subdial-mat-${cacheSuffix}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.35,
    }),
  );
}

/**
 * Builds the ultra-detailed burn ULP 1.0 Chronometer Token Ledger Orrery monument.
 * Grounded flush at y = 0 inside the returned group placed at the dais top (y = 0.49).
 */
export function buildBurnMonument(court: THREE.Group, opts: BurnBuildOptions): void {
  const {
    textures,
    bundle: b,
    accentMat,
    amberAlloy,
    crimsonAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab,
    buildGear,
    addAnimatedGroup,
  } = opts;

  const masterDialMat = getBurnMasterDialMat(textures);
  const quotaSubMat = getBurnSubDialMat(textures, 'QUOTA', 'quota');
  const rateSubMat = getBurnSubDialMat(textures, 'RATE', 'rate');

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const dialCenterY = 2.54;

  // =========================================================================
  // 1. CENTRAL ATOMIC APPEND-ONLY LEDGER PEDESTAL (y = 0.0 -> 0.96)
  // =========================================================================
  const pedBase = new THREE.Mesh(makeChamferedSlab(0.68, 0.68, 0.22, 0.16, 0.024), b.gunmetal);
  pedBase.position.set(0, 0, 0);
  pedBase.castShadow = true;
  pedBase.receiveShadow = true;
  const pedBrassRing = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.08, 12), b.brass);
  pedBrassRing.position.y = 0.20;
  const pedGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.56, 20), b.amberGlass);
  pedGlass.position.y = 0.52;
  pedGlass.renderOrder = 2;
  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.12, 12), b.brass);
  pedCap.position.y = 0.86;
  const pedCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.08, 12), b.gunmetal);
  pedCrown.position.y = 0.96;
  g.add(pedBase, pedBrassRing, pedGlass, pedCap, pedCrown);

  // Inner rotating stack of append-only ledger block rings inside glass cylinder
  const ledgerStack = new THREE.Group();
  ledgerStack.userData.noMerge = true;
  ledgerStack.position.y = 0.52;
  for (let li = -2; li <= 2; li++) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.30, 0.06, 8),
      li % 2 === 0 ? amberAlloy : b.copper,
    );
    disc.position.y = li * 0.105;
    disc.rotation.y = li * 0.35;
    const edgeGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.305, 0.011, 6, 16),
      li === 2 ? crimsonAccentMat : accentMat,
    );
    edgeGlow.rotation.x = Math.PI / 2;
    edgeGlow.position.y = li * 0.105;
    ledgerStack.add(disc, edgeGlow);
  }
  g.add(ledgerStack);

  // 4 radial copper cooling fins cradling the glass ledger drum
  for (let fi = 0; fi < 4; fi++) {
    const fa = (fi / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.16), b.copper);
    fin.position.set(Math.cos(fa) * 0.48, 0.52, Math.sin(fa) * 0.48);
    fin.rotation.y = -fa + Math.PI / 2;
    const finCap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), b.brass);
    finCap.position.set(Math.cos(fa) * 0.48, 0.86, Math.sin(fa) * 0.48);
    g.add(fin, finCap);
  }

  // =========================================================================
  // 2. MONUMENTAL TRUSS-BRACED A-FRAME TRUNNION TOWERS (x = ±1.44)
  // =========================================================================
  const switchLevers: THREE.Group[] = [];
  for (const sx of [-1, 1] as const) {
    const tx = sx * 1.44;
    // Beveled chassis rail foot tying front & rear legs cleanly on dais (clears outer abacus rack & stageGlow)
    const railFoot = new THREE.Mesh(makeChamferedSlab(0.17, 0.64, 0.07, 0.14, 0.018), b.gunmetal);
    railFoot.position.set(tx, 0, 0);
    railFoot.castShadow = true;
    railFoot.receiveShadow = true;
    const railTrim = new THREE.Mesh(makeChamferedSlab(0.13, 0.56, 0.05, 0.05, 0.010), b.brass);
    railTrim.position.set(tx, 0.14, 0);
    g.add(railFoot, railTrim);

    for (const bz of [-0.42, 0.42]) {
      for (const bx of [-0.10, 0.10]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.06, 6), b.titanium);
        bolt.position.set(tx + bx, 0.16, bz);
        g.add(bolt);
      }
    }

    // Twin inclined box-spine beams + brass edge ribs
    const frontFoot = new THREE.Vector3(tx, 0.18, 0.54);
    const rearFoot = new THREE.Vector3(tx, 0.18, -0.54);
    const apexHub = new THREE.Vector3(tx, dialCenterY, 0);

    const legF = makeStrutBetween(frontFoot, apexHub, 0.078, 0.098, 8, b.gunmetal);
    legF.castShadow = true;
    const legB = makeStrutBetween(rearFoot, apexHub, 0.078, 0.098, 8, b.gunmetal);
    legB.castShadow = true;
    const ribF = makeStrutBetween(
      new THREE.Vector3(tx + sx * 0.07, 0.22, 0.58),
      new THREE.Vector3(tx + sx * 0.06, dialCenterY, 0.04),
      0.018,
      0.022,
      6,
      b.brass,
    );
    const ribB = makeStrutBetween(
      new THREE.Vector3(tx + sx * 0.07, 0.22, -0.58),
      new THREE.Vector3(tx + sx * 0.06, dialCenterY, -0.04),
      0.018,
      0.022,
      6,
      b.brass,
    );
    g.add(legF, legB, ribF, ribB);

    // X-Braced Copper & Brass Cross-Truss Webbing between front & rear legs
    const pF1 = new THREE.Vector3().lerpVectors(frontFoot, apexHub, 0.30);
    const pB1 = new THREE.Vector3().lerpVectors(rearFoot, apexHub, 0.30);
    const pF2 = new THREE.Vector3().lerpVectors(frontFoot, apexHub, 0.62);
    const pB2 = new THREE.Vector3().lerpVectors(rearFoot, apexHub, 0.62);
    g.add(
      makeStrutBetween(pF1, pB1, 0.032, 0.032, 8, b.brass),
      makeStrutBetween(pF2, pB2, 0.026, 0.026, 8, b.brass),
      makeStrutBetween(pF1, pB2, 0.018, 0.018, 6, b.copper),
      makeStrutBetween(pB1, pF2, 0.018, 0.018, 6, b.copper),
    );

    // Flanged Brass Trunnion Bearing Housing with 6 perimeter bolts & oil cup
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 16), b.brass);
    housing.rotation.z = Math.PI / 2;
    housing.position.copy(apexHub);
    const innerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.40, 14), b.gunmetal);
    innerRing.rotation.z = Math.PI / 2;
    innerRing.position.copy(apexHub);
    const capOuter = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 20), b.copper);
    capOuter.rotation.y = Math.PI / 2;
    capOuter.position.set(tx + sx * 0.175, dialCenterY, 0);
    const oilCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.12, 8), b.brass);
    oilCup.position.set(tx, dialCenterY + 0.24, 0);
    const oilGem = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), accentMat);
    oilGem.position.set(tx, dialCenterY + 0.31, 0);
    g.add(housing, innerRing, capOuter, oilCup, oilGem);

    // Rear angled hydraulic damper bracing from floor foot to rear dial frame
    const dampA = new THREE.Vector3(tx - sx * 0.16, 0.22, -0.52);
    const dampB = new THREE.Vector3(tx - sx * 0.22, dialCenterY - 0.12, -0.18);
    const dampMid = new THREE.Vector3().lerpVectors(dampA, dampB, 0.55);
    g.add(
      makeStrutBetween(dampA, dampMid, 0.044, 0.050, 10, b.copper),
      makeStrutBetween(dampMid, dampB, 0.024, 0.024, 8, b.titanium),
    );

    // Curved Copper Thermal Feed Conduit connecting Atomic Ledger base -> Trunnion Tower
    const feedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.42, 0.72, 0),
      new THREE.Vector3(sx * 0.96, 0.92, 0),
      new THREE.Vector3(tx - sx * 0.12, 1.38, 0),
      new THREE.Vector3(tx, dialCenterY - 0.20, 0),
    ]);
    const feedPipe = new THREE.Mesh(new THREE.TubeGeometry(feedCurve, 22, 0.036, 10, false), b.copper);
    g.add(feedPipe);
    for (const ft of [0.25, 0.55, 0.82]) {
      const fp = feedCurve.getPointAt(ft);
      const ftan = feedCurve.getTangentAt(ft).normalize();
      const flange = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.011, 6, 12), b.brass);
      flange.position.copy(fp);
      flange.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ftan);
      g.add(flange);
    }

    // Circuit-Breaker Knife-Switch Pod mounted on front face of A-frame leg
    const switchG = new THREE.Group();
    switchG.position.set(tx, 1.32, 0.40);
    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.14), b.gunmetal);
    const boxRim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.06), b.brass);
    boxRim.position.z = -0.05;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.046, 10, 8),
      sx < 0 ? accentMat : crimsonAccentMat,
    );
    beacon.position.set(0, 0.11, 0.08);
    const leverPivot = new THREE.Group();
    leverPivot.userData.noMerge = true;
    leverPivot.position.set(0, -0.06, 0.06);
    const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.19, 0.03), b.copper);
    leverArm.position.y = 0.08;
    const leverKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.10, 10),
      sx < 0 ? amberAlloy : crimsonAccentMat,
    );
    leverKnob.rotation.z = Math.PI / 2;
    leverKnob.position.y = 0.17;
    leverPivot.add(leverArm, leverKnob);
    switchLevers.push(leverPivot);
    switchG.add(boxBody, boxRim, beacon, leverPivot);
    g.add(switchG);
  }

  // Ground tie-rail uniting both A-frame footings cleanly across the dais floor
  const tieRail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.88, 10), b.brass);
  tieRail.rotation.z = Math.PI / 2;
  tieRail.position.set(0, 0.08, -0.58);
  g.add(tieRail);

  // =========================================================================
  // 3. MONUMENTAL TILTED ULP 1.0 SKELETON CHRONOMETER DIAL (R = 1.44)
  // =========================================================================
  const dialPlane = new THREE.Group();
  dialPlane.position.set(0, dialCenterY, 0);
  dialPlane.rotation.x = -0.34;

  // Heavy machined gunmetal case barrel + stepped copper outer bezel + brass chapter rim
  const caseBarrel = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.48, 0.22, 48), b.gunmetal);
  caseBarrel.rotation.x = Math.PI / 2;
  caseBarrel.castShadow = true;
  const dialFace = new THREE.Mesh(new THREE.CircleGeometry(1.38, 48), masterDialMat);
  dialFace.position.z = 0.112;
  const outerBezelCopper = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.072, 12, 48), b.copper);
  outerBezelCopper.position.z = 0.07;
  const innerBezelBrass = new THREE.Mesh(new THREE.TorusGeometry(1.37, 0.038, 10, 48), b.brass);
  innerBezelBrass.position.z = 0.135;
  dialPlane.add(caseBarrel, dialFace, outerBezelCopper, innerBezelBrass);

  // 24 perimeter machined knurl ribs + 12 raised brass baguette hour markers
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const knurl = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.075, 0.26), b.brass);
    knurl.position.set(Math.cos(a) * 1.49, Math.sin(a) * 1.49, 0);
    knurl.rotation.z = a - Math.PI / 2;
    dialPlane.add(knurl);

    if (i % 2 === 0) {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(i === 0 ? 0.068 : 0.044, i % 6 === 0 ? 0.17 : 0.12, 0.038),
        i === 0 || i >= 20 ? crimsonAccentMat : b.brass,
      );
      marker.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0.132);
      marker.rotation.z = a - Math.PI / 2;
      dialPlane.add(marker);
    }
  }

  // Rear 360° craftsmanship: radial copper heatsink fins & central winding crown ring
  const rearPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.20, 0.06, 36), b.basalt);
  rearPlate.rotation.x = Math.PI / 2;
  rearPlate.position.z = -0.13;
  const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.036, 8, 32), b.brass);
  rearRing.position.z = -0.17;
  const rearBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), b.copper);
  rearBoss.rotation.x = Math.PI / 2;
  rearBoss.position.z = -0.19;
  dialPlane.add(rearPlate, rearRing, rearBoss);
  for (let ri = 0; ri < 12; ri++) {
    const a = (ri / 12) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.72, 0.08), b.copper);
    fin.position.set(Math.cos(a) * 0.74, Math.sin(a) * 0.74, -0.165);
    fin.rotation.z = a - Math.PI / 2;
    dialPlane.add(fin);
  }

  // Crowning 12 o'clock Circuit-Breaker Alarm Bell & Finial Spire
  const bellPed = new THREE.Group();
  bellPed.position.set(0, 1.56, 0);
  const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.18, 12), b.brass);
  const bDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    b.copper,
  );
  bDome.position.y = 0.08;
  const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.024, 8, 24), crimsonAccentMat);
  bRim.rotation.x = Math.PI / 2;
  bRim.position.y = 0.10;
  const bFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat);
  bFinial.position.y = 0.38;
  const bNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.22, 8), b.titanium);
  bNeedle.position.y = 0.50;
  const strikerPivot = new THREE.Group();
  strikerPivot.userData.noMerge = true;
  strikerPivot.position.set(0.26, 0.08, 0.08);
  const strikerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), b.brass);
  strikerArm.rotation.z = 0.72;
  strikerArm.position.set(-0.04, 0.05, 0);
  const strikerHead = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), b.brass);
  strikerHead.position.set(-0.08, 0.10, 0);
  strikerPivot.add(strikerArm, strikerHead);
  bellPed.add(bNeck, bDome, bRim, bFinial, bNeedle, strikerPivot);
  dialPlane.add(bellPed);

  // Flanking brass scroll lugs on left & right of dial connecting visually to trunnions
  for (const sx of [-1, 1] as const) {
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.24, 12), b.brass);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(sx * 1.44, 0, 0);
    dialPlane.add(lug);
  }

  // =========================================================================
  // 4. LAYERED ANIMATED SKELETON GEAR TRAIN, SUB-DIALS & TOURBILLON ESCAPEMENT
  // =========================================================================
  const greatWheel = buildGear(0.84, 0.040, 0.036, 28, 6, b.titanium, b.brass);
  greatWheel.position.z = 0.135;
  greatWheel.userData.noMerge = true;

  const glowTrack = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.022, 8, 42), accentMat);
  glowTrack.position.z = 0.155;

  // Planetary carrier with 3 orbiting miniature copper gears (clears sub-dials & tourbillon!)
  const planetCarrier = new THREE.Group();
  planetCarrier.userData.noMerge = true;
  planetCarrier.position.z = 0.178;
  const sunGear = buildGear(0.20, 0.024, 0.030, 14, 5, b.brass, b.gunmetal);
  sunGear.userData.noMerge = true;
  planetCarrier.add(sunGear);
  const planetGears: THREE.Group[] = [];
  for (let pi = 0; pi < 3; pi++) {
    const pa = (pi / 3) * Math.PI * 2;
    const pGear = buildGear(0.115, 0.016, 0.026, 10, 4, b.copper, b.brass);
    pGear.userData.noMerge = true;
    pGear.position.set(Math.cos(pa) * 0.34, Math.sin(pa) * 0.34, 0);
    planetGears.push(pGear);
    planetCarrier.add(pGear);
  }

  // Left (QUOTA) & Right (RATE) Sub-Dials with sweeping needles
  const subNeedles: THREE.Group[] = [];
  for (const [sx, sMat] of [
    [-1, quotaSubMat],
    [1, rateSubMat],
  ] as const) {
    const subG = new THREE.Group();
    subG.position.set(sx * 0.88, 0, 0.172);
    const subFace = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24), sMat);
    const subBezel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 24), b.brass);
    subBezel.position.z = 0.008;
    const sNeedle = new THREE.Group();
    sNeedle.userData.noMerge = true;
    sNeedle.position.z = 0.022;
    const nBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.15, 0.01), sx < 0 ? accentMat : crimsonAccentMat);
    nBar.position.y = 0.055;
    const nPin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 10), b.brass);
    nPin.rotation.x = Math.PI / 2;
    sNeedle.add(nBar, nPin);
    subNeedles.push(sNeedle);
    subG.add(subFace, subBezel, sNeedle);
    dialPlane.add(subG);
  }

  // 6 o'clock Flying Tourbillon Escapement with real arched brass bridge & oscillating balance wheel
  const tourbY = -0.80;
  const tourbBezel = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.024, 10, 32), b.copper);
  tourbBezel.position.set(0, tourbY, 0.145);
  const escapementWheel = buildGear(0.195, 0.020, 0.026, 15, 5, amberAlloy, b.brass);
  escapementWheel.userData.noMerge = true;
  escapementWheel.position.set(0, tourbY, 0.162);

  const balanceWheel = new THREE.Group();
  balanceWheel.userData.noMerge = true;
  balanceWheel.position.set(0, tourbY, 0.192);
  const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.015, 8, 24), b.brass);
  const bBar = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.016, 0.016), b.brass);
  const bSpring = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.008, 6, 20), accentMat);
  balanceWheel.add(bRing, bBar, bSpring);

  // Curved brass tourbillon bridge bolted to the dial face across the escapement
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.29, tourbY, 0.12),
    new THREE.Vector3(-0.15, tourbY, 0.235),
    new THREE.Vector3(0.0, tourbY, 0.25),
    new THREE.Vector3(0.15, tourbY, 0.235),
    new THREE.Vector3(0.29, tourbY, 0.12),
  ]);
  const tourbBridge = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 18, 0.019, 8, false), b.brass);
  const tourbJewel = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), crimsonAccentMat);
  tourbJewel.position.set(0, tourbY, 0.265);
  dialPlane.add(tourbBezel, escapementWheel, balanceWheel, tourbBridge, tourbJewel);

  // Fixed Crimson Hard-Cutoff Limit Pointer at 88% (approx 10:30 position)
  const cutoffAngle = -Math.PI * 0.5 + Math.PI * 2 * 0.88;
  const limitArm = new THREE.Group();
  limitArm.position.z = 0.215;
  limitArm.rotation.z = cutoffAngle - Math.PI * 0.5;
  const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.24, 0.016), crimsonAccentMat);
  lBar.position.y = 0.58;
  const lTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), crimsonAccentMat);
  lTip.position.y = 1.20;
  limitArm.add(lBar, lTip);

  // Main Layered Skeleton Spend Needle + High-Speed Micro-Unit Second Hand
  const needleGroup = new THREE.Group();
  needleGroup.userData.noMerge = true;
  needleGroup.position.z = 0.232;
  const needleSpine = new THREE.Mesh(new THREE.BoxGeometry(0.048, 1.12, 0.026), accentMat);
  needleSpine.position.y = 0.36;
  const needleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.34, 0.018), b.brass);
  needleFrame.position.y = 0.62;
  const needleTail = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), b.brass);
  needleTail.position.y = -0.30;
  const needleHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.078, 18), b.brass);
  needleHub.rotation.x = Math.PI / 2;
  const hubGem = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), crimsonAccentMat);
  hubGem.position.z = 0.042;
  needleGroup.add(needleSpine, needleFrame, needleTail, needleHub, hubGem);

  const microHand = new THREE.Group();
  microHand.userData.noMerge = true;
  microHand.position.z = 0.258;
  const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1.24, 0.014), crimsonAccentMat);
  mBar.position.y = 0.44;
  microHand.add(mBar);

  dialPlane.add(
    greatWheel,
    glowTrack,
    planetCarrier,
    limitArm,
    needleGroup,
    microHand,
  );
  g.add(dialPlane);

  // =========================================================================
  // 5. TWIN FRAMED PRECISION TOKEN-LEDGER ABACUS TOWERS (x = ±1.84, z = 0.28)
  // Positioned cleanly inside stageGlow inner radius (R = 2.216) & outside railFoot (1.628)
  // =========================================================================
  const abacusSliders: THREE.Group[] = [];
  for (const sx of [-1, 1] as const) {
    const rackG = new THREE.Group();
    rackG.position.set(sx * 1.86, 0, 0.28);

    // Grounded beveled footing slab uniting both rods per rack (max corner R ≈ 2.12 < 2.216)
    const rackBase = new THREE.Mesh(makeChamferedSlab(0.20, 0.15, 0.05, 0.14, 0.016), b.gunmetal);
    rackBase.castShadow = true;
    rackBase.receiveShadow = true;
    const rackBrass = new THREE.Mesh(makeChamferedSlab(0.16, 0.11, 0.04, 0.05, 0.010), b.brass);
    rackBrass.position.y = 0.14;
    rackG.add(rackBase, rackBrass);

    // Twin horizontal tie-bars locking the Abacus Tower solidly back into the A-frame tower
    for (const ty of [0.68, 1.66]) {
      const tie = makeStrutBetween(
        new THREE.Vector3(sx * 1.86, ty, 0.28),
        new THREE.Vector3(sx * 1.44, ty, ty < 1 ? 0.28 : 0.14),
        0.022,
        0.022,
        8,
        b.brass,
      );
      g.add(tie);
    }

    // Two precision vertical brushed-titanium guide rods per rack
    for (const rx of [-0.115, 0.115]) {
      const colSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.074, 0.12, 10), b.brass);
      colSocket.position.set(rx, 0.22, 0);
      const colRod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.02, 10), b.titanium);
      colRod.position.set(rx, 1.24, 0);
      rackG.add(colSocket, colRod);

      // Fixed bottom "Reserved Quota" stack of 3 copper beads
      for (let bi = 0; bi < 3; bi++) {
        const bead = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.020, 8, 14), b.copper);
        bead.rotation.x = Math.PI / 2;
        bead.position.set(rx, 0.34 + bi * 0.075, 0);
        rackG.add(bead);
      }

      // Live oscillating amber ledger slider sleeve with pointer fin & glow band
      const sliderG = new THREE.Group();
      sliderG.userData.noMerge = true;
      sliderG.position.set(rx, 1.15, 0);
      const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.18, 14), amberAlloy);
      const sRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 6, 16), accentMat);
      sRim.rotation.x = Math.PI / 2;
      const sCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.032, 12), b.brass);
      sCap.position.y = 0.095;
      const sBot = sCap.clone();
      sBot.position.y = -0.095;
      sliderG.add(sBody, sRim, sCap, sBot);
      abacusSliders.push(sliderG);
      rackG.add(sliderG);

      // Top Crimson "Hard Cap" Limiter Collar
      const capClamp = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 6, 14), crimsonAccentMat);
      capClamp.rotation.x = Math.PI / 2;
      capClamp.position.set(rx, 1.98, 0);
      rackG.add(capClamp);
    }

    // Central graduated copper calibration bar with 10 brass caliper tick notches
    const scaleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.88, 6), b.copper);
    scaleBar.position.set(0, 1.18, 0);
    rackG.add(scaleBar);
    for (let gi = 0; gi < 10; gi++) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.016, 0.022), gi >= 8 ? crimsonAccentMat : b.brass);
      tick.position.set(0, 0.62 + gi * 0.15, 0);
      rackG.add(tick);
    }

    // Machined brass arched pediment cap uniting the rack tops + glowing status beacon dome
    const pediment = new THREE.Mesh(makeChamferedSlab(0.22, 0.13, 0.04, 0.12, 0.016), b.brass);
    pediment.position.set(0, 2.22, 0);
    const domeLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 12, 10),
      sx < 0 ? accentMat : crimsonAccentMat,
    );
    domeLamp.position.set(0, 2.38, 0);
    const domeRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 6, 16), b.copper);
    domeRing.rotation.x = Math.PI / 2;
    domeRing.position.set(0, 2.35, 0);
    const finialPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.020, 0.22, 6), b.titanium);
    finialPin.position.set(0, 2.52, 0);
    rackG.add(pediment, domeLamp, domeRing, finialPin);

    g.add(rackG);

    // Sweeping front brass conduit connecting each Abacus Tower cleanly to the central Atomic Ledger drum
    const conduitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.68, 0.18, 0.28),
      new THREE.Vector3(sx * 1.08, 0.14, 0.48),
      new THREE.Vector3(sx * 0.50, 0.18, 0.34),
    ]);
    const conduitGlass = new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 16, 0.032, 8, false), b.amberGlass);
    const conduitCore = new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 16, 0.012, 6, false), accentMat);
    g.add(conduitGlass, conduitCore);
  }

  // =========================================================================
  // 6. ZERO-GC CHOREOGRAPHED KINETIC ANIMATION LOOP
  // =========================================================================
  const animRoot = new THREE.Group();
  animRoot.add(dialPlane);
  g.add(animRoot);

  addAnimatedGroup(animRoot, ({ elapsed }) => {
    // Great wheel + planetary gear train in interlocking ratios
    greatWheel.rotation.z = elapsed * 0.42;
    planetCarrier.rotation.z = -elapsed * 0.28;
    sunGear.rotation.z = elapsed * 1.15;
    for (let pi = 0; pi < planetGears.length; pi++) {
      planetGears[pi].rotation.z = -elapsed * 1.65;
    }

    // Authentic 6 o'clock tourbillon escapement + balance wheel oscillation
    escapementWheel.rotation.z = elapsed * 2.25 + Math.sin(elapsed * 11.0) * 0.04;
    balanceWheel.rotation.z = Math.sin(elapsed * 6.5) * 0.72;

    // Main spend needle + rapid micro-unit crimson hand
    needleGroup.rotation.z = -elapsed * 0.38;
    microHand.rotation.z = -elapsed * 1.85;

    // Side sub-dial needles (QUOTA & RATE)
    subNeedles[0].rotation.z = Math.sin(elapsed * 0.7) * 0.85 - 0.3;
    subNeedles[1].rotation.z = Math.sin(elapsed * 1.45) * 0.95;

    // Circuit-breaker striker bell subtle vibration & knife-switch pulse
    strikerPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.08;
    switchLevers[0].rotation.x = 0.22 + Math.sin(elapsed * 0.9) * 0.08;
    switchLevers[1].rotation.x = -0.18 + Math.sin(elapsed * 1.2) * 0.10;

    // Atomic ledger rotating block stack inside pedestal glass
    ledgerStack.rotation.y = elapsed * 0.55;

    // 4 staggered token ledger abacus sliders gliding along their calibrated racks
    for (let ai = 0; ai < abacusSliders.length; ai++) {
      abacusSliders[ai].position.y = 1.24 + Math.sin(elapsed * 1.35 + ai * 1.15) * 0.44;
    }
  });

  court.add(g);
}
