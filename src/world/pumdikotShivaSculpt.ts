import * as THREE from 'three';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { getCachedMaterial, getCachedTexture, mergeStaticMeshesByMaterial } from './meshOptimization';
import { PumdikotPbrMaterials } from './pumdikotTextures';

export interface PumdikotShivaSculptBuild {
  group: THREE.Group;
  animatedNodes: THREE.Object3D[];
}

function buildOmPalmTexture(): THREE.CanvasTexture {
  return getCachedTexture('pumdikot-om-palm-map-v2', () => {
    if (typeof document === 'undefined') {
      return new THREE.CanvasTexture({ width: 128, height: 128 } as unknown as HTMLCanvasElement);
    }
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#5faae3';
    ctx.fillRect(0, 0, 256, 256);

    const rad = ctx.createRadialGradient(128, 128, 10, 128, 128, 114);
    rad.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    rad.addColorStop(0.55, 'rgba(251, 191, 36, 0.28)');
    rad.addColorStop(1, 'rgba(95, 170, 227, 0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle lotus mandala ring around Om
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 132px Georgia, serif';
    ctx.strokeText('ॐ', 128, 134);
    ctx.fillText('ॐ', 128, 134);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

function createTaperedLimb(
  pts: Array<[number, number, number]>,
  rStart: number,
  rEnd: number,
  mat: THREE.Material,
  tubularSegments = 22,
  radialSegments = 16,
  midBulge = 0.0,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubularSegments, (rStart + rEnd) * 0.5, radialSegments, false);
  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const avg = (rStart + rEnd) * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / (radialSegments + 1));
    const t = Math.min(1, ringIdx / tubularSegments);
    curve.getPointAt(t, center);
    const bulge = midBulge * Math.sin(t * Math.PI);
    const r = THREE.MathUtils.lerp(rStart, rEnd, t) + bulge;
    const scale = r / Math.max(0.001, avg);
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * scale,
      center.y + (pos.getY(i) - center.y) * scale,
      center.z + (pos.getZ(i) - center.z) * scale,
    );
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSculptedLotusPetalMesh(
  width: number,
  height: number,
  thickness: number,
  cupDepth: number,
  mat: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.58, height * 0.14, width * 0.64, height * 0.62, 0, height);
  shape.bezierCurveTo(-width * 0.64, height * 0.62, -width * 0.58, height * 0.14, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: width * 0.05,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -thickness * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const v = Math.max(0, Math.min(1, y / height));
    const uNorm = x / (width * 0.52);
    const spine = Math.exp(-uNorm * uNorm * 4.5) * thickness * 0.45 * Math.sin(v * Math.PI);
    const cup = Math.sin(v * Math.PI) * cupDepth - uNorm * uNorm * cupDepth * 0.65;
    const curl = Math.pow(v, 2.3) * (thickness * 1.45);
    pos.setZ(i, z + cup + spine - curl);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addBeadedMala(
  parent: THREE.Group,
  pts: Array<[number, number, number]>,
  beadCount: number,
  beadRadius: number,
  beadMat: THREE.Material,
  accentMat: THREE.Material,
  pendant = false,
): void {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const beadGeo = new THREE.SphereGeometry(beadRadius, 8, 6);
  const accentGeo = new THREE.SphereGeometry(beadRadius * 1.24, 8, 6);
  const p = new THREE.Vector3();
  for (let i = 0; i < beadCount; i++) {
    const t = i / (beadCount - 1);
    curve.getPointAt(t, p);
    const isSpacer = i % 6 === 0 || (pendant && Math.abs(t - 0.5) < 0.03);
    const bead = new THREE.Mesh(isSpacer ? accentGeo : beadGeo, isSpacer ? accentMat : beadMat);
    bead.position.copy(p);
    bead.castShadow = true;
    parent.add(bead);
  }
  if (pendant) {
    curve.getPointAt(0.5, p);
    const pend = new THREE.Mesh(new THREE.OctahedronGeometry(beadRadius * 1.9, 1), accentMat);
    pend.scale.set(0.85, 1.35, 0.75);
    pend.position.set(p.x, p.y - beadRadius * 2.1, p.z + 0.04);
    parent.add(pend);
  }
}

function createDetailedDamaruGroup(
  mats: PumdikotPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const damaru = new THREE.Group();
  damaru.scale.setScalar(scale);

  // Hourglass wooden body via LatheGeometry (axis along Y, welded normals)
  const bodyPts = [
    new THREE.Vector2(0.001, -0.54),
    new THREE.Vector2(0.42, -0.54),
    new THREE.Vector2(0.45, -0.49),
    new THREE.Vector2(0.36, -0.34),
    new THREE.Vector2(0.16, -0.10),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.16, 0.10),
    new THREE.Vector2(0.36, 0.34),
    new THREE.Vector2(0.45, 0.49),
    new THREE.Vector2(0.42, 0.54),
    new THREE.Vector2(0.001, 0.54),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 24);
  weldLatheSeamNormals(bodyGeo, 24);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.carvedTimberMat);
  bodyMesh.castShadow = true;
  damaru.add(bodyMesh);

  // Taut parchment drumheads & brass rim hoops
  for (const sy of [-1, 1]) {
    const skin = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.03, 20), mats.ivoryMat);
    skin.position.y = sy * 0.545;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.032, 8, 22), mats.polishedBrassMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = sy * 0.51;
    damaru.add(skin, hoop);
  }

  // Zig-zag lacing cords (Tana) around the hourglass
  const laceSegs = 12;
  for (let i = 0; i < laceSegs; i++) {
    const a0 = (i / laceSegs) * Math.PI * 2;
    const a1 = ((i + 0.5) / laceSegs) * Math.PI * 2;
    const cord = createTaperedLimb(
      [
        [Math.sin(a0) * 0.43, 0.51, Math.cos(a0) * 0.43],
        [Math.sin((a0 + a1) * 0.5) * 0.18, 0.0, Math.cos((a0 + a1) * 0.5) * 0.18],
        [Math.sin(a1) * 0.43, -0.51, Math.cos(a1) * 0.43],
      ],
      0.018,
      0.018,
      mats.ivoryMat,
      6,
      5,
    );
    damaru.add(cord);
  }

  // Central golden waist collar + twin knotted striker cords with beads
  const waist = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 18), mats.goldMat);
  waist.rotation.x = Math.PI * 0.5;
  damaru.add(waist);

  for (const sx of [-1, 1]) {
    const strikerCord = createTaperedLimb(
      [
        [sx * 0.15, 0.0, 0.0],
        [sx * 0.34, -0.14, 0.12],
        [sx * 0.42, -0.34, 0.16],
      ],
      0.02,
      0.016,
      mats.crimsonGateMat,
      6,
      5,
    );
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.goldMat);
    knot.position.set(sx * 0.42, -0.35, 0.16);
    damaru.add(strikerCord, knot);
  }

  return damaru;
}

