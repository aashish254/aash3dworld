import * as THREE from 'three';
import { BOUDHA_COMPLEX } from './boudhanathData';
import { buildDetailedBoudhanathFence } from './boudhanathFenceCraft';
import {
  buildDetailedAjimaShrine,
  buildDetailedBoudhaGatehouse,
  buildDetailedKoraHouse,
  buildDetailedTibetanMerchantStall,
  buildSculptedTempleBellPavilion,
  buildTibetanGoldenGajur,
} from './boudhanathGateCraft';
import { buildDetailedSamtenlingGompa } from './boudhanathGompaCraft';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { StupaPbrMaterials } from './stupaTextures';

export interface BoudhaPlazaBuild {
  staticGroup: THREE.Group;
  dynamicGroup: THREE.Group;
  beaconLights: THREE.PointLight[];
  animatedNodes: THREE.Object3D[];
  templeBells: THREE.Group[];
  prayerWheelSpinners: THREE.Object3D[];
  gompaBowlHitTarget: THREE.Mesh;
  ajimaHitTarget: THREE.Mesh;
  triggerGompaBlessing: () => void;
  triggerAjimaOffering: () => void;
}


/**
 * Builds the 116m x 116m Boudhanath Granite Kora Plaza, matching Dachi-brick & wrought-iron
 * Perimeter Fencing with gilded Endless Knot / Dharmachakra medallions, the monumental South Kora Dwar
 * Entrance Archway, East & North gateways, 3-story Newari-Tibetan houses, Thangka stalls,
 * Ajima Pagoda Shrine, and the Walkable Northern Tibetan Monastery (Gompa) with 108 butter lamps & singing bowl.
 */
