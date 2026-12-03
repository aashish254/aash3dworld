import * as THREE from 'three';
import type { BirdEnvironmentState } from './janakiMandirBirds';
import { updateSacredFlameTime } from './janakiMandirCraft';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import {
  PASHUPATI_CHAUTARA_TREES,
  PASHUPATI_COMPLEX,
  PASHUPATI_INTERACTIVE_SPOTS,
  PASHUPATI_SHIKHARA_POSITIONS,
} from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { buildDetailedBrassDeepstambha } from './pashupatinathDeepstambha';
import { buildDetailedDhungeDhara } from './pashupatinathDhungeDhara';
import { buildDetailedShikharaShrine } from './pashupatinathShikhara';
import { buildDetailedTrishulMonument } from './pashupatinathTrishul';
import { buildDetailedGoldenNandiMonument } from './pashupatinathNandiCraft';
import {
  buildDetailedCourtyardPigeons,
  buildDetailedGheeLampRack,
  buildDetailedGhantaPavilion,
  updateCourtyardPigeons,
} from './pashupatinathCourtyardCraft';
import {
  ChautaraTreeBuild,
  buildDetailedChautaraTree,
  buildDetailedCourtyardMonkeys,
  updateCourtyardTreesSpatialAudio,
} from './pashupatinathNatureCraft';
import { buildDetailedVasukiNathPagoda } from './pashupatinathVasukiCraft';

export interface PashupatinathCourtyardBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  animatedNodes: THREE.Object3D[];
  templeBells: THREE.Group[];
  nandiHitTarget: THREE.Mesh;
  gheeLampHitTargets: THREE.Mesh[];
  toggleGheeLampRack: (idx: number) => boolean;
  pigeonGroup: THREE.Group;
  treeHitTargets: THREE.Mesh[];
  nestHitTargets: THREE.Mesh[];
  chautaraTrees: ChautaraTreeBuild[];
}

/**
 * Builds Pashupati Chowk (Courtyard) stone flagstones, Golden Nandi Bull & Deepstambha pillars,
 * colossal 8.4m Golden Trishul & Damaru, Vasuki Nath 2-tier Pagoda, 8 stone Shikhara shrines,
 * carved Ghanta Bell Pavilion, 2 interactive Pancha-Diyo ghee-lamp racks, Rudraksha & Bel Chautaras,
 * sunken Dhunge Dhara Makara spout basin, and living courtyard pigeons & monkeys.
 */