/**
 * Builds the monumental 108-ft scale seated Lord Shiva idol & Tiger-Pelt throne
 * crowning Pumdikot's white ribbed dome (facing +Z toward the plaza & Nandi).
 */
export function buildPumdikotShivaSculpt(
  mats: PumdikotPbrMaterials,
): PumdikotShivaSculptBuild {
  const group = new THREE.Group();
  group.name = 'PumdikotShivaColossus';
  const animatedNodes: THREE.Object3D[] = [];

  const omPalmMat = getCachedMaterial(
    { omPalmV2: true },
    'pumdikot-om-palm-mat-v2',
    () =>
      new THREE.MeshStandardMaterial({
        map: buildOmPalmTexture(),
        roughness: 0.36,
        metalness: 0.12,
      }),
  );

  // -------------------------------------------------------------------------
  // 1. MULTI-TIERED GOLDEN PADMA PEETHA (LOTUS PEDESTAL) & TIGER THRONE
  // -------------------------------------------------------------------------
  const lotusPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(6.08, 0.0),
    new THREE.Vector2(6.05, 0.18),
    new THREE.Vector2(5.78, 0.24),
    new THREE.Vector2(5.48, 0.46),
    new THREE.Vector2(5.58, 0.68),
    new THREE.Vector2(5.32, 0.92),
    new THREE.Vector2(5.44, 1.06),
    new THREE.Vector2(0.0, 1.06),
  ];
  const pedestalGeo = new THREE.LatheGeometry(lotusPts, 48);
  weldLatheSeamNormals(pedestalGeo, 48);
  const pedestalBase = new THREE.Mesh(pedestalGeo, mats.goldMat);
  pedestalBase.castShadow = true;
  pedestalBase.receiveShadow = true;
  group.add(pedestalBase);

  // Beaded golden pearl collar around the lotus base rim
  const beadGeo = new THREE.SphereGeometry(0.11, 8, 6);
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    const bead = new THREE.Mesh(beadGeo, mats.burnishedGoldMat);
    bead.position.set(Math.sin(a) * 5.56, 0.24, Math.cos(a) * 5.56);
    group.add(bead);
  }

  // Double-row interlocking sculpted 3D golden lotus petals (24 outer + 24 inner)
  for (let i = 0; i < 24; i++) {
    const aOuter = (i / 24) * Math.PI * 2;
    const outerPetal = createSculptedLotusPetalMesh(1.38, 1.42, 0.18, 0.18, mats.goldMat);
    outerPetal.position.set(Math.sin(aOuter) * 5.45, 0.28, Math.cos(aOuter) * 5.45);
    outerPetal.rotation.y = aOuter;
    outerPetal.rotation.x = 0.42;
    group.add(outerPetal);

    const aInner = aOuter + Math.PI / 24;
    const innerPetal = createSculptedLotusPetalMesh(1.18, 1.28, 0.16, 0.16, mats.burnishedGoldMat);
    innerPetal.position.set(Math.sin(aInner) * 5.26, 0.56, Math.cos(aInner) * 5.26);
    innerPetal.rotation.y = aInner;
    innerPetal.rotation.x = 0.18;
    group.add(innerPetal);
  }

  // Organic Draped Tiger-Pelt Cushion with pleated perimeter folds
  const cushionPts = [
    new THREE.Vector2(0.0, 0.92),
    new THREE.Vector2(5.28, 0.92),
    new THREE.Vector2(5.36, 1.18),
    new THREE.Vector2(5.12, 1.56),
    new THREE.Vector2(4.45, 1.88),
    new THREE.Vector2(2.6, 2.02),
    new THREE.Vector2(0.0, 2.05),
  ];
  const cushionGeo = new THREE.LatheGeometry(cushionPts, 40);
  const cPos = cushionGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const z = cPos.getZ(i);
    const y = cPos.getY(i);
    const r = Math.hypot(x, z);
    if (r > 3.6 && y < 1.75) {
      const ang = Math.atan2(x, z);
      const fold = Math.sin(ang * 14) * 0.14 * ((r - 3.6) / 1.75);
      cPos.setY(i, y + fold);
    }
  }
  weldLatheSeamNormals(cushionGeo, 40);
  const tigerCushion = new THREE.Mesh(cushionGeo, mats.tigerPeltMat);
  tigerCushion.scale.set(1.14, 1.0, 0.88);
  tigerCushion.position.set(0, 0.0, 0.08);
  tigerCushion.castShadow = true;
  tigerCushion.receiveShadow = true;
  group.add(tigerCushion);

  // Overhanging Tiger Forepaws with sculpted toes & ivory claws
  for (const sx of [-1, 1]) {
    const pawLimb = createTaperedLimb(
      [
        [sx * 2.2, 1.72, 3.3],
        [sx * 2.55, 1.56, 4.1],
        [sx * 2.68, 1.24, 4.65],
      ],
      0.56,
      0.42,
      mats.tigerPeltMat,
      10,
      10,
    );
    group.add(pawLimb);
    for (let cIdx = -1.5; cIdx <= 1.5; cIdx += 1) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.tigerPeltMat);
      toe.scale.set(0.95, 0.8, 1.3);
      toe.position.set(sx * 2.68 + cIdx * 0.16, 1.18, 4.86);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 6), mats.ivoryMat);
      claw.rotation.x = Math.PI * 0.56;
      claw.position.set(sx * 2.68 + cIdx * 0.16, 1.14, 5.05);
      group.add(toe, claw);
    }
  }

  // Curled Tiger Tail sweeping gracefully around left flank
  const tigerTail = createTaperedLimb(
    [
      [3.8, 1.45, -1.6],
      [5.15, 1.32, -0.4],
      [5.55, 1.15, 1.25],
      [4.95, 1.08, 2.75],
      [4.25, 1.18, 3.25],
    ],
    0.26,
    0.11,
    mats.tigerPeltMat,
    18,
    10,
  );
  group.add(tigerTail);

  // Fierce Sculpted Tiger Head projecting center-front (+Z)
  const tigerHead = new THREE.Group();
  tigerHead.position.set(0, 1.32, 4.52);
  tigerHead.scale.setScalar(1.24);

  const tCranium = new THREE.Mesh(new THREE.SphereGeometry(0.92, 22, 16), mats.tigerPeltMat);
  tCranium.scale.set(1.16, 0.94, 1.06);
  const tBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 12), mats.tigerPeltMat);
  tBridge.rotation.x = Math.PI * 0.42;
  tBridge.position.set(0, 0.08, 0.72);
  const tNose = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), mats.crimsonGateMat);
  tNose.scale.set(1.15, 0.75, 0.9);
  tNose.position.set(0, 0.04, 1.08);
  const tMouthCav = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mats.blackBasaltMat);
  tMouthCav.scale.set(1.05, 0.65, 0.9);
  tMouthCav.position.set(0, -0.34, 0.68);
  const tTongue = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mats.crimsonGateMat);
  tTongue.scale.set(0.95, 0.36, 1.35);
  tTongue.position.set(0, -0.45, 0.85);
  const tLowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 10), mats.ivoryMat);
  tLowerJaw.scale.set(0.96, 0.45, 1.12);
  tLowerJaw.position.set(0, -0.58, 0.68);
  tigerHead.add(tCranium, tBridge, tNose, tMouthCav, tTongue, tLowerJaw);

  for (const sx of [-1, 1]) {
    const whiskerPad = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.ivoryMat);
    whiskerPad.scale.set(1.05, 0.82, 1.15);
    whiskerPad.position.set(sx * 0.25, -0.14, 0.86);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), mats.blackBasaltMat);
    brow.rotation.z = Math.PI * 0.44 * sx;
    brow.position.set(sx * 0.36, 0.36, 0.82);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.38, 10), mats.tigerPeltMat);
    ear.position.set(sx * 0.76, 0.72, -0.06);
    ear.rotation.z = -sx * 0.44;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.26, 8), mats.blackBasaltMat);
    earInner.position.set(sx * 0.76, 0.71, 0.04);
    earInner.rotation.z = -sx * 0.44;

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), mats.goldMat);
    eye.position.set(sx * 0.36, 0.22, 0.88);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.blackBasaltMat);
    pupil.scale.set(0.55, 1.1, 0.8);
    pupil.position.set(sx * 0.37, 0.22, 0.96);

    const ruff1 = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.88, 8), mats.tigerPeltMat);
    ruff1.position.set(sx * 0.95, -0.08, 0.14);
    ruff1.rotation.z = -sx * 1.12;
    const ruff2 = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.68, 8), mats.ivoryMat);
    ruff2.position.set(sx * 0.86, -0.34, 0.26);
    ruff2.rotation.z = -sx * 1.25;

    const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 8), mats.ivoryMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sx * 0.24, -0.32, 0.96);
    const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), mats.ivoryMat);
    lowerFang.position.set(sx * 0.2, -0.44, 0.92);

    tigerHead.add(
      whiskerPad,
      brow,
      ear,
      earInner,
      eye,
      pupil,
      ruff1,
      ruff2,
      upperFang,
      lowerFang,
    );
  }
  group.add(tigerHead);

  // Resting ceremonial Damaru beside Shiva's right hip
  const hipDamaru = createDetailedDamaruGroup(mats, 1.08);
  hipDamaru.position.set(-4.85, 1.98, 1.38);
  hipDamaru.rotation.set(0.32, 0.55, 1.22);
  group.add(hipDamaru);

  // -------------------------------------------------------------------------
  // 2. SEATED PADMASANA LORD SHIVA (Anatomical Sky-Blue Neelakantha)
  // -------------------------------------------------------------------------
  const rightThigh = createTaperedLimb(
    [
      [-0.85, 2.22, 0.35],
      [-2.75, 2.08, 1.35],
      [-4.12, 2.1, 1.92],
      [-2.15, 2.28, 2.48],
      [0.45, 2.42, 2.38],
    ],
    1.16,
    0.62,
    mats.shivaBlueMat,
    24,
    18,
    0.1,
  );
  const leftThigh = createTaperedLimb(
    [
      [0.85, 2.22, 0.35],
      [2.75, 2.08, 1.35],
      [4.12, 2.1, 1.92],
      [2.15, 2.38, 2.58],
      [-0.55, 2.56, 2.48],
    ],
    1.16,
    0.62,
    mats.shivaBlueMat,
    24,
    18,
    0.1,
  );
  group.add(rightThigh, leftThigh);

  // Sculpted knee caps & beaded golden Nupura anklets
  for (const sx of [-1, 1]) {
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.84, 16, 12), mats.shivaBlueMat);
    knee.position.set(sx * 4.02, 2.12, 1.92);
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 10, 20), mats.goldMat);
    anklet.rotation.y = Math.PI * 0.45 * sx;
    anklet.position.set(sx * 0.2, sx < 0 ? 2.44 : 2.56, sx < 0 ? 2.4 : 2.5);
    group.add(knee, anklet);
  }

  // Sculpted Upturned Padmasana Feet with 5 Individual Toes each
  const buildSculptedFoot = (fx: number, fy: number, fz: number, dirSign: number) => {
    const footGroup = new THREE.Group();
    footGroup.position.set(fx, fy, fz);
    footGroup.rotation.y = dirSign * 0.25;
    const sole = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 12), mats.shivaBlueMat);
    sole.scale.set(1.28, 0.48, 0.78);
    footGroup.add(sole);
    for (let t = 0; t < 5; t++) {
      const toeR = t === 0 ? 0.13 : 0.105 - t * 0.012;
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(toeR, 0.16 - t * 0.018, 4, 8), mats.shivaBlueMat);
      toe.rotation.z = Math.PI * 0.5 * dirSign;
      toe.position.set(dirSign * 0.62, 0.02, (t - 2) * 0.16);
      footGroup.add(toe);
    }
    group.add(footGroup);
  };
  buildSculptedFoot(0.75, 2.48, 2.38, 1);
  buildSculptedFoot(-0.78, 2.6, 2.48, -1);

  // Tiger-Pelt Dhoti Waist Wrap with fluted fabric pleats & ornate Kamarbandh belt
  const dhotiPts = [
    new THREE.Vector2(0.0, -1.05),
    new THREE.Vector2(2.38, -1.05),
    new THREE.Vector2(2.26, -0.45),
    new THREE.Vector2(2.04, 0.25),
    new THREE.Vector2(1.78, 0.98),
    new THREE.Vector2(0.0, 0.98),
  ];
  const dhotiGeo = new THREE.LatheGeometry(dhotiPts, 36);
  const dPos = dhotiGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const z = dPos.getZ(i);
    const y = dPos.getY(i);
    const r = Math.hypot(x, z);
    if (r > 1.2) {
      const a = Math.atan2(x, z);
      const pleat = Math.sin(a * 16) * 0.045;
      dPos.setX(i, x + Math.sin(a) * pleat);
      dPos.setZ(i, z + Math.cos(a) * pleat);
      dPos.setY(i, y + Math.cos(a * 8) * 0.02);
    }
  }
  weldLatheSeamNormals(dhotiGeo, 36);
  const dhotiWrap = new THREE.Mesh(dhotiGeo, mats.tigerPeltMat);
  dhotiWrap.scale.set(1.18, 1.0, 0.86);
  dhotiWrap.position.set(0, 2.75, 0.26);
  dhotiWrap.castShadow = true;
  group.add(dhotiWrap);

  // Golden Kamarbandh waistband & central clasp medallion
  const waistBelt = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.11, 10, 36), mats.goldMat);
  waistBelt.rotation.x = Math.PI * 0.5;
  waistBelt.scale.set(1.14, 0.82, 1.0);
  waistBelt.position.set(0, 3.62, 0.22);
  const beltClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), mats.burnishedGoldMat);
  beltClasp.scale.set(1.1, 1.1, 0.45);
  beltClasp.position.set(0, 3.62, 1.78);
  group.add(waistBelt, beltClasp);

  // Seamless Sculpted Torso (48 radial segments + welded seam normals)
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.76, 0.0),
    new THREE.Vector2(1.56, 0.95),
    new THREE.Vector2(1.48, 1.65),
    new THREE.Vector2(1.78, 2.85),
    new THREE.Vector2(2.26, 4.15),
    new THREE.Vector2(2.32, 4.65),
    new THREE.Vector2(2.05, 5.22),
    new THREE.Vector2(0.96, 5.62),
    new THREE.Vector2(0.0, 5.68),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 48);
  weldLatheSeamNormals(torsoGeo, 48);
  const torsoMesh = new THREE.Mesh(torsoGeo, mats.shivaBlueMat);
  torsoMesh.scale.set(1.16, 1.0, 0.74);
  torsoMesh.position.set(0, 3.05, 0.08);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  group.add(torsoMesh);

  // Sculpted Anatomical Pectorals, Deltoid Shoulder Caps, & Clavicle Ridges
  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), mats.shivaBlueMat);
    pec.scale.set(1.08, 0.76, 0.48);
    pec.position.set(sx * 0.98, 7.12, 1.38);
    pec.rotation.y = sx * 0.16;

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.86, 16, 12), mats.shivaBlueMat);
    deltoid.scale.set(1.05, 1.12, 0.92);
    deltoid.position.set(sx * 2.24, 7.72, 0.14);

    const clavicle = createTaperedLimb(
      [
        [sx * 0.28, 8.35, 0.96],
        [sx * 1.15, 8.28, 0.92],
        [sx * 2.02, 8.15, 0.42],
      ],
      0.16,
      0.12,
      mats.shivaBlueMat,
      10,
      8,
    );
    group.add(pec, deltoid, clavicle);
  }

  // Sacred Golden Yajnopavita (Janeu) cord across chest
  const yajnopavita = createTaperedLimb(
    [
      [1.38, 8.36, -0.52],
      [1.42, 8.42, 0.62],
      [0.45, 6.95, 1.72],
      [-0.55, 5.25, 1.66],
      [-1.36, 3.85, 1.25],
      [-1.48, 3.65, -0.45],
    ],
    0.055,
    0.055,
    mats.goldMat,
    24,
    8,
  );
  group.add(yajnopavita);

  // Draped Pleated Tiger-Pelt Angavastram Sash across left shoulder -> right waist
  const sash = createTaperedLimb(
    [
      [1.76, 8.25, -0.52],
      [1.86, 8.38, 0.35],
      [1.18, 6.88, 1.54],
      [0.12, 5.25, 1.68],
      [-1.08, 3.72, 1.38],
      [-1.35, 3.15, 1.48],
    ],
    0.44,
    0.38,
    mats.tigerPeltMat,
    22,
    14,
  );
  group.add(sash);

  // 3 Concentric Beaded Rudraksha Malas with Golden Spacer Beads & Pendant
  addBeadedMala(
    group,
    [
      [-0.78, 8.45, 0.35],
      [-0.64, 7.65, 1.22],
      [0, 7.18, 1.48],
      [0.64, 7.65, 1.22],
      [0.78, 8.45, 0.35],
    ],
    25,
    0.095,
    mats.rudrakshaMat,
    mats.goldMat,
    false,
  );
  addBeadedMala(
    group,
    [
      [-0.96, 8.32, 0.32],
      [-0.74, 6.82, 1.52],
      [0, 6.02, 1.74],
      [0.74, 6.82, 1.52],
      [0.96, 8.32, 0.32],
    ],
    33,
    0.105,
    mats.rudrakshaMat,
    mats.goldMat,
    true,
  );
  addBeadedMala(
    group,
    [
      [-1.12, 8.15, 0.25],
      [-0.86, 6.18, 1.58],
      [0, 4.92, 1.72],
      [0.86, 6.18, 1.58],
      [1.12, 8.15, 0.25],
    ],
    41,
    0.11,
    mats.rudrakshaMat,
    mats.goldMat,
    true,
  );

  // Vasuki King Cobra draped around neck with sculpted flared hood & forked tongue
  const vasukiBody = createTaperedLimb(
    [
      [1.12, 8.35, -0.52],
      [0.92, 8.64, 0.68],
      [0.0, 8.52, 1.02],
      [-0.96, 8.62, 0.68],
      [-1.48, 9.18, 0.56],
      [-1.62, 9.88, 0.62],
    ],
    0.15,
    0.22,
    mats.blackBasaltMat,
    24,
    12,
  );
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(0, -0.45);
  hoodShape.bezierCurveTo(0.62, -0.25, 0.68, 0.38, 0, 0.68);
  hoodShape.bezierCurveTo(-0.68, 0.38, -0.62, -0.25, 0, -0.45);
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 10,
  });
  hoodGeo.translate(0, 0, -0.07);
  const cobraHood = new THREE.Mesh(hoodGeo, mats.blackBasaltMat);
  cobraHood.position.set(-1.62, 10.12, 0.6);
  cobraHood.rotation.y = 0.26;

  const cobraHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mats.blackBasaltMat);
  cobraHead.scale.set(0.95, 0.72, 1.38);
  cobraHead.position.set(-1.58, 10.42, 0.76);
  cobraHead.rotation.y = 0.22;

  const cobraMark = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 14, Math.PI), mats.goldMat);
  cobraMark.position.set(-1.6, 10.14, 0.73);
  cobraMark.rotation.y = 0.26;

  const cobraTongue = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.28, 6), mats.crimsonGateMat);
  cobraTongue.rotation.x = Math.PI * 0.54;
  cobraTongue.position.set(-1.53, 10.35, 1.06);

  for (const cx of [-1, 1]) {
    const cEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mats.goldMat);
    cEye.position.set(-1.58 + cx * 0.12, 10.48, 0.88);
    group.add(cEye);
  }
  // Golden dorsal scale rings along Vasuki's raised neck
  for (let sr = 0; sr < 5; sr++) {
    const t = sr / 4;
    const scaleRing = new THREE.Mesh(new THREE.TorusGeometry(0.175 - t * 0.015, 0.022, 6, 12), mats.goldMat);
    scaleRing.position.set(-1.34 - t * 0.26, 8.95 + t * 0.85, 0.58);
    scaleRing.rotation.x = Math.PI * 0.45;
    scaleRing.rotation.y = 0.28;
    group.add(scaleRing);
  }
  group.add(vasukiBody, cobraHood, cobraHead, cobraMark, cobraTongue);

  // -------------------------------------------------------------------------
  // 3. SERENE SCULPTED HEAD, FACE, TRIPUNDRA, TRINETRA & JATAMUKUTA
  // -------------------------------------------------------------------------
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.94, 1.25, 28), mats.shivaBlueMat);
  neck.position.set(0, 8.9, 0.16);
  group.add(neck);

  // Sculpted head cranium + gentle jaw taper
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.18, 36, 28), mats.shivaBlueMat);
  head.scale.set(0.9, 1.12, 0.96);
  head.position.set(0, 10.22, 0.26);
  head.castShadow = true;
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), mats.shivaBlueMat);
  chin.scale.set(0.95, 0.78, 0.88);
  chin.position.set(0, 9.38, 0.96);
  group.add(head, chin);
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), mats.shivaBlueMat);
    cheek.scale.set(1.05, 0.92, 0.85);
    cheek.position.set(sx * 0.44, 10.0, 1.02);
    group.add(cheek);
  }

  // Sculpted Nose Bridge, Tip & Nostrils (smooth tapered curve, zero boxes)
  const noseBridge = createTaperedLimb(
    [
      [0, 10.48, 1.24],
      [0, 10.18, 1.42],
      [0, 9.96, 1.46],
    ],
    0.1,
    0.085,
    mats.shivaBlueMat,
    8,
    10,
  );
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mats.shivaBlueMat);
  noseTip.position.set(0, 9.96, 1.47);
  group.add(noseBridge, noseTip);

  // Serene Meditative Eyes, Eyelids, Arched Eyebrows & Sculpted Ears with Kundalas
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), mats.shivaBlueMat);
    nostril.position.set(sx * 0.1, 9.94, 1.4);

    // Recessed eye socket & serene half-closed lid + dark lash arc
    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), mats.ivoryMat);
    eyeBall.scale.set(1.32, 0.48, 0.55);
    eyeBall.position.set(sx * 0.37, 10.34, 1.24);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.blackBasaltMat);
    iris.scale.set(1.1, 0.75, 0.5);
    iris.position.set(sx * 0.37, 10.32, 1.29);

    const upperLid = createTaperedLimb(
      [
        [sx * 0.21, 10.35, 1.26],
        [sx * 0.37, 10.42, 1.31],
        [sx * 0.54, 10.34, 1.22],
      ],
      0.032,
      0.025,
      mats.shivaBlueMat,
      8,
      6,
    );
    const lashLine = createTaperedLimb(
      [
        [sx * 0.22, 10.33, 1.27],
        [sx * 0.37, 10.37, 1.32],
        [sx * 0.53, 10.32, 1.23],
      ],
      0.018,
      0.014,
      mats.blackBasaltMat,
      8,
      6,
    );
    const brow = createTaperedLimb(
      [
        [sx * 0.18, 10.52, 1.29],
        [sx * 0.38, 10.58, 1.31],
        [sx * 0.58, 10.48, 1.2],
      ],
      0.036,
      0.02,
      mats.blackBasaltMat,
      8,
      6,
    );

    // Sculpted Ear Pinna & Golden Serpent Kundala Earring
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mats.shivaBlueMat);
    ear.scale.set(0.45, 1.42, 0.82);
    ear.position.set(sx * 1.04, 10.12, 0.18);
    const earLobe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mats.shivaBlueMat);
    earLobe.scale.set(0.65, 1.35, 0.75);
    earLobe.position.set(sx * 1.04, 9.8, 0.2);

    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.058, 10, 20), mats.goldMat);
    kundala.rotation.y = Math.PI * 0.5;
    kundala.position.set(sx * 1.08, 9.65, 0.22);

    group.add(nostril, eyeBall, iris, upperLid, lashLine, brow, ear, earLobe, kundala);
  }

  // Sculpted Serene Lips (Cupid's bow upper + gentle curved lower lip)
  const upperLip = createTaperedLimb(
    [
      [-0.2, 9.73, 1.26],
      [-0.08, 9.77, 1.34],
      [0.0, 9.75, 1.35],
      [0.08, 9.77, 1.34],
      [0.2, 9.73, 1.26],
    ],
    0.026,
    0.026,
    mats.crimsonGateMat,
    10,
    8,
  );
  const lowerLip = createTaperedLimb(
    [
      [-0.17, 9.71, 1.26],
      [0.0, 9.68, 1.35],
      [0.17, 9.71, 1.26],
    ],
    0.032,
    0.032,
    mats.crimsonGateMat,
    8,
    8,
  );
  group.add(upperLip, lowerLip);

  // Curved Forehead Tripundra Ash Bands hugging the brow contour
  for (let t = 0; t < 3; t++) {
    const by = 10.68 + t * 0.088;
    const band = createTaperedLimb(
      [
        [-0.44, by - 0.02, 1.12 - t * 0.03],
        [0, by, 1.28 - t * 0.035],
        [0.44, by - 0.02, 1.12 - t * 0.03],
      ],
      0.024,
      0.024,
      mats.whitePlasterMat,
      10,
      6,
    );
    group.add(band);
  }

  // Sculpted Almond Vertical Trinetra (Third Eye)
  const trinetraRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 16), mats.goldMat);
  trinetraRim.scale.set(0.62, 1.38, 0.7);
  trinetraRim.position.set(0, 10.76, 1.27);
  const trinetraCore = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mats.crimsonGateMat);
  trinetraCore.scale.set(0.55, 1.3, 0.55);
  trinetraCore.position.set(0, 10.76, 1.28);
  group.add(trinetraRim, trinetraCore);

  // Layered Jatamukuta Crown, Twisted Braided Coils, Rudraksha Circlet & Ganga Finial
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1.24, 32, 22), mats.shivaHairMat);
  hairCap.scale.set(0.95, 1.05, 1.02);
  hairCap.position.set(0, 10.48, 0.05);

  const jataPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.92, 0.0),
    new THREE.Vector2(0.82, 0.58),
    new THREE.Vector2(0.68, 1.15),
    new THREE.Vector2(0.56, 1.65),
    new THREE.Vector2(0.62, 2.02),
    new THREE.Vector2(0.42, 2.38),
    new THREE.Vector2(0.0, 2.52),
  ];
  const jataGeo = new THREE.LatheGeometry(jataPts, 32);
  weldLatheSeamNormals(jataGeo, 32);
  const jatamukuta = new THREE.Mesh(jataGeo, mats.shivaHairMat);
  jatamukuta.position.set(0, 11.12, 0.02);
  jatamukuta.castShadow = true;
  group.add(hairCap, jatamukuta);

  // 4 Twisted Hair Coil Bands around Jatamukuta + Rudraksha Hairline Circlet
  for (let cIdx = 0; cIdx < 4; cIdx++) {
    const rCoil = 0.86 - cIdx * 0.11;
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(rCoil, 0.13 - cIdx * 0.012, 10, 24),
      mats.shivaHairMat,
    );
    coil.rotation.x = Math.PI * 0.5;
    coil.rotation.y = (cIdx % 2 === 0 ? 1 : -1) * 0.08;
    coil.position.set(0, 11.35 + cIdx * 0.42, 0.03);
    group.add(coil);
  }
  addBeadedMala(
    group,
    [
      [-0.98, 11.08, 0.35],
      [-0.58, 11.12, 0.96],
      [0, 11.15, 1.16],
      [0.58, 11.12, 0.96],
      [0.98, 11.08, 0.35],
    ],
    21,
    0.075,
    mats.rudrakshaMat,
    mats.goldMat,
    false,
  );

  // Sacred Ganga Finial Fountain at Crown Apex
  const gangaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), mats.goldMat);
  gangaCollar.rotation.x = Math.PI * 0.5;
  gangaCollar.position.set(0, 13.52, 0.02);
  const gangaSpire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.92, 12), mats.silverMoonMat);
  gangaSpire.position.set(0, 13.95, 0.02);
  group.add(gangaCollar, gangaSpire);

  // 12 Cascading Flowing Jata Locks over shoulders & back
  for (const sx of [-1, 1]) {
    const lockOffsets: Array<[number, number, number, number]> = [
      [0.86, 0.16, 2.38, 0.34],
      [0.98, -0.18, 2.15, 0.12],
      [0.64, -0.52, 1.65, -0.62],
      [0.32, -0.78, 0.95, -0.88],
      [1.06, 0.32, 2.02, 0.65],
    ];
    for (const [startX, startZ, endX, endZ] of lockOffsets) {
      const lock = createTaperedLimb(
        [
          [sx * startX, 10.65, startZ],
          [sx * ((startX + endX) * 0.52), 9.25, (startZ + endZ) * 0.5],
          [sx * (endX * 0.92), 7.85, endZ],
          [sx * endX, 6.45, endZ + 0.12],
        ],
        0.3,
        0.13,
        mats.shivaHairMat,
        14,
        10,
      );
      group.add(lock);
    }
  }

  // Beveled Sculpted Silver Crescent Moon (Chandrama) on Jatamukuta
  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 0.68, -Math.PI * 0.62, Math.PI * 0.62, false);
  moonShape.absarc(-0.24, 0, 0.54, Math.PI * 0.56, -Math.PI * 0.56, true);
  moonShape.closePath();
  const moonGeo = new THREE.ExtrudeGeometry(moonShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  });
  moonGeo.translate(0, 0, -0.07);
  const moonCrescent = new THREE.Mesh(moonGeo, mats.silverMoonMat);
  moonCrescent.position.set(-0.76, 12.18, 0.52);
  moonCrescent.rotation.set(0.08, -0.24, 0.52);
  group.add(moonCrescent);

  // -------------------------------------------------------------------------
  // 4. ANATOMICAL ARMS, KEYURA ARMLETS & ARTICULATED HANDS
  // -------------------------------------------------------------------------
  // Right Arm (-X): Abhaya Blessing Pose
  const rightArm = createTaperedLimb(
    [
      [-2.18, 7.72, 0.14],
      [-2.86, 6.18, 0.44],
      [-3.16, 5.18, 1.24],
      [-2.95, 6.72, 1.94],
      [-2.82, 8.05, 2.04],
    ],
    0.72,
    0.42,
    mats.shivaBlueMat,
    24,
    16,
    0.04,
  );
  const rightArmlet = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.085, 10, 20), mats.goldMat);
  rightArmlet.rotation.x = Math.PI * 0.46;
  rightArmlet.position.set(-2.62, 6.72, 0.34);
  const rightWristRudra = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.075, 8, 18), mats.rudrakshaMat);
  rightWristRudra.rotation.x = Math.PI * 0.5;
  rightWristRudra.position.set(-2.85, 7.62, 2.02);
  const rightWristGold = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 8, 18), mats.goldMat);
  rightWristGold.rotation.x = Math.PI * 0.5;
  rightWristGold.position.set(-2.84, 7.82, 2.03);

  // Sculpted Rounded Anatomical Palm (Beveled ExtrudeGeometry, zero rectangular box!)
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.34, -0.45);
  palmShape.quadraticCurveTo(-0.46, 0.0, -0.38, 0.48);
  palmShape.quadraticCurveTo(0.0, 0.58, 0.38, 0.48);
  palmShape.quadraticCurveTo(0.46, 0.0, 0.36, -0.45);
  palmShape.quadraticCurveTo(0.0, -0.56, -0.34, -0.45);
  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 10,
  });
  palmGeo.translate(0, 0, -0.11);
  const rightHand = new THREE.Mesh(palmGeo, mats.shivaBlueMat);
  rightHand.position.set(-2.82, 8.62, 2.05);
  rightHand.castShadow = true;

  // Heel of palm pad & Om palm emblem disc
  const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mats.shivaBlueMat);
  thenarPad.scale.set(0.88, 1.32, 0.72);
  thenarPad.position.set(-2.54, 8.46, 2.16);
  const omPalmDisc = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24), omPalmMat);
  omPalmDisc.position.set(-2.82, 8.66, 2.24);
  group.add(rightArm, rightArmlet, rightWristRudra, rightWristGold, rightHand, thenarPad, omPalmDisc);

  // 4 Articulated 2-joint Fingers + Opposable Thumb seated cleanly into Abhaya Palm arc
  const fingerLengths = [0.46, 0.58, 0.54, 0.42];
  for (let f = 0; f < 4; f++) {
    const fx = -3.14 + f * 0.21;
    const len = fingerLengths[f];
    const prox = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, len * 0.56, 6, 10), mats.shivaBlueMat);
    prox.position.set(fx, 9.10 + len * 0.26, 2.05);
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.086, 8, 6), mats.shivaBlueMat);
    knuckle.position.set(fx, 9.04, 2.04);
    const dist = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, len * 0.44, 6, 10), mats.shivaBlueMat);
    dist.position.set(fx, 9.28 + len * 0.56, 2.11);
    dist.rotation.x = 0.14;
    group.add(knuckle, prox, dist);
  }
  const thumb = createTaperedLimb(
    [
      [-2.42, 8.32, 2.08],
      [-2.24, 8.66, 2.16],
      [-2.18, 9.02, 2.22],
    ],
    0.1,
    0.075,
    mats.shivaBlueMat,
    8,
    8,
  );
  group.add(thumb);

  // Left Arm (+X): Gripping 18m Trishul Shaft
  const leftArm = createTaperedLimb(
    [
      [2.18, 7.72, 0.14],
      [2.86, 6.26, 0.36],
      [3.38, 5.46, 1.06],
      [4.02, 7.15, 1.66],
      [4.26, 8.45, 1.76],
    ],
    0.72,
    0.42,
    mats.shivaBlueMat,
    24,
    16,
    0.04,
  );
  const leftArmlet = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.085, 10, 20), mats.goldMat);
  leftArmlet.rotation.x = Math.PI * 0.46;
  leftArmlet.position.set(2.62, 6.72, 0.34);
  const leftWristRudra = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.075, 8, 18), mats.rudrakshaMat);
  leftWristRudra.rotation.x = Math.PI * 0.5;
  leftWristRudra.position.set(4.18, 7.95, 1.72);
  const leftWristGold = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 8, 18), mats.goldMat);
  leftWristGold.rotation.x = Math.PI * 0.5;
  leftWristGold.position.set(4.2, 8.15, 1.74);

  // Sculpted Left Hand & 4 Curled Fingers wrapping around Trishul shaft at (4.3, 8.62, 1.78)
  const leftPalm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), mats.shivaBlueMat);
  leftPalm.scale.set(0.86, 1.18, 0.92);
  leftPalm.position.set(4.18, 8.62, 1.78);
  group.add(leftArm, leftArmlet, leftWristRudra, leftWristGold, leftPalm);
  for (let f = 0; f < 4; f++) {
    const fy = 8.42 + f * 0.145;
    const curledFinger = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 8, 14, Math.PI * 1.45), mats.shivaBlueMat);
    curledFinger.rotation.x = Math.PI * 0.5;
    curledFinger.rotation.z = -0.35;
    curledFinger.position.set(4.3, fy, 1.78);
    group.add(curledFinger);
  }
  const leftThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.32, 6, 8), mats.shivaBlueMat);
  leftThumb.position.set(4.12, 8.88, 1.98);
  leftThumb.rotation.z = -0.72;
  group.add(leftThumb);

  // -------------------------------------------------------------------------
  // 5. ORNATE 18m GOLDEN TRISHUL, TIED DAMARU & EMBROIDERED DHWAJA BANNER
  // -------------------------------------------------------------------------
  const trishulGroup = new THREE.Group();
  trishulGroup.position.set(4.3, 0.3, 1.78);

  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.21, 15.6, 20),
    mats.goldMat,
  );
  staff.position.y = 7.9;
  staff.castShadow = true;
  const buttCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 14), mats.burnishedGoldMat);
  buttCap.rotation.x = Math.PI;
  buttCap.position.y = 0.28;
  trishulGroup.add(staff, buttCap);

  // 7 Molded Collar Rings along the Trishul shaft
  for (const ry of [1.1, 3.6, 6.2, 8.2, 10.6, 12.8, 14.75]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.062, 10, 18), mats.polishedBrassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    trishulGroup.add(ring);
  }

  // Sculpted Padma-Kosha Lotus Socket & Fluted Trident Crown (y = 14.75 .. 18.45)
  const calyxPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.42, 0.28),
    new THREE.Vector2(0.32, 0.52),
    new THREE.Vector2(0.46, 0.68),
    new THREE.Vector2(0.22, 0.85),
    new THREE.Vector2(0.0, 0.85),
  ];
  const calyxGeo = new THREE.LatheGeometry(calyxPts, 20);
  weldLatheSeamNormals(calyxGeo, 20);
  const calyx = new THREE.Mesh(calyxGeo, mats.burnishedGoldMat);
  calyx.position.y = 14.65;
  trishulGroup.add(calyx);

  // Faceted Central Spear Blade with ruby cabochon
  const bladePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.34, 0.55),
    new THREE.Vector2(0.28, 1.45),
    new THREE.Vector2(0.14, 2.55),
    new THREE.Vector2(0.0, 3.45),
  ];
  const bladeGeo = new THREE.LatheGeometry(bladePts, 4);
  const centerBlade = new THREE.Mesh(bladeGeo, mats.goldMat);
  centerBlade.scale.set(1.0, 1.0, 0.42);
  centerBlade.position.y = 15.15;
  centerBlade.castShadow = true;
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 1), mats.crimsonGateMat);
  jewel.scale.set(0.85, 1.25, 0.55);
  jewel.position.set(0, 15.65, 0.14);
  trishulGroup.add(centerBlade, jewel);

  // Sweeping S-Curved Side Prongs with flared lance tips & collar rings
  for (const sx of [-1, 1]) {
    const prong = createTaperedLimb(
      [
        [0, 15.05, 0],
        [sx * 0.72, 15.15, 0],
        [sx * 1.28, 15.72, 0],
        [sx * 1.38, 16.58, 0],
        [sx * 0.96, 17.42, 0],
      ],
      0.19,
      0.09,
      mats.goldMat,
      18,
      12,
    );
    const prongTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 4), mats.burnishedGoldMat);
    prongTip.position.set(sx * 0.86, 17.68, 0);
    prongTip.rotation.z = sx * 0.34;
    const prongCollar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 14), mats.polishedBrassMat);
    prongCollar.position.set(sx * 0.96, 17.42, 0);
    prongCollar.rotation.z = sx * 0.34;
    prongCollar.rotation.x = Math.PI * 0.5;
    trishulGroup.add(prong, prongTip, prongCollar);
  }

  // Ceremonial Damaru tied securely near grip (y = 9.95)
  const staffDamaru = createDetailedDamaruGroup(mats, 0.92);
  staffDamaru.position.set(0, 9.95, 0.24);
  staffDamaru.rotation.z = Math.PI * 0.5;
  const sdLash = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), mats.crimsonGateMat);
  sdLash.rotation.x = Math.PI * 0.5;
  sdLash.position.set(0, 9.95, 0.08);
  trishulGroup.add(staffDamaru, sdLash);

  // Fluttering Crimson-bordered Saffron Temple Banner (Dhwaja) beneath Trishul prongs
  const bannerPivot = new THREE.Group();
  bannerPivot.position.set(0.12, 14.3, 0);
  bannerPivot.userData.noMerge = true;
  bannerPivot.userData.noSpin = true;

  const bannerCloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 2.55, 10, 6),
    mats.saffronClothMat,
  );
  bannerCloth.position.set(0.88, -1.25, 0);
  bannerCloth.userData.noMerge = true;
  bannerCloth.userData.noSpin = true;
  bannerCloth.userData.nonCollidable = true;

  const bannerBasePos = (bannerCloth.geometry.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;
  const crimsonStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 0.52, 6, 1),
    mats.crimsonGateMat,
  );
  crimsonStrip.material = mats.crimsonGateMat.clone();
  crimsonStrip.material.side = THREE.DoubleSide;
  crimsonStrip.position.set(0.88, -2.26, 0.03);
  crimsonStrip.userData.noMerge = true;
  crimsonStrip.userData.noSpin = true;
  crimsonStrip.userData.nonCollidable = true;

  bannerPivot.add(bannerCloth, crimsonStrip);
  bannerPivot.userData.onEnvironmentUpdate = (env: { elapsed: number; windSpeed?: number }) => {
    const t = env.elapsed;
    const wind = Math.max(0.6, Math.min(2.2, env.windSpeed ?? 1.0));
    const pos = bannerCloth.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const bx = bannerBasePos[i * 3];
      const by = bannerBasePos[i * 3 + 1];
      const attachT = Math.max(0, (bx + 0.875) / 1.75);
      const wave =
        Math.sin(t * 3.4 * wind - bx * 2.6 + by * 1.1) * 0.24 * attachT +
        Math.cos(t * 2.1 - by * 1.7) * 0.08 * attachT;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;
    bannerPivot.rotation.y = 0.22 + Math.sin(t * 1.35) * 0.14;
  };
  animatedNodes.push(bannerPivot);
  trishulGroup.add(bannerPivot);

  group.add(trishulGroup);

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, animatedNodes };
}
