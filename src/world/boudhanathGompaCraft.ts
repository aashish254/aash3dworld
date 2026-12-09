import * as THREE from 'three';
import { BOUDHA_COMPLEX } from './boudhanathData';
import {
  buildDetailedChoemeButterLamp,
  buildDetailedKinkiniBellAssembly,
  buildDetailedNewariAnkhiJhyaWindow,
  buildDharmachakraAndTwinDeer,
  buildGateHangingLantern,
  buildSculptedDhyaniBuddha,
  buildSculptedTibetanSnowLion,
  buildTibetanGoldenGajur,
  buildTibetanSilkTassel,
  buildTibetanToranaPediment,
  buildTibetanTundalStrut,
  createRealisticIncenseSmokePlume,
  getBoudhaGateSharedCache,
} from './boudhanathGateCraft';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { createRectangularConcavePagodaRoofGeo } from './pumdikotGateCraft';
import { StupaPbrMaterials } from './stupaTextures';

interface GompaCraftGeoCache {
  colShaftGeo: THREE.BufferGeometry;
  porticoColShaftGeo: THREE.BufferGeometry;
  gyaltsenBodyGeo: THREE.BufferGeometry;
  cauldronBowlGeo: THREE.BufferGeometry;
  cauldronLidGeo: THREE.BufferGeometry;
  cauldronAshGeo: THREE.BufferGeometry;
  giantWheelPedGeo: THREE.BufferGeometry;
  giantWheelCrownGeo: THREE.BufferGeometry;
  tormaConeGeo: THREE.BufferGeometry;
  bumpaVaseGeo: THREE.BufferGeometry;
  tingBowlGeo: THREE.BufferGeometry;
  teaPotGeo: THREE.BufferGeometry;
  teaCupGeo: THREE.BufferGeometry;
  conchShellGeo: THREE.BufferGeometry;
  damaruBodyGeo: THREE.BufferGeometry;
  mandalaBaseGeo: THREE.BufferGeometry;
}

let cachedGompaGeos: GompaCraftGeoCache | null = null;

function getGompaCraftGeoCache(): GompaCraftGeoCache {
  if (cachedGompaGeos) return cachedGompaGeos;

  // Turned 32-segment Tibetan monastery pillar shaft (y = 0 .. 4.40) with lotus waist & neck moldings
  const colShaftGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.35, 0.0),
        new THREE.Vector2(0.37, 0.14),
        new THREE.Vector2(0.32, 0.24),
        new THREE.Vector2(0.31, 1.40),
        new THREE.Vector2(0.335, 1.52), // mid-lower collar swell
        new THREE.Vector2(0.30, 1.64),
        new THREE.Vector2(0.285, 3.80),
        new THREE.Vector2(0.315, 3.92), // upper lotus necking
        new THREE.Vector2(0.275, 4.04),
        new THREE.Vector2(0.325, 4.24), // flared neck shoulder
        new THREE.Vector2(0.35, 4.40),
        new THREE.Vector2(0.01, 4.40),
      ],
      24,
    ),
    24,
  );

  // Turned exterior portico column shaft (y = 0 .. 3.70)
  const porticoColShaftGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.27, 0.0),
        new THREE.Vector2(0.29, 0.12),
        new THREE.Vector2(0.24, 0.22),
        new THREE.Vector2(0.23, 1.85),
        new THREE.Vector2(0.255, 1.95),
        new THREE.Vector2(0.22, 2.05),
        new THREE.Vector2(0.205, 3.30),
        new THREE.Vector2(0.24, 3.44),
        new THREE.Vector2(0.21, 3.54),
        new THREE.Vector2(0.26, 3.70),
        new THREE.Vector2(0.01, 3.70),
      ],
      24,
    ),
    24,
  );

  // Pleated cylindrical Gyaltsen (Tibetan Victory Banner) multi-tiered skirt (y = 0 .. 1.45)
  const gyaltsenBodyGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.24, 0.04),
        new THREE.Vector2(0.20, 0.24),
        new THREE.Vector2(0.245, 0.27),
        new THREE.Vector2(0.205, 0.56),
        new THREE.Vector2(0.255, 0.59),
        new THREE.Vector2(0.215, 0.88),
        new THREE.Vector2(0.265, 0.91),
        new THREE.Vector2(0.225, 1.18),
        new THREE.Vector2(0.26, 1.24),
        new THREE.Vector2(0.18, 1.38),
        new THREE.Vector2(0.01, 1.44),
      ],
      24,
    ),
    24,
  );

  // Cast-bronze monumental Dhupauri temple incense cauldron bowl (y = 0 .. 0.62)
  const cauldronBowlGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.26, 0.0),
        new THREE.Vector2(0.28, 0.045),
        new THREE.Vector2(0.18, 0.11),
        new THREE.Vector2(0.14, 0.20),
        new THREE.Vector2(0.22, 0.28),
        new THREE.Vector2(0.36, 0.38),
        new THREE.Vector2(0.38, 0.48),
        new THREE.Vector2(0.33, 0.56),
        new THREE.Vector2(0.36, 0.60),
        new THREE.Vector2(0.32, 0.61),
        new THREE.Vector2(0.28, 0.54),
        new THREE.Vector2(0.28, 0.42),
        new THREE.Vector2(0.01, 0.36),
      ],
      32,
    ),
    32,
  );

  const cauldronLidGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.27, 0.0),
        new THREE.Vector2(0.30, 0.025),
        new THREE.Vector2(0.26, 0.10),
        new THREE.Vector2(0.18, 0.18),
        new THREE.Vector2(0.08, 0.24),
        new THREE.Vector2(0.03, 0.28),
        new THREE.Vector2(0.05, 0.33),
        new THREE.Vector2(0.004, 0.38),
      ],
      28,
    ),
    28,
  );

  const cauldronAshGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.04),
        new THREE.Vector2(0.12, 0.03),
        new THREE.Vector2(0.24, 0.01),
        new THREE.Vector2(0.27, 0.0),
        new THREE.Vector2(0.002, 0.0),
      ],
      24,
    ),
    24,
  );

  // Giant Prayer Wheel carved octagonal/circular stepped lotus pedestal (y = 0 .. 0.62)
  const giantWheelPedGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(1.18, 0.0),
        new THREE.Vector2(1.18, 0.12),
        new THREE.Vector2(1.06, 0.16),
        new THREE.Vector2(1.02, 0.34),
        new THREE.Vector2(1.10, 0.44),
        new THREE.Vector2(1.04, 0.54),
        new THREE.Vector2(0.96, 0.60),
        new THREE.Vector2(0.01, 0.62),
      ],
      32,
    ),
    32,
  );

  // Giant Prayer Wheel multi-tier pagoda crown cap (y = 0 .. 1.25)
  const giantWheelCrownGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.95, 0.0),
        new THREE.Vector2(1.06, 0.05),
        new THREE.Vector2(1.02, 0.14),
        new THREE.Vector2(0.84, 0.28),
        new THREE.Vector2(0.62, 0.44),
        new THREE.Vector2(0.66, 0.50),
        new THREE.Vector2(0.42, 0.68),
        new THREE.Vector2(0.26, 0.84),
        new THREE.Vector2(0.30, 0.92),
        new THREE.Vector2(0.14, 1.08),
        new THREE.Vector2(0.08, 1.22),
        new THREE.Vector2(0.01, 1.26),
      ],
      32,
    ),
    32,
  );

  // Sculpted Tibetan Torma ritual offering cone on chalice foot (y = 0 .. 0.42)
  const tormaConeGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.078, 0.0),
        new THREE.Vector2(0.082, 0.018),
        new THREE.Vector2(0.034, 0.052),
        new THREE.Vector2(0.052, 0.085),
        new THREE.Vector2(0.095, 0.115),
        new THREE.Vector2(0.086, 0.185),
        new THREE.Vector2(0.068, 0.255),
        new THREE.Vector2(0.044, 0.330),
        new THREE.Vector2(0.018, 0.395),
        new THREE.Vector2(0.002, 0.425),
      ],
      20,
    ),
    20,
  );

  // Ritual Bumpa vase with lotus foot, globular belly, flared spouted neck & jewel lid (y = 0 .. 0.36)
  const bumpaVaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.072, 0.0),
        new THREE.Vector2(0.076, 0.016),
        new THREE.Vector2(0.042, 0.048),
        new THREE.Vector2(0.110, 0.120),
        new THREE.Vector2(0.116, 0.175),
        new THREE.Vector2(0.082, 0.230),
        new THREE.Vector2(0.036, 0.268),
        new THREE.Vector2(0.054, 0.305),
        new THREE.Vector2(0.026, 0.335),
        new THREE.Vector2(0.002, 0.355),
      ],
      24,
    ),
    24,
  );

  // Traditional brass Ting water-offering bowl (y = 0 .. 0.068)
  const tingBowlGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.048, 0.0),
        new THREE.Vector2(0.054, 0.008),
        new THREE.Vector2(0.078, 0.034),
        new THREE.Vector2(0.092, 0.062),
        new THREE.Vector2(0.096, 0.068),
        new THREE.Vector2(0.088, 0.068),
        new THREE.Vector2(0.074, 0.040),
        new THREE.Vector2(0.045, 0.014),
        new THREE.Vector2(0.002, 0.012),
      ],
      24,
    ),
    24,
  );

  // Tibetan Cha-dam hammered copper butter-tea ewer (y = 0 .. 0.32)
  const teaPotGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.075, 0.0),
        new THREE.Vector2(0.082, 0.018),
        new THREE.Vector2(0.056, 0.045),
        new THREE.Vector2(0.105, 0.125),
        new THREE.Vector2(0.098, 0.195),
        new THREE.Vector2(0.052, 0.240),
        new THREE.Vector2(0.068, 0.275),
        new THREE.Vector2(0.036, 0.305),
        new THREE.Vector2(0.014, 0.328),
        new THREE.Vector2(0.002, 0.338),
      ],
      22,
    ),
    22,
  );

  const teaCupGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.024, 0.0),
        new THREE.Vector2(0.044, 0.032),
        new THREE.Vector2(0.048, 0.048),
        new THREE.Vector2(0.044, 0.048),
        new THREE.Vector2(0.038, 0.030),
        new THREE.Vector2(0.020, 0.008),
        new THREE.Vector2(0.002, 0.006),
      ],
      18,
    ),
    18,
  );

  // Sacred white conch shell Dung-kar (y = 0 .. 0.24)
  const conchShellGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.003, 0.0),
        new THREE.Vector2(0.020, 0.035),
        new THREE.Vector2(0.055, 0.088),
        new THREE.Vector2(0.066, 0.135),
        new THREE.Vector2(0.052, 0.178),
        new THREE.Vector2(0.032, 0.212),
        new THREE.Vector2(0.014, 0.236),
        new THREE.Vector2(0.003, 0.248),
      ],
      18,
    ),
    18,
  );

  // Chod Damaru double-sided hourglass drum (y = -0.09 .. +0.09)
  const damaruBodyGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, -0.088),
        new THREE.Vector2(0.082, -0.088),
        new THREE.Vector2(0.072, -0.052),
        new THREE.Vector2(0.028, -0.014),
        new THREE.Vector2(0.024, 0.0),
        new THREE.Vector2(0.028, 0.014),
        new THREE.Vector2(0.072, 0.052),
        new THREE.Vector2(0.082, 0.088),
        new THREE.Vector2(0.002, 0.088),
      ],
      20,
    ),
    20,
  );

  // Stepped 3-tier golden Mandala offering spire (y = 0 .. 0.48)
  const mandalaBaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.148, 0.055),
        new THREE.Vector2(0.125, 0.062),
        new THREE.Vector2(0.118, 0.155),
        new THREE.Vector2(0.102, 0.162),
        new THREE.Vector2(0.094, 0.248),
        new THREE.Vector2(0.076, 0.255),
        new THREE.Vector2(0.068, 0.335),
        new THREE.Vector2(0.022, 0.415),
        new THREE.Vector2(0.004, 0.475),
      ],
      26,
    ),
    26,
  );

  cachedGompaGeos = {
    colShaftGeo,
    porticoColShaftGeo,
    gyaltsenBodyGeo,
    cauldronBowlGeo,
    cauldronLidGeo,
    cauldronAshGeo,
    giantWheelPedGeo,
    giantWheelCrownGeo,
    tormaConeGeo,
    bumpaVaseGeo,
    tingBowlGeo,
    teaPotGeo,
    teaCupGeo,
    conchShellGeo,
    damaruBodyGeo,
    mandalaBaseGeo,
  };
  return cachedGompaGeos;
}