export function buildPashupatinathCourtyard(
  mats: PashupatinathPbrMaterials,
): PashupatinathCourtyardBuild {
  const c = PASHUPATI_COMPLEX;
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];
  const templeBells: THREE.Group[] = [];

  const diyoFlameMat = new THREE.MeshBasicMaterial({ color: 0xffd275 });

  // =========================================================================
  // 1. COURTYARD GRANITE FLAGSTONES, WESTERN PLAZA & NORTH GATE APRON
  // =========================================================================
  const courtyardSlab = new THREE.Mesh(
    new THREE.BoxGeometry(108.0, 0.56, 124.0),
    mats.graniteFlagstoneMat,
  );
  courtyardSlab.position.set(0, c.courtyardY - 0.28, 0);
  courtyardSlab.receiveShadow = true;
  group.add(courtyardSlab);

  // Western Approach Plaza (x local [-72.25..-54.00], cleanly abutting courtyardSlab with zero coplanar overlap)
  const westPlazaSlab = new THREE.Mesh(
    new THREE.BoxGeometry(18.25, 0.56, 36.0),
    mats.graniteFlagstoneMat,
  );
  westPlazaSlab.position.set(-63.125, c.courtyardY - 0.28, 0);
  westPlazaSlab.receiveShadow = true;
  group.add(westPlazaSlab);

  // North & South Gate Aprons (matching 8.8m gatehouse width, embedded cleanly into flat terrain)
  for (const az of [-64.8, 64.8]) {
    const gateApronSlab = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.56, 5.6),
      mats.graniteFlagstoneMat,
    );
    gateApronSlab.position.set(0, c.courtyardY - 0.28, az);
    gateApronSlab.receiveShadow = true;
    group.add(gateApronSlab);
  }

  // Western ceremonial granite-and-crimson ritual runner from Paschim Dwar to Main Pagoda stairs
  // UV-scaled and offset on X, Y, and Z so borders and pavers seat flush with zero coplanar Z-fighting
  const axialBorder = new THREE.Mesh(
    createUvScaledBox(42.7, 0.014, 5.2, 1.8, 1.8),
    mats.granitePlinthMat,
  );
  axialBorder.position.set(-34.45, c.courtyardY + 0.005, 0);
  axialBorder.receiveShadow = true;
  const axialCarpet = new THREE.Mesh(
    createUvScaledBox(42.1, 0.012, 4.0, 2.4, 2.4),
    mats.dachiAppaBrickMat,
  );
  axialCarpet.position.set(-34.45, c.courtyardY + 0.016, 0);
  axialCarpet.receiveShadow = true;
  group.add(axialBorder, axialCarpet);

  // =========================================================================
  // 2. WESTERN-AXIS MONUMENTAL GOLDEN NANDI BULL & TWIN 6.5m DEEPSTAMBHAS
  // =========================================================================
  const nandiGroup = buildDetailedGoldenNandiMonument(mats, diyoFlameMat);
  nandiGroup.position.set(-19.5, c.courtyardY, 0);

  // Twin 6.75m Ultra-Detailed Brass Deepstambha Oil-Lamp Pillars flanking Nandi (local -19.5, ±3.6)
  for (const sz of [-1, 1]) {
    const dpBuilt = buildDetailedBrassDeepstambha(mats, 6.75);
    dpBuilt.group.position.set(0, 0, sz * 3.6);
    beaconLights.push(...dpBuilt.beaconLights);
    nandiGroup.add(dpBuilt.group);
  }
  group.add(nandiGroup);

  const nandiHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  nandiHitTarget.position.set(-19.5, c.courtyardY + 2.3, 0);
  nandiHitTarget.userData.noMerge = true;
  nandiHitTarget.userData.nonCollidable = true;
  group.add(nandiHitTarget);

  // =========================================================================
  // 3. COLOSSAL 8.4m GOLDEN TRISHUL & DAMARU MONUMENT (local -27.0, -14.5)
  // =========================================================================
  const trishulBuilt = buildDetailedTrishulMonument(mats);
  trishulBuilt.group.position.set(-27.0, c.courtyardY, -14.5);
  beaconLights.push(...trishulBuilt.beaconLights);
  group.add(trishulBuilt.group);

  // =========================================================================
  // 4. NE 2-TIER VASUKI NATH PAGODA SHRINE (local +24, -24)
  // =========================================================================
  const vasukiBuilt = buildDetailedVasukiNathPagoda(mats);
  vasukiBuilt.group.position.set(24.0, c.courtyardY, -24.0);
  beaconLights.push(...vasukiBuilt.beaconLights);
  group.add(vasukiBuilt.group);

  // =========================================================================
  // 5. 8 DETAILED PANCHARATHA STONE SHIKHARA SHRINES (NORTH & SOUTH COLONNADES)
  // =========================================================================
  for (const [sx, sz, sc] of PASHUPATI_SHIKHARA_POSITIONS) {
    const shikhara = buildDetailedShikharaShrine(mats);
    shikhara.position.set(sx, c.courtyardY, sz);
    shikhara.scale.setScalar(sc);
    // Orient ceremonial Sopan stairway & Diyo offering bowl inward toward the Main Temple
    shikhara.rotation.y = sz < 0 ? 0 : Math.PI;
    group.add(shikhara);

    const localDiyo = shikhara.userData.thresholdDiyoLocalPos as THREE.Vector3 | undefined;
    if (localDiyo) {
      const worldOff = localDiyo
        .clone()
        .multiplyScalar(sc)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), shikhara.rotation.y);
      const diyoLight = new THREE.PointLight(0xffac4e, 0.85, 5.5, 1.75);
      diyoLight.position.set(sx + worldOff.x, c.courtyardY + worldOff.y, sz + worldOff.z);
      diyoLight.userData.warmFlicker = true;
      diyoLight.userData.flickerAmp = 0.06;
      diyoLight.userData.intensityScale = 0.34;
      group.add(diyoLight);
      beaconLights.push(diyoLight);
    }
  }

  // =========================================================================
  // 6. CARVED TIMBER GHANTA BELL PAVILION (local -25.0, +14.0)
  // =========================================================================
  const ghantaBuilt = buildDetailedGhantaPavilion(mats);
  ghantaBuilt.group.position.set(-25.0, c.courtyardY, 14.0);
  templeBells.push(ghantaBuilt.bell);
  group.add(ghantaBuilt.group);

  // =========================================================================
  // 7. 2 INTERACTIVE TIERED BRASS PANCHA-DIYO GHEE-LAMP RACKS (local -15.5, ±6.8)
  // =========================================================================
  const gheeLampHitTargets: THREE.Mesh[] = [];
  const rackStates: Array<{
    lit: boolean;
    flames: THREE.Object3D[];
    light: THREE.PointLight;
  }> = [];

  PASHUPATI_INTERACTIVE_SPOTS.gheeLampRacks.forEach((rackSpec, rackIdx) => {
    const rackLx = rackSpec.x - c.centerX;
    const rackLz = rackSpec.z - c.centerZ;
    const rackBuilt = buildDetailedGheeLampRack(mats, rackIdx);
    rackBuilt.group.position.set(rackLx, c.courtyardY, rackLz);
    group.add(rackBuilt.group);

    const rackLight = new THREE.PointLight(0xffad4c, 1.15, 10.5, 1.75);
    rackLight.position.set(rackLx - 0.32, c.courtyardY + 1.65, rackLz);
    rackLight.userData.warmFlicker = true;
    rackLight.userData.flickerAmp = 0.09;
    rackLight.userData.intensityScale = 0.92;
    group.add(rackLight);
    beaconLights.push(rackLight);

    const hitTarget = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitTarget.position.set(rackLx, c.courtyardY + 1.1, rackLz);
    hitTarget.userData.noMerge = true;
    hitTarget.userData.nonCollidable = true;
    hitTarget.userData.pashupatiRackIndex = rackIdx;
    group.add(hitTarget);
    gheeLampHitTargets.push(hitTarget);

    rackStates.push({ lit: true, flames: rackBuilt.flames, light: rackLight });
  });

  const toggleGheeLampRack = (idx: number): boolean => {
    const st = rackStates[idx];
    if (!st) return false;
    st.lit = !st.lit;
    for (const fl of st.flames) {
      fl.visible = st.lit;
      const unlitPair = fl.userData.unlitPair as THREE.Object3D | undefined;
      if (unlitPair) {
        unlitPair.visible = !st.lit;
      }
    }
    st.light.userData.intensityScale = st.lit ? 0.92 : 0;
    return st.lit;
  };

  // =========================================================================
  // 8. HYPER-DETAILED RUDRAKSHA & BEL CHAUTARA TREES + SUNKEN DHUNGE DHARA
  // =========================================================================
  const chautaraBuilds: ChautaraTreeBuild[] = [];
  for (const ct of PASHUPATI_CHAUTARA_TREES) {
    const treeBuilt = buildDetailedChautaraTree(ct, mats);
    treeBuilt.group.position.y = c.courtyardY;
    group.add(treeBuilt.group);
    chautaraBuilds.push(treeBuilt);
  }

  // Detailed Multi-Tiered Sunken Dhunge Dhara Basin with Carved Makara Spout (local -36, -16)
  const dharaBuilt = buildDetailedDhungeDhara(mats);
  dharaBuilt.group.position.set(-36.0, c.courtyardY, -16.0);
  beaconLights.push(...dharaBuilt.beaconLights);
  group.add(dharaBuilt.group);

  // =========================================================================
  // 9. ANIMATED SCULPTED COURTYARD PIGEONS, TREE NESTS & TEMPLE MACAQUES
  // =========================================================================
  const pigeonBuilt = buildDetailedCourtyardPigeons(c.courtyardY, chautaraBuilds);
  const pigeons = pigeonBuilt.pigeons;
  group.add(pigeonBuilt.group);

  // Articulated Interactive Temple Macaques (eat banana -> random throw banana + branch hang OR throw peel + shoulder climb!)
  const monkeysBuilt = buildDetailedCourtyardMonkeys(c.courtyardY, chautaraBuilds);
  group.add(monkeysBuilt.group);

  // Animator Driver for Courtyard (flames flicker, Trishul ribbons, breeze foliage, pigeons, interactive monkeys)
  const animController = new THREE.Object3D();
  animController.userData.noMerge = true;
  animController.userData.onEnvironmentUpdate = (env: BirdEnvironmentState) => {
    const t = env.elapsed;
    updateSacredFlameTime(t);
    dharaBuilt.update(t);
    const wind = Math.max(0.3, env.windSpeed ?? 0.6);

    trishulBuilt.update(t, wind);
    vasukiBuilt.update(t, wind);
    for (const ctBuilt of chautaraBuilds) {
      ctBuilt.update(t, wind);
    }

    for (const st of rackStates) {
      if (!st.lit) continue;
      for (let i = 0; i < st.flames.length; i++) {
        const fl = st.flames[i];
        const tongue = fl.children[fl.children.length - 1];
        const s = 0.94 + 0.12 * Math.sin(t * 9.2 + i * 1.3);
        if (tongue) {
          tongue.scale.set(1, s, 1);
        } else {
          fl.scale.set(1, s, 1);
        }
      }
    }

    const playerLocalX = typeof env.playerX === 'number' ? env.playerX - c.centerX : undefined;
    const playerLocalZ = typeof env.playerZ === 'number' ? env.playerZ - c.centerZ : undefined;

    updateCourtyardPigeons(pigeons, c.courtyardY, t, {
      dt: env.dt,
      worldOriginX: c.centerX,
      worldOriginZ: c.centerZ,
      playerLocalX,
      playerY: env.playerY,
      playerLocalZ,
      playerForwardX: env.playerForwardX,
      playerForwardZ: env.playerForwardZ,
      isPlaying: env.isPlaying,
      onSpatialCoo: env.onSpatialCoo,
      onSpatialWingFlap: env.onSpatialWingFlap,
      onProximityCoo: env.onProximityCoo,
      onFlyAway: env.onFlyAway,
      onBirdNestSfx: env.onBirdNestSfx,
    });

    const localEnv = {
      ...env,
      worldOriginX: c.centerX,
      worldOriginZ: c.centerZ,
      playerLocalX,
      playerLocalZ,
    };
    monkeysBuilt.update(localEnv, c.courtyardY);
    updateCourtyardTreesSpatialAudio(chautaraBuilds, localEnv, c.courtyardY);
  };
  group.add(animController);
  animatedNodes.push(animController);

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return {
    group,
    beaconLights,
    animatedNodes,
    templeBells,
    nandiHitTarget,
    gheeLampHitTargets,
    toggleGheeLampRack,
    pigeonGroup: pigeonBuilt.group,
    treeHitTargets: chautaraBuilds.map((t) => t.hitTarget),
    nestHitTargets: pigeonBuilt.nestHitTargets,
    chautaraTrees: chautaraBuilds,
  };
}