export function buildBoudhanathPlazaAndGompa(mats: StupaPbrMaterials): BoudhaPlazaBuild {
  const c = BOUDHA_COMPLEX;
  const staticGroup = new THREE.Group();
  const dynamicGroup = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];
  const templeBells: THREE.Group[] = [];
  const prayerWheelSpinners: THREE.Object3D[] = [];

  // =========================================================================
  // 1. GRANITE KORA PLAZA DECK & GATE ENTRANCE APRONS
  // =========================================================================
  const plazaSlab = new THREE.Mesh(
    new THREE.BoxGeometry(c.halfSize * 2, 0.22, c.halfSize * 2),
    mats.graniteFlagstoneMat,
  );
  plazaSlab.position.set(0, c.plazaY - 0.11, 0);
  plazaSlab.receiveShadow = true;
  staticGroup.add(plazaSlab);

  // Outer stone approach aprons cleanly bridging roads to South Kora Dwar, East & North gates (flush at ±58.0 with zero overlap)
  const aprons: Array<[number, number, number, number]> = [
    [0, c.halfSize + 3.252, 9.2, 6.5],
    [c.halfSize + 3.252, 0, 6.5, 8.4],
    [0, -c.halfSize - 3.252, 8.4, 6.5],
  ];
  for (const [ax, az, aw, ad] of aprons) {
    const apron = new THREE.Mesh(
      createUvScaledBox(aw, 0.22, ad, 2.4, 2.4),
      mats.graniteFlagstoneMat,
    );
    apron.position.set(ax, c.plazaY - 0.11, az);
    apron.receiveShadow = true;
    staticGroup.add(apron);
  }

  // =========================================================================
  // 2. ULTRA-DETAILED TIBETAN-NEWARI PERIMETER FENCE
  // =========================================================================
  const detailedFence = buildDetailedBoudhanathFence(c.halfSize, c.plazaY, mats);
  staticGroup.add(detailedFence);

  // =========================================================================
  // 3. GRAND TIBETAN-NEWARI SOUTH ENTRANCE ARCHWAY (KORA DWAR) + EAST/NORTH GATES
  // =========================================================================
  const hs = c.halfSize; // 58m

  for (const [gx, gz, rotY, isMain] of [
    [0, hs, 0, true],
    [hs, 0, Math.PI * 0.5, false],
    [0, -hs, Math.PI, false],
  ] as Array<[number, number, number, boolean]>) {
    staticGroup.add(
      buildDetailedBoudhaGatehouse({
        gx,
        gz,
        rotY,
        isMainSouth: isMain,
        plazaY: c.plazaY,
        mats,
        dynamicGroup,
        beaconLights,
        prayerWheelSpinners,
      }),
    );
  }

  // =========================================================================
  // 4. OUTER 3-STORY NEWARI-TIBETAN KORA HOUSES & THANGKA STALLS
  // =========================================================================
  const houseSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-46.0, -28.0, 10.6, 17.6, 3, Math.PI * 0.5, 0xead8be],
    [-46.0, 0.0, 10.6, 17.6, 3, Math.PI * 0.5, 0xd8875a],
    [-46.0, 28.0, 10.6, 17.6, 3, Math.PI * 0.5, 0xead8be],
    [-33.0, 46.5, 16.6, 9.6, 3, 0, 0xe2c79d],
    [33.0, 46.5, 16.6, 9.6, 3, 0, 0xc76b4c],
    [46.0, -28.0, 10.6, 17.6, 3, -Math.PI * 0.5, 0xe8d9bf],
    [46.0, 28.0, 10.6, 17.6, 3, -Math.PI * 0.5, 0xd58a5e],
    [-34.0, -45.0, 14.6, 9.6, 3, Math.PI, 0xe5d3b5],
    [34.0, -45.0, 14.6, 9.6, 3, Math.PI, 0xc87050],
  ];
  for (const [hx, hz, w, d, stories, ry, colorHex] of houseSpecs) {
    const house = buildDetailedKoraHouse(w, d, stories, mats, colorHex);
    house.position.set(hx, c.plazaY, hz);
    house.rotation.y = ry;
    staticGroup.add(house);
  }

  // Four Thangka & Singing-Bowl Merchant Stalls along the Kora diagonals
  const stallCoords: Array<[number, number]> = [
    [-33.5, 21.5],
    [33.5, 21.5],
    [-33.5, -21.5],
    [33.5, -21.5],
  ];
  for (let sIdx = 0; sIdx < stallCoords.length; sIdx++) {
    const [sx, sz] = stallCoords[sIdx];
    const stall = buildDetailedTibetanMerchantStall(mats, sIdx);
    stall.position.set(sx, c.plazaY, sz);
    stall.rotation.y = Math.atan2(-sx, -sz);
    staticGroup.add(stall);
  }

  // =========================================================================
  // 5. AJIMA (HARITI) TWO-TIER PAGODA SHRINE (OFF-AXIS -14.5, +34.5)
  // =========================================================================
  const ajimaBuilt = buildDetailedAjimaShrine(mats);
  ajimaBuilt.staticGroup.position.set(c.ajimaLocalX, c.plazaY, c.ajimaLocalZ);
  staticGroup.add(ajimaBuilt.staticGroup);

  for (const flameNode of ajimaBuilt.flameNodes) {
    flameNode.position.set(
      c.ajimaLocalX + flameNode.position.x,
      c.plazaY + flameNode.position.y,
      c.ajimaLocalZ + flameNode.position.z,
    );
    dynamicGroup.add(flameNode);
  }

  const ajimaLight = new THREE.PointLight(0xffa940, 2.8, 12, 1.8);
  ajimaLight.position.set(c.ajimaLocalX, c.plazaY + 2.15, c.ajimaLocalZ + 2.45);
  beaconLights.push(ajimaLight);
  dynamicGroup.add(ajimaLight);

  const ajimaBell = buildSculptedTempleBellPavilion(mats);
  ajimaBell.position.set(c.ajimaLocalX + 3.10, c.plazaY, c.ajimaLocalZ + 2.08);
  dynamicGroup.add(ajimaBell);
  templeBells.push(ajimaBell);

  const ajimaHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  ajimaHitTarget.position.set(c.ajimaLocalX, c.plazaY + 1.4, c.ajimaLocalZ + 2.7);
  ajimaHitTarget.userData.noMerge = true;
  ajimaHitTarget.userData.nonCollidable = true;
  dynamicGroup.add(ajimaHitTarget);

  // =========================================================================
  // 5B. INNER KORA DIAGONAL GREENERY PLANTERS, DAR-CHOG POLE & MARKET UMBRELLAS
  // =========================================================================
  // 16 Manicured courtyard shrubs in low whitewashed stone planters inside diagonal Mandala pockets
  const planterRimGeo = new THREE.CylinderGeometry(0.88, 0.92, 0.24, 14);
  const planterSoilGeo = new THREE.CylinderGeometry(0.76, 0.78, 0.27, 12);
  const bushMainGeo = new THREE.SphereGeometry(0.62, 10, 8);
  const bushTopGeo = new THREE.SphereGeometry(0.42, 8, 6);
  const blossomGeo = new THREE.SphereGeometry(0.08, 6, 5);
  for (let q = 0; q < 4; q++) {
    const qCenter = Math.PI * 0.25 + q * Math.PI * 0.5;
    for (const off of [-0.26, -0.09, 0.09, 0.26]) {
      const ang = qCenter + off;
      const pr = 26.25;
      const px = Math.cos(ang) * pr;
      const pz = Math.sin(ang) * pr;
      // Guarantee cardinal stair corridors stay completely clear
      if (Math.abs(px) < 5.0 || Math.abs(pz) < 5.0) continue;

      const planter = new THREE.Group();
      planter.position.set(px, c.plazaY, pz);

      const rim = new THREE.Mesh(planterRimGeo, mats.whiteStuccoMat);
      rim.position.y = 0.12;
      rim.castShadow = true;
      rim.receiveShadow = true;
      rim.userData.nonCollidable = true;

      const soil = new THREE.Mesh(planterSoilGeo, mats.carvedBasaltMat);
      soil.position.y = 0.135;
      soil.userData.nonCollidable = true;

      const shrubA = new THREE.Mesh(bushMainGeo, mats.courtyardFoliageMat);
      shrubA.scale.set(1.12, 0.88, 1.05);
      shrubA.position.set(0, 0.52, 0);
      shrubA.castShadow = true;
      shrubA.userData.nonCollidable = true;

      const shrubB = new THREE.Mesh(bushTopGeo, mats.courtyardFoliageMat);
      shrubB.scale.set(1.0, 0.92, 1.0);
      shrubB.position.set(0.18, 0.84, -0.14);
      shrubB.castShadow = true;
      shrubB.userData.nonCollidable = true;

      const blossom = new THREE.Mesh(blossomGeo, mats.marigoldMat);
      blossom.position.set(-0.26, 0.72, 0.24);
      blossom.userData.nonCollidable = true;

      planter.add(rim, soil, shrubA, shrubB, blossom);
      staticGroup.add(planter);
    }
  }

  // Iconic South-East Ceremonial Dar-chog Vertical Prayer-Flag Mast (+16.5, +33.5 — opposite Ajima)
  {
    const darchog = new THREE.Group();
    darchog.position.set(16.5, c.plazaY, 33.5);
    const dPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 1.18), mats.whiteStuccoMat);
    dPlinth.position.y = 0.21;
    dPlinth.castShadow = true;
    dPlinth.userData.nonCollidable = true;
    const dStep = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.84), mats.whiteStuccoMat);
    dStep.position.y = 0.59;
    dStep.userData.nonCollidable = true;
    const dPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.145, 13.4, 12),
      mats.tibetanVermilionWoodMat,
    );
    dPole.position.y = 6.7;
    dPole.castShadow = true;
    dPole.userData.nonCollidable = true;
    const dFinial = buildTibetanGoldenGajur(
      0.85,
      0.16,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    dFinial.position.y = 13.4;
    dFinial.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) child.userData.nonCollidable = true;
    });

    // Vertical 5-Color Stacked Prayer Cloth Banner flying down the Dar-chog mast
    const dBannerColors = [0x2563eb, 0xf8fafc, 0xdc2626, 0x16a34a, 0xeab308];
    const segH = 1.92;
    for (let bi = 0; bi < dBannerColors.length; bi++) {
      const segGeo = new THREE.PlaneGeometry(0.95, segH, 6, 10);
      const posAttr = segGeo.attributes.position;
      for (let vi = 0; vi < posAttr.count; vi++) {
        const vx = posAttr.getX(vi);
        const vy = posAttr.getY(vi);
        const uEdge = (vx + 0.475) / 0.95;
        posAttr.setZ(vi, Math.sin(uEdge * Math.PI * 1.4 + bi * 0.9 + vy * 0.8) * 0.14 * uEdge);
      }
      segGeo.computeVertexNormals();
      const segMat = new THREE.MeshStandardMaterial({
        color: dBannerColors[bi],
        roughness: 0.85,
        side: THREE.DoubleSide,
      });
      const segMesh = new THREE.Mesh(segGeo, segMat);
      segMesh.position.set(0.56, 12.1 - bi * segH, 0);
      segMesh.userData.nonCollidable = true;
      darchog.add(segMesh);
    }
    darchog.add(dPlinth, dStep, dPole, dFinial);
    staticGroup.add(darchog);
  }

  // Striped Tibetan Market / Sun Umbrellas near southern Thangka stalls & Ajima forecourt
  const umbrellaSpots: Array<[number, number, number]> = [
    [-31.2, 23.4, 0xffb703],
    [31.2, 23.4, 0xdc2626],
    [-10.6, 36.2, 0xeab308],
  ];
  for (const [ux, uz, trimColor] of umbrellaSpots) {
    const umb = new THREE.Group();
    umb.position.set(ux, c.plazaY, uz);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.18, 10), mats.graniteCurbMat);
    stand.position.y = 0.09;
    stand.userData.nonCollidable = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.55, 8), mats.carvedTeakWoodMat);
    shaft.position.y = 1.28;
    shaft.userData.nonCollidable = true;
    const canopyMat = new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.48, 0.56, 8, 1, true), canopyMat);
    canopy.position.y = 2.48;
    canopy.castShadow = true;
    canopy.userData.nonCollidable = true;
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.48, 0.16, 8, 1, true),
      mats.harmikaCrimsonValanceMat,
    );
    skirt.position.y = 2.14;
    skirt.userData.nonCollidable = true;
    umb.add(stand, shaft, canopy, skirt);
    staticGroup.add(umb);
  }

  // =========================================================================
  // 6. WALKABLE NORTHERN TIBETAN MONASTERY (GOMPA) AT Z = -43.5
  // =========================================================================
  const gompaBuild = buildDetailedSamtenlingGompa(mats);
  staticGroup.add(gompaBuild.staticGroup);

  const {
    giantWheelGroup,
    lampCupsInst,
    lampFlamesInst,
    flameOrigins,
    gompaLight,
    gompaBowlHitTarget,
    smokeNodes: gompaSmokeNodes,
  } = gompaBuild;
  prayerWheelSpinners.push(...gompaBuild.prayerWheelSpinners);

  dynamicGroup.add(giantWheelGroup, lampCupsInst, lampFlamesInst, ...gompaSmokeNodes);

  // Warm spotlight illuminating the Shakyamuni Buddha statue from above and in front with soft shadows
  const altarSpotTarget = new THREE.Object3D();
  altarSpotTarget.position.set(0, c.gompaFloorY + 2.55, -49.25);
  const altarSpot = new THREE.SpotLight(0xffe1a8, 5.2, 16, Math.PI * 0.24, 0.55, 1.4);
  altarSpot.position.set(0, c.gompaFloorY + 5.2, -45.6);
  altarSpot.target = altarSpotTarget;
  altarSpot.castShadow = true;
  altarSpot.shadow.mapSize.set(1024, 1024);
  altarSpot.shadow.bias = -0.0008;

  beaconLights.push(gompaLight);
  dynamicGroup.add(altarSpotTarget, altarSpot, gompaLight);

  let bowlBoostUntil = -10;
  const triggerGompaBlessing = () => {
    bowlBoostUntil = performance.now() / 1000 + 6.5;
    const pw = giantWheelGroup.userData.prayerWheel as { velocity: number };
    if (pw) pw.velocity = 14.0;
  };
  const triggerAjimaOffering = () => {
    bowlBoostUntil = performance.now() / 1000 + 4.5;
  };

  // Smooth flickering animation controller for all 108 monastery butter lamps
  const dummy = new THREE.Object3D();
  const lampCount = flameOrigins.length;
  const flameAnimNode = new THREE.Object3D();
  flameAnimNode.userData.noMerge = true;
  flameAnimNode.userData.onFlickerUpdate = (elapsed: number, lanternIntensity: number) => {
    const nowSec = performance.now() / 1000;
    const boosted = nowSec < bowlBoostUntil ? 1.45 : 1.0;
    gompaLight.intensity =
      (3.8 + Math.sin(elapsed * 5.2) * 0.45) * boosted * Math.max(0.85, lanternIntensity);
    for (let i = 0; i < lampCount; i++) {
      const f = flameOrigins[i];
      const fPulse = 0.84 + 0.24 * Math.sin(elapsed * 8.4 + f.phase);
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.42 * fPulse, (0.56 + fPulse * 0.16) * boosted, 0.42 * fPulse);
      dummy.updateMatrix();
      lampFlamesInst.setMatrixAt(i, dummy.matrix);
    }
    lampFlamesInst.instanceMatrix.needsUpdate = true;
  };
  dynamicGroup.add(flameAnimNode);
  animatedNodes.push(flameAnimNode);
  dynamicGroup.add(gompaBowlHitTarget);

  return {
    staticGroup,
    dynamicGroup,
    beaconLights,
    animatedNodes,
    templeBells,
    prayerWheelSpinners,
    gompaBowlHitTarget,
    ajimaHitTarget,
    triggerGompaBlessing,
    triggerAjimaOffering,
  };
}
