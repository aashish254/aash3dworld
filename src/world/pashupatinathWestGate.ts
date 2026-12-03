import * as THREE from 'three';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

export interface PashupatinathWestGateBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
}

/**
 * Builds a single carved Kathmandu stone column with stepped square plinth,
 * tapered dark-basalt shaft, necking collar rings, and multi-layered Corinthian/Newari lotus-leaf capital.
 */
function buildGateBasaltColumn(
  totalHeight: number,
  radius: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const col = new THREE.Group();

  // 1. Stepped square stone plinth base with chamfered bevel molding & carved corner brackets
  const plinth1 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.15, 0.22, radius * 3.15),
    mats.gateCapitalStoneMat,
  );
  plinth1.position.y = 0.11;
  plinth1.castShadow = true;
  plinth1.receiveShadow = true;

  const plinth2 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.70, 0.16, radius * 2.70),
    mats.gateCapitalStoneMat,
  );
  plinth2.position.y = 0.30;

  // Chamfered corner stone studs crowning plinth1 corners
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerLeaf = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.34, 0.08, radius * 0.34),
        mats.gateCapitalStoneMat,
      );
      cornerLeaf.rotation.y = Math.PI * 0.25;
      cornerLeaf.position.set(sx * radius * 1.26, 0.255, sz * radius * 1.26);
      col.add(cornerLeaf);
    }
  }

  // Continuous watertight LatheGeometry Attic/Newari carved stone column base (seats inside plinth2 @ 0.375 and rises into shaft @ 0.625 — zero air gaps!)
  const baseProfile = [
    new THREE.Vector2(0.0, 0.375),
    new THREE.Vector2(radius * 1.28, 0.375),
    new THREE.Vector2(radius * 1.32, 0.405),
    new THREE.Vector2(radius * 1.32, 0.435),
    new THREE.Vector2(radius * 1.18, 0.462),
    new THREE.Vector2(radius * 1.05, 0.486),
    new THREE.Vector2(radius * 1.02, 0.512),
    new THREE.Vector2(radius * 1.14, 0.538),
    new THREE.Vector2(radius * 1.14, 0.560),
    new THREE.Vector2(radius * 1.03, 0.585),
    new THREE.Vector2(radius * 0.99, 0.628),
    new THREE.Vector2(0.0, 0.628),
  ];
  const baseCollarGeo = new THREE.LatheGeometry(baseProfile, 24);
  baseCollarGeo.computeVertexNormals();
  const baseTorus = new THREE.Mesh(baseCollarGeo, mats.gateCapitalStoneMat);
  baseTorus.castShadow = true;
  baseTorus.receiveShadow = true;

  // 2. Tapered honed dark-basalt shaft with ornamental carved collar band (embedded 0.048m inside baseCollar)
  const capitalHeight = 0.72;
  const baseHeight = 0.58;
  const shaftHeight = Math.max(1.2, totalHeight - capitalHeight - baseHeight);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, shaftHeight, 20),
    mats.gateBasaltShaftMat,
  );
  shaft.position.y = baseHeight + shaftHeight * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // Carved ornamental lotus band ring around lower third of shaft
  const lowerBand = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, radius * 0.065, 8, 20),
    mats.gateCapitalStoneMat,
  );
  lowerBand.rotation.x = Math.PI * 0.5;
  lowerBand.position.y = baseHeight + 0.34;
  col.add(lowerBand);

  // Necking collar ring below capital
  const neckY = baseHeight + shaftHeight;
  const neckRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, radius * 0.12, 8, 18),
    mats.gateCapitalStoneMat,
  );
  neckRing.rotation.x = Math.PI * 0.5;
  neckRing.position.y = neckY;

  // 3. Multi-layered carved dark-basalt lotus-leaf & volute capital
  const capBell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.38, radius * 0.9, 0.46, 12),
    mats.gateCapitalStoneMat,
  );
  capBell.position.y = neckY + 0.26;

  // Two staggered tiers of 8 carved acanthus/lotus leaves around the capital bell
  for (let tier = 0; tier < 2; tier++) {
    const count = 8;
    const leafY = neckY + 0.12 + tier * 0.20;
    const leafRad = radius * (1.02 + tier * 0.20);
    const rotOff = tier * (Math.PI / count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rotOff;
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.24, 0.28, 5),
        mats.gateCapitalStoneMat,
      );
      leaf.position.set(Math.cos(a) * leafRad, leafY, Math.sin(a) * leafRad);
      leaf.rotation.z = -Math.cos(a) * 0.52;
      leaf.rotation.x = Math.sin(a) * 0.52;
      col.add(leaf);
    }
  }

  // Four corner volute curls under abacus
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const volute = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.22, radius * 0.08, 6, 12),
      mats.gateCapitalStoneMat,
    );
    volute.position.set(Math.cos(a) * radius * 1.48, neckY + 0.48, Math.sin(a) * radius * 1.48);
    volute.rotation.y = -a;
    col.add(volute);
  }

  // Stepped overhanging abacus block
  const abacus1 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.95, 0.14, radius * 2.95),
    mats.gateCapitalStoneMat,
  );
  abacus1.position.y = neckY + 0.55;
  const abacus2 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.35, 0.12, radius * 3.35),
    mats.gateCapitalStoneMat,
  );
  abacus2.position.y = neckY + 0.67;

  col.add(plinth1, plinth2, baseTorus, shaft, neckRing, capBell, abacus1, abacus2);
  return col;
}

/**
 * Builds an upper-story cream veranda column with dark stone base & carved bracket capital.
 */
function buildUpperVerandaColumn(
  height: number,
  radius: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const col = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.55, 0.16, radius * 2.55),
    mats.gateDarkWoodMat,
  );
  base.position.y = 0.08;

  const baseCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.02, radius * 1.24, 0.08, 16),
    mats.gateDarkWoodMat,
  );
  baseCollar.position.y = 0.20;

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, height - 0.44, 20),
    mats.gateStuccoMat,
  );
  shaft.position.y = 0.24 + (height - 0.44) * 0.5;
  shaft.castShadow = true;

  const neckLower = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, radius * 0.09, 8, 18),
    mats.gateDarkWoodMat,
  );
  neckLower.rotation.x = Math.PI * 0.5;
  neckLower.position.y = height - 0.30;

  const neck = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.98, radius * 0.11, 8, 18),
    mats.gateDarkWoodMat,
  );
  neck.rotation.x = Math.PI * 0.5;
  neck.position.y = height - 0.21;

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.95, 0.16, radius * 2.95),
    mats.gateDarkWoodMat,
  );
  cap.position.y = height - 0.08;

  col.add(base, baseCollar, shaft, neckLower, neck, cap);
  return col;
}

/**
 * Builds a LatheGeometry Nepali Golden Gajur pinnacle with lotus base, ribbed Kalash bulbs & spire finial.
 */
export function buildDetailedGoldenGajur(
  height: number,
  radius: number,
  goldMat: THREE.Material,
  darkMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'PashupatiGoldenGajur';
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(radius * 1.15, 0.02 * height),
    new THREE.Vector2(radius * 1.35, 0.09 * height),
    new THREE.Vector2(radius * 0.82, 0.16 * height),
    new THREE.Vector2(radius * 1.05, 0.26 * height),
    new THREE.Vector2(radius * 0.95, 0.36 * height),
    new THREE.Vector2(radius * 0.42, 0.46 * height),
    new THREE.Vector2(radius * 0.68, 0.55 * height),
    new THREE.Vector2(radius * 0.56, 0.65 * height),
    new THREE.Vector2(radius * 0.24, 0.75 * height),
    new THREE.Vector2(radius * 0.32, 0.82 * height),
    new THREE.Vector2(radius * 0.10, 0.92 * height),
    new THREE.Vector2(0.01, height),
  ];
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), goldMat);
  lathe.castShadow = true;
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.6, 0.12 * height, radius * 2.6),
    darkMat,
  );
  plinth.position.y = 0.06 * height;
  g.add(plinth, lathe);
  return g;
}

/**
 * Helper to create an elliptical Newari Torana arch point (rx horizontal, ry vertical).
 */
function toranaArchPoint(
  theta: number,
  rx: number,
  ry: number,
  baseY = 0.08,
  z = 0,
): THREE.Vector3 {
  return new THREE.Vector3(Math.cos(theta) * rx, baseY + Math.sin(theta) * ry, z);
}

/**
 * Shared beveled Newari S-curved Jwala flame tongue geometry.
 */
export function createNewariFlameGeo(height = 0.14, width = 0.055, depth = 0.024): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-width * 0.95, height * 0.22, -width * 0.20, height * 0.62, width * 0.12, height);
  s.bezierCurveTo(width * 0.48, height * 0.58, width * 0.85, height * 0.22, 0, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared sculpted rounded Newari lotus-petal geometry (replaces flat cone petals).
 */
export function createSculptedLotusPetalGeo(height = 0.11, width = 0.068, depth = 0.022): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-width * 0.85, height * 0.22, -width * 0.72, height * 0.72, 0, height);
  s.bezierCurveTo(width * 0.72, height * 0.72, width * 0.85, height * 0.22, 0, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.009,
    bevelThickness: 0.009,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a finely sculpted double-lotus pedestal (Padmapitha) with rounded cushion top
 * (eliminating flat horizontal mirror-glare cylinder caps).
 */
export function buildSculptedLotusPedestal(
  radiusX: number,
  height: number,
  goldMat: THREE.Material,
  accentMat: THREE.Material,
  petalGeo: THREE.BufferGeometry,
): THREE.Group {
  const ped = new THREE.Group();

  // Molded dark-bronze base plinth
  const basePlinth = new THREE.Mesh(
    new THREE.SphereGeometry(radiusX * 0.96, 16, 10),
    accentMat,
  );
  basePlinth.scale.set(1.0, (height * 0.28) / radiusX, 0.58);
  basePlinth.position.y = height * 0.16;

  // Beaded central waist ring
  const waistRing = new THREE.Mesh(
    new THREE.TorusGeometry(radiusX * 0.76, height * 0.10, 8, 22),
    goldMat,
  );
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.scale.set(1.0, 0.58, 1.0);
  waistRing.position.y = height * 0.48;

  // Lower & upper staggered rings of sculpted lotus petals across the front arc
  const petalCount = 9;
  for (let i = 0; i < petalCount; i++) {
    const t = i / (petalCount - 1);
    const angle = -Math.PI * 0.44 + t * Math.PI * 0.88;
    const px = Math.sin(angle) * radiusX * 0.82;
    const pz = Math.cos(angle) * radiusX * 0.42;

    const lowerPetal = new THREE.Mesh(petalGeo, goldMat);
    lowerPetal.scale.setScalar((radiusX / 0.24) * 0.72);
    lowerPetal.position.set(px, height * 0.42, pz);
    lowerPetal.rotation.y = angle;
    lowerPetal.rotation.x = Math.PI - 0.38;

    const upperPetal = new THREE.Mesh(petalGeo, accentMat);
    upperPetal.scale.setScalar((radiusX / 0.24) * 0.74);
    upperPetal.position.set(px * 0.96, height * 0.54, pz * 0.96);
    upperPetal.rotation.y = angle;
    upperPetal.rotation.x = 0.34;

    ped.add(lowerPetal, upperPetal);
  }

  // Gently domed lotus seat cushion (never a flat mirror-glare disc)
  const cushion = new THREE.Mesh(
    new THREE.SphereGeometry(radiusX * 0.88, 18, 10),
    goldMat,
  );
  cushion.scale.set(1.0, (height * 0.24) / radiusX, 0.54);
  cushion.position.y = height * 0.84;

  ped.add(basePlinth, waistRing, cushion);
  return ped;
}

/**
 * Helper to sculpt an articulated bent limb (upper arm -> elbow -> forearm -> wrist/hand)
 * using a continuous CatmullRomCurve3 tube with shoulder & wrist ornaments.
 */
export function addSculptedArm(
  parent: THREE.Group,
  shoulder: THREE.Vector3,
  elbow: THREE.Vector3,
  hand: THREE.Vector3,
  radius: number,
  goldMat: THREE.Material,
  accentMat: THREE.Material,
): void {
  const curve = new THREE.CatmullRomCurve3([shoulder, elbow, hand]);
  const armMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 14, radius, 8, false),
    goldMat,
  );
  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.45, 10, 8),
    accentMat,
  );
  shoulderCap.position.copy(shoulder);

  const wristBangle = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.15, radius * 0.32, 6, 12),
    accentMat,
  );
  wristBangle.position.copy(hand).lerp(elbow, 0.14);
  wristBangle.lookAt(hand);

  const palm = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.25, 10, 8),
    goldMat,
  );
  palm.scale.set(0.95, 1.2, 0.65);
  palm.position.copy(hand);

  parent.add(armMesh, shoulderCap, wristBangle, palm);
}

/**
 * Builds the fierce, deeply carved Newari Chepu (Kirtimukha) guardian at the Torana apex,
 * with S-curved flame brows, deep-set eyes, third-eye urna, snarling tusks, flaming crest,
 * and clawed paws clutching the twin Nagas.
 */
function buildChepuKirtimukha(
  mats: PashupatinathPbrMaterials,
  flameGeo: THREE.BufferGeometry,
): THREE.Group {
  const chepu = new THREE.Group();
  const gold = mats.gildedTrimMat;
  const brightGold = mats.toranaGildedMat;
  const bronze = mats.agedBronzeMat;
  const darkIron = mats.wroughtIronMat;
  const ivory = mats.gateIvoryMat;
  const ruby = mats.crimsonTrimMat;

  // 1. Sculpted Lion-Monster Cranium & Cheekbone Jowls
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 14), gold);
  cranium.scale.set(1.28, 0.90, 0.70);
  chepu.add(cranium);

  const foreheadPlate = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), brightGold);
  foreheadPlate.scale.set(1.12, 0.68, 0.52);
  foreheadPlate.position.set(0, 0.065, 0.055);
  chepu.add(foreheadPlate);

  // Flared third-eye Urna jewel on forehead
  const thirdEyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 14), brightGold);
  thirdEyeRim.scale.set(0.75, 1.25, 0.7);
  thirdEyeRim.position.set(0, 0.088, 0.112);
  const thirdEyeGem = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), ruby);
  thirdEyeGem.scale.set(0.75, 1.2, 0.6);
  thirdEyeGem.position.set(0, 0.088, 0.116);
  chepu.add(thirdEyeRim, thirdEyeGem);

  // Broad ridged feline snout bridge & flared scroll nose pad
  const snoutBridge = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), brightGold);
  snoutBridge.scale.set(1.22, 0.72, 0.92);
  snoutBridge.position.set(0, 0.005, 0.118);
  chepu.add(snoutBridge);

  // Recessed snarling mouth cavity + arched M-lip + crimson tongue
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 8), darkIron);
  mouthCavity.scale.set(1.45, 0.44, 0.55);
  mouthCavity.position.set(0, -0.056, 0.095);

  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.125, -0.048, 0.095),
    new THREE.Vector3(-0.062, -0.024, 0.126),
    new THREE.Vector3(0, -0.040, 0.132),
    new THREE.Vector3(0.062, -0.024, 0.126),
    new THREE.Vector3(0.125, -0.048, 0.095),
  ]);
  const upperLip = new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 18, 0.016, 8, false), brightGold);

  const lowerJawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.11, -0.062, 0.085),
    new THREE.Vector3(-0.055, -0.092, 0.108),
    new THREE.Vector3(0, -0.098, 0.112),
    new THREE.Vector3(0.055, -0.092, 0.108),
    new THREE.Vector3(0.11, -0.062, 0.085),
  ]);
  const lowerJaw = new THREE.Mesh(new THREE.TubeGeometry(lowerJawCurve, 16, 0.018, 8, false), gold);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), ruby);
  tongue.scale.set(0.9, 0.5, 1.1);
  tongue.position.set(0, -0.068, 0.108);
  chepu.add(mouthCavity, upperLip, lowerJaw, tongue);

  // Crisp sculpted upper incisors between twin curved fangs
  for (let i = -1.5; i <= 1.5; i += 1) {
    const incisor = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), ivory);
    incisor.scale.set(0.85, 1.35, 0.65);
    incisor.position.set(i * 0.022, -0.048, 0.122);
    chepu.add(incisor);
  }

  // 2. Bilateral Fierce Facial Features, Horns, Ears & Clawed Paws clutching Nagas
  for (const sx of [-1, 1]) {
    // Plump sculpted cheekbone jowl & mane curl
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), gold);
    cheek.scale.set(1.05, 0.85, 0.78);
    cheek.position.set(sx * 0.118, -0.022, 0.068);

    // Flared nostril scroll curl
    const nostril = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.008, 6, 12, Math.PI * 1.4), gold);
    nostril.position.set(sx * 0.044, -0.002, 0.128);
    nostril.rotation.z = sx * 0.55;

    // Curved ivory canine fang curving down from upper jaw
    const fangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.064, -0.036, 0.122),
      new THREE.Vector3(sx * 0.072, -0.062, 0.130),
      new THREE.Vector3(sx * 0.062, -0.086, 0.122),
    ]);
    const fang = new THREE.Mesh(new THREE.TubeGeometry(fangCurve, 8, 0.011, 6, false), ivory);
    const fangTip = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.024, 6), ivory);
    fangTip.rotation.x = Math.PI;
    fangTip.rotation.z = sx * 0.25;
    fangTip.position.set(sx * 0.060, -0.092, 0.120);

    // Deep-set eye socket + sculpted upper/lower gilded eyelids + dark pupil
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), bronze);
    eyeSocket.scale.set(1.05, 0.85, 0.55);
    eyeSocket.position.set(sx * 0.082, 0.042, 0.095);

    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), brightGold);
    eyeBall.scale.set(1.0, 0.88, 0.72);
    eyeBall.position.set(sx * 0.082, 0.042, 0.106);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), darkIron);
    pupil.scale.set(1, 1, 0.6);
    pupil.position.set(sx * 0.082, 0.042, 0.126);

    const upperLid = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.010, 6, 14, Math.PI), gold);
    upperLid.position.set(sx * 0.082, 0.042, 0.112);
    upperLid.rotation.z = sx * -0.18;

    // Fierce S-curved flame-brow sweeping up & outward (replaces old rectangular blocks!)
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.026, 0.064, 0.118),
      new THREE.Vector3(sx * 0.075, 0.094, 0.114),
      new THREE.Vector3(sx * 0.135, 0.086, 0.094),
      new THREE.Vector3(sx * 0.168, 0.112, 0.072),
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.016, 8, false), brightGold);

    // Continuous tapered swept-back horns & tufted scroll ears (replaces detached cone tips)
    const hornBase = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.102, 0.110, 0.052),
      new THREE.Vector3(sx * 0.172, 0.162, 0.036),
      new THREE.Vector3(sx * 0.214, 0.222, 0.018),
    ]);
    const hornThick = new THREE.Mesh(new THREE.TubeGeometry(hornBase, 10, 0.021, 8, false), brightGold);
    const hornMidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.172, 0.162, 0.036),
      new THREE.Vector3(sx * 0.212, 0.220, 0.018),
      new THREE.Vector3(sx * 0.224, 0.258, 0.010),
    ]);
    const hornTaper = new THREE.Mesh(new THREE.TubeGeometry(hornMidCurve, 8, 0.013, 8, false), brightGold);

    const earScroll = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 6, 12, Math.PI * 1.4), gold);
    earScroll.position.set(sx * 0.205, 0.048, 0.035);
    earScroll.rotation.z = sx * 0.85;

    // Swept cheek-mane flame plumes framing Chepu's jowls
    const manePlume = new THREE.Mesh(flameGeo, gold);
    manePlume.scale.set(0.85, 0.92, 0.78);
    manePlume.position.set(sx * 0.185, -0.025, 0.048);
    manePlume.rotation.z = -sx * 1.32;

    // Muscular sculpted arms + 4-taloned paws gripping the Naga coils!
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.165, -0.052, 0.032),
      new THREE.Vector3(sx * 0.255, -0.082, 0.058),
      new THREE.Vector3(sx * 0.335, -0.056, 0.082),
    ]);
    const pawArm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.026, 8, false), gold);
    const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.009, 6, 12), brightGold);
    wristRing.position.set(sx * 0.295, -0.068, 0.072);
    wristRing.rotation.y = Math.PI * 0.5;
    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), brightGold);
    pawPad.scale.set(1.15, 0.82, 0.82);
    pawPad.position.set(sx * 0.340, -0.055, 0.084);
    chepu.add(cheek, nostril, fang, fangTip, eyeSocket, eyeBall, pupil, upperLid, brow, hornThick, hornTaper, earScroll, manePlume, pawArm, wristRing, pawPad);

    // 4 curved golden talons wrapping around the Naga body
    for (let t = -1.5; t <= 1.5; t += 1) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.046, 6), brightGold);
      claw.position.set(sx * 0.365, -0.055 + t * 0.018, 0.095);
      claw.rotation.z = -sx * 1.35;
      claw.rotation.y = sx * 0.35;
      chepu.add(claw);
    }
  }

  // 3. Multi-Plumed Flaming Crown Crest fanning cleanly around the apical Kalash seat
  for (const r of [-2, -1, 1, 2]) {
    const plume = new THREE.Mesh(flameGeo, Math.abs(r) === 1 ? brightGold : gold);
    const sc = Math.abs(r) === 1 ? 1.06 : 0.88;
    plume.scale.set(sc * 1.08, sc * 1.15, sc);
    plume.position.set(r * 0.068, 0.118 - Math.abs(r) * 0.014, 0.032);
    plume.rotation.z = -r * 0.34;
    chepu.add(plume);
  }

  return chepu;
}

