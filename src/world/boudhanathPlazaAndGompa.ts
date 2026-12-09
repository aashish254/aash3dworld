import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { getFloralBlossomGeos } from './pashupatinathBagmatiBridgeCraft';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import {
  createArchedFernBladeGeo,
  createContouredRootMoundGeo,
  createFivePetalCuppedBlossomGeo,
  createMultiShoot3DBoughGeo,
  createTaperedWoodyBranchGeo,
  getPlanterBotanyMaterials,
} from './pashupatinathPlanterBotany';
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
    [-53.0, -28.0, 10.6, 17.6, 3, Math.PI * 0.5, 0xead8be],
    [-53.0, 0.0, 10.6, 17.6, 3, Math.PI * 0.5, 0xd8875a],
    [-53.0, 28.0, 10.6, 17.6, 3, Math.PI * 0.5, 0xead8be],
    [-37.0, 54.0, 16.6, 9.6, 3, 0, 0xe2c79d],
    [37.0, 54.0, 16.6, 9.6, 3, 0, 0xc76b4c],
    [53.0, -28.0, 10.6, 17.6, 3, -Math.PI * 0.5, 0xe8d9bf],
    [53.0, 28.0, 10.6, 17.6, 3, -Math.PI * 0.5, 0xd58a5e],
    [-39.0, -53.5, 14.6, 9.6, 3, Math.PI, 0xe5d3b5],
    [39.0, -53.5, 14.6, 9.6, 3, Math.PI, 0xc87050],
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
  // 5B. INNER KORA DIAGONAL BOTANICAL PLANTERS, DAR-CHOG POLE & MARKET UMBRELLAS
  // =========================================================================
  // 12 Compact, sculpted Tibetan stone & terracotta urn planters nestled snugly inside the
  // diagonal Mandala pockets (r = 25.15..25.35m), preserving a wide 4.5m+ open Kora promenade!
  {
    const bMats = getPlanterBotanyMaterials();
    const floralGeos = getFloralBlossomGeos();
    const planterGroup = new THREE.Group();
    planterGroup.name = 'BoudhaDetailedBotanicalPlanters';

    const urnProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.33, 0.045),
      new THREE.Vector2(0.39, 0.13),
      new THREE.Vector2(0.47, 0.27),
      new THREE.Vector2(0.45, 0.37),
      new THREE.Vector2(0.52, 0.43),
      new THREE.Vector2(0.54, 0.46),
      new THREE.Vector2(0.44, 0.46),
      new THREE.Vector2(0.40, 0.36),
      new THREE.Vector2(0.005, 0.34),
    ];
    const urnLatheGeo = weldLatheSeamNormals(new THREE.LatheGeometry(urnProfile, 22), 22);
    const plinthGeo = new THREE.CylinderGeometry(0.48, 0.52, 0.075, 8);
    const revealRingGeo = new THREE.CylinderGeometry(0.39, 0.42, 0.036, 16);
    const stoneCollarGeo = new THREE.TorusGeometry(0.49, 0.042, 8, 22);
    stoneCollarGeo.rotateX(Math.PI * 0.5);
    const brassBandGeo = new THREE.TorusGeometry(0.472, 0.018, 8, 22);
    brassBandGeo.rotateX(Math.PI * 0.5);
    const fluteRibGeo = new THREE.CapsuleGeometry(0.018, 0.19, 4, 6);
    const lotusBossGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.015, 8);
    lotusBossGeo.rotateX(Math.PI * 0.5);

    const baseMound = createContouredRootMoundGeo(0.42, 0.12);
    const woodParts: THREE.BufferGeometry[] = [];
    const moundParts: THREE.BufferGeometry[] = [];
    const boughTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
    const fernTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
    const mgLeafTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
    const goldBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
    const crimsonBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
    const jasmineBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
    const hibiscusBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
    const pebbleTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: THREE.Vector3; tone: number }> = [];

    const GOLDEN_ANGLE = 2.399963229728653;
    const planterSpots: Array<[number, number]> = [];
    for (let q = 0; q < 4; q++) {
      const qCenter = Math.PI * 0.25 + q * Math.PI * 0.5;
      for (const [off, pr] of [
        [-0.23, 25.35],
        [0.0, 25.15],
        [0.23, 25.35],
      ] as const) {
        const ang = qCenter + off;
        const px = Math.cos(ang) * pr;
        const pz = Math.sin(ang) * pr;
        if (Math.abs(px) < 5.0 || Math.abs(pz) < 5.0) continue;
        planterSpots.push([px, pz]);
      }
    }

    planterSpots.forEach(([px, pz], idx) => {
      const planter = new THREE.Group();
      planter.position.set(px, c.plazaY, pz);

      const plinth = new THREE.Mesh(plinthGeo, mats.graniteCurbMat);
      plinth.rotation.y = Math.PI / 8;
      plinth.position.y = 0.0375;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      plinth.userData.nonCollidable = true;

      const revealRing = new THREE.Mesh(revealRingGeo, mats.carvedBasaltMat);
      revealRing.position.y = 0.088;
      revealRing.userData.nonCollidable = true;

      const urnBaseY = 0.10;
      const urn = new THREE.Mesh(urnLatheGeo, mats.dachiBrickMat);
      urn.position.y = urnBaseY;
      urn.castShadow = true;
      urn.receiveShadow = true;
      urn.userData.nonCollidable = true;

      const collar = new THREE.Mesh(stoneCollarGeo, mats.sandstoneCopingMat);
      collar.position.y = urnBaseY + 0.445;
      collar.castShadow = true;
      collar.receiveShadow = true;
      collar.userData.nonCollidable = true;

      const brassBand = new THREE.Mesh(brassBandGeo, mats.buddhaGoldMat);
      brassBand.position.y = urnBaseY + 0.285;
      brassBand.userData.nonCollidable = true;

      planter.add(plinth, revealRing, urn, collar, brassBand);

      for (let f = 0; f < 14; f++) {
        const a = (f / 14) * Math.PI * 2;
        const rib = new THREE.Mesh(fluteRibGeo, mats.tibetanVermilionWoodMat);
        rib.rotation.y = -a;
        rib.rotation.z = -0.22;
        rib.position.set(Math.cos(a) * 0.425, urnBaseY + 0.19, Math.sin(a) * 0.425);
        rib.userData.nonCollidable = true;
        planter.add(rib);
      }

      for (let b = 0; b < 10; b++) {
        const a = (b / 10) * Math.PI * 2;
        const boss = new THREE.Mesh(lotusBossGeo, mats.gildedCopperMat);
        boss.rotation.y = Math.PI * 0.5 - a;
        boss.position.set(Math.cos(a) * 0.486, urnBaseY + 0.285, Math.sin(a) * 0.486);
        boss.userData.nonCollidable = true;
        planter.add(boss);
      }

      planterGroup.add(planter);

      const soilY = c.plazaY + urnBaseY + 0.405;
      const mound = baseMound.clone();
      mound.rotateY(idx * 0.72);
      mound.translate(px, soilY - 0.03, pz);
      moundParts.push(mound);

      // Multi-stemmed woody shrub trunk & 6 forked branches
      const trunkPts = [
        new THREE.Vector3(px, soilY + 0.03, pz),
        new THREE.Vector3(px + (idx % 2 === 0 ? 0.03 : -0.03), soilY + 0.19, pz + 0.025),
        new THREE.Vector3(px + (idx % 2 === 0 ? 0.06 : -0.05), soilY + 0.36, pz - 0.015),
      ];
      woodParts.push(createTaperedWoodyBranchGeo(trunkPts, 0.036, 0.014, 7, 6));

      for (let fk = 0; fk < 6; fk++) {
        const a = fk * GOLDEN_ANGLE + idx * 0.9;
        const spread = 0.20 + (fk % 2) * 0.06;
        const h = 0.26 + (fk % 3) * 0.07;
        const pts = [
          new THREE.Vector3(px + Math.cos(a) * 0.03, soilY + 0.08, pz + Math.sin(a) * 0.03),
          new THREE.Vector3(px + Math.cos(a) * (spread * 0.58), soilY + h * 0.62, pz + Math.sin(a) * (spread * 0.58)),
          new THREE.Vector3(px + Math.cos(a) * spread, soilY + h, pz + Math.sin(a) * spread),
        ];
        woodParts.push(createTaperedWoodyBranchGeo(pts, 0.019, 0.006, 6, 5));

        const tipX = px + Math.cos(a) * spread;
        const tipY = soilY + h;
        const tipZ = pz + Math.sin(a) * spread;

        boughTransforms.push({
          pos: new THREE.Vector3(tipX, tipY - 0.03, tipZ),
          eul: new THREE.Euler(0.18 + (fk % 2) * 0.14, a, ((fk % 3) - 1) * 0.12, 'YXZ'),
          scale: 0.44 + (fk % 3) * 0.05,
          tone: 0.35 + ((fk * 17 + idx) % 10) * 0.06,
        });

        if (fk % 3 === 0) {
          hibiscusBloomTransforms.push({
            pos: new THREE.Vector3(tipX + Math.cos(a) * 0.03, tipY + 0.09, tipZ + Math.sin(a) * 0.03),
            eul: new THREE.Euler(0.38, a, 0.15, 'YXZ'),
            scale: 0.95,
          });
        } else if (fk % 3 === 1) {
          goldBloomTransforms.push({
            pos: new THREE.Vector3(tipX + Math.cos(a) * 0.025, tipY + 0.08, tipZ + Math.sin(a) * 0.025),
            eul: new THREE.Euler(0.28, a + 0.4, -0.1, 'YXZ'),
            scale: 1.25,
          });
        } else {
          crimsonBloomTransforms.push({
            pos: new THREE.Vector3(tipX + Math.cos(a) * 0.025, tipY + 0.085, tipZ + Math.sin(a) * 0.025),
            eul: new THREE.Euler(0.32, a - 0.3, 0.08, 'YXZ'),
            scale: 1.20,
          });
        }
      }

      // Upper crown boughs
      for (let u = 0; u < 4; u++) {
        const a = u * GOLDEN_ANGLE + idx * 1.3;
        const r = 0.06 + (u % 2) * 0.04;
        boughTransforms.push({
          pos: new THREE.Vector3(px + Math.cos(a) * r, soilY + 0.27 + (u % 2) * 0.06, pz + Math.sin(a) * r),
          eul: new THREE.Euler(0.12, a, 0.05, 'YXZ'),
          scale: 0.49 - u * 0.025,
          tone: 0.55 + (u % 3) * 0.15,
        });
      }

      // Lower marigold foliage skirt & multi-petal blooms
      for (let m = 0; m < 7; m++) {
        const a = (m / 7) * Math.PI * 2 + idx * 0.41;
        const r = 0.26 + (m % 2) * 0.05;
        const bx = px + Math.cos(a) * r;
        const bz = pz + Math.sin(a) * r;
        const by = soilY + 0.07 + (m % 2) * 0.03;

        mgLeafTransforms.push({
          pos: new THREE.Vector3(bx, by, bz),
          eul: new THREE.Euler(0.45, a, ((m % 2) - 0.5) * 0.2, 'YXZ'),
          scale: 0.34 + (m % 3) * 0.04,
          tone: 0.4 + ((m * 11) % 5) * 0.12,
        });

        const bloomPos = new THREE.Vector3(
          px + Math.cos(a) * (r + 0.045),
          by + 0.085 + (m % 3) * 0.025,
          pz + Math.sin(a) * (r + 0.045),
        );
        const bloomEul = new THREE.Euler(0.42, a, 0.08, 'YXZ');
        if (m % 3 === 0) {
          goldBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.25 });
        } else if (m % 3 === 1) {
          crimsonBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.20 });
        } else {
          jasmineBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.05 });
        }
      }

      // 8 draping sword-fern fronds cascading gracefully over stone rim
      for (let fn = 0; fn < 8; fn++) {
        const a = (fn / 8) * Math.PI * 2 + idx * 0.28;
        const r = 0.30 + (fn % 2) * 0.04;
        fernTransforms.push({
          pos: new THREE.Vector3(px + Math.cos(a) * r, soilY + 0.04, pz + Math.sin(a) * r),
          eul: new THREE.Euler(0.18 + (fn % 3) * 0.08, Math.PI * 0.5 - a, 0, 'YXZ'),
          scale: 0.58 + (fn % 3) * 0.07,
          tone: 0.32 + ((fn * 19 + idx) % 10) * 0.06,
        });
      }

      // Mossy river pebbles on soil crown
      for (let pb = 0; pb < 6; pb++) {
        const a = pb * GOLDEN_ANGLE + idx * 0.8;
        const r = 0.17 + (pb % 3) * 0.07;
        pebbleTransforms.push({
          pos: new THREE.Vector3(px + Math.cos(a) * r, soilY + 0.025, pz + Math.sin(a) * r),
          eul: new THREE.Euler(pb * 0.6, a, pb * 0.4),
          scale: new THREE.Vector3(0.55 + (pb % 3) * 0.12, 0.30, 0.48 + (pb % 2) * 0.10),
          tone: 0.35 + ((pb * 13) % 7) * 0.08,
        });
      }
    });

    if (moundParts.length > 0) {
      const moundGeo = mergeGeometries(moundParts, false)!;
      moundParts.forEach((m) => m.dispose());
      const moundMesh = new THREE.Mesh(moundGeo, bMats.soilMat);
      moundMesh.receiveShadow = true;
      moundMesh.userData.nonCollidable = true;
      planterGroup.add(moundMesh);
    }

    if (woodParts.length > 0) {
      const woodGeo = mergeGeometries(woodParts, false)!;
      woodParts.forEach((w) => w.dispose());
      const woodMesh = new THREE.Mesh(woodGeo, bMats.barkMat);
      woodMesh.castShadow = true;
      woodMesh.receiveShadow = true;
      woodMesh.userData.nonCollidable = true;
      planterGroup.add(woodMesh);
    }

    const pDummy = new THREE.Object3D();
    const pColor = new THREE.Color();
    const buildInstLayer = (
      name: string,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      items: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number | THREE.Vector3; tone?: number }>,
      tintMode: 'foliage' | 'stone' | 'none',
      castShadow = true,
    ) => {
      if (items.length === 0) return;
      const inst = new THREE.InstancedMesh(geo, mat, items.length);
      inst.name = name;
      inst.castShadow = castShadow;
      inst.receiveShadow = true;
      inst.userData.nonCollidable = true;
      inst.userData.noMerge = true;

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        pDummy.position.copy(it.pos);
        pDummy.rotation.copy(it.eul);
        if (typeof it.scale === 'number') pDummy.scale.setScalar(it.scale);
        else pDummy.scale.copy(it.scale);
        pDummy.updateMatrix();
        inst.setMatrixAt(i, pDummy.matrix);
        if (tintMode === 'foliage') {
          const t = it.tone ?? 0.5;
          pColor.setRGB(0.76 + t * 0.28, 0.80 + t * 0.26, 0.72 + t * 0.22);
          inst.setColorAt(i, pColor);
        } else if (tintMode === 'stone') {
          const t = it.tone ?? 0.5;
          pColor.setRGB(0.68 + t * 0.30, 0.72 + t * 0.28, 0.66 + t * 0.24);
          inst.setColorAt(i, pColor);
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      planterGroup.add(inst);
    };

    const boughGeo = createMultiShoot3DBoughGeo(0.74, 0.76, 0.22, 0.085);
    const fernGeo = createArchedFernBladeGeo(0.28, 0.56, 0.12);
    const mgLeafGeo = createMultiShoot3DBoughGeo(0.64, 0.68, 0.16, 0.06);
    const jasmineGeo = createFivePetalCuppedBlossomGeo(0.032);
    const hibiscusGeo = createFivePetalCuppedBlossomGeo(0.044);
    const pebbleGeo = new THREE.IcosahedronGeometry(0.065, 1);

    buildInstLayer('BoudhaPlanterShrubBoughs', boughGeo, bMats.shrubSprigMat, boughTransforms, 'foliage', true);
    buildInstLayer('BoudhaPlanterFernFronds', fernGeo, bMats.fernFrondMat, fernTransforms, 'foliage', true);
    buildInstLayer('BoudhaPlanterMarigoldFoliage', mgLeafGeo, bMats.marigoldSprigMat, mgLeafTransforms, 'foliage', true);
    buildInstLayer('BoudhaPlanterGoldMarigolds', floralGeos.marigoldHeadGeo, mats.marigoldMat, goldBloomTransforms, 'none', true);
    buildInstLayer('BoudhaPlanterCrimsonMakhamali', floralGeos.makhamaliHeadGeo, mats.sindoorMat, crimsonBloomTransforms, 'none', true);
    buildInstLayer('BoudhaPlanterJasmineBlooms', jasmineGeo, bMats.jasminePetalMat, jasmineBloomTransforms, 'none', false);
    buildInstLayer('BoudhaPlanterHibiscusBlooms', hibiscusGeo, bMats.hibiscusPetalMat, hibiscusBloomTransforms, 'none', false);
    buildInstLayer('BoudhaPlanterRiverPebbles', pebbleGeo, bMats.pebbleMat, pebbleTransforms, 'stone', false);

    staticGroup.add(planterGroup);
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
    lampCoreFlamesInst,
    lampExtraInsts,
    flameOrigins,
    gompaLight,
    gompaBowlHitTarget,
    smokeNodes: gompaSmokeNodes,
  } = gompaBuild;
  prayerWheelSpinners.push(...gompaBuild.prayerWheelSpinners);

  dynamicGroup.add(
    giantWheelGroup,
    lampCupsInst,
    lampFlamesInst,
    lampCoreFlamesInst,
    ...lampExtraInsts,
    ...gompaSmokeNodes,
  );

  // Warm spotlight illuminating the Shakyamuni Buddha statue from above and in front with soft shadows
  const altarSpotTarget = new THREE.Object3D();
  altarSpotTarget.position.set(0, c.gompaFloorY + 2.55, c.gompaCenterZ - 5.75);
  const altarSpot = new THREE.SpotLight(0xffe1a8, 5.2, 16, Math.PI * 0.24, 0.55, 1.4);
  altarSpot.position.set(0, c.gompaFloorY + 5.2, c.gompaCenterZ - 2.1);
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
  const baseSx = 0.0175 / 0.49;
  const baseSy = 0.078 / 1.48;
  const flameAnimNode = new THREE.Object3D();
  flameAnimNode.userData.noMerge = true;
  flameAnimNode.userData.onFlickerUpdate = (elapsed: number, lanternIntensity: number) => {
    const nowSec = performance.now() / 1000;
    const isBoosted = nowSec < bowlBoostUntil;
    const boosted = isBoosted ? 1.45 : 1.0;
    const radialBoost = isBoosted ? 1.12 : 1.0;
    gompaLight.intensity =
      (3.8 + Math.sin(elapsed * 5.2) * 0.45) * boosted * Math.max(0.85, lanternIntensity);
    for (let i = 0; i < lampCount; i++) {
      const f = flameOrigins[i];
      const fPulse = Math.sin(elapsed * 8.4 + f.phase);
      const sx = baseSx * (0.94 + 0.08 * fPulse) * radialBoost;
      const sy = baseSy * (0.92 + 0.14 * fPulse) * boosted;

      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      lampFlamesInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(f.x, f.y + 0.002, f.z);
      dummy.scale.set(sx * 0.36, sy * 0.44, sx * 0.36);
      dummy.updateMatrix();
      lampCoreFlamesInst.setMatrixAt(i, dummy.matrix);
    }
    lampFlamesInst.instanceMatrix.needsUpdate = true;
    lampCoreFlamesInst.instanceMatrix.needsUpdate = true;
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
