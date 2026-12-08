import * as THREE from 'three';
import { BOUDHA_COMPLEX } from './boudhanathData';
import { buildDetailedBoudhanathFence } from './boudhanathFenceCraft';
import {
  buildDetailedAjimaShrine,
  buildDetailedBoudhaGatehouse,
  buildDetailedKoraHouse,
  buildDetailedTibetanMerchantStall,
  buildDharmachakraAndTwinDeer,
  buildSculptedDhyaniBuddha,
  buildSculptedTempleBellPavilion,
  buildTibetanGoldenGajur,
} from './boudhanathGateCraft';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { createRectangularConcavePagodaRoofGeo } from './pumdikotGateCraft';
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
  const gompa = new THREE.Group();
  const gz = c.gompaCenterZ;
  const gHalfX = c.gompaHalfX; // 11.5m -> width 23m, depth 16m (-51.5..-35.5)
  const gFloorY = c.gompaFloorY; // 0.55m

  // Raised wooden-and-granite hall floor
  const gDeck = new THREE.Mesh(new THREE.BoxGeometry(gHalfX * 2, 0.42, 16.0), mats.monasteryFloorMat);
  gDeck.position.set(0, gFloorY - 0.21, gz);
  gDeck.receiveShadow = true;
  gompa.add(gDeck);

  // South approach stairs leading smoothly up from plazaY (0.35) to gompaFloorY (0.55)
  for (let s = 0; s < 3; s++) {
    const t = (s + 1) / 3;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 0.72), mats.graniteFlagstoneMat);
    tread.position.set(0, c.plazaY + (gFloorY - c.plazaY) * t - 0.04, c.gompaMaxZ + 2.2 - s * 0.72);
    tread.receiveShadow = true;
    gompa.add(tread);
  }

  // Hollow monastery walls (open South doorway |lx| <= 2.15)
  const wallH = 6.2;
  const wallThick = 0.75;
  const northWall = new THREE.Mesh(
    new THREE.BoxGeometry(gHalfX * 2, wallH, wallThick),
    mats.dachiBrickMat,
  );
  northWall.position.set(0, gFloorY + wallH * 0.5, c.gompaMinZ + wallThick * 0.5);
  northWall.castShadow = true;
  northWall.receiveShadow = true;
  gompa.add(northWall);

  for (const sx of [-gHalfX + wallThick * 0.5, gHalfX - wallThick * 0.5]) {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick, wallH, 16.0 - wallThick * 2 - 0.004),
      mats.dachiBrickMat,
    );
    sideWall.position.set(sx, gFloorY + wallH * 0.5, gz);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    gompa.add(sideWall);
  }

  // South front walls flanking open 4.3m doorway + carved doorway arch lintel
  const frontWingW = gHalfX - c.gompaDoorHalfX;
  for (const dir of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(frontWingW, wallH, wallThick),
      mats.dachiBrickMat,
    );
    wing.position.set(
      dir * (c.gompaDoorHalfX + frontWingW * 0.5),
      gFloorY + wallH * 0.5,
      c.gompaMaxZ - wallThick * 0.5,
    );
    wing.castShadow = true;
    wing.receiveShadow = true;
    gompa.add(wing);
  }
  const doorHeader = new THREE.Mesh(
    new THREE.BoxGeometry(c.gompaDoorHalfX * 2 + 0.16, 1.85, wallThick + 0.16),
    mats.tibetanVermilionWoodMat,
  );
  doorHeader.position.set(0, gFloorY + wallH - 0.92, c.gompaMaxZ - wallThick * 0.5);
  gompa.add(doorHeader);

  // Two-tier Golden & Crimson Tibetan Gompa Roof overhead (no ceiling drop occlusion)
  const gRoof1 = new THREE.Mesh(
    createUvScaledBox(gHalfX * 2 + 1.8, 0.48, 17.6, 2.2, 0.5),
    mats.tibetanFriezeWoodMat,
  );
  gRoof1.position.set(0, gFloorY + wallH + 0.24, gz);
  const gUpper = new THREE.Mesh(
    createUvScaledBox(15.0, 2.2, 10.0, 2.2, 1.0),
    mats.whiteStuccoMat,
  );
  gUpper.position.set(0, gFloorY + wallH + 1.5, gz);
  const gRoof2 = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(10.8, 7.2, 4.2, 1.8, 2.45, 0.28, 16, 10),
    mats.gildedCopperMat,
  );
  gRoof2.position.set(0, gFloorY + wallH + 2.55, gz);
  gRoof2.castShadow = true;
  const gGajur = buildTibetanGoldenGajur(
    1.75,
    0.34,
    mats.buddhaGoldMat,
    mats.agedBronzeMat,
    mats.turquoiseCabochonMat,
  );
  gGajur.position.set(0, gFloorY + wallH + 4.98, gz);
  // Dharmachakra & Twin Deer crest seated solidly on a stepped roof pedestal above gRoof1
  const gompaCrestPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.24, 0.78), mats.agedBronzeMat);
  gompaCrestPlinth.position.set(0, gFloorY + wallH + 0.60, c.gompaMaxZ - 0.15);
  const gompaCrestCap = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.08, 0.86), mats.gildedCopperMat);
  gompaCrestCap.position.set(0, gFloorY + wallH + 0.74, c.gompaMaxZ - 0.15);
  const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 1.02);
  dharmaCrest.position.set(0, gFloorY + wallH + 0.78, c.gompaMaxZ - 0.15);
  gompa.add(gRoof1, gUpper, gRoof2, gGajur, gompaCrestPlinth, gompaCrestCap, dharmaCrest);

  // Interior Red-and-Gold Lacquer Columns + Silk Thangkas
  for (const px of [-4.6, 4.6]) {
    for (const pz of [-40.5, -45.5]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, wallH, 12),
        mats.tibetanVermilionWoodMat,
      );
      col.position.set(px, gFloorY + wallH * 0.5, pz);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 0.95), mats.gildedCopperMat);
      cap.position.set(px, gFloorY + wallH - 0.16, pz);
      const thangka = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.55), mats.thangkaArtMat);
      thangka.position.set(px, gFloorY + 3.2, pz + 0.38);
      gompa.add(col, cap, thangka);
    }
  }

  // Crimson Monk Cushion Rows along West Wing
  for (let row = 0; row < 4; row++) {
    const cz = -48.0 + row * 2.4;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 1.4), mats.crimsonCushionMat);
    bench.position.set(-8.6, gFloorY + 0.14, cz);
    gompa.add(bench);
  }

  // Towering Shakyamuni & Guru Rinpoche Golden Altar at Back North Wall
  const altarPlinth = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.15, 2.6), mats.tibetanVermilionWoodMat);
  altarPlinth.position.set(0, gFloorY + 0.575, -49.2);
  gompa.add(altarPlinth);

  const buildAltarBuddha = (bx: number, scale: number) => {
    const fig = buildSculptedDhyaniBuddha(mats, {
      scale: scale * 2.75,
      reliefFlattenZ: 1.0,
      includePrabhamandala: false,
    });
    fig.position.set(bx, gFloorY + 1.15, -49.18);
    gompa.add(fig);
  };
  buildAltarBuddha(0, 1.38); // Center Shakyamuni Buddha
  buildAltarBuddha(-2.4, 0.96); // Guru Rinpoche (Padmasambhava)
  buildAltarBuddha(2.4, 0.96); // Chenrezig (Avalokiteshvara)

  // Ceremonial Bronze Singing Bowl Table in front of Main Altar
  const bowlTable = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 1.05), mats.deepTeakWoodMat);
  bowlTable.position.set(0, gFloorY + 0.39, -46.8);
  const singingBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.24, 0.26, 18),
    mats.gildedCopperMat,
  );
  singingBowl.position.set(0, gFloorY + 0.91, -46.8);
  const striker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 0.42, 8),
    mats.deepTeakWoodMat,
  );
  striker.rotation.z = Math.PI * 0.42;
  striker.position.set(0.48, gFloorY + 0.84, -46.6);
  gompa.add(bowlTable, singingBowl, striker);
  staticGroup.add(gompa);

  // Giant Floor-to-Ceiling Spinning Monastery Prayer Wheel in East Wing (+7.6, -43.0)
  const giantWheelGroup = new THREE.Group();
  giantWheelGroup.position.set(7.6, gFloorY, -43.0);
  giantWheelGroup.userData.noMerge = true;
  giantWheelGroup.userData.prayerWheel = { angle: 0, velocity: 0.32 };
  const gwPedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.45, 16), mats.mossyCarvedStoneMat);
  gwPedestal.position.y = 0.225;
  const gwDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 3.6, 20), mats.prayerWheelBrassMat);
  gwDrum.position.y = 2.25;
  const gwCap = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.95, 16), mats.gildedCopperMat);
  gwCap.position.y = 4.52;
  giantWheelGroup.add(gwPedestal, gwDrum, gwCap);
  dynamicGroup.add(giantWheelGroup);
  prayerWheelSpinners.push(giantWheelGroup);

  // 108 Flickering Butter Lamps in 3 brass racks along the Altar shelf (InstancedMesh!)
  const lampCount = 108;
  const gompaCupGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, -0.04),
      new THREE.Vector2(0.036, -0.04),
      new THREE.Vector2(0.015, -0.015),
      new THREE.Vector2(0.020, 0.002),
      new THREE.Vector2(0.052, 0.032),
      new THREE.Vector2(0.056, 0.042),
      new THREE.Vector2(0.046, 0.042),
      new THREE.Vector2(0.038, 0.022),
      new THREE.Vector2(0.002, 0.018),
    ],
    16,
  );
  const gompaFlameGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.032),
      new THREE.Vector2(0.028, -0.018),
      new THREE.Vector2(0.032, 0.002),
      new THREE.Vector2(0.018, 0.034),
      new THREE.Vector2(0.005, 0.056),
      new THREE.Vector2(0.001, 0.064),
    ],
    14,
  );
  const lampCupsInst = new THREE.InstancedMesh(
    gompaCupGeo,
    mats.prayerWheelBrassMat,
    lampCount,
  );
  const lampFlamesInst = new THREE.InstancedMesh(
    gompaFlameGeo,
    mats.butterFlameMat,
    lampCount,
  );
  lampCupsInst.userData.noMerge = true;
  lampFlamesInst.userData.noMerge = true;
  const dummy = new THREE.Object3D();
  const flameOrigins: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let i = 0; i < lampCount; i++) {
    const row = Math.floor(i / 36);
    const col = i % 36;
    const lx = -4.2 + (col / 35) * 8.4;
    const ly = gFloorY + 0.94 + row * 0.16;
    const lz = -47.9 - row * 0.16;
    dummy.position.set(lx, ly, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampCupsInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, ly + 0.06, lz);
    dummy.scale.set(0.85, 1.45, 0.85);
    dummy.updateMatrix();
    lampFlamesInst.setMatrixAt(i, dummy.matrix);
    flameOrigins.push({ x: lx, y: ly + 0.06, z: lz, phase: i * 0.37 });
  }
  lampCupsInst.instanceMatrix.needsUpdate = true;
  lampFlamesInst.instanceMatrix.needsUpdate = true;
  lampCupsInst.computeBoundingSphere();
  lampFlamesInst.computeBoundingSphere();
  dynamicGroup.add(lampCupsInst, lampFlamesInst);

  // Warm spotlight illuminating the Shakyamuni Buddha statue from above and in front with soft shadows
  const altarSpotTarget = new THREE.Object3D();
  altarSpotTarget.position.set(0, gFloorY + 2.55, -49.18);
  const altarSpot = new THREE.SpotLight(0xffe1a8, 5.2, 16, Math.PI * 0.24, 0.55, 1.4);
  altarSpot.position.set(0, gFloorY + 5.2, -45.6);
  altarSpot.target = altarSpotTarget;
  altarSpot.castShadow = true;
  altarSpot.shadow.mapSize.set(1024, 1024);
  altarSpot.shadow.bias = -0.0008;

  const gompaLight = new THREE.PointLight(0xffb45a, 3.8, 22, 1.6);
  gompaLight.position.set(0, gFloorY + 4.4, -46.2);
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
  const flameAnimNode = new THREE.Object3D();
  flameAnimNode.userData.noMerge = true;
  flameAnimNode.userData.onFlickerUpdate = (elapsed: number, lanternIntensity: number) => {
    const nowSec = performance.now() / 1000;
    const boosted = nowSec < bowlBoostUntil ? 1.45 : 1.0;
    gompaLight.intensity = (3.4 + Math.sin(elapsed * 5.2) * 0.45) * boosted * Math.max(0.85, lanternIntensity);
    for (let i = 0; i < lampCount; i++) {
      const f = flameOrigins[i];
      const fPulse = 0.82 + 0.28 * Math.sin(elapsed * 8.4 + f.phase);
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.85 * fPulse, (1.35 + fPulse * 0.4) * boosted, 0.85 * fPulse);
      dummy.updateMatrix();
      lampFlamesInst.setMatrixAt(i, dummy.matrix);
    }
    lampFlamesInst.instanceMatrix.needsUpdate = true;
  };
  dynamicGroup.add(flameAnimNode);
  animatedNodes.push(flameAnimNode);

  const gompaBowlHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  gompaBowlHitTarget.position.set(0, gFloorY + 1.05, -46.8);
  gompaBowlHitTarget.userData.noMerge = true;
  gompaBowlHitTarget.userData.nonCollidable = true;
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