/**
 * Builds the central high-relief multi-armed Pashupati / Shiva deity seated in Padmasana
 * on a sculpted double-lotus throne with pierced Prabhamandala flame halo, articulated arms,
 * Trishul, Damaru, Kalash, and 5-peaked Newari Ratna-Mukut crown.
 */
function buildToranaCentralDeity(
  mats: PashupatinathPbrMaterials,
  petalGeo: THREE.BufferGeometry,
  flameGeo: THREE.BufferGeometry,
): THREE.Group {
  const deity = new THREE.Group();
  const gold = mats.gildedTrimMat;
  const brightGold = mats.toranaGildedMat;
  const bronze = mats.agedBronzeMat;
  const ruby = mats.crimsonTrimMat;

  // 1. Pierced Prabhamandala Aureole Halo (contrasting dark-bronze disc + beaded gold ring + flame rays)
  const haloBacking = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 24), bronze);
  haloBacking.rotation.x = Math.PI * 0.5;
  haloBacking.position.set(0, 0.65, 0.122);

  const haloRim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.020, 8, 28), brightGold);
  haloRim.position.set(0, 0.65, 0.132);
  deity.add(haloBacking, haloRim);

  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * 0.15 + (i / 13) * Math.PI * 1.30;
    const ray = new THREE.Mesh(flameGeo, gold);
    ray.scale.set(0.56, 0.58, 0.62);
    ray.position.set(Math.cos(a) * 0.28, 0.65 + Math.sin(a) * 0.28, 0.132);
    ray.rotation.z = a - Math.PI * 0.5;
    deity.add(ray);
  }

  // 2. Sculpted Double-Lotus Throne (Padmapitha) seated flush on lintel at Y = 0.095
  const lotusThrone = buildSculptedLotusPedestal(0.27, 0.16, gold, brightGold, petalGeo);
  lotusThrone.position.set(0, 0.095, 0.18);
  deity.add(lotusThrone);

  // 3. Crossed Padmasana Legs & Pleated Dhoti Sash Drape
  for (const sx of [-1, 1]) {
    const thighCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.055, 0.285, 0.19),
      new THREE.Vector3(sx * 0.145, 0.270, 0.215),
      new THREE.Vector3(sx * 0.105, 0.250, 0.245),
      new THREE.Vector3(sx * 0.015, 0.250, 0.238),
    ]);
    const leg = new THREE.Mesh(new THREE.TubeGeometry(thighCurve, 14, 0.044, 8, false), gold);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), brightGold);
    knee.position.set(sx * 0.145, 0.270, 0.215);
    deity.add(leg, knee);
  }
  const sashShape = new THREE.Shape();
  sashShape.moveTo(-0.058, 0);
  sashShape.lineTo(0.058, 0);
  sashShape.lineTo(0.082, -0.13);
  sashShape.quadraticCurveTo(0, -0.155, -0.082, -0.13);
  sashShape.closePath();
  const sashGeo = new THREE.ExtrudeGeometry(sashShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006,
  });
  const sash = new THREE.Mesh(sashGeo, brightGold);
  sash.position.set(0, 0.265, 0.252);
  sash.rotation.x = -0.22;
  deity.add(sash);

  // 4. Anatomically Proportioned Lathe Torso + Yajnopavita Sacred Thread + Pectoral Necklace + Kaustubha Ruby
  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.095, 0.02),
    new THREE.Vector2(0.074, 0.10), // tapered waist
    new THREE.Vector2(0.118, 0.22), // broad chest
    new THREE.Vector2(0.106, 0.27), // rounded shoulders
    new THREE.Vector2(0.042, 0.29),
    new THREE.Vector2(0.01, 0.30),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 16), gold);
  torso.scale.set(1.06, 1.0, 0.65);
  torso.position.set(0, 0.285, 0.195);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.015, 6, 16), brightGold);
  belt.rotation.x = Math.PI * 0.5;
  belt.scale.set(1.06, 0.68, 1.0);
  belt.position.set(0, 0.325, 0.195);

  const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 16, Math.PI * 1.1), brightGold);
  necklace.rotation.z = Math.PI * 0.95;
  necklace.position.set(0, 0.545, 0.238);

  const chestGem = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), ruby);
  chestGem.scale.set(0.95, 1.15, 0.65);
  chestGem.position.set(0, 0.50, 0.272);

  const yajnopavitaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.555, 0.242),
    new THREE.Vector3(-0.015, 0.455, 0.264),
    new THREE.Vector3(0.056, 0.345, 0.242),
  ]);
  const yajnopavita = new THREE.Mesh(
    new THREE.TubeGeometry(yajnopavitaCurve, 10, 0.008, 6, false),
    brightGold,
  );
  deity.add(torso, belt, necklace, chestGem, yajnopavita);

  // 5. Neck, Sculpted Head, Ear Kundalas, Flowing Pataka Ribbons & 5-Peaked Ratna-Mukut Crown
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.07, 12), gold);
  neck.position.set(0, 0.59, 0.198);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), brightGold);
  head.scale.set(0.92, 1.08, 0.85);
  head.position.set(0, 0.68, 0.205);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.030, 6), brightGold);
  nose.position.set(0, 0.677, 0.271);
  nose.rotation.x = 0.35;

  const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), ruby);
  thirdEye.scale.set(0.75, 1.25, 0.6);
  thirdEye.position.set(0, 0.710, 0.268);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), bronze);
    eye.scale.set(1.25, 0.65, 0.6);
    eye.position.set(sx * 0.025, 0.686, 0.264);
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 5, 8, Math.PI), gold);
    brow.position.set(sx * 0.025, 0.695, 0.262);
    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 12), brightGold);
    kundala.position.set(sx * 0.076, 0.657, 0.205);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), gold);
    ear.scale.set(0.55, 1.1, 0.7);
    ear.position.set(sx * 0.072, 0.679, 0.202);
    const pataka = new THREE.Mesh(flameGeo, gold);
    pataka.scale.set(0.72, 0.82, 0.65);
    pataka.position.set(sx * 0.095, 0.72, 0.190);
    pataka.rotation.z = -sx * 1.15;
    deity.add(eye, brow, kundala, ear, pataka);
  }

  // Ornate 5-peaked Golden Mukut Crown
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.014, 6, 16), brightGold);
  crownBand.rotation.x = Math.PI * 0.5;
  crownBand.position.set(0, 0.743, 0.205);

  const crownSpirePts = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.062, 0.015),
    new THREE.Vector2(0.044, 0.055),
    new THREE.Vector2(0.048, 0.085),
    new THREE.Vector2(0.026, 0.125),
    new THREE.Vector2(0.014, 0.155),
    new THREE.Vector2(0.002, 0.185),
  ];
  const crownSpire = new THREE.Mesh(new THREE.LatheGeometry(crownSpirePts, 12), brightGold);
  crownSpire.position.set(0, 0.743, 0.205);

  const crownJewel = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), ruby);
  crownJewel.position.set(0, 0.770, 0.268);

  for (const sx of [-1, 1]) {
    const sidePeak = new THREE.Mesh(petalGeo, gold);
    sidePeak.scale.set(0.58, 0.72, 0.65);
    sidePeak.position.set(sx * 0.056, 0.750, 0.215);
    sidePeak.rotation.z = -sx * 0.34;
    deity.add(sidePeak);
  }
  deity.add(neck, head, nose, thirdEye, crownBand, crownSpire, crownJewel);

  // 6. Four Articulated Arms + Sacred Attributes (3-Pronged Trishul, Waist-Corded Damaru, Abhaya, Kalash)
  // Upper Left (viewer left, -X): holds Golden Damaru drum
  addSculptedArm(
    deity,
    new THREE.Vector3(-0.115, 0.525, 0.195),
    new THREE.Vector3(-0.225, 0.515, 0.205),
    new THREE.Vector3(-0.255, 0.655, 0.225),
    0.021,
    gold,
    brightGold,
  );
  const damaruTop = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.044, 10), brightGold);
  damaruTop.rotation.x = Math.PI;
  damaruTop.position.set(-0.260, 0.700, 0.228);
  const damaruBot = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.044, 10), brightGold);
  damaruBot.position.set(-0.260, 0.660, 0.228);
  const damaruWaist = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.006, 6, 10), ruby);
  damaruWaist.rotation.x = Math.PI * 0.5;
  damaruWaist.position.set(-0.260, 0.680, 0.228);
  deity.add(damaruTop, damaruBot, damaruWaist);

  // Upper Right (viewer right, +X): holds Crisp 3-Pronged Golden Trishul Trident
  addSculptedArm(
    deity,
    new THREE.Vector3(0.115, 0.525, 0.195),
    new THREE.Vector3(0.225, 0.515, 0.205),
    new THREE.Vector3(0.255, 0.655, 0.225),
    0.021,
    gold,
    brightGold,
  );
  const trishulStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 8), brightGold);
  trishulStaff.position.set(0.270, 0.575, 0.232);
  const trishulCollar = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.007, 6, 12), gold);
  trishulCollar.rotation.x = Math.PI * 0.5;
  trishulCollar.position.set(0.270, 0.825, 0.232);
  const trishulFork = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 6, 16, Math.PI), brightGold);
  trishulFork.rotation.z = Math.PI;
  trishulFork.position.set(0.270, 0.885, 0.232);
  const trishulCenterTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.10, 8), brightGold);
  trishulCenterTip.position.set(0.270, 0.925, 0.232);
  for (const tsx of [-1, 1]) {
    const sideProng = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.068, 6), brightGold);
    sideProng.position.set(0.270 + tsx * 0.052, 0.912, 0.232);
    sideProng.rotation.z = -tsx * 0.16;
    deity.add(sideProng);
  }
  deity.add(trishulStaff, trishulCollar, trishulFork, trishulCenterTip);

  // Lower Right (+X): Abhaya / Blessing Mudra
  addSculptedArm(
    deity,
    new THREE.Vector3(0.105, 0.495, 0.198),
    new THREE.Vector3(0.195, 0.375, 0.215),
    new THREE.Vector3(0.145, 0.415, 0.262),
    0.022,
    gold,
    brightGold,
  );

  // Lower Left (-X): Cradling Kalash Vessel
  addSculptedArm(
    deity,
    new THREE.Vector3(-0.105, 0.495, 0.198),
    new THREE.Vector3(-0.195, 0.375, 0.215),
    new THREE.Vector3(-0.140, 0.385, 0.262),
    0.022,
    gold,
    brightGold,
  );
  const kalashPts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.028, 0.01),
    new THREE.Vector2(0.042, 0.04),
    new THREE.Vector2(0.018, 0.075),
    new THREE.Vector2(0.028, 0.09),
    new THREE.Vector2(0.004, 0.105),
  ];
  const kalash = new THREE.Mesh(new THREE.LatheGeometry(kalashPts, 12), brightGold);
  kalash.position.set(-0.140, 0.385, 0.266);
  deity.add(kalash);

  return deity;
}

/**
 * Builds a gracefully posed attending Yaksha / Ganadhipati deity flanking the central shrine.
 */
function buildToranaAttendant(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
  petalGeo: THREE.BufferGeometry,
): THREE.Group {
  const att = new THREE.Group();
  const gold = mats.gildedTrimMat;
  const brightGold = mats.toranaGildedMat;
  const bronze = mats.agedBronzeMat;
  const ruby = mats.crimsonTrimMat;

  // Miniature Double-Lotus Pedestal seated flush on lintel at Y = 0.095
  const ped = buildSculptedLotusPedestal(0.145, 0.11, gold, brightGold, petalGeo);
  ped.position.set(0, 0.095, 0.16);
  att.add(ped);

  // Subtle beaded halo arch behind attendant head
  const haloBack = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.016, 18), bronze);
  haloBack.rotation.x = Math.PI * 0.5;
  haloBack.position.set(0, 0.505, 0.125);
  const haloRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 18), brightGold);
  haloRim.position.set(0, 0.505, 0.132);
  att.add(haloBack, haloRim);

  // Sculpted Lathe Torso & Pleated Skirt Dhoti
  const bodyPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.088, 0.01),
    new THREE.Vector2(0.076, 0.08),
    new THREE.Vector2(0.056, 0.15),
    new THREE.Vector2(0.082, 0.25),
    new THREE.Vector2(0.068, 0.29),
    new THREE.Vector2(0.028, 0.31),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 14), gold);
  body.scale.set(1.0, 1.0, 0.65);
  body.position.set(0, 0.205, 0.165);
  const waistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.011, 6, 14), brightGold);
  waistBelt.rotation.x = Math.PI * 0.5;
  waistBelt.scale.set(1.0, 0.68, 1.0);
  waistBelt.position.set(0, 0.30, 0.165);
  att.add(body, waistBelt);

  // Head + Mukut Crown + Forehead Ruby Gem
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), brightGold);
  head.scale.set(0.92, 1.08, 0.85);
  head.position.set(0, 0.535, 0.172);
  const crown = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.048, 0.01),
    new THREE.Vector2(0.036, 0.05),
    new THREE.Vector2(0.016, 0.10),
    new THREE.Vector2(0.002, 0.13),
  ], 10), brightGold);
  crown.position.set(0, 0.585, 0.172);
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), ruby);
  gem.position.set(0, 0.598, 0.218);
  att.add(head, crown, gem);

  // Inner arm raised holding Chamara/Lotus toward center; outer arm resting on hip/offering
  addSculptedArm(
    att,
    new THREE.Vector3(-sideSign * 0.072, 0.455, 0.168),
    new THREE.Vector3(-sideSign * 0.125, 0.425, 0.185),
    new THREE.Vector3(-sideSign * 0.095, 0.525, 0.205),
    0.016,
    gold,
    brightGold,
  );
  const lotusOffer = new THREE.Mesh(petalGeo, brightGold);
  lotusOffer.scale.set(0.55, 0.65, 0.65);
  lotusOffer.position.set(-sideSign * 0.095, 0.545, 0.212);
  lotusOffer.rotation.z = sideSign * 0.35;
  att.add(lotusOffer);

  addSculptedArm(
    att,
    new THREE.Vector3(sideSign * 0.072, 0.455, 0.168),
    new THREE.Vector3(sideSign * 0.125, 0.365, 0.182),
    new THREE.Vector3(sideSign * 0.088, 0.305, 0.202),
    0.016,
    gold,
    brightGold,
  );

  return att;
}

/**
 * Builds a coiled Newari Naga serpent curving in an S-spiral from behind the attendant
 * into and curling past Chepu's claws, with a 5-lobed scalloped Cobra hood and sculpted head.
 */
function buildToranaNaga(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
  petalGeo: THREE.BufferGeometry,
): THREE.Group {
  const naga = new THREE.Group();
  const gold = mats.gildedTrimMat;
  const brightGold = mats.toranaGildedMat;
  const bronze = mats.agedBronzeMat;
  const ruby = mats.crimsonTrimMat;

  // Rich S-coil curving up and threading cleanly through Chepu's clenched talons at (sx * 0.34, 1.125, 0.24)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sideSign * 1.14, 0.29, 0.155),
    new THREE.Vector3(sideSign * 1.04, 0.52, 0.175),
    new THREE.Vector3(sideSign * 0.96, 0.72, 0.188),
    new THREE.Vector3(sideSign * 0.76, 0.90, 0.184),
    new THREE.Vector3(sideSign * 0.52, 1.06, 0.205),
    new THREE.Vector3(sideSign * 0.34, 1.125, 0.242),
    new THREE.Vector3(sideSign * 0.25, 1.06, 0.246),
    new THREE.Vector3(sideSign * 0.27, 0.99, 0.240),
  ]);
  const body = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.032, 8, false),
    gold,
  );
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 8), brightGold);
  tailTip.position.set(sideSign * 0.275, 0.965, 0.238);
  tailTip.rotation.x = Math.PI;
  tailTip.rotation.z = -sideSign * 0.25;
  naga.add(body, tailTip);

  // Raised scale collar rings along coil
  for (let i = 1; i <= 7; i++) {
    const t = i / 9.5;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.035, 0.008, 6, 12),
      bronze,
    );
    ring.position.copy(pt);
    ring.lookAt(pt.clone().add(tangent));
    naga.add(ring);
  }

  // Flared 5-Lobed Cobra Hood & Sculpted Serpent Head facing inward toward central deity
  const hoodPos = new THREE.Vector3(sideSign * 0.98, 0.70, 0.195);
  const hoodGroup = new THREE.Group();
  hoodGroup.position.copy(hoodPos);
  hoodGroup.rotation.z = sideSign * 0.32;

  for (let lobe = -2; lobe <= 2; lobe++) {
    const lobeMesh = new THREE.Mesh(petalGeo, brightGold);
    const sc = 1.0 - Math.abs(lobe) * 0.12;
    lobeMesh.scale.set(sc * 0.85, sc * 1.35, 0.85);
    lobeMesh.position.set(lobe * 0.028, 0.02 + (2 - Math.abs(lobe)) * 0.012, 0);
    lobeMesh.rotation.z = -lobe * 0.26;
    hoodGroup.add(lobeMesh);
  }
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 16, Math.PI * 1.2), gold);
  hoodRim.rotation.z = -Math.PI * 0.1;
  hoodRim.position.set(0, 0.06, 0.008);
  hoodGroup.add(hoodRim);

  const serpentHead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), gold);
  serpentHead.scale.set(0.95, 0.85, 1.25);
  serpentHead.position.set(-sideSign * 0.018, 0.045, 0.038);
  const serpentCrown = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.052, 6), brightGold);
  serpentCrown.position.set(serpentHead.position.x, serpentHead.position.y + 0.046, serpentHead.position.z);
  const serpentGem = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), ruby);
  serpentGem.position.set(serpentHead.position.x, serpentHead.position.y + 0.025, serpentHead.position.z + 0.036);
  hoodGroup.add(serpentHead, serpentCrown, serpentGem);

  naga.add(hoodGroup);
  return naga;
}

