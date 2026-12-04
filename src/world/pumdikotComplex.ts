import * as THREE from 'three';
import { LandmarkBuildResult } from './proceduralModels';
import { ProceduralTextureSet } from './proceduralTextures';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { applyRealisticWaterShader, REFLECTIVE_WATER_ENV_UNIFORMS } from './waterShader';
import { PUMDIKOT_COMPLEX } from './pumdikotData';
import { PumdikotPbrMaterials, getPumdikotGateFenceMaterials, getPumdikotMaterials } from './pumdikotTextures';
import { buildPumdikotShivaSculpt } from './pumdikotShivaSculpt';
import {
  buildPumdikotInnerSanctum,
  buildPumdikotMainDomeAndGanesh,
  buildPumdikotRotundaAndPortico,
  buildPumdikotStairsAndTerrace,
} from './pumdikotTempleMainCraft';
import { buildDetailedPumdikotFence } from './pumdikotFenceCraft';
import { buildDetailedPumdikotEntranceGate } from './pumdikotGateCraft';
import {
  buildPumdikotDetailedBalustrades,
  buildPumdikotDetailedBenches,
  buildPumdikotDetailedDeepstambha,
  buildPumdikotDetailedGaneshPagoda,
  buildPumdikotDetailedKalashClusters,
  buildPumdikotDetailedPlanters,
  buildPumdikotShivakundaShrineAndCurb,
} from './pumdikotCraft';
import { buildPumdikotBronzeNandiMonument } from './pashupatinathNandiCraft';
import { getPashupatinathMaterials } from './pashupatinathTextures';
import { buildDetailedTrishulMonument } from './pashupatinathTrishul';
import { buildPumdikotDetailedBellMonument } from './pumdikotBellCraft';
import { getFloralBlossomGeos } from './pashupatinathBagmatiBridgeCraft';
import { updatePlanterBotanyTime } from './pashupatinathPlanterBotany';
import { createUvScaledBox } from './pashupatinathFenceCraft';

function createHangingBronzeBell(
  mats: PumdikotPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const bellRoot = new THREE.Group();
  bellRoot.scale.setScalar(scale);

  // Forged top mounting plate & 4 interlocking wrought-iron chain links
  const mountFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.082, 0.036, 12),
    mats.wroughtIronMat,
  );
  mountFlange.position.y = -0.018;
  mountFlange.userData.nonCollidable = true;
  bellRoot.add(mountFlange);

  const linkGeo = new THREE.TorusGeometry(0.036, 0.010, 7, 14);
  for (let l = 0; l < 5; l++) {
    const link = new THREE.Mesh(linkGeo, l === 4 ? mats.burnishedGoldMat : mats.wroughtIronMat);
    link.position.y = -0.056 - l * 0.052;
    link.rotation.y = (l % 2) * (Math.PI * 0.5);
    link.userData.nonCollidable = true;
    bellRoot.add(link);
  }

  const swingPivot = new THREE.Group();
  swingPivot.position.y = -0.30;
  swingPivot.userData.noMerge = true;

  // Inner cavity top->bottom (-radial inward normals), chamfered lip, then outer shell bottom->top (+radial outward normals)
  const bellPts = [
    new THREE.Vector2(0.001, -0.10),
    new THREE.Vector2(0.14, -0.16),
    new THREE.Vector2(0.19, -0.35),
    new THREE.Vector2(0.265, -0.525),
    new THREE.Vector2(0.278, -0.538),
    new THREE.Vector2(0.306, -0.538),
    new THREE.Vector2(0.316, -0.518),
    new THREE.Vector2(0.282, -0.478),
    new THREE.Vector2(0.214, -0.34),
    new THREE.Vector2(0.162, -0.16),
    new THREE.Vector2(0.095, -0.042),
    new THREE.Vector2(0.042, -0.008),
    new THREE.Vector2(0.001, 0.0),
  ];
  const bellGeo = new THREE.LatheGeometry(bellPts, 32);
  bellGeo.computeVertexNormals();
  const bellBody = new THREE.Mesh(bellGeo, mats.polishedBrassMat);
  bellBody.castShadow = true;
  bellBody.userData.nonCollidable = true;

  // Brass crown loop & embossed waist relief rings
  const shackleRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 8, 16), mats.burnishedGoldMat);
  shackleRing.position.y = 0.012;
  shackleRing.userData.nonCollidable = true;
  const shoulderBand = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.011, 8, 28), mats.burnishedGoldMat);
  shoulderBand.rotation.x = Math.PI * 0.5;
  shoulderBand.position.y = -0.155;
  shoulderBand.userData.nonCollidable = true;
  const soundBowBand = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.013, 8, 28), mats.burnishedGoldMat);
  soundBowBand.rotation.x = Math.PI * 0.5;
  soundBowBand.position.y = -0.455;
  soundBowBand.userData.nonCollidable = true;

  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.15;
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.39, 10),
    mats.wroughtIronMat,
  );
  rod.position.y = -0.195;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), mats.burnishedGoldMat);
  ball.scale.set(1.0, 1.18, 1.0);
  ball.position.y = -0.415;
  clapperPivot.add(rod, ball);

  swingPivot.add(bellBody, shackleRing, shoulderBand, soundBowBand, clapperPivot);
  bellRoot.add(swingPivot);
  bellRoot.userData.bellSwingPivot = swingPivot;
  bellRoot.userData.bellClapperPivot = clapperPivot;
  bellRoot.userData.noMerge = true;
  bellRoot.userData.nonCollidable = true;
  return bellRoot;
}



