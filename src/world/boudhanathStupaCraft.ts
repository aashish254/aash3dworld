import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOUDHA_COMPLEX } from './boudhanathData';
import {
  buildDetailedChoemeButterLamp,
  buildDetailedKinkiniBellAssembly,
  buildSculptedDhyaniBuddha,
  buildTibetanGoldenGajur,
  buildTibetanSilkTassel,
  buildTibetanToranaPediment,
  buildTibetanTundalStrut,
  getBoudhaGateSharedCache,
} from './boudhanathGateCraft';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { createRectangularConcavePagodaRoofGeo } from './pumdikotGateCraft';
import { StupaPbrMaterials } from './stupaTextures';

function addCleanStaticMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
  nonCollidable = false,
): THREE.Mesh {
  if (!geo.getAttribute('uv')) {
    const count = geo.getAttribute('position')?.count ?? 0;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (nonCollidable) {
    mesh.userData.nonCollidable = true;
  }
  parent.add(mesh);
  return mesh;
}

/**
 * Creates a world-scaled beveled square/rectangular prism via ExtrudeGeometry centered on X/Z,
 * standing cleanly from local y=0 to local y=height, with crisp chamfered specular edges.
 */
function createBeveledSquareTierGeo(
  width: number,
  height: number,
  bevelSize: number,
  bevelThickness: number,
  uvMetersPerTile = 2.2,
): THREE.BufferGeometry {
  const innerW = Math.max(0.2, width - bevelSize * 2);
  const hw = innerW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hw);
  shape.lineTo(hw, -hw);
  shape.lineTo(hw, hw);
  shape.lineTo(-hw, hw);
  shape.closePath();

  const extrudeDepth = Math.max(0.02, height - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevelThickness, 0);

  // Normalize UVs cleanly in meters so repousse copper plates & rivets stay uniform across all 13 Bhumis
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (pos && uv) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const u = (x + z) / uvMetersPerTile;
      const v = y / Math.max(0.25, height);
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a genuine 3D undulating pleated circular brocade valance skirt with scalloped lower hem.
 */
function createPleatedCircularValanceGeo(
  topRadius: number,
  bottomRadius: number,
  height: number,
  radialSegments = 96,
  pleats = 32,
  pleatAmp = 0.055,
  scallopAmp = 0.065,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(
    topRadius,
    bottomRadius,
    height,
    radialSegments,
    6,
    true,
  );
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1); // 0 top -> 1 bottom hem
    const theta = Math.atan2(x, z);
    const r = Math.hypot(x, z) || 1;
    const pleatWave = Math.sin(theta * pleats) * pleatAmp * Math.pow(vNorm, 0.85);
    const scaleR = (r + pleatWave) / r;
    const scallopDrop = -Math.abs(Math.sin(theta * pleats * 0.5)) * scallopAmp * vNorm;
    pos.setXYZ(i, x * scaleR, y + scallopDrop, z * scaleR);
    if (uv) {
      uv.setXY(i, uv.getX(i) * 2.0, uv.getY(i));
    }
  }
  pos.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a flat 3D pleated silk valance curtain strip hanging along one Harmika face.
 */
function createPleatedFaceValanceGeo(
  width: number,
  height: number,
  pleats = 12,
  pleatAmp = 0.048,
  scallopAmp = 0.052,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, pleats * 4, 6);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
    const uNorm = (x + width * 0.5) / width;
    const zWave = Math.sin(uNorm * Math.PI * 2 * pleats) * pleatAmp * Math.pow(vNorm, 0.8);
    const scallopDrop = -Math.abs(Math.sin(uNorm * Math.PI * pleats)) * scallopAmp * vNorm;
    pos.setXYZ(i, x, y + scallopDrop, zWave);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sleek curved Torana crescent pediment with pointed Kirtimukha apex for Harmika crowns.
 */
function createToranaCrownArchGeo(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.quadraticCurveTo(-hw * 0.88, height * 0.58, -hw * 0.24, height * 0.84);
  shape.quadraticCurveTo(0, height * 1.04, 0, height * 1.12);
  shape.quadraticCurveTo(0, height * 1.04, hw * 0.24, height * 0.84);
  shape.quadraticCurveTo(hw * 0.88, height * 0.58, hw, 0);
  shape.lineTo(hw * 0.82, 0);
  shape.quadraticCurveTo(hw * 0.58, height * 0.42, 0, height * 0.58);
  shape.quadraticCurveTo(-hw * 0.58, height * 0.42, -hw * 0.82, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth * 0.5);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (pos && uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + hw) / Math.max(0.5, width), pos.getY(i) / Math.max(0.5, height));
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ornate bronze Kinkini hanging temple bell with flared skirt, clapper ball & suspension loop.
 */
function createKinkiniBellGeo(scale = 1.0): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068 * scale, 0.0),
    new THREE.Vector2(0.062 * scale, 0.025 * scale),
    new THREE.Vector2(0.044 * scale, 0.08 * scale),
    new THREE.Vector2(0.036 * scale, 0.145 * scale),
    new THREE.Vector2(0.018 * scale, 0.18 * scale),
    new THREE.Vector2(0.004 * scale, 0.20 * scale),
  ];
  return weldLatheSeamNormals(new THREE.LatheGeometry(pts, 14), 14);
}

/**
 * Builds a museum-grade sculpted Tibetan ritual Bumpa (Holy Water / Long-Life Vase) with a
 * 36-segment spline-turned lotus foot & urn belly, 12 embossed lotus petals, pearl-beaded
 * girdle with turquoise/coral bezel jewels, crimson silk ceremonial neck band, curved S-spout
 * (Chu-gog), and fanned peacock-feather / Kusha sprinkler crown.
 */
function buildDetailedBumpaVase(
  mats: StupaPbrMaterials,
  scale = 1.0,
  spoutDir = 1,
): THREE.Group {
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const copperGold = mats.gildedCopperMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  // 1. Welded 36-segment spline Lathe body (stepped lotus foot -> plump belly -> pinched neck -> flared lip)
  const bodyPts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.051, 0.009),
    new THREE.Vector2(0.043, 0.020),
    new THREE.Vector2(0.029, 0.036),
    new THREE.Vector2(0.044, 0.052),
    new THREE.Vector2(0.072, 0.088),
    new THREE.Vector2(0.076, 0.112),
    new THREE.Vector2(0.058, 0.138),
    new THREE.Vector2(0.025, 0.156),
    new THREE.Vector2(0.020, 0.172),
    new THREE.Vector2(0.042, 0.194),
    new THREE.Vector2(0.048, 0.204),
    new THREE.Vector2(0.041, 0.208),
    new THREE.Vector2(0.024, 0.196),
    new THREE.Vector2(0.002, 0.190),
  ]).getPoints(44);
  const bodyGeo = weldLatheSeamNormals(new THREE.LatheGeometry(bodyPts, 36), 36);
  const bodyMesh = new THREE.Mesh(bodyGeo, gold);
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  // 2. Foot collar, 12 embossed shoulder lotus petals, and central jeweled belly girdle
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0042, 8, 28), bronze);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.y = 0.036;
  root.add(footRing);

  const petalGeo = new THREE.SphereGeometry(0.0145, 8, 6);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = new THREE.Mesh(petalGeo, p % 2 === 0 ? gold : copperGold);
    pet.scale.set(0.85, 1.38, 0.38);
    pet.position.set(Math.sin(a) * 0.052, 0.062, Math.cos(a) * 0.052);
    pet.rotation.set(-0.36, a, 0);
    root.add(pet);
  }

  const girdleRim = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.0048, 8, 32), bronze);
  girdleRim.rotation.x = Math.PI * 0.5;
  girdleRim.position.y = 0.104;
  root.add(girdleRim);

  const pearlGeo = new THREE.SphereGeometry(0.0036, 6, 5);
  for (let b = 0; b < 20; b++) {
    const ba = (b / 20) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, gold);
    pearl.position.set(Math.cos(ba) * 0.077, 0.114, Math.sin(ba) * 0.077);
    root.add(pearl);
  }

  const bezelGeo = new THREE.TorusGeometry(0.0095, 0.0024, 6, 12);
  const gemGeo = new THREE.SphereGeometry(0.0078, 8, 6);
  for (let j = 0; j < 6; j++) {
    const ja = (j / 6) * Math.PI * 2 + Math.PI / 6;
    const bez = new THREE.Mesh(bezelGeo, bronze);
    bez.position.set(Math.cos(ja) * 0.076, 0.104, Math.sin(ja) * 0.076);
    bez.rotation.y = -ja + Math.PI * 0.5;
    const gem = new THREE.Mesh(gemGeo, j % 2 === 0 ? turq : coral);
    gem.scale.set(1.0, 1.0, 0.55);
    gem.position.set(Math.cos(ja) * 0.078, 0.104, Math.sin(ja) * 0.078);
    gem.rotation.y = -ja + Math.PI * 0.5;
    root.add(bez, gem);
  }

  // 3. Neck collar + crimson ceremonial silk knot ribbon
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0038, 8, 24), bronze);
  neckCollar.rotation.x = Math.PI * 0.5;
  neckCollar.position.y = 0.156;
  const silkBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023, 0.024, 0.015, 24),
    mats.crimsonBrocadeMat,
  );
  silkBand.position.y = 0.167;
  const silkKnot = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), mats.crimsonBrocadeMat);
  silkKnot.scale.set(1.0, 0.85, 0.75);
  silkKnot.position.set(0, 0.167, 0.024);
  root.add(neckCollar, silkBand, silkKnot);

  // 4. Curved S-shaped Pouring Spout (Chu-gog) angling slightly forward-outward
  const sDir = spoutDir >= 0 ? 1 : -1;
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sDir * 0.056, 0.114, 0.018),
    new THREE.Vector3(sDir * 0.088, 0.124, 0.030),
    new THREE.Vector3(sDir * 0.096, 0.150, 0.036),
    new THREE.Vector3(sDir * 0.084, 0.174, 0.042),
    new THREE.Vector3(sDir * 0.102, 0.184, 0.046),
  ]);
  const spoutMesh = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 18, 0.0068, 10, false), gold);
  const spoutBaseCollar = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0032, 6, 12), bronze);
  spoutBaseCollar.position.set(sDir * 0.062, 0.116, 0.020);
  spoutBaseCollar.rotation.y = sDir * 1.15;
  const spoutNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.016, 12), copperGold);
  spoutNozzle.position.set(sDir * 0.103, 0.185, 0.046);
  spoutNozzle.rotation.z = -sDir * 1.05;
  root.add(spoutMesh, spoutBaseCollar, spoutNozzle);

  // 5. Sacred Peacock-Feather & Kusha Sprinkler Crown protruding from Bumpa mouth
  const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.016, 0.022, 16), gold);
  stopper.position.y = 0.200;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0052, 0.068, 10), gold);
  stem.position.y = 0.236;
  const stemJewel = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 8, 8), gold);
  stemJewel.scale.set(1.0, 1.45, 1.0);
  stemJewel.position.y = 0.272;
  root.add(stopper, stem, stemJewel);

  const quillGeo = new THREE.CylinderGeometry(0.0014, 0.0022, 0.068, 6);
  const vaneGeo = new THREE.SphereGeometry(0.013, 8, 6);
  const eyeGeo = new THREE.SphereGeometry(0.0062, 8, 6);
  for (const [angZ, angX, heightOff] of [
    [-0.24, 0.08, 0.244],
    [0.0, -0.05, 0.256],
    [0.24, 0.08, 0.244],
  ] as Array<[number, number, number]>) {
    const feather = new THREE.Group();
    feather.position.set(0, 0.198, 0);
    feather.rotation.set(angX, 0, angZ);
    const quill = new THREE.Mesh(quillGeo, gold);
    quill.position.y = 0.036;
    const vane = new THREE.Mesh(vaneGeo, mats.courtyardFoliageMat);
    vane.scale.set(0.85, 1.55, 0.22);
    vane.position.y = heightOff - 0.186;
    const eye = new THREE.Mesh(eyeGeo, turq);
    eye.scale.set(0.92, 1.25, 0.38);
    eye.position.set(0, heightOff - 0.182, 0.0025);
    feather.add(quill, vane, eye);
    root.add(feather);
  }

  root.scale.setScalar(scale);
  return root;
}