/**
 * Builds a richly sculpted Newari Makara aquatic guardian at the Torana arch terminal,
 * with arched scaled body, gaping toothed jaws, curled elephant-trunk proboscis,
 * expressive eye crest, and multi-plume foliate tail scroll.
 */
function buildToranaMakara(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
  flameGeo: THREE.BufferGeometry,
): THREE.Group {
  const makara = new THREE.Group();
  const gold = mats.gildedTrimMat;
  const brightGold = mats.toranaGildedMat;
  const darkIron = mats.wroughtIronMat;
  const ivory = mats.gateIvoryMat;
  const ruby = mats.crimsonTrimMat;

  // Coordinates built in local space for sideSign = +1 (right corner), mirrored via X = sideSign * x
  const sx = sideSign;

  // 1. Sculpted Corner Bracket Plinth seated flush on upper lintel bead
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.06, 0.25), mats.agedBronzeMat);
  plinth.position.set(sx * 1.46, 0.105, 0.16);
  makara.add(plinth);

  // 2. Arched Scaled Crocodilian Body & Chest
  const bodyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx * 1.62, 0.26, 0.16),
    new THREE.Vector3(sx * 1.48, 0.20, 0.18),
    new THREE.Vector3(sx * 1.32, 0.23, 0.19),
    new THREE.Vector3(sx * 1.24, 0.32, 0.19),
  ]);
  const bodyTube = new THREE.Mesh(
    new THREE.TubeGeometry(bodyCurve, 16, 0.095, 10, false),
    gold,
  );
  const chestBulge = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), brightGold);
  chestBulge.scale.set(1.22, 0.88, 0.72);
  chestBulge.position.set(sx * 1.40, 0.23, 0.18);
  makara.add(bodyTube, chestBulge);

  // Sculpted foreleg & clawed aquatic flipper resting firmly on plinth
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.11, 8), gold);
  leg.position.set(sx * 1.38, 0.17, 0.21);
  leg.rotation.z = sx * 0.22;
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 6), brightGold);
  foot.scale.set(1.32, 0.55, 0.92);
  foot.position.set(sx * 1.35, 0.132, 0.21);
  makara.add(leg, foot);

  // 3. Head, Expressive Brow Ridge, Eye & Scroll Ear-Fin
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 10), brightGold);
  head.scale.set(1.15, 0.90, 0.78);
  head.position.set(sx * 1.24, 0.33, 0.19);

  const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), darkIron);
  eyeSocket.position.set(sx * 1.23, 0.355, 0.242);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), brightGold);
  eye.position.set(sx * 1.23, 0.355, 0.252);
  const eyePupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), darkIron);
  eyePupil.position.set(sx * 1.23, 0.355, 0.264);

  const earFin = new THREE.Mesh(flameGeo, gold);
  earFin.scale.set(1.05, 1.15, 0.9);
  earFin.position.set(sx * 1.34, 0.36, 0.18);
  earFin.rotation.z = -sx * 0.78;
  makara.add(head, eyeSocket, eye, eyePupil, earFin);

  // 4. Gaping Jaws, Curved Fangs & Tongue (facing inward toward the arch!)
  const upperJawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx * 1.22, 0.35, 0.19),
    new THREE.Vector3(sx * 1.10, 0.37, 0.20),
    new THREE.Vector3(sx * 1.03, 0.40, 0.20),
  ]);
  const upperJaw = new THREE.Mesh(new THREE.TubeGeometry(upperJawCurve, 10, 0.036, 8, false), gold);

  const lowerJawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx * 1.22, 0.28, 0.19),
    new THREE.Vector3(sx * 1.12, 0.24, 0.20),
    new THREE.Vector3(sx * 1.04, 0.24, 0.20),
  ]);
  const lowerJaw = new THREE.Mesh(new THREE.TubeGeometry(lowerJawCurve, 10, 0.028, 8, false), gold);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), ruby);
  tongue.scale.set(1.4, 0.55, 0.7);
  tongue.position.set(sx * 1.12, 0.29, 0.205);

  // Curved ivory tusks inside gaping jaws
  const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.048, 6), ivory);
  upperFang.position.set(sx * 1.06, 0.34, 0.21);
  upperFang.rotation.z = Math.PI - sx * 0.25;
  const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.040, 6), ivory);
  lowerFang.position.set(sx * 1.07, 0.275, 0.21);
  lowerFang.rotation.z = sx * 0.20;
  makara.add(upperJaw, lowerJaw, tongue, upperFang, lowerFang);

  // 5. Iconic Upward-Curled Elephant-Trunk Proboscis Spiral + Snout Crest Scroll
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx * 1.05, 0.39, 0.20),
    new THREE.Vector3(sx * 0.99, 0.47, 0.21),
    new THREE.Vector3(sx * 1.03, 0.55, 0.21),
    new THREE.Vector3(sx * 1.11, 0.56, 0.21),
    new THREE.Vector3(sx * 1.12, 0.50, 0.21),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.022, 8, false), brightGold);
  const trunkTip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), brightGold);
  trunkTip.position.set(sx * 1.12, 0.50, 0.21);
  const snoutCrest = new THREE.Mesh(flameGeo, gold);
  snoutCrest.scale.set(0.75, 0.85, 0.75);
  snoutCrest.position.set(sx * 1.15, 0.40, 0.20);
  snoutCrest.rotation.z = -sx * 0.35;
  makara.add(trunk, trunkTip, snoutCrest);

  // 6. Sweeping Multi-Plume Foliate Tail Scroll rising gracefully up the arch flank
  const tailMainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx * 1.56, 0.26, 0.16),
    new THREE.Vector3(sx * 1.72, 0.36, 0.16),
    new THREE.Vector3(sx * 1.75, 0.52, 0.16),
    new THREE.Vector3(sx * 1.62, 0.62, 0.16),
    new THREE.Vector3(sx * 1.55, 0.54, 0.16),
  ]);
  const tailScroll = new THREE.Mesh(new THREE.TubeGeometry(tailMainCurve, 18, 0.032, 8, false), brightGold);
  makara.add(tailScroll);

  for (const [px, py, rot, sc] of [
    [1.76, 0.44, -0.55, 1.35],
    [1.72, 0.60, -0.15, 1.45],
    [1.60, 0.70, 0.35, 1.25],
    [1.46, 0.68, 0.72, 1.05],
  ] as Array<[number, number, number, number]>) {
    const plume = new THREE.Mesh(flameGeo, gold);
    plume.scale.set(sc, sc * 1.2, sc * 0.85);
    plume.position.set(sx * px, py, 0.165);
    plume.rotation.z = sx * rot;
    makara.add(plume);
  }

  return makara;
}

/**
 * Builds the richly sculpted, deeply layered Repoussé Bronze & Gold Torana tympanum
 * over the central Paschim Dwar portal: Chepu/Kirtimukha guardian at apex, twin Makaras,
 * coiled Nagas, central multi-armed deity on sculpted lotus throne, attending deities,
 * continuous lahara vine scrollwork, instanced pearl collars, and apical Kalash finial.
 */
export function buildOrnateCarvedTorana(mats: PashupatinathPbrMaterials): THREE.Group {
  const torana = new THREE.Group();
  // Local orientation: faces +Z (when rotated -PI/2 around Y, faces -X west)

  // Proportions calibrated so the entire arch + Chepu + apical Kalash sit cleanly below architrave (local Y <= 1.58)
  const archRx = 1.70;
  const archRy = 1.24;
  const baseY = 0.08;

  const flameGeo = createNewariFlameGeo(0.145, 0.056, 0.022);
  const petalGeo = createSculptedLotusPetalGeo(0.108, 0.064, 0.020);

  // 1. Multi-Stepped Carved Lintel Beam, Beaded Pearl Borders, Central Lotus Clasp & Turned Lotus-Bud Drops
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(4.12, 0.22, 0.26),
    mats.gateDarkWoodMat,
  );
  lintel.position.set(0, -0.02, 0.02);

  const lowerSill = new THREE.Mesh(
    new THREE.BoxGeometry(4.20, 0.07, 0.30),
    mats.gateDarkWoodMat,
  );
  lowerSill.position.set(0, -0.11, 0.03);

  const goldLintelFrieze = new THREE.Mesh(
    new THREE.BoxGeometry(4.02, 0.13, 0.28),
    mats.gildedTrimMat,
  );
  goldLintelFrieze.position.set(0, 0.01, 0.04);

  const upperLintelBead = new THREE.Mesh(
    new THREE.BoxGeometry(3.96, 0.036, 0.31),
    mats.toranaGildedMat,
  );
  upperLintelBead.position.set(0, 0.075, 0.04);
  torana.add(lintel, lowerSill, goldLintelFrieze, upperLintelBead);

  // Repousse pearl borders along top & bottom edges of lintel frieze + carved clasps
  const dummy = new THREE.Object3D();
  const lintelPearlGeo = new THREE.SphereGeometry(0.016, 6, 6);
  const lintelPearlCols = 41;
  const lintelPearlInst = new THREE.InstancedMesh(
    lintelPearlGeo,
    mats.toranaGildedMat,
    lintelPearlCols * 2,
  );
  let lpIdx = 0;
  for (let i = 0; i < lintelPearlCols; i++) {
    const x = -1.94 + (i / (lintelPearlCols - 1)) * 3.88;
    for (const y of [-0.045, 0.065]) {
      dummy.position.set(x, y, 0.182);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 0.65);
      dummy.updateMatrix();
      lintelPearlInst.setMatrixAt(lpIdx++, dummy.matrix);
    }
  }
  lintelPearlInst.instanceMatrix.needsUpdate = true;
  lintelPearlInst.computeBoundingSphere();
  torana.add(lintelPearlInst);

  // Embossed rosette clasps along lintel face + central ornate lotus medallion clasp
  const lintelRosetteGeo = new THREE.SphereGeometry(0.036, 10, 8);
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    const clasp = new THREE.Mesh(lintelRosetteGeo, mats.toranaGildedMat);
    clasp.scale.set(1.25, 0.92, 0.55);
    clasp.position.set(i * 0.44, 0.01, 0.186);
    torana.add(clasp);
  }
  const centerMedallionRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 6, 16), mats.toranaGildedMat);
  centerMedallionRing.position.set(0, 0.01, 0.192);
  const centerMedallionGem = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), mats.crimsonTrimMat);
  centerMedallionGem.scale.set(1, 1, 0.55);
  centerMedallionGem.position.set(0, 0.01, 0.194);
  torana.add(centerMedallionRing, centerMedallionGem);

  // Turned LatheGeometry golden lotus-bud drops along lintel underside (replaces raw cones)
  const dropLatheGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.024, 0.025),
      new THREE.Vector2(0.040, 0.062),
      new THREE.Vector2(0.028, 0.092),
      new THREE.Vector2(0.044, 0.108),
      new THREE.Vector2(0.012, 0.12),
    ],
    10,
  );
  const dropInst = new THREE.InstancedMesh(dropLatheGeo, mats.toranaGildedMat, 13);
  for (let i = 0; i < 13; i++) {
    dummy.position.set((i - 6) * 0.30, -0.25, 0.13);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    dropInst.setMatrixAt(i, dummy.matrix);
  }
  dropInst.instanceMatrix.needsUpdate = true;
  dropInst.computeBoundingSphere();
  torana.add(dropInst);

  // 2. Smooth Dark Carved Timber Outer Arch Frame Housing
  const timberPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    timberPts.push(toranaArchPoint((i / 48) * Math.PI, archRx + 0.13, archRy + 0.10, baseY, 0.02));
  }
  const timberOuterArc = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(timberPts), 56, 0.078, 10, false),
    mats.gateDarkWoodMat,
  );
  torana.add(timberOuterArc);

  // 3. Recessed Repoussé Oxidized Bronze & Lahara-Scroll Tympanum Slab with normalized planar UVs
  const tympanumShape = new THREE.Shape();
  tympanumShape.absellipse(0, 0, archRx + 0.02, archRy + 0.02, 0, Math.PI, false, 0);
  tympanumShape.closePath();
  const tympanumGeo = new THREE.ExtrudeGeometry(tympanumShape, {
    depth: 0.11,
    curveSegments: 48,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.024,
    bevelThickness: 0.024,
  });
  const tympPos = tympanumGeo.attributes.position as THREE.BufferAttribute;
  const tympUv = tympanumGeo.attributes.uv as THREE.BufferAttribute;
  const maxRx = archRx + 0.06;
  const maxRy = archRy + 0.06;
  for (let i = 0; i < tympPos.count; i++) {
    const px = tympPos.getX(i);
    const py = tympPos.getY(i);
    tympUv.setXY(i, 0.5 + px / (2 * maxRx), Math.max(0, Math.min(1, py / maxRy)));
  }
  tympUv.needsUpdate = true;
  const tympanum = new THREE.Mesh(tympanumGeo, mats.gateToranaBronzeMat);
  tympanum.position.set(0, baseY, -0.04);
  torana.add(tympanum);

  // 4. Smooth Concentric Sculpted Gilded Arch Ribs, Instanced Pearl Collars,
  //    Continuous Undulating Lahara Vine Tendril, Lotus Rosettes & Curved Jwala Flames
  const makeArchTube = (rx: number, ry: number, tubeR: number, zPos: number, mat: THREE.Material) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      pts.push(toranaArchPoint((i / 48) * Math.PI, rx, ry, baseY, zPos));
    }
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, tubeR, 10, false),
      mat,
    );
    torana.add(mesh);
  };
  makeArchTube(archRx + 0.02, archRy + 0.01, 0.054, 0.115, mats.gildedTrimMat);
  makeArchTube(archRx * 0.75, archRy * 0.76, 0.038, 0.135, mats.toranaGildedMat);

  // Inner Sanctum Niche Arch framing ONLY the central deity, seated on twin colonnette plinths
  const innerRx = 0.60;
  const innerRy = 0.92;
  makeArchTube(innerRx, innerRy, 0.032, 0.145, mats.gildedTrimMat);
  for (const sx of [-1, 1]) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.10), mats.agedBronzeMat);
    colBase.position.set(sx * innerRx, baseY + 0.042, 0.150);
    const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 12), mats.toranaGildedMat);
    colRing.rotation.x = Math.PI * 0.5;
    colRing.position.set(sx * innerRx, baseY + 0.075, 0.145);
    torana.add(colBase, colRing);
  }

  // Instanced pearl beads along outer & middle arch moldings
  const pearlGeo = new THREE.SphereGeometry(0.028, 8, 6);
  const outerPearlCount = 35;
  const midPearlCount = 27;
  const pearlInst = new THREE.InstancedMesh(
    pearlGeo,
    mats.toranaGildedMat,
    outerPearlCount + midPearlCount,
  );
  let pIdx = 0;
  for (let i = 1; i < outerPearlCount + 1; i++) {
    const a = (i / (outerPearlCount + 1)) * Math.PI;
    const p = toranaArchPoint(a, archRx + 0.02, archRy + 0.01, baseY, 0.166);
    dummy.position.copy(p);
    dummy.scale.set(1, 1, 0.72);
    dummy.updateMatrix();
    pearlInst.setMatrixAt(pIdx++, dummy.matrix);
  }
  for (let i = 1; i < midPearlCount + 1; i++) {
    const a = (i / (midPearlCount + 1)) * Math.PI;
    const p = toranaArchPoint(a, archRx * 0.75, archRy * 0.76, baseY, 0.172);
    dummy.position.copy(p);
    dummy.scale.set(0.84, 0.84, 0.65);
    dummy.updateMatrix();
    pearlInst.setMatrixAt(pIdx++, dummy.matrix);
  }
  pearlInst.instanceMatrix.needsUpdate = true;
  pearlInst.computeBoundingSphere();
  torana.add(pearlInst);

  // Continuous undulating Lahara vine tendril between outer & mid rims (replaces floating donuts!)
  const vinePts: THREE.Vector3[] = [];
  const vineWaves = 14;
  for (let i = 0; i <= 96; i++) {
    const t = 0.05 + (i / 96) * 0.90;
    const a = t * Math.PI;
    const wave = Math.sin((t - 0.05) * vineWaves * Math.PI) * 0.068;
    const rScale = 0.875 + wave * 0.76;
    vinePts.push(toranaArchPoint(a, archRx * rScale, archRy * rScale, baseY, 0.138));
  }
  const vineMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vinePts), 84, 0.017, 6, false),
    mats.toranaGildedMat,
  );
  torana.add(vineMesh);

  // Embossed lotus rosettes nestled cleanly inside every vine wave crest
  const rosetteDiscGeo = new THREE.SphereGeometry(0.044, 10, 8);
  const rosetteCoreGeo = new THREE.SphereGeometry(0.022, 8, 6);
  for (let k = 0; k < vineWaves; k++) {
    const t = 0.05 + ((k + 0.5) / vineWaves) * 0.90;
    const a = t * Math.PI;
    const rScale = k % 2 === 0 ? 0.85 : 0.90;
    const p = toranaArchPoint(a, archRx * rScale, archRy * rScale, baseY, 0.145);

    const disc = new THREE.Mesh(rosetteDiscGeo, mats.gildedTrimMat);
    disc.scale.set(1.0, 1.0, 0.36);
    disc.position.copy(p);

    const core = new THREE.Mesh(rosetteCoreGeo, mats.toranaGildedMat);
    core.scale.set(1.0, 1.0, 0.55);
    core.position.set(p.x, p.y, p.z + 0.014);
    torana.add(disc, core);
  }

  // Inner sculpted lotus petals fanning radially inward inside the central sanctum arch
  for (let i = 1; i <= 9; i++) {
    const a = (0.14 + (i / 10) * 0.72) * Math.PI;
    const p = toranaArchPoint(a, innerRx * 0.88, innerRy * 0.90, baseY, 0.140);
    const petal = new THREE.Mesh(petalGeo, mats.toranaGildedMat);
    petal.scale.set(0.68, 0.72, 0.75);
    petal.position.copy(p);
    petal.rotation.z = a + Math.PI * 0.5;
    torana.add(petal);
  }

  // Outer sculpted S-curved Jwala flame scrolls radiating around perimeter (skipping Chepu apex)
  for (let i = 1; i <= 15; i++) {
    const a = (0.08 + (i / 16) * 0.84) * Math.PI;
    if (Math.abs(a - Math.PI * 0.5) < 0.19 * Math.PI) continue;
    const p = toranaArchPoint(a, archRx + 0.13, archRy + 0.10, baseY, 0.092);
    const flame = new THREE.Mesh(flameGeo, mats.gildedTrimMat);
    flame.scale.set(1.08, 1.15, 0.95);
    flame.position.copy(p);
    flame.rotation.z = a - Math.PI * 0.5;
    torana.add(flame);
  }

  // 5. Central High-Relief Multi-Armed Deity + Flanking Attending Deities (cleanly framed in side bays)
  torana.add(buildToranaCentralDeity(mats, petalGeo, flameGeo));

  for (const sx of [-1, 1] as const) {
    const att = buildToranaAttendant(sx, mats, petalGeo);
    att.position.set(sx * 0.86, 0.0, 0.0);
    torana.add(att);

    // 6. Coiled Golden Nagas curving up beside attendants into & curling past Chepu's claws
    torana.add(buildToranaNaga(sx, mats, petalGeo));

    // 7. Twin Sculpted Newari Makara Sea-Creatures at bottom corners of the Torana arch
    torana.add(buildToranaMakara(sx, mats, flameGeo));
  }

  // 8. Fierce Sculpted Chepu (Kirtimukha) Guardian at Apex of Tympanum
  const chepu = buildChepuKirtimukha(mats, flameGeo);
  chepu.scale.setScalar(0.96);
  chepu.position.set(0, baseY + archRy - 0.14, 0.16);
  torana.add(chepu);

  // 9. Apical Kalash / Gajur Finial seated cleanly above Chepu below architrave (local Y <= 1.56)
  const crestBracket = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 12, 8),
    mats.gildedTrimMat,
  );
  crestBracket.scale.set(1.28, 0.42, 0.88);
  crestBracket.position.set(0, baseY + archRy + 0.01, 0.19);
  torana.add(crestBracket);

  const crestFinial = buildDetailedGoldenGajur(
    0.21,
    0.072,
    mats.toranaGildedMat,
    mats.agedBronzeMat,
  );
  crestFinial.position.set(0, baseY + archRy + 0.03, 0.21);
  torana.add(crestFinial);

  return torana;
}