function markSubtreeNonCollidable(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    child.userData.nonCollidable = true;
  });
}

function buildGyaltsenVictoryBanner(
  mats: StupaPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const g = getGompaCraftGeoCache();
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const copper = mats.gildedCopperMat;
  const bronze = mats.agedBronzeMat;
  const brocade = mats.crimsonBrocadeMat;
  const bannerCloth = mats.pleatedBannerClothMat;

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.14, 16), bronze);
  plinth.position.y = 0.07;
  const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.10, 16), gold);
  lotus.position.y = 0.18;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 1.95, 12), copper);
  pole.position.y = 1.12;
  const skirt = new THREE.Mesh(g.gyaltsenBodyGeo, brocade);
  skirt.position.y = 0.48;
  const sashBand = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 0.11, 24), bannerCloth);
  sashBand.position.y = 1.66;

  for (const ry of [0.74, 1.06, 1.38, 1.72]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.015, 8, 24), gold);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    root.add(ring);
  }

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.24, 18), gold);
  canopy.position.y = 1.96;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), mats.turquoiseCabochonMat);
  finial.position.y = 2.13;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 10), gold);
  flame.position.y = 2.27;

  root.add(plinth, lotus, pole, skirt, sashBand, canopy, finial, flame);
  root.scale.setScalar(scale);
  return root;
}

function buildMonumentalDhupauriCauldron(
  mats: StupaPbrMaterials,
  scale = 1.0,
): { staticParts: THREE.Group; smokeNode: THREE.Group } {
  const g = getGompaCraftGeoCache();
  const root = new THREE.Group();
  const bronze = mats.agedBronzeMat;
  const brass = mats.hammeredBronzeBowlMat;
  const gold = mats.buddhaGoldMat;
  const turq = mats.turquoiseCabochonMat;

  const plinth = new THREE.Mesh(
    createUvScaledBox(0.92, 0.16, 0.92, 0.6, 0.2),
    mats.carvedBasaltMat,
  );
  plinth.position.y = 0.08;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const bowl = new THREE.Mesh(g.cauldronBowlGeo, bronze);
  bowl.position.y = 0.16;
  bowl.castShadow = true;

  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.022, 10, 32), gold);
  rimBand.rotation.x = Math.PI * 0.5;
  rimBand.position.y = 0.74;

  const bellyBand = new THREE.Mesh(new THREE.TorusGeometry(0.382, 0.018, 10, 32), brass);
  bellyBand.rotation.x = Math.PI * 0.5;
  bellyBand.position.y = 0.60;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cab = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), turq);
    cab.scale.set(1, 1, 0.55);
    cab.position.set(Math.cos(a) * 0.39, 0.60, Math.sin(a) * 0.39);
    cab.rotation.y = -a + Math.PI * 0.5;
    root.add(cab);
  }

  for (const sx of [-1, 1]) {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.022, 8, 16, Math.PI * 1.25),
      gold,
    );
    handle.position.set(sx * 0.40, 0.64, 0);
    handle.rotation.z = -sx * 0.45;
    root.add(handle);
  }

  const ash = new THREE.Mesh(g.cauldronAshGeo, mats.incenseAshMat);
  ash.position.y = 0.56;

  // Glowing ember coals + bundled sandalwood incense sticks
  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2;
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0055, 0.24, 6),
      mats.incenseStickMat,
    );
    stick.position.set(Math.cos(ang) * 0.03, 0.66, Math.sin(ang) * 0.03);
    stick.rotation.z = Math.cos(ang) * 0.14;
    stick.rotation.x = -Math.sin(ang) * 0.14;
    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.007, 6, 6),
      mats.incenseEmberMat,
    );
    ember.position.set(Math.cos(ang) * 0.015, 0.78, Math.sin(ang) * 0.015);
    root.add(stick, ember);
  }

  // Open-crowned pierced canopy lid raised slightly above bowl rim on 4 slender dragon pillars
  const lidY = 0.82;
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.14, 8), gold);
    post.position.set(Math.cos(a) * 0.29, 0.78, Math.sin(a) * 0.29);
    root.add(post);
  }
  const lid = new THREE.Mesh(g.cauldronLidGeo, brass);
  lid.position.y = lidY;
  const lidCrown = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), gold);
  lidCrown.position.y = lidY + 0.40;
  root.add(plinth, bowl, rimBand, bellyBand, ash, lid, lidCrown);
  root.scale.setScalar(scale);

  const smokeNode = createRealisticIncenseSmokePlume();
  smokeNode.position.set(0, (lidY + 0.36) * scale, 0);
  smokeNode.scale.setScalar(scale * 1.65);

  return { staticParts: root, smokeNode };
}

function buildFramedMonasteryThangka(
  mats: StupaPbrMaterials,
  width: number,
  height: number,
): THREE.Group {
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const brocade = mats.crimsonBrocadeMat;
  const wrapBrocade = mats.thangkaScrollBrocadeMat;

  // Outer indigo-crimson silk brocade scroll border
  const outerCloth = new THREE.Mesh(
    createUvScaledBox(width, height, 0.022, 1.0, 1.4),
    wrapBrocade,
  );
  outerCloth.position.z = 0.011;

  // Inner crimson damask silk border
  const innerBrocade = new THREE.Mesh(
    createUvScaledBox(width * 0.82, height * 0.78, 0.028, 1.0, 1.2),
    brocade,
  );
  innerBrocade.position.set(0, height * 0.02, 0.016);

  // Golden silk framing cords around painted Thangka canvas
  const artW = width * 0.66;
  const artH = height * 0.64;
  const artY = height * 0.02;
  const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(artW + 0.05, artH + 0.05, 0.030), gold);
  goldFrame.position.set(0, artY, 0.020);

  const artFace = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), mats.thangkaArtMat);
  artFace.position.set(0, artY, 0.038);

  // Top & Bottom turned scroll dowels with bronze collars and gilded sphere finials
  for (const sy of [-1, 1]) {
    const dy = sy * (height * 0.5 + 0.025);
    const dowel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, width + 0.22, 14),
      sy > 0 ? mats.deepTeakWoodMat : gold,
    );
    dowel.rotation.z = Math.PI * 0.5;
    dowel.position.set(0, dy, 0.024);
    root.add(dowel);

    for (const sx of [-1, 1]) {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12),
        bronze,
      );
      collar.rotation.z = Math.PI * 0.5;
      collar.position.set(sx * (width * 0.5 + 0.08), dy, 0.024);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), gold);
      knob.position.set(sx * (width * 0.5 + 0.12), dy, 0.024);
      root.add(collar, knob);
    }
  }

  // Hanging brocade yoke & silk tassels at bottom corners
  const topCordL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, width * 0.52, 8), gold);
  topCordL.position.set(-width * 0.18, height * 0.5 + 0.15, 0.022);
  topCordL.rotation.z = 0.95;
  const topCordR = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, width * 0.52, 8), gold);
  topCordR.position.set(width * 0.18, height * 0.5 + 0.15, 0.022);
  topCordR.rotation.z = -0.95;

  for (const sx of [-1, 1]) {
    const tassel = buildTibetanSilkTassel(mats, 1.45, true);
    tassel.position.set(sx * (width * 0.46), -height * 0.5 - 0.035, 0.026);
    root.add(tassel);
  }

  // Draped saffron silk protective veil bunched cleanly across top dowel
  const veilSwag = new THREE.Mesh(
    new THREE.BoxGeometry(artW * 0.96, 0.10, 0.035),
    mats.pleatedBannerClothMat,
  );
  veilSwag.position.set(0, height * 0.5 - 0.06, 0.032);

  root.add(outerCloth, innerBrocade, goldFrame, artFace, topCordL, topCordR, veilSwag);
  return root;
}

function buildChoktseScriptureDesk(
  mats: StupaPbrMaterials,
  width: number,
  height: number,
  depth: number,
  variantIdx: number,
): THREE.Group {
  const g = getGompaCraftGeoCache();
  const root = new THREE.Group();
  const vermilion = mats.tibetanVermilionWoodMat;
  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const brocade = mats.crimsonBrocadeMat;

  // Carved table legs + bottom rail
  const legW = 0.068;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(legW, height - 0.04, legW), deepTeak);
      leg.position.set(sx * (width * 0.5 - 0.06), (height - 0.04) * 0.5, sz * (depth * 0.5 - 0.06));
      const foot = new THREE.Mesh(new THREE.BoxGeometry(legW + 0.024, 0.04, legW + 0.024), bronze);
      foot.position.set(sx * (width * 0.5 - 0.06), 0.02, sz * (depth * 0.5 - 0.06));
      root.add(leg, foot);
    }
  }

  // Carved crimson-lacquer & gold recessed front/back aprons
  const apronH = height * 0.56;
  const apronY = height - 0.055 - apronH * 0.5;
  const apronCore = new THREE.Mesh(
    createUvScaledBox(width - 0.16, apronH, depth - 0.14, 0.9, 0.4),
    vermilion,
  );
  apronCore.position.y = apronY;

  for (const zDir of [-1, 1]) {
    const frontPanel = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.24, apronH - 0.06, 0.022),
      brocade,
    );
    frontPanel.position.set(0, apronY, zDir * (depth * 0.5 - 0.058));
    const med = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.011, 8, 16), brightGold);
    med.position.set(0, apronY, zDir * (depth * 0.5 - 0.042));
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mats.turquoiseCabochonMat);
    gem.scale.set(1, 1, 0.5);
    gem.position.set(0, apronY, zDir * (depth * 0.5 - 0.040));
    root.add(frontPanel, med, gem);
  }

  const topBoard = new THREE.Mesh(
    createUvScaledBox(width + 0.06, 0.052, depth + 0.06, 1.0, 0.5),
    teak,
  );
  topBoard.position.y = height - 0.026;
  topBoard.castShadow = true;
  topBoard.receiveShadow = true;
  const topGoldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.07, 0.016, depth + 0.07),
    gold,
  );
  topGoldTrim.position.y = height - 0.052;
  const clothRunner = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.72, 0.012, depth + 0.08),
    brocade,
  );
  clothRunner.position.y = height + 0.004;
  root.add(apronCore, topBoard, topGoldTrim, clothRunner);

  const deskY = height + 0.010;

  // Traditional Pecha Tibetan scripture folio stack bound in saffron cloth between carved wood boards
  const pechaGroup = new THREE.Group();
  pechaGroup.position.set(-width * 0.16, deskY, 0);
  pechaGroup.rotation.y = 0.06;
  const botBoard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.018, 0.17), teak);
  botBoard.position.y = 0.009;
  const folioPages = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.075, 0.145),
    mats.rolledParchmentSpiralMat,
  );
  folioPages.position.y = 0.055;
  const silkWrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.535, 0.068, 0.155),
    mats.pleatedBannerClothMat,
  );
  silkWrap.position.y = 0.054;
  const topPechaBoard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.020, 0.17), vermilion);
  topPechaBoard.position.y = 0.102;
  const bookGoldMed = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 12), brightGold);
  bookGoldMed.position.y = 0.114;
  for (const bx of [-0.14, 0.14]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.116, 0.178), brocade);
    strap.position.set(bx, 0.056, 0);
    pechaGroup.add(strap);
  }
  pechaGroup.add(botBoard, folioPages, silkWrap, topPechaBoard, bookGoldMed);
  root.add(pechaGroup);

  // Rotating Tibetan ritual instrument per desk
  if (variantIdx % 4 === 0) {
    // Copper & brass Cha-dam butter-tea pot + twin porcelain cups
    const pot = new THREE.Mesh(g.teaPotGeo, mats.hammeredBronzeBowlMat);
    pot.position.set(width * 0.28, deskY, 0.02);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 0.14, 8), brightGold);
    spout.position.set(width * 0.28 + 0.11, deskY + 0.17, 0.02);
    spout.rotation.z = -0.65;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 6, 12, Math.PI), bronze);
    handle.position.set(width * 0.28 - 0.095, deskY + 0.16, 0.02);
    handle.rotation.z = Math.PI * 0.5;
    const cup = new THREE.Mesh(g.teaCupGeo, mats.whiteStuccoMat);
    cup.position.set(width * 0.16, deskY, 0.11);
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.004, 6, 14), brightGold);
    cupRim.rotation.x = Math.PI * 0.5;
    cupRim.position.set(width * 0.16, deskY + 0.046, 0.11);
    root.add(pot, spout, handle, cup, cupRim);
  } else if (variantIdx % 4 === 1) {
    // Ritual Chod Damaru drum + brass Tingsha cymbals
    const dam = new THREE.Mesh(g.damaruBodyGeo, teak);
    dam.rotation.z = Math.PI * 0.5;
    dam.position.set(width * 0.26, deskY + 0.082, 0.02);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.008, 6, 14), brocade);
    band.rotation.y = Math.PI * 0.5;
    band.position.set(width * 0.26, deskY + 0.082, 0.02);
    for (const cx of [-0.04, 0.05]) {
      const cym = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.012, 16), mats.hammeredBronzeBowlMat);
      cym.position.set(width * 0.24 + cx, deskY + 0.006, -0.11);
      root.add(cym);
    }
    root.add(dam, band);
  } else if (variantIdx % 4 === 2) {
    // Sacred White Conch Shell (Dung-kar) on brass tripod
    const tripodBase = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 6, 14), brightGold);
    tripodBase.rotation.x = Math.PI * 0.5;
    tripodBase.position.set(width * 0.26, deskY + 0.032, 0);
    const conch = new THREE.Mesh(g.conchShellGeo, mats.snowLionMarbleMat);
    conch.rotation.z = -Math.PI * 0.42;
    conch.position.set(width * 0.20, deskY + 0.065, 0);
    const conchCollar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 6, 14), brightGold);
    conchCollar.rotation.y = Math.PI * 0.5;
    conchCollar.position.set(width * 0.28, deskY + 0.088, 0);
    root.add(tripodBase, conch, conchCollar);
  } else {
    // Individual Monk Brass Choeme Butter Lamp & Ghanta Bell
    const miniLamp = buildDetailedChoemeButterLamp(mats, 0.72);
    miniLamp.position.set(width * 0.26, deskY, 0.02);
    const bell = new THREE.Mesh(getBoudhaGateSharedCache().ghantaBellGeo, mats.hammeredBronzeBowlMat);
    bell.scale.setScalar(0.85);
    bell.position.set(width * 0.14, deskY, -0.10);
    root.add(miniLamp, bell);
  }

  return root;
}

