import * as THREE from 'three';
import { createRealisticCauldronFireRig, createRealisticDiyoFireRig } from './janakiMandirCraft';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

export interface StoneDeepstambhaBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
}

function createLotusPetalGeometry(
  width: number,
  height: number,
  depth: number,
  bevel = 0.008,
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(hw * 1.15, height * 0.28, hw * 0.85, height * 0.68);
  shape.quadraticCurveTo(hw * 0.35, height * 0.92, 0, height);
  shape.quadraticCurveTo(-hw * 0.35, height * 0.92, -hw * 0.85, height * 0.68);
  shape.quadraticCurveTo(-hw * 1.15, height * 0.28, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createCarvedMiniKalashGeo(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.005, 0),
    new THREE.Vector2(radius * 1.05, 0.06 * height),
    new THREE.Vector2(radius * 0.72, 0.18 * height),
    new THREE.Vector2(radius * 1.12, 0.42 * height),
    new THREE.Vector2(radius * 0.95, 0.58 * height),
    new THREE.Vector2(radius * 0.42, 0.72 * height),
    new THREE.Vector2(radius * 0.58, 0.80 * height),
    new THREE.Vector2(radius * 0.14, 0.92 * height),
    new THREE.Vector2(0.004, height),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createCornerScrollVoluteGeo(scale: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.08 * scale, 0.06 * scale),
    new THREE.Vector3(0, 0.16 * scale, 0.16 * scale),
    new THREE.Vector3(0, 0.22 * scale, 0.07 * scale),
    new THREE.Vector3(0, 0.17 * scale, 0.01 * scale),
  ]);
  return new THREE.TubeGeometry(curve, 14, 0.022 * scale, 7, false);
}

function createBronzeBellGroup(
  bellBodyGeo: THREE.LatheGeometry,
  ringGeo: THREE.TorusGeometry,
  clapperGeo: THREE.SphereGeometry,
  bronzeMat: THREE.Material,
  goldMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(ringGeo, goldMat);
  ring.position.y = -0.008;
  const bell = new THREE.Mesh(bellBodyGeo, bronzeMat);
  bell.position.y = -0.075;
  const clapper = new THREE.Mesh(clapperGeo, goldMat);
  clapper.position.y = -0.076;
  g.add(ring, bell, clapper);
  return g;
}

/**
 * Builds an ultra-detailed, authentic Nepali carved basalt & repoussé Panchadhatu bronze
 * Stone Deepstambha (Oil-Lamp Pillar) for the Western Approach Plaza outside Paschim Dwar.
 */