/**
 * Builds the richly carved Newari cusped trefoil blind-arch niche seen at ground level in both side bays,
 * featuring dark Dachi-Appa brick alcove backing, diagonal Tikijhya latticework, turned side colonnettes,
 * bronze Ashtamangala lotus medallion, sill Poorna-Kalash pitcher, and flush golden Gajur crown.
 */
function buildTrefoilBlindNiche(mats: PashupatinathPbrMaterials): THREE.Group {
  const niche = new THREE.Group();
  niche.name = 'PashupatiTrefoilBlindNiche';
  // Faces -X (width along Z = 1.28m, height along Y = 1.88m)

  const upperIntersect = (
    x1: number,
    y1: number,
    r1: number,
    x2: number,
    y2: number,
    r2: number,
  ): [number, number] => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const d = Math.hypot(dx, dy);
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const mx = x1 + (a * dx) / d;
    const my = y1 + (a * dy) / d;
    const p1x = mx - (h * dy) / d;
    const p1y = my + (h * dx) / d;
    const p2x = mx + (h * dy) / d;
    const p2y = my - (h * dx) / d;
    return p1y >= p2y ? [p1x, p1y] : [p2x, p2y];
  };

  // 1. Stepped dark timber sill + stone sub-plinth + bronze sill tray
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.11, 1.40), mats.gateDarkWoodMat);
  sill.position.set(-0.015, 0.055, 0);
  const subSill = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.07, 1.30), mats.gateDarkWoodMat);
  subSill.position.set(-0.01, 0.145, 0);
  const sillBrass = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.94), mats.agedBronzeMat);
  sillBrass.position.set(-0.04, 0.185, 0);
  niche.add(sill, subSill, sillBrass);

  const stemH = 0.96;
  const outSideX = 0.32;
  const outSideR = 0.32;
  const outTopY = stemH + 0.30;
  const outTopR = 0.34;
  const [outLX, outLY] = upperIntersect(-outSideX, stemH, outSideR, 0, outTopY, outTopR);
  const [outRX, outRY] = upperIntersect(outSideX, stemH, outSideR, 0, outTopY, outTopR);

  const inSideX = 0.30;
  const inSideR = 0.21;
  const inTopY = stemH + 0.27;
  const inTopR = 0.23;
  const [inLX, inLY] = upperIntersect(-inSideX, stemH, inSideR, 0, inTopY, inTopR);
  const [inRX, inRY] = upperIntersect(inSideX, stemH, inSideR, 0, inTopY, inTopR);

  // 2. Recessed Dachi-Appa soot brick backing shaped cleanly inside the trefoil contour
  const backShape = new THREE.Shape();
  backShape.moveTo(-(outSideX + outSideR - 0.02), 0);
  backShape.lineTo(-(outSideX + outSideR - 0.02), stemH);
  backShape.absarc(-outSideX, stemH, outSideR - 0.02, Math.PI, Math.atan2(outLY - stemH, outLX + outSideX), true);
  backShape.absarc(0, outTopY, outTopR - 0.02, Math.atan2(outLY - outTopY, outLX), Math.atan2(outRY - outTopY, outRX), true);
  backShape.absarc(outSideX, stemH, outSideR - 0.02, Math.atan2(outRY - stemH, outRX - outSideX), 0, true);
  backShape.lineTo(outSideX + outSideR - 0.02, 0);
  backShape.closePath();

  const backPanel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(backShape, { depth: 0.055, bevelEnabled: false }),
    mats.dachiAppaSootMat,
  );
  backPanel.rotation.y = -Math.PI * 0.5;
  backPanel.position.set(0.055, 0.18, 0);

  // 3. Continuous seamless cusped Newari 3-lobed arch surround
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-(outSideX + outSideR), 0);
  frameShape.lineTo(-(outSideX + outSideR), stemH);
  frameShape.absarc(-outSideX, stemH, outSideR, Math.PI, Math.atan2(outLY - stemH, outLX + outSideX), true);
  frameShape.absarc(0, outTopY, outTopR, Math.atan2(outLY - outTopY, outLX), Math.atan2(outRY - outTopY, outRX), true);
  frameShape.absarc(outSideX, stemH, outSideR, Math.atan2(outRY - stemH, outRX - outSideX), 0, true);
  frameShape.lineTo(outSideX + outSideR, 0);
  frameShape.lineTo(inSideX + inSideR, 0);
  frameShape.lineTo(inSideX + inSideR, stemH);
  frameShape.absarc(inSideX, stemH, inSideR, 0, Math.atan2(inRY - stemH, inRX - inSideX), false);
  frameShape.absarc(0, inTopY, inTopR, Math.atan2(inRY - inTopY, inRX), Math.atan2(inLY - inTopY, inLX), false);
  frameShape.absarc(-inSideX, stemH, inSideR, Math.atan2(inLY - stemH, inLX + inSideX), Math.PI, false);
  frameShape.lineTo(-(inSideX + inSideR), 0);
  frameShape.closePath();

  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  const archFrame = new THREE.Mesh(frameGeo, mats.gateDarkWoodMat);
  archFrame.rotation.y = -Math.PI * 0.5;
  archFrame.position.set(0.03, 0.18, 0);
  niche.add(backPanel, archFrame);

  // 4. Recessed Carved Diagonal Tikijhya Lattice Grille inside lower arched bay (replaces empty stucco + floating cones)
  const latticeW = 0.90;
  const latticeH = 0.88;
  const latticeCenterY = 0.62;
  const latticeTransom = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.045, latticeW + 0.04),
    mats.gateDarkWoodMat,
  );
  latticeTransom.position.set(-0.01, latticeCenterY + latticeH * 0.5, 0);
  const latticeMidRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.030, 0.035, latticeW),
    mats.gateDarkWoodMat,
  );
  latticeMidRail.position.set(-0.012, latticeCenterY, 0);
  const latticeCenterMullion = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, latticeH, 0.042),
    mats.gateDarkWoodMat,
  );
  latticeCenterMullion.position.set(-0.012, latticeCenterY, 0);
  niche.add(latticeTransom, latticeMidRail, latticeCenterMullion);

  // Clipped 45-degree crisscross diagonal wooden ribs strictly inside [-0.43..+0.43] x [0.20..1.04]
  const hh = 0.42;
  const latStep = 0.15;
  for (const dir of [-1, 1] as const) {
    const hw = dir < 0 ? 0.43 : 0.415;
    const xPos = dir < 0 ? -0.010 : 0.003;
    for (let c = -(hw + hh); c <= hw + hh; c += latStep) {
      const uFromYMin = (-hh - c) * dir;
      const uFromYMax = (hh - c) * dir;
      const u0 = Math.max(-hw, Math.min(uFromYMin, uFromYMax));
      const u1 = Math.min(hw, Math.max(uFromYMin, uFromYMax));
      if (u1 - u0 < 0.08) continue;
      const uMid = (u0 + u1) * 0.5;
      const yMid = dir * uMid + c;
      const segLen = Math.max(0.04, (u1 - u0) * Math.SQRT2 - 0.015);
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, segLen, 4),
        mats.salLatticeMat,
      );
      bar.position.set(xPos, latticeCenterY + yMid, uMid);
      bar.rotation.order = 'XYZ';
      bar.rotation.set(dir * Math.PI * 0.25, Math.PI * 0.25, 0);
      niche.add(bar);
    }
  }

  // 5. Turned Outer Ghata-Pallava Side Colonnettes flanking the trefoil surround
  const sideColPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.045, 0.03),
    new THREE.Vector2(0.030, 0.07),
    new THREE.Vector2(0.046, 0.12),
    new THREE.Vector2(0.028, 0.17),
    new THREE.Vector2(0.026, 0.56),
    new THREE.Vector2(0.042, 0.61),
    new THREE.Vector2(0.026, 0.66),
    new THREE.Vector2(0.026, 0.88),
    new THREE.Vector2(0.048, 0.94),
    new THREE.Vector2(0.044, 0.98),
    new THREE.Vector2(0.0, 0.98),
  ];
  const sideColGeo = new THREE.LatheGeometry(sideColPts, 14);
  sideColGeo.computeVertexNormals();
  for (const sz of [-1, 1] as const) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.11), mats.gateCapitalStoneMat);
    colBase.position.set(-0.048, 0.205, sz * 0.58);
    const sideCol = new THREE.Mesh(sideColGeo, mats.gateDarkWoodMat);
    sideCol.position.set(-0.048, 0.23, sz * 0.58);
    const colBand = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), mats.agedBronzeMat);
    colBand.rotation.x = Math.PI * 0.5;
    colBand.position.set(-0.048, 0.68, sz * 0.58);
    niche.add(colBase, sideCol, colBand);
  }

  // 6. Sculpted Aged-Bronze & Cast-Gold Lotus Medallion in the Upper Circular Trefoil Lobe
  const medY = 0.18 + outTopY - 0.04;
  const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 8, 22), mats.agedBronzeMat);
  medRing.rotation.y = Math.PI * 0.5;
  medRing.position.set(-0.004, medY, 0);
  const medInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 18), mats.gildedTrimMat);
  medInnerRing.rotation.y = Math.PI * 0.5;
  medInnerRing.position.set(-0.012, medY, 0);
  const medBoss = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), mats.gildedTrimMat);
  medBoss.scale.set(0.55, 1, 1);
  medBoss.position.set(-0.018, medY, 0);
  niche.add(medRing, medInnerRing, medBoss);

  const petalGeo = createSculptedLotusPetalGeo(0.058, 0.036, 0.014);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(petalGeo, p % 2 === 0 ? mats.gildedTrimMat : mats.agedBronzeMat);
    pet.position.set(-0.010, medY + Math.cos(a) * 0.072, Math.sin(a) * 0.072);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = -Math.PI * 0.5;
    pet.rotation.z = -a;
    niche.add(pet);
  }

  // 7. Grounded Brass Poorna-Kalash Vessel centered on Niche Sill
  const kalashPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.052, 0.028),
    new THREE.Vector2(0.095, 0.095),
    new THREE.Vector2(0.088, 0.145),
    new THREE.Vector2(0.036, 0.185),
    new THREE.Vector2(0.062, 0.215),
    new THREE.Vector2(0.044, 0.235),
    new THREE.Vector2(0.022, 0.285),
    new THREE.Vector2(0.0, 0.305),
  ];
  const kalashGeo = new THREE.LatheGeometry(kalashPts, 16);
  kalashGeo.computeVertexNormals();
  const kalash = new THREE.Mesh(kalashGeo, mats.gildedTrimMat);
  kalash.position.set(-0.055, 0.192, 0);
  niche.add(kalash);

  // 8. Carved Lotus Saddle + Flush Turned Golden Gajur Seated Directly on Apex Crown (zero air gap!)
  const crownTopY = 0.18 + outTopY + outTopR; // 1.78
  const apexSaddle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.095, 0.045, 12),
    mats.gateDarkWoodMat,
  );
  apexSaddle.position.set(-0.025, crownTopY - 0.005, 0);
  const apexGajur = buildDetailedGoldenGajur(
    0.26,
    0.070,
    mats.toranaGildedMat,
    mats.agedBronzeMat,
  );
  apexGajur.position.set(-0.025, crownTopY + 0.015, 0);
  niche.add(apexSaddle, apexGajur);

  return niche;
}

/**
 * Builds the projecting dark-wood carved shelf with 5 corbel brackets and smooth rounded lotus-petal cushion
 * supporting each Ganesha / Devi shrine relief.
 */
function buildCarvedDeityShelf(mats: PashupatinathPbrMaterials): THREE.Group {
  const shelf = new THREE.Group();
  const topPlank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 1.88), mats.gateDarkWoodMat);
  topPlank.position.set(-0.14, 0, 0);
  const subMolding = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.76), mats.gateDarkWoodMat);
  subMolding.position.set(-0.10, -0.09, 0);
  shelf.add(topPlank, subMolding);

  // 5 carved S-scroll bracket corbels underneath
  for (let i = -2; i <= 2; i++) {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.09), mats.gateDarkWoodMat);
    corbel.position.set(-0.10, -0.20, i * 0.38);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.gateDarkWoodMat);
    tip.position.set(-0.22, -0.24, i * 0.38);
    shelf.add(corbel, tip);
  }

  // Smooth sculpted dark-wood bolster rim + overlapping rounded multi-color lotus petals along shelf edge
  const cushionBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.06, 1.54),
    mats.gildedTrimMat,
  );
  cushionBar.position.set(-0.24, 0.075, 0);
  shelf.add(cushionBar);

  for (let i = -6; i <= 6; i++) {
    const petalMat =
      Math.abs(i) % 3 === 0
        ? mats.gateLotusPinkMat
        : Math.abs(i) % 2 === 0
          ? mats.gateIvoryMat
          : mats.gildedTrimMat;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), petalMat);
    petal.scale.set(0.65, 0.78, 1.15);
    petal.position.set(-0.31, 0.085, i * 0.115);
    shelf.add(petal);
  }
  return shelf;
}

/**
 * Builds an arched polychrome bas-relief shrine for Lord Ganesha (North bay) or Devi/Bhairav (South bay).
 */
function buildDeityBasReliefShrine(
  variant: 'ganesha' | 'devi',
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const shrine = new THREE.Group();
  // Built facing +Z; rotated -PI/2 around Y when mounted on West wall

  // 1. Arched Polychrome Bas-Relief Slab with Normalized UVs [0..1] + Sobel Bas-Relief Normal Map
  const archW = 1.48;
  const rectH = 0.85;
  const totalH = rectH + archW * 0.5;
  const archShape = new THREE.Shape();
  archShape.moveTo(-archW * 0.5, 0);
  archShape.lineTo(-archW * 0.5, rectH);
  archShape.absarc(0, rectH, archW * 0.5, Math.PI, 0, true);
  archShape.lineTo(archW * 0.5, 0);
  archShape.closePath();

  const backGeo = new THREE.ShapeGeometry(archShape, 28);
  const posAttr = backGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = backGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvAttr.setXY(i, (x + archW * 0.5) / archW, y / totalH);
  }
  uvAttr.needsUpdate = true;

  const backMesh = new THREE.Mesh(
    backGeo,
    variant === 'ganesha' ? mats.gateGaneshaReliefMat : mats.gateDeviReliefMat,
  );
  backMesh.position.z = 0.02;
  shrine.add(backMesh);

  // 2. Sculpted Golden Arched Beaded Border & Crown Finial
  const goldArchRim = new THREE.Mesh(
    new THREE.TorusGeometry(archW * 0.5 + 0.03, 0.048, 8, 28, Math.PI),
    mats.gildedTrimMat,
  );
  goldArchRim.position.set(0, rectH, 0.05);
  for (let b = 1; b < 14; b++) {
    const ang = (b / 14) * Math.PI;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), mats.gildedTrimMat);
    bead.position.set(
      Math.cos(ang) * (archW * 0.5 + 0.05),
      rectH + Math.sin(ang) * (archW * 0.5 + 0.05),
      0.065,
    );
    shrine.add(bead);
  }
  for (const sx of [-1, 1]) {
    const sideGold = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, rectH, 0.065),
      mats.gildedTrimMat,
    );
    sideGold.position.set(sx * (archW * 0.5 + 0.02), rectH * 0.5, 0.05);
    shrine.add(sideGold);
  }
  const topCrownKnob = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.18, 8),
    mats.gildedTrimMat,
  );
  topCrownKnob.position.set(0, totalH + 0.11, 0.05);
  shrine.add(goldArchRim, topCrownKnob);

  if (variant === 'devi') {
    // Sleek raised 3D Golden Trishul aligned cleanly with painted Trishul on Devi's right side
    const trishulShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.92, 8),
      mats.gildedTrimMat,
    );
    trishulShaft.position.set(0.42, 0.84, 0.045);
    trishulShaft.rotation.z = -0.06;
    const trishulArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.013, 6, 12, Math.PI),
      mats.gildedTrimMat,
    );
    trishulArc.rotation.z = Math.PI - 0.06;
    trishulArc.position.set(0.45, 1.26, 0.045);
    const trishulTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.09, 6),
      mats.gildedTrimMat,
    );
    trishulTip.position.set(0.452, 1.31, 0.045);
    trishulTip.rotation.z = -0.06;
    shrine.add(trishulShaft, trishulArc, trishulTip);
  }

  return shrine;
}

/**
 * Builds the detailed Guardian Simha Stone Lion sitting on a 3-tier carved grey stone pedestal,
 * with sculpted curly mane, roaring jaws, planted paws, and subtle ceremonial crimson/gold accents.
 */