export interface GompaBuildResult {
  staticGroup: THREE.Group;
  giantWheelGroup: THREE.Group;
  prayerWheelSpinners: THREE.Object3D[];
  lampCupsInst: THREE.InstancedMesh;
  lampFlamesInst: THREE.InstancedMesh;
  flameOrigins: Array<{ x: number; y: number; z: number; phase: number }>;
  gompaLight: THREE.PointLight;
  gompaBowlHitTarget: THREE.Mesh;
  smokeNodes: THREE.Group[];
}

/**
 * Builds the ultra-detailed, multi-tiered Samtenling Tibetan Monastery (Gompa) at Z = -43.5:
 * - Articulated Dachi-Appa brick walls (zero UV stretch), basalt/granite foundation, engaged pilasters,
 *   recessed Ankhi-Jhya lattice windows, Gyapen crimson-gold frieze & 8 exterior spinning Mani wheels
 * - Monumental South Entrance Portico with carved columns, Torana pediment, brass-studded open Khaapa doors,
 *   Sukunda lanterns, Snow Lions, and cast-bronze Dhupauri incense cauldrons
 * - Two-tiered concave ribbed Pagoda roofs with 56 carved Tundal struts, exposed rafters, Kinkini bells,
 *   articulated white-stucco Clerestory with 10 glowing windows, Dharmachakra & Twin Deer, Gyaltsen banners,
 *   and triple gilded Kalash Gajur pinnacles
 * - Walkable ornate interior: inlaid floor & crimson Mandala runners, coffered ceiling with gilded rosettes &
 *   suspended silk canopy, 4 turned lacquer columns with Ka-zhu capitals & brocade wraps, 10 framed silk Thangkas,
 *   towering Shakyamuni/Padmasambhava/Chenrezig Golden Altar with Prabhamandalas, 108 flickering butter lamps on
 *   stepped racks, hammered bronze Singing Bowl altar, West Wing monk chanting stations, and East Wing
 *   Giant Prayer Wheel Pavilion.
 */
