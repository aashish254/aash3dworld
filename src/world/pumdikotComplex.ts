import * as THREE from 'three';
import { LandmarkBuildResult } from './proceduralModels';
import { ProceduralTextureSet } from './proceduralTextures';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { applyRealisticWaterShader, REFLECTIVE_WATER_ENV_UNIFORMS } from './waterShader';
import { PUMDIKOT_COMPLEX } from './pumdikotData';
import { PumdikotPbrMaterials, getPumdikotGateFenceMaterials, getPumdikotMaterials } from './pumdikotTextures';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { createSculptedLotusPetalGeo } from './pashupatinathWestGate';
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

  // 1. Stepped bronze ceiling rosette canopy + 8 rivets + forged clevis bracket & cross-pin
  const mountFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.092, 0.026, 20),
    mats.agedBronzeMat,
  );
  mountFlange.position.y = -0.013;
  const mountInnerCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.058, 0.020, 16),
    mats.burnishedGoldMat,
  );
  mountInnerCollar.position.y = -0.032;
  bellRoot.add(mountFlange, mountInnerCollar);

  const rivetGeo = new THREE.SphereGeometry(0.007, 6, 5);
  for (let rv = 0; rv < 8; rv++) {
    const ra = (rv / 8) * Math.PI * 2;
    const rivet = new THREE.Mesh(rivetGeo, mats.burnishedGoldMat);
    rivet.position.set(Math.sin(ra) * 0.072, -0.026, Math.cos(ra) * 0.072);
    bellRoot.add(rivet);
  }

  const clevisYoke = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.009, 8, 16, Math.PI),
    mats.wroughtIronMat,
  );
  clevisYoke.rotation.z = Math.PI;
  clevisYoke.position.y = -0.042;
  const clevisPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.074, 8),
    mats.burnishedGoldMat,
  );
  clevisPin.rotation.z = Math.PI * 0.5;
  clevisPin.position.y = -0.046;
  bellRoot.add(clevisYoke, clevisPin);

  // 5 elongated alternating 90° forged oval suspension chain links
  const linkGeo = new THREE.TorusGeometry(0.028, 0.0085, 8, 18);
  linkGeo.scale(0.78, 1.28, 1.0);
  for (let l = 0; l < 5; l++) {
    const link = new THREE.Mesh(
      linkGeo,
      l % 2 === 0 ? mats.wroughtIronMat : mats.agedBronzeMat,
    );
    link.position.y = -0.074 - l * 0.044;
    link.rotation.y = (l % 2) * (Math.PI * 0.5);
    bellRoot.add(link);
  }

  const swingPivot = new THREE.Group();
  swingPivot.position.y = -0.295;
  swingPivot.userData.noMerge = true;

  // 2. Seamless 48-seg welded Lathe bell body (ONLY LatheGeometry in bellRoot so tests verify its normals)
  const bellPts = [
    new THREE.Vector2(0.001, -0.095),
    new THREE.Vector2(0.118, -0.155),
    new THREE.Vector2(0.172, -0.320),
    new THREE.Vector2(0.215, -0.425),
    new THREE.Vector2(0.256, -0.495),
    new THREE.Vector2(0.268, -0.528),
    new THREE.Vector2(0.280, -0.542),
    new THREE.Vector2(0.304, -0.544),
    new THREE.Vector2(0.322, -0.526),
    new THREE.Vector2(0.314, -0.502),
    new THREE.Vector2(0.296, -0.490),
    new THREE.Vector2(0.302, -0.474),
    new THREE.Vector2(0.268, -0.440),
    new THREE.Vector2(0.232, -0.355),
    new THREE.Vector2(0.194, -0.240),
    new THREE.Vector2(0.168, -0.165),
    new THREE.Vector2(0.156, -0.135),
    new THREE.Vector2(0.118, -0.072),
    new THREE.Vector2(0.072, -0.024),
    new THREE.Vector2(0.036, -0.004),
    new THREE.Vector2(0.001, 0.0),
  ];
  const bellGeo = new THREE.LatheGeometry(bellPts, 48);
  weldLatheSeamNormals(bellGeo, 48);
  const bellBody = new THREE.Mesh(bellGeo, mats.polishedBrassMat);
  bellBody.castShadow = true;

  // Dark acoustic interior dome liner for deep contrast when looking upward into the bell
  const cavityLiner = new THREE.Mesh(
    new THREE.SphereGeometry(0.116, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.wroughtIronMat,
  );
  cavityLiner.scale.set(1.0, 0.55, 1.0);
  cavityLiner.position.y = -0.155;

  // 3. Sculpted Nepalese double-scroll crown shackle & lotus boss collar
  const crownCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.062, 0.022, 20),
    mats.burnishedGoldMat,
  );
  crownCollar.position.y = -0.004;
  const shackleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.040, 0.011, 10, 22),
    mats.burnishedGoldMat,
  );
  shackleRing.position.y = 0.020;
  swingPivot.add(bellBody, cavityLiner, crownCollar, shackleRing);

  for (const sx of [-1, 1]) {
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.056, -0.016, 0),
      new THREE.Vector3(sx * 0.068, 0.020, 0),
      new THREE.Vector3(sx * 0.036, 0.046, 0),
      new THREE.Vector3(sx * 0.012, 0.032, 0),
    ]);
    const scroll = new THREE.Mesh(
      new THREE.TubeGeometry(scrollCurve, 12, 0.009, 8, false),
      mats.agedBronzeMat,
    );
    swingPivot.add(scroll);
  }

  // 4. 12 Sculpted gold shoulder lotus petals + twin astragal moldings & 24 beaded pearls
  const petalGeo = createSculptedLotusPetalGeo(0.044, 0.078, 0.010);
  for (let p = 0; p < 12; p++) {
    const pa = (p / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, mats.burnishedGoldMat);
    petal.position.set(Math.sin(pa) * 0.088, -0.042, Math.cos(pa) * 0.088);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = pa;
    petal.rotation.x = 2.28;
    swingPivot.add(petal);
  }

  for (const [ry, rr, tr, mat] of [
    [-0.140, 0.158, 0.008, mats.agedBronzeMat],
    [-0.162, 0.169, 0.010, mats.burnishedGoldMat],
    [-0.242, 0.195, 0.008, mats.burnishedGoldMat],
    [-0.356, 0.233, 0.008, mats.burnishedGoldMat],
    [-0.442, 0.270, 0.011, mats.agedBronzeMat],
    [-0.474, 0.303, 0.013, mats.burnishedGoldMat],
    [-0.500, 0.312, 0.009, mats.agedBronzeMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(rr, tr, 10, 48), mat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    swingPivot.add(band);
  }

  const pearlGeo = new THREE.SphereGeometry(0.0072, 7, 5);
  for (let b = 0; b < 24; b++) {
    const ba = (b / 24) * Math.PI * 2;
    const shoulderPearl = new THREE.Mesh(pearlGeo, mats.burnishedGoldMat);
    shoulderPearl.position.set(Math.sin(ba) * 0.165, -0.151, Math.cos(ba) * 0.165);
    swingPivot.add(shoulderPearl);
  }

  // 5. 12 Vertical bronze relief ribs + 8 diamond lotus waist bosses
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.172, 0.171),
    new THREE.Vector3(0, -0.255, 0.199),
    new THREE.Vector3(0, -0.355, 0.233),
    new THREE.Vector3(0, -0.432, 0.266),
  ]);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 12, 0.0055, 6, false);
  for (let r = 0; r < 12; r++) {
    const rib = new THREE.Mesh(ribGeo, mats.agedBronzeMat);
    rib.rotation.y = (r / 12) * Math.PI * 2;
    swingPivot.add(rib);
  }

  const bossGeo = new THREE.OctahedronGeometry(0.022, 0);
  bossGeo.scale(0.85, 1.25, 0.38);
  for (let m = 0; m < 8; m++) {
    const ma = ((m + 0.5) / 8) * Math.PI * 2;
    const boss = new THREE.Mesh(bossGeo, mats.burnishedGoldMat);
    boss.position.set(Math.sin(ma) * 0.214, -0.298, Math.cos(ma) * 0.214);
    boss.rotation.order = 'YXZ';
    boss.rotation.y = ma;
    boss.rotation.x = -0.34;
    swingPivot.add(boss);
  }

  // 6. Articulated multi-tier bronze/gold clapper with ribbed mace & Pipal-leaf finial
  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.15;

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.015, 0.30, 12),
    mats.wroughtIronMat,
  );
  rod.position.y = -0.15;
  const rodSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.026, 0.048, 14),
    mats.agedBronzeMat,
  );
  rodSleeve.position.y = -0.285;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 14), mats.burnishedGoldMat);
  ball.scale.set(1.0, 1.15, 1.0);
  ball.position.y = -0.375;
  const strikerBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.056, 0.008, 8, 24),
    mats.agedBronzeMat,
  );
  strikerBand.rotation.x = Math.PI * 0.5;
  strikerBand.position.y = -0.375;
  const lowerStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.010, 0.007, 0.068, 10),
    mats.wroughtIronMat,
  );
  lowerStem.position.y = -0.455;
  const pipalDrop = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.064, 14), mats.burnishedGoldMat);
  pipalDrop.rotation.x = Math.PI;
  pipalDrop.position.y = -0.515;
  const pipalTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), mats.burnishedGoldMat);
  pipalTip.position.y = -0.486;

  clapperPivot.add(rod, rodSleeve, ball, strikerBand, lowerStem, pipalDrop, pipalTip);
  swingPivot.add(clapperPivot);
  bellRoot.add(swingPivot);

  bellRoot.userData.bellSwingPivot = swingPivot;
  bellRoot.userData.bellClapperPivot = clapperPivot;
  bellRoot.userData.noMerge = true;
  bellRoot.traverse((o) => {
    o.userData.nonCollidable = true;
  });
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
      createUvScaledBox(w, 0.96, d, 1.2, 0.3),
      heritageMats.blackBasaltMat,
    );
    sub.position.set((x0 + x1) * 0.5, -0.26, (z0 + z1) * 0.5);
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

  // Calm crystal-clear turquoise Shivakunda water + flush floating marigold blossoms
  const pondWaterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    envMapIntensity: 0.12,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
  });
  applyRealisticWaterShader(pondWaterMat, REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime, {
    mode: 'pond',
    maxRadius: c.pondWaterHalf,
    flowSpeed: 0.72,
    shallowTint: 0x26d8ef,
    deepTint: 0x065d98,
    causticScale: 1.15,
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
