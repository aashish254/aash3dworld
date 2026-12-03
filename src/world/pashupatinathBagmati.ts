import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { updateSacredFlameTime } from './janakiMandirCraft';
import {
  PASHUPATI_COMPLEX,
  PASHUPATI_INTERACTIVE_SPOTS,
} from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  buildDetailedAryaghatStepsAndPlatforms,
  buildDetailedBagmatiOverlookParapet,
  buildDetailedBagmatiPatiSattal,
} from './pashupatinathBagmatiCraft';
import {
  AaratiStandAnimRig,
  buildBagmatiAaratiCandelabra,
  buildBagmatiAaratiTerrace,
  buildDetailedBagmatiBridge,
  buildDetailedSleshmantakForest,
  createDetailedFloatingRiverDiya,
  getBagmatiPrecinctMaterials,
} from './pashupatinathBagmatiBridgeCraft';
import {
  buildDetailedEastBankGhatAndTerrace,
  buildPandraShivalayaRow,
} from './pashupatinathPandraShivalaya';
import { updatePlanterBotanyTime } from './pashupatinathPlanterBotany';

export interface PashupatinathBagmatiBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  animatedNodes: THREE.Object3D[];
  aaratiHitTarget: THREE.Mesh;
  triggerBagmatiAarati: () => void;
}

/**
 * Builds the Eastern Bagmati River Precinct:
 * - Stepped granite Aryaghat (North) & Surya Ghat (South), riverside Shiva Lingams, Newari Pati/Sattal rest houses
 * - Interactive Bagmati Sandhya Aarati Terrace (4 multi-tiered Panchadhatu brass candelabras -> dynamic bloom & launched river Diyas)
 * - Floating Sal-leaf Tapari boat Diyas with marigold wreaths & volumetric shader flames in the Bagmati River
 * - Ultra-detailed 3-span arched Newari brick-and-stone Bagmati Bridge with cutwaters, voussoirs & 6 pagoda pillar lanterns
 * - East Bank ghat steps, processional stone walkways, 15 Shikhara-domed Pandra Shivalaya shrines & multi-branch Sleshmantak Forest
 */
