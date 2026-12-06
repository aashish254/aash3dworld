import * as THREE from 'three';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import {
  createCornerKinkiniBellGeo,
  createPillarKalashGajurGeo,
  createUvScaledBox,
} from './pashupatinathFenceCraft';
import { createNewariFlameGeo, createSculptedLotusPetalGeo } from './pashupatinathWestGate';
import { createRectangularConcavePagodaRoofGeo } from './pumdikotGateCraft';
import { StupaPbrMaterials } from './stupaTextures';

interface BoudhaGateSharedCache {
  lionTorsoGeo: THREE.BufferGeometry;
  lionForelegGeo: THREE.BufferGeometry;
  lionSpiralCurlGeo: THREE.BufferGeometry;
  lionPawClawGeo: THREE.BufferGeometry;
  lionTailGeo: THREE.BufferGeometry;
  deerBodyGeo: THREE.BufferGeometry;
  deerNeckGeo: THREE.BufferGeometry;
  petalGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
  gajurBaseGeo: THREE.BufferGeometry;
  kinkiniBellGeo: THREE.BufferGeometry;
  lotusDropGeo: THREE.BufferGeometry;
  lanternHoodGeo: THREE.BufferGeometry;
  lanternGlassGeo: THREE.BufferGeometry;
  lanternUrnGeo: THREE.BufferGeometry;
  lanternLinkGeo: THREE.BufferGeometry;
  chaityaDomeGeo: THREE.BufferGeometry;
}

let cachedBoudhaGateGeos: BoudhaGateSharedCache | null = null;

function getBoudhaGateSharedCache(): BoudhaGateSharedCache {
  if (cachedBoudhaGateGeos) return cachedBoudhaGateGeos;

  const lionTorsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.27, 0.04),
    new THREE.Vector2(0.29, 0.16),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.20, 0.46),
    new THREE.Vector2(0.26, 0.62),
    new THREE.Vector2(0.23, 0.76),
    new THREE.Vector2(0.13, 0.86),
    new THREE.Vector2(0.01, 0.90),
  ];
  const lionTorsoGeo = weldLatheSeamNormals(new THREE.LatheGeometry(lionTorsoPts, 18), 18);

  // Continuous tapered foreleg geometry eliminating cylindrical elbow seam step
  const lionForelegPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.064, 0.02),
    new THREE.Vector2(0.062, 0.14),
    new THREE.Vector2(0.072, 0.28),
    new THREE.Vector2(0.088, 0.44),
    new THREE.Vector2(0.096, 0.52),
    new THREE.Vector2(0.01, 0.56),
  ];
  const lionForelegGeo = weldLatheSeamNormals(new THREE.LatheGeometry(lionForelegPts, 14), 14);

  const lionSpiralCurlGeo = new THREE.TorusGeometry(0.044, 0.020, 8, 14);
  const lionPawClawGeo = new THREE.SphereGeometry(0.022, 8, 6);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, -0.22),
    new THREE.Vector3(0, 0.24, -0.44),
    new THREE.Vector3(0.05, 0.56, -0.48),
    new THREE.Vector3(0.0, 0.86, -0.34),
    new THREE.Vector3(0.0, 0.98, -0.26),
  ]);
  const lionTailGeo = new THREE.TubeGeometry(tailCurve, 18, 0.036, 8, false);

  // Smooth sculpted reclining Dharma Deer body (closed organic curves, zero cylinder caps!)
  const deerBodyPts = [
    new THREE.Vector2(0.005, -0.24),
    new THREE.Vector2(0.095, -0.19),
    new THREE.Vector2(0.135, -0.06),
    new THREE.Vector2(0.125, 0.09),
    new THREE.Vector2(0.105, 0.21),
    new THREE.Vector2(0.005, 0.25),
  ];
  const deerBodyGeo = weldLatheSeamNormals(new THREE.LatheGeometry(deerBodyPts, 14), 14);
  const deerNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0.0),
    new THREE.Vector3(-0.04, 0.16, 0.0),
    new THREE.Vector3(-0.09, 0.28, 0.0),
  ]);
  const deerNeckGeo = new THREE.TubeGeometry(deerNeckCurve, 10, 0.052, 8, false);

  const petalGeo = createSculptedLotusPetalGeo(0.11, 0.068, 0.022);
  const flameGeo = createNewariFlameGeo(0.15, 0.058, 0.024);
  const gajurBaseGeo = createPillarKalashGajurGeo();
  const kinkiniBellGeo = createCornerKinkiniBellGeo();

  const lotusDropGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.003, 0.0),
        new THREE.Vector2(0.024, 0.025),
        new THREE.Vector2(0.044, 0.064),
        new THREE.Vector2(0.030, 0.095),
        new THREE.Vector2(0.046, 0.115),
        new THREE.Vector2(0.014, 0.13),
      ],
      12,
    ),
    12,
  );

  const lanternHoodGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.02, 0.12),
        new THREE.Vector2(0.08, 0.095),
        new THREE.Vector2(0.18, 0.04),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.22, -0.02),
        new THREE.Vector2(0.14, 0.02),
        new THREE.Vector2(0.02, 0.06),
      ],
      10,
    ),
    10,
  );
  const lanternGlassGeo = new THREE.CylinderGeometry(0.135, 0.105, 0.23, 8);
  const lanternUrnGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.048, 0.015),
        new THREE.Vector2(0.062, 0.055),
        new THREE.Vector2(0.028, 0.095),
        new THREE.Vector2(0.042, 0.115),
        new THREE.Vector2(0.01, 0.13),
      ],
      14,
    ),
    14,
  );
  const lanternLinkGeo = new THREE.TorusGeometry(0.016, 0.0045, 6, 12);
  lanternLinkGeo.scale(0.68, 1.28, 0.68);

  const chaityaDomeGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.36, 0.0),
        new THREE.Vector2(0.38, 0.14),
        new THREE.Vector2(0.36, 0.30),
        new THREE.Vector2(0.25, 0.44),
        new THREE.Vector2(0.0, 0.48),
      ],
      16,
    ),
    16,
  );

  cachedBoudhaGateGeos = {
    lionTorsoGeo,
    lionForelegGeo,
    lionSpiralCurlGeo,
    lionPawClawGeo,
    lionTailGeo,
    deerBodyGeo,
    deerNeckGeo,
    petalGeo,
    flameGeo,
    gajurBaseGeo,
    kinkiniBellGeo,
    lotusDropGeo,
    lanternHoodGeo,
    lanternGlassGeo,
    lanternUrnGeo,
    lanternLinkGeo,
    chaityaDomeGeo,
  };
  return cachedBoudhaGateGeos;
}

/**
 * Builds an ornate multi-tier Tibetan Kalash Gajur finial with lotus cushion, ribbed Kalash urn,
 * Harmika collar, and flame spire.
 */
export function buildTibetanGoldenGajur(
  height: number,
  radius: number,
  goldMat: THREE.Material,
  darkBronzeMat: THREE.Material,
  turquoiseMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.4, 0.11 * height, radius * 2.4),
    darkBronzeMat,
  );
  base.position.y = 0.055 * height;
  base.castShadow = true;

  const pts = [
    new THREE.Vector2(0.01, 0.10 * height),
    new THREE.Vector2(radius * 1.18, 0.12 * height),
    new THREE.Vector2(radius * 1.38, 0.20 * height),
    new THREE.Vector2(radius * 0.80, 0.27 * height),
    new THREE.Vector2(radius * 1.08, 0.38 * height),
    new THREE.Vector2(radius * 0.96, 0.48 * height),
    new THREE.Vector2(radius * 0.44, 0.57 * height),
    new THREE.Vector2(radius * 0.72, 0.66 * height),
    new THREE.Vector2(radius * 0.56, 0.75 * height),
    new THREE.Vector2(radius * 0.22, 0.84 * height),
    new THREE.Vector2(radius * 0.30, 0.89 * height),
    new THREE.Vector2(radius * 0.08, 0.96 * height),
    new THREE.Vector2(0.005, height),
  ];
  const latheGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 16), 16);
  const spire = new THREE.Mesh(latheGeo, goldMat);
  spire.castShadow = true;
  g.add(base, spire);

  if (turquoiseMat) {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const cab = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.16, 8, 6), turquoiseMat);
      cab.position.set(
        Math.cos(ang) * radius * 1.05,
        0.42 * height,
        Math.sin(ang) * radius * 1.05,
      );
      g.add(cab);
    }
  }
  return g;
}

/**
 * Builds an anatomical sculpted Tibetan Snow Lion (Senge) seated on a 3-tier carved stone & lotus
 * pedestal with turquoise-and-gold spiral mane curls, roaring jaws, gilded crown, and flame tail.
 */