export function buildDetailedStoneDeepstambha(
  mats: PashupatinathPbrMaterials,
  height = 4.35,
): StoneDeepstambhaBuild {
  const root = new THREE.Group();
  root.name = 'StoneDeepstambha';

  // Separate static mesh group (merged per material for crisp draw-call efficiency)
  // from animated flame rigs (marked noMerge)
  const staticGroup = new THREE.Group();
  const flameGroup = new THREE.Group();
  flameGroup.userData.noMerge = true;
  flameGroup.userData.nonCollidable = true;
  root.add(staticGroup, flameGroup);

  const beaconLights: THREE.PointLight[] = [];
  const scaleY = height / 4.35;

  const stoneBaseMat = mats.gateBasaltShaftMat;
  const stoneCarveMat = mats.gateCapitalStoneMat;
  const stoneReliefMat = mats.deepstambhaCarvedStoneMat;
  const bronzeMat = mats.agedBronzeMat;
  const goldMat = mats.toranaGildedMat;
  const repousseMat = mats.deepstambhaRepousseBrassMat;
  const marigoldMat = mats.marigoldMat;
  const sindoorMat = mats.sindoorMat;

  // Shared sculpted sub-geometries
  const plinthPetalUpGeo = createLotusPetalGeometry(0.11, 0.17, 0.024, 0.006);
  const plinthPetalDownGeo = createLotusPetalGeometry(0.105, 0.145, 0.022, 0.006);
  const capitalLeafLowGeo = createLotusPetalGeometry(0.115, 0.21, 0.024, 0.007);
  const capitalLeafHighGeo = createLotusPetalGeometry(0.125, 0.24, 0.025, 0.007);
  const cauldronPetalGeo = createLotusPetalGeometry(0.115, 0.19, 0.022, 0.006);
  const mandalaPetalGeo = createLotusPetalGeometry(0.040, 0.058, 0.010, 0.0025);
  const miniKalashGeo = createCarvedMiniKalashGeo(0.068, 0.22);
  const cornerScrollGeo = createCornerScrollVoluteGeo(1.0);
  const kinkiniBellBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.068),
      new THREE.Vector2(0.016, 0.062),
      new THREE.Vector2(0.021, 0.036),
      new THREE.Vector2(0.030, 0.010),
      new THREE.Vector2(0.034, 0.002),
      new THREE.Vector2(0.026, 0.002),
    ],
    12,
  );
  const kinkiniRingGeo = new THREE.TorusGeometry(0.011, 0.0035, 6, 10);
  const kinkiniClapperGeo = new THREE.SphereGeometry(0.0085, 8, 6);

  // =========================================================================
  // 1. MULTI-TIERED CARVED NEWARI STONE PEDESTAL (PITHA, y = 0.00 .. 1.02)
  // =========================================================================
  // Ground Foundation Slab (Upapitha)
  const subSlab = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.11, 1.22), stoneCarveMat);
  subSlab.position.y = 0.055;
  subSlab.castShadow = true;
  subSlab.receiveShadow = true;

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.12), stoneBaseMat);
  step1.position.y = 0.15;
  step1.castShadow = true;
  step1.receiveShadow = true;

  // Chamfered ogee molding (Khura / Kumbha)
  const ogeeProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.53, 0.0),
    new THREE.Vector2(0.51, 0.045),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.45, 0.10),
    new THREE.Vector2(0.01, 0.10),
  ];
  const ogeeBase = new THREE.Mesh(new THREE.LatheGeometry(ogeeProfile, 4), stoneCarveMat);
  ogeeBase.rotation.y = Math.PI * 0.25;
  ogeeBase.scale.set(1.36, 1.0, 1.36);
  ogeeBase.position.y = 0.19;

  // Recessed Waist Core (Kanthi)
  const waistCore = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.38, 0.84), stoneBaseMat);
  waistCore.position.y = 0.48;
  waistCore.castShadow = true;
  waistCore.receiveShadow = true;

  staticGroup.add(subSlab, step1, ogeeBase, waistCore);

  // 4 Turned Corner Baluster Pilasters framing the recessed waist
  const cornerBalusterGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.058, 0.0),
      new THREE.Vector2(0.062, 0.04),
      new THREE.Vector2(0.042, 0.09),
      new THREE.Vector2(0.064, 0.19),
      new THREE.Vector2(0.040, 0.29),
      new THREE.Vector2(0.058, 0.34),
      new THREE.Vector2(0.062, 0.38),
    ],
    12,
  );
  for (const sx of [-0.41, 0.41]) {
    for (const sz of [-0.41, 0.41]) {
      const pilaster = new THREE.Mesh(cornerBalusterGeo, stoneCarveMat);
      pilaster.position.set(sx, 0.29, sz);
      pilaster.castShadow = true;
      const capBlock = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.045, 0.145), stoneCarveMat);
      capBlock.position.set(sx, 0.665, sz);
      const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.045, 0.145), stoneCarveMat);
      baseBlock.position.set(sx, 0.305, sz);
      staticGroup.add(pilaster, capBlock, baseBlock);
    }
  }

  // 4 Cardinal Recessed Stone Mandala & Lotus Relief Panels on the Waist
  const frameBarHGeo = new THREE.BoxGeometry(0.56, 0.045, 0.045);
  const frameBarVGeo = new THREE.BoxGeometry(0.045, 0.30, 0.045);
  const waistBackGeo = new THREE.BoxGeometry(0.50, 0.26, 0.018);
  const mandalaOuterRingGeo = new THREE.TorusGeometry(0.115, 0.016, 10, 24);
  const mandalaInnerRingGeo = new THREE.TorusGeometry(0.046, 0.010, 10, 18);
  const mandalaBossGeo = new THREE.SphereGeometry(0.032, 14, 10);

  for (let i = 0; i < 4; i++) {
    const faceGroup = new THREE.Group();
    faceGroup.rotation.y = i * Math.PI * 0.5;
    faceGroup.position.y = 0.48;

    const backPlate = new THREE.Mesh(waistBackGeo, stoneReliefMat);
    backPlate.position.z = 0.422;
    const topBar = new THREE.Mesh(frameBarHGeo, stoneBaseMat);
    topBar.position.set(0, 0.145, 0.432);
    const botBar = new THREE.Mesh(frameBarHGeo, stoneBaseMat);
    botBar.position.set(0, -0.145, 0.432);
    const leftBar = new THREE.Mesh(frameBarVGeo, stoneBaseMat);
    leftBar.position.set(-0.265, 0, 0.432);
    const rightBar = new THREE.Mesh(frameBarVGeo, stoneBaseMat);
    rightBar.position.set(0.265, 0, 0.432);

    const outerRing = new THREE.Mesh(mandalaOuterRingGeo, mats.granitePlinthMat);
    outerRing.position.z = 0.440;
    const innerRing = new THREE.Mesh(mandalaInnerRingGeo, mats.granitePlinthMat);
    innerRing.position.z = 0.446;
    const boss = new THREE.Mesh(mandalaBossGeo, stoneBaseMat);
    boss.scale.set(1, 1, 0.52);
    boss.position.z = 0.445;

    faceGroup.add(backPlate, topBar, botBar, leftBar, rightBar, outerRing, innerRing, boss);

    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const mp = new THREE.Mesh(
        mandalaPetalGeo,
        p % 2 === 0 ? mats.granitePlinthMat : stoneBaseMat,
      );
      mp.position.set(Math.cos(pa) * 0.050, Math.sin(pa) * 0.050, 0.441);
      mp.rotation.order = 'ZYX';
      mp.rotation.z = pa - Math.PI * 0.5;
      mp.rotation.x = -0.04;
      faceGroup.add(mp);
    }
    staticGroup.add(faceGroup);
  }

  // Overhanging Molded Cornice (Kapota, y = 0.67 .. 0.83)
  const corniceLower = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.055, 0.98), stoneCarveMat);
  corniceLower.position.y = 0.698;
  const corniceMid = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.07, 1.10), stoneCarveMat);
  corniceMid.position.y = 0.76;
  corniceMid.castShadow = true;
  const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.96), stoneBaseMat);
  corniceCap.position.y = 0.818;
  staticGroup.add(corniceLower, corniceMid, corniceCap);

  // 4 Corner Carved Stone Mini-Kalash Finials & Scroll Brackets on Shoulder
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rCorner = 0.58;
    const cx = Math.cos(a) * rCorner;
    const cz = Math.sin(a) * rCorner;
    const cornerFinial = new THREE.Mesh(miniKalashGeo, stoneCarveMat);
    cornerFinial.position.set(cx, 0.795, cz);
    cornerFinial.castShadow = true;

    const finialPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.15), stoneCarveMat);
    finialPlinth.position.set(cx, 0.795, cz);
    finialPlinth.rotation.y = Math.PI * 0.25;
    staticGroup.add(finialPlinth, cornerFinial);
  }

  // Double-Lotus Pedestal Cushion (Vishva-Padma, y = 0.84 .. 1.06)
  const lotusDrumProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.46, 0.045),
    new THREE.Vector2(0.32, 0.115),
    new THREE.Vector2(0.42, 0.195),
    new THREE.Vector2(0.39, 0.225),
    new THREE.Vector2(0.01, 0.225),
  ];
  const lotusDrum = new THREE.Mesh(new THREE.LatheGeometry(lotusDrumProfile, 24), stoneBaseMat);
  lotusDrum.position.y = 0.84;
  lotusDrum.castShadow = true;
  staticGroup.add(lotusDrum);

  const lotusBeadRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 24), stoneCarveMat);
  lotusBeadRing.rotation.x = Math.PI * 0.5;
  lotusBeadRing.position.y = 0.955;
  staticGroup.add(lotusBeadRing);

  // 16 Upward + 16 Downward Sculpted Stone Lotus Petals around the Vishva-Padma
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const upPetal = new THREE.Mesh(plinthPetalUpGeo, i % 2 === 0 ? stoneCarveMat : stoneBaseMat);
    upPetal.rotation.order = 'YXZ';
    upPetal.rotation.y = Math.PI * 0.5 - a;
    upPetal.rotation.x = 0.42;
    upPetal.position.set(Math.cos(a) * 0.34, 0.955, Math.sin(a) * 0.34);
    staticGroup.add(upPetal);

    const a2 = a + Math.PI / 16;
    const downPetal = new THREE.Mesh(plinthPetalDownGeo, i % 2 === 0 ? stoneBaseMat : stoneCarveMat);
    downPetal.rotation.order = 'YXZ';
    downPetal.rotation.y = Math.PI * 0.5 - a2;
    downPetal.rotation.x = Math.PI - 0.38;
    downPetal.position.set(Math.cos(a2) * 0.35, 0.95, Math.sin(a2) * 0.35);
    staticGroup.add(downPetal);
  }

  // =========================================================================
  // 2. OCTAGONAL GAVAKSHA NICHE COLLAR (ADHISTHANA, y = 1.06 .. 1.54)
  // =========================================================================
  const octBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.355, 0.44, 8), stoneReliefMat);
  octBaseCollar.position.y = 1.28;
  octBaseCollar.rotation.y = Math.PI / 8;
  octBaseCollar.castShadow = true;
  staticGroup.add(octBaseCollar);

  // 4 Cardinal Gavaksha Chaitya-Arch Niche Reliefs on the Octagonal Drum
  const archGeo = new THREE.TorusGeometry(0.11, 0.022, 8, 16, Math.PI * 1.18);
  const miniPillarGeo = new THREE.CylinderGeometry(0.018, 0.021, 0.22, 8);
  const nicheEmblemGeo = createCarvedMiniKalashGeo(0.036, 0.14);

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const niche = new THREE.Group();
    niche.rotation.y = Math.PI * 0.5 - a;
    niche.position.set(Math.cos(a) * 0.315, 1.27, Math.sin(a) * 0.315);

    const arch = new THREE.Mesh(archGeo, stoneCarveMat);
    arch.position.set(0, 0.045, 0.012);
    arch.rotation.z = -Math.PI * 0.09;
    const kirtimukhaApex = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.068, 5), stoneCarveMat);
    kirtimukhaApex.position.set(0, 0.175, 0.016);
    const lPost = new THREE.Mesh(miniPillarGeo, stoneCarveMat);
    lPost.position.set(-0.105, -0.055, 0.01);
    const rPost = new THREE.Mesh(miniPillarGeo, stoneCarveMat);
    rPost.position.set(0.105, -0.055, 0.01);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.035, 0.042), stoneCarveMat);
    sill.position.set(0, -0.17, 0.012);
    const emblem = new THREE.Mesh(nicheEmblemGeo, stoneCarveMat);
    emblem.position.set(0, -0.14, 0.016);

    niche.add(arch, kirtimukhaApex, lPost, rPost, sill, emblem);
    staticGroup.add(niche);
  }

  // Beaded Aged-Bronze & Gilded Astragal Belt separating Collar from Main Shaft
  const collarStoneRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 24), stoneCarveMat);
  collarStoneRing.rotation.x = Math.PI * 0.5;
  collarStoneRing.position.y = 1.515;
  const collarBronzeRing = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.024, 8, 24), bronzeMat);
  collarBronzeRing.rotation.x = Math.PI * 0.5;
  collarBronzeRing.position.y = 1.555;
  staticGroup.add(collarStoneRing, collarBronzeRing);

  const pearlBeadGeo = new THREE.SphereGeometry(0.018, 8, 6);
  for (let i = 0; i < 16; i++) {
    const ba = (i / 16) * Math.PI * 2;
    const bead = new THREE.Mesh(pearlBeadGeo, goldMat);
    bead.position.set(Math.cos(ba) * 0.325, 1.555, Math.sin(ba) * 0.325);
    staticGroup.add(bead);
  }

  // =========================================================================
  // 3. FLUTED & BANDED CARVED STONE SHAFT (STAMBHA-DANDA, y = 1.56 .. 3.24 * scaleY)
  // =========================================================================
  const shaftBotY = 1.56;
  const shaftTopY = 3.24 * scaleY;
  const shaftLen = shaftTopY - shaftBotY;

  // Profiled LatheGeometry stone shaft with graceful Newari entasis & recessed band grooves
  const shaftProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.285, 0.0),
    new THREE.Vector2(0.268, 0.14 * shaftLen),
    new THREE.Vector2(0.252, 0.40 * shaftLen),
    new THREE.Vector2(0.238, 0.44 * shaftLen),
    new THREE.Vector2(0.238, 0.56 * shaftLen),
    new THREE.Vector2(0.228, 0.62 * shaftLen),
    new THREE.Vector2(0.214, 0.88 * shaftLen),
    new THREE.Vector2(0.204, shaftLen),
    new THREE.Vector2(0.01, shaftLen),
  ];
  const mainShaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 16), stoneBaseMat);
  mainShaft.position.y = shaftBotY;
  mainShaft.castShadow = true;
  mainShaft.receiveShadow = true;
  staticGroup.add(mainShaft);

  // 8 Vertical Carved Arris Flute Ribs along the stone column
  const ribGeo = new THREE.CylinderGeometry(0.022, 0.030, shaftLen * 0.94, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(ribGeo, stoneCarveMat);
    rib.position.set(Math.cos(a) * 0.242, shaftBotY + shaftLen * 0.5, Math.sin(a) * 0.242);
    // Tilt slightly inward matching column taper (~2.2 deg)
    rib.rotation.z = Math.cos(a) * 0.042;
    rib.rotation.x = -Math.sin(a) * 0.042;
    staticGroup.add(rib);
  }

  // Carved Stone Decorative Sleeve Band just below mid-belt
  const lowerCarveBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.254, 0.260, 0.24, 16, 1, true),
    stoneReliefMat,
  );
  const beltY = shaftBotY + shaftLen * 0.50;
  lowerCarveBand.position.y = beltY - 0.22;
  staticGroup.add(lowerCarveBand);

  // Mid-Shaft Repoussé Bronze & Gold Mekhala Belt with Embossed Rosettes + Hanging Kinkini Bells
  const beltCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.256, 0.256, 0.16, 16),
    repousseMat,
  );
  beltCore.position.y = beltY;
  const beltTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.022, 8, 24), bronzeMat);
  beltTopRing.rotation.x = Math.PI * 0.5;
  beltTopRing.position.y = beltY + 0.088;
  const beltBotRing = new THREE.Mesh(new THREE.TorusGeometry(0.264, 0.022, 8, 24), bronzeMat);
  beltBotRing.rotation.x = Math.PI * 0.5;
  beltBotRing.position.y = beltY - 0.088;
  staticGroup.add(beltCore, beltTopRing, beltBotRing);

  const rosetteRingGeo = new THREE.TorusGeometry(0.026, 0.008, 6, 12);
  const rosetteGemGeo = new THREE.SphereGeometry(0.015, 8, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.cos(a) * 0.264;
    const rz = Math.sin(a) * 0.264;
    const ros = new THREE.Mesh(rosetteRingGeo, goldMat);
    ros.rotation.y = Math.PI * 0.5 - a;
    ros.position.set(rx, beltY, rz);
    const gem = new THREE.Mesh(rosetteGemGeo, i % 2 === 0 ? sindoorMat : goldMat);
    gem.position.set(Math.cos(a) * 0.27, beltY, Math.sin(a) * 0.27);
    staticGroup.add(ros, gem);

    // 8 Suspended Bronze Kinkini Bells hanging beneath the Mekhala Belt
    const bell = createBronzeBellGroup(
      kinkiniBellBodyGeo,
      kinkiniRingGeo,
      kinkiniClapperGeo,
      bronzeMat,
      goldMat,
    );
    bell.position.set(Math.cos(a) * 0.285, beltY - 0.098, Math.sin(a) * 0.285);
    staticGroup.add(bell);
  }

  // Upper Shaft Carved Stone Collar + Ceremonial Draped Marigold & Crimson Garland Swags
  const upperBandY = shaftTopY - 0.24;
  const upperStoneBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.236, 0.20, 16, 1, true),
    stoneReliefMat,
  );
  upperStoneBand.position.y = upperBandY - 0.14;
  const upperGarlandCollar = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.024, 8, 24), bronzeMat);
  upperGarlandCollar.rotation.x = Math.PI * 0.5;
  upperGarlandCollar.position.y = upperBandY + 0.05;
  staticGroup.add(upperStoneBand, upperGarlandCollar);

  // 4 Festive Marigold Swags knotted around the upper necking
  const marigoldSwagGeo = (() => {
    const r = 0.242;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(r, 0, 0),
      new THREE.Vector3(r * 0.94, -0.095, r * 0.42),
      new THREE.Vector3(r * 0.74, -0.14, r * 0.74),
      new THREE.Vector3(r * 0.42, -0.095, r * 0.94),
      new THREE.Vector3(0, 0, r),
    ]);
    return new THREE.TubeGeometry(curve, 14, 0.028, 8, false);
  })();
  const crimsonFlowerGeo = new THREE.SphereGeometry(0.036, 8, 6);
  const tasselDropGeo = new THREE.ConeGeometry(0.022, 0.095, 7);

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const swag = new THREE.Mesh(marigoldSwagGeo, marigoldMat);
    swag.position.y = upperBandY + 0.04;
    swag.rotation.y = a;
    const knot = new THREE.Mesh(crimsonFlowerGeo, sindoorMat);
    knot.position.set(Math.cos(a) * 0.252, upperBandY + 0.04, Math.sin(a) * 0.252);
    const drop = new THREE.Mesh(tasselDropGeo, goldMat);
    drop.rotation.x = Math.PI;
    drop.position.set(Math.cos(a) * 0.258, upperBandY - 0.035, Math.sin(a) * 0.258);
    staticGroup.add(swag, knot, drop);
  }

  // =========================================================================
  // 4. LOTUS BELL CAPITAL, RIBBED AMALAKA & VOLUTE ABACUS (y = 3.24 .. 3.74 * scaleY)
  // =========================================================================
  const capNeckY = shaftTopY;
  const neckTorus1 = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.024, 8, 24), stoneCarveMat);
  neckTorus1.rotation.x = Math.PI * 0.5;
  neckTorus1.position.y = capNeckY + 0.015;
  const neckTorus2 = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.018, 8, 24), bronzeMat);
  neckTorus2.rotation.x = Math.PI * 0.5;
  neckTorus2.position.y = capNeckY + 0.05;
  const vermilionAccent = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.010, 6, 20),
    sindoorMat,
  );
  vermilionAccent.rotation.x = Math.PI * 0.5;
  vermilionAccent.position.y = capNeckY + 0.032;
  staticGroup.add(neckTorus1, neckTorus2, vermilionAccent);

  // Flared Bell Capital (Padma-Kumbha)
  const capBellProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.235, 0.09),
    new THREE.Vector2(0.320, 0.21),
    new THREE.Vector2(0.375, 0.29),
    new THREE.Vector2(0.340, 0.33),
    new THREE.Vector2(0.01, 0.33),
  ];
  const capBell = new THREE.Mesh(new THREE.LatheGeometry(capBellProfile, 24), stoneBaseMat);
  capBell.position.y = capNeckY + 0.055;
  capBell.castShadow = true;
  staticGroup.add(capBell);

  // Two Staggered Tiers of 12 Sculpted Curved Newari Lotus Leaves on Bell Capital
  for (let tier = 0; tier < 2; tier++) {
    const count = 12;
    const leafGeo = tier === 0 ? capitalLeafLowGeo : capitalLeafHighGeo;
    const ly = capNeckY + 0.075 + tier * 0.115;
    const lrad = 0.22 + tier * 0.068;
    const rotOff = tier * (Math.PI / count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rotOff;
      const leaf = new THREE.Mesh(leafGeo, stoneCarveMat);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - a;
      leaf.rotation.x = 0.50 + tier * 0.10;
      leaf.position.set(Math.cos(a) * lrad, ly, Math.sin(a) * lrad);
      staticGroup.add(leaf);
    }
  }

  // 12-Lobed Carved Stone Amalaka Ribbed Cushion (y = capNeckY + 0.38 .. + 0.48)
  const amalakaY = capNeckY + 0.415;
  const amalakaCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.085, 16),
    stoneBaseMat,
  );
  amalakaCore.position.y = amalakaY;
  staticGroup.add(amalakaCore);

  const amalakaLobeGeo = new THREE.SphereGeometry(0.058, 10, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lobe = new THREE.Mesh(amalakaLobeGeo, stoneCarveMat);
    lobe.scale.set(0.85, 0.78, 1.35);
    lobe.rotation.y = Math.PI * 0.5 - a;
    lobe.position.set(Math.cos(a) * 0.335, amalakaY, Math.sin(a) * 0.335);
    staticGroup.add(lobe);
  }

  // Molded Square Stone Abacus (Phalaka) + 4 Corner Scroll Volute Brackets
  const abacusY = amalakaY + 0.082;
  const abacus1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.048, 0.68), stoneCarveMat);
  abacus1.position.y = abacusY;
  abacus1.castShadow = true;
  const abacus2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.052, 0.76), stoneBaseMat);
  abacus2.position.y = abacusY + 0.048;
  abacus2.castShadow = true;
  staticGroup.add(abacus1, abacus2);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const scroll = new THREE.Mesh(cornerScrollGeo, stoneCarveMat);
    scroll.rotation.y = Math.PI * 0.5 - a;
    scroll.position.set(Math.cos(a) * 0.28, amalakaY - 0.12, Math.sin(a) * 0.28);
    staticGroup.add(scroll);
  }

  // =========================================================================
  // 5. MULTI-TIERED GILDED BRASS & BRONZE DEEPA-KALASHA CROWN
  // =========================================================================
  const crownBaseY = abacusY + 0.075;

  // Octagonal Bronze Mounting Plinth & Turned Brass Kalasha Pedestal Stem
  const bronzeHub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.075, 8), bronzeMat);
  bronzeHub.position.y = crownBaseY + 0.037;
  bronzeHub.rotation.y = Math.PI / 8;
  staticGroup.add(bronzeHub);

  const brassStemProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.18, 0.045),
    new THREE.Vector2(0.115, 0.11),
    new THREE.Vector2(0.165, 0.165),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.19, 0.27),
    new THREE.Vector2(0.01, 0.27),
  ];
  const brassStem = new THREE.Mesh(new THREE.LatheGeometry(brassStemProfile, 24), repousseMat);
  brassStem.position.y = crownBaseY + 0.065;
  brassStem.castShadow = true;
  staticGroup.add(brassStem);

  // 4 Diagonal S-Curved Aged-Bronze Makara/Lotus Lamp Arms holding Secondary Diyo Saucers
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0.16),
    new THREE.Vector3(0, -0.02, 0.30),
    new THREE.Vector3(0, 0.03, 0.44),
    new THREE.Vector3(0, 0.13, 0.54),
    new THREE.Vector3(0, 0.18, 0.56),
  ]);
  const armTubeGeo = new THREE.TubeGeometry(armCurve, 18, 0.022, 8, false);
  const armScrollGeo = new THREE.TorusGeometry(0.042, 0.011, 6, 14);
  const sideSaucerProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.038, 0.022),
    new THREE.Vector2(0.105, 0.048),
    new THREE.Vector2(0.122, 0.072),
    new THREE.Vector2(0.110, 0.076),
    new THREE.Vector2(0.088, 0.052),
    new THREE.Vector2(0.005, 0.035),
  ];
  const sideSaucerGeo = new THREE.LatheGeometry(sideSaucerProfile, 18);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const armRoot = new THREE.Group();
    armRoot.rotation.y = Math.PI * 0.5 - a;
    armRoot.position.y = crownBaseY + 0.05;

    const armMesh = new THREE.Mesh(armTubeGeo, bronzeMat);
    const armCollar = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), goldMat);
    armCollar.position.set(0, 0.03, 0.44);
    const armUnderScroll = new THREE.Mesh(armScrollGeo, bronzeMat);
    armUnderScroll.rotation.y = Math.PI * 0.5;
    armUnderScroll.position.set(0, 0.05, 0.32);

    const saucer = new THREE.Mesh(sideSaucerGeo, goldMat);
    saucer.position.set(0, 0.175, 0.56);
    saucer.castShadow = true;

    const sideBell = createBronzeBellGroup(
      kinkiniBellBodyGeo,
      kinkiniRingGeo,
      kinkiniClapperGeo,
      bronzeMat,
      goldMat,
    );
    sideBell.position.set(0, 0.0, 0.44);

    armRoot.add(armMesh, armCollar, armUnderScroll, saucer, sideBell);
    staticGroup.add(armRoot);

    // Secondary glowing Diyo flame on each diagonal bronze arm
    const sideFlame = createRealisticDiyoFireRig({
      includeGheeBowlRadius: 0.082,
      includeWick: true,
      flameRadius: 0.025,
      flameHeight: 0.125,
      haloScale: 0.42,
      wickLeanZ: 0.05,
    });
    sideFlame.position.set(Math.cos(a) * 0.56, crownBaseY + 0.275, Math.sin(a) * 0.56);
    flameGroup.add(sideFlame);
  }

  // Primary Sacred Oil Cauldron (Maha-Taila-Patra, y = crownBaseY + 0.32 .. + 0.62)
  const cauldronY = crownBaseY + 0.315;
  const cauldronOuterProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.29, 0.055),
    new THREE.Vector2(0.41, 0.135),
    new THREE.Vector2(0.48, 0.22),
    new THREE.Vector2(0.53, 0.265),
    new THREE.Vector2(0.545, 0.295),
    new THREE.Vector2(0.495, 0.305),
    new THREE.Vector2(0.46, 0.255),
    new THREE.Vector2(0.36, 0.195),
    new THREE.Vector2(0.01, 0.185),
  ];
  const cauldronMesh = new THREE.Mesh(
    new THREE.LatheGeometry(cauldronOuterProfile, 28),
    repousseMat,
  );
  cauldronMesh.position.y = cauldronY;
  cauldronMesh.castShadow = true;
  staticGroup.add(cauldronMesh);

  // Contrasting Aged-Bronze Gadrooned Collar & Lip Band on Cauldron
  const cauldronRimBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.515, 0.020, 8, 28),
    bronzeMat,
  );
  cauldronRimBand.rotation.x = Math.PI * 0.5;
  cauldronRimBand.position.y = cauldronY + 0.26;
  const cauldronBaseBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.225, 0.018, 8, 24),
    bronzeMat,
  );
  cauldronBaseBand.rotation.x = Math.PI * 0.5;
  cauldronBaseBand.position.y = cauldronY + 0.025;
  staticGroup.add(cauldronRimBand, cauldronBaseBand);

  // 16 Sculpted Upward Golden Repoussé Lotus Petals Wrapping the Cauldron Exterior
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cPetal = new THREE.Mesh(cauldronPetalGeo, i % 2 === 0 ? goldMat : bronzeMat);
    cPetal.rotation.order = 'YXZ';
    cPetal.rotation.y = Math.PI * 0.5 - a;
    cPetal.rotation.x = 0.72;
    cPetal.position.set(Math.cos(a) * 0.31, cauldronY + 0.075, Math.sin(a) * 0.31);
    staticGroup.add(cPetal);
  }

  // 8 Projecting Beak-Spouted Brass Diyo Cups + Radiating Flames around Cauldron Rim
  const spoutCupProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.068, 0.042),
    new THREE.Vector2(0.076, 0.058),
    new THREE.Vector2(0.062, 0.060),
    new THREE.Vector2(0.042, 0.032),
    new THREE.Vector2(0.004, 0.026),
  ];
  const spoutCupGeo = new THREE.LatheGeometry(spoutCupProfile, 14);
  const spoutLipGeo = new THREE.ConeGeometry(0.032, 0.068, 4);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cupGroup = new THREE.Group();
    cupGroup.rotation.y = Math.PI * 0.5 - a;
    cupGroup.position.set(Math.cos(a) * 0.515, cauldronY + 0.275, Math.sin(a) * 0.515);

    const cup = new THREE.Mesh(spoutCupGeo, goldMat);
    const lip = new THREE.Mesh(spoutLipGeo, goldMat);
    lip.rotation.x = Math.PI * 0.44;
    lip.scale.set(1.0, 1.0, 0.45);
    lip.position.set(0, 0.045, 0.062);
    cupGroup.add(cup, lip);
    staticGroup.add(cupGroup);

    const rimFlame = createRealisticDiyoFireRig({
      includeWick: true,
      flameRadius: 0.021,
      flameHeight: 0.105,
      haloScale: 0.34,
      wickLeanZ: 0.08,
    });
    rimFlame.position.set(
      Math.cos(a) * 0.548,
      cauldronY + 0.322,
      Math.sin(a) * 0.548,
    );
    flameGroup.add(rimFlame);
  }

  // 4 Delicate Hanging Brass Bells suspended under the Cauldron Shoulder
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const cBell = createBronzeBellGroup(
      kinkiniBellBodyGeo,
      kinkiniRingGeo,
      kinkiniClapperGeo,
      bronzeMat,
      goldMat,
    );
    cBell.scale.setScalar(1.25);
    cBell.position.set(Math.cos(a) * 0.42, cauldronY + 0.13, Math.sin(a) * 0.42);
    staticGroup.add(cBell);
  }

  // Central Sacred Akhanda Jyoti Reservoir & Multi-Tongue Turbulent Cauldron Fire Rig
  const mainFlame = createRealisticCauldronFireRig({
    includeGheeBowlRadius: 0.38,
    flameRadius: 0.165,
    flameHeight: 0.48,
    haloScale: 0.48,
    sparkCount: 34,
  });
  mainFlame.position.y = cauldronY + 0.225;
  flameGroup.add(mainFlame);

  // Warm Flickering PointLight pooled cleanly by WorldEngine
  const lampLight = new THREE.PointLight(0xffb44c, 1.5, 13, 1.65);
  lampLight.position.set(0, cauldronY + 0.62, 0);
  lampLight.userData.warmFlicker = true;
  lampLight.userData.flickerAmp = 0.07;
  lampLight.userData.intensityScale = 0.95;
  root.add(lampLight);
  beaconLights.push(lampLight);

  // Merge static carved stone & metalwork meshes by material (flames stay dynamic via noMerge)
  mergeStaticMeshesByMaterial(staticGroup, { preserveCustomShaderMaterials: true });

  return { group: root, beaconLights };
}