export function buildDetailedSamtenlingGompa(mats: StupaPbrMaterials): GompaBuildResult {
  const c = BOUDHA_COMPLEX;
  const gCache = getBoudhaGateSharedCache();
  const mCache = getGompaCraftGeoCache();

  const staticGroup = new THREE.Group();
  staticGroup.name = 'SamtenlingGompaMonument';
  const smokeNodes: THREE.Group[] = [];
  const prayerWheelSpinners: THREE.Object3D[] = [];

  const gz = c.gompaCenterZ; // -43.5
  const gHalfX = c.gompaHalfX; // 11.5 (width 23.0m)
  const gDepth = 16.0; // -51.5 .. -35.5
  const gHalfZ = gDepth * 0.5; // 8.0
  const gFloorY = c.gompaFloorY; // 0.55
  const plazaY = c.plazaY; // 0.35
  const wallH = 6.2; // interior clear ceiling 6.75m
  const wallThick = 0.75;

  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const brass = mats.hammeredBronzeBowlMat;
  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const frieze = mats.tibetanFriezeWoodMat;
  const basalt = mats.carvedBasaltMat;
  const granite = mats.graniteCurbMat;
  const sandstone = mats.sandstoneCopingMat;
  const brocade = mats.crimsonBrocadeMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  // =========================================================================
  // 1. FLOOR DECK, STEPPED STONE PLINTH SKIRT & CEREMONIAL SOUTH STAIRWAY
  // =========================================================================
  const gDeck = new THREE.Mesh(
    createUvScaledBox(gHalfX * 2, 0.42, gDepth, 8.0, 6.0),
    mats.monasteryFloorMat,
  );
  gDeck.position.set(0, gFloorY - 0.21, gz);
  gDeck.receiveShadow = true;
  staticGroup.add(gDeck);

  // Carved stone outer plinth skirt around full perimeter (broken cleanly at |x| <= 2.75 South entry)
  const plinthTrim = new THREE.Group();
  const buildPerimeterPlinthSeg = (cx: number, cz: number, w: number, d: number) => {
    const foot = new THREE.Mesh(
      createUvScaledBox(w, 0.22, d, Math.max(0.5, w * 0.35), 0.3),
      basalt,
    );
    foot.position.set(cx, plazaY + 0.11, cz);
    foot.receiveShadow = true;
    const cap = new THREE.Mesh(
      createUvScaledBox(w - 0.08, 0.12, d - 0.08, Math.max(0.5, w * 0.35), 0.2),
      sandstone,
    );
    cap.position.set(cx, plazaY + 0.28, cz);
    cap.receiveShadow = true;
    plinthTrim.add(foot, cap);
  };
  // North, East, West foundation skirts + South wings outside stair corridor
  buildPerimeterPlinthSeg(0, c.gompaMinZ - 0.18, gHalfX * 2 + 0.72, 0.38);
  buildPerimeterPlinthSeg(-gHalfX - 0.18, gz, 0.38, gDepth + 0.36);
  buildPerimeterPlinthSeg(gHalfX + 0.18, gz, 0.38, gDepth + 0.36);
  for (const sx of [-1, 1]) {
    const wingW = gHalfX - 2.72 + 0.36;
    const wingCx = sx * (2.72 + wingW * 0.5);
    buildPerimeterPlinthSeg(wingCx, c.gompaMaxZ + 0.18, wingW, 0.38);
  }
  markSubtreeNonCollidable(plinthTrim);
  staticGroup.add(plinthTrim);

  // 5-Step Ceremonial Granite Entry Stairway rising smoothly plazaY (0.35) -> gompaFloorY (0.55)
  for (let s = 0; s < 5; s++) {
    const t = (s + 1) / 5;
    const stepTopY = plazaY + (gFloorY - plazaY) * t;
    const stepD = 0.46;
    const tread = new THREE.Mesh(
      createUvScaledBox(5.32, 0.08, stepD + 0.06, 2.2, 0.35),
      mats.graniteFlagstoneMat,
    );
    tread.position.set(0, stepTopY - 0.04, c.gompaMaxZ + 2.35 - s * stepD);
    tread.receiveShadow = true;
    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(5.34, 0.025, 0.055),
      sandstone,
    );
    nosing.position.set(0, stepTopY - 0.012, c.gompaMaxZ + 2.35 - s * stepD + stepD * 0.46);
    nosing.userData.nonCollidable = true;
    staticGroup.add(tread, nosing);
  }

  // Carved Basalt Cheek Walls, Guardian Tibetan Snow Lions & Monumental Dhupauri Cauldrons
  for (const sx of [-1, 1]) {
    const cheekX = sx * 3.02;
    const cheek = new THREE.Mesh(
      createUvScaledBox(0.58, 0.52, 2.55, 0.5, 0.4),
      basalt,
    );
    cheek.position.set(cheekX, plazaY + 0.26, c.gompaMaxZ + 1.32);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    const cheekCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 2.64), granite);
    cheekCap.position.set(cheekX, plazaY + 0.56, c.gompaMaxZ + 1.32);
    cheekCap.userData.nonCollidable = true;
    staticGroup.add(cheek, cheekCap);

    const lion = buildSculptedTibetanSnowLion(mats, { scale: 0.72, compactPedestal: true });
    lion.position.set(cheekX, plazaY + 0.60, c.gompaMaxZ + 2.25);
    markSubtreeNonCollidable(lion);
    staticGroup.add(lion);

    const cauldron = buildMonumentalDhupauriCauldron(mats, 1.05);
    cauldron.staticParts.position.set(sx * 4.45, plazaY, c.gompaMaxZ + 1.48);
    markSubtreeNonCollidable(cauldron.staticParts);
    markSubtreeNonCollidable(cauldron.smokeNode);
    cauldron.smokeNode.position.set(sx * 4.45, plazaY + 1.24, c.gompaMaxZ + 1.48);
    staticGroup.add(cauldron.staticParts);
    smokeNodes.push(cauldron.smokeNode);
  }

  // =========================================================================
  // 2. SOLID UV-SCALED DACHI-APPA WALLS, DADO SKIRT, PILASTERS & FRIEZE
  // =========================================================================
  const northWall = new THREE.Mesh(
    createUvScaledBox(gHalfX * 2, wallH, wallThick, 2.2, 2.2),
    mats.dachiBrickMat,
  );
  northWall.position.set(0, gFloorY + wallH * 0.5, c.gompaMinZ + wallThick * 0.5);
  northWall.castShadow = true;
  northWall.receiveShadow = true;
  staticGroup.add(northWall);

  for (const sx of [-gHalfX + wallThick * 0.5, gHalfX - wallThick * 0.5]) {
    const sideWall = new THREE.Mesh(
      createUvScaledBox(wallThick, wallH, gDepth - wallThick * 2 - 0.004, 2.2, 2.2),
      mats.dachiBrickMat,
    );
    sideWall.position.set(sx, gFloorY + wallH * 0.5, gz);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    staticGroup.add(sideWall);
  }

  const frontWingW = gHalfX - c.gompaDoorHalfX;
  for (const dir of [-1, 1]) {
    const wing = new THREE.Mesh(
      createUvScaledBox(frontWingW, wallH, wallThick, 2.2, 2.2),
      mats.dachiBrickMat,
    );
    wing.position.set(
      dir * (c.gompaDoorHalfX + frontWingW * 0.5),
      gFloorY + wallH * 0.5,
      c.gompaMaxZ - wallThick * 0.5,
    );
    wing.castShadow = true;
    wing.receiveShadow = true;
    staticGroup.add(wing);
  }

  // Upper door masonry wall above doorway clear height (y = gFloorY + 3.85 .. gFloorY + 6.20)
  const doorArchH = 2.35;
  const doorHeaderWall = new THREE.Mesh(
    createUvScaledBox(c.gompaDoorHalfX * 2 + 0.04, doorArchH, wallThick, 2.2, 2.2),
    mats.dachiBrickMat,
  );
  doorHeaderWall.position.set(0, gFloorY + wallH - doorArchH * 0.5, c.gompaMaxZ - wallThick * 0.5);
  doorHeaderWall.castShadow = true;
  staticGroup.add(doorHeaderWall);

  // Exterior Articulation Group (Pilasters, Dado Skirts, Stringcourses, Frieze, Dhalin Rafters)
  const extTrim = new THREE.Group();

  // Exterior lower basalt dado & sandstone belt course around outer facades (skipping South doorway |x| <= 2.4)
  const addExteriorDado = (cx: number, cz: number, w: number, d: number) => {
    const dado = new THREE.Mesh(createUvScaledBox(w, 0.72, d, 1.5, 0.5), granite);
    dado.position.set(cx, gFloorY + 0.36, cz);
    const belt = new THREE.Mesh(createUvScaledBox(w + 0.06, 0.14, d + 0.06, 1.5, 0.2), sandstone);
    belt.position.set(cx, gFloorY + 0.79, cz);
    extTrim.add(dado, belt);
  };
  addExteriorDado(0, c.gompaMinZ - 0.03, gHalfX * 2 + 0.12, 0.08);
  addExteriorDado(-gHalfX - 0.03, gz, 0.08, gDepth + 0.06);
  addExteriorDado(gHalfX + 0.03, gz, 0.08, gDepth + 0.06);
  for (const sx of [-1, 1]) {
    addExteriorDado(sx * (2.35 + (gHalfX - 2.35) * 0.5), c.gompaMaxZ + 0.03, gHalfX - 2.35, 0.08);
  }

  // Carved Corner & Bay Engaged Pilasters
  const addExteriorPilaster = (px: number, pz: number, rotY = 0, isCorner = false) => {
    const pg = new THREE.Group();
    pg.position.set(px, gFloorY, pz);
    pg.rotation.y = rotY;
    const pw = isCorner ? 0.44 : 0.32;
    const pd = isCorner ? 0.44 : 0.24;

    const base = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.10, 0.86, pd + 0.10), basalt);
    base.position.y = 0.43;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.14, 0.10, pd + 0.14), gold);
    collar.position.y = 0.90;
    const shaft = new THREE.Mesh(
      createUvScaledBox(pw, 4.38, pd, 0.4, 2.2),
      isCorner ? vermilion : teak,
    );
    shaft.position.y = 3.14;
    const midBand = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.06, 0.10, pd + 0.06), gold);
    midBand.position.y = 3.05;
    const capNeck = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.12, 0.14, pd + 0.12), vermilion);
    capNeck.position.y = 5.40;
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.24, 0.16, pd + 0.20), teak);
    capTop.position.y = 5.55;
    pg.add(base, collar, shaft, midBand, capNeck, capTop);
    extTrim.add(pg);
  };

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addExteriorPilaster(sx * (gHalfX - 0.02), gz + sz * (gHalfZ - 0.02), 0, true);
    }
    // South wing intermediate bay pilasters
    for (const px of [2.52, 5.55, 8.55]) {
      addExteriorPilaster(sx * px, c.gompaMaxZ + 0.02, 0, false);
    }
    // North back bay pilasters
    for (const px of [3.8, 7.6]) {
      addExteriorPilaster(sx * px, c.gompaMinZ - 0.02, Math.PI, false);
    }
    // East & West side bay pilasters
    for (const pz of [-39.5, -43.5, -47.5]) {
      addExteriorPilaster(sx * (gHalfX + 0.02), pz, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, false);
    }
  }
  addExteriorPilaster(0, c.gompaMinZ - 0.02, Math.PI, false);

  // Continuous Multi-Layer Tibetan Gyapen / Spen-ba Entablature Collar (y = gFloorY + 5.45 .. 6.26)
  const collarY = gFloorY + 5.45;
  const architrave = new THREE.Mesh(
    createUvScaledBox(gHalfX * 2 + 0.42, 0.18, gDepth + 0.42, 6.0, 0.3),
    teak,
  );
  architrave.position.set(0, collarY + 0.09, gz);

  const spenBaBand = new THREE.Mesh(
    createUvScaledBox(gHalfX * 2 + 0.58, 0.42, gDepth + 0.58, 8.0, 0.45),
    frieze,
  );
  spenBaBand.position.set(0, collarY + 0.44, gz);

  const upperWhiteLedge = new THREE.Mesh(
    createUvScaledBox(gHalfX * 2 + 0.72, 0.16, gDepth + 0.72, 6.0, 0.25),
    mats.whiteStuccoMat,
  );
  upperWhiteLedge.position.set(0, collarY + 0.73, gz);
  extTrim.add(architrave, spenBaBand, upperWhiteLedge);

  // Protruding Dhalin timber beam ends + Golden circular Gyapen bosses along all 4 upper friezes
  const addFriezeOrnaments = (
    count: number,
    span: number,
    isZWall: boolean,
    fixedCoord: number,
    normalDir: number,
  ) => {
    for (let i = 0; i < count; i++) {
      const s = ((i + 0.5) / count - 0.5) * span;
      const dhalin = new THREE.Mesh(
        new THREE.BoxGeometry(isZWall ? 0.14 : 0.34, 0.14, isZWall ? 0.34 : 0.14),
        deepTeak,
      );
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(isZWall ? 0.155 : 0.036, 0.155, isZWall ? 0.036 : 0.155),
        gold,
      );
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 14), brightGold);
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 8, 6),
        i % 2 === 0 ? turq : coral,
      );

      if (isZWall) {
        dhalin.position.set(s, collarY + 0.21, fixedCoord + normalDir * 0.18);
        cap.position.set(s, collarY + 0.21, fixedCoord + normalDir * 0.36);
        boss.rotation.x = Math.PI * 0.5;
        boss.position.set(s, collarY + 0.44, fixedCoord + normalDir * 0.30);
        gem.position.set(s, collarY + 0.44, fixedCoord + normalDir * 0.33);
      } else {
        dhalin.position.set(fixedCoord + normalDir * 0.18, collarY + 0.21, gz + s);
        cap.position.set(fixedCoord + normalDir * 0.36, collarY + 0.21, gz + s);
        boss.rotation.z = Math.PI * 0.5;
        boss.position.set(fixedCoord + normalDir * 0.30, collarY + 0.44, gz + s);
        gem.position.set(fixedCoord + normalDir * 0.33, collarY + 0.44, gz + s);
      }
      extTrim.add(dhalin, cap, boss, gem);
    }
  };
  addFriezeOrnaments(24, gHalfX * 2 - 0.8, true, c.gompaMaxZ, 1);
  addFriezeOrnaments(24, gHalfX * 2 - 0.8, true, c.gompaMinZ, -1);
  addFriezeOrnaments(16, gDepth - 0.8, false, gHalfX, 1);
  addFriezeOrnaments(16, gDepth - 0.8, false, -gHalfX, -1);

  // =========================================================================
  // 3. GRAND RECESSED ANKHI-JHYA WINDOWS, BUDDHA NICHES & EXTERIOR MANI WHEELS
  // =========================================================================
  // South Wings: 2 grand windows per wing + Exterior 4-wheel Mani Rack in outer bay
  for (const sx of [-1, 1]) {
    for (const wx of [4.04, 7.05]) {
      const win = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 1.26, showSideEars: true });
      win.position.set(sx * wx, gFloorY + 3.05, c.gompaMaxZ + 0.005);
      extTrim.add(win);
    }

    // Outer Wing Bay: Carved Mani Wheel Alcove + 4 Spinning Brass Prayer Wheels!
    const rackX = sx * 9.95;
    const rackZ = c.gompaMaxZ + 0.24;
    const rackPlinth = new THREE.Mesh(createUvScaledBox(2.22, 0.32, 0.48, 1.0, 0.3), basalt);
    rackPlinth.position.set(rackX, gFloorY + 0.94, rackZ);
    const rackFrame = new THREE.Mesh(
      createUvScaledBox(2.14, 1.48, 0.42, 1.0, 0.6),
      vermilion,
    );
    rackFrame.position.set(rackX, gFloorY + 1.84, rackZ);
    const rackRecess = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.72, 0.14),
      mats.darkVelvetLinerMat,
    );
    rackRecess.position.set(rackX, gFloorY + 1.84, rackZ + 0.16);
    const rackRoof = new THREE.Mesh(
      createRectangularConcavePagodaRoofGeo(1.22, 0.38, 0.78, 0.08, 0.38, 0.06, 8, 3),
      gold,
    );
    rackRoof.position.set(rackX, gFloorY + 2.58, rackZ);
    extTrim.add(rackPlinth, rackFrame, rackRecess, rackRoof);

    for (let w = 0; w < 4; w++) {
      const wheel = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.40, 16),
        mats.engravedManiBrassMat,
      );
      const topCap = new THREE.Mesh(gCache.wheelCrownGeo, gold);
      topCap.scale.setScalar(2.8);
      topCap.position.y = 0.20;
      const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.08, 14), bronze);
      botCap.position.y = -0.22;
      wheel.add(cyl, topCap, botCap);
      wheel.userData.noMerge = true;
      wheel.userData.nonCollidable = true;
      wheel.userData.prayerWheel = { angle: w * 0.7, velocity: 0.28 };
      wheel.position.set(rackX - 0.69 + w * 0.46, gFloorY + 1.84, rackZ + 0.24);
      staticGroup.add(wheel);
      prayerWheelSpinners.push(wheel);
    }

    // Also add an Ankhi-Jhya upper bay window above each exterior Mani wheel rack!
    const outerTopWin = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.92, showSideEars: false });
    outerTopWin.position.set(rackX, gFloorY + 4.18, c.gompaMaxZ + 0.005);
    extTrim.add(outerTopWin);
  }

  // East & West Walls: 4 grand carved Ankhi-Jhya Lattice Windows per side
  for (const xDir of [-1, 1]) {
    for (const wz of [-37.5, -41.5, -45.5, -49.5]) {
      const win = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 1.28, showSideEars: true });
      win.position.set(xDir * (gHalfX + 0.005), gFloorY + 3.05, wz);
      win.rotation.y = xDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      extTrim.add(win);
    }
  }

  // North Rear Wall: 4 grand Ankhi-Jhya windows + 2 central sculpted golden Dhyani Buddha niches
  for (const sx of [-1, 1]) {
    for (const wx of [5.7, 9.5]) {
      const win = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 1.26, showSideEars: true });
      win.position.set(sx * wx, gFloorY + 3.05, c.gompaMinZ - 0.005);
      win.rotation.y = Math.PI;
      extTrim.add(win);
    }
    const nicheFrame = new THREE.Mesh(
      createUvScaledBox(1.52, 2.02, 0.26, 0.7, 1.0),
      teak,
    );
    nicheFrame.position.set(sx * 1.9, gFloorY + 3.05, c.gompaMinZ - 0.12);
    const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.68, 0.08), vermilion);
    nicheBack.position.set(sx * 1.9, gFloorY + 3.05, c.gompaMinZ - 0.22);
    const nicheBuddha = buildSculptedDhyaniBuddha(mats, {
      scale: 1.18,
      reliefFlattenZ: 0.72,
      includePrabhamandala: true,
    });
    nicheBuddha.position.set(sx * 1.9, gFloorY + 2.38, c.gompaMinZ - 0.25);
    nicheBuddha.rotation.y = Math.PI;
    extTrim.add(nicheFrame, nicheBack, nicheBuddha);
  }
  markSubtreeNonCollidable(extTrim);
  staticGroup.add(extTrim);

  // =========================================================================
  // 4. MONUMENTAL SOUTH ENTRANCE PORTICO, TORANA & OPEN KHAAPA DOORS
  // =========================================================================
  const portico = new THREE.Group();
  const porticoZ = c.gompaMaxZ + 2.25; // -33.25
  const porticoColTopY = gFloorY + 4.35; // 4.90

  // Two monumental turned red-lacquered Portico Columns strictly outside stair corridor (x = ±2.95)
  for (const sx of [-1, 1]) {
    const px = sx * 2.95;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.76), basalt);
    ped.position.set(px, plazaY + 0.76, porticoZ);
    const pedCap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.10, 0.82), gold);
    pedCap.position.set(px, plazaY + 1.02, porticoZ);
    const shaft = new THREE.Mesh(mCache.porticoColShaftGeo, vermilion);
    shaft.position.set(px, plazaY + 1.06, porticoZ);
    shaft.castShadow = true;

    const neckGold = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 20), gold);
    neckGold.rotation.x = Math.PI * 0.5;
    neckGold.position.set(px, porticoColTopY - 0.18, porticoZ);

    // 4-way stepped Tibetan Ka-zhu column bracket capital
    const cap1 = new THREE.Mesh(createUvScaledBox(1.16, 0.18, 0.72, 0.6, 0.2), teak);
    cap1.position.set(px, porticoColTopY - 0.04, porticoZ);
    const cap2 = new THREE.Mesh(createUvScaledBox(0.74, 0.16, 1.18, 0.4, 0.4), vermilion);
    cap2.position.set(px, porticoColTopY + 0.11, porticoZ);
    portico.add(ped, pedCap, shaft, neckGold, cap1, cap2);

    // Side lintel tie beams connecting portico columns back to main front wall at y = porticoColTopY + 0.18
    const sideBeam = new THREE.Mesh(
      createUvScaledBox(0.36, 0.34, 2.38, 0.4, 0.8),
      vermilion,
    );
    sideBeam.position.set(px, porticoColTopY + 0.28, c.gompaMaxZ + 1.14);
    portico.add(sideBeam);

    // Hanging Brass Sukunda Temple Lantern under Portico Eaves (y = 4.25m, high above head!)
    const lantern = buildGateHangingLantern(0.46, mats);
    lantern.scale.setScalar(1.12);
    lantern.position.set(sx * 2.25, porticoColTopY + 0.12, porticoZ - 0.15);
    portico.add(lantern);

    // Ornate Gilded Cylindrical Gyaltsen Banner flanking Portico Roof Corners
    const pBanner = buildGyaltsenVictoryBanner(mats, 0.85);
    pBanner.position.set(sx * 3.55, porticoColTopY + 0.62, porticoZ + 0.88);
    portico.add(pBanner);
  }

  // Carved Portico Front Cross-Architrave + Projecting Dhalin Joists (strictly y >= gFloorY + 4.25!)
  const porticoBeam = new THREE.Mesh(
    createUvScaledBox(7.2, 0.38, 0.52, 2.4, 0.4),
    teak,
  );
  porticoBeam.position.set(0, porticoColTopY + 0.28, porticoZ);
  const porticoFrieze = new THREE.Mesh(
    createUvScaledBox(7.4, 0.24, 0.58, 2.8, 0.3),
    frieze,
  );
  porticoFrieze.position.set(0, porticoColTopY + 0.54, porticoZ);
  portico.add(porticoBeam, porticoFrieze);

  // Portico Concave Copper-and-Jhingati Pagoda Canopy Roof
  const porticoRoof = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(4.15, 1.75, 1.65, 0.42, 1.28, 0.20, 14, 6),
    mats.gildedCopperMat,
  );
  porticoRoof.position.set(0, porticoColTopY + 0.66, c.gompaMaxZ + 1.48);
  porticoRoof.castShadow = true;
  portico.add(porticoRoof);

  for (let i = -3; i <= 3; i++) {
    const strut = buildTibetanTundalStrut(0.92, mats);
    strut.position.set(i * 1.05, porticoColTopY + 0.14, porticoZ + 0.22);
    strut.rotation.x = 0.86;
    portico.add(strut);
  }
  for (const sx of [-1, 1]) {
    const bell = buildDetailedKinkiniBellAssembly(mats, 1.22);
    bell.position.set(sx * 3.92, porticoColTopY + 0.84, c.gompaMaxZ + 3.04);
    portico.add(bell);
  }

  // Projecting Gilded Tibetan Torana Pediment over Portico Front (y >= gFloorY + 4.9)
  const porticoTorana = buildTibetanToranaPediment(0.88, mats, { dormerDepth: 0.92 });
  porticoTorana.position.set(0, porticoColTopY + 0.66, porticoZ + 0.82);
  portico.add(porticoTorana);

  // Non-Stretched Layered Portal Door Frame, Lintel, Swung-Open Khaapa Doors & Top Silk Valance
  const doorTopY = gFloorY + 3.85;
  const doorHeaderTeak = new THREE.Mesh(
    createUvScaledBox(c.gompaDoorHalfX * 2 + 0.72, 0.34, wallThick + 0.32, 1.8, 0.35),
    teak,
  );
  doorHeaderTeak.position.set(0, doorTopY + 0.14, c.gompaMaxZ - wallThick * 0.5);
  const doorHeaderFrieze = new THREE.Mesh(
    createUvScaledBox(c.gompaDoorHalfX * 2 + 0.62, 0.36, wallThick + 0.38, 2.2, 0.4),
    frieze,
  );
  doorHeaderFrieze.position.set(0, doorTopY + 0.48, c.gompaMaxZ - wallThick * 0.5);
  const doorHeaderCap = new THREE.Mesh(
    new THREE.BoxGeometry(c.gompaDoorHalfX * 2 + 0.82, 0.14, wallThick + 0.46),
    gold,
  );
  doorHeaderCap.position.set(0, doorTopY + 0.72, c.gompaMaxZ - wallThick * 0.5);
  // Draped 5-color silk Che-pur entrance valance hung cleanly at top of portal (y >= gFloorY + 3.45!)
  const portalValance = new THREE.Mesh(
    createUvScaledBox(c.gompaDoorHalfX * 2 - 0.12, 0.42, 0.06, 2.4, 0.6),
    mats.harmikaCrimsonValanceMat,
  );
  portalValance.position.set(0, doorTopY - 0.18, c.gompaMaxZ + 0.08);
  portico.add(doorHeaderTeak, doorHeaderFrieze, doorHeaderCap, portalValance);

  // Swung-Open Carved & Brass-Studded Crimson Monastery Khaapa Doors inside doorway jambs
  for (const sx of [-1, 1]) {
    const doorJamb = new THREE.Mesh(
      createUvScaledBox(0.28, 3.85, wallThick + 0.24, 0.4, 1.8),
      teak,
    );
    doorJamb.position.set(sx * (c.gompaDoorHalfX + 0.12), gFloorY + 1.925, c.gompaMaxZ - wallThick * 0.5);
    const doorColonnette = new THREE.Mesh(gCache.winColonnetteGeo, vermilion);
    doorColonnette.scale.set(1.8, 3.55, 1.8);
    doorColonnette.position.set(sx * (c.gompaDoorHalfX + 0.16), gFloorY + 0.08, c.gompaMaxZ + 0.12);
    portico.add(doorJamb, doorColonnette);

    const doorLeafPivot = new THREE.Group();
    doorLeafPivot.position.set(sx * (c.gompaDoorHalfX - 0.04), gFloorY + 0.02, c.gompaMaxZ - 0.18);
    // Open inward cleanly against side corridor, keeping |x| <= 2.0m clear!
    doorLeafPivot.rotation.y = sx * 1.46;

    const leafH = 3.72;
    const leafW = 1.98;
    const leafFrame = new THREE.Mesh(createUvScaledBox(leafW, leafH, 0.11, 0.9, 1.6), teak);
    leafFrame.position.set(-sx * (leafW * 0.5), leafH * 0.5, 0);
    const leafPanel = new THREE.Mesh(
      createUvScaledBox(leafW - 0.34, leafH - 0.42, 0.13, 0.9, 1.6),
      vermilion,
    );
    leafPanel.position.set(-sx * (leafW * 0.5), leafH * 0.5, 0);
    doorLeafPivot.add(leafFrame, leafPanel);

    // Brass bosses + ring knocker on visible inner/outer leaf faces
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 3; col++) {
        for (const zFace of [-0.075, 0.075]) {
          const boss = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), brightGold);
          boss.position.set(
            -sx * (0.38 + col * 0.58),
            0.52 + r * 0.88,
            zFace,
          );
          doorLeafPivot.add(boss);
        }
      }
    }
    const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 14), brightGold);
    knocker.position.set(-sx * (leafW * 0.72), 1.55, 0.09);
    doorLeafPivot.add(knocker);
    portico.add(doorLeafPivot);
  }
  markSubtreeNonCollidable(portico);
  staticGroup.add(portico);

  // =========================================================================
  // 5. TWO-TIERED CONCAVE PAGODA ROOFS, UNDER-EAVE TUNDAL STRUTS & CLERESTORY
  // =========================================================================
  const roofGroup = new THREE.Group();
  const roof1Y = gFloorY + wallH; // 6.75m
  const r1OutX = gHalfX + 1.85; // 13.35m
  const r1OutZ = gHalfZ + 1.85; // 9.85m
  const r1InX = 7.65;
  const r1InZ = 5.05;
  const r1H = 2.38;

  const gRoof1 = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(r1OutX, r1OutZ, r1InX, r1InZ, r1H, 0.32, 24, 16),
    mats.jhingatiRoofMat,
  );
  gRoof1.position.set(0, roof1Y, gz);
  gRoof1.castShadow = true;
  gRoof1.receiveShadow = true;
  roofGroup.add(gRoof1);

  // Gilded Copper Eave Fascia Border & Corner Flame Finials + Hanging Kinkini Wind-Bells on Roof 1
  const r1EaveT = Math.max(0.036, Math.min(0.095, r1OutZ * 0.08));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const v = (i / 14) * 0.965;
        const hx = THREE.MathUtils.lerp(r1InX, r1OutX, v);
        const hz = THREE.MathUtils.lerp(r1InZ, r1OutZ, v);
        const surfY =
          r1EaveT +
          (r1H - r1EaveT) * (1 - Math.pow(v, 0.74)) +
          Math.pow(v, 1.75) * 0.32;
        hipPts.push(new THREE.Vector3(sx * hx, roof1Y + surfY + 0.02, gz + sz * hz));
      }
      const hip = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 22, 0.075, 10, false),
        gold,
      );
      const ex = sx * (r1OutX - 0.14);
      const ez = gz + sz * (r1OutZ - 0.14);
      const cornerFlame = new THREE.Mesh(gCache.flameGeo, brightGold);
      cornerFlame.scale.set(1.85, 2.15, 1.85);
      cornerFlame.position.set(ex, roof1Y + 0.44, ez);
      cornerFlame.rotation.z = -sx * 0.44;
      cornerFlame.rotation.x = sz * 0.44;

      const bell = buildDetailedKinkiniBellAssembly(mats, 1.48);
      bell.position.set(sx * (r1OutX - 0.24), roof1Y + 0.24, gz + sz * (r1OutZ - 0.24));
      roofGroup.add(hip, cornerFlame, bell);
    }
  }

  // 32 Sculpted Diagonal Tundal Strut Brackets bracing all 4 lower roof eaves
  for (let i = 0; i < 9; i++) {
    const sx = ((i + 0.5) / 9 - 0.5) * (gHalfX * 2 - 2.6);
    for (const zDir of [-1, 1]) {
      if (zDir > 0 && Math.abs(sx) < 3.4) continue; // clear above portico roof
      const cGroup = new THREE.Group();
      cGroup.position.set(sx, roof1Y - 0.84, gz + zDir * (gHalfZ + 0.02));
      if (zDir < 0) cGroup.rotation.y = Math.PI;
      const strut = buildTibetanTundalStrut(1.16, mats);
      strut.rotation.x = 0.88;
      cGroup.add(strut);
      roofGroup.add(cGroup);
    }
  }
  for (let j = 0; j < 7; j++) {
    const sz = ((j + 0.5) / 7 - 0.5) * (gDepth - 2.4);
    for (const xDir of [-1, 1]) {
      const cGroup = new THREE.Group();
      cGroup.position.set(xDir * (gHalfX + 0.02), roof1Y - 0.84, gz + sz);
      cGroup.rotation.y = xDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const strut = buildTibetanTundalStrut(1.16, mats);
      strut.rotation.x = 0.88;
      cGroup.add(strut);
      roofGroup.add(cGroup);
    }
  }

  // Monumental Dharmachakra & Twin Golden Deer Crest + Flanking Gyaltsen Victory Standards above South Eave
  const crestZ = gz + gHalfZ - 1.55;
  const crestBaseY = roof1Y + 1.05;
  const crestPlinth = new THREE.Mesh(
    createUvScaledBox(3.12, 0.72, 0.92, 1.5, 0.4),
    bronze,
  );
  crestPlinth.position.set(0, crestBaseY, crestZ);
  const crestCap = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.10, 1.02), gold);
  crestCap.position.set(0, crestBaseY + 0.40, crestZ);
  const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 1.18);
  dharmaCrest.position.set(0, crestBaseY + 0.45, crestZ);
  roofGroup.add(crestPlinth, crestCap, dharmaCrest);

  for (const sx of [-1, 1]) {
    const gyalPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.75, 0.68), bronze);
    gyalPlinth.position.set(sx * 3.15, crestBaseY, crestZ);
    const gyal = buildGyaltsenVictoryBanner(mats, 1.08);
    gyal.position.set(sx * 3.15, crestBaseY + 0.37, crestZ);
    roofGroup.add(gyalPlinth, gyal);
  }

  // Articulated White-Stucco Upper Clerestory Hall (15.4m x 10.2m, y = 8.45 .. 11.15)
  const upperBaseY = roof1Y + r1H - 0.35; // 8.78m
  const upperW = 15.4;
  const upperD = 10.2;
  const upperH = 2.48;

  const upperSaddle = new THREE.Mesh(
    createUvScaledBox(upperW + 0.32, 0.46, upperD + 0.32, 3.2, 0.4),
    teak,
  );
  upperSaddle.position.set(0, upperBaseY - 0.14, gz);

  const gUpper = new THREE.Mesh(
    createUvScaledBox(upperW, upperH, upperD, 3.6, 1.2),
    mats.whiteStuccoMat,
  );
  gUpper.position.set(0, upperBaseY + upperH * 0.5, gz);
  gUpper.castShadow = true;

  const upperRedFrieze = new THREE.Mesh(
    createUvScaledBox(upperW + 0.28, 0.44, upperD + 0.28, 4.2, 0.4),
    frieze,
  );
  upperRedFrieze.position.set(0, upperBaseY + upperH - 0.22, gz);
  roofGroup.add(upperSaddle, gUpper, upperRedFrieze);

  // Clerestory Corner Pilasters & 10 Glowing Ankhi-Jhya Lattice Windows
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const upPil = new THREE.Mesh(
        createUvScaledBox(0.32, upperH - 0.12, 0.32, 0.3, 1.2),
        vermilion,
      );
      upPil.position.set(sx * (upperW * 0.5 - 0.04), upperBaseY + upperH * 0.5, gz + sz * (upperD * 0.5 - 0.04));
      roofGroup.add(upPil);
    }
  }
  for (const wx of [-4.4, 0, 4.4]) {
    for (const zDir of [-1, 1]) {
      const cWin = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.88, showSideEars: false });
      cWin.position.set(wx, upperBaseY + 1.12, gz + zDir * (upperD * 0.5 + 0.006));
      if (zDir < 0) cWin.rotation.y = Math.PI;
      roofGroup.add(cWin);
    }
  }
  for (const wz of [-2.4, 2.4]) {
    for (const xDir of [-1, 1]) {
      const cWin = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.88, showSideEars: false });
      cWin.position.set(xDir * (upperW * 0.5 + 0.006), upperBaseY + 1.12, gz + wz);
      cWin.rotation.y = xDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      roofGroup.add(cWin);
    }
  }

  // Upper Gilded Copper Concave Pagoda Roof + Triple Gajur Finials
  const roof2Y = upperBaseY + upperH; // 11.26m
  const r2OutX = 10.8;
  const r2OutZ = 7.4;
  const r2InX = 4.0;
  const r2InZ = 1.65;
  const r2H = 2.62;

  const gRoof2 = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(r2OutX, r2OutZ, r2InX, r2InZ, r2H, 0.34, 20, 12),
    gold,
  );
  gRoof2.position.set(0, roof2Y, gz);
  gRoof2.castShadow = true;
  roofGroup.add(gRoof2);

  // Under-eave upper Tundal struts + corner flame finials & Kinkini bells on Roof 2
  for (const sx of [-5.6, -2.2, 2.2, 5.6]) {
    for (const zDir of [-1, 1]) {
      const cg = new THREE.Group();
      cg.position.set(sx, roof2Y - 0.62, gz + zDir * (upperD * 0.5 + 0.02));
      if (zDir < 0) cg.rotation.y = Math.PI;
      const st = buildTibetanTundalStrut(0.92, mats);
      st.rotation.x = 0.86;
      cg.add(st);
      roofGroup.add(cg);
    }
  }
  const r2EaveT = Math.max(0.036, Math.min(0.095, r2OutZ * 0.08));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts2: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) {
        const v = (i / 12) * 0.965;
        const hx = THREE.MathUtils.lerp(r2InX, r2OutX, v);
        const hz = THREE.MathUtils.lerp(r2InZ, r2OutZ, v);
        const surfY =
          r2EaveT +
          (r2H - r2EaveT) * (1 - Math.pow(v, 0.74)) +
          Math.pow(v, 1.75) * 0.34;
        hipPts2.push(new THREE.Vector3(sx * hx, roof2Y + surfY + 0.02, gz + sz * hz));
      }
      const hip2 = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts2), 18, 0.062, 8, false),
        bronze,
      );
      const flame2 = new THREE.Mesh(gCache.flameGeo, brightGold);
      flame2.scale.set(1.55, 1.75, 1.55);
      flame2.position.set(sx * (r2OutX - 0.14), roof2Y + 0.44, gz + sz * (r2OutZ - 0.14));
      flame2.rotation.z = -sx * 0.44;
      flame2.rotation.x = sz * 0.44;

      const bell2 = buildDetailedKinkiniBellAssembly(mats, 1.28);
      bell2.position.set(sx * (r2OutX - 0.22), roof2Y + 0.22, gz + sz * (r2OutZ - 0.22));
      roofGroup.add(hip2, flame2, bell2);
    }
  }

  // Heavy Golden Roof Spine Beam + Central & Flanking Gajurs + Ridge Gyaltsens
  const ridgeBar = new THREE.Mesh(
    createUvScaledBox(r2InX * 2 + 0.5, 0.24, 0.44, 2.5, 0.3),
    bronze,
  );
  ridgeBar.position.set(0, roof2Y + r2H + 0.10, gz);
  roofGroup.add(ridgeBar);

  const gGajur = buildTibetanGoldenGajur(2.15, 0.38, brightGold, bronze, turq);
  gGajur.position.set(0, roof2Y + r2H + 0.20, gz);
  roofGroup.add(gGajur);

  for (const sx of [-1, 1]) {
    const sideGajur = buildTibetanGoldenGajur(1.30, 0.24, gold, bronze, coral);
    sideGajur.position.set(sx * 3.15, roof2Y + r2H + 0.20, gz);
    const ridgeBanner = buildGyaltsenVictoryBanner(mats, 0.72);
    ridgeBanner.position.set(sx * 1.55, roof2Y + r2H + 0.20, gz);
    roofGroup.add(sideGajur, ridgeBanner);
  }
  markSubtreeNonCollidable(roofGroup);
  staticGroup.add(roofGroup);

  // =========================================================================
  // 6. HYPER-DETAILED INTERIOR: INLAID FLOOR CARPETS, COFFERED CEILING & CANOPY
  // =========================================================================
  const interior = new THREE.Group();

  // Crimson & Gold Woven Ceremonial Aisle Runner + West & East Sanctuary Carpets
  const centerCarpet = new THREE.Mesh(
    createUvScaledBox(3.45, 0.014, 10.4, 2.0, 4.5),
    brocade,
  );
  centerCarpet.position.set(0, gFloorY + 0.007, -41.0);
  centerCarpet.receiveShadow = true;
  for (const sx of [-1, 1]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.016, 10.42), gold);
    trim.position.set(sx * 1.72, gFloorY + 0.008, -41.0);
    interior.add(trim);
  }

  const altarCarpet = new THREE.Mesh(
    createUvScaledBox(9.2, 0.014, 2.65, 4.0, 1.5),
    brocade,
  );
  altarCarpet.position.set(0, gFloorY + 0.007, -46.8);
  altarCarpet.receiveShadow = true;

  const westMonkCarpet = new THREE.Mesh(
    createUvScaledBox(3.6, 0.014, 10.6, 2.0, 4.5),
    mats.harmikaCrimsonValanceMat,
  );
  westMonkCarpet.position.set(-8.6, gFloorY + 0.007, -43.5);
  westMonkCarpet.receiveShadow = true;

  const wheelCarpet = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.48, 0.014, 24),
    brocade,
  );
  wheelCarpet.position.set(7.6, gFloorY + 0.007, -43.0);
  wheelCarpet.receiveShadow = true;
  interior.add(centerCarpet, altarCarpet, westMonkCarpet, wheelCarpet);

  // Interior Crimson Wainscot Dado & Carved Timber Paneling + 10 Framed Silk Thangkas
  const intDadoH = 1.28;
  const buildInteriorWallTrim = (
    cx: number,
    cz: number,
    len: number,
    rotY: number,
    hasCenterGap = false,
  ) => {
    const wg = new THREE.Group();
    wg.position.set(cx, gFloorY, cz);
    wg.rotation.y = rotY;
    if (hasCenterGap) {
      for (const sx of [-1, 1]) {
        const subLen = len * 0.5 - 2.35;
        const subX = sx * (2.35 + subLen * 0.5);
        const wainscot = new THREE.Mesh(createUvScaledBox(subLen, intDadoH, 0.06, 2.0, 0.6), vermilion);
        wainscot.position.set(subX, intDadoH * 0.5, 0.03);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(subLen, 0.09, 0.09), gold);
        rail.position.set(subX, intDadoH + 0.045, 0.045);
        wg.add(wainscot, rail);
      }
    } else {
      const wainscot = new THREE.Mesh(createUvScaledBox(len, intDadoH, 0.06, 5.0, 0.6), vermilion);
      wainscot.position.set(0, intDadoH * 0.5, 0.03);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.09), gold);
      rail.position.set(0, intDadoH + 0.045, 0.045);
      wg.add(wainscot, rail);
    }
    interior.add(wg);
  };
  buildInteriorWallTrim(0, c.gompaMinZ + wallThick, gHalfX * 2 - wallThick * 2, 0, false);
  buildInteriorWallTrim(0, c.gompaMaxZ - wallThick, gHalfX * 2 - wallThick * 2, Math.PI, true);
  buildInteriorWallTrim(-gHalfX + wallThick, gz, gDepth - wallThick * 2, Math.PI * 0.5, false);
  buildInteriorWallTrim(gHalfX - wallThick, gz, gDepth - wallThick * 2, -Math.PI * 0.5, false);

  // Framed Interior Silk Thangkas hung between window bays along East, West, North & South wings
  const thangkaPlacements: Array<[number, number, number, number, number, number]> = [
    // [x, y, z, rotY, width, height]
    [-gHalfX + wallThick + 0.04, gFloorY + 3.25, -39.5, Math.PI * 0.5, 1.38, 2.24],
    [-gHalfX + wallThick + 0.04, gFloorY + 3.25, -43.5, Math.PI * 0.5, 1.38, 2.24],
    [-gHalfX + wallThick + 0.04, gFloorY + 3.25, -47.5, Math.PI * 0.5, 1.38, 2.24],
    [gHalfX - wallThick - 0.04, gFloorY + 3.25, -39.5, -Math.PI * 0.5, 1.38, 2.24],
    [gHalfX - wallThick - 0.04, gFloorY + 3.25, -43.5, -Math.PI * 0.5, 1.38, 2.24],
    [gHalfX - wallThick - 0.04, gFloorY + 3.25, -47.5, -Math.PI * 0.5, 1.38, 2.24],
    [-6.6, gFloorY + 3.35, c.gompaMinZ + wallThick + 0.04, 0, 1.56, 2.48],
    [6.6, gFloorY + 3.35, c.gompaMinZ + wallThick + 0.04, 0, 1.56, 2.48],
    [-5.55, gFloorY + 3.25, c.gompaMaxZ - wallThick - 0.04, Math.PI, 1.32, 2.18],
    [5.55, gFloorY + 3.25, c.gompaMaxZ - wallThick - 0.04, Math.PI, 1.32, 2.18],
  ];
  for (const [tx, ty, tz, rotY, tw, th] of thangkaPlacements) {
    const thangka = buildFramedMonasteryThangka(mats, tw, th);
    thangka.position.set(tx, ty, tz);
    thangka.rotation.y = rotY;
    interior.add(thangka);
  }

  // Coffered Tibetan Ceiling Girders, Gold Trim & Mandala Rosettes (y = gFloorY + 5.72 .. 6.18)
  const beamY = gFloorY + wallH - 0.24;
  for (const bx of [-9.2, -4.6, 0, 4.6, 9.2]) {
    const girderZ = new THREE.Mesh(
      createUvScaledBox(0.38, 0.44, gDepth - wallThick * 2, 0.4, 3.2),
      vermilion,
    );
    girderZ.position.set(bx, beamY, gz);
    const girderTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, gDepth - wallThick * 2), gold);
    girderTrim.position.set(bx, beamY - 0.22, gz);
    interior.add(girderZ, girderTrim);
  }
  for (const bz of [-48.2, -45.5, -43.0, -40.5, -37.8]) {
    const girderX = new THREE.Mesh(
      createUvScaledBox(gHalfX * 2 - wallThick * 2, 0.42, 0.36, 4.5, 0.4),
      vermilion,
    );
    girderX.position.set(0, beamY, bz);
    const girderXTrim = new THREE.Mesh(new THREE.BoxGeometry(gHalfX * 2 - wallThick * 2, 0.055, 0.40), gold);
    girderXTrim.position.set(0, beamY - 0.21, bz);
    interior.add(girderX, girderXTrim);
  }

  // Coffer Ceiling Planks & Octagonal Gilded Mandala Ceiling Rosettes
  const ceilingPlank = new THREE.Mesh(
    createUvScaledBox(gHalfX * 2 - wallThick * 2, 0.10, gDepth - wallThick * 2, 6.0, 4.5),
    deepTeak,
  );
  ceilingPlank.position.set(0, gFloorY + wallH - 0.04, gz);
  interior.add(ceilingPlank);

  for (const rx of [-6.9, -2.3, 2.3, 6.9]) {
    for (const rz of [-46.8, -44.2, -41.8, -39.1]) {
      const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.06, 8), gold);
      rosette.position.set(rx, gFloorY + wallH - 0.11, rz);
      const centerGem = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), turq);
      centerGem.scale.set(1, 0.45, 1);
      centerGem.position.set(rx, gFloorY + wallH - 0.14, rz);
      interior.add(rosette, centerGem);
    }
  }

  // Suspended Ceremonial Pleated Silk & Gold Dug Canopy Umbrella over Central Sanctuary Nave
  const dugY = gFloorY + wallH - 0.72;
  const dugCanopy = new THREE.Group();
  dugCanopy.position.set(0, dugY, -43.0);
  const dugTopDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.65, 0.42, 24),
    brocade,
  );
  dugTopDome.position.y = 0.21;
  const dugSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.72, 0.36, 24, 1, true),
    mats.pleatedBannerClothMat,
  );
  dugSkirt.position.y = -0.18;
  const dugRim = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.036, 8, 32), brightGold);
  dugRim.rotation.x = Math.PI * 0.5;
  dugRim.position.y = 0.0;
  dugCanopy.add(dugTopDome, dugSkirt, dugRim);
  for (let t = 0; t < 16; t++) {
    const a = (t / 16) * Math.PI * 2;
    const tas = buildTibetanSilkTassel(mats, 1.35, t % 2 === 0);
    tas.position.set(Math.cos(a) * 1.66, -0.36, Math.sin(a) * 1.66);
    dugCanopy.add(tas);
  }
  interior.add(dugCanopy);

  // 6 Suspended Ornate Hexagonal Monastery Temple Lanterns (high y >= 4.55m!)
  const chandelierSpots: Array<[number, number, number]> = [
    [-2.4, gFloorY + wallH - 0.25, -39.2],
    [2.4, gFloorY + wallH - 0.25, -39.2],
    [-2.4, gFloorY + wallH - 0.25, -43.2],
    [2.4, gFloorY + wallH - 0.25, -43.2],
    [-2.8, gFloorY + wallH - 0.25, -46.8],
    [2.8, gFloorY + wallH - 0.25, -46.8],
  ];
  for (const [lx, ly, lz] of chandelierSpots) {
    const lamp = buildGateHangingLantern(0.68, mats);
    lamp.scale.setScalar(1.32);
    lamp.position.set(lx, ly, lz);
    interior.add(lamp);
  }

  // =========================================================================
  // 7. FOUR MONUMENTAL TURNED LACQUER HALL COLUMNS (EXACT (±4.6, -40.5 / -45.5))
  // =========================================================================
  for (const px of [-4.6, 4.6]) {
    for (const pz of [-40.5, -45.5]) {
      const colGroup = new THREE.Group();
      colGroup.position.set(px, gFloorY, pz);

      const footStone = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.78), granite);
      footStone.position.y = 0.12;
      const footLotus = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.41, 0.22, 20), basalt);
      footLotus.position.y = 0.35;
      const shaft = new THREE.Mesh(mCache.colShaftGeo, vermilion);
      shaft.position.y = 0.46;
      shaft.castShadow = true;

      // Wrapped Ceremonial Silk Brocade Pillar Drape & Golden Belts
      const drapeCloth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.328, 0.338, 2.25, 20),
        brocade,
      );
      drapeCloth.position.y = 2.75;
      for (const dy of [1.68, 2.75, 3.84]) {
        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.024, 8, 22), brightGold);
        belt.rotation.x = Math.PI * 0.5;
        belt.position.y = dy;
        colGroup.add(belt);
      }

      // Elaborate 4-Way Carved Ka-zhu Tibetan Double-Bracket Capital
      const capBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.20, 0.82), gold);
      capBase.position.y = 4.96;
      const capCrossX = new THREE.Mesh(createUvScaledBox(1.86, 0.26, 0.64, 0.8, 0.2), teak);
      capCrossX.position.y = 5.20;
      const capCrossZ = new THREE.Mesh(createUvScaledBox(0.64, 0.26, 1.86, 0.4, 0.8), vermilion);
      capCrossZ.position.y = 5.46;
      const capTopGold = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.12), gold);
      capTopGold.position.y = 5.66;

      // Hanging Silk Pillar Thangka facing the center sanctuary nave
      const inwardSign = px < 0 ? 1 : -1;
      const pillarThangka = buildFramedMonasteryThangka(mats, 0.82, 1.56);
      pillarThangka.position.set(inwardSign * 0.38, 3.15, 0);
      pillarThangka.rotation.y = inwardSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

      // Hanging Cylindrical Che-pur Brocade Banner attached high on inward bracket arm
      const chePurArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 8), gold);
      chePurArm.rotation.z = Math.PI * 0.5;
      chePurArm.position.set(inwardSign * 0.62, 4.92, 0);
      const chePurCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 1.18, 16),
        mats.pleatedBannerClothMat,
      );
      chePurCylinder.position.set(inwardSign * 0.86, 4.24, 0);
      const chePurCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 14), brightGold);
      chePurCap.position.set(inwardSign * 0.86, 4.88, 0);

      colGroup.add(
        footStone,
        footLotus,
        shaft,
        drapeCloth,
        capBase,
        capCrossX,
        capCrossZ,
        capTopGold,
        pillarThangka,
        chePurArm,
        chePurCylinder,
        chePurCap,
      );
      interior.add(colGroup);
    }
  }

  // =========================================================================
  // 8. TOWERING SHAKYAMUNI, GURU RINPOCHE & CHENREZIG GOLDEN ALTAR SANCTUARY
  // =========================================================================
  const altarZ = -49.25;
  const altarBaseY = gFloorY;
  const altarGroup = new THREE.Group();

  // Multi-Tiered Carved Lacquer & Gold Tibetan Seng-tri (Lion Throne) Altar Platform
  const altarTier1 = new THREE.Mesh(
    createUvScaledBox(8.56, 0.72, 2.74, 3.5, 0.6),
    vermilion,
  );
  altarTier1.position.set(0, altarBaseY + 0.36, altarZ);
  altarTier1.castShadow = true;
  altarTier1.receiveShadow = true;

  const altarTier1Trim = new THREE.Mesh(new THREE.BoxGeometry(8.66, 0.08, 2.82), gold);
  altarTier1Trim.position.set(0, altarBaseY + 0.74, altarZ);

  const altarTier2 = new THREE.Mesh(
    createUvScaledBox(8.18, 0.44, 2.16, 3.2, 0.4),
    teak,
  );
  altarTier2.position.set(0, altarBaseY + 0.98, altarZ - 0.14);
  altarTier2.castShadow = true;

  const altarTier2Trim = new THREE.Mesh(new THREE.BoxGeometry(8.28, 0.075, 2.24), brightGold);
  altarTier2Trim.position.set(0, altarBaseY + 1.22, altarZ - 0.14);

  // Draped Crimson Brocade Altar Frontals with Golden Medallions & Fringe Tassels
  const frontalCloth = new THREE.Mesh(
    createUvScaledBox(7.85, 0.66, 0.04, 4.2, 0.6),
    brocade,
  );
  frontalCloth.position.set(0, altarBaseY + 0.40, altarZ + 1.39);
  for (let m = -3; m <= 3; m++) {
    const med = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 18), brightGold);
    med.position.set(m * 1.05, altarBaseY + 0.42, altarZ + 1.42);
    const gem = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      m % 2 === 0 ? turq : coral,
    );
    gem.scale.set(1, 1, 0.55);
    gem.position.set(m * 1.05, altarBaseY + 0.42, altarZ + 1.425);
    altarGroup.add(med, gem);
  }
  for (let t = -10; t <= 10; t++) {
    const tas = buildTibetanSilkTassel(mats, 1.15, t % 2 === 0);
    tas.position.set(t * 0.36, altarBaseY + 0.07, altarZ + 1.41);
    altarGroup.add(tas);
  }

  // Carved Golden Reredos Shrine Niche & Torana Arch Canopy behind Main Shakyamuni
  for (const sx of [-1, 1]) {
    const reredosCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.85, 14), gold);
    reredosCol.position.set(sx * 1.65, altarBaseY + 3.15, altarZ - 0.85);
    const sideDivCol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 3.25, 12), vermilion);
    sideDivCol.position.set(sx * 3.72, altarBaseY + 2.85, altarZ - 0.85);
    altarGroup.add(reredosCol, sideDivCol);
  }
  const reredosBackPanel = new THREE.Mesh(
    createUvScaledBox(7.85, 3.65, 0.18, 3.2, 1.6),
    vermilion,
  );
  reredosBackPanel.position.set(0, altarBaseY + 3.05, altarZ - 1.02);
  const reredosCanopy = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(2.35, 0.88, 1.15, 0.25, 0.85, 0.12, 12, 5),
    gold,
  );
  reredosCanopy.position.set(0, altarBaseY + 4.95, altarZ - 0.45);
  const reredosTorana = buildTibetanToranaPediment(0.68, mats, { dormerDepth: 0.42 });
  reredosTorana.position.set(0, altarBaseY + 4.25, altarZ - 0.18);
  altarGroup.add(reredosBackPanel, reredosCanopy, reredosTorana);

  // 3 Monumental Golden Deities seated in Padmasana with Sculpted Prabhamandala Glory Arches
  const buildAltarDeity = (bx: number, scale: number) => {
    const fig = buildSculptedDhyaniBuddha(mats, {
      scale: scale * 2.80,
      reliefFlattenZ: 1.0,
      includePrabhamandala: true,
    });
    fig.position.set(bx, altarBaseY + 1.25, altarZ - 0.18);
    altarGroup.add(fig);
  };
  buildAltarDeity(0, 1.38); // Center Shakyamuni Buddha
  buildAltarDeity(-2.45, 0.96); // Guru Rinpoche (Padmasambhava)
  buildAltarDeity(2.45, 0.96); // Chenrezig (Avalokiteshvara)

  // Ritual Altar Offerings on Altar Tier 1 Shelf (y = altarBaseY + 0.78)
  const shelf1Y = altarBaseY + 0.78;
  const shelf1Z = altarZ + 1.02;
  // 7 Traditional Brass Ting Water Offering Bowls directly before Shakyamuni
  for (let b = -3; b <= 3; b++) {
    const bowl = new THREE.Mesh(mCache.tingBowlGeo, brass);
    bowl.position.set(b * 0.24, shelf1Y, shelf1Z);
    altarGroup.add(bowl);
  }
  // Flanking Sculpted Torma Offering Cones, Golden Mandala Tower & Ritual Bumpa Vase
  for (const sx of [-1, 1]) {
    const torma = new THREE.Mesh(mCache.tormaConeGeo, sx < 0 ? brocade : brightGold);
    torma.position.set(sx * 1.48, shelf1Y, shelf1Z);
    const tormaHalo = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 16), brightGold);
    tormaHalo.position.set(sx * 1.48, shelf1Y + 0.26, shelf1Z);
    altarGroup.add(torma, tormaHalo);
  }
  const mandalaOffering = new THREE.Mesh(mCache.mandalaBaseGeo, brightGold);
  mandalaOffering.position.set(-2.18, shelf1Y, shelf1Z);
  const bumpaOffering = new THREE.Mesh(mCache.bumpaVaseGeo, brass);
  bumpaOffering.position.set(2.18, shelf1Y, shelf1Z);
  const bumpaPeacockFeather = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 8), turq);
  bumpaPeacockFeather.position.set(2.18, shelf1Y + 0.42, shelf1Z);
  altarGroup.add(mandalaOffering, bumpaOffering, bumpaPeacockFeather);

  // Twin Flanking Cast-Bronze Dhupauri Incense Cauldrons beside Main Altar
  for (const sx of [-1, 1]) {
    const altarCauldron = buildMonumentalDhupauriCauldron(mats, 0.88);
    altarCauldron.staticParts.position.set(sx * 3.82, altarBaseY, altarZ + 1.65);
    altarCauldron.smokeNode.position.set(sx * 3.82, altarBaseY + 1.04, altarZ + 1.65);
    markSubtreeNonCollidable(altarCauldron.smokeNode);
    altarGroup.add(altarCauldron.staticParts);
    smokeNodes.push(altarCauldron.smokeNode);
  }

  // 3 Stepped Brass-and-Teak Butter Lamp Racks cradling all 108 Flickering Lamps!
  for (let row = 0; row < 3; row++) {
    const rackY = gFloorY + 0.89 + row * 0.16;
    const rackZ = -47.9 - row * 0.16;
    const rackBoard = new THREE.Mesh(new THREE.BoxGeometry(8.62, 0.032, 0.15), brass);
    rackBoard.position.set(0, rackY, rackZ);
    altarGroup.add(rackBoard);
    if (row === 0) {
      for (const lx of [-4.15, -2.08, 0, 2.08, 4.15]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 0.52), deepTeak);
        leg.position.set(lx, gFloorY + 0.44, -48.06);
        altarGroup.add(leg);
      }
    }
  }
  altarGroup.add(altarTier1, altarTier1Trim, altarTier2, altarTier2Trim, frontalCloth);
  markSubtreeNonCollidable(altarGroup);
  staticGroup.add(altarGroup);

  // =========================================================================
  // 9. CEREMONIAL HAMMERED BRONZE SINGING BOWL ALTAR TABLE (0, gFloorY, -46.8)
  // =========================================================================
  const bowlTableZ = -46.8;
  const bowlTableH = 0.78;
  const bowlTableGroup = new THREE.Group();
  bowlTableGroup.position.set(0, gFloorY, bowlTableZ);

  const btCore = new THREE.Mesh(createUvScaledBox(1.88, bowlTableH - 0.14, 0.82, 1.4, 0.5), vermilion);
  btCore.position.y = (bowlTableH - 0.14) * 0.5 + 0.08;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, bowlTableH - 0.04, 0.11), deepTeak);
      leg.position.set(sx * 0.94, (bowlTableH - 0.04) * 0.5, sz * 0.40);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.14), bronze);
      shoe.position.set(sx * 0.94, 0.03, sz * 0.40);
      bowlTableGroup.add(leg, shoe);
    }
  }
  const btTop = new THREE.Mesh(createUvScaledBox(2.14, 0.065, 1.02, 1.8, 0.8), teak);
  btTop.position.y = bowlTableH - 0.032;
  btTop.castShadow = true;
  btTop.receiveShadow = true;
  const btGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.022, 1.04), gold);
  btGoldTrim.position.y = bowlTableH - 0.068;
  const btRunner = new THREE.Mesh(createUvScaledBox(1.58, 0.016, 1.08, 1.2, 1.0), brocade);
  btRunner.position.y = bowlTableH + 0.008;
  const btFrontMed = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20), brightGold);
  btFrontMed.position.set(0, bowlTableH * 0.52, 0.425);
  const btFrontGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), turq);
  btFrontGem.scale.set(1, 1, 0.5);
  btFrontGem.position.set(0, bowlTableH * 0.52, 0.435);
  bowlTableGroup.add(btCore, btTop, btGoldTrim, btRunner, btFrontMed, btFrontGem);

  // Quilted crimson brocade ring cushion + 44-seg Hammered Bronze Singing Bowl + Suede Mallet
  const cushionRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.062, 16, 36),
    brocade,
  );
  cushionRing.rotation.x = Math.PI * 0.5;
  cushionRing.position.set(0, bowlTableH + 0.056, 0);
  const singingBowl = new THREE.Mesh(gCache.singingBowlGeo, brass);
  singingBowl.scale.setScalar(0.42);
  singingBowl.position.set(0, bowlTableH + 0.044, 0);
  singingBowl.castShadow = true;

  // 2-Piece Rosewood & Suede Striker Mallet resting beside bowl
  const malletWrap = new THREE.Group();
  malletWrap.position.set(0.56, bowlTableH + 0.044, 0.16);
  malletWrap.rotation.y = 0.25;
  malletWrap.rotation.z = -Math.PI * 0.5;
  malletWrap.scale.setScalar(1.35);
  const strikerHandle = new THREE.Mesh(gCache.strikerWoodHandleGeo, teak);
  const strikerSuede = new THREE.Mesh(gCache.strikerSuedeWrapGeo, mats.suedeLeatherMat);
  malletWrap.add(strikerHandle, strikerSuede);

  // Flanking Dorje + Ghanta ritual bell tray on left & miniature Choeme butter lamp on right
  const ghanta = new THREE.Mesh(gCache.ghantaBellGeo, brass);
  ghanta.scale.setScalar(1.18);
  ghanta.position.set(-0.62, bowlTableH + 0.016, 0.06);
  const tableLamp = buildDetailedChoemeButterLamp(mats, 0.95);
  tableLamp.position.set(0.68, bowlTableH + 0.016, -0.18);

  bowlTableGroup.add(cushionRing, singingBowl, malletWrap, ghanta, tableLamp);
  markSubtreeNonCollidable(bowlTableGroup);
  staticGroup.add(bowlTableGroup);

  // =========================================================================
  // 10. WEST WING MONASTIC ASSEMBLY & CHANTING BAY (x in [-9.8 .. -7.45])
  // =========================================================================
  const westWing = new THREE.Group();
  for (let row = 0; row < 4; row++) {
    const cz = -48.0 + row * 2.45;
    // Double-layered quilted crimson meditation cushion (Den)
    const matBase = new THREE.Mesh(
      createUvScaledBox(1.16, 0.14, 1.38, 0.8, 0.8),
      mats.crimsonCushionMat,
    );
    matBase.position.set(-8.95, gFloorY + 0.07, cz);
    const matTop = new THREE.Mesh(
      createUvScaledBox(1.02, 0.14, 1.24, 0.8, 0.8),
      brocade,
    );
    matTop.position.set(-8.95, gFloorY + 0.20, cz);
    const matTrim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.035, 1.28), gold);
    matTrim.position.set(-8.95, gFloorY + 0.145, cz);

    // Carved Tibetan Choktse Scripture Desk placed cleanly in front of cushion (east side facing altar/aisle)
    const desk = buildChoktseScriptureDesk(mats, 0.92, 0.42, 0.56, row);
    desk.position.set(-7.96, gFloorY, cz);
    desk.rotation.y = -Math.PI * 0.5;
    westWing.add(matBase, matTop, matTrim, desk);
  }

  // Ceremonial Standing Nga Monastery Frame Drum tucked cleanly behind chanting row (x = -9.62, z = -43.5)
  const ngaStand = new THREE.Group();
  ngaStand.position.set(-9.62, gFloorY, -43.5);
  const ngaBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.96), teak);
  ngaBase.position.y = 0.07;
  for (const sz of [-0.36, 0.36]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 1.24, 10), vermilion);
    post.position.set(0, 0.76, sz);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), brightGold);
    finial.position.set(0, 1.40, sz);
    ngaStand.add(post, finial);
  }
  const ngaDrumRim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 24), vermilion);
  ngaDrumRim.rotation.z = Math.PI * 0.5;
  ngaDrumRim.position.y = 1.05;
  const ngaDrumSkin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.39, 0.25, 24),
    mats.rolledParchmentSpiralMat,
  );
  ngaDrumSkin.rotation.z = Math.PI * 0.5;
  ngaDrumSkin.position.y = 1.05;
  ngaStand.add(ngaBase, ngaDrumRim, ngaDrumSkin);
  westWing.add(ngaStand);
  markSubtreeNonCollidable(westWing);
  staticGroup.add(westWing);

  // =========================================================================
  // 11. EAST WING GIANT FLOOR-TO-CEILING PRAYER WHEEL PAVILION (7.6, gFloorY, -43.0)
  // =========================================================================
  // Stationary 4-Post Carved Vermilion Canopy Housing strictly inside r <= 1.48m!
  const wheelHousing = new THREE.Group();
  wheelHousing.position.set(7.6, gFloorY, -43.0);
  const postOffset = 0.98; // hypot(0.98, 0.98) = 1.385m < 1.55m!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), basalt);
      pBase.position.set(sx * postOffset, 0.13, sz * postOffset);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 4.95, 12), vermilion);
      post.position.set(sx * postOffset, 2.72, sz * postOffset);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 14), gold);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(sx * postOffset, 4.45, sz * postOffset);
      wheelHousing.add(pBase, post, collar);
    }
  }
  const housingRingTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, 2.26), frieze);
  housingRingTop.position.y = 5.22;
  const housingValance = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.26, 2.32), brocade);
  housingValance.position.y = 4.96;
  const housingTopCap = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.12, 2.42), gold);
  housingTopCap.position.y = 5.38;
  const upperAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 12), bronze);
  upperAxle.position.y = 5.45;
  wheelHousing.add(housingRingTop, housingValance, housingTopCap, upperAxle);
  markSubtreeNonCollidable(wheelHousing);
  staticGroup.add(wheelHousing);

  // Spinning Ornate Giant Prayer Wheel (dynamicGroup, spins smoothly inside canopy)
  const giantWheelGroup = new THREE.Group();
  giantWheelGroup.position.set(7.6, gFloorY, -43.0);
  giantWheelGroup.userData.noMerge = true;
  giantWheelGroup.userData.prayerWheel = { angle: 0, velocity: 0.32 };

  const gwPedestal = new THREE.Mesh(mCache.giantWheelPedGeo, mats.mossyCarvedStoneMat);
  const gwDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 3.15, 32),
    mats.engravedManiBrassMat,
  );
  gwDrum.position.y = 2.18;
  gwDrum.castShadow = true;

  // Raised gilded relief collars, jewel cabochons & vertical sculpted ribs on giant drum
  for (const ry of [0.72, 1.45, 2.18, 2.91, 3.64]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.935, 0.038, 10, 32), brightGold);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    giantWheelGroup.add(band);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.048, 3.05, 0.048), gold);
    rib.position.set(Math.cos(a) * 0.925, 2.18, Math.sin(a) * 0.925);
    rib.rotation.y = -a;
    const gem = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      i % 2 === 0 ? turq : coral,
    );
    gem.position.set(Math.cos(a) * 0.955, 2.18, Math.sin(a) * 0.955);
    giantWheelGroup.add(rib, gem);
  }

  // Hand-crank push wheel ring at ergonomic pilgrim height (y = 1.05m)
  const pushRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.028, 8, 32), brightGold);
  pushRing.rotation.x = Math.PI * 0.5;
  pushRing.position.y = 1.05;
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), bronze);
    spoke.rotation.z = Math.PI * 0.5;
    spoke.rotation.y = -a;
    spoke.position.set(Math.cos(a) * 0.98, 1.05, Math.sin(a) * 0.98);
    giantWheelGroup.add(spoke);
  }

  const gwCap = new THREE.Mesh(mCache.giantWheelCrownGeo, gold);
  gwCap.position.y = 3.74;
  giantWheelGroup.add(gwPedestal, gwDrum, pushRing, gwCap);
  prayerWheelSpinners.push(giantWheelGroup);

  // =========================================================================
  // 12. 108 FLICKERING BUTTER LAMPS (INSTANCED MESH) + INTERIOR LIGHTING + HIT TARGET
  // =========================================================================
  const lampCount = 108;
  const lampCupsInst = new THREE.InstancedMesh(
    gCache.choemeLampGeo,
    mats.prayerWheelBrassMat,
    lampCount,
  );
  const lampFlamesInst = new THREE.InstancedMesh(
    gCache.flameGeo,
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
    const ly = gFloorY + 0.91 + row * 0.16;
    const lz = -47.9 - row * 0.16;

    dummy.position.set(lx, ly, lz);
    dummy.scale.set(0.68, 0.68, 0.68);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampCupsInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, ly + 0.095, lz);
    dummy.scale.set(0.42, 0.58, 0.42);
    dummy.updateMatrix();
    lampFlamesInst.setMatrixAt(i, dummy.matrix);
    flameOrigins.push({ x: lx, y: ly + 0.095, z: lz, phase: i * 0.37 });
  }
  lampCupsInst.instanceMatrix.needsUpdate = true;
  lampFlamesInst.instanceMatrix.needsUpdate = true;
  lampCupsInst.computeBoundingSphere();
  lampFlamesInst.computeBoundingSphere();

  const gompaLight = new THREE.PointLight(0xffb45a, 4.2, 24, 1.5);
  gompaLight.position.set(0, gFloorY + 4.4, -44.2);

  const gompaBowlHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  gompaBowlHitTarget.position.set(0, gFloorY + 1.05, -46.8);
  gompaBowlHitTarget.userData.noMerge = true;
  gompaBowlHitTarget.userData.nonCollidable = true;

  markSubtreeNonCollidable(interior);
  staticGroup.add(interior);

  return {
    staticGroup,
    giantWheelGroup,
    prayerWheelSpinners,
    lampCupsInst,
    lampFlamesInst,
    flameOrigins,
    gompaLight,
    gompaBowlHitTarget,
    smokeNodes,
  };
}