export function buildSculptedTibetanSnowLion(
  mats: StupaPbrMaterials,
  options: { scale?: number; compactPedestal?: boolean } = {},
): THREE.Group {
  const { scale = 1.0, compactPedestal = false } = options;
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();

  const bodyMat = mats.snowLionMarbleMat;
  const goldMat = mats.gildedCopperMat;
  const bronzeMat = mats.agedBronzeMat;
  const turqMat = mats.turquoiseCabochonMat;
  const coralMat = mats.coralCabochonMat;
  const stoneMat = mats.graniteCurbMat;
  const basaltMat = mats.carvedBasaltMat;

  // 1. Multi-tier Carved Basalt & Granite Lotus Pedestal (sandstone/basalt crown + 3D lotus petals)
  const pedH = compactPedestal ? 0.52 : 0.68;
  const pFoot = new THREE.Mesh(
    createUvScaledBox(1.18, 0.16, 1.32, 0.8, 0.3),
    basaltMat,
  );
  pFoot.position.y = 0.08;
  pFoot.castShadow = true;
  pFoot.receiveShadow = true;

  const pWaist = new THREE.Mesh(
    createUvScaledBox(0.98, pedH - 0.28, 1.12, 0.8, 0.4),
    stoneMat,
  );
  pWaist.position.y = 0.16 + (pedH - 0.28) * 0.5;
  pWaist.castShadow = true;
  pWaist.receiveShadow = true;

  const pCap = new THREE.Mesh(
    createUvScaledBox(1.14, 0.11, 1.28, 0.8, 0.25),
    basaltMat,
  );
  pCap.position.y = pedH - 0.055;
  pCap.castShadow = true;
  pCap.receiveShadow = true;

  const pTrim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.035, 1.20), goldMat);
  pTrim.position.y = pedH - 0.125;
  root.add(pFoot, pWaist, pCap, pTrim);

  // Sculpted 3D golden lotus petals around upper pedestal rim
  for (const zDir of [-1, 1]) {
    for (let px = -3; px <= 3; px++) {
      const petal = new THREE.Mesh(g.petalGeo, goldMat);
      petal.scale.setScalar(0.85);
      petal.position.set(px * 0.14, pedH - 0.12, zDir * 0.57);
      petal.rotation.x = zDir * 0.35;
      if (zDir < 0) petal.rotation.y = Math.PI;
      root.add(petal);
    }
  }

  // Turquoise lotus bosses on front & sides of pedestal
  const frontBoss = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 14), goldMat);
  frontBoss.position.set(0, 0.16 + (pedH - 0.28) * 0.5, 0.57);
  const frontGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), turqMat);
  frontGem.scale.set(1, 1, 0.5);
  frontGem.position.set(0, 0.16 + (pedH - 0.28) * 0.5, 0.58);
  root.add(frontBoss, frontGem);

  // 2. Sculpted Tibetan Snow Lion Anatomy (seated upright facing +Z)
  const baseY = pedH;
  const torso = new THREE.Mesh(g.lionTorsoGeo, bodyMat);
  torso.rotation.x = 0.26;
  torso.position.set(0, baseY + 0.01, -0.10);
  torso.castShadow = true;
  root.add(torso);

  // Folded muscular hind thighs & clawed rear paws
  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), bodyMat);
    thigh.scale.set(0.76, 1.15, 1.32);
    thigh.position.set(sx * 0.21, baseY + 0.20, -0.06);
    thigh.rotation.x = 0.34;
    thigh.castShadow = true;

    const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bodyMat);
    hindPaw.scale.set(0.82, 0.46, 1.32);
    hindPaw.position.set(sx * 0.22, baseY + 0.04, 0.06);
    root.add(thigh, hindPaw);
  }

  // Seamless sculpted Lathe forelegs with shoulders, gilded anklets & 4-clawed front paws
  for (const sx of [-1, 1]) {
    const xPos = sx * 0.185;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.112, 10, 10), bodyMat);
    shoulder.scale.set(0.86, 1.12, 1.0);
    shoulder.position.set(xPos, baseY + 0.53, 0.18);

    const legShaft = new THREE.Mesh(g.lionForelegGeo, bodyMat);
    legShaft.position.set(xPos, baseY + 0.04, 0.24);
    legShaft.rotation.x = -0.08;
    legShaft.castShadow = true;

    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 14), goldMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(xPos, baseY + 0.09, 0.24);

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), bodyMat);
    pawPad.scale.set(0.92, 0.42, 1.05);
    pawPad.position.set(xPos, baseY + 0.032, 0.28);

    root.add(shoulder, legShaft, anklet, pawPad);

    for (let t = -1.5; t <= 1.5; t += 1) {
      const toe = new THREE.Mesh(g.lionPawClawGeo, goldMat);
      toe.scale.set(0.85, 0.72, 1.35);
      toe.position.set(xPos + t * 0.030, baseY + 0.028, 0.365);
      root.add(toe);
    }
  }

  // Layered spiral turquoise chest & shoulder mane curls + gilded bell necklace
  for (let row = 0; row < 3; row++) {
    const ry = baseY + 0.38 + row * 0.13;
    const rz = 0.19 - row * 0.015;
    const count = 4 - (row % 2);
    for (let k = 0; k < count; k++) {
      const cx = (k - (count - 1) * 0.5) * 0.105;
      const curl = new THREE.Mesh(g.lionSpiralCurlGeo, turqMat);
      curl.position.set(cx, ry, rz);
      curl.rotation.y = cx * 1.35;
      const curlCore = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), goldMat);
      curlCore.position.set(cx, ry, rz + 0.008);
      root.add(curl, curlCore);
    }
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.026, 8, 18), coralMat);
  collar.rotation.x = Math.PI * 0.42;
  collar.position.set(0, baseY + 0.67, 0.15);
  const bellPendant = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), goldMat);
  bellPendant.position.set(0, baseY + 0.63, 0.32);
  root.add(collar, bellPendant);

  // 3. Roaring Sculpted Lion Head, Snout, Turquoise Mane Halo, Urna & Crown Crest
  const headCenterY = baseY + 0.94;
  const headZ = 0.16;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), bodyMat);
  cranium.scale.set(1.06, 0.96, 1.02);
  cranium.position.set(0, headCenterY, headZ);
  cranium.castShadow = true;

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), bodyMat);
  snout.scale.set(1.18, 0.78, 1.05);
  snout.position.set(0, headCenterY - 0.05, headZ + 0.17);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), bodyMat);
  lowerJaw.scale.set(1.02, 0.55, 1.15);
  lowerJaw.position.set(0, headCenterY - 0.145, headZ + 0.16);

  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), bronzeMat);
  mouth.scale.set(1.12, 0.48, 0.65);
  mouth.position.set(0, headCenterY - 0.095, headZ + 0.185);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), coralMat);
  tongue.scale.set(0.95, 0.45, 1.18);
  tongue.position.set(0, headCenterY - 0.11, headZ + 0.215);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), bronzeMat);
  nose.scale.set(1.3, 0.85, 0.75);
  nose.position.set(0, headCenterY - 0.005, headZ + 0.275);

  const urna = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), turqMat);
  urna.position.set(0, headCenterY + 0.095, headZ + 0.21);

  const crown = new THREE.Mesh(g.flameGeo, goldMat);
  crown.scale.set(1.35, 1.45, 1.25);
  crown.position.set(0, headCenterY + 0.20, headZ + 0.04);

  root.add(cranium, snout, lowerJaw, mouth, tongue, nose, urna, crown);

  for (const sx of [-1, 1]) {
    // Eyes & heavy gilded brows
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), goldMat);
    eye.position.set(sx * 0.088, headCenterY + 0.045, headZ + 0.195);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), basaltMat);
    pupil.position.set(sx * 0.092, headCenterY + 0.045, headZ + 0.222);
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 6, 10, Math.PI), turqMat);
    brow.position.set(sx * 0.092, headCenterY + 0.068, headZ + 0.19);
    brow.rotation.z = -sx * 0.25;

    // Fangs
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.052, 6), bodyMat);
    fang.rotation.x = Math.PI;
    fang.position.set(sx * 0.058, headCenterY - 0.085, headZ + 0.235);

    // Flared scroll ears
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.13, 6), turqMat);
    ear.position.set(sx * 0.185, headCenterY + 0.145, headZ + 0.02);
    ear.rotation.z = -sx * 0.62;
    root.add(eye, pupil, brow, fang, ear);
  }

  // Sculpted mane ruff curls wrapping radially around neck/cranium sides (hugging head, never floating edge-on!)
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.12 + (i / 8) * Math.PI * 1.24;
    const cx = Math.cos(a) * 0.215;
    const cy = headCenterY + Math.sin(a) * 0.195;
    const curl = new THREE.Mesh(g.lionSpiralCurlGeo, i % 2 === 0 ? turqMat : goldMat);
    curl.scale.setScalar(0.92);
    curl.position.set(cx, cy, headZ - 0.02);
    curl.lookAt(cx * 2.2, cy + 0.04, headZ + 0.25);
    const curlGem = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), i % 2 === 0 ? goldMat : turqMat);
    curlGem.position.set(cx, cy, headZ - 0.01);
    root.add(curl, curlGem);
  }

  // Sweeping S-curved tail & gilded/turquoise flame tuft
  const tail = new THREE.Mesh(g.lionTailGeo, bodyMat);
  tail.position.y = baseY;
  tail.castShadow = true;
  const tailTuft = new THREE.Mesh(g.flameGeo, turqMat);
  tailTuft.scale.set(1.25, 1.35, 1.25);
  tailTuft.position.set(0, baseY + 0.99, -0.25);
  tailTuft.rotation.x = 0.25;
  root.add(tail, tailTuft);

  root.scale.setScalar(scale);
  return root;
}

