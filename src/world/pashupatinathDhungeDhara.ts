import * as THREE from 'three';
import {
  SACRED_FLAME_UNIFORM_TIME,
  createAnimatedWaterStreamMaterial,
  createRealisticDiyoFireRig,
} from './janakiMandirCraft';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import { applyRealisticWaterShader } from './waterShader';

export interface DhungeDharaBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  update: (elapsed: number) => void;
}

/**
 * Builds an authentic, richly detailed traditional Nepali Dhunge Dhara (Hiti):
 * - Multi-stepped recessed granite & dark basalt sunken water basin with carved coping & front descent steps
 * - Wet stone floor bed with submerged river pebbles & offered brass coins
 * - Animated GLSL rippling clear basin water surface
 * - Traditional Dachi Appa brick & carved Sal-wood shrine niche wall topped with a sloped Jhingati tile roof & golden Gajur
 * - Sculpted gilded-bronze Makara (crocodile-elephant) waterspout with open trough jaws, ivory tusks, curled proboscis & flared ears
 * - Dual-layer parabolic animated GLSL water jet + expanding concentric splash ripples & airborne spray droplets
 * - Flanking niche Diyo oil lamps + lathe-turned hammered copper/brass Gagri water pitchers & marigold Puja Thali
 */
export function buildDetailedDhungeDhara(mats: PashupatinathPbrMaterials): DhungeDharaBuild {
  const dhara = new THREE.Group();
  dhara.name = 'PashupatiDhungeDhara';
  const beaconLights: THREE.PointLight[] = [];

  const flagstoneMat = mats.graniteFlagstoneMat;
  const reliefStoneMat = mats.deepstambhaCarvedStoneMat;
  const sandstoneMat = mats.sandstoneCopingMat;
  const darkBasaltMat = mats.blackBasaltMat;
  const carvedStoneMat = mats.gateCapitalStoneMat;
  const brickMat = mats.dachiAppaBrickMat;
  const woodMat = mats.carvedSalWoodMat;
  const latticeMat = mats.salLatticeMat;
  const tileMat = mats.jhingatiTileMat;
  const goldMat = mats.gildedTrimMat;
  const brightGoldMat = mats.toranaGildedMat;
  const bronzeMat = mats.agedBronzeMat;
  const copperMat = mats.gildedCopperRoofMat;
  const ivoryMat = mats.gateIvoryMat;

  // =========================================================================
  // 1. MULTI-TIERED SUNKEN STONE HITI BASIN & CARVED COPING WALLS (5.6m x 5.6m)
  // =========================================================================
  // Outer carved granite flagstone apron slab (5.6m x 5.6m x 0.14m) with molded basalt skirt
  const outerApron = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.10, 5.6), flagstoneMat);
  outerApron.position.y = 0.05;
  outerApron.receiveShadow = true;
  outerApron.castShadow = true;
  const apronSkirt = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.06, 5.36), carvedStoneMat);
  apronSkirt.position.y = 0.13;
  apronSkirt.receiveShadow = true;
  dhara.add(outerApron, apronSkirt);

  // Dark wet sunken basin floor bed inside the raised stone walls (3.9m x 3.9m)
  const wetStoneFloorMat = new THREE.MeshStandardMaterial({
    color: 0x182124,
    roughness: 0.22,
    metalness: 0.10,
  });
  const basinFloor = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 3.9), wetStoneFloorMat);
  basinFloor.position.set(0, 0.145, 0.15);
  basinFloor.receiveShadow = true;
  dhara.add(basinFloor);

  // Submerged smooth river stones & glinting brass offering coins on the wet basin floor
  const pebbleGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const pebbleOffsets: Array<[number, number, number, number]> = [
    [-0.95, 0.18, -0.82, 1.15],
    [-0.45, 0.18, -0.52, 0.85],
    [0.32, 0.18, -0.70, 1.05],
    [0.88, 0.18, -0.45, 1.25],
    [-1.18, 0.18, 0.35, 0.92],
    [0.52, 0.18, 0.62, 1.10],
    [-0.22, 0.18, 0.95, 0.96],
    [1.15, 0.18, 0.25, 0.88],
    [0.08, 0.18, -0.30, 0.78],
  ];
  for (const [px, py, pz, ps] of pebbleOffsets) {
    const peb = new THREE.Mesh(pebbleGeo, darkBasaltMat);
    peb.scale.set(ps * 1.25, ps * 0.45, ps * 0.95);
    peb.position.set(px, py, pz);
    dhara.add(peb);
  }
  const coinGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.008, 10);
  for (const [cx, cz] of [
    [-0.18, -0.44],
    [0.14, -0.50],
    [0.04, -0.35],
    [-0.32, -0.62],
    [0.26, -0.66],
  ]) {
    const coin = new THREE.Mesh(coinGeo, brightGoldMat);
    coin.position.set(cx, 0.19, cz);
    dhara.add(coin);
  }

  // Carved 4-sided raised Dachi Appa brick & relief-stone basin walls enclosing the sunken water pool
  // Inner pool span: X in [-1.85..+1.85], Z in [-1.70..+2.00]
  const wallH = 0.38;
  const wallBaseY = 0.16 + wallH * 0.5;
  const curbSpecs: Array<{ w: number; d: number; x: number; z: number }> = [
    { w: 5.14, d: 0.72, x: 0, z: 2.34 }, // Front (+Z) wide ledge
    { w: 5.14, d: 0.85, x: 0, z: -2.18 }, // Rear (-Z) shrine base terrace
    { w: 0.78, d: 3.85, x: -2.21, z: 0.15 }, // Left (-X) curb
    { w: 0.78, d: 3.85, x: 2.21, z: 0.15 }, // Right (+X) curb
  ];
  for (const spec of curbSpecs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(spec.w, wallH, spec.d), brickMat);
    wall.position.set(spec.x, wallBaseY, spec.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    dhara.add(wall);
  }

  // Sculpted carved-stone corner piers & intermediate pilasters breaking up the outer brick curb walls
  for (const [px, pz] of [
    [-2.42, 2.52],
    [2.42, 2.52],
    [-2.42, -2.42],
    [2.42, -2.42],
    [-1.25, 2.58],
    [1.25, 2.58],
    [-2.48, 0.15],
    [2.48, 0.15],
  ] as Array<[number, number]>) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH + 0.02, 0.32), reliefStoneMat);
    pil.position.set(px, wallBaseY, pz);
    pil.castShadow = true;
    pil.receiveShadow = true;
    dhara.add(pil);
  }

  // Carved stone ashlar inner basin liner & dark wet waterline collar inside the pool
  const innerLinerSpecs: Array<{ w: number; d: number; x: number; z: number }> = [
    { w: 3.74, d: 0.08, x: 0, z: 1.97 },
    { w: 3.74, d: 0.08, x: 0, z: -1.73 },
    { w: 0.08, d: 3.74, x: -1.83, z: 0.12 },
    { w: 0.08, d: 3.74, x: 1.83, z: 0.12 },
  ];
  for (const spec of innerLinerSpecs) {
    const liner = new THREE.Mesh(new THREE.BoxGeometry(spec.w, wallH - 0.04, spec.d), reliefStoneMat);
    liner.position.set(spec.x, wallBaseY, spec.z);
    liner.receiveShadow = true;
    dhara.add(liner);
  }

  // Molded carved-stone coping lip framing the basin top & pool rim
  const lipH = 0.08;
  const lipY = 0.16 + wallH + lipH * 0.5;
  const lipSpecs: Array<{ w: number; d: number; x: number; z: number }> = [
    { w: 5.36, d: 0.82, x: 0, z: 2.34 },
    { w: 5.36, d: 0.94, x: 0, z: -2.18 },
    { w: 0.86, d: 3.74, x: -2.21, z: 0.15 },
    { w: 0.86, d: 3.74, x: 2.21, z: 0.15 },
  ];
  for (const spec of lipSpecs) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(spec.w, lipH, spec.d), reliefStoneMat);
    lip.position.set(spec.x, lipY, spec.z);
    lip.castShadow = true;
    lip.receiveShadow = true;
    dhara.add(lip);
  }

  // Two-stepped carved granite ceremonial entrance + interior bathing descent steps on +Z Front Side
  const frontStepLower = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.11, 0.36), sandstoneMat);
  frontStepLower.position.set(0, 0.055, 2.74);
  frontStepLower.receiveShadow = true;
  const frontStepUpper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 0.24), reliefStoneMat);
  frontStepUpper.position.set(0, 0.17, 2.66);
  frontStepUpper.receiveShadow = true;
  for (const sx of [-1.42, 1.42]) {
    const cheekBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.32), carvedStoneMat);
    cheekBlock.position.set(sx, 0.12, 2.72);
    cheekBlock.castShadow = true;
    dhara.add(cheekBlock);
  }
  const innerPoolStep1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.38), sandstoneMat);
  innerPoolStep1.position.set(0, 0.36, 1.82);
  innerPoolStep1.receiveShadow = true;
  const innerPoolStep2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.36), darkBasaltMat);
  innerPoolStep2.position.set(0, 0.24, 1.50);
  innerPoolStep2.receiveShadow = true;
  dhara.add(frontStepLower, frontStepUpper, innerPoolStep1, innerPoolStep2);

  // Carved Stone Jalahari Spillway Gutter flush on front-left inner rim (cheeks + wet trough, zero z-fighting)
  for (const cx of [-0.14, 0.14]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.80), carvedStoneMat);
    cheek.position.set(-1.35 + cx, lipY + 0.04, 2.34);
    dhara.add(cheek);
  }
  const drainBed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.81), wetStoneFloorMat);
  drainBed.position.set(-1.35, lipY + 0.042, 2.34);
  dhara.add(drainBed);

  // 4 Sculpted Stone Corner Lotus Bollards anchoring the basin corners
  const bollardProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.16, 0.15),
    new THREE.Vector2(0.18, 0.26),
    new THREE.Vector2(0.12, 0.36),
    new THREE.Vector2(0.15, 0.42),
    new THREE.Vector2(0.08, 0.50),
    new THREE.Vector2(0.0, 0.55),
  ];
  const bollardGeo = new THREE.LatheGeometry(bollardProfile, 14);
  bollardGeo.computeVertexNormals();
  for (const [bx, bz] of [
    [-2.35, -2.35],
    [2.35, -2.35],
    [-2.35, 2.35],
    [2.35, 2.35],
  ] as Array<[number, number]>) {
    const bol = new THREE.Mesh(bollardGeo, carvedStoneMat);
    bol.position.set(bx, 0.62, bz);
    bol.castShadow = true;
    dhara.add(bol);
  }

  // Animated Realistic GLSL Rippling Clear Pool Water Surface (y = 0.32m)
  const basinPoolMat = new THREE.MeshStandardMaterial({
    color: 0x165e66,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.80,
  });
  applyRealisticWaterShader(basinPoolMat, SACRED_FLAME_UNIFORM_TIME, {
    mode: 'pond',
    clearBasin: true,
    deepTint: 0x0a3940,
    shallowTint: 0x22797e,
    flowSpeed: 0.95,
    maxRadius: 2.2,
  });
  const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(3.82, 3.82, 24, 24), basinPoolMat);
  basinWater.rotation.x = -Math.PI * 0.5;
  basinWater.position.set(0, 0.33, 0.14);
  basinWater.userData.noMerge = true;
  basinWater.userData.nonCollidable = true;
  dhara.add(basinWater);

  // =========================================================================
  // 2. CARVED BRICK, STONE & TIMBER SHRINE NICHE WALL + JHINGATI PAGODA ROOF
  // =========================================================================
  const shrineWallZ = -2.18;
  const shrineBaseY = 0.62;

  // Stepped dark basalt shrine sill
  const shrinePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.18, 1.06), darkBasaltMat);
  shrinePlinth.position.set(0, shrineBaseY + 0.09, shrineWallZ);
  shrinePlinth.castShadow = true;
  dhara.add(shrinePlinth);

  // Main Dachi Appa brick backdrop wall (2.48m wide x 1.56m tall)
  const brickCore = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.56, 0.78), brickMat);
  brickCore.position.set(0, shrineBaseY + 0.96, shrineWallZ);
  brickCore.castShadow = true;
  brickCore.receiveShadow = true;
  dhara.add(brickCore);

  // Recessed central stone arch niche (Deva-Kotha) housing the Makara & relief
  const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.24, 0.18), carvedStoneMat);
  nicheFrame.position.set(0, shrineBaseY + 0.76, shrineWallZ + 0.36);
  const nicheInner = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.02, 0.14), darkBasaltMat);
  nicheInner.position.set(0, shrineBaseY + 0.72, shrineWallZ + 0.40);
  // Decorative arched stone Torana hood framing top of niche
  const nicheArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.065, 8, 18, Math.PI),
    goldMat,
  );
  nicheArch.position.set(0, shrineBaseY + 1.06, shrineWallZ + 0.47);
  const archApex = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), brightGoldMat);
  archApex.position.set(0, shrineBaseY + 1.58, shrineWallZ + 0.47);
  dhara.add(nicheFrame, nicheInner, nicheArch, archApex);

  // Sculpted flanking carved basalt pilasters with stepped lotus capitals & Sal-wood lattice bays
  for (const sx of [-1, 1] as const) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.48, 0.88), carvedStoneMat);
    pilaster.position.set(sx * 1.12, shrineBaseY + 0.92, shrineWallZ);
    pilaster.castShadow = true;
    const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.96), darkBasaltMat);
    pilCap.position.set(sx * 1.12, shrineBaseY + 1.66, shrineWallZ);
    const sideLattice = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.08), latticeMat);
    sideLattice.position.set(sx * 0.80, shrineBaseY + 0.92, shrineWallZ + 0.38);
    // Small stone lamp bracket shelf below each side lattice
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.08, 0.22), carvedStoneMat);
    shelf.position.set(sx * 0.80, shrineBaseY + 0.46, shrineWallZ + 0.46);
    dhara.add(pilaster, pilCap, sideLattice, shelf);

    // Warm glowing Diyo oil lamp on each flanking stone shelf
    const nicheFlame = createRealisticDiyoFireRig({
      includeGheeBowlRadius: 0.052,
      includeWick: true,
      flameRadius: 0.020,
      flameHeight: 0.095,
      haloScale: 0.40,
      wickLeanZ: 0.04,
    });
    nicheFlame.position.set(sx * 0.80, shrineBaseY + 0.505, shrineWallZ + 0.49);
    dhara.add(nicheFlame);
  }

  // Carved Sal-wood cornice beam + angled Tundal roof struts
  const timberBeam = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.16, 0.96), woodMat);
  timberBeam.position.set(0, shrineBaseY + 1.76, shrineWallZ);
  dhara.add(timberBeam);
  for (const tx of [-0.95, -0.35, 0.35, 0.95]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.10), woodMat);
    strut.position.set(tx, shrineBaseY + 1.68, shrineWallZ + 0.48);
    strut.rotation.x = 0.58;
    dhara.add(strut);
  }

  // Traditional Sloped Jhingati Clay-Tile Pagoda Roof capping the shrine wall + Golden Gajur finial
  const roofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 0.84, 4);
  roofGeo.rotateY(Math.PI * 0.25);
  const shrineRoof = new THREE.Mesh(roofGeo, tileMat);
  shrineRoof.scale.set(3.15, 1.0, 1.36);
  shrineRoof.position.set(0, shrineBaseY + 2.24, shrineWallZ);
  shrineRoof.castShadow = true;

  const roofEaveFascia = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.07, 1.34), woodMat);
  roofEaveFascia.position.set(0, shrineBaseY + 1.84, shrineWallZ);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), goldMat);
  roofCap.position.set(0, shrineBaseY + 2.62, shrineWallZ);
  const gajurBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.12, 12), bronzeMat);
  gajurBase.position.set(0, shrineBaseY + 2.71, shrineWallZ);
  const gajurSpire = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.36, 12), brightGoldMat);
  gajurSpire.position.set(0, shrineBaseY + 2.94, shrineWallZ);
  dhara.add(shrineRoof, roofEaveFascia, roofCap, gajurBase, gajurSpire);

  // Gilded brass lotus corner tips at the 4 upturned eaves of the Jhingati roof
  for (const cx of [-1.52, 1.52]) {
    for (const cz of [shrineWallZ - 0.64, shrineWallZ + 0.64]) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), brightGoldMat);
      tip.position.set(cx, shrineBaseY + 1.90, cz);
      dhara.add(tip);
    }
  }

  // Subtle warm Shrine Niche PointLight pooled cleanly by WorldEngine
  const shrineLight = new THREE.PointLight(0xffb454, 1.4, 8, 1.6);
  shrineLight.position.set(0, shrineBaseY + 0.95, shrineWallZ + 0.75);
  shrineLight.userData.warmFlicker = true;
  shrineLight.userData.flickerAmp = 0.06;
  shrineLight.userData.intensityScale = 1.1;
  dhara.add(shrineLight);
  beaconLights.push(shrineLight);

  // =========================================================================
  // 3. SCULPTED GILDED-BRONZE MAKARA WATERSPOUT (SUVARNA-DHARA)
  // =========================================================================
  const makaraGroup = new THREE.Group();
  makaraGroup.position.set(0, shrineBaseY + 0.52, shrineWallZ + 0.44);

  // Carved stone lotus escutcheon collar emerging from the shrine niche
  const wallEscutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 16), carvedStoneMat);
  wallEscutcheon.rotation.x = Math.PI * 0.5;
  wallEscutcheon.position.set(0, 0, 0.02);
  const bronzeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 18), bronzeMat);
  bronzeCollar.position.set(0, 0, 0.07);
  makaraGroup.add(wallEscutcheon, bronzeCollar);

  // Fluted bronze conduit barrel with gilded lotus ring bands projecting forward (+Z)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.15, 0.42, 14), bronzeMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, -0.01, 0.24);
  barrel.castShadow = true;
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.022, 8, 16), goldMat);
  midRing.position.set(0, -0.01, 0.30);
  makaraGroup.add(barrel, midRing);

  // Sculpted Makara Cranium, Brow Ridges, Eyes & Flared Ear-Fins
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), brightGoldMat);
  cranium.scale.set(0.95, 0.88, 1.25);
  cranium.position.set(0, 0.02, 0.50);
  cranium.castShadow = true;
  makaraGroup.add(cranium);

  for (const sx of [-1, 1] as const) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.14), goldMat);
    brow.position.set(sx * 0.105, 0.095, 0.52);
    brow.rotation.z = -sx * 0.32;
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), darkBasaltMat);
    eyeSocket.position.set(sx * 0.115, 0.06, 0.53);
    const eyeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), brightGoldMat);
    eyeOrb.position.set(sx * 0.128, 0.06, 0.535);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), darkBasaltMat);
    pupil.position.set(sx * 0.138, 0.06, 0.54);

    // Flared aquatic Makara ear-fins & cheek scrolls
    const earFin = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 5), goldMat);
    earFin.position.set(sx * 0.15, 0.07, 0.41);
    earFin.rotation.z = -sx * 0.92;
    earFin.rotation.x = -0.35;
    const cheekScroll = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.016, 6, 12), bronzeMat);
    cheekScroll.rotation.y = Math.PI * 0.5;
    cheekScroll.position.set(sx * 0.14, -0.02, 0.44);
    makaraGroup.add(brow, eyeSocket, eyeOrb, pupil, earFin, cheekScroll);

    // Curved upper & lower ivory fangs inside gaping Makara jaws
    const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.065, 6), ivoryMat);
    upperFang.position.set(sx * 0.088, 0.02, 0.72);
    upperFang.rotation.x = Math.PI - 0.18;
    const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.055, 6), ivoryMat);
    lowerFang.position.set(sx * 0.082, -0.068, 0.70);
    lowerFang.rotation.x = 0.16;
    makaraGroup.add(upperFang, lowerFang);
  }

  // Gaping Upper Snout + Open U-Trough Lower Jaw Channel (water pours cleanly out of mouth!)
  const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.09, 0.28), brightGoldMat);
  upperSnout.position.set(0, 0.065, 0.68);
  upperSnout.rotation.x = -0.14;
  upperSnout.castShadow = true;

  const jawFloor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.045, 0.34), bronzeMat);
  jawFloor.position.set(0, -0.105, 0.67);
  jawFloor.rotation.x = 0.18;
  jawFloor.castShadow = true;
  for (const sx of [-1, 1] as const) {
    const jawWall = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.34), goldMat);
    jawWall.position.set(sx * 0.095, -0.075, 0.67);
    jawWall.rotation.x = 0.18;
    makaraGroup.add(jawWall);
  }
  makaraGroup.add(upperSnout, jawFloor);

  // Iconic Upward-Curled Elephant-Trunk Proboscis Spiral crowning Makara Snout
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.10, 0.78),
    new THREE.Vector3(0, 0.21, 0.85),
    new THREE.Vector3(0, 0.31, 0.80),
    new THREE.Vector3(0, 0.33, 0.70),
    new THREE.Vector3(0, 0.25, 0.68),
  ]);
  const trunkTube = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.032, 10, false), brightGoldMat);
  const trunkTip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), goldMat);
  trunkTip.position.set(0, 0.25, 0.68);
  makaraGroup.add(trunkTube, trunkTip);

  // Miniature Bhagiratha / Water-Spirit Relief Seated Under the Makara Spout Chin
  const bhagirathPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 10), carvedStoneMat);
  bhagirathPedestal.position.set(0, -0.45, 0.24);
  const bhagirathBody = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.22, 10), bronzeMat);
  bhagirathBody.position.set(0, -0.29, 0.24);
  const bhagirathHead = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), bronzeMat);
  bhagirathHead.position.set(0, -0.14, 0.24);
  makaraGroup.add(bhagirathPedestal, bhagirathBody, bhagirathHead);

  dhara.add(makaraGroup);

  // =========================================================================
  // 4. ANIMATED PARABOLIC GLSL WATER JET, SPLASH RIPPLES & DROPLET MIST
  // =========================================================================
  const streamOuterMat = createAnimatedWaterStreamMaterial(SACRED_FLAME_UNIFORM_TIME, {
    speed: 4.1,
    opacity: 0.80,
    tint: 0x8be7f5,
  });
  const streamCoreMat = createAnimatedWaterStreamMaterial(SACRED_FLAME_UNIFORM_TIME, {
    speed: 5.8,
    opacity: 0.92,
    tint: 0xecfeff,
  });

  // Water exits Makara jaw trough (world-relative: y=1.02, z=-0.92) down into basin surface (y=0.32, z=-0.46)
  const waterArc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.05, -0.96),
    new THREE.Vector3(0, 0.96, -0.76),
    new THREE.Vector3(0, 0.72, -0.58),
    new THREE.Vector3(0, 0.31, -0.46),
  ]);
  const streamOuter = new THREE.Mesh(new THREE.TubeGeometry(waterArc, 18, 0.044, 10, false), streamOuterMat);
  streamOuter.renderOrder = 4;
  streamOuter.userData.noMerge = true;
  streamOuter.userData.nonCollidable = true;

  const streamCore = new THREE.Mesh(new THREE.TubeGeometry(waterArc, 18, 0.022, 8, false), streamCoreMat);
  streamCore.renderOrder = 5;
  streamCore.userData.noMerge = true;
  streamCore.userData.nonCollidable = true;
  dhara.add(streamOuter, streamCore);

  // Frothy white-aqua impact foam crown + 3 expanding concentric splash ripples at z=-0.46, y=0.335
  const impactX = 0;
  const impactY = 0.338;
  const impactZ = -0.46;

  const splashFoamMat = new THREE.MeshBasicMaterial({
    color: 0xe6fcff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const splashCrown = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 18), splashFoamMat);
  splashCrown.rotation.x = Math.PI * 0.5;
  splashCrown.position.set(impactX, impactY + 0.01, impactZ);
  splashCrown.userData.noMerge = true;
  splashCrown.userData.nonCollidable = true;
  dhara.add(splashCrown);

  const rippleGeo = new THREE.RingGeometry(0.055, 0.088, 24);
  rippleGeo.rotateX(-Math.PI * 0.5);
  const animatedRipples: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
  }> = [];
  for (let r = 0; r < 3; r++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xdafaff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const rMesh = new THREE.Mesh(rippleGeo, rMat);
    rMesh.position.set(impactX, impactY + 0.004, impactZ);
    rMesh.userData.noMerge = true;
    rMesh.userData.nonCollidable = true;
    dhara.add(rMesh);
    animatedRipples.push({ mesh: rMesh, mat: rMat, phase: r / 3 });
  }

  // 8 bouncing clear water droplets radiating from the jet splash zone
  const dropGeo = new THREE.SphereGeometry(0.018, 6, 6);
  const animatedDroplets: Array<{
    mesh: THREE.Mesh;
    angle: number;
    phase: number;
    speed: number;
    reach: number;
  }> = [];
  for (let d = 0; d < 8; d++) {
    const drop = new THREE.Mesh(dropGeo, splashFoamMat);
    drop.position.set(impactX, impactY, impactZ);
    drop.userData.noMerge = true;
    drop.userData.nonCollidable = true;
    dhara.add(drop);
    animatedDroplets.push({
      mesh: drop,
      angle: (d / 8) * Math.PI * 2 + 0.35,
      phase: (d * 0.37) % 1,
      speed: 1.55 + (d % 3) * 0.35,
      reach: 0.16 + (d % 2) * 0.07,
    });
  }

  // =========================================================================
  // 5. HAMMERED COPPER/BRASS GAGRI PITCHERS & MARIGOLD PUJA THALI ON LEDGE
  // =========================================================================
  const gagriProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.11, 0.04),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.27, 0.28),
    new THREE.Vector2(0.23, 0.40),
    new THREE.Vector2(0.13, 0.48),
    new THREE.Vector2(0.10, 0.54),
    new THREE.Vector2(0.145, 0.58),
    new THREE.Vector2(0.125, 0.59),
    new THREE.Vector2(0.085, 0.53),
  ];
  const gagriGeo = new THREE.LatheGeometry(gagriProfile, 22);
  gagriGeo.computeVertexNormals();

  for (const [gx, gz, pScale, rotY] of [
    [-1.78, 2.34, 1.0, 0.35],
    [1.76, 2.32, 0.88, -0.45],
  ] as Array<[number, number, number, number]>) {
    const pitcher = new THREE.Mesh(gagriGeo, copperMat);
    pitcher.scale.setScalar(pScale);
    pitcher.rotation.y = rotY;
    pitcher.position.set(gx, 0.62, gz);
    pitcher.castShadow = true;

    const waistBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.268 * pScale, 0.014 * pScale, 6, 18),
      brightGoldMat,
    );
    waistBand.rotation.x = Math.PI * 0.5;
    waistBand.position.set(gx, 0.62 + 0.28 * pScale, gz);
    dhara.add(pitcher, waistBand);
  }

  // Small spouted ceremonial copper Karwa water vessel beside the Puja Thali
  const karwaX = 0.80;
  const karwaZ = 2.32;
  const karwaBody = new THREE.Mesh(gagriGeo, copperMat);
  karwaBody.scale.setScalar(0.46);
  karwaBody.position.set(karwaX, 0.62, karwaZ);
  karwaBody.castShadow = true;
  const karwaSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.16, 8), goldMat);
  karwaSpout.position.set(karwaX + 0.11, 0.78, karwaZ);
  karwaSpout.rotation.z = -0.85;
  dhara.add(karwaBody, karwaSpout);

  // Brass Puja Thali offering plate with marigold blooms & glowing Diyo on front-right step ledge
  const thaliX = 1.24;
  const thaliZ = 2.28;
  const thaliPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.17, 0.025, 18), goldMat);
  thaliPlate.position.set(thaliX, 0.635, thaliZ);
  const flowerGeo = new THREE.SphereGeometry(0.036, 7, 6);
  for (let f = 0; f < 5; f++) {
    const fa = (f / 5) * Math.PI * 2;
    const marigold = new THREE.Mesh(flowerGeo, mats.marigoldMat);
    marigold.position.set(thaliX + Math.cos(fa) * 0.095, 0.66, thaliZ + Math.sin(fa) * 0.095);
    dhara.add(marigold);
  }
  const thaliDiyo = createRealisticDiyoFireRig({
    includeGheeBowlRadius: 0.036,
    includeWick: true,
    flameRadius: 0.016,
    flameHeight: 0.075,
    haloScale: 0.32,
  });
  thaliDiyo.position.set(thaliX, 0.655, thaliZ);
  dhara.add(thaliPlate, thaliDiyo);

  const update = (elapsed: number) => {
    const pulse = 0.92 + 0.12 * Math.sin(elapsed * 9.5);
    splashCrown.scale.set(pulse, pulse, 1);

    for (const r of animatedRipples) {
      const t = (elapsed * 0.95 + r.phase) % 1;
      const sc = 0.8 + t * 5.2;
      r.mesh.scale.set(sc, 1, sc);
      r.mat.opacity = (1 - t) * (1 - t) * 0.58;
    }

    for (const dp of animatedDroplets) {
      const t = (elapsed * dp.speed + dp.phase) % 1;
      const rad = dp.reach * t;
      const arcY = Math.sin(t * Math.PI) * 0.11;
      dp.mesh.position.set(
        impactX + Math.cos(dp.angle) * rad,
        impactY + arcY,
        impactZ + Math.sin(dp.angle) * rad,
      );
      const s = Math.sin(t * Math.PI);
      dp.mesh.scale.setScalar(Math.max(0.15, s));
    }
  };

  return { group: dhara, beaconLights, update };
}