/**
 * Builds an ultra-detailed, authentic Nepali Panchadhatu Cast-Brass Deepstambha
 * (6.75m ceremonial courtyard oil-lamp pillar flanking the Golden Nandi Bull):
 * - Carved granite & honed basalt Pitha pedestal with corner balusters, 4 mandala reliefs & corner mini-Kalashes
 * - Double Vishva-Padma bronze & brass lotus base cushion + octagonal Gavaksha niche collar
 * - Fluted Lathe-turned chased cast-brass column with aged-bronze arris ribs, repoussé Mekhala sleeves & marigold swags
 * - 4 graduated lamp tiers with 24 radial S-curved scroll bracket arms, 24 Lathe-turned Padma-Diyo beak chalices,
 *   24 suspended bronze Kinkini wind bells, and 24 realistic volumetric shader oil-lamp flames
 * - Sculpted 24-petal Padma-Kumbha lotus capital, ribbed Amalaka, volute abacus & multi-tier Golden Gajur spire
 */
export function buildDetailedBrassDeepstambha(
  mats: PashupatinathPbrMaterials,
  height = 6.75,
): StoneDeepstambhaBuild {
  const root = new THREE.Group();
  root.name = 'TwinBrassDeepstambha';

  const staticGroup = new THREE.Group();
  const flameGroup = new THREE.Group();
  flameGroup.userData.noMerge = true;
  flameGroup.userData.nonCollidable = true;
  root.add(staticGroup, flameGroup);

  const beaconLights: THREE.PointLight[] = [];
  const scaleY = height / 6.75;

  const stoneBaseMat = mats.gateBasaltShaftMat;
  const stoneCarveMat = mats.gateCapitalStoneMat;
  const stoneReliefMat = mats.deepstambhaCarvedStoneMat;
  const bronzeMat = mats.agedBronzeMat;
  const repousseMat = mats.deepstambhaRepousseBrassMat;
  const marigoldMat = mats.marigoldMat;
  const sindoorMat = mats.sindoorMat;

  // Smooth chased cast-brass & polished gold-brass PBR materials (zero grid-tile texture artifacts)
  const castBrassMat = new THREE.MeshStandardMaterial({
    color: 0xe4ad38,
    metalness: 0.90,
    roughness: 0.22,
  });
  const polishedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf7cf60,
    metalness: 0.93,
    roughness: 0.16,
  });

  // Shared sculpted geometries
  const plinthPetalUpGeo = createLotusPetalGeometry(0.105, 0.16, 0.022, 0.006);
  const plinthPetalDownGeo = createLotusPetalGeometry(0.10, 0.14, 0.020, 0.006);
  const capitalLeafLowGeo = createLotusPetalGeometry(0.105, 0.19, 0.022, 0.006);
  const capitalLeafHighGeo = createLotusPetalGeometry(0.115, 0.22, 0.024, 0.006);
  const mandalaPetalGeo = createLotusPetalGeometry(0.036, 0.052, 0.009, 0.0025);
  const miniKalashGeo = createCarvedMiniKalashGeo(0.062, 0.20);
  const cornerScrollGeo = createCornerScrollVoluteGeo(0.95);

  const kinkiniBellBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.064),
      new THREE.Vector2(0.015, 0.058),
      new THREE.Vector2(0.020, 0.034),
      new THREE.Vector2(0.028, 0.009),
      new THREE.Vector2(0.032, 0.002),
      new THREE.Vector2(0.024, 0.002),
    ],
    12,
  );
  const kinkiniRingGeo = new THREE.TorusGeometry(0.010, 0.0032, 6, 10);
  const kinkiniClapperGeo = new THREE.SphereGeometry(0.008, 8, 6);

  // =========================================================================
  // 1. CARVED STONE PITHA PEDESTAL (1.20m footprint inside 0.72m collider, y = 0..1.04)
  // =========================================================================
  const subSlab = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.10, 1.20), stoneCarveMat);
  subSlab.position.y = 0.05;
  subSlab.castShadow = true;
  subSlab.receiveShadow = true;

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 1.08), stoneBaseMat);
  step1.position.y = 0.14;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const ogeeProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.50, 0.0),
    new THREE.Vector2(0.48, 0.042),
    new THREE.Vector2(0.43, 0.075),
    new THREE.Vector2(0.42, 0.095),
    new THREE.Vector2(0.01, 0.095),
  ];
  const ogeeBase = new THREE.Mesh(new THREE.LatheGeometry(ogeeProfile, 4), stoneCarveMat);
  ogeeBase.rotation.y = Math.PI * 0.25;
  ogeeBase.scale.set(1.36, 1.0, 1.36);
  ogeeBase.position.y = 0.18;

  const waistCore = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.36, 0.80), stoneBaseMat);
  waistCore.position.y = 0.455;
  waistCore.castShadow = true;
  waistCore.receiveShadow = true;
  staticGroup.add(subSlab, step1, ogeeBase, waistCore);

  // 4 Turned Corner Baluster Pilasters
  const cornerBalusterGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.054, 0.0),
      new THREE.Vector2(0.058, 0.038),
      new THREE.Vector2(0.039, 0.085),
      new THREE.Vector2(0.060, 0.18),
      new THREE.Vector2(0.037, 0.275),
      new THREE.Vector2(0.054, 0.32),
      new THREE.Vector2(0.058, 0.36),
    ],
    12,
  );
  for (const sx of [-0.39, 0.39]) {
    for (const sz of [-0.39, 0.39]) {
      const pilaster = new THREE.Mesh(cornerBalusterGeo, stoneCarveMat);
      pilaster.position.set(sx, 0.275, sz);
      pilaster.castShadow = true;
      const capBlock = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.042, 0.135), stoneCarveMat);
      capBlock.position.set(sx, 0.635, sz);
      const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.042, 0.135), stoneCarveMat);
      baseBlock.position.set(sx, 0.295, sz);
      staticGroup.add(pilaster, capBlock, baseBlock);
    }
  }

  // 4 Cardinal Stone & Panchadhatu Brass Mandala Relief Panels
  const frameBarHGeo = new THREE.BoxGeometry(0.52, 0.042, 0.042);
  const frameBarVGeo = new THREE.BoxGeometry(0.042, 0.28, 0.042);
  const waistBackGeo = new THREE.BoxGeometry(0.46, 0.24, 0.018);
  const mandalaOuterRingGeo = new THREE.TorusGeometry(0.108, 0.015, 10, 24);
  const mandalaInnerRingGeo = new THREE.TorusGeometry(0.044, 0.009, 10, 18);
  const mandalaBossGeo = new THREE.SphereGeometry(0.031, 14, 10);

  for (let i = 0; i < 4; i++) {
    const faceGroup = new THREE.Group();
    faceGroup.rotation.y = i * Math.PI * 0.5;
    faceGroup.position.y = 0.455;

    const backPlate = new THREE.Mesh(waistBackGeo, stoneReliefMat);
    backPlate.position.z = 0.402;
    const topBar = new THREE.Mesh(frameBarHGeo, stoneBaseMat);
    topBar.position.set(0, 0.135, 0.412);
    const botBar = new THREE.Mesh(frameBarHGeo, stoneBaseMat);
    botBar.position.set(0, -0.135, 0.412);
    const leftBar = new THREE.Mesh(frameBarVGeo, stoneBaseMat);
    leftBar.position.set(-0.245, 0, 0.412);
    const rightBar = new THREE.Mesh(frameBarVGeo, stoneBaseMat);
    rightBar.position.set(0.245, 0, 0.412);

    const outerRing = new THREE.Mesh(mandalaOuterRingGeo, bronzeMat);
    outerRing.position.z = 0.421;
    const innerRing = new THREE.Mesh(mandalaInnerRingGeo, castBrassMat);
    innerRing.position.z = 0.427;
    const boss = new THREE.Mesh(mandalaBossGeo, polishedGoldMat);
    boss.scale.set(1, 1, 0.52);
    boss.position.z = 0.426;

    faceGroup.add(backPlate, topBar, botBar, leftBar, rightBar, outerRing, innerRing, boss);
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const mp = new THREE.Mesh(
        mandalaPetalGeo,
        p % 2 === 0 ? castBrassMat : bronzeMat,
      );
      mp.position.set(Math.cos(pa) * 0.047, Math.sin(pa) * 0.047, 0.420);
      mp.rotation.order = 'ZYX';
      mp.rotation.z = pa - Math.PI * 0.5;
      mp.rotation.x = -0.04;
      faceGroup.add(mp);
    }
    staticGroup.add(faceGroup);
  }

  // Overhanging Molded Cornice + 4 Corner Brass Mini-Kalash Finials
  const corniceLower = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.052, 0.94), stoneCarveMat);
  corniceLower.position.y = 0.665;
  const corniceMid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.068, 1.06), stoneCarveMat);
  corniceMid.position.y = 0.725;
  corniceMid.castShadow = true;
  const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.044, 0.92), stoneBaseMat);
  corniceCap.position.y = 0.781;
  staticGroup.add(corniceLower, corniceMid, corniceCap);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rCorner = 0.55;
    const cx = Math.cos(a) * rCorner;
    const cz = Math.sin(a) * rCorner;
    const cornerFinial = new THREE.Mesh(miniKalashGeo, castBrassMat);
    cornerFinial.position.set(cx, 0.76, cz);
    cornerFinial.castShadow = true;
    const finialPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.14), bronzeMat);
    finialPlinth.position.set(cx, 0.76, cz);
    finialPlinth.rotation.y = Math.PI * 0.25;
    staticGroup.add(finialPlinth, cornerFinial);
  }

  // =========================================================================
  // 2. VISHVA-PADMA DOUBLE LOTUS CUSHION & OCTAGONAL BRONZE COLLAR (y = 0.80 .. 1.46)
  // =========================================================================
  const lotusDrumProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.43, 0.042),
    new THREE.Vector2(0.30, 0.105),
    new THREE.Vector2(0.39, 0.18),
    new THREE.Vector2(0.36, 0.21),
    new THREE.Vector2(0.01, 0.21),
  ];
  const lotusDrum = new THREE.Mesh(new THREE.LatheGeometry(lotusDrumProfile, 24), bronzeMat);
  lotusDrum.position.y = 0.803;
  lotusDrum.castShadow = true;
  staticGroup.add(lotusDrum);

  const lotusBeadRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.020, 8, 24), polishedGoldMat);
  lotusBeadRing.rotation.x = Math.PI * 0.5;
  lotusBeadRing.position.y = 0.908;
  staticGroup.add(lotusBeadRing);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const upPetal = new THREE.Mesh(plinthPetalUpGeo, i % 2 === 0 ? castBrassMat : bronzeMat);
    upPetal.rotation.order = 'YXZ';
    upPetal.rotation.y = Math.PI * 0.5 - a;
    upPetal.rotation.x = 0.42;
    upPetal.position.set(Math.cos(a) * 0.315, 0.908, Math.sin(a) * 0.315);
    staticGroup.add(upPetal);

    const a2 = a + Math.PI / 16;
    const downPetal = new THREE.Mesh(plinthPetalDownGeo, i % 2 === 0 ? bronzeMat : castBrassMat);
    downPetal.rotation.order = 'YXZ';
    downPetal.rotation.y = Math.PI * 0.5 - a2;
    downPetal.rotation.x = Math.PI - 0.38;
    downPetal.position.set(Math.cos(a2) * 0.325, 0.903, Math.sin(a2) * 0.325);
    staticGroup.add(downPetal);
  }

  // Octagonal Bronze & Repoussé Base Drum (y = 1.01 .. 1.42)
  const octBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.325, 0.40, 8), bronzeMat);
  octBaseCollar.position.y = 1.21;
  octBaseCollar.rotation.y = Math.PI / 8;
  octBaseCollar.castShadow = true;
  staticGroup.add(octBaseCollar);

  const archGeo = new THREE.TorusGeometry(0.095, 0.019, 8, 16, Math.PI * 1.18);
  const miniPillarGeo = new THREE.CylinderGeometry(0.016, 0.019, 0.19, 8);
  const nicheEmblemGeo = createCarvedMiniKalashGeo(0.032, 0.12);

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const niche = new THREE.Group();
    niche.rotation.y = Math.PI * 0.5 - a;
    niche.position.set(Math.cos(a) * 0.288, 1.20, Math.sin(a) * 0.288);

    const arch = new THREE.Mesh(archGeo, castBrassMat);
    arch.position.set(0, 0.042, 0.012);
    arch.rotation.z = -Math.PI * 0.09;
    const kirtimukhaApex = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.058, 5), polishedGoldMat);
    kirtimukhaApex.position.set(0, 0.155, 0.015);
    const lPost = new THREE.Mesh(miniPillarGeo, castBrassMat);
    lPost.position.set(-0.092, -0.048, 0.01);
    const rPost = new THREE.Mesh(miniPillarGeo, castBrassMat);
    rPost.position.set(0.092, -0.048, 0.01);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.030, 0.038), bronzeMat);
    sill.position.set(0, -0.15, 0.012);
    const emblem = new THREE.Mesh(nicheEmblemGeo, polishedGoldMat);
    emblem.position.set(0, -0.125, 0.016);

    niche.add(arch, kirtimukhaApex, lPost, rPost, sill, emblem);
    staticGroup.add(niche);
  }

  // Beaded Astragal Collar separating Octagonal Drum from Main Cast-Brass Shaft
  const collarBronzeRing = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.026, 10, 24), bronzeMat);
  collarBronzeRing.rotation.x = Math.PI * 0.5;
  collarBronzeRing.position.y = 1.42;
  const collarBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.020, 8, 24), castBrassMat);
  collarBrassRing.rotation.x = Math.PI * 0.5;
  collarBrassRing.position.y = 1.455;
  staticGroup.add(collarBronzeRing, collarBrassRing);

  const pearlBeadGeo = new THREE.SphereGeometry(0.016, 8, 6);
  for (let i = 0; i < 16; i++) {
    const ba = (i / 16) * Math.PI * 2;
    const bead = new THREE.Mesh(pearlBeadGeo, polishedGoldMat);
    bead.position.set(Math.cos(ba) * 0.296, 1.455, Math.sin(ba) * 0.296);
    staticGroup.add(bead);
  }

  // =========================================================================
  // 3. FLUTED & TURNED CHASED CAST-BRASS SHAFT (y = 1.46 .. 5.82 * scaleY)
  // =========================================================================
  const shaftBotY = 1.46;
  const shaftTopY = 5.82 * scaleY;
  const shaftLen = shaftTopY - shaftBotY;

  const shaftProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.232, 0.12 * shaftLen),
    new THREE.Vector2(0.214, 0.34 * shaftLen),
    new THREE.Vector2(0.200, 0.42 * shaftLen),
    new THREE.Vector2(0.200, 0.54 * shaftLen),
    new THREE.Vector2(0.186, 0.68 * shaftLen),
    new THREE.Vector2(0.165, 0.88 * shaftLen),
    new THREE.Vector2(0.148, shaftLen),
    new THREE.Vector2(0.01, shaftLen),
  ];
  const mainShaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 24), castBrassMat);
  mainShaft.position.y = shaftBotY;
  mainShaft.castShadow = true;
  mainShaft.receiveShadow = true;
  staticGroup.add(mainShaft);

  // 8 Tapered Vertical Aged-Bronze Arris Ribs giving authentic fluted metal relief
  const ribGeo = new THREE.CylinderGeometry(0.016, 0.025, shaftLen * 0.95, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(ribGeo, bronzeMat);
    rib.position.set(Math.cos(a) * 0.194, shaftBotY + shaftLen * 0.5, Math.sin(a) * 0.194);
    rib.rotation.z = Math.cos(a) * 0.022;
    rib.rotation.x = -Math.sin(a) * 0.022;
    staticGroup.add(rib);
  }

  // 2 Chased Repoussé Mekhala Collar Sleeves with Rosettes & Hanging Kinkini Bells
  const rosetteRingGeo = new THREE.TorusGeometry(0.022, 0.007, 6, 12);
  const rosetteGemGeo = new THREE.SphereGeometry(0.013, 8, 6);
  for (const sleeveFrac of [0.33, 0.66]) {
    const sy = shaftBotY + shaftLen * sleeveFrac;
    const sRad = THREE.MathUtils.lerp(0.245, 0.148, sleeveFrac) + 0.012;
    const sleeveCore = new THREE.Mesh(new THREE.CylinderGeometry(sRad, sRad + 0.006, 0.14, 20), repousseMat);
    sleeveCore.position.y = sy;
    const topMolding = new THREE.Mesh(new THREE.TorusGeometry(sRad + 0.006, 0.016, 8, 24), bronzeMat);
    topMolding.rotation.x = Math.PI * 0.5;
    topMolding.position.y = sy + 0.075;
    const botMolding = new THREE.Mesh(new THREE.TorusGeometry(sRad + 0.010, 0.016, 8, 24), bronzeMat);
    botMolding.rotation.x = Math.PI * 0.5;
    botMolding.position.y = sy - 0.075;
    staticGroup.add(sleeveCore, topMolding, botMolding);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ros = new THREE.Mesh(rosetteRingGeo, polishedGoldMat);
      ros.rotation.y = Math.PI * 0.5 - a;
      ros.position.set(Math.cos(a) * (sRad + 0.008), sy, Math.sin(a) * (sRad + 0.008));
      const gem = new THREE.Mesh(rosetteGemGeo, i % 2 === 0 ? sindoorMat : polishedGoldMat);
      gem.position.set(Math.cos(a) * (sRad + 0.014), sy, Math.sin(a) * (sRad + 0.014));
      staticGroup.add(ros, gem);
    }
  }

  // Festive Draped Marigold & Crimson Garland Swags around Upper Necking
  const upperBandY = shaftTopY - 0.24;
  const upperGarlandCollar = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.020, 8, 24), bronzeMat);
  upperGarlandCollar.rotation.x = Math.PI * 0.5;
  upperGarlandCollar.position.y = upperBandY + 0.04;
  staticGroup.add(upperGarlandCollar);

  const marigoldSwagGeo = (() => {
    const r = 0.185;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(r, 0, 0),
      new THREE.Vector3(r * 0.94, -0.085, r * 0.42),
      new THREE.Vector3(r * 0.74, -0.125, r * 0.74),
      new THREE.Vector3(r * 0.42, -0.085, r * 0.94),
      new THREE.Vector3(0, 0, r),
    ]);
    return new THREE.TubeGeometry(curve, 14, 0.024, 8, false);
  })();
  const crimsonFlowerGeo = new THREE.SphereGeometry(0.030, 8, 6);
  const tasselDropGeo = new THREE.ConeGeometry(0.019, 0.085, 7);

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const swag = new THREE.Mesh(marigoldSwagGeo, marigoldMat);
    swag.position.y = upperBandY + 0.035;
    swag.rotation.y = a;
    const knot = new THREE.Mesh(crimsonFlowerGeo, sindoorMat);
    knot.position.set(Math.cos(a) * 0.194, upperBandY + 0.035, Math.sin(a) * 0.194);
    const drop = new THREE.Mesh(tasselDropGeo, polishedGoldMat);
    drop.rotation.x = Math.PI;
    drop.position.set(Math.cos(a) * 0.198, upperBandY - 0.035, Math.sin(a) * 0.198);
    staticGroup.add(swag, knot, drop);
  }

  // =========================================================================
  // 4. 4 GRADUATED BRASS OIL-LAMP GALLERIES (24 SCROLL ARMS, CHALICES, BELLS & FLAMES)
  // =========================================================================
  const spoutCupGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.0),
      new THREE.Vector2(0.034, 0.0),
      new THREE.Vector2(0.026, 0.018),
      new THREE.Vector2(0.072, 0.044),
      new THREE.Vector2(0.080, 0.062),
      new THREE.Vector2(0.068, 0.064),
      new THREE.Vector2(0.046, 0.036),
      new THREE.Vector2(0.004, 0.030),
    ],
    14,
  );
  const spoutLipGeo = new THREE.ConeGeometry(0.028, 0.062, 4);
  const galleryScrollGeo = new THREE.TorusGeometry(0.034, 0.0095, 6, 12);
  const galleryBossGeo = new THREE.SphereGeometry(0.024, 8, 6);

  for (let ring = 0; ring < 4; ring++) {
    const ry = (2.40 + ring * 0.95) * scaleY;
    const rad = 0.62 - ring * 0.075;
    const shaftFrac = THREE.MathUtils.clamp((ry - shaftBotY) / shaftLen, 0, 1);
    const shaftR = THREE.MathUtils.lerp(0.245, 0.148, shaftFrac);

    // Sculpted bronze & repoussé shaft hub clamp
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(shaftR + 0.032, shaftR + 0.038, 0.095, 20),
      repousseMat,
    );
    hub.position.y = ry - 0.04;
    const hubTopRing = new THREE.Mesh(new THREE.TorusGeometry(shaftR + 0.035, 0.015, 8, 24), bronzeMat);
    hubTopRing.rotation.x = Math.PI * 0.5;
    hubTopRing.position.y = ry + 0.008;
    const hubBotRing = new THREE.Mesh(new THREE.TorusGeometry(shaftR + 0.040, 0.015, 8, 24), bronzeMat);
    hubBotRing.rotation.x = Math.PI * 0.5;
    hubBotRing.position.y = ry - 0.088;
    staticGroup.add(hub, hubTopRing, hubBotRing);

    // Outer molded brass & aged-bronze gallery rings
    const outerBrassRing = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.026, 8, 30), castBrassMat);
    outerBrassRing.rotation.x = Math.PI * 0.5;
    outerBrassRing.position.y = ry;
    outerBrassRing.castShadow = true;

    const innerFiligreeRing = new THREE.Mesh(new THREE.TorusGeometry(rad - 0.075, 0.014, 6, 28), bronzeMat);
    innerFiligreeRing.rotation.x = Math.PI * 0.5;
    innerFiligreeRing.position.y = ry - 0.026;
    staticGroup.add(outerBrassRing, innerFiligreeRing);

    // S-curved scroll bracket arm connecting shaft hub to outer gallery ring
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, shaftR + 0.02),
      new THREE.Vector3(0, -0.095, (shaftR + rad) * 0.48),
      new THREE.Vector3(0, -0.045, rad - 0.075),
      new THREE.Vector3(0, 0.0, rad),
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 14, 0.017, 7, false);

    const tierPhase = (ring % 2) * (Math.PI / 6);
    for (let w = 0; w < 6; w++) {
      const wa = (w / 6) * Math.PI * 2 + tierPhase;
      const armRoot = new THREE.Group();
      armRoot.rotation.y = Math.PI * 0.5 - wa;
      armRoot.position.y = ry;

      const armMesh = new THREE.Mesh(armGeo, bronzeMat);
      const scroll = new THREE.Mesh(galleryScrollGeo, castBrassMat);
      scroll.rotation.y = Math.PI * 0.5;
      scroll.position.set(0, -0.048, (shaftR + rad) * 0.52);

      // Sculpted Lathe Padma-Diyo Chalice seated on the outer ring junction
      const chalice = new THREE.Mesh(spoutCupGeo, polishedGoldMat);
      chalice.position.set(0, 0.012, rad);
      chalice.castShadow = true;

      const lip = new THREE.Mesh(spoutLipGeo, polishedGoldMat);
      lip.rotation.x = Math.PI * 0.44;
      lip.scale.set(1.0, 1.0, 0.44);
      lip.position.set(0, 0.056, rad + 0.062);

      const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 14), bronzeMat);
      collarRing.rotation.x = Math.PI * 0.5;
      collarRing.position.set(0, 0.012, rad);

      // Hanging miniature bronze Kinkini wind bell suspended beneath the arm
      const bell = createBronzeBellGroup(
        kinkiniBellBodyGeo,
        kinkiniRingGeo,
        kinkiniClapperGeo,
        bronzeMat,
        polishedGoldMat,
      );
      bell.position.set(0, -0.035, rad - 0.075);

      // Decorative lotus boss at mid-span between chalices on the outer ring
      const midA = wa + Math.PI / 6;
      const midBoss = new THREE.Mesh(galleryBossGeo, polishedGoldMat);
      midBoss.scale.set(1, 0.7, 1);
      midBoss.position.set(Math.cos(midA) * rad, ry + 0.018, Math.sin(midA) * rad);
      staticGroup.add(midBoss);

      armRoot.add(armMesh, scroll, chalice, lip, collarRing, bell);
      staticGroup.add(armRoot);

      // Realistic Volumetric Shader Oil Flame seated cleanly inside the Padma-Diyo chalice
      const flame = createRealisticDiyoFireRig({
        includeGheeBowlRadius: 0.054,
        includeWick: true,
        flameRadius: 0.022,
        flameHeight: 0.105,
        haloScale: 0.36,
        wickLeanZ: 0.08,
      });
      flame.position.set(Math.cos(wa) * rad, ry + 0.064, Math.sin(wa) * rad);
      flameGroup.add(flame);
    }
  }

  // =========================================================================
  // 5. VISHVA-PADMA LOTUS CAPITAL & MULTI-TIER GOLDEN GAJUR CROWN (y = 5.82 .. 6.84)
  // =========================================================================
  const capNeckY = shaftTopY;
  const neckTorus1 = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.020, 8, 24), bronzeMat);
  neckTorus1.rotation.x = Math.PI * 0.5;
  neckTorus1.position.y = capNeckY + 0.012;
  const neckTorus2 = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.016, 8, 24), polishedGoldMat);
  neckTorus2.rotation.x = Math.PI * 0.5;
  neckTorus2.position.y = capNeckY + 0.044;
  staticGroup.add(neckTorus1, neckTorus2);

  const capBellProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.185, 0.08),
    new THREE.Vector2(0.255, 0.185),
    new THREE.Vector2(0.305, 0.255),
    new THREE.Vector2(0.275, 0.295),
    new THREE.Vector2(0.01, 0.295),
  ];
  const capBell = new THREE.Mesh(new THREE.LatheGeometry(capBellProfile, 24), bronzeMat);
  capBell.position.y = capNeckY + 0.05;
  capBell.castShadow = true;
  staticGroup.add(capBell);

  for (let tier = 0; tier < 2; tier++) {
    const count = 12;
    const leafGeo = tier === 0 ? capitalLeafLowGeo : capitalLeafHighGeo;
    const ly = capNeckY + 0.065 + tier * 0.10;
    const lrad = 0.175 + tier * 0.058;
    const rotOff = tier * (Math.PI / count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rotOff;
      const leaf = new THREE.Mesh(leafGeo, tier === 0 ? castBrassMat : polishedGoldMat);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - a;
      leaf.rotation.x = 0.50 + tier * 0.10;
      leaf.position.set(Math.cos(a) * lrad, ly, Math.sin(a) * lrad);
      staticGroup.add(leaf);
    }
  }

  // Ribbed Amalaka Cushion & Octagonal Abacus + Corner Scroll Volutes
  const amalakaY = capNeckY + 0.365;
  const amalakaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.072, 16), bronzeMat);
  amalakaCore.position.y = amalakaY;
  staticGroup.add(amalakaCore);

  const amalakaLobeGeo = new THREE.SphereGeometry(0.048, 10, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lobe = new THREE.Mesh(amalakaLobeGeo, castBrassMat);
    lobe.scale.set(0.85, 0.78, 1.35);
    lobe.rotation.y = Math.PI * 0.5 - a;
    lobe.position.set(Math.cos(a) * 0.265, amalakaY, Math.sin(a) * 0.265);
    staticGroup.add(lobe);
  }

  const abacusY = amalakaY + 0.072;
  const abacus1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.29, 0.044, 8), castBrassMat);
  abacus1.rotation.y = Math.PI / 8;
  abacus1.position.y = abacusY;
  const abacus2 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.33, 0.046, 8), bronzeMat);
  abacus2.rotation.y = Math.PI / 8;
  abacus2.position.y = abacusY + 0.044;
  staticGroup.add(abacus1, abacus2);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const scroll = new THREE.Mesh(cornerScrollGeo, castBrassMat);
    scroll.rotation.y = Math.PI * 0.5 - a;
    scroll.position.set(Math.cos(a) * 0.21, amalakaY - 0.11, Math.sin(a) * 0.21);

    const cKalash = new THREE.Mesh(miniKalashGeo, polishedGoldMat);
    cKalash.scale.setScalar(0.82);
    cKalash.position.set(Math.cos(a) * 0.27, abacusY + 0.065, Math.sin(a) * 0.27);

    const cBell = createBronzeBellGroup(
      kinkiniBellBodyGeo,
      kinkiniRingGeo,
      kinkiniClapperGeo,
      bronzeMat,
      polishedGoldMat,
    );
    cBell.position.set(Math.cos(a) * 0.31, abacusY + 0.025, Math.sin(a) * 0.31);
    staticGroup.add(scroll, cKalash, cBell);
  }

  // Multi-Tier Lathe-Turned Nepali Golden Gajur / Flame-Kalash Finial (y = abacusY + 0.067 .. +0.62)
  const gajurBaseY = abacusY + 0.067;
  const gajurProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.15, 0.045),
    new THREE.Vector2(0.195, 0.095),
    new THREE.Vector2(0.115, 0.14),
    new THREE.Vector2(0.175, 0.21),
    new THREE.Vector2(0.165, 0.275),
    new THREE.Vector2(0.078, 0.325),
    new THREE.Vector2(0.155, 0.345), // Chattra parasol canopy rim
    new THREE.Vector2(0.055, 0.375),
    new THREE.Vector2(0.088, 0.415),
    new THREE.Vector2(0.036, 0.475),
    new THREE.Vector2(0.014, 0.555),
    new THREE.Vector2(0.002, 0.615),
  ];
  const gajurMesh = new THREE.Mesh(new THREE.LatheGeometry(gajurProfile, 24), polishedGoldMat);
  gajurMesh.position.y = gajurBaseY;
  gajurMesh.castShadow = true;
  staticGroup.add(gajurMesh);

  const gajurBellyRing = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.014, 8, 24), bronzeMat);
  gajurBellyRing.rotation.x = Math.PI * 0.5;
  gajurBellyRing.position.y = gajurBaseY + 0.235;
  staticGroup.add(gajurBellyRing);

  // Warm Flickering PointLight
  const dpLight = new THREE.PointLight(0xffb44c, 1.6, 14, 1.65);
  dpLight.position.set(0, 4.9 * scaleY, 0);
  dpLight.userData.warmFlicker = true;
  dpLight.userData.flickerAmp = 0.07;
  dpLight.userData.intensityScale = 1.05;
  root.add(dpLight);
  beaconLights.push(dpLight);

  mergeStaticMeshesByMaterial(staticGroup, { preserveCustomShaderMaterials: true });

  return { group: root, beaconLights };
}