/**
 * Builds an ornate 3D pleated Tibetan silk altar frontal valance (Gya-kheb) with a gilded header
 * batten, undulating crimson-and-gold brocade drapery, framed central Dharmachakra embroidery,
 * flanking bezel-jeweled lotus rosette cartouches, and 23 dense silk-and-brass drop tassels.
 */
function buildDetailedAltarFrontalValance(
  mats: StupaPbrMaterials,
  width = 1.66,
  height = 0.255,
): THREE.Group {
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const copperGold = mats.gildedCopperMat;
  const bronze = mats.agedBronzeMat;
  const trimGold = mats.buddhaBrocadeTrimMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  const pleats = 16;
  const pleatAmp = 0.011;
  const scallopAmp = 0.016;
  const sampleDrapeZ = (uNorm: number, vNorm: number) =>
    Math.sin(uNorm * Math.PI * 2 * pleats) * pleatAmp * Math.pow(vNorm, 0.78);
  const sampleScallopY = (uNorm: number, vNorm: number) =>
    -Math.abs(Math.sin(uNorm * Math.PI * pleats)) * scallopAmp * vNorm;

  // 1. Carved Gilded Batten Rail bridging cleanly back into altar mensa + Embossed Rosette Studs
  const batten = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.024, 0.056), bronze);
  batten.position.set(0, height * 0.5 + 0.010, -0.016);
  const battenTrim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, 0.010, 0.042), copperGold);
  battenTrim.position.set(0, height * 0.5 - 0.004, -0.002);
  root.add(batten, battenTrim);

  const studGeo = new THREE.SphereGeometry(0.0064, 8, 6);
  for (let s = -7; s <= 7; s++) {
    const stud = new THREE.Mesh(studGeo, gold);
    stud.scale.set(1.0, 1.0, 0.55);
    stud.position.set(s * (width / 16), height * 0.5 + 0.010, 0.015);
    root.add(stud);
  }

  // 2. 3D Sinusoidally Pleated Crimson Silk Valance Curtain
  const curtainGeo = new THREE.PlaneGeometry(width, height, 84, 8);
  const cPos = curtainGeo.getAttribute('position');
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const uNorm = (x + width * 0.5) / width;
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
    cPos.setXYZ(i, x, y + sampleScallopY(uNorm, vNorm), sampleDrapeZ(uNorm, vNorm));
  }
  cPos.needsUpdate = true;
  curtainGeo.computeVertexNormals();
  const curtainMesh = new THREE.Mesh(curtainGeo, mats.harmikaCrimsonValanceMat);
  curtainMesh.receiveShadow = true;
  root.add(curtainMesh);

  // 3. Contoured Chased-Gold Brocade Lower Border Trim + Braided Gold Hem Piping
  const borderH = 0.042;
  const borderGeo = new THREE.PlaneGeometry(width, borderH, 84, 2);
  const bPos = borderGeo.getAttribute('position');
  const hemPts: THREE.Vector3[] = [];
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const localY = bPos.getY(i);
    const uNorm = (x + width * 0.5) / width;
    const yInCurtain = -height * 0.5 + borderH * 0.5 + localY;
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - yInCurtain) / height, 0, 1);
    bPos.setXYZ(
      i,
      x,
      yInCurtain + sampleScallopY(uNorm, vNorm),
      sampleDrapeZ(uNorm, vNorm) + 0.0025,
    );
  }
  bPos.needsUpdate = true;
  borderGeo.computeVertexNormals();
  root.add(new THREE.Mesh(borderGeo, trimGold));

  for (let k = 0; k <= 84; k++) {
    const uNorm = k / 84;
    const hx = -width * 0.5 + uNorm * width;
    const hy = -height * 0.5 + sampleScallopY(uNorm, 1.0);
    const hz = sampleDrapeZ(uNorm, 1.0) + 0.004;
    hemPts.push(new THREE.Vector3(hx, hy, hz));
  }
  const hemCord = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPts), 84, 0.0042, 6, false),
    copperGold,
  );
  root.add(hemCord);

  // 4. Ornate Central Framed Dharmachakra Medallion Cartouche (x = 0)
  const centerGroup = new THREE.Group();
  centerGroup.position.set(0, 0.014, 0.015);
  const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.165, 0.010), mats.darkVelvetLinerMat);
  const plaqueInner = new THREE.Mesh(
    createUvScaledBox(0.33, 0.142, 0.012, 0.5, 0.4),
    mats.crimsonBrocadeMat,
  );
  centerGroup.add(plaqueBack, plaqueInner);

  // Refined bronze-and-copper rectangular picture frame (no glare/bloom blowout)
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.376, 0.011, 0.016), bronze);
  frameTop.position.y = 0.082;
  const frameBot = frameTop.clone();
  frameBot.position.y = -0.082;
  const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.175, 0.016), bronze);
  frameLeft.position.x = -0.182;
  const frameRight = frameLeft.clone();
  frameRight.position.x = 0.182;
  const innerBezelT = new THREE.Mesh(new THREE.BoxGeometry(0.348, 0.0055, 0.017), copperGold);
  innerBezelT.position.y = 0.072;
  const innerBezelB = innerBezelT.clone();
  innerBezelB.position.y = -0.072;
  centerGroup.add(frameTop, frameBot, frameLeft, frameRight, innerBezelT, innerBezelB);

  // Sculpted 8-Spoked Golden Dharmachakra Wheel at Center
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0056, 8, 28), gold);
  wheelRim.position.z = 0.012;
  const wheelInner = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0032, 6, 20), bronze);
  wheelInner.position.z = 0.012;
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.009, 16), gold);
  wheelHub.rotation.x = Math.PI * 0.5;
  wheelHub.position.z = 0.012;
  const wheelGem = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 6), turq);
  wheelGem.scale.set(1.0, 1.0, 0.55);
  wheelGem.position.z = 0.017;
  centerGroup.add(wheelRim, wheelInner, wheelHub, wheelGem);

  const spokeGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 0.100, 6);
  for (let sp = 0; sp < 4; sp++) {
    const spk = new THREE.Mesh(spokeGeo, gold);
    spk.rotation.z = (sp / 4) * Math.PI;
    spk.position.z = 0.011;
    centerGroup.add(spk);
  }
  const sGemGeo = new THREE.SphereGeometry(0.0052, 6, 5);
  for (const sx of [-1, 1]) {
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.072, -0.036, 0.010),
      new THREE.Vector3(sx * 0.110, -0.010, 0.012),
      new THREE.Vector3(sx * 0.098, 0.028, 0.012),
      new THREE.Vector3(sx * 0.138, 0.044, 0.010),
    ]);
    const vine = new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 12, 0.0038, 6, false), copperGold);
    const cBud = new THREE.Mesh(sGemGeo, coral);
    cBud.scale.set(1, 1, 0.55);
    cBud.position.set(sx * 0.138, 0.044, 0.014);
    centerGroup.add(vine, cBud);
  }
  root.add(centerGroup);

  // 5. Flanking 8-Petal Lotus Rosette Cartouches with Fine Bezel-Set Jewels (x = ±0.49)
  const rosPetalGeo = new THREE.SphereGeometry(0.014, 8, 6);
  const rosPearlGeo = new THREE.SphereGeometry(0.0036, 6, 5);
  for (const sx of [-1, 1]) {
    const rx = sx * 0.49;
    const rz = 0.016;
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0056, 8, 24), copperGold);
    outerRing.position.set(rx, 0.014, rz);
    const bronzeBezel = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0030, 6, 14), bronze);
    bronzeBezel.position.set(rx, 0.014, rz + 0.004);
    const centerGem = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), coral);
    centerGem.scale.set(1.0, 1.0, 0.55);
    centerGem.position.set(rx, 0.014, rz + 0.006);
    root.add(outerRing, bronzeBezel, centerGem);

    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const rPet = new THREE.Mesh(rosPetalGeo, p % 2 === 0 ? gold : copperGold);
      rPet.scale.set(0.65, 1.38, 0.34);
      rPet.position.set(rx + Math.cos(pa) * 0.033, 0.014 + Math.sin(pa) * 0.033, rz + 0.002);
      rPet.rotation.z = pa - Math.PI * 0.5;
      root.add(rPet);
    }
    for (let b = 0; b < 14; b++) {
      const ba = (b / 14) * Math.PI * 2;
      const rBead = new THREE.Mesh(rosPearlGeo, gold);
      rBead.position.set(rx + Math.cos(ba) * 0.060, 0.014 + Math.sin(ba) * 0.060, rz + 0.004);
      root.add(rBead);
    }

    // Outer flanking corner lotus knot filigree (x = ±0.72)
    const kx = sx * 0.72;
    const knotRing = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0040, 6, 16), copperGold);
    knotRing.position.set(kx, 0.014, rz);
    const knotGem = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), turq);
    knotGem.scale.set(1, 1, 0.55);
    knotGem.position.set(kx, 0.014, rz + 0.004);
    root.add(knotRing, knotGem);
  }

  // 6. Dense Row of 23 Multi-Part Tibetan Silk & Brass Tassels anchored right into the hem cord
  const tasselCount = 23;
  for (let t = 0; t < tasselCount; t++) {
    const uNorm = (t + 0.5) / tasselCount;
    const tx = -width * 0.5 + uNorm * width;
    const ty = -height * 0.5 + sampleScallopY(uNorm, 1.0) + 0.004;
    const tz = sampleDrapeZ(uNorm, 1.0) + 0.005;
    const tas = buildTibetanSilkTassel(mats, 0.64, t % 2 === 0);
    tas.position.set(tx, ty, tz);
    root.add(tas);
  }

  return root;
}

/**
 * Builds a richly sculpted Newari-Tibetan Sanctuary Arch Crown (Pancha-Torana) framing
 * each of the 4 Cardinal Monumental Dhyani Buddha shrines above the altar alcove.
 */