export function buildDetailedGateSimhaLion(mats: PashupatinathPbrMaterials): THREE.Group {
  const lion = new THREE.Group();

  // 1. Ornate 3-tier Carved Newari Basalt Pedestal with Recessed Waist Medallions
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.20, 1.08), mats.gateCapitalStoneMat);
  base1.position.y = 0.10;
  base1.castShadow = true;
  base1.receiveShadow = true;

  const baseStep = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.98), mats.gateBasaltShaftMat);
  baseStep.position.y = 0.24;

  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.30, 0.84), mats.gateBasaltShaftMat);
  waist.position.y = 0.43;
  waist.castShadow = true;

  // Carved stone corner pilasters & lotus medallion reliefs on pedestal waist
  for (const sx of [-0.38, 0.38]) {
    for (const sz of [-0.38, 0.38]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.12), mats.gateCapitalStoneMat);
      p.position.set(sx, 0.43, sz);
      lion.add(p);
    }
  }
  const frontLotus = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.025, 8, 16),
    mats.gateCapitalStoneMat,
  );
  frontLotus.position.set(0, 0.43, 0.43);
  const frontBoss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mats.gateCapitalStoneMat);
  frontBoss.scale.set(1, 1, 0.5);
  frontBoss.position.set(0, 0.43, 0.44);

  const capMold = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.96), mats.gateBasaltShaftMat);
  capMold.position.y = 0.61;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.10, 1.06), mats.gateCapitalStoneMat);
  cap.position.y = 0.69;
  cap.castShadow = true;
  lion.add(base1, baseStep, waist, frontLotus, frontBoss, capMold, cap);

  // 2. Sculpted Newari Stone Simha Lion Anatomy (facing +Z locally; rotated -PI/2 around Y to face West)
  const stoneMat = mats.gateBasaltShaftMat;
  const carveMat = mats.gateCapitalStoneMat;
  const baseY = 0.74;

  // Matte pale-stone material for carved teeth & sclera (authentic stone carving, never bright white plastic)
  const carvedToothMat = mats.sandstoneCopingMat;
  const carvedEyeMat = mats.sandstoneCopingMat;
  const carvedTongueMat = mats.dachiAppaBrickMat;
  const sindoorTilakMat = mats.sindoorMat;

  // Smoothly tapered seated body profile (haunches -> narrow waist -> broad muscular chest)
  const bodyProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.30, 0.16),
    new THREE.Vector2(0.23, 0.34),
    new THREE.Vector2(0.21, 0.46),
    new THREE.Vector2(0.27, 0.62),
    new THREE.Vector2(0.24, 0.76),
    new THREE.Vector2(0.14, 0.86),
    new THREE.Vector2(0.01, 0.90),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 18), stoneMat);
  torsoMesh.rotation.x = 0.30;
  torsoMesh.position.set(0, baseY + 0.01, -0.10);
  torsoMesh.castShadow = true;
  lion.add(torsoMesh);

  // Folded muscular hind thighs & rounded rear paws resting firmly on pedestal
  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), stoneMat);
    thigh.scale.set(0.75, 1.15, 1.35);
    thigh.position.set(sx * 0.21, baseY + 0.19, -0.06);
    thigh.rotation.x = 0.35;

    const hindFoot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), stoneMat);
    hindFoot.scale.set(0.78, 0.48, 1.35);
    hindFoot.position.set(sx * 0.22, baseY + 0.04, 0.06);
    lion.add(thigh, hindFoot);
  }

  // Layered spiral stone chest curls & carved pendant bell medallion
  for (let row = 0; row < 3; row++) {
    const ry = baseY + 0.36 + row * 0.13;
    const rz = 0.19 - row * 0.015;
    const count = 4 - (row % 2);
    for (let k = 0; k < count; k++) {
      const cx = (k - (count - 1) * 0.5) * 0.105;
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.021, 8, 14), carveMat);
      curl.position.set(cx, ry, rz);
      curl.rotation.y = cx * 1.4;
      const curlCore = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), stoneMat);
      curlCore.position.set(cx, ry, rz + 0.008);
      lion.add(curl, curlCore);
    }
  }
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 8, 18), carveMat);
  neckCollar.rotation.x = Math.PI * 0.42;
  neckCollar.position.set(0, baseY + 0.65, 0.15);
  const bellPendant = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), carveMat);
  bellPendant.position.set(0, baseY + 0.61, 0.31);
  lion.add(neckCollar, bellPendant);

  // Muscular forelegs with sculpted shoulders, elbows, stone anklets & rounded paws + 4 carved toes
  for (const sx of [-1, 1]) {
    const xPos = sx * 0.18;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), stoneMat);
    shoulder.scale.set(0.85, 1.15, 1.0);
    shoulder.position.set(xPos, baseY + 0.50, 0.19);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.28, 12), stoneMat);
    upperArm.position.set(xPos, baseY + 0.36, 0.22);
    upperArm.rotation.x = -0.14;

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.064, 0.28, 12), stoneMat);
    forearm.position.set(xPos, baseY + 0.16, 0.24);

    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 14), carveMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(xPos, baseY + 0.09, 0.24);

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 8), stoneMat);
    pawPad.scale.set(0.92, 0.42, 1.05);
    pawPad.position.set(xPos, baseY + 0.032, 0.28);

    // 4 carved stone toes & rounded claws on each forepaw
    for (let t = -1.5; t <= 1.5; t += 1) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.08, 8), carveMat);
      toe.rotation.x = Math.PI * 0.44;
      toe.position.set(xPos + t * 0.036, baseY + 0.028, 0.36);
      const toeTip = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), carveMat);
      toeTip.position.set(xPos + t * 0.036, baseY + 0.022, 0.398);
      lion.add(toe, toeTip);
    }
    lion.add(shoulder, upperArm, forearm, anklet, pawPad);
  }

  // 3. Monolithic Chiseled Newari Lion Head & Face (100% smooth sculpted organic curves, zero boxes!)
  const headY = baseY + 0.85;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 22, 18), stoneMat);
  cranium.scale.set(1.04, 0.96, 0.98);
  cranium.position.set(0, headY, 0.165);

  // Tapered curved stone nasal bridge sloping seamlessly from forehead into wide feline nose pad
  const noseBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.056, 0.135, 14),
    stoneMat,
  );
  noseBridge.rotation.x = -0.34;
  noseBridge.scale.set(1.05, 1.0, 0.85);
  noseBridge.position.set(0, headY + 0.018, 0.335);

  // Broad rounded feline stone nose tip + carved dark nostril hollows
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), carveMat);
  noseTip.scale.set(1.22, 0.72, 0.88);
  noseTip.position.set(0, headY - 0.036, 0.382);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), mats.wroughtIronMat);
    nostril.scale.set(1.2, 0.8, 0.8);
    nostril.position.set(sx * 0.028, headY - 0.044, 0.418);
    lion.add(nostril);
  }

  // Sculpted rounded cheekbone jowls + plump twin feline whisker-muzzle cushions
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), stoneMat);
    cheek.scale.set(0.95, 0.84, 1.0);
    cheek.position.set(sx * 0.105, headY - 0.038, 0.27);

    const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), stoneMat);
    muzzlePad.scale.set(1.08, 0.72, 1.02);
    muzzlePad.position.set(sx * 0.056, headY - 0.075, 0.342);
    lion.add(cheek, muzzlePad);
  }

  // Dark recessed mouth cavity & curved sculpted lower jaw + carved bearded chin curls
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), mats.wroughtIronMat);
  mouthCavity.scale.set(1.05, 0.55, 0.85);
  mouthCavity.position.set(0, headY - 0.115, 0.33);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), stoneMat);
  lowerJaw.scale.set(1.04, 0.50, 1.02);
  lowerJaw.rotation.x = 0.22;
  lowerJaw.position.set(0, headY - 0.158, 0.325);

  const chinLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.066, 0.024, 8, 14, Math.PI),
    carveMat,
  );
  chinLip.rotation.z = Math.PI;
  chinLip.rotation.x = -0.35;
  chinLip.position.set(0, headY - 0.145, 0.345);

  // Subtle matte dark-terracotta stone tongue inside mouth cavity
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), carvedTongueMat);
  tongue.scale.set(1.05, 0.42, 1.25);
  tongue.position.set(0, headY - 0.128, 0.355);

  // Matte honed stone canines & 4 carved front incisors
  for (const sx of [-1, 1]) {
    const upperFang = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.015, 0.044, 10), carvedToothMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sx * 0.056, headY - 0.105, 0.388);
    const lowerFang = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.013, 0.038, 10), carvedToothMat);
    lowerFang.position.set(sx * 0.046, headY - 0.132, 0.382);
    lion.add(upperFang, lowerFang);
  }
  for (let t = -1.5; t <= 1.5; t += 1) {
    const incisor = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), carvedToothMat);
    incisor.scale.set(0.85, 1.25, 0.75);
    incisor.position.set(t * 0.020, headY - 0.098, 0.392);
    lion.add(incisor);
  }

  // Carved S-scroll Brow Ridges, Almond Stone Eyelids, Stone Eyes & Cheek Whisker Scrolls
  for (const sx of [-1, 1]) {
    // S-curved chiseled brow ridge sweeping cleanly over each eye
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.025, headY + 0.072, 0.355),
      new THREE.Vector3(sx * 0.082, headY + 0.098, 0.348),
      new THREE.Vector3(sx * 0.145, headY + 0.082, 0.305),
    ]);
    const browRidge = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.021, 8, false), carveMat);

    // Carved upper & lower stone eyelid rims framing almond stone eye
    const upperLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.038, 0.011, 6, 12, Math.PI),
      carveMat,
    );
    upperLid.position.set(sx * 0.088, headY + 0.042, 0.335);
    upperLid.rotation.z = sx * -0.15;

    const lowerLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI),
      carveMat,
    );
    lowerLid.position.set(sx * 0.088, headY + 0.046, 0.332);
    lowerLid.rotation.z = Math.PI - sx * 0.15;

    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.031, 12, 10), carvedEyeMat);
    eyeBall.scale.set(1.12, 0.68, 0.65);
    eyeBall.position.set(sx * 0.088, headY + 0.044, 0.326);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), carveMat);
    iris.scale.set(1, 1, 0.65);
    iris.position.set(sx * 0.088, headY + 0.044, 0.342);

    // Sculpted S-scroll feline whisker curl sweeping along cheek
    const whiskerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.095, headY - 0.068, 0.365),
      new THREE.Vector3(sx * 0.152, headY - 0.062, 0.335),
      new THREE.Vector3(sx * 0.185, headY - 0.095, 0.285),
      new THREE.Vector3(sx * 0.155, headY - 0.125, 0.268),
    ]);
    const whisker = new THREE.Mesh(new THREE.TubeGeometry(whiskerCurve, 14, 0.016, 8, false), carveMat);

    // Sculpted rounded lion ear with dark concave inner hollow (zero sharp cones!)
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), stoneMat);
    earOuter.scale.set(0.78, 1.12, 0.48);
    earOuter.position.set(sx * 0.182, headY + 0.145, 0.155);
    earOuter.rotation.z = -sx * 0.38;
    const earHollow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), carveMat);
    earHollow.scale.set(0.75, 1.0, 0.45);
    earHollow.position.set(sx * 0.178, headY + 0.140, 0.172);
    earHollow.rotation.z = -sx * 0.38;

    lion.add(browRidge, upperLid, lowerLid, eyeBall, iris, whisker, earOuter, earHollow);
  }
  lion.add(cranium, noseBridge, noseTip, mouthCavity, lowerJaw, chinLip, tongue);

  // 4. Lush Two-Tier Carved Newari Spiral Rosette Mane Curls + Crown Lotus Crest
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cx = Math.cos(a) * 0.215;
    const cy = headY + Math.sin(a) * 0.21;
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.023, 8, 14), carveMat);
    curl.position.set(cx, cy, 0.145);
    curl.rotation.y = Math.cos(a) * 0.38;
    const curlBoss = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), stoneMat);
    curlBoss.position.set(cx, cy, 0.155);
    lion.add(curl, curlBoss);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const bx = Math.cos(a) * 0.245;
    const by = headY - 0.03 + Math.sin(a) * 0.225;
    const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.024, 8, 12), stoneMat);
    backRing.position.set(bx, by, 0.045);
    backRing.rotation.y = Math.cos(a) * 0.55;
    const backBoss = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), carveMat);
    backBoss.position.set(bx, by, 0.055);
    lion.add(backRing, backBoss);
  }

  // Carved 3-lobe rounded stone crown medallion & delicate flush matte vermilion tilak
  for (const [ox, oy, s] of [[0, 0.245, 1.0], [-0.042, 0.225, 0.72], [0.042, 0.225, 0.72]]) {
    const crestPetal = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 10, 8), carveMat);
    crestPetal.scale.set(0.85, 1.25, 0.65);
    crestPetal.position.set(ox, headY + oy, 0.175);
    lion.add(crestPetal);
  }
  const tika = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), sindoorTilakMat);
  tika.scale.set(0.85, 1.2, 0.45);
  tika.position.set(0, headY + 0.115, 0.352);

  // S-curved sculpted tail rising up the back with carved lotus tuft
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, baseY + 0.10, -0.33),
    new THREE.Vector3(0.16, baseY + 0.30, -0.40),
    new THREE.Vector3(0.10, baseY + 0.56, -0.28),
    new THREE.Vector3(0.02, baseY + 0.66, -0.20),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.034, 8, false), stoneMat);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), carveMat);
  tailTuft.scale.set(0.85, 1.35, 0.85);
  tailTuft.position.set(0.02, baseY + 0.70, -0.19);
  tailTuft.rotation.x = 0.4;

  lion.add(tika, tail, tailTuft);
  return lion;
}

/**
 * Builds the 3D Sculpted Blue Lord Shiva standing in front of the Kailash & Ganga tableau,
 * complete with four arms, tall golden Trishul, tiger-skin dhoti, crescent moon & Rudraksha garland.
 */
function buildSculptedUpperShivaFigure(mats: PashupatinathPbrMaterials): THREE.Group {
  const shiva = new THREE.Group();
  // Built facing +Z; subtle gleaming 3D gilded relief accents aligned to the detailed painted Shiva tableau

  // Tall slender 3D Golden Trishul (aligned with pixel x=654 on 2.40m plane -> x = +0.335m)
  const trishulPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, 1.82, 8),
    mats.gildedTrimMat,
  );
  trishulPole.position.set(0.335, 1.14, 0.02);

  const trishulCenter = new THREE.Mesh(
    new THREE.ConeGeometry(0.036, 0.19, 8),
    mats.gildedTrimMat,
  );
  trishulCenter.position.set(0.335, 2.11, 0.02);

  const trishulArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.016, 6, 14, Math.PI),
    mats.gildedTrimMat,
  );
  trishulArc.rotation.z = Math.PI;
  trishulArc.position.set(0.335, 2.02, 0.02);

  // Subtle 3D Golden Damaru drum & Kamandalu pot
  const damaruTop = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.06, 8), mats.gildedTrimMat);
  damaruTop.rotation.x = Math.PI;
  damaruTop.position.set(0.335, 1.77, 0.028);
  const damaruBot = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.06, 8), mats.gildedTrimMat);
  damaruBot.position.set(0.335, 1.71, 0.028);

  const kamandalu = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.gildedTrimMat);
  kamandalu.scale.set(0.95, 1.1, 0.48);
  kamandalu.position.set(0.375, 1.66, 0.025);

  shiva.add(trishulPole, trishulCenter, trishulArc, damaruTop, damaruBot, kamandalu);
  return shiva;
}

/**
 * Builds a continuous sculpted 3D Golden Devanagari ॐ (Om) emblem for the upper sky-blue gable.
 */
function build3DGoldenOmEmblem(goldMat: THREE.Material): THREE.Group {
  const om = new THREE.Group();
  // Built facing +Z using smooth continuous CatmullRomCurve3 strokes with rounded end-caps

  const addStroke = (pts: Array<[number, number]>, radius: number, segments = 32) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 10, false), goldMat);
    const startCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), goldMat);
    startCap.position.set(pts[0][0], pts[0][1], 0);
    const endCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), goldMat);
    endCap.position.set(pts[pts.length - 1][0], pts[pts.length - 1][1], 0);
    om.add(tube, startCap, endCap);
  };

  // Left double-bowl "३" body of Devanagari Om
  addStroke(
    [
      [-0.22, 0.17],
      [-0.08, 0.27],
      [0.04, 0.16],
      [-0.09, 0.03],
      [0.06, -0.07],
      [0.01, -0.24],
      [-0.17, -0.27],
      [-0.29, -0.14],
    ],
    0.046,
    40,
  );

  // Sweeping right auspicious tail of Om emerging from waist
  addStroke(
    [
      [-0.07, 0.03],
      [0.10, 0.07],
      [0.27, 0.03],
      [0.33, -0.12],
      [0.24, -0.25],
      [0.14, -0.20],
    ],
    0.042,
    30,
  );

  // Upward-curving Chandrabindu crescent & Bindu dot above
  addStroke(
    [
      [-0.03, 0.35],
      [0.12, 0.28],
      [0.27, 0.35],
    ],
    0.028,
    18,
  );

  const bindu = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), goldMat);
  bindu.scale.set(1, 1, 0.65);
  bindu.position.set(0.12, 0.44, 0);
  om.add(bindu);

  return om;
}

interface ScrollworkSharedGeos {
  balusterGeo: THREE.LatheGeometry;
  carvedLeafGeo: THREE.ExtrudeGeometry;
  petalGeo: THREE.ExtrudeGeometry;
}

let cachedScrollGeos: ScrollworkSharedGeos | null = null;

function getScrollworkSharedGeos(): ScrollworkSharedGeos {
  if (cachedScrollGeos) return cachedScrollGeos;

  // Turned Newari Sal-wood balustrade spindle (unit height 1.0 centered at Y=0 -> [-0.5..+0.5])
  const balusterGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, -0.50),
      new THREE.Vector2(0.032, -0.50),
      new THREE.Vector2(0.036, -0.42),
      new THREE.Vector2(0.020, -0.34),
      new THREE.Vector2(0.038, -0.18),
      new THREE.Vector2(0.042, -0.06),
      new THREE.Vector2(0.022, 0.05),
      new THREE.Vector2(0.035, 0.16),
      new THREE.Vector2(0.020, 0.28),
      new THREE.Vector2(0.034, 0.40),
      new THREE.Vector2(0.032, 0.50),
      new THREE.Vector2(0.004, 0.50),
    ],
    12,
  );
  balusterGeo.computeVertexNormals();

  // Carved beveled acanthus leaf curving out from vine stem (in YZ plane facing +X/-X)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.032, 0.015, 0.045, 0.055);
  leafShape.quadraticCurveTo(0.028, 0.095, 0, 0.125);
  leafShape.quadraticCurveTo(-0.028, 0.095, -0.045, 0.055);
  leafShape.quadraticCurveTo(-0.032, 0.015, 0, 0);
  const carvedLeafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 6,
  });
  carvedLeafGeo.translate(0, 0, -0.014);
  carvedLeafGeo.rotateY(Math.PI * 0.5);
  carvedLeafGeo.computeVertexNormals();

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.022, 0.014, 0.018, 0.038);
  petalShape.quadraticCurveTo(0.006, 0.056, 0, 0.064);
  petalShape.quadraticCurveTo(-0.006, 0.056, -0.018, 0.038);
  petalShape.quadraticCurveTo(-0.022, 0.014, 0, 0);
  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 5,
  });
  petalGeo.translate(0, 0, -0.009);
  petalGeo.rotateY(Math.PI * 0.5);
  petalGeo.computeVertexNormals();

  cachedScrollGeos = { balusterGeo, carvedLeafGeo, petalGeo };
  return cachedScrollGeos;
}

