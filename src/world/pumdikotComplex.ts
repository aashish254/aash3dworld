import * as THREE from 'three';
import { LandmarkBuildResult } from './proceduralModels';
import { ProceduralTextureSet } from './proceduralTextures';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { applyRealisticWaterShader, REFLECTIVE_WATER_ENV_UNIFORMS } from './waterShader';
import { PUMDIKOT_COMPLEX, getPumdikot108LingamPlacements } from './pumdikotData';
import { PumdikotPbrMaterials, getPumdikotGateFenceMaterials, getPumdikotMaterials } from './pumdikotTextures';
import { buildPumdikotShivaSculpt } from './pumdikotShivaSculpt';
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
  const rotundaGroup = new THREE.Group();
  rotundaGroup.position.set(0, 0, c.rotundaCenterLocalZ);

  // Ground Sanctum Marble Floor (r = 14.0m at y = 0.48)
  const sanctumFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(14.0, 14.2, 0.24, 36),
    mats.garbhagrihaFloorMat,
  );
  sanctumFloor.position.y = c.garbhagrihaY - 0.12;
  sanctumFloor.receiveShadow = true;
  sanctumFloor.userData.nonCollidable = true;
  rotundaGroup.add(sanctumFloor);

  // Curved Hollow Cylindrical Blush-Pink Rotunda Shell (with open South doorway ±2.25m)
  const wallH = c.upperTerraceY - c.garbhagrihaY;
  const wallCenterY = c.garbhagrihaY + wallH * 0.5;
  const doorHalfAngle = Math.asin(c.rotundaDoorHalfX / c.rotundaOuterR); // ~0.165 rad
  const wallSegs = 28;
  const startA = doorHalfAngle + 0.02;
  const endA = Math.PI * 2 - doorHalfAngle - 0.02;
  const arcStep = (endA - startA) / wallSegs;
  const wallMidR = (c.rotundaInnerR + c.rotundaOuterR) * 0.5;
  const wallThick = c.rotundaOuterR - c.rotundaInnerR;

  const rotundaWallGroup = new THREE.Group();
  for (let i = 0; i < wallSegs; i++) {
    const a = startA + (i + 0.5) * arcStep;
    const segLen = 2 * wallMidR * Math.sin(arcStep * 0.5) + 0.22;
    const odd = i % 2 === 1;
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(segLen, wallH - (odd ? 0.004 : 0), wallThick - (odd ? 0.006 : 0)),
      mats.blushRotundaMat,
    );
    seg.position.set(Math.sin(a) * wallMidR, wallCenterY, Math.cos(a) * wallMidR);
    seg.rotation.y = a;
    seg.castShadow = true;
    seg.receiveShadow = true;
    rotundaWallGroup.add(seg);

    // Exterior white pilasters & recessed arched window bays every 2nd segment
    if (i % 2 === 0) {
      const pil = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, wallH + 0.1, 0.34),
        mats.whitePlasterMat,
      );
      pil.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.08),
        wallCenterY,
        Math.cos(a) * (c.rotundaOuterR + 0.08),
      );
      pil.rotation.y = a;
      rotundaWallGroup.add(pil);
    } else {
      const winGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 2.25),
        mats.skylightGlassMat,
      );
      winGlass.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.062),
        wallCenterY + 0.25,
        Math.cos(a) * (c.rotundaOuterR + 0.062),
      );
      winGlass.rotation.y = a;
      const winFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 2.45, 0.16),
        mats.whitePlasterMat,
      );
      winFrame.position.set(
        Math.sin(a) * (c.rotundaOuterR - 0.03),
        wallCenterY + 0.25,
        Math.cos(a) * (c.rotundaOuterR - 0.03),
      );
      winFrame.rotation.y = a;
      rotundaWallGroup.add(winGlass, winFrame);
    }
  }
  // Upper lintel above the South doorway so portal has a clean architectural header
  const doorLintel = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.45, wallThick + 0.2),
    mats.blushRotundaMat,
  );
  doorLintel.position.set(0, c.upperTerraceY - 0.72, c.rotundaOuterR - wallThick * 0.5);
  doorLintel.userData.nonCollidable = true;
  rotundaWallGroup.add(doorLintel);
  rotundaGroup.add(rotundaWallGroup);
  cameraOccluders.push(rotundaWallGroup);

  // Emerald-Green Sloped-Roof Gabled Portico with Vasuki-entwined Columns & Om Pediment
  const porticoGroup = new THREE.Group();
  porticoGroup.position.set(0, 0, c.rotundaOuterR + 1.9);
  const porticoFloor = new THREE.Mesh(
    new THREE.BoxGeometry(c.porticoHalfX * 2, 0.24, 4.6),
    mats.garbhagrihaFloorMat,
  );
  porticoFloor.position.set(0, c.garbhagrihaY - 0.123, 0);
  porticoFloor.receiveShadow = true;
  porticoFloor.userData.nonCollidable = true;
  porticoGroup.add(porticoFloor);

  // 4 Sculpted Columns wrapped with golden coiled Vasuki serpents & flower garlands
  for (const px of [-4.35, -2.55, 2.55, 4.35]) {
    const colBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.42, 12),
      mats.dachiAppaBrickMat,
    );
    colBase.position.set(px, c.garbhagrihaY + 0.21, 1.75);
    const colShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 4.3, 14),
      mats.whitePlasterMat,
    );
    colShaft.position.set(px, c.garbhagrihaY + 2.55, 1.75);
    colShaft.castShadow = true;
    const snakeSpiral = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.32, 0.055, 24, 6, 2, 3),
      mats.goldMat,
    );
    snakeSpiral.scale.set(1.0, 2.2, 1.0);
    snakeSpiral.position.set(px, c.garbhagrihaY + 2.35, 1.75);
    const garlandRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.085, 8, 14),
      mats.marigoldMat,
    );
    garlandRing.rotation.x = Math.PI * 0.5;
    garlandRing.position.set(px, c.garbhagrihaY + 4.35, 1.75);
    porticoGroup.add(colBase, colShaft, snakeSpiral, garlandRing);
  }

  // Emerald-green tiered eave & triangular gable pediment with golden "Om"
  const eaveBand = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.42, 4.8),
    mats.emeraldRoofMat,
  );
  eaveBand.position.set(0, c.upperTerraceY - 0.52, 0.2);
  eaveBand.userData.nonCollidable = true;
  const eaveGoldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(10.35, 0.14, 4.92),
    mats.goldMat,
  );
  eaveGoldTrim.position.set(0, c.upperTerraceY - 0.72, 0.2);
  eaveGoldTrim.userData.nonCollidable = true;

  const porticoSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.04, 4.65),
    mats.whitePlasterMat,
  );
  porticoSoffit.position.set(0, c.upperTerraceY - 0.785, 0.2);
  porticoSoffit.userData.nonCollidable = true;

  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-4.8, 0);
  pedimentShape.lineTo(4.8, 0);
  pedimentShape.lineTo(0, 2.05);
  pedimentShape.closePath();
  const pedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, { depth: 0.45, bevelEnabled: false });
  const pedimentMesh = new THREE.Mesh(pedimentGeo, mats.emeraldRoofMat);
  pedimentMesh.position.set(0, c.upperTerraceY - 0.3, 2.35);
  pedimentMesh.userData.nonCollidable = true;

  const omPanel = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.42), mats.omPedimentMat);
  omPanel.position.set(0, c.upperTerraceY + 0.58, 2.84);
  omPanel.userData.nonCollidable = true;
  porticoGroup.add(eaveBand, eaveGoldTrim, porticoSoffit, pedimentMesh, omPanel);
  rotundaGroup.add(porticoGroup);

  // Portico Click Target
  const porticoHitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 4.8, 4.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  porticoHitTarget.position.set(0, c.garbhagrihaY + 2.4, c.rotundaOuterR + 1.5);
  porticoHitTarget.layers.set(2);
  porticoHitTarget.userData.noMerge = true;
  porticoHitTarget.userData.nonCollidable = true;
  rotundaGroup.add(porticoHitTarget);

  // =========================================================================
  // 6. WALKABLE GARBHAGRIHA INTERIOR (Sphatik Lingam, Kailash Reliefs, Diyas)
  // =========================================================================
  const sanctumGroup = new THREE.Group();
  // Carved Dark-Timber Radial Ceiling Rafters & Golden Lotus Boss
  for (let r = 0; r < 12; r++) {
    const a = (r / 12) * Math.PI * 2;
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.32, c.rotundaInnerR - 0.6),
      mats.carvedTimberMat,
    );
    rafter.position.set(
      Math.sin(a) * (c.rotundaInnerR * 0.5),
      c.upperTerraceY - 0.42,
      Math.cos(a) * (c.rotundaInnerR * 0.5),
    );
    rafter.rotation.y = a;
    rafter.userData.nonCollidable = true;
    sanctumGroup.add(rafter);
  }
  const ceilingLotus = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 1.4, 0.25, 16),
    mats.goldMat,
  );
  ceilingLotus.position.y = c.upperTerraceY - 0.35;
  ceilingLotus.userData.nonCollidable = true;
  sanctumGroup.add(ceilingLotus);

  // 8 Framed Kailash / Shiva-Parvati Bas-Relief Murals & Flickering Ghee-Lamp Sconces
  const sconceFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = startA + 0.42 + (i / 7) * (endA - startA - 0.84);
    const rx = Math.sin(a) * (c.rotundaInnerR - 0.14);
    const rz = Math.cos(a) * (c.rotundaInnerR - 0.14);
    const mural = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.95), mats.kailashMuralMat);
    mural.position.set(rx, c.garbhagrihaY + 2.65, rz);
    mural.rotation.y = a + Math.PI;
    mural.userData.nonCollidable = true;

    const sconceBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.12, 0.16, 10),
      mats.polishedBrassMat,
    );
    sconceBowl.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.45),
      c.garbhagrihaY + 1.35,
      Math.cos(a) * (c.rotundaInnerR - 0.45),
    );
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.warmLampMat);
    flame.scale.set(0.8, 1.6, 0.8);
    flame.position.set(
      sconceBowl.position.x,
      sconceBowl.position.y + 0.16,
      sconceBowl.position.z,
    );
    flame.userData.noMerge = true;
    flame.userData.noSpin = true;
    flame.userData.nonCollidable = true;
    sconceFlames.push(flame);
    sanctumGroup.add(mural, sconceBowl, flame);
  }

  // Central Illuminated Sphatik (Crystal) & Black-Stone Shiva Lingam on Brass Yoni
  const altarPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.65, 0.48, 24),
    mats.garbhagrihaFloorMat,
  );
  altarPlinth.position.y = c.garbhagrihaY + 0.24;
  const brassYoni = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 1.06, 0.38, 24),
    mats.polishedBrassMat,
  );
  brassYoni.position.y = c.garbhagrihaY + 0.67;
  const innerBlackBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.52, 0.26, 20),
    mats.blackBasaltMat,
  );
  innerBlackBase.position.y = c.garbhagrihaY + 0.96;
  const sphatikLingam = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.36, 0.78, 12, 20),
    mats.sphatikCrystalMat,
  );
  sphatikLingam.position.y = c.garbhagrihaY + 1.56;
  sphatikLingam.userData.noMerge = true;

  // Marigold garland & fresh green Bel leaves around altar
  const altarGarland = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 8, 20), mats.marigoldMat);
  altarGarland.rotation.x = Math.PI * 0.5;
  altarGarland.position.y = c.garbhagrihaY + 0.9;
  const belCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.08, 9), mats.belLeafMat);
  belCrown.position.y = c.garbhagrihaY + 2.28;

  // Octagonal low brass rail circling the altar (r = 2.25m)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const nextA = ((i + 1) / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), mats.polishedBrassMat);
    post.position.set(Math.sin(a) * 2.15, c.garbhagrihaY + 0.36, Math.cos(a) * 2.15);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.65, 8), mats.polishedBrassMat);
    bar.rotation.z = Math.PI * 0.5;
    bar.rotation.y = (a + nextA) * 0.5;
    bar.position.set(
      Math.sin((a + nextA) * 0.5) * 1.98,
      c.garbhagrihaY + 0.68,
      Math.cos((a + nextA) * 0.5) * 1.98,
    );
    sanctumGroup.add(post, bar);
  }

  // Suspended Silver Abhisheka Water Vessel (Kalash) + Dripping Droplet + Volumetric Golden Light Cone
  const kalashY = c.upperTerraceY - 1.35;
  const silverKalash = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 12),
    mats.silverMoonMat,
  );
  silverKalash.position.y = kalashY;
  silverKalash.userData.nonCollidable = true;
  const chain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6),
    mats.silverMoonMat,
  );
  chain.position.y = kalashY + 0.55;
  chain.userData.nonCollidable = true;
  const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.sphatikCrystalMat);
  droplet.position.y = kalashY - 0.4;
  droplet.userData.noMerge = true;
  droplet.userData.noSpin = true;
  droplet.userData.nonCollidable = true;

  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.1, vUv.y);
        float shimmer = 0.72 + 0.28 * sin(uTime * 2.2 + vUv.x * 12.56);
        float alpha = fadeY * shimmer * (0.14 + uPulse * 0.16);
        gl_FragColor = vec4(1.0, 0.82, 0.42, alpha);
      }
    `,
  });
  const goldenCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.15, 4.9, 20, 1, true),
    beamMat,
  );
  goldenCone.position.y = c.garbhagrihaY + 2.65;
  goldenCone.userData.noMerge = true;
  goldenCone.userData.noSpin = true;
  goldenCone.userData.nonCollidable = true;

  let sanctumOfferBoost = 0;
  const triggerInnerOffering = () => {
    sanctumOfferBoost = 1.0;
  };
  droplet.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    sanctumOfferBoost = Math.max(0, sanctumOfferBoost - 0.015);
    beamMat.uniforms.uTime.value = env.elapsed;
    beamMat.uniforms.uPulse.value = sanctumOfferBoost;
    const dropPhase = (env.elapsed * 0.65) % 1;
    droplet.position.y = THREE.MathUtils.lerp(kalashY - 0.35, c.garbhagrihaY + 2.35, dropPhase * dropPhase);
    for (let k = 0; k < sconceFlames.length; k++) {
      const f = sconceFlames[k];
      const sc = 0.85 + Math.sin(env.elapsed * 11.0 + k * 1.9) * 0.2 + sanctumOfferBoost * 0.35;
      f.scale.set(0.8, 1.6 * sc, 0.8);
    }
  };
  animatedNodes.push(droplet);

  sanctumGroup.add(
    altarPlinth,
    brassYoni,
    innerBlackBase,
    sphatikLingam,
    altarGarland,
    belCrown,
    silverKalash,
    chain,
    droplet,
    goldenCone,
  );

  // Warm interior PointLights (stay active day & night via interiorSanctum flag!)
  const sanctumLight = new THREE.PointLight(0xffb44c, 3.6, 22, 1.3);
  sanctumLight.position.set(0, c.garbhagrihaY + 4.1, 0);
  sanctumLight.userData.interiorSanctum = true;
  sanctumLight.userData.warmFlicker = true;
  sanctumLight.userData.flickerAmp = 0.08;
  sanctumLight.userData.intensityScale = 2.6;
  sanctumGroup.add(sanctumLight);
  beaconLights.push(sanctumLight);

  const innerLingamHitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 3.2, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  innerLingamHitTarget.position.y = c.garbhagrihaY + 1.6;
  innerLingamHitTarget.layers.set(2);
  innerLingamHitTarget.userData.noMerge = true;
  innerLingamHitTarget.userData.nonCollidable = true;
  sanctumGroup.add(innerLingamHitTarget);
  rotundaGroup.add(sanctumGroup);

  // =========================================================================
  // 7. TWIN SYMMETRICAL SPLIT STAIRCASES & UPPER 108-LINGAM TERRACE
  // =========================================================================
  const stairsAndTerrace = new THREE.Group();
  for (const sx of [-1, 1]) {
    // 7a. Lower South-facing flight: |lx| in [14.2..18.2], lz in [-1.6 .. -6.8] (y: 0.28 -> 2.45)
    const lowerSteps = 10;
    for (let s = 0; s < lowerSteps; s++) {
      const t0 = s / lowerSteps;
      const t1 = (s + 1) / lowerSteps;
      const sy = THREE.MathUtils.lerp(c.plazaY, c.stairMidY, t1);
      const sz = THREE.MathUtils.lerp(c.stairLowerStartZ, c.stairLowerEndZ, (t0 + t1) * 0.5);
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, sy, 0.56),
        mats.whitePlasterMat,
      );
      step.position.set(sx * 16.2, sy * 0.5, sz);
      step.castShadow = true;
      step.receiveShadow = true;
      step.userData.nonCollidable = true;
      stairsAndTerrace.add(step);
    }
    // Mid-landing: |lx| in [14.2..18.2], lz in [-10.8 .. -6.8], y = 2.45
    const midLanding = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, c.stairMidY, 4.1),
      mats.whitePlasterMat,
    );
    midLanding.position.set(sx * 16.2, c.stairMidY * 0.5, -8.8);
    midLanding.castShadow = true;
    midLanding.receiveShadow = true;
    midLanding.userData.nonCollidable = true;
    stairsAndTerrace.add(midLanding);

    // Side retaining walls + stainless handrails on lower flight & mid-landing
    for (const sideOff of [-1.92, 1.92]) {
      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 16.2 + sideOff, c.plazaY + 0.95, c.stairLowerStartZ),
        new THREE.Vector3(sx * 16.2 + sideOff, c.stairMidY + 0.95, c.stairLowerEndZ),
        new THREE.Vector3(sx * 16.2 + sideOff, c.stairMidY + 0.95, c.stairMidLandingEndZ + 0.2),
      ]);
      const rail = new THREE.Mesh(
        new THREE.TubeGeometry(railCurve, 14, 0.042, 8, false),
        mats.stainlessRailMat,
      );
      rail.userData.nonCollidable = true;
      stairsAndTerrace.add(rail);
    }

    // 7b. Upper Inward-climbing flight: |lx| from 14.2 -> 5.4, lz in [-10.6 .. -6.8] (y: 2.45 -> 6.25)
    const upperSteps = 16;
    for (let s = 0; s < upperSteps; s++) {
      const t = (s + 0.5) / upperSteps;
      const ux = THREE.MathUtils.lerp(c.stairLowerInnerX, c.stairUpperInnerX, t);
      const uy = THREE.MathUtils.lerp(c.stairMidY, c.upperTerraceY, (s + 1) / upperSteps);
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.42, 3.8),
        mats.whitePlasterMat,
      );
      const stepTopOffset = s === upperSteps - 1 ? 0.214 : 0.21;
      step.position.set(sx * ux, uy - stepTopOffset, -8.7);
      step.castShadow = true;
      step.receiveShadow = true;
      step.userData.nonCollidable = true;
      stairsAndTerrace.add(step);

      // Stepped blush-pink stringer beam under upper flight
      const stringer = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.85, 3.92),
        mats.blushRotundaMat,
      );
      stringer.position.set(sx * ux, uy - 0.64, -8.7);
      stringer.userData.nonCollidable = true;
      stairsAndTerrace.add(stringer);
    }
    // Handrails flanking upper inward flight
    for (const szOff of [-10.48, -6.92]) {
      const uRailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.95, szOff),
        new THREE.Vector3(sx * c.stairUpperInnerX, c.upperTerraceY + 0.95, szOff),
      ]);
      const uRail = new THREE.Mesh(
        new THREE.TubeGeometry(uRailCurve, 12, 0.042, 8, false),
        mats.stainlessRailMat,
      );
      uRail.userData.nonCollidable = true;
      stairsAndTerrace.add(uRail);
    }
  }

  // Upper Terrace Slab & Front Viewing Balcony above Portico (y = 6.25, nonCollidable so ceiling never traps ground player!)
  const upperRingGeo = new THREE.CylinderGeometry(
    c.upperTerraceOuterR,
    c.upperTerraceOuterR,
    0.42,
    40,
  );
  const upperDeck = new THREE.Mesh(upperRingGeo, mats.whitePlasterMat);
  upperDeck.position.set(0, c.upperTerraceY - 0.21, c.rotundaCenterLocalZ);
  upperDeck.receiveShadow = true;
  upperDeck.castShadow = true;
  upperDeck.userData.nonCollidable = true;
  cameraOccluders.push(upperDeck);

  const balDeckMinZ = c.rotundaCenterLocalZ + Math.sqrt(c.upperTerraceOuterR * c.upperTerraceOuterR - c.balconyHalfX * c.balconyHalfX) - 0.2;
  const frontBalconyDeck = new THREE.Mesh(
    new THREE.BoxGeometry(c.balconyHalfX * 2, 0.412, c.balconyMaxZ - balDeckMinZ),
    mats.whitePlasterMat,
  );
  frontBalconyDeck.position.set(
    0,
    c.upperTerraceY - 0.214,
    (balDeckMinZ + c.balconyMaxZ) * 0.5,
  );
  frontBalconyDeck.receiveShadow = true;
  frontBalconyDeck.userData.nonCollidable = true;
  stairsAndTerrace.add(upperDeck, frontBalconyDeck);

  // Upper Terrace Stainless Guardrails (skipping stair arrival mouths)
  const railArcSegments: Array<[number, number]> = [
    [0.64, Math.PI * 2 - 0.64],
  ];
  for (const [a0, a1] of railArcSegments) {
    const segs = 34;
    for (let i = 0; i < segs; i++) {
      const ang0 = a0 + (i / segs) * (a1 - a0);
      const ang1 = a0 + ((i + 1) / segs) * (a1 - a0);
      const px0 = Math.sin(ang0) * 14.32;
      const pz0 = c.rotundaCenterLocalZ + Math.cos(ang0) * 14.32;
      const px1 = Math.sin(ang1) * 14.32;
      const pz1 = c.rotundaCenterLocalZ + Math.cos(ang1) * 14.32;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 1.02, 6),
        mats.stainlessRailMat,
      );
      post.position.set(px0, c.upperTerraceY + 0.51, pz0);
      post.userData.nonCollidable = true;
      const len = Math.hypot(px1 - px0, pz1 - pz0);
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, len, 6),
        mats.stainlessRailMat,
      );
      bar.position.set((px0 + px1) * 0.5, c.upperTerraceY + 0.98, (pz0 + pz1) * 0.5);
      bar.rotation.z = Math.PI * 0.5;
      bar.rotation.y = Math.atan2(px1 - px0, pz1 - pz0) + Math.PI * 0.5;
      bar.userData.nonCollidable = true;
      stairsAndTerrace.add(post, bar);
    }
  }
  // Front balcony South stainless parapet rail
  const balFrontRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, c.balconyHalfX * 2, 8),
    mats.stainlessRailMat,
  );
  balFrontRail.rotation.z = Math.PI * 0.5;
  balFrontRail.position.set(0, c.upperTerraceY + 0.98, c.balconyMaxZ);
  balFrontRail.userData.nonCollidable = true;
  stairsAndTerrace.add(balFrontRail);

  // 108 Miniature Black-Stone Shiva Lingams + Pedestals + Glowing Brass Diyos (InstancedMesh)
  const lingamPlacements = getPumdikot108LingamPlacements();
  const miniPedInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.38, 10),
    mats.whitePlasterMat,
    lingamPlacements.length,
  );
  const miniYoniInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.2, 0.16, 0.12, 10),
    mats.blackBasaltMat,
    lingamPlacements.length,
  );
  const miniLingamInst = new THREE.InstancedMesh(
    new THREE.CapsuleGeometry(0.08, 0.18, 6, 10),
    mats.blackBasaltMat,
    lingamPlacements.length,
  );
  const miniDiyoInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.09, 0.05, 0.06, 8),
    mats.polishedBrassMat,
    lingamPlacements.length,
  );
  const miniFlameInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 6, 6),
    mats.warmLampMat,
    lingamPlacements.length,
  );
  miniPedInst.userData.nonCollidable = true;
  miniYoniInst.userData.nonCollidable = true;
  miniLingamInst.userData.nonCollidable = true;
  miniDiyoInst.userData.nonCollidable = true;
  miniFlameInst.userData.nonCollidable = true;

  lingamPlacements.forEach((lp, idx) => {
    dummy.rotation.set(0, lp.angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(lp.localX, c.upperTerraceY + 0.19, lp.localZ);
    dummy.updateMatrix();
    miniPedInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.localX, c.upperTerraceY + 0.44, lp.localZ);
    dummy.updateMatrix();
    miniYoniInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.localX, c.upperTerraceY + 0.58, lp.localZ);
    dummy.updateMatrix();
    miniLingamInst.setMatrixAt(idx, dummy.matrix);

    const inwardX = lp.localX - Math.sin(lp.angle) * 0.34;
    const inwardZ = lp.localZ - Math.cos(lp.angle) * 0.34;
    dummy.position.set(inwardX, c.upperTerraceY + 0.03, inwardZ);
    dummy.updateMatrix();
    miniDiyoInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(inwardX, c.upperTerraceY + 0.09, inwardZ);
    dummy.updateMatrix();
    miniFlameInst.setMatrixAt(idx, dummy.matrix);
  });
  miniPedInst.computeBoundingSphere();
  miniYoniInst.computeBoundingSphere();
  miniLingamInst.computeBoundingSphere();
  miniDiyoInst.computeBoundingSphere();
  miniFlameInst.computeBoundingSphere();
  stairsAndTerrace.add(
    miniPedInst,
    miniYoniInst,
    miniLingamInst,
    miniDiyoInst,
    miniFlameInst,
  );
  group.add(stairsAndTerrace);

  // =========================================================================
  // 8. WHITE RIBBED HEMISPHERICAL DOME (20m DIAMETER) & COLOSSAL SHIVA STATUE
  // =========================================================================
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0, c.upperTerraceY, c.rotundaCenterLocalZ);

  // Dome base drum + hemispherical ribbed dome shell
  const domeDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(c.domeRadius, c.domeRadius + 0.15, 1.35, 36),
    mats.whitePlasterMat,
  );
  domeDrum.position.y = 0.675;
  domeDrum.castShadow = true;
  domeDrum.receiveShadow = true;

  const domeHemisphere = new THREE.Mesh(
    new THREE.SphereGeometry(c.domeRadius, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.48),
    mats.ribbedDomeMat,
  );
  domeHemisphere.position.y = 1.25;
  domeHemisphere.scale.set(1.0, 0.82, 1.0);
  domeHemisphere.castShadow = true;
  domeHemisphere.receiveShadow = true;
  cameraOccluders.push(domeHemisphere);
  domeGroup.add(domeDrum, domeHemisphere);

  // Radial Recessed Skylight Windows around the upper dome (glowing warm amber at night)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const skGroup = new THREE.Group();
    const skR = c.domeRadius * 0.72;
    skGroup.position.set(Math.sin(a) * skR, 6.85, Math.cos(a) * skR);
    skGroup.rotation.y = a;
    skGroup.rotation.x = -0.68;
    const skFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.15, 0.36), mats.whitePlasterMat);
    const skPane = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.84), mats.skylightGlassMat);
    skPane.position.z = 0.19;
    skGroup.add(skFrame, skPane);
    domeGroup.add(skGroup);
  }

  // Small Golden Ganesh Statue seated on the front-right dome terrace ledge (matches photo!)
  const domeGanesh = new THREE.Group();
  domeGanesh.position.set(6.2, 0.0, 7.6);
  domeGanesh.rotation.y = 0.45;
  const dgPed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.3), mats.whitePlasterMat);
  dgPed.position.y = 0.45;
  const dgBody = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mats.goldMat);
  dgBody.position.y = 1.28;
  const dgHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), mats.goldMat);
  dgHead.position.y = 1.82;
  const dgCrown = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 8), mats.goldMat);
  dgCrown.position.y = 2.18;
  domeGanesh.add(dgPed, dgBody, dgHead, dgCrown);
  domeGroup.add(domeGanesh);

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