function buildCardinalSanctuaryArchCrown(
  mats: StupaPbrMaterials,
  gCache: ReturnType<typeof getBoudhaGateSharedCache>,
): THREE.Group {
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const copperGold = mats.gildedCopperMat;
  const bronze = mats.agedBronzeMat;
  const teak = mats.carvedTeakWoodMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  const springY = 1.59;

  // Helper sampling the pointed Newari ogee horseshoe arch profile
  const sampleArchPt = (t: number, rX: number, rY: number, peakBoost: number) => {
    const theta = t * Math.PI; // 0 (right) -> PI (left)
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return new THREE.Vector2(c * rX, springY + s * rY + Math.pow(s, 4) * peakBoost);
  };

  // 1. Twin Engaged Gilded-Copper & Bronze Inner Sanctuary Pilasters grounding arch onto altar deck (y = 0.44..1.59)
  const pilasterShaftGeo = new THREE.CylinderGeometry(0.026, 0.032, 0.96, 24);
  const pilasterRingGeo = new THREE.TorusGeometry(0.034, 0.006, 8, 24);
  pilasterRingGeo.rotateX(Math.PI * 0.5);
  const pilasterCapGeo = new THREE.CylinderGeometry(0.044, 0.027, 0.06, 24);
  for (const sx of [-1, 1]) {
    const px = sx * 0.580;
    const pz = 0.018;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.110, 0.08, 0.075), bronze);
    plinth.position.set(px, 0.48, pz);
    const baseRing = new THREE.Mesh(pilasterRingGeo, gold);
    baseRing.position.set(px, 0.53, pz);
    const shaft = new THREE.Mesh(pilasterShaftGeo, copperGold);
    shaft.position.set(px, 1.00, pz);

    for (const ry of [0.78, 1.06, 1.34]) {
      const collar = new THREE.Mesh(pilasterRingGeo, bronze);
      collar.position.set(px, ry, pz);
      root.add(collar);
    }

    const capBell = new THREE.Mesh(pilasterCapGeo, copperGold);
    capBell.position.set(px, 1.51, pz);
    const abacusBot = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.022, 0.072), bronze);
    abacusBot.position.set(px, 1.551, pz);
    const abacusTop = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.028, 0.080), gold);
    abacusTop.position.set(px, 1.576, pz); // top y = 1.590 meets arch foot cleanly across [0.502..0.658]
    root.add(plinth, baseRing, shaft, capBell, abacusBot, abacusTop);
  }

  // 2. Sculpted Multi-Layered Pointed Ogee Torana Arch Ribbon + Moldings + Pearls + Gems + Radial Flames
  const archShape = new THREE.Shape();
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const p = sampleArchPt(i / steps, 0.635, 0.56, 0.11);
    if (i === 0) archShape.moveTo(p.x, p.y);
    else archShape.lineTo(p.x, p.y);
  }
  for (let i = steps; i >= 0; i--) {
    const p = sampleArchPt(i / steps, 0.520, 0.46, 0.08);
    archShape.lineTo(p.x, p.y);
  }
  archShape.closePath();

  const archBodyGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  {
    const pos = archBodyGeo.getAttribute('position');
    const uv = archBodyGeo.getAttribute('uv');
    if (pos && uv) {
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + 0.7) / 1.4, (pos.getY(i) - springY) / 0.8);
      }
      uv.needsUpdate = true;
    }
  }
  archBodyGeo.computeVertexNormals();
  const archBody = new THREE.Mesh(archBodyGeo, copperGold);
  archBody.position.z = 0.004;
  root.add(archBody);

  // Inner recessed bronze channel tube + outer bright gold corded rim tube
  const innerCurvePts: THREE.Vector3[] = [];
  const outerCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const pIn = sampleArchPt(t, 0.514, 0.454, 0.078);
    const pOut = sampleArchPt(t, 0.640, 0.566, 0.112);
    innerCurvePts.push(new THREE.Vector3(pIn.x, pIn.y, 0.044));
    outerCurvePts.push(new THREE.Vector3(pOut.x, pOut.y, 0.042));
  }
  const innerRimTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerCurvePts), 44, 0.014, 10, false),
    bronze,
  );
  const outerRimTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerCurvePts), 44, 0.015, 10, false),
    gold,
  );
  root.add(innerRimTube, outerRimTube);

  // 41 Golden Pearl Beads lining inside arch soffit
  const pearlGeo = new THREE.SphereGeometry(0.010, 8, 7);
  for (let i = 0; i <= 40; i++) {
    const t = 0.025 + (i / 40) * 0.95;
    const p = sampleArchPt(t, 0.498, 0.440, 0.074);
    const bead = new THREE.Mesh(pearlGeo, gold);
    bead.position.set(p.x, p.y, 0.048);
    root.add(bead);
  }

  // 11 Bezel-Set Turquoise & Coral Cabochons + 11 Radial Carved Flame Plumes around Arch
  const cabGeo = new THREE.SphereGeometry(0.017, 10, 8);
  const bezelGeo = new THREE.TorusGeometry(0.020, 0.0045, 7, 16);
  for (let i = 0; i < 11; i++) {
    const t = 0.08 + (i / 10) * 0.84;
    const pMid = sampleArchPt(t, 0.578, 0.510, 0.095);
    const bezel = new THREE.Mesh(bezelGeo, bronze);
    bezel.position.set(pMid.x, pMid.y, 0.047);
    const gem = new THREE.Mesh(cabGeo, i % 2 === 0 ? turq : coral);
    gem.scale.set(1.0, 1.0, 0.55);
    gem.position.set(pMid.x, pMid.y, 0.050);
    root.add(bezel, gem);

    // Outward radial flame tongue along outer arch cord (skip center apex reserved for Garuda crest)
    if (i !== 5) {
      const pEdge = sampleArchPt(t, 0.652, 0.578, 0.114);
      const pEps = sampleArchPt(Math.min(0.99, t + 0.01), 0.652, 0.578, 0.114);
      const tx = pEps.x - pEdge.x;
      const ty = pEps.y - pEdge.y;
      const normalAng = Math.atan2(-tx, ty); // outward normal (nx=ty, ny=-tx) along CCW arch curve
      const fl = new THREE.Mesh(gCache.flameGeo, i % 2 === 0 ? gold : copperGold);
      fl.scale.set(0.42, 0.52, 0.38);
      fl.position.set(pEdge.x, pEdge.y, 0.036);
      fl.rotation.z = normalAng - Math.PI * 0.5;
      root.add(fl);
    }
  }

  // 3. Ornate Makara Ear Scrolls anchoring arch springing points cleanly onto pilaster capitals
  const eyeGeo = new THREE.SphereGeometry(0.011, 8, 6);
  for (const sx of [-1, 1]) {
    const snoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.618, 1.60, 0.034),
      new THREE.Vector3(sx * 0.675, 1.61, 0.040),
      new THREE.Vector3(sx * 0.692, 1.67, 0.042),
      new THREE.Vector3(sx * 0.662, 1.72, 0.042),
      new THREE.Vector3(sx * 0.635, 1.69, 0.042),
    ]);
    const snoutScroll = new THREE.Mesh(new THREE.TubeGeometry(snoutCurve, 16, 0.016, 8, false), gold);
    const snoutBall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), gold);
    snoutBall.position.set(sx * 0.635, 1.69, 0.042);

    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.615, 1.59, 0.030),
      new THREE.Vector3(sx * 0.665, 1.57, 0.036),
      new THREE.Vector3(sx * 0.688, 1.59, 0.038),
    ]);
    const jawTube = new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 10, 0.011, 7, false), bronze);
    const jawTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), gold);
    jawTip.position.set(sx * 0.688, 1.59, 0.038);

    const tailFrond = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.625, 1.65, 0.032),
      new THREE.Vector3(sx * 0.658, 1.74, 0.036),
      new THREE.Vector3(sx * 0.620, 1.81, 0.036),
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailFrond, 12, 0.011, 7, false), copperGold);
    const makaraEye = new THREE.Mesh(eyeGeo, turq);
    makaraEye.position.set(sx * 0.642, 1.635, 0.048);

    root.add(snoutScroll, snoutBall, jawTube, jawTip, tailMesh, makaraEye);
  }

  // 4. Sculpted Central Garuda / Kirtimukha Keystone Crest, Spread Wings, Naga Garland & Triple-Jewel Crown
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 2.21, 0.044);

  const maskDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.016, 20), bronze);
  maskDisc.rotation.x = Math.PI * 0.5;
  const maskHead = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), gold);
  maskHead.scale.set(1.22, 0.92, 0.68);
  maskHead.position.set(0, -0.004, 0.012);
  const browRidge = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.008, 7, 16, Math.PI), copperGold);
  browRidge.position.set(0, 0.008, 0.022);
  const crownJewel = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), coral);
  crownJewel.scale.set(1, 1, 0.6);
  crownJewel.position.set(0, 0.068, 0.020);
  const topFlame = new THREE.Mesh(gCache.flameGeo, gold);
  topFlame.scale.set(0.55, 0.68, 0.45);
  topFlame.position.set(0, 0.088, 0.012);
  crestGroup.add(maskDisc, maskHead, browRidge, crownJewel, topFlame);

  for (const sx of [-1, 1]) {
    const kEye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), coral);
    kEye.position.set(sx * 0.020, 0.008, 0.038);
    const sideJewel = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), turq);
    sideJewel.scale.set(1, 1, 0.6);
    sideJewel.position.set(sx * 0.028, 0.056, 0.016);

    // 4 fanning Garuda wing plumes on each side tucking smoothly into upper spandrels
    for (let w = 0; w < 4; w++) {
      const len = 0.21 - w * 0.032;
      const ang = (0.14 - w * 0.17) * sx;
      const wingCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.048, 0.015 - w * 0.010, 0.006),
        new THREE.Vector3(sx * (0.048 + len * 0.55), 0.036 - w * 0.016, 0.010),
        new THREE.Vector3(sx * (0.048 + len), 0.018 - w * 0.024, 0.006),
      ]);
      const plume = new THREE.Mesh(
        new THREE.TubeGeometry(wingCurve, 12, 0.0105 - w * 0.0014, 7, false),
        w % 2 === 0 ? gold : copperGold,
      );
      plume.rotation.z = ang * 0.15;
      const tipBead = new THREE.Mesh(new THREE.SphereGeometry(0.010 - w * 0.001, 7, 6), gold);
      tipBead.position.set(sx * (0.048 + len), 0.018 - w * 0.024, 0.006);
      crestGroup.add(plume, tipBead);
    }

    // Sinuous Naga garland tendril draped from Garuda's jaw to upper arch rim
    const nagaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.024, -0.028, 0.022),
      new THREE.Vector3(sx * 0.105, -0.068, 0.024),
      new THREE.Vector3(sx * 0.215, -0.046, 0.018),
      new THREE.Vector3(sx * 0.275, -0.085, 0.010),
    ]);
    const nagaCord = new THREE.Mesh(new THREE.TubeGeometry(nagaCurve, 16, 0.0075, 7, false), gold);
    crestGroup.add(kEye, sideJewel, nagaCord);
  }
  root.add(crestGroup);

  // 5. Twin Crimson Spandrel Lotus Medallions & Filigree Scrolls framing the corners (x = ±0.425, y = 2.21)
  const spPetalGeo = new THREE.SphereGeometry(0.013, 8, 6);
  for (const sx of [-1, 1]) {
    const mx = sx * 0.425;
    const my = 2.205;
    const mz = 0.022;
    const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.007, 8, 22), copperGold);
    medRing.position.set(mx, my, mz);
    const medCenter = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), turq);
    medCenter.scale.set(1, 1, 0.55);
    medCenter.position.set(mx, my, mz + 0.006);
    root.add(medRing, medCenter);

    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(spPetalGeo, p % 2 === 0 ? gold : copperGold);
      pet.scale.set(0.6, 1.35, 0.35);
      pet.position.set(mx + Math.cos(pa) * 0.029, my + Math.sin(pa) * 0.029, mz + 0.002);
      pet.rotation.z = pa - Math.PI * 0.5;
      root.add(pet);
    }

    const vineA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.275, 2.275, 0.018),
      new THREE.Vector3(sx * 0.355, 2.285, 0.022),
      new THREE.Vector3(sx * 0.445, 2.268, 0.020),
    ]);
    const vineB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.478, 2.175, 0.018),
      new THREE.Vector3(sx * 0.472, 2.095, 0.022),
      new THREE.Vector3(sx * 0.430, 2.065, 0.022),
    ]);
    root.add(
      new THREE.Mesh(new THREE.TubeGeometry(vineA, 12, 0.007, 7, false), gold),
      new THREE.Mesh(new THREE.TubeGeometry(vineB, 12, 0.007, 7, false), copperGold),
    );
  }

  // 6. Molded Carved Teak & Gilded Lintel Soffit Cornice + Hanging Lotus Drops between brackets (y = 2.306..2.362)
  const soffitTeak = new THREE.Mesh(createUvScaledBox(1.16, 0.032, 0.49, 0.9, 0.1), teak);
  soffitTeak.position.set(0, 2.346, 0.0);
  const soffitGoldBand = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.014, 0.50), copperGold);
  soffitGoldBand.position.set(0, 2.326, 0.0);
  root.add(soffitTeak, soffitGoldBand);

  const dropGeo = new THREE.ConeGeometry(0.014, 0.028, 8);
  dropGeo.rotateX(Math.PI);
  for (let d = 0; d < 13; d++) {
    const dx = -0.46 + (d / 12) * 0.92;
    const drop = new THREE.Mesh(dropGeo, d % 2 === 0 ? gold : bronze);
    drop.position.set(dx, 2.306, 0.235);
    root.add(drop);
  }
  for (let d = 0; d < 11; d++) {
    const dx = -0.42 + (d / 10) * 0.84;
    const backDrop = new THREE.Mesh(dropGeo, d % 2 === 0 ? bronze : gold);
    backDrop.position.set(dx, 2.306, 0.045);
    root.add(backDrop);
  }

  return root;
}

/**
 * 1. MONUMENTAL ANDA DOME, STEPPED DRUM CORNICE, 64 CHAITYA NICHES & 4 CARDINAL SHRINES
 */