/**
 * Builds an ornate, museum-grade carved Newari Sal-wood & Aged-Bronze openwork scrollwork panel
 * for the Paschim Dwar upper veranda balustrades & sub-eave bargeboards.
 * Uses continuous closed Catmull-Rom vine scrolls with capped volute buds, sculpted acanthus leaves,
 * turned divider balusters, diagonal lattice framing, and 8-petal bronze floral medallions.
 */
function buildOpenworkScrollworkPanel(
  width: number,
  height: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const panel = new THREE.Group();
  panel.name = 'OpenworkScrollworkPanel';
  const geos = getScrollworkSharedGeos();

  // Spans along Z (width) and Y (height)
  const railH = 0.052;
  const trimH = 0.024;
  const stileW = 0.048;

  // Molded double-stepped top & bottom timber frame rails (embed cleanly into stone parapet rails)
  for (const sy of [-1, 1] as const) {
    const outerRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, railH, width),
      mats.gateDarkWoodMat,
    );
    outerRail.position.y = sy * (height * 0.5 - railH * 0.5);

    const innerTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, trimH, Math.max(0.1, width - stileW * 1.4)),
      mats.carvedSalWoodMat,
    );
    innerTrim.position.y = sy * (height * 0.5 - railH - trimH * 0.45);
    panel.add(outerRail, innerTrim);
  }

  // Vertical end stiles + bronze corner gusset bosses
  for (const sz of [-1, 1] as const) {
    const stile = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, height - 0.02, stileW),
      mats.gateDarkWoodMat,
    );
    stile.position.z = sz * (width * 0.5 - stileW * 0.5);
    panel.add(stile);

    for (const sy of [-1, 1] as const) {
      const cornerBoss = new THREE.Mesh(
        new THREE.SphereGeometry(0.020, 8, 6),
        mats.agedBronzeMat,
      );
      cornerBoss.scale.set(2.8, 1.0, 1.0);
      cornerBoss.position.set(0, sy * (height * 0.5 - railH * 0.5), sz * (width * 0.5 - stileW * 0.5));
      panel.add(cornerBoss);
    }
  }

  const innerW = Math.max(0.24, width - stileW * 2);
  const innerH = Math.max(0.18, height - (railH + trimH) * 2);
  const count = Math.max(2, Math.round(innerW / 0.48));
  const bayW = innerW / count;

  // Turned vertical baluster dividers between scroll medallions
  for (let b = 1; b < count; b++) {
    const bz = -innerW * 0.5 + b * bayW;
    const baluster = new THREE.Mesh(geos.balusterGeo, mats.carvedSalWoodMat);
    baluster.scale.set(1.0, innerH + 0.02, 1.0);
    baluster.position.set(0, 0, bz);
    for (const ryOff of [-innerH * 0.34, 0, innerH * 0.34]) {
      const balRing = new THREE.Mesh(
        new THREE.TorusGeometry(ryOff === 0 ? 0.038 : 0.030, 0.008, 6, 12),
        mats.agedBronzeMat,
      );
      balRing.rotation.x = Math.PI * 0.5;
      balRing.position.set(0, ryOff, bz);
      panel.add(balRing);
    }
    panel.add(baluster);
  }

  // Symmetrical carved interlocking vine-scroll medallions inside each bay
  const rx = Math.min(bayW * 0.36, innerH * 0.42);
  const ry = innerH * 0.38;
  const leafScale = Math.min(1.0, innerH / 0.36);

  for (let i = 0; i < count; i++) {
    const cz = -innerW * 0.5 + (i + 0.5) * bayW;
    const bayGroup = new THREE.Group();
    bayGroup.position.set(0, 0, cz);

    // 1. Subtle diamond cross-lattice frame rails anchored cleanly into top/bottom inner trims
    const diagHalfW = bayW * 0.46;
    const diagHalfH = innerH * 0.50;
    const diagLen = Math.hypot(diagHalfW * 2, diagHalfH * 2);
    const diagAng = Math.atan2(diagHalfW, diagHalfH);
    for (const sgn of [-1, 1] as const) {
      const diagBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, diagLen, 0.024),
        mats.gateDarkWoodMat,
      );
      diagBar.rotation.x = sgn * diagAng;
      bayGroup.add(diagBar);
    }

    // 2. Continuous interlocking S-scroll carved timber vine (left-to-right spiral curls, ZERO open ends!)
    const flip = i % 2 === 0 ? 1 : -1;
    const vineCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, flip * ry * 0.22, -rx * 0.52),
      new THREE.Vector3(0, flip * ry * 0.88, -rx * 0.92),
      new THREE.Vector3(0, flip * ry * 0.95, -rx * 0.25),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -flip * ry * 0.95, rx * 0.25),
      new THREE.Vector3(0, -flip * ry * 0.88, rx * 0.92),
      new THREE.Vector3(0, -flip * ry * 0.22, rx * 0.52),
    ]);
    const vineA = new THREE.Mesh(
      new THREE.TubeGeometry(vineCurveA, 22, 0.023, 8, false),
      mats.gateDarkWoodMat,
    );

    const vineCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -flip * ry * 0.72, -rx * 0.86),
      new THREE.Vector3(0, -flip * ry * 0.92, -rx * 0.28),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, flip * ry * 0.92, rx * 0.28),
      new THREE.Vector3(0, flip * ry * 0.72, rx * 0.86),
    ]);
    const vineB = new THREE.Mesh(
      new THREE.TubeGeometry(vineCurveB, 18, 0.018, 8, false),
      mats.gateDarkWoodMat,
    );
    bayGroup.add(vineA, vineB);

    // 3. Capped carved volute lotus-bud finials at every scroll curl termination (eliminates hollow ends!)
    const budCoords: Array<[number, number]> = [
      [flip * ry * 0.22, -rx * 0.52],
      [-flip * ry * 0.22, rx * 0.52],
      [-flip * ry * 0.72, -rx * 0.86],
      [flip * ry * 0.72, rx * 0.86],
    ];
    for (const [by, bz] of budCoords) {
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 6), mats.carvedSalWoodMat);
      bud.scale.set(1.4, 1.0, 1.0);
      bud.position.set(0, by, bz);
      const eyeDot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), mats.agedBronzeMat);
      eyeDot.scale.set(2.5, 1.0, 1.0);
      eyeDot.position.set(0, by, bz);
      bayGroup.add(bud, eyeDot);
    }

    // 4. Four sculpted carved Sal-wood acanthus foliage leaves fanning outward from the vine center
    for (const [ly, lz, rotX] of [
      [ry * 0.42, -rx * 0.28, 0.58],
      [ry * 0.42, rx * 0.28, -0.58],
      [-ry * 0.42, -rx * 0.28, Math.PI - 0.58],
      [-ry * 0.42, rx * 0.28, Math.PI + 0.58],
    ] as Array<[number, number, number]>) {
      const leaf = new THREE.Mesh(geos.carvedLeafGeo, mats.carvedSalWoodMat);
      leaf.scale.set(1.3, leafScale * 0.94, leafScale * 0.94);
      leaf.position.set(0, ly * 0.5, lz * 0.5);
      leaf.rotation.x = rotX;
      bayGroup.add(leaf);
    }

    // 5. Central 8-petal carved Aged-Bronze & Cast-Gold Padma Rosette Medallion
    const medRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.058 * leafScale, 0.012, 8, 16),
      mats.agedBronzeMat,
    );
    medRing.rotation.y = Math.PI * 0.5;
    const medCenter = new THREE.Mesh(
      new THREE.SphereGeometry(0.029 * leafScale, 10, 8),
      mats.gildedTrimMat,
    );
    medCenter.scale.set(1.9, 1.0, 1.0);
    bayGroup.add(medRing, medCenter);

    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(geos.petalGeo, mats.carvedSalWoodMat);
      pet.scale.set(1.35, leafScale * 0.74, leafScale * 0.74);
      pet.position.set(0, Math.cos(pa) * 0.022 * leafScale, Math.sin(pa) * 0.022 * leafScale);
      pet.rotation.x = pa;
      bayGroup.add(pet);
    }

    panel.add(bayGroup);
  }

  return panel;
}

/**
 * Builds a hollow open arched gallery veranda bay (spanning Z = 2.65..5.65 on either side of the central shrine)
 * with cream pilasters, wide elliptical open arch spandrel, dark-wood curved arch trim & corner brackets,
 * and open interior ceiling rafters visible from outside.
 */
function buildOpenVerandaWing(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const wing = new THREE.Group();
  // Local coordinates relative to westGate center:
  // Wing spans Z from sideSign*2.55 to sideSign*5.55 (center Z = sideSign*4.05, span = 3.0m)
  // Y spans from 6.20 (veranda floor) to 9.45 (roof eave beam)
  const centerZ = sideSign * 4.05;
  const xFront = -1.78;
  const xBack = 1.62;
  const floorY = 6.20;
  const colHeight = 3.22;

  // Veranda stone/cream floor deck
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(3.75, 0.16, 3.15),
    mats.gateStuccoMat,
  );
  deck.position.set(-0.08, floorY + 0.08, centerZ);
  deck.receiveShadow = true;
  wing.add(deck);

  // Outer corner columns (Front & Back at Z = sideSign * 5.42) + Rear inner column (Z = sideSign * 2.68)
  for (const [cx, cz] of [
    [xFront, sideSign * 5.42],
    [xBack, sideSign * 5.42],
    [xBack, sideSign * 2.68],
  ] as Array<[number, number]>) {
    const col = buildUpperVerandaColumn(colHeight, 0.17, mats);
    col.position.set(cx, floorY + 0.16, cz);
    wing.add(col);
  }

  // Front & Back Wide Semi-Elliptical Open Arch Spandrels (spanning 2.60m clear width)
  const spandrelW = 2.62;
  const spandrelH = 1.38;
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-spandrelW * 0.5, 0);
  spandrelShape.lineTo(-spandrelW * 0.5, spandrelH);
  spandrelShape.lineTo(spandrelW * 0.5, spandrelH);
  spandrelShape.lineTo(spandrelW * 0.5, 0);
  // Carve semi-elliptical arch cutout
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    const px = Math.cos(a) * (spandrelW * 0.5);
    const py = Math.sin(a) * (spandrelH * 0.80);
    spandrelShape.lineTo(px, py);
  }
  spandrelShape.closePath();

  const spandrelGeo = new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 0.24,
    bevelEnabled: false,
  });

  for (const fx of [xFront - 0.12, xBack - 0.12]) {
    const archWall = new THREE.Mesh(spandrelGeo, mats.gateStuccoMat);
    archWall.rotation.y = Math.PI * 0.5;
    archWall.position.set(fx, floorY + 2.02, centerZ);
    archWall.castShadow = true;
    wing.add(archWall);

    // Dark curved arch trim band along inner arch curve
    const archTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      archTrimPts.push(
        new THREE.Vector3(
          fx + 0.12,
          floorY + 2.02 + Math.sin(a) * (spandrelH * 0.80),
          centerZ + Math.cos(a) * (spandrelW * 0.49),
        ),
      );
    }
    const archTrim = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archTrimPts), 18, 0.055, 6, false),
      mats.gateDarkWoodMat,
    );
    wing.add(archTrim);
  }

  // Side Outer Arch (on Z = sideSign * 5.42 spanning between xFront & xBack)
  const sideSpan = xBack - xFront - 0.28;
  const sideSpandrel = new THREE.Shape();
  sideSpandrel.moveTo(-sideSpan * 0.5, 0);
  sideSpandrel.lineTo(-sideSpan * 0.5, spandrelH);
  sideSpandrel.lineTo(sideSpan * 0.5, spandrelH);
  sideSpandrel.lineTo(sideSpan * 0.5, 0);
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    sideSpandrel.lineTo(Math.cos(a) * (sideSpan * 0.5), Math.sin(a) * (spandrelH * 0.78));
  }
  sideSpandrel.closePath();
  const sideArchMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sideSpandrel, { depth: 0.22, bevelEnabled: false }),
    mats.gateStuccoMat,
  );
  sideArchMesh.position.set(-0.08, floorY + 2.02, sideSign * 5.42 - 0.11);
  wing.add(sideArchMesh);

  // Balcony Balustrade Parapet on Front & Back (Y = 6.36 .. 7.21) — aligned proud piers + zero air gaps!
  for (const bx of [xFront, xBack]) {
    const lowerCurb = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 3.14),
      mats.gateStuccoMat,
    );
    lowerCurb.position.set(bx, floorY + 0.25, sideSign * 4.00); // Y: 6.36 .. 6.54, Z: 2.43 .. 5.57

    const sillCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.045, 3.16),
      mats.gateDarkWoodMat,
    );
    sillCap.position.set(bx, floorY + 0.34, sideSign * 4.00); // Y: 6.5175 .. 6.5625

    const topRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.14, 3.16),
      mats.gateStuccoMat,
    );
    topRail.position.set(bx, floorY + 0.90, sideSign * 4.00); // Y: 7.03 .. 7.17

    const topCoping = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.04, 3.18),
      mats.gateDarkWoodMat,
    );
    topCoping.position.set(bx, floorY + 0.99, sideSign * 4.00); // Y: 7.17 .. 7.21

    // Proud masonry piers (X=0.36 > topRail 0.30 & column shaft 0.34 -> zero coplanar faces & zero shaft clip!)
    // Inner Pier (2.41..2.91, touches central core), Mid Pier (3.93..4.17), End Pier (5.15..5.61)
    for (const [pz, pw] of [
      [sideSign * 2.66, 0.50],
      [sideSign * 4.05, 0.24],
      [sideSign * 5.38, 0.46],
    ] as Array<[number, number]>) {
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.805, pw),
        mats.gateStuccoMat,
      );
      pier.position.set(bx, floorY + 0.5625, pz);
      const pierCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.065, pw + 0.04),
        mats.gateDarkWoodMat,
      );
      pierCap.position.set(bx, floorY + 0.985, pz);
      wing.add(pier, pierCap);
    }

    // Openwork carved wood scrollwork panels embedded cleanly inside sillCap (6.54) & topRail (7.05)!
    const scrollA = buildOpenworkScrollworkPanel(1.04, 0.56, mats);
    scrollA.position.set(bx, floorY + 0.60, sideSign * 3.42); // spans 2.90 .. 3.94
    const scrollB = buildOpenworkScrollworkPanel(1.00, 0.56, mats);
    scrollB.position.set(bx, floorY + 0.60, sideSign * 4.66); // spans 4.16 .. 5.16

    wing.add(lowerCurb, sillCap, topRail, topCoping, scrollA, scrollB);
  }

  // Dark Timber Ceiling Rafters inside the open veranda
  for (let rx = -1.4; rx <= 1.3; rx += 0.68) {
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.12, 3.0),
      mats.gateDarkWoodMat,
    );
    rafter.position.set(rx, floorY + 3.16, centerZ);
    wing.add(rafter);
  }

  return wing;
}

/**
 * Builds a custom stepped sweeping pagoda roof geometry matching the Paschim Dwar silhouette:
 * central peaked gable over the Om pediment flaring into upturned wing eaves with crimson fascia rim.
 */
function buildSweepingGateMainRoof(mats: PashupatinathPbrMaterials): THREE.Group {
  const roof = new THREE.Group();
  // Spans Z in [-6.35 .. +6.35], X in [-2.65 .. +2.55]
  // Central gable peak at Z=0, Y=11.02; central shoulder at |Z|=2.45, Y=9.58; wing tips upturned to Y=9.76 at |Z|=6.35!

  const zNodes = [-6.35, -5.65, -2.55, 0.0, 2.55, 5.65, 6.35];
  const xNodes = [-2.65, -1.75, 0.0, 1.75, 2.55];

  const getRidgeY = (z: number): number => {
    const az = Math.abs(z);
    if (az <= 2.55) {
      // Steep triangular gable over the Om pediment
      return 11.05 - (az / 2.55) * 1.25;
    }
    if (az <= 5.65) {
      return 9.80 - ((az - 2.55) / 3.10) * 0.10;
    }
    // Graceful Nepali upturned eave tip
    return 9.70 + ((az - 5.65) / 0.70) * 0.18;
  };

  const getRoofY = (x: number, z: number): number => {
    const az = Math.abs(z);
    const ridgeY = getRidgeY(z);
    const ax = Math.abs(x);
    if (az <= 2.55) {
      // Central gabled block pitches gently along X from center ridge outward
      return ridgeY - (ax / 2.65) * 0.34;
    }
    // Side wing roofs slope down toward front/back eaves AND slightly rise at corners
    const eaveDrop = (ax / 2.65) * 0.38;
    const cornerLift = ax > 1.7 && az > 5.4 ? 0.14 : 0;
    return ridgeY - eaveDrop + cornerLift;
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const nx = xNodes.length;
  const nz = zNodes.length;

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = xNodes[ix];
      const z = zNodes[iz];
      const y = getRoofY(x, z);
      positions.push(x, y, z);
      uvs.push((z + 6.35) / 12.7, (x + 2.65) / 5.2);
    }
  }
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = iz * nx + ix;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roofGeo.setIndex(indices);
  roofGeo.computeVertexNormals();

  const roofTop = new THREE.Mesh(roofGeo, mats.gateRoofSheetMat);
  roofTop.castShadow = true;
  roofTop.receiveShadow = true;
  roof.add(roofTop);

  // Dark Timber Under-Roof Soffit Plate (offset -0.07m below top sheet, downward-facing normals)
  const soffitGeo = roofGeo.clone();
  const soffitPos = soffitGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < soffitPos.count; i++) {
    soffitPos.setY(i, soffitPos.getY(i) - 0.07);
  }
  const soffitIdx = soffitGeo.getIndex();
  if (soffitIdx) {
    for (let i = 0; i < soffitIdx.count; i += 3) {
      const b = soffitIdx.getX(i + 1);
      const c = soffitIdx.getX(i + 2);
      soffitIdx.setX(i + 1, c);
      soffitIdx.setX(i + 2, b);
    }
    soffitIdx.needsUpdate = true;
  }
  soffitGeo.computeVertexNormals();
  const roofSoffit = new THREE.Mesh(soffitGeo, mats.gateDarkWoodMat);
  roof.add(roofSoffit);

  // Crimson-Red Pagoda Eave Fascia Border & Carved Dark-Wood Scrollwork along West & East Eaves
  for (const ex of [-2.63, 2.53]) {
    const fasciaPts: THREE.Vector3[] = [];
    for (const z of zNodes) {
      fasciaPts.push(new THREE.Vector3(ex, getRoofY(ex, z) - 0.03, z));
    }
    const fasciaPipe = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fasciaPts), 28, 0.065, 6, false),
      mats.crimsonTrimMat,
    );
    roof.add(fasciaPipe);

    // Sub-eave carved dark-wood decorative scrollwork panels along wing eaves
    for (const sz of [-1, 1]) {
      const eaveScroll = buildOpenworkScrollworkPanel(2.85, 0.34, mats);
      eaveScroll.position.set(ex + (ex < 0 ? 0.16 : -0.16), 9.26, sz * 4.05);
      roof.add(eaveScroll);
    }
  }

  // Side outer gable bargeboards at Z = ±6.32 with upturned finials
  for (const sz of [-1, 1]) {
    const sidePts = xNodes.map((x) => new THREE.Vector3(x, getRoofY(x, sz * 6.32) - 0.03, sz * 6.32));
    const sideRim = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sidePts), 12, 0.065, 6, false),
      mats.crimsonTrimMat,
    );
    roof.add(sideRim);

    // Ornate corner fretwork eave pendants (matching the stepped key pattern on photo corners)
    for (const fx of [-2.35, 2.25]) {
      const fret = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.32, 0.56),
        mats.gateDarkWoodMat,
      );
      fret.position.set(fx, 9.32, sz * 5.82);
      roof.add(fret);
    }
  }

  return roof;
}