/**
 * Builds an ornate hanging brass Sukunda/Chhatri temple oil lantern suspended from the gate soffit.
 */
function buildGateHangingLantern(dropLen: number, mats: StupaPbrMaterials): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  const bronze = mats.agedBronzeMat;
  const gold = mats.gildedCopperMat;

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 14), bronze);
  hook.position.y = -0.015;
  root.add(hook);

  const linkCount = Math.max(4, Math.round(dropLen / 0.042));
  const step = dropLen / linkCount;
  for (let i = 0; i < linkCount; i++) {
    const link = new THREE.Mesh(g.lanternLinkGeo, i % 2 === 0 ? bronze : gold);
    link.position.y = -0.02 - (i + 0.5) * step;
    if (i % 2 === 1) link.rotation.y = Math.PI * 0.5;
    root.add(link);
  }

  const body = new THREE.Group();
  body.position.y = -dropLen - 0.14;
  const urn = new THREE.Mesh(g.lanternUrnGeo, gold);
  urn.position.y = 0.10;
  const hood = new THREE.Mesh(g.lanternHoodGeo, bronze);
  const glass = new THREE.Mesh(g.lanternGlassGeo, mats.amberLanternGlassMat);
  glass.position.y = -0.115;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), mats.butterFlameMat);
  flame.scale.set(0.85, 1.55, 0.85);
  flame.position.y = -0.13;
  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 6, 16), gold);
  lowerRing.rotation.x = Math.PI * 0.5;
  lowerRing.position.y = -0.228;
  const drop = new THREE.Mesh(g.lotusDropGeo, gold);
  drop.rotation.x = Math.PI;
  drop.position.y = -0.23;

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 6), bronze);
    strut.position.set(Math.cos(a) * 0.13, -0.115, Math.sin(a) * 0.13);
    const kBell = new THREE.Mesh(g.kinkiniBellGeo, gold);
    kBell.scale.setScalar(0.65);
    kBell.position.set(Math.cos(a) * 0.22, -0.03, Math.sin(a) * 0.22);
    body.add(strut, kBell);
  }

  body.add(urn, hood, glass, flame, lowerRing, drop);
  root.add(body);
  return root;
}

/**
 * Builds a carved diagonal Newari-Tibetan Tundal roof strut with stepped lotus bracket base,
 * carved vermilion-and-gold torso relief, and upper Makara-scroll eave support.
 */
function buildTibetanTundalStrut(
  len: number,
  mats: StupaPbrMaterials,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const strut = new THREE.Group();

  const beam = new THREE.Mesh(
    createUvScaledBox(0.15, len, 0.18, 0.5, 0.8),
    mats.carvedTeakWoodMat,
  );
  beam.position.y = len * 0.5;
  beam.castShadow = true;

  const frontTrim = new THREE.Mesh(
    createUvScaledBox(0.11, len * 0.72, 0.06, 0.4, 0.6),
    mats.tibetanVermilionWoodMat,
  );
  frontTrim.position.set(0, len * 0.50, 0.095);

  const lowerLotus = new THREE.Mesh(g.lotusDropGeo, mats.gildedCopperMat);
  lowerLotus.scale.set(1.6, 1.4, 1.6);
  lowerLotus.position.set(0, 0.02, 0.04);

  const midSculpt = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mats.gildedCopperMat);
  midSculpt.scale.set(0.85, 1.65, 0.75);
  midSculpt.position.set(0, len * 0.52, 0.135);

  const crownHead = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.turquoiseCabochonMat);
  crownHead.position.set(0, len * 0.66, 0.145);

  const upperCorbel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.26), mats.gildedCopperMat);
  upperCorbel.position.set(0, len - 0.06, 0.02);

  strut.add(beam, frontTrim, lowerLotus, midSculpt, crownHead, upperCorbel);
  return strut;
}

/**
 * Builds a projecting sculpted Newari-Tibetan Gilded Torana Tympanum + Kirtimukha crest +
 * Makara-scroll horseshoe arch + central Dhyani Buddha relief on a carved lotus throne.
 */
function buildTibetanToranaPediment(
  scale: number,
  mats: StupaPbrMaterials,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const torana = new THREE.Group();
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const teak = mats.carvedTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  // 1. Carved horizontal Torana sill beam with turned lotus-bud drops
  const sill = new THREE.Mesh(createUvScaledBox(3.45, 0.16, 0.28, 1.0, 0.4), teak);
  sill.position.set(0, 0.08, 0);
  const sillGold = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.075, 0.30), gold);
  sillGold.position.set(0, 0.12, 0.01);
  torana.add(sill, sillGold);

  // 2. Sculpted semi-elliptical back tympanum panel + sloped Gable Dormer Bonnet tying into roof
  const archRx = 1.48;
  const archRy = 1.06;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-archRx, 0);
  for (let i = 0; i <= 28; i++) {
    const theta = Math.PI - (i / 28) * Math.PI;
    tympShape.lineTo(Math.cos(theta) * archRx, Math.sin(theta) * archRy);
  }
  tympShape.closePath();
  const tympGeo = new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  tympGeo.translate(0, 0, -0.06);
  tympGeo.computeVertexNormals();
  const tympanumBack = new THREE.Mesh(tympGeo, vermilion);
  tympanumBack.position.set(0, 0.15, -0.02);
  tympanumBack.castShadow = true;

  // Pitched concave Jhingati Gable Dormer Bonnet & brace strictly behind tympanumBack (z <= -0.05 -> zero front poke!)
  const dormerShape = new THREE.Shape();
  dormerShape.moveTo(-1.66, 0.14);
  dormerShape.quadraticCurveTo(-0.72, 0.68, 0.0, 1.38);
  dormerShape.quadraticCurveTo(0.72, 0.68, 1.66, 0.14);
  dormerShape.lineTo(1.56, 0.02);
  dormerShape.quadraticCurveTo(0.68, 0.56, 0.0, 1.24);
  dormerShape.quadraticCurveTo(-0.68, 0.56, -1.56, 0.02);
  dormerShape.closePath();
  const dormerGeo = new THREE.ExtrudeGeometry(dormerShape, {
    depth: 1.88,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  dormerGeo.translate(0, 0, -1.94);
  dormerGeo.computeVertexNormals();
  const dormerRoof = new THREE.Mesh(dormerGeo, mats.jhingatiRoofMat);
  dormerRoof.castShadow = true;

  const dormerRidgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 1.88), gold);
  dormerRidgeBar.position.set(0, 1.40, -1.00);

  const tympanumBrace = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.78, 1.48), teak);
  tympanumBrace.position.set(0, 0.44, -0.82);
  torana.add(tympanumBack, dormerRoof, dormerRidgeBar, tympanumBrace);

  // 3. Stepped gilded horseshoe Torana arch rim + beaded turquoise & coral cabochons
  const outerCurvePts: THREE.Vector3[] = [];
  const innerCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI;
    outerCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx + 0.06), 0.15 + Math.sin(a) * (archRy + 0.06), 0.06));
    innerCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx - 0.18), 0.15 + Math.sin(a) * (archRy - 0.16), 0.07));
  }
  const outerRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerCurvePts), 32, 0.085, 8, false),
    gold,
  );
  const innerRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerCurvePts), 28, 0.052, 8, false),
    bronze,
  );
  torana.add(outerRim, innerRim);

  // Radial embossed flame plumes + turquoise/coral jewel cabochons along Torana arch
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const fx = Math.cos(a) * (archRx + 0.13);
    const fy = 0.15 + Math.sin(a) * (archRy + 0.13);
    const flame = new THREE.Mesh(g.flameGeo, i % 2 === 0 ? brightGold : gold);
    flame.scale.set(0.95, 1.05, 0.95);
    flame.position.set(fx, fy, 0.05);
    flame.rotation.z = a - Math.PI * 0.5;
    torana.add(flame);

    if (i > 0 && i < 10) {
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 8, 8),
        i % 2 === 1 ? turq : coral,
      );
      gem.scale.set(1, 1, 0.6);
      gem.position.set(
        Math.cos(a) * (archRx - 0.04),
        0.15 + Math.sin(a) * (archRy - 0.04),
        0.13,
      );
      torana.add(gem);
    }
  }

  // Makara scroll end brackets flanking left & right base of Torana
  for (const sx of [-1, 1]) {
    const makara = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.048, 8, 16, Math.PI * 1.4), gold);
    makara.position.set(sx * (archRx + 0.10), 0.22, 0.06);
    makara.rotation.z = sx * 0.8;
    const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), turq);
    jewel.position.set(sx * (archRx + 0.12), 0.22, 0.11);
    torana.add(makara, jewel);
  }

  // 4. Central Dhyani Buddha Relief Seated on Double-Lotus Throne inside Prabhamandala Halo
  const haloDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), bronze);
  haloDisc.rotation.x = Math.PI * 0.5;
  haloDisc.position.set(0, 0.62, 0.06);
  const haloRim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.028, 8, 24), brightGold);
  haloRim.position.set(0, 0.62, 0.08);
  const lotusSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.12, 16), coral);
  lotusSeat.position.set(0, 0.22, 0.12);
  const buddhaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 0.32, 12), brightGold);
  buddhaBody.position.set(0, 0.44, 0.12);
  const buddhaHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), brightGold);
  buddhaHead.position.set(0, 0.68, 0.12);
  const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), brightGold);
  ushnisha.position.set(0, 0.80, 0.12);
  torana.add(haloDisc, haloRim, lotusSeat, buddhaBody, buddhaHead, ushnisha);

  // 5. Kirtimukha (Chepu) Guardian Mask & Golden Kalash Crown at Apex
  const chepu = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), brightGold);
  chepu.scale.set(1.25, 0.9, 0.72);
  chepu.position.set(0, 0.15 + archRy + 0.06, 0.11);
  for (const sx of [-1, 1]) {
    const chepuEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), turq);
    chepuEye.position.set(sx * 0.065, 0.15 + archRy + 0.08, 0.19);
    torana.add(chepuEye);
  }
  const topGajur = buildTibetanGoldenGajur(0.58, 0.12, brightGold, bronze, turq);
  topGajur.position.set(0, 0.15 + archRy + 0.16, 0.05);
  torana.add(chepu, topGajur);

  torana.scale.setScalar(scale);
  return torana;
}