export function buildBoudhanathAndaDome(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  const c = BOUDHA_COMPLEX;
  const rBase = c.domeRadius;

  // High-segment stepped circular lime-plaster drum & lotus molding collar (y = tier3Y .. tier3Y + 1.25)
  const drumPts: THREE.Vector2[] = [
    new THREE.Vector2(rBase - 0.1, 0.0),
    new THREE.Vector2(rBase + 0.58, 0.0),
    new THREE.Vector2(rBase + 0.56, 0.22),
    new THREE.Vector2(rBase + 0.44, 0.28),
    new THREE.Vector2(rBase + 0.44, 0.58),
    new THREE.Vector2(rBase + 0.50, 0.68),
    new THREE.Vector2(rBase + 0.34, 0.80),
    new THREE.Vector2(rBase + 0.24, 1.06),
    new THREE.Vector2(rBase + 0.02, 1.18),
    new THREE.Vector2(rBase - 0.12, 1.18),
  ];
  const drumGeo = weldLatheSeamNormals(new THREE.LatheGeometry(drumPts, 84), 84);
  const drumMesh = addCleanStaticMesh(staticGroup, drumGeo, mats.whiteStuccoMat, true, true);
  drumMesh.position.y = c.tier3Y;

  // Granite stone water-table skirting at Tier 3 junction
  const skirtGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(rBase + 0.50, 0.0),
        new THREE.Vector2(rBase + 0.70, 0.0),
        new THREE.Vector2(rBase + 0.66, 0.16),
        new THREE.Vector2(rBase + 0.52, 0.20),
      ],
      72,
    ),
    72,
  );
  const skirtMesh = addCleanStaticMesh(staticGroup, skirtGeo, mats.graniteCurbMat, false, true);
  skirtMesh.position.y = c.tier3Y;

  // High-resolution whitewashed Anda hemisphere (96x56 segments — silky smooth silhouette!)
  const domeGeo = new THREE.SphereGeometry(rBase, 96, 56, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const dome = new THREE.Mesh(domeGeo, mats.stupaDomeChhyonMat);
  dome.scale.set(1.0, 0.89, 1.0);
  dome.position.y = c.tier3Y + 0.20;
  dome.castShadow = true;
  dome.receiveShadow = true;
  staticGroup.add(dome);

  // Crisp bright whitewashed drum cornice ring (matching real Boudhanath continuous drum lip)
  const corniceRing = new THREE.Mesh(
    new THREE.TorusGeometry(rBase + 0.13, 0.095, 10, 84),
    mats.whiteStuccoMat,
  );
  corniceRing.rotation.x = Math.PI * 0.5;
  corniceRing.position.y = c.tier3Y + 1.14;
  staticGroup.add(corniceRing);

  // 64 Hyper-Detailed Arched Chaitya Wall Shrines around the Circular Drum (skipping 4 cardinal shrine corridors)
  const bayCount = 72;
  const gCache = getBoudhaGateSharedCache();

  const prepForMerge = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
    const src = geo.clone();
    if (!src.getAttribute('normal')) src.computeVertexNormals();
    const out = src.index ? src.toNonIndexed() : src;
    if (!out.getAttribute('uv')) {
      const cnt = out.getAttribute('position').count;
      out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    for (const attr of Object.keys(out.attributes)) {
      if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
        out.deleteAttribute(attr);
      }
    }
    return out;
  };
  const mergeChecked = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const prepped = parts.map(prepForMerge);
    const merged = mergeGeometries(prepped, false);
    if (!merged) throw new Error('Failed to merge Chaitya drum niche geometry');
    return merged;
  };

  // 1) Stepped Sandstone Offering Sill Console + Pier Foot Plinths aligned under each colonnette
  const sillLower = new THREE.BoxGeometry(0.76, 0.042, 0.36);
  sillLower.translate(0, 0.002, 0.095);
  const sillUpper = new THREE.BoxGeometry(0.70, 0.045, 0.34);
  sillUpper.translate(0, 0.0455, 0.095); // flat top deck y = 0.068 extending to z = 0.265
  const sillThronePad = new THREE.BoxGeometry(0.40, 0.018, 0.16);
  sillThronePad.translate(0, 0.077, 0.088); // spans z = 0.008..0.168 behind butter lamp saucer
  const sillJambL = new THREE.BoxGeometry(0.106, 0.036, 0.088);
  sillJambL.translate(-0.270, 0.086, 0.122); // y = 0.068..0.104, z = 0.078..0.166
  const sillJambR = new THREE.BoxGeometry(0.106, 0.036, 0.088);
  sillJambR.translate(0.270, 0.086, 0.122);
  const nicheSillGeo = mergeChecked([sillLower, sillUpper, sillThronePad, sillJambL, sillJambR]);

  // 2) Continuous Whitewashed Pointed-Arch Chaitya Niche Frame (inverted-U single CCW boundary, front face z = 0.109)
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.335, 0.068);
  archShape.lineTo(-0.335, 0.525);
  archShape.quadraticCurveTo(-0.312, 0.745, 0.0, 0.825);
  archShape.quadraticCurveTo(0.312, 0.745, 0.335, 0.525);
  archShape.lineTo(0.335, 0.068);
  archShape.lineTo(0.205, 0.068);
  archShape.lineTo(0.205, 0.495);
  archShape.quadraticCurveTo(0.188, 0.640, 0.0, 0.695);
  archShape.quadraticCurveTo(-0.188, 0.640, -0.205, 0.495);
  archShape.lineTo(-0.205, 0.068);
  archShape.closePath();
  const nicheCasingGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.35,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 16,
  });
  nicheCasingGeo.translate(0, 0, -0.255); // front flat pier face = 0.109
  {
    const pos = nicheCasingGeo.getAttribute('position');
    const uv = nicheCasingGeo.getAttribute('uv');
    if (pos && uv) {
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + pos.getZ(i)) / 1.8, pos.getY(i) / 1.8);
      }
      uv.needsUpdate = true;
    }
  }
  nicheCasingGeo.computeVertexNormals();

  // 3) Deep Recessed Crimson Silk Brocade Sanctuary Alcove Back (behind Buddha halo!) + Inner Floor
  const recessShape = new THREE.Shape();
  recessShape.moveTo(-0.212, 0.068);
  recessShape.lineTo(-0.212, 0.495);
  recessShape.quadraticCurveTo(-0.194, 0.645, 0.0, 0.70);
  recessShape.quadraticCurveTo(0.194, 0.645, 0.212, 0.495);
  recessShape.lineTo(0.212, 0.068);
  recessShape.closePath();
  const recessBack = new THREE.ExtrudeGeometry(recessShape, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 16,
  });
  recessBack.translate(0, 0, -0.175); // front face sits at z = -0.015 (cleanly behind Buddha Prabhamandala!)
  const recessFloor = new THREE.BoxGeometry(0.41, 0.022, 0.12);
  recessFloor.translate(0, 0.079, 0.044);
  const nicheRecessGeo = mergeChecked([recessBack, recessFloor]);

  // 4) Smooth 24-Seg Engaged Bronze Jamb Colonnettes & Stepped Ka-zhu Bracket Capitals supporting Torana Foot
  const colParts: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    const cx = sx * 0.270;
    const cz = 0.130; // back edge (0.109) kisses white stucco pier cleanly without slicing
    const cFootRing = new THREE.TorusGeometry(0.031, 0.0045, 8, 24);
    cFootRing.rotateX(Math.PI * 0.5);
    cFootRing.translate(cx, 0.107, cz);
    const cBase = new THREE.CylinderGeometry(0.023, 0.030, 0.032, 24);
    cBase.translate(cx, 0.120, cz);
    const cShaft = new THREE.CylinderGeometry(0.019, 0.023, 0.322, 24);
    cShaft.translate(cx, 0.297, cz);
    for (const ry of [0.180, 0.295, 0.410]) {
      const cRing = new THREE.TorusGeometry(0.024, 0.0052, 8, 24);
      cRing.rotateX(Math.PI * 0.5);
      cRing.translate(cx, ry, cz);
      colParts.push(cRing);
    }
    const cCapBell = new THREE.CylinderGeometry(0.033, 0.019, 0.036, 24);
    cCapBell.translate(cx, 0.476, cz);
    const cAbacusLower = new THREE.BoxGeometry(0.088, 0.014, 0.068);
    cAbacusLower.translate(cx, 0.501, 0.122);
    const cAbacusUpper = new THREE.BoxGeometry(0.122, 0.018, 0.078);
    cAbacusUpper.translate(cx, 0.517, 0.120); // top y = 0.526 meets Torana foot cleanly across full arch foot width
    colParts.push(cFootRing, cBase, cShaft, cCapBell, cAbacusLower, cAbacusUpper);
  }
  const nicheColonnetteGeo = mergeChecked(colParts);

  // 5) Ornate Multi-Layered Gilded Torana Arch Hood seated flush onto Ka-zhu Bracket Capitals (y = 0.524)
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.340, 0.524);
  hoodShape.bezierCurveTo(-0.322, 0.725, -0.155, 0.855, 0.0, 0.935);
  hoodShape.bezierCurveTo(0.155, 0.855, 0.322, 0.725, 0.340, 0.524);
  hoodShape.lineTo(0.212, 0.524);
  hoodShape.quadraticCurveTo(0.195, 0.680, 0.0, 0.755);
  hoodShape.quadraticCurveTo(-0.195, 0.680, -0.212, 0.524);
  hoodShape.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 0.062,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.009,
    bevelSegments: 2,
    curveSegments: 16,
  });
  hoodGeo.translate(0, 0, 0.074); // z = 0.064..0.146 cleanly straddling pier face 0.109 and matching abacus
  {
    const pos = hoodGeo.getAttribute('position');
    const uv = hoodGeo.getAttribute('uv');
    if (pos && uv) {
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + 0.4) / 0.8, (pos.getY(i) - 0.5) / 0.5);
      }
      uv.needsUpdate = true;
    }
  }
  hoodGeo.computeVertexNormals();

  // Inner curved pearl rim hugging inside edge of Torana hood cleanly down to capital line
  const hoodBeadPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const ang = t * Math.PI;
    hoodBeadPts.push(new THREE.Vector3(Math.cos(ang) * 0.214, 0.526 + Math.sin(ang) * 0.222, 0.143));
  }
  const hoodInnerRim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoodBeadPts), 24, 0.009, 8, false);

  // Radial flame plumes + capped Makara corner volutes + sculpted Kirtimukha crest + mini Gajur finial
  const torParts: THREE.BufferGeometry[] = [hoodGeo, hoodInnerRim];
  for (let i = 0; i <= 8; i++) {
    const a = 0.08 * Math.PI + (i / 8) * 0.84 * Math.PI;
    const fl = gCache.flameGeo.clone();
    fl.scale(0.36, 0.42, 0.34);
    fl.rotateZ(a - Math.PI * 0.5);
    fl.translate(Math.cos(a) * 0.338, 0.545 + Math.sin(a) * 0.365, 0.112);
    torParts.push(fl);
  }
  for (const sx of [-1, 1]) {
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.328, 0.548, 0.114),
      new THREE.Vector3(sx * 0.368, 0.562, 0.118),
      new THREE.Vector3(sx * 0.376, 0.596, 0.118),
      new THREE.Vector3(sx * 0.352, 0.610, 0.118),
    ]);
    const makaraScroll = new THREE.TubeGeometry(scrollCurve, 12, 0.011, 8, false);
    const scrollTip = new THREE.SphereGeometry(0.013, 10, 8);
    scrollTip.translate(sx * 0.352, 0.610, 0.118);
    torParts.push(makaraScroll, scrollTip);
  }
  const kirtiHead = new THREE.SphereGeometry(0.042, 12, 10);
  kirtiHead.scale(1.25, 0.88, 0.65);
  kirtiHead.translate(0, 0.875, 0.130);
  const crestFinial = gCache.gajurBaseGeo.clone();
  crestFinial.scale(0.28, 0.32, 0.28);
  crestFinial.translate(0, 0.920, 0.098);
  torParts.push(kirtiHead, crestFinial);
  const nicheToranaGeo = mergeChecked(torParts);

  // Turquoise & Coral bezel cabochons along Torana hood
  const turqParts: THREE.BufferGeometry[] = [];
  const coralParts: THREE.BufferGeometry[] = [];
  for (let i = 1; i <= 7; i++) {
    const a = (i / 8) * Math.PI;
    const gem = new THREE.SphereGeometry(0.0135, 10, 8);
    gem.scale(1.0, 1.0, 0.58);
    gem.translate(Math.cos(a) * 0.272, 0.530 + Math.sin(a) * 0.295, 0.145);
    if (i % 2 === 1) turqParts.push(gem);
    else coralParts.push(gem);
  }
  const nicheToranaTurqGeo = mergeChecked(turqParts);
  const nicheToranaCoralGeo = mergeChecked(coralParts);

  // 6) EXACT 1:1 Multi-Material Instanced Big Golden Dhyani Buddha (same full detail: indigo curls, painted face,
  //    Sanghati brocade borders, fingers, patra bowl, 52 pearl lotus beads, and full visible Prabhamandala!)
  const refBuddhaWrap = new THREE.Group();
  const refBuddha = buildSculptedDhyaniBuddha(mats, {
    scale: 0.53,
    reliefFlattenZ: 0.68,
    includePrabhamandala: true,
  });
  refBuddha.position.set(0, 0.088, 0.092); // halo sits at z = 0.015 cleanly ahead of crimson alcove (-0.015)
  refBuddhaWrap.add(refBuddha);
  refBuddhaWrap.updateMatrixWorld(true);

  const buddhaMatBuckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  refBuddhaWrap.traverse((child) => {
    const m = child as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mat) return;
    const baked = prepForMerge(m.geometry);
    baked.applyMatrix4(m.matrixWorld);
    let list = buddhaMatBuckets.get(mat);
    if (!list) {
      list = [];
      buddhaMatBuckets.set(mat, list);
    }
    list.push(baked);
  });

  // 7) Full 1:1 Multi-Material Instanced Choeme Butter Lamp + Real Animated Volumetric Ghee Fire seated cleanly on front sill!
  const refLampWrap = new THREE.Group();
  const refLamp = buildDetailedChoemeButterLamp(mats, 0.43);
  refLamp.position.set(0, 0.068, 0.214); // saucer radius ~0.041 -> [0.173..0.255] cleanly inside sillUpper [<= 0.265]
  refLampWrap.add(refLamp);
  refLampWrap.updateMatrixWorld(true);

  const lampStaticBuckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const fireShaderLayers: Array<{
    geo: THREE.BufferGeometry;
    mat: THREE.ShaderMaterial;
    localMat: THREE.Matrix4;
  }> = [];

  refLampWrap.traverse((child) => {
    const m = child as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mat) return;
    if (mat instanceof THREE.ShaderMaterial) {
      fireShaderLayers.push({
        geo: m.geometry,
        mat,
        localMat: m.matrixWorld.clone(),
      });
      return;
    }
    const baked = prepForMerge(m.geometry);
    baked.applyMatrix4(m.matrixWorld);
    let list = lampStaticBuckets.get(mat);
    if (!list) {
      list = [];
      lampStaticBuckets.set(mat, list);
    }
    list.push(baked);
  });

  const drumNicheAngles: number[] = [];
  for (let i = 0; i < bayCount; i++) {
    const ang = (i / bayCount) * Math.PI * 2;
    if (Math.abs(Math.sin(ang)) < 0.115 || Math.abs(Math.cos(ang)) < 0.115) continue;
    drumNicheAngles.push(ang);
  }

  const instSills = new THREE.InstancedMesh(nicheSillGeo, mats.sandstoneCopingMat, drumNicheAngles.length);
  const instCasings = new THREE.InstancedMesh(nicheCasingGeo, mats.whiteStuccoMat, drumNicheAngles.length);
  const instRecesses = new THREE.InstancedMesh(nicheRecessGeo, mats.crimsonBrocadeMat, drumNicheAngles.length);
  const instCols = new THREE.InstancedMesh(nicheColonnetteGeo, mats.agedBronzeMat, drumNicheAngles.length);
  const instToranas = new THREE.InstancedMesh(nicheToranaGeo, mats.gildedCopperMat, drumNicheAngles.length);
  const instToranaTurq = new THREE.InstancedMesh(nicheToranaTurqGeo, mats.turquoiseCabochonMat, drumNicheAngles.length);
  const instToranaCoral = new THREE.InstancedMesh(nicheToranaCoralGeo, mats.coralCabochonMat, drumNicheAngles.length);

  const instBuddhaLayers: THREE.InstancedMesh[] = [];
  for (const [mat, parts] of buddhaMatBuckets.entries()) {
    const mergedGeo = mergeChecked(parts);
    instBuddhaLayers.push(new THREE.InstancedMesh(mergedGeo, mat, drumNicheAngles.length));
  }

  const instLampStaticLayers: THREE.InstancedMesh[] = [];
  for (const [mat, parts] of lampStaticBuckets.entries()) {
    const mergedGeo = mergeChecked(parts);
    instLampStaticLayers.push(new THREE.InstancedMesh(mergedGeo, mat, drumNicheAngles.length));
  }

  const instFireShaderLayers = fireShaderLayers.map((layer) => {
    const inst = new THREE.InstancedMesh(layer.geo, layer.mat, drumNicheAngles.length);
    inst.frustumCulled = false;
    inst.renderOrder = 5;
    return { inst, localMat: layer.localMat };
  });

  const allNicheStaticInsts = [
    instSills,
    instCasings,
    instRecesses,
    instCols,
    instToranas,
    instToranaTurq,
    instToranaCoral,
    ...instBuddhaLayers,
    ...instLampStaticLayers,
  ];

  const dummy = new THREE.Object3D();
  const fireMat4 = new THREE.Matrix4();
  for (let i = 0; i < drumNicheAngles.length; i++) {
    const ang = drumNicheAngles[i];
    const sn = Math.sin(ang);
    const cs = Math.cos(ang);
    dummy.position.set(sn * (rBase + 0.50), c.tier3Y + 0.22, cs * (rBase + 0.50));
    dummy.rotation.set(0, ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    for (const inst of allNicheStaticInsts) {
      inst.setMatrixAt(i, dummy.matrix);
    }
    for (const fl of instFireShaderLayers) {
      fireMat4.multiplyMatrices(dummy.matrix, fl.localMat);
      fl.inst.setMatrixAt(i, fireMat4);
    }
  }
  for (const inst of [...allNicheStaticInsts, ...instFireShaderLayers.map((f) => f.inst)]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.receiveShadow = true;
    inst.userData.nonCollidable = true;
    staticGroup.add(inst);
  }

  // 4 Cardinal Monumental Gilded Dhyani Buddha Tabernacle Shrines at Dome Foot (cleanly clear of drum & Tier 3 walkway)
  const cardinalColShaftGeo = new THREE.CylinderGeometry(0.088, 0.104, 1.44, 24);
  for (let dirIdx = 0; dirIdx < 4; dirIdx++) {
    const yaw = dirIdx * Math.PI * 0.5;
    const shrine = new THREE.Group();
    shrine.rotation.y = yaw;
    const pedCenterZ = rBase + 0.38; // spans 13.59..14.37m (flush into drum, spacious 0.95m landing to Flight 3!)

    // 1. Multi-tiered Carved Basalt, Sandstone & Gilded Altar Pedestal (y = 0.0 .. 0.44)
    const basaltFoot = new THREE.Mesh(
      createUvScaledBox(2.16, 0.24, 0.78, 1.2, 0.35),
      mats.carvedBasaltMat,
    );
    basaltFoot.position.set(0, c.tier3Y + 0.12, pedCenterZ);
    basaltFoot.castShadow = true;
    basaltFoot.receiveShadow = true;

    const sandstoneMensa = new THREE.Mesh(
      createUvScaledBox(2.04, 0.14, 0.72, 1.2, 0.25),
      mats.sandstoneCopingMat,
    );
    sandstoneMensa.position.set(0, c.tier3Y + 0.31, pedCenterZ - 0.01);
    sandstoneMensa.receiveShadow = true;

    const altarGoldRim = new THREE.Mesh(
      new THREE.BoxGeometry(2.10, 0.06, 0.75),
      mats.harmikaGoldMat,
    );
    altarGoldRim.position.set(0, c.tier3Y + 0.41, pedCenterZ - 0.01);

    // Ornate 3D pleated Tibetan silk altar frontal valance (Gya-kheb) hanging completely proud in front of basaltFoot (+0.390)
    const frontalValance = buildDetailedAltarFrontalValance(mats, 1.66, 0.255);
    frontalValance.position.set(0, c.tier3Y + 0.270, pedCenterZ + 0.412);
    shrine.add(basaltFoot, sandstoneMensa, altarGoldRim, frontalValance);

    // 2. Deep Carved Teak Sanctuary Casing + Recessed Crimson Alcove + Sculpted Pancha-Torana Arch Crown
    const teakCasing = new THREE.Mesh(
      createUvScaledBox(1.90, 1.94, 0.52, 1.1, 1.1),
      mats.carvedTeakWoodMat,
    );
    teakCasing.position.set(0, c.tier3Y + 1.41, rBase + 0.18);
    teakCasing.castShadow = true;
    teakCasing.receiveShadow = true;

    const crimsonAlcove = new THREE.Mesh(
      createUvScaledBox(1.34, 1.88, 0.06, 0.9, 1.0),
      mats.crimsonBrocadeMat,
    );
    crimsonAlcove.position.set(0, c.tier3Y + 1.42, rBase + 0.395);
    shrine.add(teakCasing, crimsonAlcove);

    // Sculpted Newari-Tibetan Pancha-Torana Sanctuary Arch Crown (engaged pilasters, jeweled ogee arch, Makaras, Garuda keystone)
    const archCrown = buildCardinalSanctuaryArchCrown(mats, gCache);
    archCrown.position.set(0, c.tier3Y, rBase + 0.44);
    shrine.add(archCrown);

    // 3. Twin Turned Red-Lacquer & Gold Shrine Columns with Ka-zhu Bracket Capitals
    for (const sx of [-1, 1]) {
      const cx = sx * 0.74;
      const cz = rBase + 0.59;

      const cFoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.26), mats.carvedBasaltMat);
      cFoot.position.set(cx, c.tier3Y + 0.50, cz);
      const cLotus = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.138, 0.08, 24),
        mats.sandstoneCopingMat,
      );
      cLotus.position.set(cx, c.tier3Y + 0.60, cz);
      const cShaft = new THREE.Mesh(cardinalColShaftGeo, mats.tibetanVermilionWoodMat);
      cShaft.position.set(cx, c.tier3Y + 1.36, cz);
      cShaft.castShadow = true;

      for (const ry of [0.88, 1.36, 1.88]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.103, 0.017, 10, 24), mats.buddhaGoldMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(cx, c.tier3Y + ry, cz);
        shrine.add(ring);
      }

      const kazhuX = new THREE.Mesh(
        createUvScaledBox(0.46, 0.11, 0.30, 0.4, 0.2),
        mats.carvedTeakWoodMat,
      );
      kazhuX.position.set(cx, c.tier3Y + 2.13, cz);
      const kazhuZ = new THREE.Mesh(
        createUvScaledBox(0.30, 0.11, 0.46, 0.2, 0.4),
        mats.tibetanVermilionWoodMat,
      );
      kazhuZ.position.set(cx, c.tier3Y + 2.24, cz);
      const kazhuCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.07, 0.36),
        mats.harmikaGoldMat,
      );
      kazhuCap.position.set(cx, c.tier3Y + 2.33, cz);

      // Carved side lattice ear panels flanking columns
      const earPanel = new THREE.Mesh(
        createUvScaledBox(0.16, 1.38, 0.06, 0.3, 0.9),
        mats.tibetanFriezeWoodMat,
      );
      earPanel.position.set(sx * 0.91, c.tier3Y + 1.38, rBase + 0.46);

      shrine.add(cFoot, cLotus, cShaft, kazhuX, kazhuZ, kazhuCap, earPanel);
    }

    // 4. Monumental Gilded Dhyani Buddha with Prabhamandala Halo seated cleanly in front of alcove!
    const buddha = buildSculptedDhyaniBuddha(mats, {
      scale: 0.98,
      reliefFlattenZ: 0.80,
      includePrabhamandala: true,
    });
    buddha.position.set(0, c.tier3Y + 0.44, rBase + 0.58);
    shrine.add(buddha);

    // Ritual Altar Offerings on Front Ledge: 3 Lit Choeme Butter Lamps + 2 Sculpted Ritual Bumpa Holy Water Vases
    for (const lx of [-0.34, 0, 0.34]) {
      const lamp = buildDetailedChoemeButterLamp(mats, 0.46);
      lamp.position.set(lx, c.tier3Y + 0.44, rBase + 0.70);
      shrine.add(lamp);
    }
    for (const sx of [-1, 1]) {
      const bumpa = buildDetailedBumpaVase(mats, 0.96, sx);
      bumpa.position.set(sx * 0.545, c.tier3Y + 0.44, rBase + 0.68);
      shrine.add(bumpa);
    }

    // 5. Ornate Frieze Lintel + Sculpted Newari Torana Tympanum + Concave Golden Pagoda Canopy + Finials
    const friezeBeam = new THREE.Mesh(
      createUvScaledBox(2.14, 0.20, 0.50, 1.4, 0.25),
      mats.tibetanFriezeWoodMat,
    );
    friezeBeam.position.set(0, c.tier3Y + 2.46, rBase + 0.44);
    const beamGoldCap = new THREE.Mesh(
      new THREE.BoxGeometry(2.20, 0.06, 0.54),
      mats.harmikaGoldMat,
    );
    beamGoldCap.position.set(0, c.tier3Y + 2.58, rBase + 0.44);
    shrine.add(friezeBeam, beamGoldCap);

    // Carved diagonal Tundal struts supporting canopy corners
    for (const sx of [-1, 1]) {
      const strut = buildTibetanTundalStrut(0.54, mats);
      strut.position.set(sx * 0.78, c.tier3Y + 2.18, rBase + 0.64);
      strut.rotation.x = 0.85;
      shrine.add(strut);

      const bell = buildDetailedKinkiniBellAssembly(mats, 0.86);
      bell.position.set(sx * 1.24, c.tier3Y + 2.54, rBase + 0.92);
      shrine.add(bell);
    }

    // Concave Gilded Copper Pagoda Awning Roof sheltering the shrine
    const pagodaCanopy = new THREE.Mesh(
      createRectangularConcavePagodaRoofGeo(1.42, 0.72, 0.64, 0.26, 0.68, 0.10, 14, 6),
      mats.gildedCopperMat,
    );
    pagodaCanopy.position.set(0, c.tier3Y + 2.58, rBase + 0.34);
    pagodaCanopy.castShadow = true;
    shrine.add(pagodaCanopy);

    // Authentic Newari-Tibetan Torana Pediment projecting at front eaves
    const torana = buildTibetanToranaPediment(0.58, mats, { dormerDepth: 0.48 });
    torana.position.set(0, c.tier3Y + 2.56, rBase + 0.66);
    shrine.add(torana);

    // Golden Kalash Gajur Pinnacle crowning the pagoda roof peak
    const gajur = buildTibetanGoldenGajur(
      0.88,
      0.16,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    gajur.position.set(0, c.tier3Y + 3.24, rBase + 0.34);
    shrine.add(gajur);

    shrine.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.nonCollidable = true;
      }
    });
    staticGroup.add(shrine);
  }

  // Sculpted Gilded Lotus-Petal Collar Ring bridging top of Anda dome to Harmika plinth (y = 17.35 .. 17.85)
  const collarPts: THREE.Vector2[] = [
    new THREE.Vector2(2.2, 0.0),
    new THREE.Vector2(3.98, 0.0),
    new THREE.Vector2(4.06, 0.12),
    new THREE.Vector2(3.84, 0.24),
    new THREE.Vector2(3.62, 0.36),
    new THREE.Vector2(2.4, 0.36),
  ];
  const crownCollarGeo = weldLatheSeamNormals(new THREE.LatheGeometry(collarPts, 48), 48);
  const crownCollar = addCleanStaticMesh(staticGroup, crownCollarGeo, mats.harmikaGoldMat, true, true);
  crownCollar.position.y = 17.44;

  // 28 Carved Gilded Lotus Petals hugging the dome crown collar
  const petalGeo = new THREE.SphereGeometry(0.26, 8, 6);
  for (let p = 0; p < 28; p++) {
    const a = (p / 28) * Math.PI * 2;
    const pm = addCleanStaticMesh(staticGroup, petalGeo, mats.buddhaGoldMat, false, true);
    pm.scale.set(0.75, 1.35, 0.36);
    pm.position.set(Math.sin(a) * 3.84, 17.56, Math.cos(a) * 3.84);
    pm.rotation.set(0.38, a, 0);
  }
}

