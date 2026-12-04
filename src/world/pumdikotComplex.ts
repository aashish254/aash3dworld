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
import { getFloralBlossomGeos } from './pashupatinathBagmatiBridgeCraft';
import { updatePlanterBotanyTime } from './pashupatinathPlanterBotany';
import { createUvScaledBox } from './pashupatinathFenceCraft';

function createHangingBronzeBell(
  mats: PumdikotPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const bellRoot = new THREE.Group();
  bellRoot.scale.setScalar(scale);

  const chain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8),
    mats.wroughtIronMat,
  );
  chain.position.y = -0.18;
  chain.userData.nonCollidable = true;

  const swingPivot = new THREE.Group();
  swingPivot.position.y = -0.34;
  swingPivot.userData.noMerge = true;

  // Inner cavity top->bottom (-radial inward normals), chamfered lip, then outer shell bottom->top (+radial outward normals)
  const bellPts = [
    new THREE.Vector2(0.0, -0.10),
    new THREE.Vector2(0.14, -0.16),
    new THREE.Vector2(0.19, -0.35),
    new THREE.Vector2(0.265, -0.525),
    new THREE.Vector2(0.275, -0.535),
    new THREE.Vector2(0.30, -0.535),
    new THREE.Vector2(0.31, -0.52),
    new THREE.Vector2(0.28, -0.48),
    new THREE.Vector2(0.21, -0.34),
    new THREE.Vector2(0.16, -0.16),
    new THREE.Vector2(0.09, -0.04),
    new THREE.Vector2(0.0, 0.0),
  ];
  const bellGeo = new THREE.LatheGeometry(bellPts, 20);
  bellGeo.computeVertexNormals();
  const bellBody = new THREE.Mesh(bellGeo, mats.polishedBrassMat);
  bellBody.castShadow = true;
  bellBody.userData.nonCollidable = true;

  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.16;
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8),
    mats.wroughtIronMat,
  );
  rod.position.y = -0.21;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.polishedBrassMat);
  ball.position.y = -0.42;
  clapperPivot.add(rod, ball);

  swingPivot.add(bellBody, clapperPivot);
  bellRoot.add(chain, swingPivot);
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

  // Rippling translucent turquoise Shivakunda water + floating marigold blossoms
  const pondWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x26b6d8,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.72,
  });
  applyRealisticWaterShader(pondWaterMat, REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime, {
    mode: 'pond',
    maxRadius: c.pondWaterHalf,
    flowSpeed: 0.85,
    shallowTint: 0x3ecae6,
    deepTint: 0x0e6a99,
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

  // Floating marigold blossoms on Shivakunda surface (InstancedMesh + gentle bobbing)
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
    dummy.position.set(Math.cos(a) * rad, c.pondWaterY + 0.02, Math.sin(a) * rad);
    dummy.scale.set(1.6, 1.0, 1.6);
    dummy.updateMatrix();
    marigoldFloatInst.setMatrixAt(i, dummy.matrix);
  }
  marigoldFloatInst.computeBoundingSphere();
  marigoldFloatInst.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    for (let i = 0; i < 24; i++) {
      const [bx, bz] = marigoldPos[i];
      dummy.position.set(
        bx + Math.sin(env.elapsed * 0.65 + i) * 0.08,
        c.pondWaterY + 0.025 + Math.sin(env.elapsed * 1.8 + i * 0.9) * 0.014,
        bz + Math.cos(env.elapsed * 0.55 + i) * 0.08,
      );
      dummy.rotation.set(0, env.elapsed * 0.2 + i, 0);
      dummy.scale.set(1.6, 1.0, 1.6);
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

  // Ceremonial Golden Trishul & Damaru Monument + Silk Ribbons
  const trishulAltar = new THREE.Group();
  trishulAltar.position.set(c.trishulLocalX, c.plazaY, c.trishulLocalZ);
  const tPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.68, 12), heritageMats.graniteCurbMat);
  tPlinth.position.y = 0.34;
  tPlinth.castShadow = true;
  const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 12), mats.goldMat);
  tShaft.position.y = 3.2;
  tShaft.castShadow = true;
  const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.15, 8), mats.goldMat);
  tTip.position.y = 6.2;
  const tProngArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.065, 8, 18, Math.PI),
    mats.goldMat,
  );
  tProngArc.rotation.z = Math.PI;
  tProngArc.position.y = 5.78;
  const tDamaru1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 12), mats.polishedBrassMat);
  tDamaru1.rotation.z = Math.PI * 0.5;
  tDamaru1.position.set(0.14, 4.65, 0);
  const tDamaru2 = tDamaru1.clone();
  tDamaru2.rotation.z = -Math.PI * 0.5;
  tDamaru2.position.set(-0.14, 4.65, 0);
  trishulAltar.add(tPlinth, tShaft, tTip, tProngArc, tDamaru1, tDamaru2);

  // Saffron & crimson fluttering ribbons on ceremonial Trishul
  const ribbonMat = mats.saffronClothMat.clone();
  const trishulRibbon = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.75, 2, 6), ribbonMat);
  trishulRibbon.position.set(0.24, 3.85, 0);
  trishulRibbon.userData.noMerge = true;
  trishulRibbon.userData.noSpin = true;
  trishulRibbon.userData.nonCollidable = true;
  trishulRibbon.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    trishulRibbon.rotation.z = 0.18 + Math.sin(env.elapsed * 3.2) * 0.14;
    trishulRibbon.rotation.x = Math.cos(env.elapsed * 2.4) * 0.12;
  };
  animatedNodes.push(trishulRibbon);
  trishulAltar.add(trishulRibbon);
  group.add(trishulAltar);

  // Hanging Temple Bell Arch beside Trishul
  const bellArch = new THREE.Group();
  bellArch.position.set(c.bellLocalX, c.plazaY, c.bellLocalZ);
  for (const sx of [-0.72, 0.72]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.1, 0.22), heritageMats.carvedTimberMat);
    post.position.set(sx, 1.55, 0);
    post.castShadow = true;
    bellArch.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 0.28), heritageMats.carvedTimberMat);
  beam.position.y = 3.1;
  bellArch.add(beam);
  const plazaBell = createHangingBronzeBell(mats, 1.25);
  plazaBell.position.y = 2.98;
  bellArch.add(plazaBell);
  templeBells.push(plazaBell);
  group.add(bellArch);

  const nandiBellHitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 4.5, 8.5),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  nandiBellHitTarget.position.set(-5.0, c.plazaY + 2.1, 8.5);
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

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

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