/**
 * Builds the iconic Tibetan Golden Dharmachakra (Wheel of Dharma) flanked by Twin Kneeling Golden Deer
 * using smooth LatheGeometry anatomical deer bodies on sculpted lotus cushions.
 */
function buildDharmachakraAndTwinDeer(mats: StupaPbrMaterials, scale = 1.0): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const group = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseCabochonMat;

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.64), bronze);
  pedestal.position.set(0, 0.08, 0);
  const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.06, 0.56), gold);
  pedTrim.position.set(0, 0.18, 0);
  group.add(pedestal, pedTrim);

  // Sculpted lotus petals along front and back of Dharmachakra pedestal
  for (const zDir of [-1, 1]) {
    for (let px = -5; px <= 5; px++) {
      const pedPetal = new THREE.Mesh(g.petalGeo, px % 2 === 0 ? gold : bronze);
      pedPetal.scale.setScalar(0.75);
      pedPetal.position.set(px * 0.19, 0.13, zDir * 0.29);
      pedPetal.rotation.x = zDir * 0.38;
      if (zDir < 0) pedPetal.rotation.y = Math.PI;
      group.add(pedPetal);
    }
  }

  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 8, 28), gold);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 6, 20), bronze);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 14), gold);
  hub.rotation.x = Math.PI * 0.5;
  const hubGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), turq);
  hubGem.scale.set(1, 1, 0.5);
  hubGem.position.z = 0.04;
  const wheelFinial = new THREE.Mesh(g.flameGeo, gold);
  wheelFinial.scale.set(0.9, 1.05, 0.9);
  wheelFinial.position.set(0, 0.50, 0);
  wheel.add(rim, innerRim, hub, hubGem, wheelFinial);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.88, 6), gold);
    spoke.rotation.z = (i / 8) * Math.PI;
    wheel.add(spoke);
  }
  wheel.position.set(0, 0.72, 0);
  const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), gold);
  wheelBase.position.set(0, 0.25, 0);
  group.add(wheelBase, wheel);

  // Flanking kneeling anatomical golden deer facing the Dharma Wheel
  for (const sx of [-1, 1]) {
    const deer = new THREE.Group();
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 14), bronze);
    cushion.position.set(0, 0.04, 0);
    const dBody = new THREE.Mesh(g.deerBodyGeo, gold);
    dBody.rotation.z = sx * Math.PI * 0.48;
    dBody.position.set(0, 0.17, 0);
    const dHaunch = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), gold);
    dHaunch.scale.set(1.25, 0.75, 0.95);
    dHaunch.position.set(sx * 0.14, 0.14, 0.02);
    const dForeleg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gold);
    dForeleg.scale.set(1.35, 0.62, 0.85);
    dForeleg.position.set(-sx * 0.18, 0.11, 0.02);
    const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), gold);
    dTail.position.set(sx * 0.24, 0.21, 0);
    dTail.rotation.z = -sx * 0.85;
    const dNeck = new THREE.Mesh(g.deerNeckGeo, gold);
    dNeck.position.set(-sx * 0.16, 0.20, 0);
    if (sx < 0) dNeck.rotation.y = Math.PI;
    const dCollar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 6, 12), turq);
    dCollar.rotation.x = Math.PI * 0.44;
    dCollar.position.set(-sx * 0.19, 0.28, 0);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), gold);
    dHead.scale.set(1.42, 0.82, 0.80);
    dHead.position.set(-sx * 0.28, 0.48, 0);
    const dEar = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 6), gold);
    dEar.position.set(-sx * 0.22, 0.54, 0.03);
    dEar.rotation.z = -sx * 0.45;
    const antler = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.16, 6), bronze);
    antler.position.set(-sx * 0.24, 0.60, 0);
    antler.rotation.z = -sx * 0.24;
    deer.add(cushion, dBody, dHaunch, dForeleg, dTail, dNeck, dCollar, dHead, dEar, antler);
    deer.position.set(sx * 0.82, 0.20, 0.0);
    group.add(deer);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds a richly detailed, sculpted Newari-Tibetan Kora House with Ankhi-Jhya carved lattice
 * windows, warm subdued interior amber glass, carved Tundal overhang brackets, ribbed Jhingati
 * pagoda roof, and golden ridge finials.
 */