/**
 * 2. HARMIKA WISDOM EYES SANCTUARY WITH 3D RELIEF FEATURES, PLEATED VALANCES & PANCHABUDDHA CROWNS
 */
export function buildBoudhanathHarmika(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  // Multi-tiered beveled golden Harmika plinth (y = 17.65 .. 18.28)
  const base1 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.68, 0.26, 0.07, 0.06),
    mats.agedBronzeMat,
  );
  base1.position.y = 17.64;

  const base2 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.38, 0.26, 0.06, 0.06),
    mats.harmikaGoldMat,
  );
  base2.position.y = 17.88;

  const base3 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.06, 0.18, 0.05, 0.04),
    mats.buddhaGoldMat,
  );
  base3.position.y = 18.12;

  // Main Harmika Sanctuary Cube with 1024x1024 painted + height-normal Wisdom Eyes (y = 18.28 .. 21.58)
  const cubeH = 3.30;
  const cubeW = 4.80;
  const harmikaCenterY = 18.28 + cubeH * 0.5; // 19.93
  const harmikaEyesBox = new THREE.Mesh(
    new THREE.BoxGeometry(cubeW, cubeH, cubeW),
    mats.harmikaEyesMat,
  );
  harmikaEyesBox.position.y = harmikaCenterY;
  harmikaEyesBox.castShadow = true;
  harmikaEyesBox.receiveShadow = true;
  staticGroup.add(harmikaEyesBox);

  // Corner Gilded Pilasters with capitals & turquoise/coral cabochon medallions
  const halfW = cubeW * 0.5;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = addCleanStaticMesh(
        staticGroup,
        new THREE.BoxGeometry(0.28, cubeH + 0.14, 0.28),
        mats.harmikaGoldMat,
      );
      pilaster.position.set(sx * (halfW - 0.02), harmikaCenterY, sz * (halfW - 0.02));

      const cap = addCleanStaticMesh(
        staticGroup,
        createBeveledSquareTierGeo(0.42, 0.22, 0.04, 0.04),
        mats.buddhaGoldMat,
      );
      cap.position.set(sx * (halfW - 0.02), 21.38, sz * (halfW - 0.02));

      // Corner pearl-bead rosette
      const jewel = addCleanStaticMesh(
        staticGroup,
        new THREE.SphereGeometry(0.085, 8, 8),
        mats.turquoiseCabochonMat,
        false,
        false,
      );
      jewel.position.set(sx * (halfW + 0.11), harmikaCenterY + 0.85, sz * (halfW + 0.11));
    }
  }

  // Build shared 3D sculpted relief geometries for the 4 cardinal Wisdom Eyes faces
  // Face UV height = 3.30m (local y in -1.65..+1.65), width = 4.80m (local x in -2.40..+2.40)
  // Note UV proportions from stupaTextures.ts (s=1024):
  // - Eyebrow centers at eyeX = ±1.04m, eyeY = +0.15m
  // - Urna at y = +0.76m
  // - Nepali "१" from y = -0.35m down to -1.18m
  const buildEyeBrowCurve = (sideX: number) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideX * 0.20, 0.58, 0.02),
      new THREE.Vector3(sideX * 0.76, 0.84, 0.045),
      new THREE.Vector3(sideX * 1.38, 0.78, 0.04),
      new THREE.Vector3(sideX * 1.92, 0.52, 0.02),
    ]);
  const browGeoL = new THREE.TubeGeometry(buildEyeBrowCurve(-1), 20, 0.055, 8, false);
  const browGeoR = new THREE.TubeGeometry(buildEyeBrowCurve(1), 20, 0.055, 8, false);

  const buildEyelidRimCurve = (sideX: number, upper: boolean) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideX * 0.22, 0.11, 0.02),
      new THREE.Vector3(sideX * 0.98, upper ? 0.36 : -0.10, 0.042),
      new THREE.Vector3(sideX * 1.88, 0.11, 0.02),
    ]);
  const upperLidL = new THREE.TubeGeometry(buildEyelidRimCurve(-1, true), 18, 0.036, 7, false);
  const lowerLidL = new THREE.TubeGeometry(buildEyelidRimCurve(-1, false), 18, 0.028, 7, false);
  const upperLidR = new THREE.TubeGeometry(buildEyelidRimCurve(1, true), 18, 0.036, 7, false);
  const lowerLidR = new THREE.TubeGeometry(buildEyelidRimCurve(1, false), 18, 0.028, 7, false);

  // Curly 3D Nepali numeral "१" (Ek) nose relief
  const ekCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -0.38, 0.028),
    new THREE.Vector3(-0.04, -0.24, 0.042),
    new THREE.Vector3(0.16, -0.34, 0.045),
    new THREE.Vector3(0.14, -0.54, 0.042),
    new THREE.Vector3(-0.06, -0.60, 0.04),
    new THREE.Vector3(0.14, -0.78, 0.045),
    new THREE.Vector3(0.02, -1.02, 0.04),
    new THREE.Vector3(-0.22, -1.24, 0.03),
  ]);
  const ekTubeGeo = new THREE.TubeGeometry(ekCurve, 28, 0.064, 8, false);

  const urnaBezelGeo = new THREE.TorusGeometry(0.19, 0.034, 8, 22);
  const urnaGemGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const studGemGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const studBezelGeo = new THREE.TorusGeometry(0.068, 0.018, 6, 12);
  const irisDomeGeo = new THREE.SphereGeometry(0.24, 14, 10);

  for (let dirIdx = 0; dirIdx < 4; dirIdx++) {
    const face = new THREE.Group();
    face.rotation.y = dirIdx * Math.PI * 0.5;
    const fz = halfW + 0.005;

    // 3D Sculpted Eyebrows, Eyelid Bezels & Glossy Iris Reliefs
    for (const geo of [browGeoL, browGeoR, upperLidL, lowerLidL, upperLidR, lowerLidR]) {
      const m = addCleanStaticMesh(face, geo, mats.buddhaPedestalGrooveMat, false, true);
      m.position.set(0, harmikaCenterY, fz);
    }

    // Subtle 3D sapphire eye-iris glints inside each eye
    for (const sx of [-1, 1]) {
      const iris = addCleanStaticMesh(face, irisDomeGeo, mats.harmikaEyesMat, false, false);
      iris.scale.set(1.0, 0.92, 0.14);
      iris.position.set(sx * 1.03, harmikaCenterY + 0.12, fz + 0.006);
    }

    // 3D Jewel-Set Urna (Third Eye)
    const bezel = addCleanStaticMesh(face, urnaBezelGeo, mats.buddhaGoldMat, false, true);
    bezel.scale.set(0.85, 1.12, 1.0);
    bezel.position.set(0, harmikaCenterY + 0.76, fz + 0.02);

    const urnaGem = addCleanStaticMesh(face, urnaGemGeo, mats.coralCabochonMat, false, false);
    urnaGem.scale.set(0.82, 1.08, 0.34);
    urnaGem.position.set(0, harmikaCenterY + 0.76, fz + 0.022);

    // 3D Raised Nepali "१" Ek Emblem
    const ekMesh = addCleanStaticMesh(face, ekTubeGeo, mats.buddhaPedestalGrooveMat, true, true);
    ekMesh.position.set(0, harmikaCenterY, fz + 0.01);

    // Upper crimson-and-jewel frieze studs below Harmika valance (7 per face)
    for (let j = -3; j <= 3; j++) {
      const jx = j * 0.58;
      const jy = harmikaCenterY + 1.38;
      const jBezel = addCleanStaticMesh(face, studBezelGeo, mats.buddhaGoldMat, false, true);
      jBezel.position.set(jx, jy, fz + 0.025);
      const jCab = addCleanStaticMesh(
        face,
        studGemGeo,
        Math.abs(j) % 2 === 0 ? mats.turquoiseCabochonMat : mats.coralCabochonMat,
        false,
        false,
      );
      jCab.scale.set(1, 1, 0.45);
      jCab.position.set(jx, jy, fz + 0.032);
    }

    // 3D Bold Crimson-and-Gold Tibetan Awning Valance Skirt projecting cleanly outside the Harmika crown
    const faceValanceGeo = createPleatedFaceValanceGeo(5.46, 0.62, 16, 0.048, 0.042);
    const faceValance = addCleanStaticMesh(face, faceValanceGeo, mats.harmikaCrimsonValanceMat, true, true);
    faceValance.position.set(0, 21.22, halfW + 0.34);

    // 4 Panchabuddha Torana Crowns seated cleanly on the Bhumi base plinth above the red awning canopy
    const torana = addCleanStaticMesh(
      face,
      createToranaCrownArchGeo(2.65, 1.32, 0.20),
      mats.harmikaGoldMat,
      true,
      true,
    );
    torana.position.set(0, 21.96, halfW - 0.26);
    torana.rotation.x = -0.14;

    // Miniature sculpted Dhyani Buddha medallion seated inside each Harmika Torana crown
    const crownBuddha = buildSculptedDhyaniBuddha(mats, {
      scale: 0.66,
      reliefFlattenZ: 0.65,
      includePrabhamandala: false,
    });
    crownBuddha.position.set(0, 21.98, halfW - 0.10);
    face.add(crownBuddha);

    staticGroup.add(face);
  }

  // Projecting Crimson Tibetan Canopy Roof Block + Golden Upper Rim (y = 21.38 .. 21.94)
  const crimsonAwningCap = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.68, 0.32, 0.08, 0.06),
    mats.harmikaCrimsonValanceMat,
  );
  crimsonAwningCap.position.y = 21.38;

  const cap2 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.42, 0.20, 0.06, 0.05),
    mats.harmikaGoldMat,
  );
  cap2.position.y = 21.68;
}