/**
 * Builds the complete monumental 96m x 120m Pumdikot Mahadev Temple Complex (Pokhara, Nepal):
 * - Matching red-brick/white-pillar/wrought-iron perimeter fence with gilded Trishul & Damaru medallions
 * - Crimson double entrance gate + overhead heritage signboard
 * - Inner polygonal View Plaza balustrades & diamond-patterned slate/cream stone paving
 * - Sunken turquoise-tiled Shivakunda pond with central Lingam & floating marigolds
 * - Giant brass Nandi, ceremonial golden Trishul & hanging bronze bell, & side stone Ganesh pagoda
 * - Two-tier blush-pink rotunda with emerald-green Om portico & walkable Garbhagriha sanctum
 * - Twin symmetrical split staircases rising to the 108-Lingam upper Pradakshina terrace
 * - White ribbed hemispherical dome + 108-ft colossal seated Lord Shiva statue
 */
export function createPumdikotComplex(
  textures: ProceduralTextureSet,
  _isSoftwareGl = false,
): LandmarkBuildResult {
  const c = PUMDIKOT_COMPLEX;
  const mats = getPumdikotMaterials(textures);
  const heritageMats = getPumdikotGateFenceMaterials(textures, mats);
  const group = new THREE.Group();
  group.name = 'PumdikotMahadevComplex';

  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];
  const cameraOccluders: THREE.Object3D[] = [];
  const templeBells: THREE.Group[] = [];

  // =========================================================================
  // 1. OUTER 96m x 120m ULTRA-DETAILED PERIMETER FENCE & GRAND TEMPLE GATEWAY
  // =========================================================================
  const fenceGroup = buildDetailedPumdikotFence(c.halfX, c.halfZ, c.southGateOpenHalfX, heritageMats);
  const gateGroup = buildDetailedPumdikotEntranceGate(
    heritageMats,
    {
      southGateLocalZ: c.southGateLocalZ,
      southGateOpenHalfX: c.southGateOpenHalfX,
    },
    beaconLights,
    animatedNodes,
  );
  fenceGroup.add(gateGroup);
  group.add(fenceGroup);

  // =========================================================================
  // 2. DIAMOND-PATTERNED GRAND PLAZA & INNER POLYGONAL BALUSTRADE
  // =========================================================================
  const plazaGroup = new THREE.Group();
  const outerX = c.halfX - 0.12; // 47.88m -> tucks cleanly beneath fence masonry (47.79m), zero grass gap
  const outerZ = c.halfZ - 0.12; // 59.88m
  const innerX = c.halfX - 1.20; // 46.80m
  const innerZ = c.halfZ - 1.20; // 58.80m
  const pondMinX = c.pondLocalX - (c.pondWaterHalf + 0.01); // -4.86m
  const pondMaxX = c.pondLocalX + (c.pondWaterHalf + 0.01); // +4.86m
  const pondMinZ = c.pondLocalZ - (c.pondWaterHalf + 0.01); // +15.14m
  const pondMaxZ = c.pondLocalZ + (c.pondWaterHalf + 0.01); // +24.86m

  // 4 disjoint solid basalt sub-base slabs framing the Shivakunda opening & reaching under fence wall
  const subBaseRects: Array<[number, number, number, number]> = [
    [-outerX, outerX, -outerZ, pondMinZ],
    [-outerX, outerX, pondMaxZ, outerZ],
    [-outerX, pondMinX, pondMinZ, pondMaxZ],
    [pondMaxX, outerX, pondMinZ, pondMaxZ],
  ];
  for (const [x0, x1, z0, z1] of subBaseRects) {
    const w = x1 - x0;
    const d = z1 - z0;
    const sub = new THREE.Mesh(
      createUvScaledBox(w, 0.22, d, 1.2, 0.3),
      heritageMats.blackBasaltMat,
    );
    sub.position.set((x0 + x1) * 0.5, 0.11, (z0 + z1) * 0.5);
    sub.receiveShadow = true;
    sub.userData.nonCollidable = true;
    plazaGroup.add(sub);
  }

  // Dressed ashlar granite perimeter walkway border (1.08m wide, flush at y = 0.280, zero stretched cobbles)
  const borderRects: Array<[number, number, number, number]> = [
    [-outerX, -innerX, -outerZ, outerZ],
    [innerX, outerX, -outerZ, outerZ],
    [-innerX, innerX, -outerZ, -innerZ],
    [-innerX, -3.22, innerZ, outerZ],
    [3.22, innerX, innerZ, outerZ],
  ];
  for (const [x0, x1, z0, z1] of borderRects) {
    const w = x1 - x0;
    const d = z1 - z0;
    const borderSlab = new THREE.Mesh(
      createUvScaledBox(w, 0.06, d, 1.35, 0.25),
      heritageMats.dressedGraniteMat,
    );
    borderSlab.position.set((x0 + x1) * 0.5, c.plazaY - 0.03, (z0 + z1) * 0.5);
    borderSlab.receiveShadow = true;
    borderSlab.userData.nonCollidable = true;
    plazaGroup.add(borderSlab);
  }

  // 5 disjoint solid diamond-marble plaza slabs with seamlessly aligned world-space UVs, open Shivakunda basin, & continuous South Gate threshold
  const diamondRects: Array<[number, number, number, number]> = [
    [-innerX, innerX, -innerZ, pondMinZ],
    [-innerX, innerX, pondMaxZ, innerZ],
    [-innerX, pondMinX, pondMinZ, pondMaxZ],
    [pondMaxX, innerX, pondMinZ, pondMaxZ],
    [-3.22, 3.22, innerZ, c.southGateLocalZ],
  ];
  const fullW = innerX * 2;
  const fullD = innerZ * 2;
  for (const [x0, x1, z0, z1] of diamondRects) {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const slabGeo = new THREE.BoxGeometry(w, 0.062, d);
    const pos = slabGeo.getAttribute('position');
    const norm = slabGeo.getAttribute('normal');
    const uv = slabGeo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(norm.getY(i)) > 0.5) {
        const wx = cx + pos.getX(i);
        const wz = cz + pos.getZ(i);
        uv.setXY(i, (wx + innerX) / fullW, 1 - (wz + innerZ) / fullD);
      } else {
        uv.setXY(i, (pos.getX(i) + pos.getZ(i)) * 0.15, pos.getY(i));
      }
    }
    uv.needsUpdate = true;
    const slabMesh = new THREE.Mesh(slabGeo, mats.diamondPlazaMat);
    slabMesh.position.set(cx, c.plazaY - 0.029, cz);
    slabMesh.receiveShadow = true;
    slabMesh.userData.nonCollidable = true;
    plazaGroup.add(slabMesh);
  }

  // Inner Octagonal / Polygonal View Plaza White Stone Balustrades
  const hx = c.innerPlazaHalfX;
  const minZ = c.innerPlazaMinZ;
  const maxZ = c.innerPlazaMaxZ;
  const ch = c.innerPlazaChamfer;
  const balSegments: Array<[number, number, number, number]> = [
    [-hx + ch, maxZ, -4.4, maxZ],
    [4.4, maxZ, hx - ch, maxZ],
    [-hx + ch, minZ, hx - ch, minZ],
    [-hx, minZ + ch, -hx, maxZ - ch],
    [hx, minZ + ch, hx, maxZ - ch],
    [-hx, maxZ - ch, -hx + ch, maxZ],
    [hx - ch, maxZ, hx, maxZ - ch],
    [-hx, minZ + ch, -hx + ch, minZ],
    [hx - ch, minZ, hx, minZ + ch],
  ];
  plazaGroup.add(buildPumdikotDetailedBalustrades(balSegments, c.plazaY, heritageMats));
  group.add(plazaGroup);

  const dummy = new THREE.Object3D();

  // =========================================================================
  // 3. SUNKEN BLUE SACRED POND (SHIVAKUNDA) & CENTRAL SHIVA LINGAM
  // =========================================================================
  const pondGroup = new THREE.Group();
  pondGroup.position.set(c.pondLocalX, 0, c.pondLocalZ);

  pondGroup.add(buildPumdikotShivakundaShrineAndCurb(c, heritageMats));

  // Calm clear turquoise Shivakunda water + flush floating marigold blossoms
  const pondWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x22aad0,
    roughness: 0.06,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.66,
  });
  applyRealisticWaterShader(pondWaterMat, REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime, {
    mode: 'pond',
    maxRadius: c.pondWaterHalf,
    flowSpeed: 0.45,
    shallowTint: 0x4ad5ef,
    deepTint: 0x1072a2,
  });
  const pondWater = new THREE.Mesh(
    new THREE.PlaneGeometry(c.pondWaterHalf * 2, c.pondWaterHalf * 2, 24, 24),
    pondWaterMat,
  );
  pondWater.rotation.x = -Math.PI * 0.5;
  pondWater.position.y = c.pondWaterY;
  pondWater.userData.noMerge = true;
  pondWater.userData.noSpin = true;
  pondWater.userData.nonCollidable = true;
  pondGroup.add(pondWater);

  // Floating marigold blossoms seated flush on Shivakunda surface (InstancedMesh + gentle bobbing)
  const marigoldFloatInst = new THREE.InstancedMesh(
    getFloralBlossomGeos().marigoldHeadGeo,
    mats.marigoldMat,
    24,
  );
  marigoldFloatInst.userData.noMerge = true;
  marigoldFloatInst.userData.noSpin = true;
  marigoldFloatInst.userData.nonCollidable = true;
  const marigoldPos: Array<[number, number]> = [];
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996;
    const rad = 1.9 + ((i * 7) % 24) * 0.1;
    marigoldPos.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    dummy.position.set(Math.cos(a) * rad, c.pondWaterY + 0.004, Math.sin(a) * rad);
    dummy.scale.set(1.85, 1.3, 1.85);
    dummy.updateMatrix();
    marigoldFloatInst.setMatrixAt(i, dummy.matrix);
  }
  marigoldFloatInst.computeBoundingSphere();
  marigoldFloatInst.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    for (let i = 0; i < 24; i++) {
      const [bx, bz] = marigoldPos[i];
      dummy.position.set(
        bx + Math.sin(env.elapsed * 0.45 + i) * 0.06,
        c.pondWaterY + 0.005 + Math.sin(env.elapsed * 1.4 + i * 0.9) * 0.005,
        bz + Math.cos(env.elapsed * 0.40 + i) * 0.06,
      );
      dummy.rotation.set(0, env.elapsed * 0.14 + i, 0);
      dummy.scale.set(1.85, 1.3, 1.85);
      dummy.updateMatrix();
      marigoldFloatInst.setMatrixAt(i, dummy.matrix);
    }
    marigoldFloatInst.instanceMatrix.needsUpdate = true;
  };
  animatedNodes.push(marigoldFloatInst);
  pondGroup.add(marigoldFloatInst);

  const shivakundaHitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(c.pondOuterHalf * 2.1, 2.2, c.pondOuterHalf * 2.1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  shivakundaHitTarget.position.y = 0.7;
  shivakundaHitTarget.layers.set(2);
  shivakundaHitTarget.userData.noMerge = true;
  shivakundaHitTarget.userData.nonCollidable = true;
  pondGroup.add(shivakundaHitTarget);
  group.add(pondGroup);

  // =========================================================================
  // 4. BRASS NANDI BULL, GOLDEN TRISHUL & HANGING BELL, SIDE GANESH PAGODA
  // =========================================================================
  const nandiMonument = buildPumdikotBronzeNandiMonument(mats, heritageMats);
  nandiMonument.position.set(c.nandiLocalX, c.plazaY, c.nandiLocalZ);
  nandiMonument.rotation.y = Math.PI * 0.5; // local +X faces North (-Z) toward rotunda & Shiva
  group.add(nandiMonument);

  // Ceremonial Golden Trishul Monument (copied from Pashupatinath Temple craft, keeping Pashupatinath's own intact)
  const pashupatiMats = getPashupatinathMaterials(textures);
  const trishulBuilt = buildDetailedTrishulMonument(pashupatiMats);
  trishulBuilt.group.position.set(c.trishulLocalX, c.plazaY, c.trishulLocalZ);
  group.add(trishulBuilt.group);
  beaconLights.push(...trishulBuilt.beaconLights);

  const trishulWindDriver = new THREE.Object3D();
  trishulWindDriver.name = 'PumdikotTrishulBannerWindDriver';
  trishulWindDriver.userData.noMerge = true;
  trishulWindDriver.userData.nonCollidable = true;
  trishulWindDriver.userData.onEnvironmentUpdate = (env: { elapsed: number; windSpeed?: number }) => {
    trishulBuilt.update(env.elapsed, Math.max(0.3, env.windSpeed ?? 0.6));
  };
  animatedNodes.push(trishulWindDriver);
  group.add(trishulWindDriver);

  // Ultra-Detailed Hanging Maha-Ghanta Bell Pavilion beside Trishul (pushed first into templeBells for pumdikotBellIndex)
  const bellPavBuilt = buildPumdikotDetailedBellMonument(
    textures,
    mats,
    heritageMats,
    beaconLights,
    animatedNodes,
  );
  bellPavBuilt.group.position.set(c.bellLocalX, c.plazaY, c.bellLocalZ);
  templeBells.push(bellPavBuilt.bell);
  group.add(bellPavBuilt.group);

  const nandiBellHitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(18.0, 5.5, 9.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  nandiBellHitTarget.position.set(-6.0, c.plazaY + 2.75, 8.5);
  nandiBellHitTarget.layers.set(2);
  nandiBellHitTarget.userData.noMerge = true;
  nandiBellHitTarget.userData.nonCollidable = true;
  group.add(nandiBellHitTarget);

  // Side Stone Pagoda Shrine (Sumeru / Ganesh Mandir) on right side of plaza
  const ganeshShrine = buildPumdikotDetailedGaneshPagoda(
    mats,
    templeBells,
    beaconLights,
    createHangingBronzeBell,
  );
  ganeshShrine.position.set(c.ganeshLocalX, c.plazaY, c.ganeshLocalZ);
  ganeshShrine.rotation.y = -Math.PI * 0.5; // face West toward central plaza axis
  group.add(ganeshShrine);

  // Courtyard Micro-Props: Carved Stone Benches, Rhododendron/Marigold Planters, Deepstambha Posts, Copper Kalash
  const benchCoords: Array<[number, number, number]> = [
    [-26, 36, Math.PI * 0.5],
    [-26, 16, Math.PI * 0.5],
    [-26, -4, Math.PI * 0.5],
    [26, 36, -Math.PI * 0.5],
    [26, -4, -Math.PI * 0.5],
    [-14, 42, Math.PI],
    [14, 42, Math.PI],
    [-24, -44, 0],
    [24, -44, 0],
  ];
  group.add(buildPumdikotDetailedBenches(benchCoords, c.plazaY, heritageMats));

  // Ultra-Detailed Brass Deepstambha Lamp Pillars + Botanical Terracotta & Stone Planters
  const deepstambhaSpots: Array<[number, number]> = [
    [-8.5, 48.0],
    [8.5, 48.0],
    [-9.2, 26.0],
    [9.2, 26.0],
    [-9.2, 4.0],
    [9.2, 4.0],
    [-16.0, -39.0],
    [16.0, -39.0],
  ];
  const deepstambhaGroup = buildPumdikotDetailedDeepstambha(
    deepstambhaSpots,
    c.plazaY,
    mats,
    beaconLights,
    heritageMats,
  );
  group.add(deepstambhaGroup);

  // Key warm courtyard PointLight (kept focused so dynamic pool stays lightweight)
  const plazaCenterLight = new THREE.PointLight(0xffcb6e, 2.4, 34, 1.4);
  plazaCenterLight.position.set(0, 6.2, 12);
  plazaCenterLight.userData.intensityScale = 1.4;
  group.add(plazaCenterLight);
  beaconLights.push(plazaCenterLight);

  // Ornamental Botanical Planters + Breeze Animation Driver
  const planterSpots: Array<[number, number]> = [
    [-6.0, 56.0],
    [6.0, 56.0],
    [-14.5, 32.0],
    [14.5, 32.0],
    [-14.5, 14.0],
    [14.5, 14.0],
    [-6.2, -1.6],
    [6.2, -1.6],
  ];
  const plantersGroup = buildPumdikotDetailedPlanters(planterSpots, c.plazaY, heritageMats);
  group.add(plantersGroup);

  const botanyWindDriver = new THREE.Object3D();
  botanyWindDriver.name = 'PumdikotPlanterBotanyWindDriver';
  botanyWindDriver.userData.noMerge = true;
  botanyWindDriver.userData.nonCollidable = true;
  botanyWindDriver.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    updatePlanterBotanyTime(env.elapsed);
  };
  animatedNodes.push(botanyWindDriver);
  group.add(botanyWindDriver);

  // Stacked Hammered-Copper Water Vessels (Gagri & Kalash) near Portico & Ganesh Shrine
  group.add(
    buildPumdikotDetailedKalashClusters(
      [
        [-5.6, -2.8],
        [5.6, -2.8],
        [20.8, 12.2],
      ],
      c.plazaY,
      mats,
    ),
  );

  // =========================================================================
  // 5. TWO-TIER BLUSH-PINK ROTUNDA, EMERALD PORTICO & WALKABLE GARBHAGRIHA
  // =========================================================================
  const { rotundaGroup, porticoHitTarget, startA, endA } = buildPumdikotRotundaAndPortico(
    c,
    mats,
    heritageMats,
    templeBells,
    beaconLights,
    cameraOccluders,
    createHangingBronzeBell,
  );

  // =========================================================================
  // 6. WALKABLE GARBHAGRIHA INTERIOR (Sphatik Lingam, Kailash Reliefs, Diyas)
  // =========================================================================
  const { sanctumGroup, innerLingamHitTarget, triggerInnerOffering } = buildPumdikotInnerSanctum(
    c,
    mats,
    startA,
    endA,
    templeBells,
    beaconLights,
    animatedNodes,
    createHangingBronzeBell,
  );
  rotundaGroup.add(sanctumGroup);

  // =========================================================================
  // 7. TWIN SYMMETRICAL SPLIT STAIRCASES & UPPER 108-LINGAM TERRACE
  // =========================================================================
  const stairsAndTerrace = buildPumdikotStairsAndTerrace(c, mats, cameraOccluders);
  group.add(stairsAndTerrace);

  // =========================================================================
  // 8. WHITE RIBBED HEMISPHERICAL DOME (20m DIAMETER) & COLOSSAL SHIVA STATUE
  // =========================================================================
  const domeGroup = buildPumdikotMainDomeAndGanesh(c, mats, cameraOccluders);

  // Colossal Seated 108-ft Scale Lord Shiva Statue atop the Dome Crown
  const shivaSculpt = buildPumdikotShivaSculpt(mats);
  shivaSculpt.group.position.set(0, c.domeCrownY - c.upperTerraceY, 0);
  domeGroup.add(shivaSculpt.group);
  animatedNodes.push(...shivaSculpt.animatedNodes);

  // Monumental accent uplights highlighting the blue Shiva colossus & Trishul at dusk/night
  const shivaKeyLight = new THREE.PointLight(0xffdfb0, 3.2, 38, 1.2);
  shivaKeyLight.position.set(0, 14.5, 11.5);
  shivaKeyLight.userData.intensityScale = 2.1;
  domeGroup.add(shivaKeyLight);
  beaconLights.push(shivaKeyLight);

  // Upper Terrace Shiva Plaque Hit Target
  const domeShivaHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(9.0, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  domeShivaHitTarget.position.set(0, 13.0, 0);
  domeShivaHitTarget.layers.set(2);
  domeShivaHitTarget.userData.noMerge = true;
  domeShivaHitTarget.userData.nonCollidable = true;
  domeGroup.add(domeShivaHitTarget);

  group.add(rotundaGroup, domeGroup);

  // =========================================================================
  // 9. LAYER-1 VISTA HIT MESH & OPTIMIZATION MERGE
  // =========================================================================
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(96.0, 36.0, 120.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 18.0, 0);
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  hitMesh.userData.nonCollidable = true;
  group.add(hitMesh);

  const occluderSet = new Set<THREE.Object3D>(cameraOccluders);
  mergeStaticMeshesByMaterial(group, {
    preserveCustomShaderMaterials: true,
    occluderSet,
    cameraOccludersOut: cameraOccluders,
  });

  group.userData.templeBells = templeBells;
  group.userData.shivakundaHitTarget = shivakundaHitTarget;
  group.userData.nandiBellHitTarget = nandiBellHitTarget;
  group.userData.porticoHitTarget = porticoHitTarget;
  group.userData.innerLingamHitTarget = innerLingamHitTarget;
  group.userData.domeShivaHitTarget = domeShivaHitTarget;
  group.userData.triggerInnerOffering = triggerInnerOffering;

  return {
    group,
    hitMesh,
    beaconLights,
    animatedNodes,
    cameraOccluders,
  };
}