export function buildDetailedKoraHouse(
  width: number,
  depth: number,
  stories: number,
  mats: StupaPbrMaterials,
  accentColorHex: number,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const house = new THREE.Group();
  const storyH = 3.15;
  const totalH = stories * storyH;

  const facadeMat = new THREE.MeshStandardMaterial({
    color: accentColorHex,
    roughness: 0.84,
    metalness: 0.02,
  });

  // 1. Stepped carved granite plinth base
  const plinth = new THREE.Mesh(
    createUvScaledBox(width + 0.42, 0.46, depth + 0.42, 1.5, 0.5),
    mats.graniteCurbMat,
  );
  plinth.position.y = 0.23;
  plinth.receiveShadow = true;
  house.add(plinth);

  // 2. Main plaster / brick masonry shell + vermilion Tibetan parapet collar
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), facadeMat);
  body.position.y = 0.46 + totalH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  // Dark Tibetan upper frieze band (`Gyamtse` / `Penbe` red & gold collar under roof eaves)
  const upperCollar = new THREE.Mesh(
    createUvScaledBox(width + 0.22, 0.48, depth + 0.22, 1.8, 0.5),
    mats.tibetanFriezeWoodMat,
  );
  upperCollar.position.y = 0.46 + totalH - 0.26;
  house.add(upperCollar);

  // Story timber string-courses
  for (let s = 1; s < stories; s++) {
    const band = new THREE.Mesh(
      createUvScaledBox(width + 0.26, 0.18, depth + 0.26, 1.8, 0.3),
      mats.carvedTeakWoodMat,
    );
    band.position.y = 0.46 + s * storyH - 0.08;
    house.add(band);
  }

  // 3. Detailed Carved Newari Ankhi-Jhya Lattice Windows along front & back walls
  const winCount = Math.max(2, Math.floor(width / 3.1));
  for (let s = 0; s < stories; s++) {
    const wy = 0.46 + s * storyH + 1.56;
    for (let w = 0; w < winCount; w++) {
      const wx = ((w + 0.5) / winCount - 0.5) * (width - 2.0);
      for (const zDir of [-1, 1]) {
        const zFace = zDir * (depth * 0.5);
        const win = new THREE.Group();
        win.position.set(wx, wy, zFace);
        if (zDir < 0) win.rotation.y = Math.PI;

        const outerFrame = new THREE.Mesh(
          new THREE.BoxGeometry(1.36, 1.48, 0.14),
          mats.carvedTeakWoodMat,
        );
        outerFrame.position.z = 0.04;
        const lintelCap = new THREE.Mesh(
          new THREE.BoxGeometry(1.66, 0.14, 0.24),
          mats.tibetanVermilionWoodMat,
        );
        lintelCap.position.set(0, 0.78, 0.09);
        const sillCap = new THREE.Mesh(
          new THREE.BoxGeometry(1.54, 0.11, 0.20),
          mats.carvedTeakWoodMat,
        );
        sillCap.position.set(0, -0.76, 0.07);

        // Warm subtle lantern glow pane (never blowing out to flat neon!)
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(0.96, 1.08, 0.06),
          mats.koraHouseWindowGlassMat,
        );
        glass.position.z = 0.08;

        // Vertical & horizontal lattice mullions creating multi-pane Newari window grid
        for (const mx of [-0.24, 0, 0.24]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.10, 0.08), mats.carvedTeakWoodMat);
          bar.position.set(mx, 0, 0.105);
          win.add(bar);
        }
        for (const my of [-0.26, 0.02, 0.30]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.045, 0.08), mats.carvedTeakWoodMat);
          bar.position.set(0, my, 0.105);
          win.add(bar);
        }
        const crestGold = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), mats.gildedCopperMat);
        crestGold.scale.set(1.2, 0.8, 0.5);
        crestGold.position.set(0, 0.90, 0.12);

        win.add(outerFrame, lintelCap, sillCap, glass, crestGold);
        house.add(win);
      }
    }
  }

  // 4. Concave Ribbed Jhingati Pagoda Roof + Corner Kinkini Bells + Golden Kalash Finial
  const roofY = 0.46 + totalH;
  const roofGeo = createRectangularConcavePagodaRoofGeo(
    width * 0.5 + 0.95,
    depth * 0.5 + 0.95,
    Math.max(0.8, width * 0.24),
    Math.max(0.6, depth * 0.14),
    2.15,
    0.18,
    Math.max(8, Math.round(width * 1.1)),
    Math.max(6, Math.round(depth * 0.9)),
  );
  const roof = new THREE.Mesh(roofGeo, mats.jhingatiRoofMat);
  roof.position.y = roofY;
  roof.castShadow = true;
  roof.receiveShadow = true;
  house.add(roof);

  // Under-eave timber struts along front & back eaves
  const strutCount = Math.max(3, Math.floor(width / 3.6));
  for (let i = 0; i < strutCount; i++) {
    const sx = ((i + 0.5) / strutCount - 0.5) * (width - 1.6);
    for (const zDir of [-1, 1]) {
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.85, 0.12),
        mats.carvedTeakWoodMat,
      );
      strut.position.set(sx, roofY - 0.22, zDir * (depth * 0.5 + 0.28));
      strut.rotation.x = zDir * 0.58;
      house.add(strut);
    }
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bell = new THREE.Mesh(g.kinkiniBellGeo, mats.prayerWheelBrassMat);
      bell.scale.setScalar(1.1);
      bell.position.set(sx * (width * 0.5 + 0.75), roofY - 0.04, sz * (depth * 0.5 + 0.75));
      house.add(bell);
    }
  }

  const gajur = buildTibetanGoldenGajur(1.25, 0.24, mats.gildedCopperMat, mats.agedBronzeMat, mats.turquoiseCabochonMat);
  gajur.position.y = roofY + 2.12;
  house.add(gajur);

  return house;
}

export interface BoudhaGateBuildOptions {
  gx: number;
  gz: number;
  rotY: number;
  isMainSouth: boolean;
  plazaY: number;
  mats: StupaPbrMaterials;
  dynamicGroup: THREE.Group;
  beaconLights: THREE.PointLight[];
  prayerWheelSpinners: THREE.Object3D[];
}

/**
 * Builds an ultra-detailed monumental Newari-Tibetan Kora Dwar / Cardinal Pagoda Gatehouse
 * with carved basalt-granite pier pedestals, quoined Dachi brick piers, ajar carved Khaapa timber doors,
 * multi-layered non-stretched carved timber entablature with recessed Boudhanath plaque,
 * proud gilded Torana tympanum + Dharmachakra Twin Deer crest, carved Tundal roof struts,
 * ribbed Jhingati concave pagoda roofs, hanging brass Sukunda lanterns, and sculpted Snow Lions.
 */