/**
 * 3. CRAFTED 13-STEP BODHISATTVA SPIRE (BHUMIS) WITH BEVELED TIERS, REPOUSSE PLATES & CORNER FINS
 */
export function buildBoudhanathBhumiSpire(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  // Transition stepped lotus plinth bridging Harmika roof (5.46m) -> Bhumi Step 1 (4.48m)
  const plinthA = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(4.86, 0.22, 0.06, 0.04),
    mats.agedBronzeMat,
  );
  plinthA.position.y = 21.84;

  const stepCount = 13;
  const baseY = 22.02;
  const pitchY = 0.825;

  for (let s = 0; s < stepCount; s++) {
    const t = s / (stepCount - 1);
    const stepW = THREE.MathUtils.lerp(4.46, 1.44, t);
    const sy = baseY + s * pitchY;

    // 1) Dark-gilded recessed waist band creating sharp stepped tier shadows
    const waist = addCleanStaticMesh(
      staticGroup,
      new THREE.BoxGeometry(stepW * 0.89, 0.20, stepW * 0.89),
      mats.buddhaPedestalGrooveMat,
      true,
      true,
    );
    waist.position.y = sy + 0.10;

    // 2) Beveled repoussé copper main Bhumi riser (with rivets & lotus friezes)
    const riser = addCleanStaticMesh(
      staticGroup,
      createBeveledSquareTierGeo(stepW, 0.44, 0.045, 0.045, 2.0),
      mats.repousseSpireGoldMat,
      true,
      true,
    );
    riser.position.y = sy + 0.18;

    // 3) Overhanging crisp cornice eave lip crowning each Bhumi step
    const eave = addCleanStaticMesh(
      staticGroup,
      createBeveledSquareTierGeo(stepW * 1.055, 0.17, 0.04, 0.035, 2.0),
      mats.harmikaGoldMat,
      true,
      true,
    );
    eave.position.y = sy + 0.60;

    // 4) Corner vertical bronze seam ribs & upturned lotus bracket tabs catching night/sun rim light
    const cornerOff = stepW * 0.505;
    const ribGeo = new THREE.BoxGeometry(0.085, 0.52, 0.085);
    const finGeo = new THREE.ConeGeometry(0.075, 0.22, 4);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rib = addCleanStaticMesh(staticGroup, ribGeo, mats.buddhaGoldMat, false, true);
        rib.position.set(sx * cornerOff, sy + 0.42, sz * cornerOff);

        const fin = addCleanStaticMesh(staticGroup, finGeo, mats.buddhaGoldMat, false, true);
        fin.position.set(sx * (stepW * 0.535), sy + 0.78, sz * (stepW * 0.535));
        fin.rotation.set(sz * 0.22, Math.PI * 0.25, -sx * 0.22);
      }
    }
  }
}