/**
 * Builds the Upper Clerestory Cupola with crisp black-wood crisscross Tikijhya lattice grilles,
 * flared pagoda cap roof, and the iconic Triple Golden Gajur (Tri-Kalash) spire!
 */
function buildUpperCupolaAndTripleGajur(mats: PashupatinathPbrMaterials): THREE.Group {
  const cupola = new THREE.Group();
  const baseY = 10.65;
  const winCenterY = 11.30; // cleanly above main roof ridge peak (10.87 at X=±1.425)

  // 1. Cream Clerestory Box Frame — skirt extends seamlessly down to Y=9.38 inside the central gable
  //    so zero air gap ever appears where the pitched main roof slopes away along Z and X.
  const coreBottomY = 9.38;
  const coreTopY = baseY + 1.18; // 11.83
  const coreH = coreTopY - coreBottomY;
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, coreH, 4.65),
    mats.gateStuccoMat,
  );
  core.position.set(0, coreBottomY + coreH * 0.5, 0);
  core.castShadow = true;
  cupola.add(core);

  // Helper: adds a framed Tikijhya lattice window with mathematically clipped diagonal bars (no corner overhang!)
  const addClippedLatticeWindow = (
    cx: number,
    cy: number,
    cz: number,
    winW: number,
    winH: number,
    facingX: boolean,
    sign: -1 | 1,
  ) => {
    const innerW = winW - 0.14;
    const innerH = winH - 0.14;
    const recess = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(0.04, innerH, innerW)
        : new THREE.BoxGeometry(innerW, innerH, 0.04),
      mats.gateIvoryMat,
    );
    recess.position.set(
      facingX ? cx + sign * 0.008 : cx,
      cy,
      facingX ? cz : cz + sign * 0.008,
    );
    cupola.add(recess);

    // 4 clean mitered outer border stiles (vertical stiles span strictly between horizontal rails!)
    const barThick = 0.075;
    const frameDepth = 0.075;
    const vertBarH = Math.max(0.1, winH - barThick * 2);
    const topBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, barThick, winW)
        : new THREE.BoxGeometry(winW, barThick, frameDepth),
      mats.gateDarkWoodMat,
    );
    topBar.position.set(cx, cy + (winH - barThick) * 0.5, cz);
    const botBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, barThick, winW)
        : new THREE.BoxGeometry(winW, barThick, frameDepth),
      mats.gateDarkWoodMat,
    );
    botBar.position.set(cx, cy - (winH - barThick) * 0.5, cz);
    const leftBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, vertBarH, barThick)
        : new THREE.BoxGeometry(barThick, vertBarH, frameDepth),
      mats.gateDarkWoodMat,
    );
    leftBar.position.set(
      facingX ? cx : cx - (winW - barThick) * 0.5,
      cy,
      facingX ? cz - (winW - barThick) * 0.5 : cz,
    );
    const rightBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, vertBarH, barThick)
        : new THREE.BoxGeometry(barThick, vertBarH, frameDepth),
      mats.gateDarkWoodMat,
    );
    rightBar.position.set(
      facingX ? cx : cx + (winW - barThick) * 0.5,
      cy,
      facingX ? cz + (winW - barThick) * 0.5 : cz,
    );
    cupola.add(topBar, botBar, leftBar, rightBar);

    // Clipped 45-degree crisscross diagonal lattice ribs strictly inside [-hw..+hw] x [-hh..+hh]
    const hw = innerW * 0.5;
    const hh = innerH * 0.5;
    const step = 0.21;
    const diagOffset = 0.024 * sign;
    for (const dir of [-1, 1] as const) {
      for (let c = -(hw + hh); c <= hw + hh; c += step) {
        // Line: y = dir * u + c  =>  u = (y - c) * dir, clipped to u in [-hw..hw] and y in [-hh..hh]
        const uFromYMin = (-hh - c) * dir;
        const uFromYMax = (hh - c) * dir;
        const u0 = Math.max(-hw, Math.min(uFromYMin, uFromYMax));
        const u1 = Math.min(hw, Math.max(uFromYMin, uFromYMax));
        if (u1 - u0 < 0.08) continue;
        const uMid = (u0 + u1) * 0.5;
        const yMid = dir * uMid + c;
        const segLen = Math.max(0.04, (u1 - u0) * Math.SQRT2 - 0.02);
        const bar = new THREE.Mesh(
          facingX
            ? new THREE.BoxGeometry(0.036, segLen, 0.036)
            : new THREE.BoxGeometry(0.036, segLen, 0.036),
          mats.gateDarkWoodMat,
        );
        if (facingX) {
          bar.position.set(cx + diagOffset, cy + yMid, cz + uMid);
          bar.rotation.x = dir * Math.PI * 0.25;
        } else {
          bar.position.set(cx + uMid, cy + yMid, cz + diagOffset);
          bar.rotation.z = -dir * Math.PI * 0.25;
        }
        cupola.add(bar);
      }
    }
  };

  // West & East twin Tikijhya lattice grilles
  for (const fx of [-1.43, 1.43]) {
    const sign: -1 | 1 = fx < 0 ? -1 : 1;
    for (const sz of [-1, 1]) {
      addClippedLatticeWindow(fx, winCenterY, sz * 1.12, 1.96, 0.72, true, sign);
    }
  }

  // North & South side Tikijhya lattice grilles
  for (const sz of [-2.33, 2.33]) {
    const sign: -1 | 1 = sz < 0 ? -1 : 1;
    addClippedLatticeWindow(0, winCenterY, sz, 2.14, 0.70, false, sign);
  }

  // 2. Flared Concave Hipped Upper Pagoda Cap Roof (Y = 11.82 .. 12.74) with horizontal ridge & upturned corners
  const capRoofY = baseY + 1.18;
  const capXNodes = [-1.82, -1.05, 0.0, 1.05, 1.82];
  const capZNodes = [-2.95, -1.95, -1.35, 0.0, 1.35, 1.95, 2.95];
  const getCapY = (x: number, z: number): number => {
    const ax = Math.abs(x) / 1.82;
    const az = Math.abs(z);
    // Horizontal ridge between Z in [-1.35..+1.35] at X=0; hipped slopes beyond |Z| > 1.35
    const hipZ = az <= 1.35 ? 0 : (az - 1.35) / 1.60;
    const dist = Math.max(ax, hipZ);
    // Concave pagoda curve + upturned corner tip lift
    const drop = 0.86 * (1 - Math.pow(1 - dist, 1.45));
    const cornerLift = ax > 0.72 && hipZ > 0.72 ? 0.16 : 0;
    return capRoofY + 0.88 - drop + cornerLift;
  };

  const cPos: number[] = [];
  const cUv: number[] = [];
  const cIdx: number[] = [];
  const cNx = capXNodes.length;
  const cNz = capZNodes.length;
  for (let iz = 0; iz < cNz; iz++) {
    for (let ix = 0; ix < cNx; ix++) {
      const x = capXNodes[ix];
      const z = capZNodes[iz];
      cPos.push(x, getCapY(x, z), z);
      cUv.push((z + 2.95) / 5.9, (x + 1.82) / 3.64);
    }
  }
  for (let iz = 0; iz < cNz - 1; iz++) {
    for (let ix = 0; ix < cNx - 1; ix++) {
      const a = iz * cNx + ix;
      const b = a + 1;
      const c = a + cNx;
      const d = c + 1;
      cIdx.push(a, c, b, b, c, d);
    }
  }
  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  capGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
  capGeo.setIndex(cIdx);
  capGeo.computeVertexNormals();

  const capRoof = new THREE.Mesh(capGeo, mats.gateRoofSheetMat);
  capRoof.castShadow = true;
  capRoof.receiveShadow = true;

  const capSoffitGeo = capGeo.clone();
  const cSoffitPos = capSoffitGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cSoffitPos.count; i++) {
    cSoffitPos.setY(i, cSoffitPos.getY(i) - 0.065);
  }
  const cSoffitIdx = capSoffitGeo.getIndex();
  if (cSoffitIdx) {
    for (let i = 0; i < cSoffitIdx.count; i += 3) {
      const b = cSoffitIdx.getX(i + 1);
      const c = cSoffitIdx.getX(i + 2);
      cSoffitIdx.setX(i + 1, c);
      cSoffitIdx.setX(i + 2, b);
    }
    cSoffitIdx.needsUpdate = true;
  }
  capSoffitGeo.computeVertexNormals();
  const capSoffit = new THREE.Mesh(capSoffitGeo, mats.gateDarkWoodMat);

  // Crimson upturned eave fascia along all 4 sides of upper pagoda roof
  for (const fx of [-1.81, 1.81]) {
    const pts = capZNodes.map((z) => new THREE.Vector3(fx, getCapY(fx, z) - 0.02, z));
    cupola.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 6, false),
        mats.crimsonTrimMat,
      ),
    );
  }
  for (const sz of [-2.94, 2.94]) {
    const pts = capXNodes.map((x) => new THREE.Vector3(x, getCapY(x, sz) - 0.02, sz));
    cupola.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.055, 6, false),
        mats.crimsonTrimMat,
      ),
    );
  }

  // Horizontal ridge beam along top of upper roof
  const ridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 2.84),
    mats.gateDarkWoodMat,
  );
  ridgeBeam.position.set(0, capRoofY + 0.88, 0);

  cupola.add(capSoffit, capRoof, ridgeBeam);

  // 3. Iconic Triple Golden Gajur Finials (Tri-Kalash Spire)
  const centerGajur = buildDetailedGoldenGajur(
    1.55,
    0.26,
    mats.gildedTrimMat,
    mats.gateDarkWoodMat,
  );
  centerGajur.position.set(0, capRoofY + 0.94, 0);
  cupola.add(centerGajur);

  for (const sz of [-1.12, 1.12]) {
    const sideGajur = buildDetailedGoldenGajur(
      1.05,
      0.19,
      mats.gildedTrimMat,
      mats.gateDarkWoodMat,
    );
    sideGajur.position.set(0, capRoofY + 0.92, sz);
    cupola.add(sideGajur);
  }

  return cupola;
}

/**
 * Builds the complete, museum-grade Paschim Dwar (Western Entrance Gatehouse of Pashupatinath)
 * faithful to the real-life Kathmandu architecture down to every carving, column capital,
 * Ganesha & Devi bas-reliefs, Surya & Chandra panels, Simha lions, Devanagari signboard,
 * upper Shiva/Kailash shrine & Poorna Kalash floral panels, open arched gallery verandas,
 * Om pediment, Tikijhya cupola, and Triple Golden Gajur.
 */