export function buildDetailedBoudhaGatehouse(opts: BoudhaGateBuildOptions): THREE.Group {
  const { gx, gz, rotY, isMainSouth, plazaY, mats, dynamicGroup, beaconLights, prayerWheelSpinners } = opts;
  const g = getBoudhaGateSharedCache();
  const gate = new THREE.Group();
  gate.name = isMainSouth ? 'BoudhanathSouthKoraDwar' : 'BoudhanathCardinalGatehouse';
  gate.position.set(gx, plazaY, gz);
  gate.rotation.y = rotY;

  const spanHalf = isMainSouth ? 4.45 : 3.95;
  const pierH = isMainSouth ? 5.10 : 4.25;
  const lintelCenterY = isMainSouth ? 5.56 : 4.72;
  const roof1BaseY = isMainSouth ? 6.24 : 5.40;
  const apronW = isMainSouth ? 9.2 : 8.4;

  // =========================================================================
  // 1. FORECOURT GRANITE APPROACH STEPS, BORDER CURBS & CARVED STONE BOLLARDS
  //    (Smooth 3-step entrance ramp cleanly bridging road deck 0.27m -> apron plazaY 0.35m)
  // =========================================================================
  const rampOuterZ = 6.502;
  for (let st = 0; st < 3; st++) {
    const stepD = 0.56;
    const stepTop = -((st + 1) * (0.10 / 3));
    const stepH = stepTop + 0.22;
    const stepBox = new THREE.Mesh(
      createUvScaledBox(apronW + 0.16, stepH, stepD + 0.04, 2.2, 0.35),
      mats.graniteFlagstoneMat,
    );
    stepBox.position.set(0, stepTop - stepH * 0.5 + 0.002, rampOuterZ + (st + 0.5) * stepD);
    stepBox.receiveShadow = true;
    stepBox.castShadow = true;
    gate.add(stepBox);
  }

  for (const sx of [-1, 1]) {
    const curbX = sx * (apronW * 0.5 - 0.22);
    const curb = new THREE.Mesh(
      createUvScaledBox(0.36, 0.16, 5.2, 0.6, 0.3),
      mats.graniteCurbMat,
    );
    curb.position.set(curbX, 0.06, 3.85);
    curb.receiveShadow = true;
    curb.castShadow = true;
    gate.add(curb);

    // Threshold stone bollard with lotus finial at road-to-apron entrance corner
    const bollardBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.54), mats.carvedBasaltMat);
    bollardBase.position.set(curbX, 0.28, 6.18);
    bollardBase.castShadow = true;
    const bollardCap = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.12, 0.60), mats.graniteCurbMat);
    bollardCap.position.set(curbX, 0.62, 6.18);
    const bollardFinial = new THREE.Mesh(g.gajurBaseGeo, mats.agedBronzeMat);
    bollardFinial.scale.setScalar(0.95);
    bollardFinial.position.set(curbX, 0.68, 6.18);
    gate.add(bollardBase, bollardCap, bollardFinial);
  }

  // Carved Granite Threshold Sill Strip flush with plaza surface across portal
  const thresholdStrip = new THREE.Mesh(
    createUvScaledBox(spanHalf * 2 - 1.55, 0.036, 1.65, 1.2, 1.0),
    mats.graniteCurbMat,
  );
  thresholdStrip.position.set(0, 0.014, 0);
  thresholdStrip.receiveShadow = true;
  gate.add(thresholdStrip);

  // =========================================================================
  // 2. MULTI-TIERED PIER COLUMNS, CARVED ILOHAN BRACKETS & REAR KHAAPA DOORS
  // =========================================================================
  const ilohanShape = new THREE.Shape();
  ilohanShape.moveTo(0, 0.34);
  ilohanShape.lineTo(0.62, 0.34);
  ilohanShape.lineTo(0.62, 0.20);
  ilohanShape.quadraticCurveTo(0.46, 0.16, 0.36, 0.06);
  ilohanShape.quadraticCurveTo(0.22, -0.02, 0.0, 0.0);
  ilohanShape.closePath();
  const ilohanGeo = new THREE.ExtrudeGeometry(ilohanShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  ilohanGeo.translate(0, 0, -0.22);
  ilohanGeo.computeVertexNormals();

  for (const sx of [-spanHalf, spanHalf]) {
    const sign = sx < 0 ? -1 : 1;

    // 3-stepped carved stone pedestal (basalt base -> granite dado -> sandstone lotus collar)
    const footBasalt = new THREE.Mesh(
      createUvScaledBox(1.86, 0.26, 1.96, 1.0, 0.4),
      mats.carvedBasaltMat,
    );
    footBasalt.position.set(sx, 0.13, 0);
    footBasalt.castShadow = true;
    footBasalt.receiveShadow = true;

    const dadoGranite = new THREE.Mesh(
      createUvScaledBox(1.70, 0.34, 1.80, 1.0, 0.4),
      mats.graniteCurbMat,
    );
    dadoGranite.position.set(sx, 0.43, 0);
    dadoGranite.castShadow = true;

    const collarSand = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.14, 1.72),
      mats.sandstoneCopingMat,
    );
    collarSand.position.set(sx, 0.67, 0);

    // Main Dachi-Appa Brick Pier Shaft
    const shaftH = pierH - 0.74;
    const pier = new THREE.Mesh(
      createUvScaledBox(1.48, shaftH, 1.56, 1.4, 1.4),
      mats.dachiBrickMat,
    );
    pier.position.set(sx, 0.74 + shaftH * 0.5, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;

    // Corner carved teak quoin pilasters + bronze mid-band medallions on front & back faces
    for (const qx of [-0.71, 0.71]) {
      for (const qz of [-0.75, 0.75]) {
        const quoin = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, shaftH - 0.10, 0.14),
          mats.carvedTeakWoodMat,
        );
        quoin.position.set(sx + qx, 0.74 + shaftH * 0.5, qz);
        gate.add(quoin);
      }
    }

    for (const zDir of [-1, 1]) {
      const zFace = zDir * 0.80;
      const medallionRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.036, 8, 18),
        mats.gildedCopperMat,
      );
      medallionRing.position.set(sx, 0.74 + shaftH * 0.48, zFace);
      const medallionGem = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        mats.turquoiseCabochonMat,
      );
      medallionGem.scale.set(1, 1, 0.45);
      medallionGem.position.set(sx, 0.74 + shaftH * 0.48, zFace + zDir * 0.01);
      gate.add(medallionRing, medallionGem);
    }

    // Stepped Capital Moldings (stucco frieze -> flush teakwood capital -> non-overlapping solid Ilohan wings)
    const whiteBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.22, 1.74),
      mats.whiteStuccoMat,
    );
    whiteBand.position.set(sx, pierH - 0.33, 0);

    const woodCapital = new THREE.Mesh(
      createUvScaledBox(1.86, 0.16, 1.94, 0.8, 0.4),
      mats.carvedTeakWoodMat,
    );
    woodCapital.position.set(sx, pierH - 0.14, 0);

    // Solid Sculpted Stepped Newari Ilohan Bracket Wings + Closed Rosette Medallions (positive-det rotation, zero overlap!)
    for (const dirX of [-1, 1]) {
      const corbel = new THREE.Mesh(ilohanGeo, mats.tibetanVermilionWoodMat);
      corbel.position.set(sx + dirX * 0.832, pierH - 0.42, 0);
      if (dirX < 0) corbel.rotation.y = Math.PI;
      corbel.castShadow = true;

      for (const zDir of [-1, 1]) {
        const rosette = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.04, 14),
          mats.gildedCopperMat,
        );
        rosette.rotation.x = Math.PI * 0.5;
        rosette.position.set(sx + dirX * 1.06, pierH - 0.24, zDir * 0.245);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), mats.turquoiseCabochonMat);
        gem.scale.set(1, 1, 0.5);
        gem.position.set(sx + dirX * 1.06, pierH - 0.24, zDir * 0.265);
        gate.add(rosette, gem);
      }
      gate.add(corbel);
    }

    // Side brick shoulder wall bridging pier seamlessly to the perimeter fence plinth
    const sideShoulderWall = new THREE.Mesh(
      createUvScaledBox(0.24, 2.46, 1.32, 1.2, 1.2),
      mats.dachiBrickMat,
    );
    sideShoulderWall.position.set(sx + sign * 0.74, 1.23, 0);
    sideShoulderWall.castShadow = true;
    sideShoulderWall.receiveShadow = true;
    const sideShoulderPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 1.48),
      mats.graniteCurbMat,
    );
    sideShoulderPlinth.position.set(sx + sign * 0.74, 0.17, 0);

    // Open Carved Newari Temple Doors (Khaapa) hinged cleanly behind rear pier corner (zero pier clipping!)
    const doorPivot = new THREE.Group();
    const doorX = sx - sign * 0.72;
    doorPivot.position.set(doorX, 0.04, -1.04);
    doorPivot.rotation.y = sign * 0.08;

    const doorH = pierH - 0.74;
    const doorW = 1.18;
    const doorPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, doorH + 0.06, 0.16), mats.carvedTeakWoodMat);
    doorPost.position.set(0, doorH * 0.5, 0.04);
    const doorFrame = new THREE.Mesh(
      createUvScaledBox(0.11, doorH, doorW, 0.6, 1.2),
      mats.carvedTeakWoodMat,
    );
    doorFrame.position.set(0, doorH * 0.5, -doorW * 0.5 - 0.04);
    doorFrame.castShadow = true;
    const doorInset = new THREE.Mesh(
      createUvScaledBox(0.13, doorH - 0.34, doorW - 0.28, 0.6, 1.0),
      mats.tibetanVermilionWoodMat,
    );
    doorInset.position.set(0, doorH * 0.5, -doorW * 0.5 - 0.04);
    doorPivot.add(doorPost, doorFrame, doorInset);

    for (let r = 0; r < 5; r++) {
      for (let cCol = 0; cCol < 3; cCol++) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mats.prayerWheelBrassMat);
        stud.position.set(
          -sign * 0.072,
          0.55 + r * ((doorH - 1.1) / 4),
          -0.29 - cCol * 0.36,
        );
        doorPivot.add(stud);
      }
    }
    const knockerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.022, 6, 14),
      mats.gildedCopperMat,
    );
    knockerRing.rotation.y = Math.PI * 0.5;
    knockerRing.position.set(-sign * 0.085, 1.75, -doorW * 0.5 - 0.04);
    doorPivot.add(knockerRing);

    gate.add(
      footBasalt,
      dadoGranite,
      collarSand,
      pier,
      whiteBand,
      woodCapital,
      sideShoulderWall,
      sideShoulderPlinth,
      doorPivot,
    );
  }

  // =========================================================================
  // 3. STRICTLY LAYERED ENTABLATURE, DHALIN RAFTERS & PLAQUE (ZERO Z-FIGHTING!)
  // =========================================================================
  const entabW = spanHalf * 2 + 2.0;

  // Layer A: Lower carved teak architrave beam [-0.52 .. -0.36]
  const lowerTeakBeam = new THREE.Mesh(
    createUvScaledBox(entabW + 0.16, 0.16, 1.82, 1.4, 0.35),
    mats.carvedTeakWoodMat,
  );
  lowerTeakBeam.position.set(0, lintelCenterY - 0.44, 0);
  lowerTeakBeam.castShadow = true;

  // Layer B: Row of projecting square Dhalin joist beam ends [-0.36 .. -0.22]
  const dhalinCount = isMainSouth ? 19 : 17;
  for (let i = 0; i < dhalinCount; i++) {
    const dx = ((i + 0.5) / dhalinCount - 0.5) * (entabW - 0.5);
    const joist = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.14, 2.22),
      mats.carvedTeakWoodMat,
    );
    joist.position.set(dx, lintelCenterY - 0.29, 0);
    joist.castShadow = true;
    for (const zDir of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.155, 0.036), mats.gildedCopperMat);
      cap.position.set(dx, lintelCenterY - 0.29, zDir * 1.125);
      gate.add(cap);
    }
    gate.add(joist);
  }

  // Layer C: Main lacquered Tibetan Vermilion beam [-0.22 .. +0.34]
  const mainLintelBeam = new THREE.Mesh(
    createUvScaledBox(entabW, 0.56, 1.70, 1.8, 0.65),
    mats.tibetanVermilionWoodMat,
  );
  mainLintelBeam.position.set(0, lintelCenterY + 0.06, 0);
  mainLintelBeam.castShadow = true;

  // Layer D: Carved red/gold frieze band [+0.34 .. +0.50] + clean dark teak cap plate [+0.50 .. +0.57]
  const upperFriezeTrim = new THREE.Mesh(
    createUvScaledBox(entabW + 0.24, 0.16, 1.90, 1.6, 0.32),
    mats.tibetanFriezeWoodMat,
  );
  upperFriezeTrim.position.set(0, lintelCenterY + 0.42, 0);
  upperFriezeTrim.castShadow = true;

  const upperTeakCap = new THREE.Mesh(
    createUvScaledBox(entabW + 0.36, 0.16, 2.04, 1.6, 0.3),
    mats.carvedTeakWoodMat,
  );
  upperTeakCap.position.set(0, lintelCenterY + 0.58, 0);

  gate.add(lowerTeakBeam, mainLintelBeam, upperFriezeTrim, upperTeakCap);

  // Turned golden lotus-bud pendant drops cleanly beneath both front & back lower teak edges
  for (let i = 0; i < 13; i++) {
    const lx = ((i + 0.5) / 13 - 0.5) * (spanHalf * 2 - 1.6);
    for (const zDir of [-1, 1]) {
      const drop = new THREE.Mesh(g.lotusDropGeo, mats.gildedCopperMat);
      drop.position.set(lx, lintelCenterY - 0.64, zDir * 0.84);
      gate.add(drop);
    }
  }

  // Gilt-Framed Boudhanath Heritage Plaque strictly inside mainLintelBeam bounds (z = ±0.885)
  const medXs = isMainSouth ? [2.55, 3.75] : [2.35, 3.45];
  for (const zDir of [-1, 1]) {
    const plaqueFrame = new THREE.Mesh(
      createUvScaledBox(3.40, 0.50, 0.06, 1.0, 0.5),
      mats.gildedCopperMat,
    );
    plaqueFrame.position.set(0, lintelCenterY + 0.06, zDir * 0.885);

    const plaquePanel = new THREE.Mesh(
      new THREE.BoxGeometry(3.22, 0.40, 0.036),
      mats.boudhaPlaqueMat,
    );
    plaquePanel.position.set(0, lintelCenterY + 0.06, zDir * 0.918);
    if (zDir < 0) plaquePanel.rotation.y = Math.PI;

    gate.add(plaqueFrame, plaquePanel);

    // Flanking Ashtamangala medallions clear of all Tundal struts
    for (const side of [-1, 1]) {
      for (const mx of medXs) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.032, 8, 18),
          mats.gildedCopperMat,
        );
        ring.position.set(side * mx, lintelCenterY + 0.06, zDir * 0.875);
        const boss = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 8),
          mx > 3.0 ? mats.coralCabochonMat : mats.turquoiseCabochonMat,
        );
        boss.scale.set(1, 1, 0.5);
        boss.position.set(side * mx, lintelCenterY + 0.06, zDir * 0.885);
        gate.add(ring, boss);
      }
    }
  }

  // =========================================================================
  // 4. HANGING BRASS SUKUNDA / CHHATRI TEMPLE LANTERNS UNDER PORTAL EAVES
  // =========================================================================
  for (const sx of [-2.45, 2.45]) {
    const lantern = buildGateHangingLantern(0.42, mats);
    lantern.position.set(sx, lintelCenterY - 0.52, 0.65);
    gate.add(lantern);
  }

  // =========================================================================
  // 5. WATER-TIGHT RIBBED JHINGATI PAGODA ROOF + RAFTERS + CLEAN TUNDAL STRUTS
  // =========================================================================
  const roof1HalfX = spanHalf + 1.85;
  const roof1HalfZ = 2.55;
  const roof1InnerX = isMainSouth ? 3.25 : 2.15;
  const roof1InnerZ = isMainSouth ? 1.15 : 0.72;
  const roof1H = isMainSouth ? 1.85 : 1.72;

  const roof1Geo = createRectangularConcavePagodaRoofGeo(
    roof1HalfX,
    roof1HalfZ,
    roof1InnerX,
    roof1InnerZ,
    roof1H,
    0.26,
    18,
    8,
  );
  const roof1 = new THREE.Mesh(roof1Geo, mats.jhingatiRoofMat);
  roof1.position.set(0, roof1BaseY, 0);
  roof1.castShadow = true;
  roof1.receiveShadow = true;
  gate.add(roof1);

  // Carved Gilded Ridge Beam + Upturned Corner Flame Finials (on top!) + Free-Hanging Kinkini Bells (below!)
  const ridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(roof1InnerX * 2 + 0.24, 0.16, 0.24),
    mats.gildedCopperMat,
  );
  ridgeBeam.position.set(0, roof1BaseY + roof1H + 0.06, 0);
  gate.add(ridgeBeam);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ex = sx * (roof1HalfX - 0.16);
      const ez = sz * (roof1HalfZ - 0.16);
      const eaveCornerBotY = roof1BaseY + 0.24;
      const hookLink = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), mats.agedBronzeMat);
      hookLink.position.set(ex, eaveCornerBotY - 0.08, ez);

      const bell = new THREE.Mesh(g.kinkiniBellGeo, mats.prayerWheelBrassMat);
      bell.scale.setScalar(1.38);
      bell.position.set(ex, eaveCornerBotY - 0.22, ez);

      const cornerShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), mats.gildedCopperMat);
      cornerShoe.position.set(ex, roof1BaseY + 0.36, ez);
      const cornerFlame = new THREE.Mesh(g.flameGeo, mats.buddhaGoldMat);
      cornerFlame.scale.set(1.45, 1.65, 1.45);
      cornerFlame.position.set(ex, roof1BaseY + 0.42, ez);
      cornerFlame.rotation.z = -sx * 0.42;
      cornerFlame.rotation.x = sz * 0.42;
      gate.add(hookLink, bell, cornerShoe, cornerFlame);
    }
  }

  // Exposed Carved Rafter Beams sealing neatly between upperTeakCap and roof1 soffit
  for (let i = -8; i <= 8; i++) {
    const rx = i * (roof1HalfX / 9.2);
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.14, roof1HalfZ * 1.88),
      mats.carvedTeakWoodMat,
    );
    rafter.position.set(rx, roof1BaseY + 0.02, 0);
    gate.add(rafter);
  }

  // Diagonal Tundal Roof Struts strictly between medallions & rotated via yawed carriers (zero Euler flip!)
  const strutPositionsX = isMainSouth
    ? [-4.45, -3.15, -1.94, 1.94, 3.15, 4.45]
    : [-3.95, -2.90, -1.86, 1.86, 2.90, 3.95];
  for (const sx of strutPositionsX) {
    for (const zDir of [-1, 1]) {
      const carrier = new THREE.Group();
      carrier.position.set(sx, lintelCenterY - 0.16, zDir * 1.00);
      if (zDir < 0) carrier.rotation.y = Math.PI;

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), mats.carvedTeakWoodMat);
      shoe.position.set(0, -0.02, -0.04);
      const strut = buildTibetanTundalStrut(1.34, mats);
      strut.rotation.x = 0.78;
      carrier.add(shoe, strut);
      gate.add(carrier);
    }
  }

  // =========================================================================
  // 6. PROUD CANTILEVERED DORMER TORANA TYMPANUM (ZERO ROOF CLIPPING!)
  // =========================================================================
  const toranaZ = isMainSouth ? 2.44 : 2.42;
  const toranaY = roof1BaseY + 0.22;
  for (const zDir of [-1, 1]) {
    // Cantilevered gable shelf brackets tying Torana sill cleanly back to entablature
    for (const bx of [-1.25, 1.25]) {
      const consoleBeam = new THREE.Mesh(
        createUvScaledBox(0.20, 0.20, 1.68, 0.4, 0.8),
        mats.carvedTeakWoodMat,
      );
      consoleBeam.position.set(bx, toranaY - 0.08, zDir * 1.68);
      gate.add(consoleBeam);
    }
    const torana = buildTibetanToranaPediment(isMainSouth ? 0.90 : 0.78, mats);
    torana.position.set(0, toranaY, zDir * toranaZ);
    if (zDir < 0) torana.rotation.y = Math.PI;
    gate.add(torana);
  }

  // =========================================================================
  // 7. UPPER TIER CLERESTORY PAVILION (MAIN SOUTH) / DHARMACHAKRA CREST (EAST/NORTH)
  // =========================================================================
  if (isMainSouth) {
    const upperBaseY = roof1BaseY + roof1H - 0.12;
    const upperBox = new THREE.Mesh(
      createUvScaledBox(6.8, 1.58, 2.45, 2.0, 1.0),
      mats.whiteStuccoMat,
    );
    upperBox.position.set(0, upperBaseY + 0.79, 0);
    upperBox.castShadow = true;

    const upperRedBand = new THREE.Mesh(
      createUvScaledBox(6.94, 0.36, 2.58, 2.0, 0.4),
      mats.tibetanFriezeWoodMat,
    );
    upperRedBand.position.set(0, upperBaseY + 1.42, 0);
    gate.add(upperBox, upperRedBand);

    for (const wx of [-2.1, 0, 2.1]) {
      for (const zDir of [-1, 1]) {
        const winFrame = new THREE.Mesh(
          new THREE.BoxGeometry(1.18, 0.92, 0.14),
          mats.carvedTeakWoodMat,
        );
        winFrame.position.set(wx, upperBaseY + 0.72, zDir * 1.24);
        const winPane = new THREE.Mesh(
          new THREE.BoxGeometry(0.86, 0.64, 0.16),
          mats.koraHouseWindowGlassMat,
        );
        winPane.position.set(wx, upperBaseY + 0.72, zDir * 1.25);
        gate.add(winFrame, winPane);
      }
    }

    const roof2BaseY = upperBaseY + 1.56;
    const roof2H = 1.42;
    const roof2Geo = createRectangularConcavePagodaRoofGeo(
      4.45,
      1.95,
      1.65,
      0.52,
      roof2H,
      0.22,
      14,
      6,
    );
    const roof2 = new THREE.Mesh(roof2Geo, mats.gildedCopperMat);
    roof2.position.set(0, roof2BaseY, 0);
    roof2.castShadow = true;
    gate.add(roof2);

    const roof2Ridge = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 0.20),
      mats.agedBronzeMat,
    );
    roof2Ridge.position.set(0, roof2BaseY + roof2H + 0.05, 0);
    gate.add(roof2Ridge);

    const mainGajur = buildTibetanGoldenGajur(
      1.85,
      0.34,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    mainGajur.position.set(0, roof2BaseY + roof2H + 0.04, 0);
    gate.add(mainGajur);

    for (const sx of [-1.45, 1.45]) {
      const sideGajur = buildTibetanGoldenGajur(
        1.15,
        0.22,
        mats.gildedCopperMat,
        mats.agedBronzeMat,
        mats.coralCabochonMat,
      );
      sideGajur.position.set(sx, roof2BaseY + roof2H + 0.04, 0);
      gate.add(sideGajur);
    }

    // Proud upper Dharmachakra pedestal cleanly elevated above roof2 slope (z in [0.85..1.59], top at +1.02 > slope max 0.97)
    const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.76, 0.74), mats.agedBronzeMat);
    crestPlinth.position.set(0, roof2BaseY + 0.64, 1.22);
    const crestPlinthCap = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.07, 0.82), mats.gildedCopperMat);
    crestPlinthCap.position.set(0, roof2BaseY + 1.00, 1.22);
    const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 0.84);
    dharmaCrest.position.set(0, roof2BaseY + 1.03, 1.24);
    gate.add(crestPlinth, crestPlinthCap, dharmaCrest);
  } else {
    const roofTopY = roof1BaseY + roof1H + 0.04;
    // Proud upper Dharmachakra pedestal cleanly elevated above roof1 slope (z in [1.07..1.81], top at +1.32 > slope max 1.24)
    const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.82, 0.74), mats.agedBronzeMat);
    crestPlinth.position.set(0, roof1BaseY + 0.91, 1.44);
    const crestPlinthCap = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.07, 0.82), mats.gildedCopperMat);
    crestPlinthCap.position.set(0, roof1BaseY + 1.30, 1.44);
    const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 0.84);
    dharmaCrest.position.set(0, roof1BaseY + 1.33, 1.46);
    gate.add(crestPlinth, crestPlinthCap, dharmaCrest);

    const mainGajur = buildTibetanGoldenGajur(
      1.68,
      0.30,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    mainGajur.position.set(0, roofTopY, 0);
    gate.add(mainGajur);

    for (const sx of [-1.65, 1.65]) {
      const sideGajur = buildTibetanGoldenGajur(
        1.02,
        0.19,
        mats.gildedCopperMat,
        mats.agedBronzeMat,
        mats.coralCabochonMat,
      );
      sideGajur.position.set(sx, roofTopY, 0);
      gate.add(sideGajur);
    }
  }

  // =========================================================================
  // 8. GUARDIAN SNOW LIONS, PRAYER WHEEL RACKS & PLAQUE STAND (SOUTH KORA DWAR)
  // =========================================================================
  if (isMainSouth) {
    for (const sx of [-3.6, 3.6]) {
      const lion = buildSculptedTibetanSnowLion(mats, { scale: 0.98 });
      lion.position.set(sx, 0, -2.6);
      lion.rotation.y = Math.PI;
      gate.add(lion);
    }

    for (const side of [-1, 1]) {
      const rx = side * 6.4;
      const rackPlinth = new THREE.Mesh(
        createUvScaledBox(3.4, 0.24, 0.64, 1.2, 0.3),
        mats.graniteCurbMat,
      );
      rackPlinth.position.set(rx, 0.12, -1.8);
      const rackFrame = new THREE.Mesh(
        createUvScaledBox(3.2, 1.48, 0.48, 1.2, 0.6),
        mats.tibetanVermilionWoodMat,
      );
      rackFrame.position.set(rx, 0.96, -1.8);
      rackFrame.castShadow = true;
      const rackCap = new THREE.Mesh(
        createRectangularConcavePagodaRoofGeo(1.75, 0.42, 1.25, 0.12, 0.45, 0.08, 10, 4),
        mats.jhingatiRoofMat,
      );
      rackCap.position.set(rx, 1.70, -1.8);
      gate.add(rackPlinth, rackFrame, rackCap);

      for (let w = 0; w < 3; w++) {
        const wheel = new THREE.Group();
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.44, 14),
          mats.prayerWheelBrassMat,
        );
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(0.20, 0.11, 14),
          mats.gildedCopperMat,
        );
        cap.position.y = 0.27;
        const botCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.08, 0.08, 12),
          mats.agedBronzeMat,
        );
        botCap.position.y = -0.26;
        wheel.add(cyl, cap, botCap);
        wheel.userData.noMerge = true;
        wheel.userData.prayerWheel = { angle: w * 0.6, velocity: 0.25 };
        wheel.position.set(gx + rx - 0.8 + w * 0.8, plazaY + 0.98, gz - 1.8);
        dynamicGroup.add(wheel);
        prayerWheelSpinners.push(wheel);
      }
    }

    // Freestanding Carved Brick & Granite Heritage Plaque Stand inside right of South Gate
    const standPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.28, 0.56), mats.graniteCurbMat);
    standPlinth.position.set(4.8, 0.14, -4.8);
    const plaqueStand = new THREE.Mesh(
      createUvScaledBox(1.75, 2.05, 0.26, 1.0, 1.0),
      mats.dachiBrickMat,
    );
    plaqueStand.position.set(4.8, 1.30, -4.8);
    plaqueStand.castShadow = true;
    const standCap = new THREE.Mesh(
      createRectangularConcavePagodaRoofGeo(1.06, 0.34, 0.65, 0.10, 0.42, 0.06, 8, 3),
      mats.jhingatiRoofMat,
    );
    standCap.position.set(4.8, 2.32, -4.8);
    const plaqueFace = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 0.04), mats.boudhaPlaqueMat);
    plaqueFace.position.set(4.8, 1.54, -4.66);
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 0.04), mats.boudhaPlaqueMat);
    plaqueBack.rotation.y = Math.PI;
    plaqueBack.position.set(4.8, 1.54, -4.94);
    gate.add(standPlinth, plaqueStand, standCap, plaqueFace, plaqueBack);
  }

  // Warm Gatehouse Portal Beacon Light (for all 3 gates)
  const gateLight = new THREE.PointLight(0xffb454, isMainSouth ? 4.8 : 3.6, 20, 1.8);
  gateLight.position.set(
    gx - Math.sin(rotY) * 0.8,
    plazaY + (isMainSouth ? 4.3 : 3.7),
    gz - Math.cos(rotY) * 0.8,
  );
  beaconLights.push(gateLight);
  dynamicGroup.add(gateLight);

  return gate;
}

/**
 * Builds an authentic multi-tiered Newari votive Chaitya stupa replacing crude Box+Cone corners.
 */
export function buildDetailedVotiveChaitya(
  mats: StupaPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const chaitya = new THREE.Group();

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.24, 1.02), mats.carvedBasaltMat);
  step1.position.y = 0.12;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.84), mats.whiteStuccoMat);
  step2.position.y = 0.38;
  const lotusCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 16), mats.gildedCopperMat);
  lotusCollar.rotation.x = Math.PI * 0.5;
  lotusCollar.position.y = 0.54;
  const dome = new THREE.Mesh(g.chaityaDomeGeo, mats.whiteStuccoMat);
  dome.position.y = 0.55;
  dome.castShadow = true;
  const harmika = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.34), mats.gildedCopperMat);
  harmika.position.y = 1.12;
  const gajur = buildTibetanGoldenGajur(0.68, 0.14, mats.buddhaGoldMat, mats.agedBronzeMat, mats.turquoiseCabochonMat);
  gajur.position.y = 1.23;

  chaitya.add(step1, step2, lotusCollar, dome, harmika, gajur);
  chaitya.scale.setScalar(scale);
  return chaitya;
}