/**
 * 4. ORNATE CHHATRA PARASOL CANOPY, CABLE ANCHOR RING, PLEATED VALANCE, KINKINI BELLS & GAJUR FINIAL
 *    (Preserves top pinnacle height >= 38.4m for boudhaSwayambhu.test.ts)
 */
export function buildBoudhanathChhatraAndGajur(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  // 1) Square-to-Circular Lotus Crown above Bhumi 13 (y = 32.68 .. 33.10)
  const spireCap = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(1.62, 0.20, 0.05, 0.04),
    mats.harmikaGoldMat,
  );
  spireCap.position.y = 32.66;

  // 2) Heavy Forged Gilded Prayer-Flag Cable Anchor Ring + 16 Radial Clevis Lugs (y = 32.82, r = 1.05m)
  const anchorRing = addCleanStaticMesh(
    staticGroup,
    new THREE.TorusGeometry(1.02, 0.075, 10, 48),
    mats.agedBronzeMat,
    true,
    true,
  );
  anchorRing.rotation.x = Math.PI * 0.5;
  anchorRing.position.y = 32.82;

  const anchorGoldTrim = addCleanStaticMesh(
    staticGroup,
    new THREE.TorusGeometry(1.06, 0.032, 8, 48),
    mats.buddhaGoldMat,
    false,
    true,
  );
  anchorGoldTrim.rotation.x = Math.PI * 0.5;
  anchorGoldTrim.position.y = 32.84;

  const lugGeo = new THREE.TorusGeometry(0.075, 0.022, 6, 12);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const lug = addCleanStaticMesh(staticGroup, lugGeo, mats.buddhaGoldMat, false, false);
    lug.position.set(Math.cos(a) * 1.08, 32.80, Math.sin(a) * 1.08);
    lug.rotation.y = -a;
  }

  // 3) High-Res Turned Lotus Yasti Column Neck + 4 Curved Parasol Support Brackets (y = 32.78 .. 34.02)
  const neckPts: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.96, 0.0),
    new THREE.Vector2(0.98, 0.14),
    new THREE.Vector2(0.76, 0.28),
    new THREE.Vector2(0.68, 0.45),
    new THREE.Vector2(0.74, 0.72),
    new THREE.Vector2(0.64, 1.02),
    new THREE.Vector2(0.84, 1.24),
    new THREE.Vector2(0.002, 1.24),
  ];
  const neckGeo = weldLatheSeamNormals(new THREE.LatheGeometry(neckPts, 48), 48);
  const neckMesh = addCleanStaticMesh(staticGroup, neckGeo, mats.repousseSpireGoldMat, true, true);
  neckMesh.position.y = 32.78;

  // 4 Carved radial support struts bracing Chhatra umbrella soffit
  for (let b = 0; b < 4; b++) {
    const yaw = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.66, 33.15, 0),
      new THREE.Vector3(1.18, 33.48, 0),
      new THREE.Vector3(1.92, 33.86, 0),
    ]);
    const strutGeo = new THREE.TubeGeometry(strutCurve, 14, 0.058, 8, false);
    const strut = addCleanStaticMesh(staticGroup, strutGeo, mats.buddhaGoldMat, true, true);
    strut.rotation.y = yaw;
  }

  // 4) Ornate Sculpted Chhatra Parasol Canopy & Repoussé Drum (y = 33.85 .. 36.15)
  const canopyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(2.12, 0.02),
    new THREE.Vector2(2.34, 0.10), // Flared parasol eave lip
    new THREE.Vector2(2.26, 0.24),
    new THREE.Vector2(2.08, 0.30),
    new THREE.Vector2(2.08, 0.92), // Repoussé drum band
    new THREE.Vector2(2.18, 1.00), // Upper lotus molding
    new THREE.Vector2(1.96, 1.10),
    new THREE.Vector2(1.48, 1.38), // Bell-curved dome profile
    new THREE.Vector2(0.95, 1.72),
    new THREE.Vector2(0.56, 2.12),
    new THREE.Vector2(0.46, 2.24),
    new THREE.Vector2(0.002, 2.24),
  ];
  const canopyGeo = weldLatheSeamNormals(new THREE.LatheGeometry(canopyPts, 64), 64);
  const canopyMesh = addCleanStaticMesh(staticGroup, canopyGeo, mats.repousseSpireGoldMat, true, true);
  canopyMesh.position.y = 33.88;

  // 16 Radial Repoussé Rib Ridges hugging the Chhatra canopy bell dome
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.10, 34.86, 0),
    new THREE.Vector3(1.62, 35.16, 0),
    new THREE.Vector3(1.02, 35.56, 0),
    new THREE.Vector3(0.56, 36.02, 0),
  ]);
  const canopyRibGeo = new THREE.TubeGeometry(ribCurve, 16, 0.036, 7, false);
  for (let r = 0; r < 16; r++) {
    const rib = addCleanStaticMesh(staticGroup, canopyRibGeo, mats.buddhaGoldMat, false, true);
    rib.rotation.y = (r / 16) * Math.PI * 2;
  }

  // Turquoise & coral jeweled cornice collar circling Chhatra canopy drum
  const jewelGeo = new THREE.SphereGeometry(0.068, 8, 6);
  for (let j = 0; j < 24; j++) {
    const a = (j / 24) * Math.PI * 2;
    const cab = addCleanStaticMesh(
      staticGroup,
      jewelGeo,
      j % 2 === 0 ? mats.turquoiseCabochonMat : mats.coralCabochonMat,
      false,
      false,
    );
    cab.scale.set(1, 1, 0.5);
    cab.position.set(Math.sin(a) * 2.12, 34.42, Math.cos(a) * 2.12);
    cab.rotation.y = a;
  }

  // 5) Bold Crimson-and-Gold Upper Drum Wrap + 5-Color Pleated Silk Brocade Skirt + 24 Hanging Kinkini Bells
  const crimsonWrapGeo = createPleatedCircularValanceGeo(2.14, 2.20, 0.56, 72, 24, 0.032, 0.025);
  const crimsonWrap = addCleanStaticMesh(
    staticGroup,
    crimsonWrapGeo,
    mats.harmikaCrimsonValanceMat,
    true,
    true,
  );
  crimsonWrap.position.y = 34.48;

  const canopyValanceGeo = createPleatedCircularValanceGeo(2.18, 2.30, 0.84, 96, 32, 0.055, 0.062);
  const canopyValance = addCleanStaticMesh(
    staticGroup,
    canopyValanceGeo,
    mats.valanceBrocadeMat,
    true,
    true,
  );
  canopyValance.position.y = 33.76;

  const bellGeo = createKinkiniBellGeo(1.15);
  const clapperGeo = new THREE.SphereGeometry(0.028, 7, 6);
  for (let b = 0; b < 24; b++) {
    const a = (b / 24) * Math.PI * 2;
    const bx = Math.cos(a) * 2.22;
    const bz = Math.sin(a) * 2.22;
    const bell = addCleanStaticMesh(staticGroup, bellGeo, mats.agedBronzeMat, false, true);
    bell.position.set(bx, 33.14, bz);
    const clapper = addCleanStaticMesh(staticGroup, clapperGeo, mats.buddhaGoldMat, false, false);
    clapper.position.set(bx, 33.13, bz);
  }

  // 6) Sacred Multi-Tier Kalash + Ringed Spire + Iconic Open 4-Ribbed Brass Gajur Canopy + Sun/Moon Finial (y = 36.10 .. 38.52)
  const gajurPts: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.62, 0.08),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.58, 0.42),
    new THREE.Vector2(0.38, 0.64),
    new THREE.Vector2(0.24, 0.76),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.21, 0.94),
  ];
  for (let k = 0; k < 5; k++) {
    const f = k / 5;
    const y0 = 0.96 + f * 0.75;
    const y1 = 0.96 + (f + 0.55 / 5) * 0.75;
    const rO = THREE.MathUtils.lerp(0.24, 0.11, f);
    gajurPts.push(new THREE.Vector2(rO, y0), new THREE.Vector2(rO * 0.74, y1));
  }
  gajurPts.push(
    new THREE.Vector2(0.18, 1.76),
    new THREE.Vector2(0.06, 1.88),
    new THREE.Vector2(0.14, 2.08),
    new THREE.Vector2(0.05, 2.28),
    new THREE.Vector2(0.002, 2.42), // Pinnacle needle at y = 38.52m
  );
  const gajurGeo = weldLatheSeamNormals(new THREE.LatheGeometry(gajurPts, 40), 40);
  const gajurMesh = addCleanStaticMesh(staticGroup, gajurGeo, mats.buddhaGoldMat, true, true);
  gajurMesh.position.y = 36.10;

  // Open 4-ribbed gilded filigree cone frame crowning the Chhatra umbrella bell (signature silhouette in real Boudhanath)
  const canopyFrameCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.68, 36.12, 0),
    new THREE.Vector3(0.54, 36.74, 0),
    new THREE.Vector3(0.32, 37.48, 0),
    new THREE.Vector3(0.08, 38.24, 0),
  ]);
  const canopyFrameGeo = new THREE.TubeGeometry(canopyFrameCurve, 18, 0.042, 7, false);
  for (let f = 0; f < 4; f++) {
    const strut = addCleanStaticMesh(staticGroup, canopyFrameGeo, mats.buddhaGoldMat, true, true);
    strut.rotation.y = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
  }
  for (const [ry, rad] of [
    [36.74, 0.54],
    [37.48, 0.32],
    [38.12, 0.11],
  ]) {
    const hoop = addCleanStaticMesh(
      staticGroup,
      new THREE.TorusGeometry(rad, 0.032, 7, 24),
      mats.harmikaGoldMat,
      false,
      true,
    );
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = ry;
  }

  // Crescent Moon & Solar Disc Emblem flanking top Gajur
  const crescent = addCleanStaticMesh(
    staticGroup,
    new THREE.TorusGeometry(0.20, 0.032, 8, 18, Math.PI * 1.15),
    mats.buddhaGoldMat,
    false,
    true,
  );
  crescent.position.y = 37.98;
  crescent.rotation.z = -Math.PI * 0.075;

  const sunDisc = addCleanStaticMesh(
    staticGroup,
    new THREE.SphereGeometry(0.14, 14, 12),
    mats.buddhaGoldMat,
    false,
    true,
  );
  sunDisc.scale.set(1.0, 1.0, 0.45);
  sunDisc.position.y = 38.12;
}