export function buildPashupatinathBagmati(
  mats: PashupatinathPbrMaterials,
): PashupatinathBagmatiBuild {
  const c = PASHUPATI_COMPLEX;
  const cx = c.centerX;
  const cz = c.centerZ;
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];
  const pMats = getBagmatiPrecinctMaterials(mats);

  // =========================================================================
  // 1. ARYAGHAT & SURYA GHAT STEPPED GRANITE BANKS, PARAPET & PATI / SATTAL
  // =========================================================================
  const ghatStartLocalX = c.ghatTopX - cx; // +54

  group.add(
    buildDetailedAryaghatStepsAndPlatforms(ghatStartLocalX, c.courtyardY, mats, pMats),
    buildDetailedBagmatiOverlookParapet(ghatStartLocalX, c.courtyardY, mats),
  );

  for (const [pz, pLen] of [
    [-28.0, 17.6],
    [28.0, 17.6],
  ] as Array<[number, number]>) {
    group.add(buildDetailedBagmatiPatiSattal(pz, pLen, c.courtyardY, mats, beaconLights));
  }

  // =========================================================================
  // 2. INTERACTIVE BAGMATI SANDHYA AARATI TERRACE & 4 BRASS CANDELABRAS
  // =========================================================================
  group.add(buildBagmatiAaratiTerrace(c.courtyardY, mats, pMats));

  const aaratiStandsAnim: AaratiStandAnimRig[] = [];
  for (const st of PASHUPATI_INTERACTIVE_SPOTS.aaratiStands) {
    const slx = st.x - cx;
    const slz = st.z - cz;
    const rig = buildBagmatiAaratiCandelabra(slx, c.courtyardY, slz, mats, pMats, beaconLights);
    group.add(rig.group, rig.light);
    aaratiStandsAnim.push(rig);
  }

  const aaratiHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  aaratiHitTarget.position.set(55.5, c.courtyardY + 1.4, 0);
  aaratiHitTarget.userData.noMerge = true;
  aaratiHitTarget.userData.nonCollidable = true;
  group.add(aaratiHitTarget);

  // =========================================================================
  // 3. FLOATING SAL-LEAF BOAT DIYAS & MARIGOLDS IN THE REAL BAGMATI RIVER
  //    (Reuses the existing world animated river water — zero duplicate river mesh)
  // =========================================================================
  const riverCenterLocalX = c.riverCenterX - cx; // +62.0 (real river center x=34)

  const floatingDiyas: Array<{
    group: THREE.Group;
    x: number;
    z: number;
    speed: number;
    phase: number;
  }> = [];

  for (let i = 0; i < 24; i++) {
    const dm = createDetailedFloatingRiverDiya(mats, pMats);
    const rx = riverCenterLocalX - 2.6 + ((i * 23) % 10) * 0.56;
    const rz = -56 + ((i * 53) % 112);
    dm.position.set(rx, c.riverWaterY + 0.025, rz);
    group.add(dm);
    floatingDiyas.push({
      group: dm,
      x: rx,
      z: rz,
      speed: 1.15 + (i % 5) * 0.22,
      phase: i * 0.85,
    });
  }

  let aaratiPulse = 0;
  const triggerBagmatiAarati = () => {
    aaratiPulse = 1.0;
    // Launch 5 fresh glowing leaf-lamp Diyas near Aarati Ghat stairs into real river flow
    for (let k = 0; k < 5; k++) {
      const targetDiya = floatingDiyas[k % floatingDiyas.length];
      targetDiya.x = riverCenterLocalX - 1.6 + k * 0.75;
      targetDiya.z = -3.0 + k * 1.45;
      targetDiya.speed = 1.45 + k * 0.08;
    }
  };

  // =========================================================================
  // 4. ARCHED 3-SPAN NEWARI BRICK-AND-STONE BAGMATI BRIDGE & 6 PILLAR LANTERNS
  // =========================================================================
  group.add(buildDetailedBagmatiBridge(mats, pMats, beaconLights));

  // =========================================================================
  // 5. EAST BANK GHAT STEPS, TERRACE & 15 PANDRA SHIVALAYA SHIKHARA SHRINES
  // =========================================================================
  group.add(
    buildDetailedEastBankGhatAndTerrace(mats, pMats),
    buildPandraShivalayaRow(mats, pMats),
  );

  // =========================================================================
  // 6. DENSE INSTANCED BOTANICAL SLESHMANTAK FOREST EAST OF PANDRA SHIVALAYA
  // =========================================================================
  group.add(buildDetailedSleshmantakForest(pMats));

  // Animator Driver for Sacred Flame Shaders, Floating Bagmati Diyas & Aarati Ritual Pulse
  const riverAnim = new THREE.Object3D();
  riverAnim.position.set(c.riverCenterX - cx, 0, 0);
  riverAnim.userData.noMerge = true;
  riverAnim.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed;
    updateSacredFlameTime(t);
    updatePlanterBotanyTime(t);
    aaratiPulse = Math.max(0, aaratiPulse - 0.008);

    for (let i = 0; i < floatingDiyas.length; i++) {
      const fd = floatingDiyas[i];
      fd.z += fd.speed * 0.024;
      if (fd.z > 58) fd.z = -56;
      fd.group.position.set(
        fd.x + Math.sin(t * 0.9 + fd.phase) * 0.32,
        c.riverWaterY + 0.025 + Math.sin(t * 2.4 + fd.phase) * 0.016,
        fd.z,
      );
      fd.group.rotation.y = t * 0.4 + fd.phase;
    }

    for (let i = 0; i < aaratiStandsAnim.length; i++) {
      const st = aaratiStandsAnim[i];
      st.candelabraPivot.rotation.y = 0;
      st.light.userData.intensityScale = 1.85 + aaratiPulse * 2.4;
      for (let f = 0; f < st.flames.length; f++) {
        const s = (0.94 + 0.14 * Math.sin(t * 10 + f)) * (1 + aaratiPulse * 0.55);
        st.flames[f].scale.set(1 + aaratiPulse * 0.22, s, 1 + aaratiPulse * 0.22);
      }
      for (let h = 0; h < st.halos.length; h++) {
        st.halos[h].scale.setScalar(1 + aaratiPulse * 0.65);
      }
    }
  };
  group.add(riverAnim);
  animatedNodes.push(riverAnim);

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return {
    group,
    beaconLights,
    animatedNodes,
    aaratiHitTarget,
    triggerBagmatiAarati,
  };
}