export function buildPashupatinathWestGate(
  mats: PashupatinathPbrMaterials,
): PashupatinathWestGateBuild {
  const westGate = new THREE.Group();
  westGate.name = 'PaschimDwarGatehouse';
  const beaconLights: THREE.PointLight[] = [];

  // =========================================================================
  // 1. GROUND-LEVEL MASONRY BAYS, INNER PASSAGEWAY & CARVED PORTAL DOORWAY
  // =========================================================================
  // Left (North, -Z) and Right (South, +Z) solid gatehouse wings:
  // Total Z span: [-5.75 .. +5.75] (11.5m wide), X span: [-1.825 .. +1.825] (3.65m deep)
  // Central open walkable doorway: Z in [-2.00 .. +2.00] (4.0m wide), Y in [0 .. 3.35m]
  for (const sz of [-1, 1] as const) {
    const inDir = -sz; // points inward into central passageway (Z=0)
    const wallInnerZ = sz * 2.02;

    const wingWall = new THREE.Mesh(
      new THREE.BoxGeometry(3.65, 5.25, 3.80),
      mats.gateStuccoMat,
    );
    wingWall.position.set(0, 2.625, sz * 3.92);
    wingWall.castShadow = true;
    wingWall.receiveShadow = true;
    westGate.add(wingWall);

    // Granite/basalt stone foundation plinth band wrapping bottom of wing wall (proud of wall face)
    const plinthBand = new THREE.Mesh(
      new THREE.BoxGeometry(3.76, 0.28, 3.88),
      mats.gateCapitalStoneMat,
    );
    plinthBand.position.set(0, 0.14, sz * 3.92);
    westGate.add(plinthBand);

    // Side abutment shoulder bridging cleanly to the perimeter fence connector (inset X/Y avoids Z-fighting)
    const sideShoulderWall = new THREE.Mesh(
      new THREE.BoxGeometry(1.40, 2.46, 0.15),
      mats.gateStuccoMat,
    );
    sideShoulderWall.position.set(0, 1.23, sz * 5.855);
    sideShoulderWall.castShadow = true;
    sideShoulderWall.receiveShadow = true;
    const sideShoulderPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.27, 0.17),
      mats.gateCapitalStoneMat,
    );
    sideShoulderPlinth.position.set(0, 0.135, sz * 5.855);
    westGate.add(sideShoulderWall, sideShoulderPlinth);

    // Molded bevel cap on inner passageway skirting (embedded 1.5cm into wingWall, proud face at wallInnerZ + inDir*0.06)
    const skirtingCap = new THREE.Mesh(
      new THREE.BoxGeometry(3.46, 0.055, 0.075),
      mats.gateBasaltShaftMat,
    );
    skirtingCap.position.set(0, 0.305, wallInnerZ + inDir * 0.0225);
    westGate.add(skirtingCap);

    // Rich Newari Carved Sal-Wood & Dachi Appa Dado Wainscoting inside Passageway (Y = 0.33 .. 1.44)
    const dadoBottomRail = new THREE.Mesh(
      new THREE.BoxGeometry(3.44, 0.095, 0.058),
      mats.gateDarkWoodMat,
    );
    dadoBottomRail.position.set(0, 0.38, wallInnerZ + inDir * 0.017);

    const dadoBelt = new THREE.Mesh(
      new THREE.BoxGeometry(3.48, 0.13, 0.088),
      mats.gateDarkWoodMat,
    );
    dadoBelt.position.set(0, 1.33, wallInnerZ + inDir * 0.028);

    const dadoBeltCap = new THREE.Mesh(
      new THREE.BoxGeometry(3.44, 0.05, 0.066),
      mats.gateDarkWoodMat,
    );
    dadoBeltCap.position.set(0, 1.42, wallInnerZ + inDir * 0.019);
    westGate.add(dadoBottomRail, dadoBelt, dadoBeltCap);

    // 3 Framed Terracotta Brick Dado Panels + Cast Brass Lotus Rosettes per passageway wall
    for (const dx of [-1.04, 0, 1.04]) {
      const panelW = dx === 0 ? 0.96 : 0.94;
      const brickPanel = new THREE.Mesh(
        new THREE.BoxGeometry(panelW, 0.80, 0.030),
        mats.dachiAppaBrickMat,
      );
      brickPanel.position.set(dx, 0.84, wallInnerZ + inDir * 0.009);

      const rosetteRim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.024, 12),
        mats.gildedTrimMat,
      );
      rosetteRim.rotation.x = inDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      rosetteRim.position.set(dx, 0.84, wallInnerZ + inDir * 0.028);

      const rosetteBoss = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 6),
        mats.agedBronzeMat,
      );
      rosetteBoss.scale.set(1, 1, 0.55);
      rosetteBoss.position.set(dx, 0.84, wallInnerZ + inDir * 0.038);
      westGate.add(brickPanel, rosetteRim, rosetteBoss);
    }

    // 4 Carved Vertical Dado Stiles + Outer Full-Height Carved Wall Pilasters framing ends of passageway wall
    for (const sx of [-1.52, -0.52, 0.52, 1.52]) {
      const stile = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.86, 0.052),
        mats.gateDarkWoodMat,
      );
      stile.position.set(sx, 0.84, wallInnerZ + inDir * 0.018);
      westGate.add(stile);
    }
    for (const px of [-1.62, 1.62]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.92, 0.086),
        mats.gateDarkWoodMat,
      );
      pilaster.position.set(px, 1.79, wallInnerZ + inDir * 0.025);
      const pilCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.14, 0.100),
        mats.gateDarkWoodMat,
      );
      pilCap.position.set(px, 3.16, wallInnerZ + inDir * 0.038);
      westGate.add(pilaster, pilCap);
    }

    // Central Recessed Carved Newari Tikijhya Blind Lattice Window + Gilded Torana Crown (Y = 1.66 .. 2.94)
    const winBacking = new THREE.Mesh(
      new THREE.BoxGeometry(1.10, 1.00, 0.029),
      mats.salLatticeMat,
    );
    winBacking.position.set(0, 2.30, wallInnerZ + inDir * 0.0075);
    const winOuterFrameTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.11, 0.073),
      mats.gateDarkWoodMat,
    );
    winOuterFrameTop.position.set(0, 2.86, wallInnerZ + inDir * 0.0255);
    const winSill = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.11, 0.089),
      mats.gateDarkWoodMat,
    );
    winSill.position.set(0, 1.74, wallInnerZ + inDir * 0.0315);
    westGate.add(winBacking, winOuterFrameTop, winSill);

    for (const wx of [-0.60, -0.20, 0.20, 0.60]) {
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(Math.abs(wx) > 0.5 ? 0.12 : 0.065, 1.04, 0.057),
        mats.gateDarkWoodMat,
      );
      mullion.position.set(wx, 2.30, wallInnerZ + inDir * 0.0195);
      westGate.add(mullion);
    }
    const winArchCrown = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.026, 8, 16, Math.PI),
      mats.gildedTrimMat,
    );
    winArchCrown.position.set(0, 2.90, wallInnerZ + inDir * 0.048);
    const winKalash = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.14, 8),
      mats.gildedTrimMat,
    );
    winKalash.position.set(0, 3.24, wallInnerZ + inDir * 0.048);
    westGate.add(winArchCrown, winKalash);

    // Flanking Carved Brass Wall Medallions & Traditional Deepa Oil-Lamp Sconces (X = ±1.04, Y = 2.24)
    for (const sx of [-1.04, 1.04]) {
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.44, 0.045),
        mats.gateDarkWoodMat,
      );
      plaque.position.set(sx, 2.28, wallInnerZ + inDir * 0.0115);
      const lotusRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.018, 8, 16),
        mats.gildedTrimMat,
      );
      lotusRim.position.set(sx, 2.32, wallInnerZ + inDir * 0.038);
      const sconceArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, 0.14),
        mats.agedBronzeMat,
      );
      sconceArm.position.set(sx, 2.04, wallInnerZ + inDir * 0.066);
      const diyoCup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.035, 0.05, 10),
        mats.gildedTrimMat,
      );
      diyoCup.position.set(sx, 2.08, wallInnerZ + inDir * 0.13);
      westGate.add(plaque, lotusRim, sconceArm, diyoCup);
    }

    // Overhead Carved Sal-Wood Frieze & Dentil Cornice meeting Passageway Beams (Y = 3.16 .. 3.30)
    const wallTopFrieze = new THREE.Mesh(
      new THREE.BoxGeometry(3.48, 0.11, 0.082),
      mats.gateDarkWoodMat,
    );
    wallTopFrieze.position.set(0, 3.26, wallInnerZ + inDir * 0.025);
    westGate.add(wallTopFrieze);
    for (let di = -5; di <= 5; di++) {
      const dentil = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.09, 0.057),
        mats.gateDarkWoodMat,
      );
      dentil.position.set(di * 0.28, 3.17, wallInnerZ + inDir * 0.0195);
      westGate.add(dentil);
    }
  }

  // Central Portal Overhead Lintel Block (Y = 3.40 .. 5.23, X inside ±1.80, Z in [-2.04 .. +2.04] — embeds cleanly into wingWall with zero hairline slit or coplanar faces)
  const portalOverwall = new THREE.Mesh(
    new THREE.BoxGeometry(3.60, 1.83, 4.08),
    mats.gateStuccoMat,
  );
  portalOverwall.position.set(0, 4.315, 0);
  portalOverwall.castShadow = true;
  westGate.add(portalOverwall);

  // Coffered Dark-Timber Passageway Ceiling framing central Ashtamangala Lotus Mandala (zero center beam overlap!)
  const passageCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(3.56, 0.14, 4.10),
    mats.gateDarkWoodMat,
  );
  passageCeiling.position.set(0, 3.38, 0);
  westGate.add(passageCeiling);

  for (const bx of [-1.50, -0.78, 0.78, 1.50]) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.14, 3.96),
      mats.gateDarkWoodMat,
    );
    beam.position.set(bx, 3.28, 0);
    westGate.add(beam);
  }
  for (const bz of [-0.78, 0.78]) {
    const tieBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.12, 0.14),
      mats.gateDarkWoodMat,
    );
    tieBeam.position.set(0, 3.29, bz);
    westGate.add(tieBeam);
  }

  const ceilingLotus = new THREE.Group();
  ceilingLotus.name = 'PaschimDwarCeilingMandala';
  ceilingLotus.position.set(0, 3.31, 0);
  const cOuterWoodRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.60, 0.044, 8, 28),
    mats.gateDarkWoodMat,
  );
  cOuterWoodRing.rotation.x = Math.PI * 0.5;
  const cBronzeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.024, 8, 24),
    mats.agedBronzeMat,
  );
  cBronzeRing.rotation.x = Math.PI * 0.5;
  cBronzeRing.position.y = -0.014;
  const cGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.018, 8, 20),
    mats.gildedTrimMat,
  );
  cGoldRing.rotation.x = Math.PI * 0.5;
  cGoldRing.position.y = -0.024;
  const cBackDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.024, 24),
    mats.gateDarkWoodMat,
  );
  cBackDisc.position.y = 0.006;
  const cBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.055, 0.065, 16),
    mats.gildedTrimMat,
  );
  cBoss.position.y = -0.032;
  ceilingLotus.add(cBackDisc, cOuterWoodRing, cBronzeRing, cGoldRing, cBoss);

  const ceilingPetalGeo = new THREE.SphereGeometry(0.072, 8, 6);
  ceilingPetalGeo.scale(0.68, 0.35, 1.58);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(
      ceilingPetalGeo,
      p % 2 === 0 ? mats.gildedTrimMat : mats.agedBronzeMat,
    );
    petal.position.set(Math.sin(a) * 0.35, -0.018, Math.cos(a) * 0.35);
    petal.rotation.y = a;
    ceilingLotus.add(petal);
  }
  westGate.add(ceilingLotus);

  // Carved Dark-Timber Portal Doorway Jambs & Inner Twin Colonnettes (West & East faces — clear of wingWall Z=±2.02!)
  for (const fx of [-1.84, 1.84]) {
    const dir = fx < 0 ? -1 : 1;
    // Outer dark timber doorframe posts overlapping proud across wingWall X=±1.825 (zero coplanar Z=±2.02 overlap!)
    for (const sz of [-1, 1]) {
      const outerJamb = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 3.36, 0.26),
        mats.gateDarkWoodMat,
      );
      outerJamb.position.set(fx + dir * 0.06, 1.68, sz * 2.14);

      // Stepped carved stone jamb plinth (Z spans 1.99..2.29, avoiding plinthBand Z=1.98 coplanarity)
      const jambPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.30, 0.30),
        mats.gateCapitalStoneMat,
      );
      jambPlinth.position.set(fx + dir * 0.06, 0.15, sz * 2.14);

      // Inner slender carved wooden colonnette post supporting portal lintel (outside walkable Z <= 1.85!)
      const innerPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.10, 3.12, 16),
        mats.gateDarkWoodMat,
      );
      innerPost.position.set(fx + dir * 0.10, 1.64, sz * 1.96);

      const postCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.16, 0.24),
        mats.gateDarkWoodMat,
      );
      postCap.position.set(fx + dir * 0.10, 3.16, sz * 1.96);

      westGate.add(outerJamb, jambPlinth, innerPost, postCap);
    }

    // Horizontal dark-wood portal lintel beam (embeds cleanly into X=±1.825 face)
    const doorLintel = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.26, 4.24),
      mats.gateDarkWoodMat,
    );
    doorLintel.position.set(fx + dir * 0.06, 3.32, 0);
    westGate.add(doorLintel);
  }

  // =========================================================================
  // 2. FOUR GRAND BASALT COLUMNS WITH CORINTHIAN/NEWARI LOTUS CAPITALS (WEST)
  //    + FOUR MATCHING COLUMNS ON COURTYARD SIDE (EAST)
  // =========================================================================
  const westColZPositions = [-5.42, -2.42, 2.42, 5.42];
  for (const cz of westColZPositions) {
    const col = buildGateBasaltColumn(5.05, 0.24, mats);
    col.position.set(-1.95, 0, cz);
    westGate.add(col);
  }

  // East Courtyard-facing flanking basalt columns
  for (const cz of [-5.42, -2.42, 2.42, 5.42]) {
    const eastCol = buildGateBasaltColumn(5.05, 0.22, mats);
    eastCol.position.set(1.92, 0, cz);
    westGate.add(eastCol);
  }

  // =========================================================================
  // 3. MONUMENTAL REPOUSSÉ GILDED & BRONZE TORANA OVER CENTRAL PORTAL
  // =========================================================================
  const toranaWest = buildOrnateCarvedTorana(mats);
  toranaWest.rotation.y = -Math.PI * 0.5;
  toranaWest.position.set(-1.94, 3.44, 0);
  westGate.add(toranaWest);

  // East Courtyard-facing simplified gilded Torana arch
  const toranaEast = buildOrnateCarvedTorana(mats);
  toranaEast.rotation.y = Math.PI * 0.5;
  toranaEast.scale.set(0.92, 0.88, 0.85);
  toranaEast.position.set(1.92, 3.44, 0);
  westGate.add(toranaEast);

  // =========================================================================
  // 4. LEFT & RIGHT SIDE BAYS: TREFOIL NICHES, CARVED SHELVES, GANESHA & DEVI,
  //    SURYA & CHANDRA PANELS, AND FLANKING SIMHA GUARDIAN LIONS
  // =========================================================================
  for (const sz of [-1, 1] as const) {
    const bayCenterZ = sz * 3.92;

    // Lower cusped trefoil blind-arch niche (offset slightly toward outer column, matching photo!)
    const niche = buildTrefoilBlindNiche(mats);
    niche.scale.setScalar(0.92);
    niche.position.set(-1.86, 0.14, sz * 4.22);
    westGate.add(niche);

    // Carved dark-wood projecting shelf with 5 brackets & lotus petal molding
    const shelf = buildCarvedDeityShelf(mats);
    shelf.position.set(-1.84, 2.26, bayCenterZ);
    westGate.add(shelf);

    // Polychrome 3D Sculpted Bas-Relief Shrine: Ganesha on North (-Z), Devi/Bhairav on South (+Z)
    const deityShrine = buildDeityBasReliefShrine(sz < 0 ? 'ganesha' : 'devi', mats);
    deityShrine.rotation.y = -Math.PI * 0.5;
    deityShrine.position.set(-1.86, 2.38, bayCenterZ);
    westGate.add(deityShrine);

    // Upper Framed Chandra (Moon on North) & Surya (Sun on South) Polychrome Panels
    const celestialOuterFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.78, 1.14),
      mats.gateStuccoMat,
    );
    celestialOuterFrame.position.set(-1.85, 4.46, bayCenterZ);
    const celestialFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.68, 1.02),
      mats.gateDarkWoodMat,
    );
    celestialFrame.position.set(-1.87, 4.46, bayCenterZ);
    const celestialFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.58),
      sz < 0 ? mats.gateChandraMat : mats.gateSuryaMat,
    );
    celestialFace.rotation.y = -Math.PI * 0.5;
    celestialFace.position.set(-1.95, 4.46, bayCenterZ);
    westGate.add(celestialOuterFrame, celestialFrame, celestialFace);

    // Guardian Simha Stone Lion sitting on 3-tier pedestal tucked against inner bay flank
    const simha = buildDetailedGateSimhaLion(mats);
    simha.rotation.y = -Math.PI * 0.5;
    simha.position.set(-2.45, 0, sz * 3.16);
    westGate.add(simha);

    // East Courtyard-facing decorative blind trefoil niche on rear side bays
    const eastNiche = buildTrefoilBlindNiche(mats);
    eastNiche.scale.setScalar(0.92);
    eastNiche.rotation.y = Math.PI;
    eastNiche.position.set(1.86, 0.14, bayCenterZ);
    westGate.add(eastNiche);
  }

  // =========================================================================
  // 5. HEAVY STEPPED ENTABLATURE CORNICE, DENTILS & DEVANAGARI SIGNBOARD
  //    ("卐 श्री पशुपतिनाथ मन्दिर 卐")
  // =========================================================================
  // Stepped dark carved timber entablature across full facade (Y = 5.05 .. 6.20)
  for (const fx of [-1.92, 1.92]) {
    const dir = fx < 0 ? -1 : 1;
    // Lower dark architrave beam
    const architrave = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.24, 11.75),
      mats.gateDarkWoodMat,
    );
    architrave.position.set(fx, 5.14, 0);

    // Middle stepped projecting cornice
    const midCornice = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.16, 11.95),
      mats.gateDarkWoodMat,
    );
    midCornice.position.set(fx + dir * 0.08, 5.34, 0);

    // Row of 38 carved wooden dentil corbel pegs under midCornice
    for (let i = -18; i <= 18; i++) {
      const dentil = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.10),
        mats.gateDarkWoodMat,
      );
      dentil.position.set(fx + dir * 0.22, 5.22, i * 0.31);
      westGate.add(dentil);
    }

    // Upper stepped dark-wood frieze cap over side wings
    for (const sz of [-1, 1]) {
      const wingFrieze = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.62, 3.22),
        mats.gateDarkWoodMat,
      );
      wingFrieze.position.set(fx + dir * 0.04, 5.74, sz * 4.18);

      const wingCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.16, 3.36),
        mats.gateDarkWoodMat,
      );
      wingCap.position.set(fx + dir * 0.08, 6.11, sz * 4.18);
      westGate.add(wingFrieze, wingCap);
    }

    westGate.add(architrave, midCornice);
  }

  // Central Projecting Cream & Dark-Wood Fascia Box Housing the Devanagari Signboard
  const fasciaBox = new THREE.Mesh(
    new THREE.BoxGeometry(4.25, 0.96, 5.10),
    mats.gateStuccoMat,
  );
  fasciaBox.position.set(0, 5.72, 0);
  fasciaBox.castShadow = true;
  westGate.add(fasciaBox);

  // Dark carved wood fascia border around signboard (West & East)
  for (const fx of [-2.14, 2.14]) {
    const dir = fx < 0 ? -1 : 1;
    const signFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.72, 4.46),
      mats.gateDarkWoodMat,
    );
    signFrame.position.set(fx, 5.70, 0);

    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.18, 0.56),
      mats.gateSignboardDevanagariMat,
    );
    signFace.rotation.y = fx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    signFace.position.set(fx + dir * 0.09, 5.70, 0);

    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 5.25),
      mats.gateDarkWoodMat,
    );
    topCap.position.set(fx + dir * 0.06, 6.14, 0);

    westGate.add(signFrame, signFace, topCap);
  }

  // Two angled metal floodlight hoods illuminating "श्री पशुपतिनाथ मन्दिर" (matching photo!)
  for (const sz of [-1.45, 1.45]) {
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6),
      mats.wroughtIronMat,
    );
    arm.rotation.z = 0.85;
    arm.position.set(-2.30, 6.10, sz);
    const lampHood = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.14, 8),
      mats.wroughtIronMat,
    );
    lampHood.position.set(-2.40, 6.02, sz);
    lampHood.rotation.z = -0.65;
    westGate.add(arm, lampHood);
  }

  // =========================================================================
  // 6. SECOND STORY: CENTRAL SHIVA KAILASH SHRINE, POORNA KALASH FLORAL PANELS,
  //    OPEN ARCHED VERANDA WINGS, AND SKY-BLUE OM PEDIMENT GABLE
  // =========================================================================
  // Central Upper Shrine Solid Core (X in [-1.82..+1.82], Z in [-2.42..+2.42], Y = 6.20 .. 9.40)
  const upperCentralCore = new THREE.Mesh(
    new THREE.BoxGeometry(3.64, 3.20, 4.84),
    mats.gateStuccoMat,
  );
  upperCentralCore.position.set(0, 7.80, 0);
  upperCentralCore.castShadow = true;
  westGate.add(upperCentralCore);

  // Flanking Tall Cream Pilasters with Dark Carved Capitals framing the Central Shrine (West & East)
  for (const fx of [-1.88, 1.88]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 3.16, 0.34),
        mats.gateStuccoMat,
      );
      pilaster.position.set(fx, 7.80, sz * 2.30);
      const pilCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.20, 0.44),
        mats.gateDarkWoodMat,
      );
      pilCap.position.set(fx, 9.315, sz * 2.30);
      const pilBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.16, 0.42),
        mats.gateDarkWoodMat,
      );
      pilBase.position.set(fx, 6.286, sz * 2.30);
      westGate.add(pilaster, pilCap, pilBase);
    }
  }

  // West & East Central Polychrome Shrine Tableau + Flanking Poorna Kalash Floral Panels
  for (const fx of [-1.84, 1.84]) {
    const dir = fx < 0 ? -1 : 1;
    const rotY = fx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    // Bottom horizontal green-vine & lotus frieze (Y = 6.22 .. 6.84)
    const bottomFrieze = new THREE.Mesh(
      new THREE.PlaneGeometry(4.12, 0.58),
      mats.gateVineFriezeMat,
    );
    bottomFrieze.rotation.y = rotY;
    bottomFrieze.position.set(fx + dir * 0.02, 6.54, 0);
    westGate.add(bottomFrieze);

    // Central Square Framed Mt. Kailash & Ganga Backdrop (Z in [-1.25 .. +1.25], Y = 6.84 .. 9.28)
    const shivaFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.48, 2.58),
      mats.gateDarkWoodMat,
    );
    shivaFrame.position.set(fx + dir * 0.04, 8.06, 0);
    const shivaBg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.40, 2.30),
      mats.gateShivaTableauMat,
    );
    shivaBg.rotation.y = rotY;
    shivaBg.position.set(fx + dir * 0.11, 8.06, 0);
    westGate.add(shivaFrame, shivaBg);

    // Raised 3D Gilded Trishul & Damaru Relief aligned cleanly on the detailed Kailash & Shiva tableau
    const shiva3d = buildSculptedUpperShivaFigure(mats);
    shiva3d.rotation.y = rotY;
    shiva3d.position.set(fx + dir * 0.115, 6.96, 0);
    westGate.add(shiva3d);

    // Flanking Vertical Poorna Kalash & Floral Vine Panels (Z = ±1.74)
    for (const sz of [-1, 1]) {
      const kalashPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 2.38),
        mats.gateKalashFloralMat,
      );
      kalashPanel.rotation.y = rotY;
      kalashPanel.position.set(fx + dir * 0.03, 8.06, sz * 1.74);
      westGate.add(kalashPanel);
    }
  }

  // Open Arched Gallery Verandas on North (-Z) and South (+Z) Wings!
  westGate.add(buildOpenVerandaWing(-1, mats));
  westGate.add(buildOpenVerandaWing(1, mats));

  // Central Triangular Sky-Blue Pediment Gable with Stylized Clouds & 3D Golden ॐ (Om)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.42, 0);
  gableShape.lineTo(0, 1.38);
  gableShape.lineTo(2.42, 0);
  gableShape.closePath();

  const gableSolid = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gableShape, { depth: 3.85, bevelEnabled: false }),
    mats.gateStuccoMat,
  );
  gableSolid.rotation.y = Math.PI * 0.5;
  gableSolid.position.set(-1.92, 9.38, 0);
  westGate.add(gableSolid);

  for (const fx of [-1.94, 1.94]) {
    const dir = fx < 0 ? -1 : 1;
    const rotY = fx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    // Sky-blue cloud triangular tympanum
    const triSky = new THREE.Mesh(
      new THREE.ShapeGeometry(gableShape),
      mats.gateOmGableMat,
    );
    // Remap planar UVs cleanly into [0..1] across the triangle
    const posAttr = triSky.geometry.attributes.position as THREE.BufferAttribute;
    const uvAttr = triSky.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, (posAttr.getX(i) + 2.42) / 4.84, posAttr.getY(i) / 1.38);
    }
    uvAttr.needsUpdate = true;
    triSky.rotation.y = rotY;
    triSky.position.set(fx + dir * 0.02, 9.38, 0);
    westGate.add(triSky);

    // 3D Sculpted Golden ॐ (Om) Emblem centered in the gable!
    const om3d = build3DGoldenOmEmblem(mats.gildedTrimMat);
    om3d.rotation.y = rotY;
    om3d.scale.setScalar(0.92);
    om3d.position.set(fx + dir * 0.075, 9.94, 0);
    westGate.add(om3d);

    // Raking dark-wood pediment cornice borders tucked cleanly under main roof eaves
    for (const sz of [-1, 1]) {
      const rake = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.10, 2.66),
        mats.gateDarkWoodMat,
      );
      rake.position.set(fx + dir * 0.03, 10.00, sz * 1.24);
      rake.rotation.x = sz * 0.485;
      westGate.add(rake);
    }
  }

  // =========================================================================
  // 7. MAIN SWEEPING PAGODA ROOF + CLERESTORY LATTICE CUPOLA + TRIPLE GAJUR
  // =========================================================================
  westGate.add(buildSweepingGateMainRoof(mats));
  westGate.add(buildUpperCupolaAndTripleGajur(mats));

  // Warm Gate Lantern & Signboard Accent PointLights (subtle, <= 3 lights)
  for (const lz of [-2.1, 2.1]) {
    const gLight = new THREE.PointLight(0xffb858, 2.2, 15, 1.6);
    gLight.position.set(-2.65, 4.4, lz);
    gLight.userData.warmFlicker = true;
    gLight.userData.flickerAmp = 0.07;
    gLight.userData.intensityScale = 1.45;
    westGate.add(gLight);
    beaconLights.push(gLight);
  }

  return { group: westGate, beaconLights };
}