/**
 * 5. ORNATE HERITAGE PERIMETER PRAYER-FLAG MASTS (16 Poles at r = 30.8m)
 */
export function buildBoudhanathPerimeterMast(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
  mx: number,
  mz: number,
  plazaY: number,
  topY: number,
): void {
  const mastGroup = new THREE.Group();
  mastGroup.position.set(mx, plazaY, mz);
  const height = topY - plazaY;

  // Carved octagonal stone pedestal plinth
  const plinthPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.27, 0.14),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.14, 0.42),
    new THREE.Vector2(0.002, 0.42),
  ];
  addCleanStaticMesh(
    mastGroup,
    new THREE.LatheGeometry(plinthPts, 8),
    mats.graniteCurbMat,
    true,
    true,
    true,
  );

  // Tapered vermilion timber pole
  const pole = addCleanStaticMesh(
    mastGroup,
    new THREE.CylinderGeometry(0.078, 0.118, height, 14),
    mats.tibetanVermilionWoodMat,
    true,
    true,
    true,
  );
  pole.position.y = height * 0.5;

  // Brass ferrule reinforcement bands & Khata ceremonial cloth collar
  for (const frac of [0.12, 0.48, 0.88, 0.96]) {
    const rAt = THREE.MathUtils.lerp(0.118, 0.078, frac) + 0.01;
    const ferrule = addCleanStaticMesh(
      mastGroup,
      new THREE.TorusGeometry(rAt, 0.015, 8, 16),
      mats.buddhaGoldMat,
      false,
      false,
      true,
    );
    ferrule.rotation.x = Math.PI * 0.5;
    ferrule.position.y = height * frac;
  }

  // Tied ceremonial white Khata silk scarf collar near pulley ring
  const khataCollar = addCleanStaticMesh(
    mastGroup,
    new THREE.TorusGeometry(0.105, 0.024, 6, 14),
    mats.snowLionMarbleMat,
    false,
    false,
    true,
  );
  khataCollar.rotation.set(Math.PI * 0.46, 0.2, 0.12);
  khataCollar.position.y = height * 0.91;

  // Vertical 5-Color Lungta Silk Streamer Banner fluttering down along the perimeter pole
  const bannerGeo = new THREE.PlaneGeometry(0.22, Math.min(2.4, height * 0.45), 3, 14);
  const bPos = bannerGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const vNorm = 0.5 - y / Math.min(2.4, height * 0.45);
    bPos.setZ(i, Math.sin(vNorm * Math.PI * 3.0) * 0.065 * vNorm + (x / 0.22) * 0.02);
  }
  bannerGeo.computeVertexNormals();
  const streamer = addCleanStaticMesh(mastGroup, bannerGeo, mats.valanceBrocadeMat, false, false, true);
  const radialAng = Math.atan2(mx, mz);
  streamer.rotation.y = radialAng + Math.PI * 0.35;
  streamer.position.set(
    Math.sin(radialAng + Math.PI * 0.35) * 0.13,
    height * 0.64,
    Math.cos(radialAng + Math.PI * 0.35) * 0.13,
  );

  // Turned Kalash-Gajur golden finial crowning mast
  const mastGajurPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.165, 0.08),
    new THREE.Vector2(0.095, 0.16),
    new THREE.Vector2(0.125, 0.24),
    new THREE.Vector2(0.055, 0.34),
    new THREE.Vector2(0.002, 0.44),
  ];
  const finial = addCleanStaticMesh(
    mastGroup,
    weldLatheSeamNormals(new THREE.LatheGeometry(mastGajurPts, 18), 18),
    mats.buddhaGoldMat,
    true,
    true,
    true,
  );
  finial.position.y = height;

  staticGroup.add(mastGroup);
}

/**
 * 6. MANDALA TIER CARVED PLINTH SKIRTS, UPPER CORNICES & SCULPTED 108 DHYANI BUDDHA NICHE GEOMETRIES
 */
export function addMandalaTierMoldings(
  group: THREE.Group,
  shape: THREE.Shape,
  yBottom: number,
  yTop: number,
  mats: StupaPbrMaterials,
): void {
  const applyPerimeterUv = (geo: THREE.BufferGeometry, tileM = 2.4, hScale = 0.35) => {
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    if (pos && uv) {
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + pos.getZ(i)) / tileM, pos.getY(i) / hScale);
      }
      uv.needsUpdate = true;
    }
    geo.computeVertexNormals();
  };

  // 1. Chamfered granite water-table foot skirt seated solidly into slab below (yBottom - 0.02 .. yBottom + 0.17)
  const baseSkirtGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.12,
    bevelSegments: 1,
  });
  baseSkirtGeo.rotateX(-Math.PI * 0.5);
  applyPerimeterUv(baseSkirtGeo, 2.5, 0.25);
  const baseSkirt = addCleanStaticMesh(group, baseSkirtGeo, mats.graniteCurbMat, false, true, true);
  baseSkirt.position.y = yBottom;

  // Strictly disjoint, monotonically corbeled upper molding courses (zero bevel intersections or Z-fighting!)
  // 2. Dachi brick-red terracotta stringcourse frieze (yTop - 0.285 .. yTop - 0.215, +0.028m proud)
  const brickCourseGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.070,
    bevelEnabled: true,
    bevelThickness: 0.0,
    bevelSize: 0.028,
    bevelSegments: 1,
  });
  brickCourseGeo.rotateX(-Math.PI * 0.5);
  applyPerimeterUv(brickCourseGeo, 1.8, 0.22);
  const brickCourse = addCleanStaticMesh(group, brickCourseGeo, mats.dachiBrickMat, false, true, true);
  brickCourse.position.y = yTop - 0.285;

  // 3. Whitewashed lime-stucco corbel cornice strictly above brickCourse (yTop - 0.212 .. yTop - 0.076, +0.056m proud)
  const corniceGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.136,
    bevelEnabled: true,
    bevelThickness: 0.0,
    bevelSize: 0.056,
    bevelSegments: 1,
  });
  corniceGeo.rotateX(-Math.PI * 0.5);
  applyPerimeterUv(corniceGeo, 2.4, 0.25);
  const cornice = addCleanStaticMesh(group, corniceGeo, mats.whiteStuccoMat, false, true, true);
  cornice.position.y = yTop - 0.212;

  // 4. Dressed sandstone drip-edge cap strictly above cornice (yTop - 0.073 .. yTop - 0.003, +0.084m proud)
  const sandstoneLipGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.070,
    bevelEnabled: true,
    bevelThickness: 0.0,
    bevelSize: 0.084,
    bevelSegments: 1,
  });
  sandstoneLipGeo.rotateX(-Math.PI * 0.5);
  applyPerimeterUv(sandstoneLipGeo, 2.0, 0.18);
  const sandstoneLip = addCleanStaticMesh(group, sandstoneLipGeo, mats.sandstoneCopingMat, false, true, true);
  sandstoneLip.position.y = yTop - 0.073;
}

export function createNicheDhyaniGeometries(): {
  frameGeo: THREE.BufferGeometry;
  recessGeo: THREE.BufferGeometry;
  archGeo: THREE.BufferGeometry;
  lotusPadGeo: THREE.BufferGeometry;
  bodyGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
} {
  // Stepped sandstone frame
  const frameGeo = new THREE.BoxGeometry(0.76, 0.96, 0.16);
  // Recessed cinnabar shrine backing
  const recessGeo = new THREE.BoxGeometry(0.54, 0.72, 0.06);
  // Pointed Chaitya Torana arch crowning each niche
  const archGeo = createToranaCrownArchGeo(0.78, 0.34, 0.11);

  // Carved double-lotus pedestal cushion
  const lotusPadGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.26, 0.045),
        new THREE.Vector2(0.18, 0.085),
        new THREE.Vector2(0.24, 0.125),
        new THREE.Vector2(0.21, 0.145),
        new THREE.Vector2(0.002, 0.145),
      ],
      12,
    ),
    12,
  );

  // Sculpted seated Padmasana Buddha profile (crossed knees -> waist -> broad robe shoulders -> neck)
  const bodyGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.23, 0.0),
        new THREE.Vector2(0.25, 0.06),
        new THREE.Vector2(0.17, 0.14),
        new THREE.Vector2(0.12, 0.22),
        new THREE.Vector2(0.16, 0.34),
        new THREE.Vector2(0.14, 0.43),
        new THREE.Vector2(0.06, 0.47),
        new THREE.Vector2(0.002, 0.47),
      ],
      12,
    ),
    12,
  );
  bodyGeo.scale(1.08, 1.0, 0.72);

  // Buddha head with traditional Ushnisha crown knot
  const headGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.065, 0.02),
        new THREE.Vector2(0.095, 0.08),
        new THREE.Vector2(0.092, 0.15),
        new THREE.Vector2(0.055, 0.19),
        new THREE.Vector2(0.042, 0.22),
        new THREE.Vector2(0.024, 0.245),
        new THREE.Vector2(0.002, 0.255),
      ],
      10,
    ),
    10,
  );

  return { frameGeo, recessGeo, archGeo, lotusPadGeo, bodyGeo, headGeo };
}

