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
import {
  getConcaveGheeMeniscusGeo,
  getFlameBodyShaderMat,
  getFlameCoreShaderMat,
  getRealisticMoltenGheeMat,
  getSacredTeardropFlameGeo,
  getSharedFlameRigParts,
  weldLatheSeamNormals,
} from './janakiMandirCraft';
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

  // Pleated cylindrical Gyaltsen (Tibetan Victory Banner) multi-tiered silk skirt (y = 0 .. 1.48)
  const gyaltsenBodyGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.245, 0.04),
        new THREE.Vector2(0.205, 0.28),
        new THREE.Vector2(0.255, 0.31),
        new THREE.Vector2(0.210, 0.62),
        new THREE.Vector2(0.262, 0.65),
        new THREE.Vector2(0.220, 0.96),
        new THREE.Vector2(0.270, 0.99),
        new THREE.Vector2(0.228, 1.28),
        new THREE.Vector2(0.265, 1.34),
        new THREE.Vector2(0.185, 1.44),
        new THREE.Vector2(0.01, 1.48),
      ],
      32,
    ),
    32,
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

interface GompaSculptMaterials {
  tormaCrimsonMat: THREE.MeshPhysicalMaterial;
  tormaSaffronMat: THREE.MeshPhysicalMaterial;
  butterCreamMat: THREE.MeshPhysicalMaterial;
  porcelainCupMat: THREE.MeshPhysicalMaterial;
  conchNacreMat: THREE.MeshPhysicalMaterial;
  conchInnerLipMat: THREE.MeshPhysicalMaterial;
  conchThroatMat: THREE.MeshStandardMaterial;
  mandalaRiceMat: THREE.MeshStandardMaterial;
  indigoSilkMat: THREE.MeshStandardMaterial;
  emeraldSilkMat: THREE.MeshStandardMaterial;
}

let cachedGompaSculptMats: GompaSculptMaterials | null = null;

function getGompaSculptMaterials(): GompaSculptMaterials {
  if (cachedGompaSculptMats) return cachedGompaSculptMats;
  cachedGompaSculptMats = {
    tormaCrimsonMat: new THREE.MeshPhysicalMaterial({
      color: 0xa61914,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
    }),
    tormaSaffronMat: new THREE.MeshPhysicalMaterial({
      color: 0xde7a14,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.44,
      clearcoatRoughness: 0.26,
    }),
    butterCreamMat: new THREE.MeshPhysicalMaterial({
      color: 0xfbf4e4,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.46,
      clearcoatRoughness: 0.24,
    }),
    porcelainCupMat: new THREE.MeshPhysicalMaterial({
      color: 0xf6f2e8,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
    conchNacreMat: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
      sheen: 0.52,
      sheenColor: new THREE.Color(0xffe0cf),
    }),
    conchInnerLipMat: new THREE.MeshPhysicalMaterial({
      color: 0xf2cab9,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.10,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xffdfd2),
    }),
    conchThroatMat: new THREE.MeshStandardMaterial({
      color: 0x3b1a10,
      roughness: 0.88,
      metalness: 0.02,
    }),
    mandalaRiceMat: new THREE.MeshStandardMaterial({
      color: 0xe6c87e,
      roughness: 0.88,
      metalness: 0.02,
    }),
    indigoSilkMat: new THREE.MeshStandardMaterial({
      color: 0x1d4094,
      roughness: 0.65,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    emeraldSilkMat: new THREE.MeshStandardMaterial({
      color: 0x156b43,
      roughness: 0.65,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  };
  return cachedGompaSculptMats;
}

function createSculptedConchBodyGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 72, 48);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const pearlCol = new THREE.Color(0xfcf7ec);
  const sutureCol = new THREE.Color(0xdecbb0);
  const blushCol = new THREE.Color(0xf1c2ae);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // u spans 0 (spire apex) .. 1 (anterior canal base)
    const u = (v.x + 1) * 0.5;
    const ang = Math.atan2(v.z, v.y);
    const radialSin = Math.hypot(v.y, v.z);
    const ny = radialSin > 1e-4 ? v.y / radialSin : 0;
    const nz = radialSin > 1e-4 ? v.z / radialSin : 0;

    // 4 smoothly terraced Turbinella spire whorls tapering cleanly into plump main body whorl
    const spireFade = 1 - THREE.MathUtils.smoothstep(u, 0.48, 0.72);
    const spiralPhase = u * 23.0 + ang;
    const whorlTerrace = (0.55 * Math.sin(spiralPhase) + 0.18 * Math.sin(spiralPhase * 2.0)) * spireFade;
    const sutureGroove = Math.pow(Math.max(0, -Math.sin(spiralPhase)), 2.2) * spireFade;
    const microGrowth = 0.016 * Math.cos(ang * 24.0 + u * 6.0) * Math.sin(u * Math.PI);

    // Classic plump pyriform Sankha profile: narrow stepped spire -> full rounded shoulder -> tapered canal
    const baseEnvelope = Math.pow(Math.sin(Math.pow(u, 0.78) * Math.PI * 0.94), 0.74);
    let r = 0.068 * baseEnvelope * (1.0 + 0.135 * whorlTerrace + microGrowth);
    if (u < 0.07) r = Math.max(0.008, r);

    const x = -0.148 + u * 0.222 - (1 - u) * 0.005 * Math.cos(ang);
    // Gentle organic outward lip flare cradling the right-side aperture
    const lipZone = THREE.MathUtils.smoothstep(u, 0.44, 0.62) * (1 - THREE.MathUtils.smoothstep(u, 0.80, 0.96));
    const lipFlare = lipZone * Math.max(0, nz) * 0.016;
    pos.setXYZ(i, x, ny * r * 0.91, nz * r * 0.96 + lipFlare);

    // Subtle ivory-nacre gradient: warm sandy suture depth + blush-apricot aperture shimmer
    cTmp.copy(pearlCol).lerp(sutureCol, sutureGroove * 0.72 + microGrowth * 1.4);
    const blushWeight = lipZone * THREE.MathUtils.smoothstep(nz, 0.35, 0.92);
    cTmp.lerp(blushCol, blushWeight * 0.75);
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createSculptedConchWingGeo(): THREE.BufferGeometry {
  // Smooth organic Ashtamangala repousse wing-shield flaring cleanly away from the conch aperture
  const s = new THREE.Shape();
  s.moveTo(-0.044, -0.044);
  s.bezierCurveTo(-0.052, -0.016, -0.048, 0.022, -0.028, 0.045);
  s.bezierCurveTo(-0.004, 0.064, 0.036, 0.060, 0.058, 0.032);
  s.bezierCurveTo(0.076, 0.008, 0.072, -0.026, 0.048, -0.044);
  s.bezierCurveTo(0.024, -0.060, -0.020, -0.060, -0.044, -0.044);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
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
  const gc = getBoudhaGateSharedCache();
  const sMats = getGompaSculptMaterials();
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const copper = mats.gildedCopperMat;
  const bronze = mats.agedBronzeMat;
  const brocade = mats.crimsonBrocadeMat;
  const saffron = mats.saffronSilkMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralCabochonMat;

  // Sculpted double-lotus Padmasana pedestal seated cleanly at y = 0
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.13, 16), bronze);
  plinth.position.y = 0.065;
  const plinthTrim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.018, 8, 24), gold);
  plinthTrim.rotation.x = Math.PI * 0.5;
  plinthTrim.position.y = 0.132;
  const lotusCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.12, 24), copper);
  lotusCore.position.y = 0.195;

  // 16 Sculpted gilded lotus petals + pearl beads ringing the pedestal lotus throne
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(gc.petalGeo, p % 2 === 0 ? gold : copper);
    petal.scale.setScalar(0.74);
    petal.position.set(Math.cos(a) * 0.22, 0.18, Math.sin(a) * 0.22);
    petal.rotation.y = -a + Math.PI * 0.5;
    petal.rotation.x = 0.34;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), gold);
    bead.position.set(Math.cos(a) * 0.245, 0.255, Math.sin(a) * 0.245);
    root.add(petal, bead);
  }

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 2.06, 14), copper);
  pole.position.y = 1.18;

  // Rich crimson damask tiered pleated banner skirt
  const skirt = new THREE.Mesh(g.gyaltsenBodyGeo, brocade);
  skirt.position.y = 0.36;

  // 5-Color Panchavarna pleated silk collar right beneath upper canopy
  const panchaMats = [sMats.indigoSilkMat, mats.snowLionMarbleMat, brocade, sMats.emeraldSilkMat, saffron];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.044, 0.16, 8),
      panchaMats[i % panchaMats.length],
    );
    rib.position.set(Math.cos(a) * 0.242, 1.78, Math.sin(a) * 0.242);
    rib.rotation.z = Math.cos(a) * 0.14;
    rib.rotation.x = -Math.sin(a) * 0.14;
    root.add(rib);
  }

  // Saffron-gold silk brocade flounce collars + hanging tasseled silk drops along each tier
  for (const [ry, rad] of [
    [0.67, 0.256],
    [1.01, 0.264],
    [1.35, 0.272],
    [1.68, 0.268],
  ] as const) {
    const flounceCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad + 0.014, 0.082, 32, 1, true),
      saffron,
    );
    flounceCollar.position.y = ry;
    const goldPipe = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.005, 0.014, 8, 32), gold);
    goldPipe.rotation.x = Math.PI * 0.5;
    goldPipe.position.y = ry + 0.040;
    const lowerPipe = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.013, 0.009, 6, 32), bronze);
    lowerPipe.rotation.x = Math.PI * 0.5;
    lowerPipe.position.y = ry - 0.040;
    root.add(flounceCollar, goldPipe, lowerPipe);

    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2 + ry;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), gold);
      knot.position.set(Math.cos(a) * (rad + 0.010), ry - 0.046, Math.sin(a) * (rad + 0.010));
      const drop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.018, 0.072, 8),
        t % 2 === 0 ? saffron : brocade,
      );
      drop.position.set(Math.cos(a) * (rad + 0.010), ry - 0.084, Math.sin(a) * (rad + 0.010));
      root.add(knot, drop);
    }
  }

  // 8 Curved cascading silk victory ribbons hugging the skirt tiers smoothly with pointed gold tips
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const pts = [
      new THREE.Vector3(cosA * 0.268, 1.72, sinA * 0.268),
      new THREE.Vector3(cosA * 0.285, 1.38, sinA * 0.285),
      new THREE.Vector3(cosA * 0.278, 0.98, sinA * 0.278),
      new THREE.Vector3(cosA * 0.270, 0.56, sinA * 0.270),
    ];
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.014, 6, false),
      s % 2 === 0 ? saffron : mats.crimsonCushionMat,
    );
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.045, 8), gold);
    tip.rotation.x = Math.PI;
    tip.position.set(cosA * 0.270, 0.538, sinA * 0.270);
    root.add(ribbon, tip);
  }

  // Ribbed Flared Gilded Parasol Canopy with Kinkini chime drops & Three-Jewel Flame Finial
  const canopyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.052, 28), bronze);
  canopyBase.position.y = 1.88;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.25, 28), copper);
  canopy.position.y = 2.02;
  const canopyGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.352, 0.016, 8, 32), gold);
  canopyGoldTrim.rotation.x = Math.PI * 0.5;
  canopyGoldTrim.position.y = 1.905;

  for (let r = 0; r < 12; r++) {
    const a = (r / 12) * Math.PI * 2;
    const ribPts = [
      new THREE.Vector3(Math.cos(a) * 0.055, 2.14, Math.sin(a) * 0.055),
      new THREE.Vector3(Math.cos(a) * 0.21, 2.02, Math.sin(a) * 0.21),
      new THREE.Vector3(Math.cos(a) * 0.352, 1.905, Math.sin(a) * 0.352),
    ];
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 8, 0.011, 6, false),
      gold,
    );
    const bellDrop = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 8), gold);
    bellDrop.position.set(Math.cos(a) * 0.34, 1.835, Math.sin(a) * 0.34);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), r % 2 === 0 ? turq : coral);
    gem.position.set(Math.cos(a) * 0.362, 1.885, Math.sin(a) * 0.362);
    root.add(rib, bellDrop, gem);
  }

  const finialLotus = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.052, 0.075, 16), gold);
  finialLotus.position.y = 2.17;
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), turq);
  finialOrb.position.y = 2.255;
  const finialCollar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 18), gold);
  finialCollar.rotation.x = Math.PI * 0.5;
  finialCollar.position.y = 2.31;
  const flame = new THREE.Mesh(gc.flameGeo, gold);
  flame.scale.set(1.05, 1.35, 1.05);
  flame.position.y = 2.41;

  root.add(
    plinth,
    plinthTrim,
    lotusCore,
    pole,
    skirt,
    canopyBase,
    canopy,
    canopyGoldTrim,
    finialLotus,
    finialOrb,
    finialCollar,
    flame,
  );
  root.scale.setScalar(scale);
  return root;
}

function buildSculptedButterTorma(
  mats: StupaPbrMaterials,
  variant: 'crimson' | 'gold',
): THREE.Group {
  const g = getGompaCraftGeoCache();
  const gc = getBoudhaGateSharedCache();
  const sMats = getGompaSculptMaterials();
  const root = new THREE.Group();
  const brass = mats.hammeredBronzeBowlMat;
  const gold = mats.buddhaGoldMat;
  const copper = mats.gildedCopperMat;
  const bodyMat = variant === 'crimson' ? sMats.tormaCrimsonMat : sMats.tormaSaffronMat;
  const creamButter = sMats.butterCreamMat;
  const saffronButter = sMats.tormaSaffronMat;

  // Chased brass Torma-zang chalice pedestal with waist bead & scalloped lotus dish
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.086, 0.044, 24), brass);
  foot.position.y = 0.022;
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.006, 8, 24), gold);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.y = 0.012;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.065, 16), gold);
  stem.position.y = 0.072;
  const stemKnob = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 10), copper);
  stemKnob.scale.set(1.1, 0.65, 1.1);
  stemKnob.position.y = 0.072;
  const cupLip = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.048, 0.038, 24), brass);
  cupLip.position.y = 0.114;
  const cupGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.101, 0.006, 8, 24), gold);
  cupGoldRim.rotation.x = Math.PI * 0.5;
  cupGoldRim.position.y = 0.132;

  // Tapered waxy Tsampa-butter pyramid core (smooth wax, zero fabric weave!)
  const body = new THREE.Mesh(g.tormaConeGeo, bodyMat);
  body.scale.set(0.95, 0.94, 0.95);
  body.position.y = 0.04;

  // Ring of 12 sculpted lotus-cream butter petals cradling the Torma base inside the dish
  for (let bp = 0; bp < 12; bp++) {
    const a = (bp / 12) * Math.PI * 2;
    const basePetal = new THREE.Mesh(gc.petalGeo, bp % 2 === 0 ? creamButter : saffronButter);
    basePetal.scale.setScalar(0.32);
    basePetal.position.set(Math.cos(a) * 0.088, 0.135, Math.sin(a) * 0.088);
    basePetal.rotation.y = -a + Math.PI * 0.5;
    basePetal.rotation.x = 0.55;
    root.add(basePetal);
  }

  // 4 Sculpted vertical Kar-gyen butter ridge fins rising cleanly up the Torma pyramid corners
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ridgePts = [
      new THREE.Vector3(Math.cos(a) * 0.086, 0.150, Math.sin(a) * 0.086),
      new THREE.Vector3(Math.cos(a) * 0.068, 0.240, Math.sin(a) * 0.068),
      new THREE.Vector3(Math.cos(a) * 0.042, 0.335, Math.sin(a) * 0.042),
      new THREE.Vector3(Math.cos(a) * 0.016, 0.410, Math.sin(a) * 0.016),
    ];
    const ridge = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridgePts), 12, 0.0085, 6, false),
      r % 2 === 0 ? creamButter : gold,
    );
    root.add(ridge);
  }

  // Layered Multi-Tiered Kar-gyen Butter Lotus Flower Rosette on Front Face
  const rosetteY = 0.225;
  const rosetteZ = 0.066;
  const medBase = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.018, 22), gold);
  medBase.rotation.x = Math.PI * 0.5 - 0.18;
  medBase.position.set(0, rosetteY, rosetteZ);

  // Outer 12 carved teardrop butter petals + inner 8 golden petals + coral jewel center
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const outerPetal = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.032, 8), creamButter);
    outerPetal.scale.set(1.0, 1.0, 0.45);
    outerPetal.position.set(Math.cos(a) * 0.042, rosetteY + Math.sin(a) * 0.042, rosetteZ + 0.008);
    outerPetal.rotation.z = a - Math.PI * 0.5;
    root.add(outerPetal);
  }
  for (let ip = 0; ip < 8; ip++) {
    const a = (ip / 8) * Math.PI * 2 + 0.2;
    const innerPetal = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.022, 8), variant === 'crimson' ? saffronButter : gold);
    innerPetal.scale.set(1.0, 1.0, 0.5);
    innerPetal.position.set(Math.cos(a) * 0.024, rosetteY + Math.sin(a) * 0.024, rosetteZ + 0.013);
    innerPetal.rotation.z = a - Math.PI * 0.5;
    root.add(innerPetal);
  }
  const medCenter = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), mats.coralNaturalMat);
  medCenter.scale.set(1, 1, 0.58);
  medCenter.position.set(0, rosetteY, rosetteZ + 0.016);

  // Graceful Upward-Curling Sculpted Butter Flame-Scroll Wings (Me-ri) hugging flanks seamlessly!
  for (const sx of [-1, 1]) {
    const scrollPts = [
      new THREE.Vector3(sx * 0.072, 0.165, 0.028),
      new THREE.Vector3(sx * 0.102, 0.215, 0.022),
      new THREE.Vector3(sx * 0.104, 0.275, 0.014),
      new THREE.Vector3(sx * 0.078, 0.312, 0.008),
      new THREE.Vector3(sx * 0.054, 0.295, 0.008),
    ];
    const scrollWing = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scrollPts), 16, 0.010, 8, false),
      creamButter,
    );
    const wingTip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), gold);
    wingTip.position.set(sx * 0.054, 0.295, 0.008);
    root.add(scrollWing, wingTip);
  }

  // Sculpted Golden Nyida (Crescent Moon, Sun Disk & Sacred Flame) Crest Finial
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 16), gold);
  neckCollar.rotation.x = Math.PI * 0.5;
  neckCollar.position.set(0, 0.395, 0);
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.024, 0.0055, 8, 14, Math.PI * 1.15),
    creamButter,
  );
  crescent.rotation.z = Math.PI * 0.925;
  crescent.position.set(0, 0.435, 0.004);
  const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), gold);
  sunDisk.scale.set(1, 1, 0.55);
  sunDisk.position.set(0, 0.432, 0.005);
  const apexFlame = new THREE.Mesh(gc.flameGeo, gold);
  apexFlame.scale.set(0.32, 0.42, 0.32);
  apexFlame.position.set(0, 0.460, 0.004);

  root.add(
    foot,
    footRing,
    stem,
    stemKnob,
    cupLip,
    cupGoldRim,
    body,
    medBase,
    medCenter,
    neckCollar,
    crescent,
    sunDisk,
    apexFlame,
  );
  return root;
}

function buildDetailedMandalaOffering(mats: StupaPbrMaterials): THREE.Group {
  const gc = getBoudhaGateSharedCache();
  const sMats = getGompaSculptMaterials();
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const copper = mats.gildedCopperMat;
  const brass = mats.hammeredBronzeBowlMat;
  const rice = sMats.mandalaRiceMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;

  // Chased base Man-dal Gzhi disk + lotus foot ring
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.140, 0.155, 0.032, 28), brass);
  foot.position.y = 0.016;
  const footBeadRim = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.007, 8, 28), gold);
  footBeadRim.rotation.x = Math.PI * 0.5;
  footBeadRim.position.y = 0.028;
  root.add(foot, footBeadRim);

  // 3 Stacked concentric hammered-gold mandala rings filled with consecrated saffron rice & jewels
  const tiers: Array<[number, number, number, number]> = [
    [0.032, 0.145, 0.088, 16],
    [0.120, 0.114, 0.082, 12],
    [0.202, 0.084, 0.074, 10],
  ];
  for (const [ty, r, h, studs] of tiers) {
    const ringWall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, h, 28), copper);
    ringWall.position.y = ty + h * 0.5;
    const upperRim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 8, 28), gold);
    upperRim.rotation.x = Math.PI * 0.5;
    upperRim.position.y = ty + h;
    // Consecrated rice heap rising cleanly inside each tier ring
    const riceHeap = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.72, r * 0.96, 0.022, 24),
      rice,
    );
    riceHeap.position.y = ty + h + 0.006;
    root.add(ringWall, upperRim, riceHeap);

    for (let s = 0; s < studs; s++) {
      const a = (s / studs) * Math.PI * 2;
      const boss = new THREE.Mesh(
        new THREE.SphereGeometry(0.0085, 6, 6),
        s % 3 === 0 ? turq : s % 3 === 1 ? coral : gold,
      );
      boss.scale.set(1, 1, 0.65);
      boss.position.set(Math.cos(a) * (r + 0.004), ty + h * 0.52, Math.sin(a) * (r + 0.004));
      boss.rotation.y = -a + Math.PI * 0.5;
      root.add(boss);
    }
  }

  // Top Mount Meru Kalasha & Miniature Sun-Moon Finial Spire (y = 0.28 .. 0.48)
  const topBaseY = 0.286;
  const meruBase = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.042, 20), gold);
  meruBase.position.y = topBaseY + 0.021;
  const meruVase = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), copper);
  meruVase.scale.set(1, 0.85, 1);
  meruVase.position.y = topBaseY + 0.072;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0055, 8, 20), gold);
  wheelRim.position.set(0, topBaseY + 0.135, 0);
  const wheelHub = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), turq);
  wheelHub.position.set(0, topBaseY + 0.135, 0);
  const crownFlame = new THREE.Mesh(gc.flameGeo, gold);
  crownFlame.scale.set(0.32, 0.42, 0.32);
  crownFlame.position.y = topBaseY + 0.175;
  root.add(meruBase, meruVase, wheelRim, wheelHub, crownFlame);

  return root;
}

function buildDetailedDungkarConch(mats: StupaPbrMaterials): THREE.Group {
  const sMats = getGompaSculptMaterials();
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const copper = mats.gildedCopperMat;
  const brass = mats.hammeredBronzeBowlMat;
  const teak = mats.deepTeakWoodMat;
  const shellMat = sMats.conchNacreMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;

  // Embroidered crimson silk altar mat + Carved Rosewood & Brass Tripod Cradle (Dung-khri)
  const silkMat = new THREE.Mesh(
    createUvScaledBox(0.24, 0.005, 0.19, 0.35, 0.3),
    mats.crimsonBrocadeMat,
  );
  silkMat.position.y = 0.0025;
  const matBorder = new THREE.Mesh(new THREE.BoxGeometry(0.248, 0.003, 0.198), gold);
  matBorder.position.y = 0.0015;

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0055, 8, 28), teak);
  baseRing.rotation.x = Math.PI * 0.5;
  baseRing.position.y = 0.016;
  const standRing = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.007, 10, 28), brass);
  standRing.rotation.x = Math.PI * 0.5;
  standRing.position.y = 0.049;
  const silkPad = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.007, 10, 24), mats.crimsonCushionMat);
  silkPad.rotation.x = Math.PI * 0.5;
  silkPad.position.y = 0.054;
  const padCord = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0024, 6, 24), gold);
  padCord.rotation.x = Math.PI * 0.5;
  padCord.position.y = 0.055;
  root.add(silkMat, matBorder, baseRing, standRing, silkPad, padCord);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const legPts = [
      new THREE.Vector3(Math.cos(a) * 0.052, 0.049, Math.sin(a) * 0.052),
      new THREE.Vector3(Math.cos(a) * 0.068, 0.030, Math.sin(a) * 0.068),
      new THREE.Vector3(Math.cos(a) * 0.062, 0.011, Math.sin(a) * 0.062),
    ];
    const leg = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(legPts), 12, 0.0052, 8, false),
      copper,
    );
    const footLotus = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.010, 0.008, 12), gold);
    footLotus.position.set(Math.cos(a) * 0.062, 0.007, Math.sin(a) * 0.062);
    root.add(leg, footLotus);
  }

  // Sculpted organic spiral Sankha conch shell nestled cleanly into velvet cradle
  const shellGroup = new THREE.Group();
  shellGroup.position.set(-0.014, 0.098, 0.0);
  shellGroup.rotation.z = -0.14;

  const conchBody = new THREE.Mesh(createSculptedConchBodyGeo(), shellMat);
  shellGroup.add(conchBody);

  // Chased 3-step lotus mouthpiece sleeve at spire apex with dark bronze bore & coral/turquoise pearls
  const mouthBase = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.023, 0.020, 20), copper);
  mouthBase.rotation.z = Math.PI * 0.5;
  mouthBase.position.set(-0.130, 0.0, 0);
  const mouthNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.017, 0.022, 20), gold);
  mouthNeck.rotation.z = Math.PI * 0.5;
  mouthNeck.position.set(-0.149, 0.0, 0);
  const mouthTipRim = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0035, 8, 20), copper);
  mouthTipRim.rotation.y = Math.PI * 0.5;
  mouthTipRim.position.set(-0.160, 0.0, 0);
  const mouthBore = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 12), sMats.conchThroatMat);
  mouthBore.rotation.z = Math.PI * 0.5;
  mouthBore.position.set(-0.160, 0.0, 0);
  const mouthCollarRing = new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0038, 8, 20), gold);
  mouthCollarRing.rotation.y = Math.PI * 0.5;
  mouthCollarRing.position.set(-0.120, 0.0, 0);
  for (let b = 0; b < 10; b++) {
    const a = (b / 10) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0033, 6, 6), b % 2 === 0 ? turq : coral);
    bead.position.set(-0.120, Math.cos(a) * 0.025, Math.sin(a) * 0.025);
    shellGroup.add(bead);
  }
  shellGroup.add(mouthBase, mouthNeck, mouthTipRim, mouthBore, mouthCollarRing);

  // Sculpted Rolled Blush-Nacre Outer Lip cradling deep recessed aperture throat (zero harsh black void!)
  const apertureGroup = new THREE.Group();
  apertureGroup.position.set(0.026, -0.004, 0.044);
  apertureGroup.rotation.set(0.16, -0.54, -0.12);

  // Shaded recessed umbilical canal behind the rolled lip
  const innerCanal = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), sMats.conchThroatMat);
  innerCanal.scale.set(0.85, 1.35, 0.35);
  innerCanal.position.set(-0.006, 0.0, -0.006);
  apertureGroup.add(innerCanal);

  // Continuous rolled porcelain-blush inner lip curve
  const lipCurvePts = [
    new THREE.Vector3(-0.020, 0.036, -0.004),
    new THREE.Vector3(-0.004, 0.042, 0.006),
    new THREE.Vector3(0.014, 0.020, 0.009),
    new THREE.Vector3(0.014, -0.020, 0.009),
    new THREE.Vector3(-0.006, -0.042, 0.004),
    new THREE.Vector3(-0.022, -0.034, -0.005),
  ];
  const rolledLip = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipCurvePts), 22, 0.0075, 10, false),
    sMats.conchInnerLipMat,
  );
  apertureGroup.add(rolledLip);
  shellGroup.add(apertureGroup);

  // Ornate Repousse Gold Wing Flange (Dung-gshog) + Continuous Seamless Ferrule Collar
  const wingGroup = new THREE.Group();
  wingGroup.position.set(0.058, -0.006, 0.046);
  wingGroup.rotation.set(0.18, -0.58, -0.14);

  const wingPlate = new THREE.Mesh(createSculptedConchWingGeo(), copper);
  wingGroup.add(wingPlate);

  // Seamless gold ferrule binding hugging the inner seam between wing & rolled shell lip
  const ferrulePts = [
    new THREE.Vector3(-0.042, 0.040, -0.002),
    new THREE.Vector3(-0.049, 0.016, 0.003),
    new THREE.Vector3(-0.050, -0.016, 0.003),
    new THREE.Vector3(-0.040, -0.040, -0.002),
  ];
  const ferruleCollar = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ferrulePts), 18, 0.0052, 8, false),
    gold,
  );
  for (const sy of [-1, 1]) {
    const endFinial = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 8, 8), gold);
    endFinial.position.set(-0.041, sy * 0.040, -0.002);
    wingGroup.add(endFinial);
  }
  wingGroup.add(ferruleCollar);

  // Outer beaded rava pearl border + chased floral scrollwork + 8-petal lotus center medallion
  const outerWingCurvePts = [
    new THREE.Vector3(-0.026, 0.044, 0.004),
    new THREE.Vector3(0.014, 0.055, 0.004),
    new THREE.Vector3(0.052, 0.032, 0.004),
    new THREE.Vector3(0.066, 0.0, 0.004),
    new THREE.Vector3(0.050, -0.036, 0.004),
    new THREE.Vector3(0.014, -0.054, 0.004),
    new THREE.Vector3(-0.026, -0.044, 0.004),
  ];
  const outerCurve = new THREE.CatmullRomCurve3(outerWingCurvePts);
  const outerGoldBead = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 26, 0.0026, 6, false), gold);
  wingGroup.add(outerGoldBead);
  for (let p = 0; p < 16; p++) {
    const pt = outerCurve.getPoint(p / 15);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 6), gold);
    pearl.position.set(pt.x, pt.y, pt.z + 0.0018);
    wingGroup.add(pearl);
  }

  // Embossed Central 8-petal Lotus Medallion + Turquoise & Coral Cabochons + Filigree Scrollwork
  for (const zSide of [-1, 1]) {
    const zBase = zSide * 0.0055;
    const wingMed = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0036, 8, 22), gold);
    wingMed.position.set(0.012, 0.0, zBase);
    const centerGem = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 10, 8), turq);
    centerGem.scale.set(1, 1, 0.55);
    centerGem.position.set(0.012, 0.0, zBase + zSide * 0.0015);
    wingGroup.add(wingMed, centerGem);

    for (let lp = 0; lp < 8; lp++) {
      const a = (lp / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.ConeGeometry(0.0042, 0.010, 6), gold);
      pet.scale.set(1, 1, 0.4);
      pet.position.set(0.012 + Math.cos(a) * 0.013, Math.sin(a) * 0.013, zBase + zSide * 0.001);
      pet.rotation.z = a - Math.PI * 0.5;
      wingGroup.add(pet);
    }

    // Upper & lower jeweled rosettes framing the central lotus medallion
    for (const [gx, gy, isCoral] of [
      [0.036, 0.026, true],
      [0.036, -0.026, false],
      [-0.016, 0.024, false],
      [-0.016, -0.024, true],
    ] as const) {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.002, 6, 12), gold);
      bezel.position.set(gx, gy, zBase);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), isCoral ? coral : turq);
      gem.scale.set(1, 1, 0.55);
      gem.position.set(gx, gy, zBase + zSide * 0.001);
      wingGroup.add(bezel, gem);
    }
  }

  // Flowing twin silk Chopen tassels suspended softly from bottom of gold wing onto the table
  for (const [tx, matSilk] of [
    [-0.004, mats.crimsonBrocadeMat],
    [0.016, mats.saffronSilkMat],
  ] as const) {
    const tailPts = [
      new THREE.Vector3(tx, -0.052, 0.0),
      new THREE.Vector3(tx + 0.006, -0.072, 0.004),
      new THREE.Vector3(tx + 0.012, -0.088, 0.006),
    ];
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 8, 0.0042, 6, false),
      matSilk,
    );
    const bellTip = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.012, 8), gold);
    bellTip.position.set(tx + 0.012, -0.092, 0.006);
    wingGroup.add(ribbon, bellTip);
  }

  shellGroup.add(wingGroup);
  root.add(shellGroup);
  return root;
}

function buildDetailedChadamTeapot(mats: StupaPbrMaterials): THREE.Group {
  const g = getGompaCraftGeoCache();
  const sMats = getGompaSculptMaterials();
  const root = new THREE.Group();
  const copper = mats.gildedCopperMat;
  const gold = mats.buddhaGoldMat;
  const brass = mats.hammeredBronzeBowlMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;

  // Cha-dam hammered copper-and-gold butter-tea ewer centered at (0, 0, 0)
  const potGroup = new THREE.Group();
  const body = new THREE.Mesh(g.teaPotGeo, brass);
  potGroup.add(body);

  // Foot lotus collar & shoulder jeweled filigree rings
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.006, 8, 24), gold);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.y = 0.016;
  const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.006, 8, 24), gold);
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.y = 0.145;
  const shoulderRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0055, 8, 22), gold);
  shoulderRing.rotation.x = Math.PI * 0.5;
  shoulderRing.position.y = 0.222;
  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.006, 8, 22), gold);
  lidRim.rotation.x = Math.PI * 0.5;
  lidRim.position.y = 0.275;
  const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), gold);
  lidKnob.position.y = 0.348;
  const lidCoral = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), coral);
  lidCoral.position.y = 0.365;
  potGroup.add(footRing, waistRing, shoulderRing, lidRim, lidKnob, lidCoral);

  // 12 Gadrooned vertical lotus ribs around lower belly + jewel beads on shoulder collar
  for (let r = 0; r < 12; r++) {
    const a = (r / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.062, 4, 6), copper);
    rib.position.set(Math.cos(a) * 0.095, 0.102, Math.sin(a) * 0.095);
    rib.rotation.y = -a;
    rib.rotation.z = -0.26;
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), r % 2 === 0 ? turq : coral);
    gem.position.set(Math.cos(a) * 0.086, 0.222, Math.sin(a) * 0.086);
    potGroup.add(rib, gem);
  }

  // Graceful S-curved Makara dragon spout
  const spoutCollar = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 14), gold);
  spoutCollar.rotation.y = Math.PI * 0.5;
  spoutCollar.position.set(0.098, 0.128, 0);
  const spoutPts = [
    new THREE.Vector3(0.092, 0.125, 0),
    new THREE.Vector3(0.142, 0.165, 0),
    new THREE.Vector3(0.168, 0.235, 0),
    new THREE.Vector3(0.194, 0.272, 0),
  ];
  const spout = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spoutPts), 16, 0.013, 10, false),
    copper,
  );
  const spoutTip = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.004, 8, 12), gold);
  spoutTip.rotation.set(0, Math.PI * 0.5, 0.55);
  spoutTip.position.set(0.195, 0.273, 0);
  potGroup.add(spoutCollar, spout, spoutTip);

  // Ornate C-scroll bronze-and-gold handle with upper & lower lugs
  const handlePts = [
    new THREE.Vector3(-0.056, 0.236, 0),
    new THREE.Vector3(-0.132, 0.242, 0),
    new THREE.Vector3(-0.155, 0.172, 0),
    new THREE.Vector3(-0.132, 0.102, 0),
    new THREE.Vector3(-0.086, 0.082, 0),
  ];
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 18, 0.0095, 8, false),
    bronze,
  );
  const handleCurl = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), gold);
  handleCurl.position.set(-0.086, 0.082, 0);
  potGroup.add(handle, handleCurl);

  root.add(potGroup);

  // Turned jade-porcelain Tibetan Phob-pa cup seated on chased silver-gold Cha-shor saucer + domed lid
  const cupGroup = new THREE.Group();
  cupGroup.position.set(-0.075, 0, -0.155);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.044, 0.012, 20), gold);
  saucer.position.y = 0.006;
  const cup = new THREE.Mesh(g.teaCupGeo, sMats.porcelainCupMat);
  cup.position.y = 0.012;
  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.0038, 8, 18), gold);
  cupRim.rotation.x = Math.PI * 0.5;
  cupRim.position.y = 0.059;
  const cupLid = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.028, 18), copper);
  cupLid.position.y = 0.074;
  const cupFinial = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), coral);
  cupFinial.position.y = 0.090;
  cupGroup.add(saucer, cup, cupRim, cupLid, cupFinial);
  root.add(cupGroup);

  return root;
}

function buildDetailedAltarBumpa(mats: StupaPbrMaterials): THREE.Group {
  const g = getGompaCraftGeoCache();
  const gc = getBoudhaGateSharedCache();
  const sMats = getGompaSculptMaterials();
  const root = new THREE.Group();
  const brass = mats.hammeredBronzeBowlMat;
  const gold = mats.buddhaGoldMat;
  const copper = mats.gildedCopperMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;

  // Stepped double-lotus pedestal + embossed ceremonial Bumpa vessel
  const baseBody = new THREE.Mesh(g.bumpaVaseGeo, brass);
  root.add(baseBody);

  const footRim = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.006, 8, 22), gold);
  footRim.rotation.x = Math.PI * 0.5;
  footRim.position.y = 0.014;
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 8, 18), gold);
  neckCollar.rotation.x = Math.PI * 0.5;
  neckCollar.position.y = 0.268;
  const mouthRim = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.0065, 8, 22), gold);
  mouthRim.rotation.x = Math.PI * 0.5;
  mouthRim.position.y = 0.305;
  root.add(footRim, neckCollar, mouthRim);

  // Draped crimson & saffron ceremonial silk belly skirt (Bumpa-khab) + gilded lotus belt & gems
  const silkWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.114, 0.088, 0.092, 24, 1, true),
    mats.crimsonBrocadeMat,
  );
  silkWrap.position.y = 0.145;
  const silkBelt = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.0065, 8, 24), gold);
  silkBelt.rotation.x = Math.PI * 0.5;
  silkBelt.position.y = 0.186;
  const saffronFrill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.072, 0.022, 24, 1, true),
    mats.saffronSilkMat,
  );
  saffronFrill.position.y = 0.088;
  root.add(silkWrap, silkBelt, saffronFrill);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(gc.petalGeo, i % 2 === 0 ? gold : copper);
    petal.scale.setScalar(0.36);
    petal.position.set(Math.cos(a) * 0.072, 0.056, Math.sin(a) * 0.072);
    petal.rotation.y = -a + Math.PI * 0.5;
    petal.rotation.x = 0.35;
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), i % 2 === 0 ? turq : coral);
    gem.position.set(Math.cos(a) * 0.119, 0.186, Math.sin(a) * 0.119);
    root.add(petal, gem);
  }

  // Graceful S-curved consecration spout (Chu-shing)
  const spoutPts = [
    new THREE.Vector3(0.105, 0.165, 0),
    new THREE.Vector3(0.146, 0.215, 0),
    new THREE.Vector3(0.156, 0.278, 0),
    new THREE.Vector3(0.175, 0.305, 0),
  ];
  const spout = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spoutPts), 14, 0.0095, 8, false),
    gold,
  );
  root.add(spout);

  // Sacred Peacock Feather & Kusha Grass Plume Fan (Kha-rgyan) crowning the vase neck (NO sharp cone!)
  const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.042, 16), gold);
  stopper.position.y = 0.345;
  const crownJewel = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), coral);
  crownJewel.position.y = 0.372;
  root.add(stopper, crownJewel);

  for (let f = -2; f <= 2; f++) {
    const tilt = f * 0.24;
    const hScale = 1.0 - Math.abs(f) * 0.12;
    const stemPts = [
      new THREE.Vector3(0, 0.355, 0),
      new THREE.Vector3(Math.sin(tilt) * 0.042, 0.355 + 0.075 * hScale, -0.008),
      new THREE.Vector3(Math.sin(tilt) * 0.072, 0.355 + 0.145 * hScale, -0.014),
    ];
    const quill = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stemPts), 8, 0.0032, 6, false),
      gold,
    );
    const plumeFan = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), sMats.emeraldSilkMat);
    plumeFan.scale.set(0.85, 1.55 * hScale, 0.24);
    plumeFan.position.set(Math.sin(tilt) * 0.072, 0.355 + 0.145 * hScale, -0.014);
    plumeFan.rotation.z = -tilt;
    const eyeSpot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), turq);
    eyeSpot.scale.set(0.8, 1.25, 0.35);
    eyeSpot.position.set(Math.sin(tilt) * 0.072, 0.355 + 0.150 * hScale, -0.009);
    eyeSpot.rotation.z = -tilt;
    root.add(quill, plumeFan, eyeSpot);
  }

  return root;
}

function buildDetailedDamaruAndTingsha(mats: StupaPbrMaterials): THREE.Group {
  const g = getGompaCraftGeoCache();
  const root = new THREE.Group();
  const teak = mats.carvedTeakWoodMat;
  const gold = mats.buddhaGoldMat;
  const brass = mats.hammeredBronzeBowlMat;
  const brocade = mats.crimsonBrocadeMat;

  // Miniature carved cradle stand holding Damaru upright cleanly at z = 0.04
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.09), teak);
  standBase.position.set(0, 0.008, 0.04);
  for (const sx of [-0.036, 0.036]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 0.026), teak);
    arm.position.set(sx, 0.034, 0.04);
    root.add(arm);
  }
  root.add(standBase);

  const damaru = new THREE.Group();
  damaru.position.set(0, 0.096, 0.04);
  const body = new THREE.Mesh(g.damaruBodyGeo, teak);
  body.rotation.z = Math.PI * 0.5;
  damaru.add(body);

  // Stretched yak-hide drumheads capping both drum faces
  for (const sx of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.079, 0.079, 0.006, 20), mats.ngaDrumHeadMat);
    head.rotation.z = Math.PI * 0.5;
    head.position.x = sx * 0.088;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.006, 8, 20), gold);
    collar.rotation.y = Math.PI * 0.5;
    collar.position.x = sx * 0.086;
    damaru.add(head, collar);
  }

  // Brocade waist belt + trailing saffron-and-crimson chopen silk banner tail
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.036, 16), brocade);
  belt.rotation.z = Math.PI * 0.5;
  const chopen = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.006, 0.14), mats.saffronSilkMat);
  chopen.position.set(0, -0.045, 0.055);
  chopen.rotation.x = 0.52;
  damaru.add(belt, chopen);

  // Twin braided striker cords + hanging knot beads
  for (const sz of [-1, 1]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.068, 6), gold);
    cord.position.set(0, -0.038, sz * 0.034);
    cord.rotation.x = sz * 0.42;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), mats.coralNaturalMat);
    bead.position.set(0, -0.068, sz * 0.048);
    damaru.add(cord, bead);
  }
  root.add(damaru);

  // Pair of domed Bell-Bronze Tingsha Cymbals linked by a curved leather cord (at z = -0.13)
  const cordPts = [
    new THREE.Vector3(-0.048, 0.026, -0.13),
    new THREE.Vector3(0, 0.048, -0.115),
    new THREE.Vector3(0.048, 0.026, -0.13),
  ];
  const cordTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 14, 0.0035, 6, false),
    mats.suedeLeatherMat,
  );
  root.add(cordTube);

  for (const cx of [-0.050, 0.050]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.010, 22), brass);
    plate.position.set(cx, 0.006, -0.13);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      brass,
    );
    dome.position.set(cx, 0.010, -0.13);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.008, 10), gold);
    boss.position.set(cx, 0.028, -0.13);
    root.add(plate, dome, boss);
  }

  return root;
}

function buildDetailedDorjeVajra(mats: StupaPbrMaterials, scale = 1.0): THREE.Group {
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const brass = mats.hammeredBronzeBowlMat;

  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), gold);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.16, 10), brass);
  axis.rotation.z = Math.PI * 0.5;
  root.add(hub, axis);

  for (const sx of [-1, 1]) {
    const lotusCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.011, 0.016, 14), gold);
    lotusCollar.rotation.z = sx * Math.PI * 0.5;
    lotusCollar.position.x = sx * 0.026;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.018, 8), gold);
    tip.rotation.z = -sx * Math.PI * 0.5;
    tip.position.x = sx * 0.088;
    root.add(lotusCollar, tip);

    for (let p = 0; p < 4; p++) {
      const a = (p / 4) * Math.PI * 2;
      const pts = [
        new THREE.Vector3(sx * 0.032, Math.cos(a) * 0.011, Math.sin(a) * 0.011),
        new THREE.Vector3(sx * 0.056, Math.cos(a) * 0.020, Math.sin(a) * 0.020),
        new THREE.Vector3(sx * 0.080, Math.cos(a) * 0.006, Math.sin(a) * 0.006),
      ];
      const prong = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0032, 6, false),
        gold,
      );
      root.add(prong);
    }
  }
  root.scale.setScalar(scale);
  return root;
}

function buildMonkMeditationCushion(mats: StupaPbrMaterials): THREE.Group {
  const root = new THREE.Group();
  const teak = mats.carvedTeakWoodMat;
  const gold = mats.buddhaGoldMat;
  const brocade = mats.crimsonBrocadeMat;
  const wool = mats.crimsonCushionMat;

  // Low carved wooden plinth frame on 4 short corner feet (y = 0 .. 0.046)
  for (const sx of [-0.52, 0.52]) {
    for (const sz of [-0.62, 0.62]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.09), mats.deepTeakWoodMat);
      foot.position.set(sx, 0.012, sz);
      root.add(foot);
    }
  }
  const baseFrame = new THREE.Mesh(createUvScaledBox(1.14, 0.026, 1.34, 0.8, 0.9), teak);
  baseFrame.position.y = 0.035;

  // Lower firm wool bolster cushion (y = 0.048 .. 0.148)
  const lowerBolster = new THREE.Mesh(createUvScaledBox(1.10, 0.10, 1.28, 0.8, 0.9), wool);
  lowerBolster.position.y = 0.098;

  // Recessed inset gold brocade welt piping separating lower & upper cushions
  const pipingBelt = new THREE.Mesh(new THREE.BoxGeometry(1.03, 0.016, 1.21), gold);
  pipingBelt.position.y = 0.156;

  // Upper plush tufted damask meditation cushion (y = 0.164 .. 0.256)
  const upperPad = new THREE.Mesh(createUvScaledBox(0.99, 0.092, 1.17, 0.8, 0.9), brocade);
  upperPad.position.y = 0.210;
  upperPad.castShadow = true;
  upperPad.receiveShadow = true;

  // Corner silk tufts/tassels + central lotus tufting button
  const centerTuft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.040, 0.012, 14), gold);
  centerTuft.position.y = 0.258;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tas = buildTibetanSilkTassel(mats, 0.72, sx * sz > 0);
      tas.position.set(sx * 0.49, 0.21, sz * 0.58);
      root.add(tas);
    }
  }

  // Neatly folded saffron monastic Zen shawl draped diagonally on back corner
  const foldedZen = new THREE.Mesh(
    createUvScaledBox(0.42, 0.024, 0.52, 0.4, 0.5),
    mats.saffronSilkMat,
  );
  foldedZen.position.set(-0.22, 0.268, 0.22);
  foldedZen.rotation.y = 0.14;

  root.add(baseFrame, lowerBolster, pipingBelt, upperPad, centerTuft, foldedZen);
  return root;
}

function buildNgaMonasteryDrum(mats: StupaPbrMaterials): THREE.Group {
  const root = new THREE.Group();
  const teak = mats.carvedTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const gold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const hide = mats.ngaDrumHeadMat;

  // Carved sleigh trestle base with arched corner shoes (y = 0 .. 0.14)
  const baseBeam = new THREE.Mesh(createUvScaledBox(0.38, 0.10, 1.08, 0.4, 1.0), teak);
  baseBeam.position.y = 0.07;
  for (const sz of [-0.46, 0.46]) {
    const crossFoot = new THREE.Mesh(createUvScaledBox(0.54, 0.055, 0.16, 0.4, 0.2), mats.deepTeakWoodMat);
    crossFoot.position.set(0, 0.028, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 1.32, 12), vermilion);
    post.position.set(0, 0.78, sz);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.010, 8, 16), gold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, 1.38, sz);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), gold);
    finial.position.set(0, 1.48, sz);
    root.add(crossFoot, post, collar, finial);
  }
  const topRail = new THREE.Mesh(createUvScaledBox(0.10, 0.08, 0.96, 0.2, 0.8), teak);
  topRail.position.y = 1.41;

  // Suspended cylindrical Nga-chen drum shell (center y = 0.92, axis along X)
  const drumCenterY = 0.92;
  const shellR = 0.42;
  const shellW = 0.25;
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(shellR, shellR, shellW, 32, 1, true),
    vermilion,
  );
  shell.rotation.z = Math.PI * 0.5;
  shell.position.y = drumCenterY;
  shell.castShadow = true;

  // Stretched yak-hide drumheads on both +/-X faces with leather collar rings & 24 brass dome rivets
  for (const sx of [-1, 1]) {
    const skinDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(shellR + 0.004, shellR + 0.004, 0.008, 32),
      hide,
    );
    skinDisk.rotation.z = Math.PI * 0.5;
    skinDisk.position.set(sx * (shellW * 0.5 + 0.002), drumCenterY, 0);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(shellR, 0.016, 10, 32), mats.crimsonCushionMat);
    collarRing.rotation.y = Math.PI * 0.5;
    collarRing.position.set(sx * (shellW * 0.5 - 0.006), drumCenterY, 0);
    root.add(skinDisk, collarRing);

    for (let r = 0; r < 24; r++) {
      const a = (r / 24) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), gold);
      rivet.position.set(
        sx * (shellW * 0.5 + 0.004),
        drumCenterY + Math.cos(a) * (shellR - 0.012),
        Math.sin(a) * (shellR - 0.012),
      );
      root.add(rivet);
    }
  }

  // Crisscrossing V-pattern rawhide tension lacings wrapping cylinder circumference
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const a1 = ((i + 0.5) / 16) * Math.PI * 2;
    const a2 = ((i + 1) / 16) * Math.PI * 2;
    const rCord = shellR + 0.008;
    const pA = new THREE.Vector3(-shellW * 0.45, drumCenterY + Math.cos(a0) * rCord, Math.sin(a0) * rCord);
    const pB = new THREE.Vector3(shellW * 0.45, drumCenterY + Math.cos(a1) * rCord, Math.sin(a1) * rCord);
    const pC = new THREE.Vector3(-shellW * 0.45, drumCenterY + Math.cos(a2) * rCord, Math.sin(a2) * rCord);
    const cord1 = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.LineCurve3(pA, pB), 2, 0.0045, 5, false),
      mats.suedeLeatherMat,
    );
    const cord2 = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.LineCurve3(pB, pC), 2, 0.0045, 5, false),
      mats.suedeLeatherMat,
    );
    root.add(cord1, cord2);
  }

  // Twin gilded brass hanging rings & silk suspension ropes from upper crossbar
  for (const sz of [-0.28, 0.28]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 8, 16), gold);
    ring.position.set(0, drumCenterY + shellR + 0.025, sz);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), mats.saffronSilkMat);
    rope.position.set(0, drumCenterY + shellR + 0.09, sz);
    root.add(ring, rope);
  }
  const sidePin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), bronze);
  sidePin.rotation.x = Math.PI * 0.5;
  sidePin.position.set(0, drumCenterY, 0.43);

  // Curved gooseneck drumstick (Nga-shing) resting in a hook on the south post
  const stickCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.055, 0.56, 0.44),
    new THREE.Vector3(0.055, 0.88, 0.45),
    new THREE.Vector3(0.070, 1.06, 0.41),
    new THREE.Vector3(0.115, 1.01, 0.34),
  ]);
  const drumStick = new THREE.Mesh(new THREE.TubeGeometry(stickCurve, 16, 0.011, 8, false), teak);
  const beaterHead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), mats.crimsonCushionMat);
  beaterHead.position.set(0.115, 1.01, 0.34);

  root.add(baseBeam, topRail, shell, sidePin, drumStick, beaterHead);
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

  // Upright Triangular Silk-Braided Suspension Cord (/\) anchored from top dowel brass rings to brass wall hook
  const topBarY = height * 0.5 + 0.025;
  const hookY = height * 0.5 + 0.24;
  const ringOffset = width * 0.34;
  for (const sx of [-1, 1]) {
    const dowelRing = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.007, 8, 14), gold);
    dowelRing.rotation.y = Math.PI * 0.5;
    dowelRing.position.set(sx * ringOffset, topBarY + 0.015, 0.024);
    const cordPts = [
      new THREE.Vector3(sx * ringOffset, topBarY + 0.036, 0.024),
      new THREE.Vector3(sx * ringOffset * 0.45, (topBarY + hookY) * 0.52, 0.018),
      new THREE.Vector3(0, hookY, 0.014),
    ];
    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 10, 0.007, 6, false),
      gold,
    );
    root.add(dowelRing, cord);
  }
  const hookPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.012, 14), bronze);
  hookPlate.rotation.x = Math.PI * 0.5;
  hookPlate.position.set(0, hookY, 0.008);
  const hookPeg = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), gold);
  hookPeg.position.set(0, hookY, 0.018);

  // Twin hanging crimson silk bottom tassels + pleated saffron protective veil & twin chopen ribbons
  for (const sx of [-1, 1]) {
    const tassel = buildTibetanSilkTassel(mats, 1.45, true);
    tassel.position.set(sx * (width * 0.46), -height * 0.5 - 0.035, 0.026);
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, height * 0.24, 0.008),
      brocade,
    );
    ribbon.position.set(sx * (artW * 0.28), height * 0.38, 0.044);
    const ribbonTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.038, 4), gold);
    ribbonTip.rotation.x = Math.PI;
    ribbonTip.rotation.y = Math.PI * 0.25;
    ribbonTip.position.set(sx * (artW * 0.28), height * 0.25, 0.044);
    root.add(tassel, ribbon, ribbonTip);
  }

  for (let p = 0; p < 5; p++) {
    const px = ((p + 0.5) / 5 - 0.5) * artW * 0.94;
    const pleat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.044, 0.11, 10),
      mats.saffronSilkMat,
    );
    pleat.scale.set(1.6, 1.0, 0.42);
    pleat.position.set(px, height * 0.5 - 0.052, 0.036);
    root.add(pleat);
  }

  root.add(outerCloth, innerBrocade, goldFrame, artFace, hookPlate, hookPeg);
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

  // Carved cabriole legs + bronze shoes
  const legW = 0.066;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = sx * (width * 0.5 - 0.06);
      const lz = sz * (depth * 0.5 - 0.06);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(legW, height - 0.088, legW), deepTeak);
      leg.position.set(lx, 0.038 + (height - 0.088) * 0.5, lz);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(legW + 0.022, 0.038, legW + 0.022), bronze);
      foot.position.set(lx, 0.019, lz);
      root.add(leg, foot);
    }
  }

  // Carved crimson-lacquer & gold recessed front/back aprons strictly below topGoldTrim (height - 0.066)
  const apronH = height * 0.52;
  const apronTopY = height - 0.066;
  const apronY = apronTopY - apronH * 0.5;
  const apronCore = new THREE.Mesh(
    createUvScaledBox(width - 0.16, apronH, depth - 0.14, 0.9, 0.4),
    vermilion,
  );
  apronCore.position.y = apronY;

  for (const zDir of [-1, 1]) {
    const frontPanel = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.24, apronH - 0.05, 0.020),
      brocade,
    );
    frontPanel.position.set(0, apronY, zDir * (depth * 0.5 - 0.060));
    const med = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.010, 8, 16), brightGold);
    med.position.set(0, apronY, zDir * (depth * 0.5 - 0.044));
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), mats.turquoiseVeinedMat);
    gem.scale.set(1, 1, 0.5);
    gem.position.set(0, apronY, zDir * (depth * 0.5 - 0.042));
    root.add(frontPanel, med, gem);
  }

  // Strictly separated tabletop stack (zero coplanar/overlapping Y bounds -> zero z-fighting!)
  const topGoldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.05, 0.018, depth + 0.05),
    gold,
  );
  topGoldTrim.position.y = height - 0.057;

  const topBoard = new THREE.Mesh(
    createUvScaledBox(width + 0.08, 0.048, depth + 0.08, 1.0, 0.5),
    teak,
  );
  topBoard.position.y = height - 0.024;
  topBoard.castShadow = true;
  topBoard.receiveShadow = true;

  const clothRunner = new THREE.Mesh(
    createUvScaledBox(width * 0.72, 0.010, depth + 0.09, 1.0, 1.0),
    brocade,
  );
  clothRunner.position.y = height + 0.005;

  // Hanging embroidered runner end-flaps draping over front & back table lips
  for (const sz of [-1, 1]) {
    const endFlap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.055, 0.008), brocade);
    endFlap.position.set(0, height - 0.024, sz * (depth * 0.5 + 0.047));
    const endTrim = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.010, 0.010), brightGold);
    endTrim.position.set(0, height - 0.052, sz * (depth * 0.5 + 0.047));
    root.add(endFlap, endTrim);
  }
  root.add(apronCore, topGoldTrim, topBoard, clothRunner);

  const deskY = height + 0.010;

  // Realistic Tibetan Pecha Scripture Folio resting on folded Saffron Silk Cloth
  const pechaGroup = new THREE.Group();
  pechaGroup.position.set(-width * 0.14, deskY, 0.01);
  pechaGroup.rotation.y = 0.04;

  const wrapCloth = new THREE.Mesh(
    createUvScaledBox(0.50, 0.007, 0.19, 0.5, 0.25),
    mats.saffronSilkMat,
  );
  wrapCloth.position.y = 0.0035;

  const botBoard = new THREE.Mesh(
    createUvScaledBox(0.46, 0.016, 0.155, 0.6, 0.2),
    teak,
  );
  botBoard.position.y = 0.015;

  const folioPages = new THREE.Mesh(
    new THREE.BoxGeometry(0.43, 0.064, 0.135),
    mats.pechaFolioMat,
  );
  folioPages.position.y = 0.055;

  const topPechaBoard = new THREE.Mesh(
    createUvScaledBox(0.46, 0.018, 0.155, 0.6, 0.2),
    vermilion,
  );
  topPechaBoard.position.y = 0.096;

  // Recessed gilded cover molding + central sculpted lotus medallion boss
  const coverGoldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.005, 0.125), gold);
  coverGoldFrame.position.y = 0.107;
  const coverInnerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.006, 0.095), vermilion);
  coverInnerPanel.position.y = 0.1075;
  const bookGoldMed = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.007, 16), brightGold);
  bookGoldMed.position.y = 0.112;
  const bookCenterGem = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), mats.turquoiseVeinedMat);
  bookCenterGem.position.y = 0.116;

  for (const bx of [-0.125, 0.125]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.104, 0.162), brocade);
    strap.position.set(bx, 0.059, 0);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.008), brightGold);
    buckle.position.set(bx, 0.058, 0.083);
    pechaGroup.add(strap, buckle);
  }
  pechaGroup.add(wrapCloth, botBoard, folioPages, topPechaBoard, coverGoldFrame, coverInnerPanel, bookGoldMed, bookCenterGem);
  root.add(pechaGroup);

  // Cleanly separated right-hand sculpted Tibetan ritual station per desk (zero clipping with Pecha!)
  if (variantIdx % 4 === 0) {
    // Detailed gadrooned Cha-dam butter-tea ewer + jade-porcelain teacup & lid
    const chadam = buildDetailedChadamTeapot(mats);
    chadam.position.set(width * 0.26, deskY, 0.03);
    root.add(chadam);
  } else if (variantIdx % 4 === 1) {
    // Detailed Damaru drum with yak-hide heads & silk chopen + Tingsha cymbals
    const damAndTingsha = buildDetailedDamaruAndTingsha(mats);
    damAndTingsha.position.set(width * 0.28, deskY, 0.02);
    root.add(damAndTingsha);
  } else if (variantIdx % 4 === 2) {
    // Ultra-detailed Sacred White Conch Shell (Dung-kar) with carved repoussé Ashtamangala wing flange
    const dungkar = buildDetailedDungkarConch(mats);
    dungkar.position.set(width * 0.28, deskY, 0.01);
    root.add(dungkar);
  } else {
    // Individual Monk Brass Choeme Butter Lamp + Ghanta Bell + Dorje Vajra
    const miniLamp = buildDetailedChoemeButterLamp(mats, 0.64);
    miniLamp.position.set(width * 0.30, deskY, 0.07);
    const bell = new THREE.Mesh(getBoudhaGateSharedCache().ghantaBellGeo, mats.hammeredBronzeBowlMat);
    bell.scale.setScalar(0.76);
    bell.position.set(width * 0.22, deskY, -0.14);
    const dorje = buildDetailedDorjeVajra(mats, 0.72);
    dorje.position.set(width * 0.17, deskY + 0.016, 0.13);
    dorje.rotation.y = 0.35;
    root.add(miniLamp, bell, dorje);
  }

  return root;
}

export interface GompaBuildResult {
  staticGroup: THREE.Group;
  giantWheelGroup: THREE.Group;
  prayerWheelSpinners: THREE.Object3D[];
  lampCupsInst: THREE.InstancedMesh;
  lampFlamesInst: THREE.InstancedMesh;
  lampCoreFlamesInst: THREE.InstancedMesh;
  lampExtraInsts: THREE.InstancedMesh[];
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

  const gz = c.gompaCenterZ; // -45.7 (shifted north for wide forecourt walkway)
  const zRel = (legacyZ: number) => gz + (legacyZ + 43.5);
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
    const stepZ = c.gompaMaxZ + 2.30 - s * stepD;
    const tread = new THREE.Mesh(
      createUvScaledBox(5.32, 0.072, stepD - 0.02, 2.2, 0.35),
      mats.graniteFlagstoneMat,
    );
    tread.position.set(0, stepTopY - 0.036, stepZ);
    tread.receiveShadow = true;
    // Recessed sandstone nosing lip seated cleanly against step front edge (zero top coplanarity!)
    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(5.34, 0.032, 0.052),
      sandstone,
    );
    nosing.position.set(0, stepTopY - 0.018, stepZ + (stepD - 0.02) * 0.5 + 0.026);
    nosing.userData.nonCollidable = true;
    staticGroup.add(tread, nosing);
  }

  // Carved Basalt Cheek Walls extended cleanly forward so Portico Columns (z = +2.05) & Snow Lions (z = +3.02) never intersect!
  for (const sx of [-1, 1]) {
    const cheekX = sx * 3.04;
    const cheek = new THREE.Mesh(
      createUvScaledBox(0.62, 0.48, 3.38, 0.5, 0.4),
      basalt,
    );
    cheek.position.set(cheekX, plazaY + 0.24, c.gompaMaxZ + 1.75);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    const cheekCap = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.075, 3.46), granite);
    cheekCap.position.set(cheekX, plazaY + 0.5175, c.gompaMaxZ + 1.75);
    cheekCap.userData.nonCollidable = true;
    staticGroup.add(cheek, cheekCap);

    // Sculpted basalt pedestal seating Guardian Snow Lion cleanly forward in front of Portico Column
    const lionZ = c.gompaMaxZ + 3.02;
    const lionPed = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.72), basalt);
    lionPed.position.set(cheekX, plazaY + 0.665, lionZ);
    const lionPedCap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.045, 0.78), granite);
    lionPedCap.position.set(cheekX, plazaY + 0.7975, lionZ);
    staticGroup.add(lionPed, lionPedCap);

    const lion = buildSculptedTibetanSnowLion(mats, { scale: 0.72, compactPedestal: true });
    lion.position.set(cheekX, plazaY + 0.82, lionZ);
    markSubtreeNonCollidable(lion);
    staticGroup.add(lion);

    const cauldron = buildMonumentalDhupauriCauldron(mats, 1.05);
    cauldron.staticParts.position.set(sx * 4.55, plazaY, c.gompaMaxZ + 1.48);
    markSubtreeNonCollidable(cauldron.staticParts);
    markSubtreeNonCollidable(cauldron.smokeNode);
    cauldron.smokeNode.position.set(sx * 4.55, plazaY + 1.24, c.gompaMaxZ + 1.48);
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
    for (const pz of [zRel(-39.5), gz, zRel(-47.5)]) {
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

    // Outer Wing Bay: Carved Open-Timber Mani Wheel Showcase Alcove + 4 Spinning Brass Prayer Wheels!
    const rackX = sx * 9.95;
    const rackZ = c.gompaMaxZ + 0.24;
    const rackPlinth = new THREE.Mesh(createUvScaledBox(2.26, 0.30, 0.54, 1.0, 0.3), basalt);
    rackPlinth.position.set(rackX, gFloorY + 0.94, rackZ);
    const rackSill = new THREE.Mesh(createUvScaledBox(2.32, 0.065, 0.58, 1.0, 0.2), sandstone);
    rackSill.position.set(rackX, gFloorY + 1.122, rackZ + 0.01);
    const rackBotRail = new THREE.Mesh(createUvScaledBox(2.22, 0.08, 0.46, 1.0, 0.2), teak);
    rackBotRail.position.set(rackX, gFloorY + 1.195, rackZ + 0.01);

    // Carved crimson & teak back timber wall inset cleanly behind wheels (no black void box!)
    const rackBackWall = new THREE.Mesh(
      createUvScaledBox(2.14, 1.30, 0.14, 1.0, 0.6),
      vermilion,
    );
    rackBackWall.position.set(rackX, gFloorY + 1.88, rackZ - 0.14);
    const rackInnerPanel = new THREE.Mesh(
      createUvScaledBox(2.02, 1.06, 0.04, 1.0, 0.5),
      teak,
    );
    rackInnerPanel.position.set(rackX, gFloorY + 1.86, rackZ - 0.055);
    const rackTopHeader = new THREE.Mesh(
      createUvScaledBox(2.26, 0.22, 0.50, 1.0, 0.3),
      frieze,
    );
    rackTopHeader.position.set(rackX, gFloorY + 2.48, rackZ + 0.01);

    // Carved scalloped saffron-and-crimson silk valance curtain + brass rod across alcove top
    const rackRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.08, 10), gold);
    rackRod.rotation.z = Math.PI * 0.5;
    rackRod.position.set(rackX, gFloorY + 2.34, rackZ + 0.23);
    const rackValance = new THREE.Mesh(
      createUvScaledBox(2.02, 0.14, 0.03, 2.0, 0.3),
      mats.harmikaCrimsonValanceMat,
    );
    rackValance.position.set(rackX, gFloorY + 2.26, rackZ + 0.225);

    const rackRoof = new THREE.Mesh(
      createRectangularConcavePagodaRoofGeo(1.26, 0.40, 0.78, 0.10, 0.38, 0.06, 8, 3),
      gold,
    );
    rackRoof.position.set(rackX, gFloorY + 2.59, rackZ + 0.01);
    extTrim.add(rackPlinth, rackSill, rackBotRail, rackBackWall, rackInnerPanel, rackTopHeader, rackRod, rackValance, rackRoof);

    // 5 Turned Vermilion-and-Gold Bay Divider Colonnettes framing the 4 wheels cleanly
    for (let p = 0; p <= 4; p++) {
      const cx = rackX - 0.92 + p * 0.46;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.18, 10), vermilion);
      col.position.set(cx, gFloorY + 1.82, rackZ + 0.20);
      const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.056, 0.07, 10), gold);
      colBase.position.set(cx, gFloorY + 1.27, rackZ + 0.20);
      const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.11), teak);
      colCap.position.set(cx, gFloorY + 2.38, rackZ + 0.20);
      extTrim.add(col, colBase, colCap);
    }

    for (let w = 0; w < 4; w++) {
      const wx = rackX - 0.69 + w * 0.46;
      const wz = rackZ + 0.13;
      const wy = gFloorY + 1.81;

      // Decorative gilded medallion behind each wheel + stationary steel spindle axle & bronze bearing cups
      const backMed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.014, 16), gold);
      backMed.rotation.x = Math.PI * 0.5;
      backMed.position.set(wx, wy, rackZ - 0.03);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.10, 8), mats.wroughtIronMat);
      axle.position.set(wx, wy, wz);
      const topBearing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.06, 12), bronze);
      topBearing.position.set(wx, gFloorY + 2.34, wz);
      const botBearing = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.07, 12), bronze);
      botBearing.position.set(wx, gFloorY + 1.27, wz);
      extTrim.add(backMed, axle, topBearing, botBearing);

      const wheel = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.155, 0.42, 20),
        mats.engravedManiBrassMat,
      );
      const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.012, 8, 22), gold);
      topRim.rotation.x = Math.PI * 0.5;
      topRim.position.y = 0.205;
      const botRim = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.012, 8, 22), gold);
      botRim.rotation.x = Math.PI * 0.5;
      botRim.position.y = -0.205;
      const topCap = new THREE.Mesh(gCache.wheelCrownGeo, gold);
      topCap.scale.setScalar(2.8);
      topCap.position.y = 0.21;
      const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.075, 0.09, 16), bronze);
      botCap.position.y = -0.255;
      wheel.add(cyl, topRim, botRim, topCap, botCap);
      wheel.userData.noMerge = true;
      wheel.userData.nonCollidable = true;
      wheel.userData.prayerWheel = { angle: w * 0.7, velocity: 0.28 };
      wheel.position.set(wx, wy, wz);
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
    for (const wz of [zRel(-37.5), zRel(-41.5), zRel(-45.5), zRel(-49.5)]) {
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
  const porticoZ = c.gompaMaxZ + 2.05; // -33.45 (strictly behind forward Snow Lion at +3.02!)
  const porticoColTopY = gFloorY + 4.35; // 4.90

  // Two monumental turned red-lacquered Portico Columns strictly behind Snow Lion pedestals
  for (const sx of [-1, 1]) {
    const px = sx * 3.04;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.72), basalt);
    ped.position.set(px, plazaY + 0.775, porticoZ);
    const pedCap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.78), gold);
    pedCap.position.set(px, plazaY + 1.035, porticoZ);
    const shaftBaseY = plazaY + 1.075;
    const shaft = new THREE.Mesh(mCache.porticoColShaftGeo, vermilion);
    shaft.scale.y = (porticoColTopY - 0.13 - shaftBaseY) / 3.70;
    shaft.position.set(px, shaftBaseY, porticoZ);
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

    // Side lintel tie beams connecting portico columns back to main front wall at y = porticoColTopY + 0.28
    const sideBeam = new THREE.Mesh(
      createUvScaledBox(0.36, 0.34, 2.18, 0.4, 0.8),
      vermilion,
    );
    sideBeam.position.set(px, porticoColTopY + 0.28, c.gompaMaxZ + 1.04);
    portico.add(sideBeam);

    // Hanging Brass Sukunda Temple Lantern under Portico Eaves (y = 4.25m, high above head!)
    const lantern = buildGateHangingLantern(0.46, mats);
    lantern.scale.setScalar(1.12);
    lantern.position.set(sx * 2.25, porticoColTopY + 0.12, porticoZ - 0.15);
    portico.add(lantern);

    // Deep stepped bronze-and-basalt corner roof turret seating Gyaltsen Banner firmly through sloped portico roof
    const bannerX = sx * 3.52;
    const bannerZ = c.gompaMaxZ + 2.94;
    const roofSaddle = new THREE.Mesh(
      createUvScaledBox(0.50, 0.78, 0.50, 0.4, 0.6),
      basalt,
    );
    roofSaddle.position.set(bannerX, porticoColTopY + 0.70, bannerZ);
    const roofSaddleCollar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.54), bronze);
    roofSaddleCollar.position.set(bannerX, porticoColTopY + 1.07, bannerZ);
    const roofSaddleCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.055, 0.58), gold);
    roofSaddleCap.position.set(bannerX, porticoColTopY + 1.13, bannerZ);
    const pBanner = buildGyaltsenVictoryBanner(mats, 0.85);
    pBanner.position.set(bannerX, porticoColTopY + 1.158, bannerZ);
    portico.add(roofSaddle, roofSaddleCollar, roofSaddleCap, pBanner);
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
    // Swing cleanly INWARD (-sx * 1.46 -> -Z into hall), keeping portico & doorway 100% unobstructed!
    doorLeafPivot.rotation.y = -sx * 1.46;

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

    // Wrought-bronze horizontal strap hinges across inner & outer faces
    for (const hy of [0.36, 1.86, 3.36]) {
      const hingeStrap = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.62, 0.065, 0.145), bronze);
      hingeStrap.position.set(-sx * (leafW * 0.31), hy, 0);
      const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 10), gold);
      hingePin.position.set(-sx * 0.03, hy, 0);
      doorLeafPivot.add(hingeStrap, hingePin);
    }

    // Brass bosses + lotus escutcheon knocker rings on both leaf faces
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
    for (const zSign of [-1, 1]) {
      const escutcheon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.16, 0.022, 16),
        bronze,
      );
      escutcheon.rotation.x = Math.PI * 0.5;
      escutcheon.position.set(-sx * (leafW * 0.72), 1.55, zSign * 0.072);
      const escRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.014, 6, 16), gold);
      escRim.position.set(-sx * (leafW * 0.72), 1.55, zSign * 0.082);
      const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 8, 16), brightGold);
      knocker.position.set(-sx * (leafW * 0.72), 1.47, zSign * 0.095);
      doorLeafPivot.add(escutcheon, escRim, knocker);
    }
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
  // Deeply seated stepped basalt/bronze saddles pierce cleanly through sloped Roof 1 so zero corners float!
  const crestZ = gz + gHalfZ - 1.55;
  const crestBaseY = roof1Y + 1.02;
  const crestPlinth = new THREE.Mesh(
    createUvScaledBox(3.16, 1.12, 0.92, 1.5, 0.5),
    basalt,
  );
  crestPlinth.position.set(0, crestBaseY, crestZ);
  const crestBand = new THREE.Mesh(
    createUvScaledBox(3.24, 0.16, 0.98, 1.5, 0.2),
    teak,
  );
  crestBand.position.set(0, crestBaseY + 0.50, crestZ);
  const crestCap = new THREE.Mesh(new THREE.BoxGeometry(3.30, 0.09, 1.04), gold);
  crestCap.position.set(0, crestBaseY + 0.62, crestZ);
  const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 1.18);
  dharmaCrest.position.set(0, crestBaseY + 0.665, crestZ);
  roofGroup.add(crestPlinth, crestBand, crestCap, dharmaCrest);

  for (const sx of [-1, 1]) {
    const gyalPlinth = new THREE.Mesh(
      createUvScaledBox(0.68, 1.16, 0.68, 0.6, 0.6),
      basalt,
    );
    gyalPlinth.position.set(sx * 3.15, crestBaseY, crestZ);
    const gyalCollar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.10, 0.74), bronze);
    gyalCollar.position.set(sx * 3.15, crestBaseY + 0.58, crestZ);
    const gyalCap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.78), gold);
    gyalCap.position.set(sx * 3.15, crestBaseY + 0.66, crestZ);
    const gyal = buildGyaltsenVictoryBanner(mats, 1.08);
    gyal.position.set(sx * 3.15, crestBaseY + 0.69, crestZ);
    roofGroup.add(gyalPlinth, gyalCollar, gyalCap, gyal);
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

  // Corner flame finials & Kinkini bells on Roof 2 (omitting protruding mid-roof wood stumps!)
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

  // Crimson & Gold Woven Ceremonial Aisle Runner + West & East Sanctuary Carpets (strictly non-overlapping!)
  const runnerMat = mats.monasteryRunnerMat;
  const centerCarpet = new THREE.Mesh(
    createUvScaledBox(3.24, 0.016, 9.52, 2.0, 5.0),
    runnerMat,
  );
  centerCarpet.position.set(0, gFloorY + 0.008, zRel(-40.64)); // spans -45.40 .. -35.88 (rel)
  centerCarpet.receiveShadow = true;
  for (const sx of [-1, 1]) {
    const sideBorder = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 9.52), gold);
    sideBorder.position.set(sx * 1.675, gFloorY + 0.009, zRel(-40.64));
    interior.add(sideBorder);
  }
  for (const ez of [zRel(-45.44), zRel(-35.84)]) {
    const endFringe = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.012, 0.08), mats.saffronSilkMat);
    endFringe.position.set(0, gFloorY + 0.006, ez);
    interior.add(endFringe);
  }

  const altarCarpet = new THREE.Mesh(
    createUvScaledBox(9.2, 0.016, 2.60, 4.5, 1.5),
    runnerMat,
  );
  altarCarpet.position.set(0, gFloorY + 0.008, zRel(-46.8));
  altarCarpet.receiveShadow = true;
  for (const sz of [zRel(-48.14), zRel(-45.46)]) {
    const aTrimZ = new THREE.Mesh(new THREE.BoxGeometry(9.36, 0.018, 0.08), gold);
    aTrimZ.position.set(0, gFloorY + 0.009, sz);
    interior.add(aTrimZ);
  }
  for (const sx of [-4.64, 4.64]) {
    const aTrimX = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 2.60), gold);
    aTrimX.position.set(sx, gFloorY + 0.009, zRel(-46.8));
    interior.add(aTrimX);
  }

  const westMonkCarpet = new THREE.Mesh(
    createUvScaledBox(3.56, 0.016, 10.6, 2.0, 4.5),
    runnerMat,
  );
  westMonkCarpet.position.set(-8.6, gFloorY + 0.008, gz);
  westMonkCarpet.receiveShadow = true;
  for (const sx of [-10.42, -6.78]) {
    const wTrimX = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 10.6), gold);
    wTrimX.position.set(sx, gFloorY + 0.009, gz);
    interior.add(wTrimX);
  }
  for (const sz of [zRel(-48.84), zRel(-38.16)]) {
    const wTrimZ = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.018, 0.08), gold);
    wTrimZ.position.set(-8.6, gFloorY + 0.009, sz);
    interior.add(wTrimZ);
  }

  const wheelCarpet = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.48, 0.016, 28),
    runnerMat,
  );
  wheelCarpet.position.set(7.6, gFloorY + 0.008, zRel(-43.0));
  wheelCarpet.receiveShadow = true;
  const wheelCarpetRim = new THREE.Mesh(new THREE.TorusGeometry(1.49, 0.018, 8, 32), gold);
  wheelCarpetRim.rotation.x = Math.PI * 0.5;
  wheelCarpetRim.position.set(7.6, gFloorY + 0.012, zRel(-43.0));
  interior.add(centerCarpet, altarCarpet, westMonkCarpet, wheelCarpet, wheelCarpetRim);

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
    [-gHalfX + wallThick + 0.04, gFloorY + 3.25, zRel(-39.5), Math.PI * 0.5, 1.38, 2.24],
    [-gHalfX + wallThick + 0.04, gFloorY + 3.25, gz, Math.PI * 0.5, 1.38, 2.24],
    [-gHalfX + wallThick + 0.04, gFloorY + 3.25, zRel(-47.5), Math.PI * 0.5, 1.38, 2.24],
    [gHalfX - wallThick - 0.04, gFloorY + 3.25, zRel(-39.5), -Math.PI * 0.5, 1.38, 2.24],
    [gHalfX - wallThick - 0.04, gFloorY + 3.25, gz, -Math.PI * 0.5, 1.38, 2.24],
    [gHalfX - wallThick - 0.04, gFloorY + 3.25, zRel(-47.5), -Math.PI * 0.5, 1.38, 2.24],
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
  for (const bz of [-48.2, -45.5, -43.0, -40.5, -37.8].map(zRel)) {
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
    for (const rz of [-46.8, -44.2, -41.8, -39.1].map(zRel)) {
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
  dugCanopy.position.set(0, dugY, zRel(-43.0));
  const dugTopDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.65, 0.42, 24),
    brocade,
  );
  dugTopDome.position.y = 0.21;
  const dugSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.72, 0.36, 28, 1, true),
    mats.saffronSilkMat,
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
    [-2.4, gFloorY + wallH - 0.25, zRel(-39.2)],
    [2.4, gFloorY + wallH - 0.25, zRel(-39.2)],
    [-2.4, gFloorY + wallH - 0.25, zRel(-43.2)],
    [2.4, gFloorY + wallH - 0.25, zRel(-43.2)],
    [-2.8, gFloorY + wallH - 0.25, zRel(-46.8)],
    [2.8, gFloorY + wallH - 0.25, zRel(-46.8)],
  ];
  for (const [lx, ly, lz] of chandelierSpots) {
    const lamp = buildGateHangingLantern(0.68, mats);
    lamp.scale.setScalar(1.32);
    lamp.position.set(lx, ly, lz);
    interior.add(lamp);
  }

  // =========================================================================
  // 7. FOUR MONUMENTAL TURNED LACQUER HALL COLUMNS
  // =========================================================================
  for (const px of [-4.6, 4.6]) {
    for (const pz of [zRel(-40.5), zRel(-45.5)]) {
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
        new THREE.CylinderGeometry(0.14, 0.16, 1.18, 20),
        mats.crimsonBrocadeMat,
      );
      chePurCylinder.position.set(inwardSign * 0.86, 4.24, 0);
      const chePurTrim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.014, 8, 20), brightGold);
      chePurTrim.rotation.x = Math.PI * 0.5;
      chePurTrim.position.set(inwardSign * 0.86, 3.66, 0);
      colGroup.add(chePurTrim);
      const chePurCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 16), brightGold);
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
  const altarZ = zRel(-49.25);
  const altarBaseY = gFloorY;
  const altarGroup = new THREE.Group();

  // Multi-Tiered Carved Lacquer & Gold Tibetan Seng-tri (Lion Throne) Altar Platform (strictly separated Y/Z!)
  const altarTier1 = new THREE.Mesh(
    createUvScaledBox(8.56, 0.68, 2.36, 3.5, 0.6),
    vermilion,
  );
  altarTier1.position.set(0, altarBaseY + 0.34, altarZ); // z in [-50.43 .. -48.07], y in [0..0.68]
  altarTier1.castShadow = true;
  altarTier1.receiveShadow = true;

  const altarTier1Trim = new THREE.Mesh(new THREE.BoxGeometry(8.68, 0.07, 2.44), gold);
  altarTier1Trim.position.set(0, altarBaseY + 0.715, altarZ); // y in [0.68..0.75]

  const altarTier2 = new THREE.Mesh(
    createUvScaledBox(8.18, 0.43, 1.74, 3.2, 0.4),
    teak,
  );
  altarTier2.position.set(0, altarBaseY + 0.965, altarZ - 0.17); // z in [-50.29 .. -48.55], y in [0.75..1.18]
  altarTier2.castShadow = true;

  const altarTier2Trim = new THREE.Mesh(new THREE.BoxGeometry(8.28, 0.07, 1.82), brightGold);
  altarTier2Trim.position.set(0, altarBaseY + 1.215, altarZ - 0.17); // y in [1.18..1.25]

  // Draped Crimson Brocade Altar Frontals with Golden Medallions & Fringe Tassels (strictly below Tier1Trim!)
  const frontalCloth = new THREE.Mesh(
    createUvScaledBox(7.85, 0.58, 0.036, 4.2, 0.6),
    brocade,
  );
  frontalCloth.position.set(0, altarBaseY + 0.38, altarZ + 1.20); // z = -48.05, y in [0.09..0.67]
  for (let m = -3; m <= 3; m++) {
    const med = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 18), brightGold);
    med.position.set(m * 1.05, altarBaseY + 0.40, altarZ + 1.225);
    const gem = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      m % 2 === 0 ? turq : coral,
    );
    gem.scale.set(1, 1, 0.55);
    gem.position.set(m * 1.05, altarBaseY + 0.40, altarZ + 1.23);
    altarGroup.add(med, gem);
  }
  for (let t = -10; t <= 10; t++) {
    const tas = buildTibetanSilkTassel(mats, 1.12, t % 2 === 0);
    tas.position.set(t * 0.36, altarBaseY + 0.07, altarZ + 1.22);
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

  // Ritual Altar Offerings on Altar Tier 1 Shelf (y = altarBaseY + 0.75, shelf1Z = -48.32 -> 100% clear of 108 lamp rack!)
  const shelf1Y = altarBaseY + 0.75;
  const shelf1Z = altarZ + 0.93; // -48.32
  // 7 Traditional Brass Ting Water Offering Bowls directly before Shakyamuni
  for (let b = -3; b <= 3; b++) {
    const bowl = new THREE.Mesh(mCache.tingBowlGeo, brass);
    bowl.position.set(b * 0.24, shelf1Y, shelf1Z);
    altarGroup.add(bowl);
  }
  // Flanking Sculpted Tibetan Butter-Sculpture Tormas, Golden Mandala Tower & Ritual Bumpa Vase
  for (const sx of [-1, 1]) {
    const torma = buildSculptedButterTorma(mats, sx < 0 ? 'crimson' : 'gold');
    torma.position.set(sx * 1.48, shelf1Y, shelf1Z);
    altarGroup.add(torma);
  }
  const mandalaOffering = buildDetailedMandalaOffering(mats);
  mandalaOffering.position.set(-2.22, shelf1Y, shelf1Z);
  const bumpaOffering = buildDetailedAltarBumpa(mats);
  bumpaOffering.position.set(2.22, shelf1Y, shelf1Z);
  altarGroup.add(mandalaOffering, bumpaOffering);

  // Twin Flanking Cast-Bronze Dhupauri Incense Cauldrons beside Main Altar
  for (const sx of [-1, 1]) {
    const altarCauldron = buildMonumentalDhupauriCauldron(mats, 0.88);
    altarCauldron.staticParts.position.set(sx * 3.82, altarBaseY, altarZ + 1.65);
    altarCauldron.smokeNode.position.set(sx * 3.82, altarBaseY + 1.04, altarZ + 1.65);
    markSubtreeNonCollidable(altarCauldron.smokeNode);
    altarGroup.add(altarCauldron.staticParts);
    smokeNodes.push(altarCauldron.smokeNode);
  }

  // 3 Stepped Brass-and-Teak Butter Lamp Racks cleanly in front of Altar
  for (let row = 0; row < 3; row++) {
    const rackY = gFloorY + 0.62 + row * 0.14;
    const rackZ = zRel(-47.60 - row * 0.16);
    const rackBoard = new THREE.Mesh(new THREE.BoxGeometry(8.62, 0.030, 0.15), brass);
    rackBoard.position.set(0, rackY, rackZ);
    altarGroup.add(rackBoard);
    if (row === 0) {
      for (const lx of [-4.15, -2.08, 0, 2.08, 4.15]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.61, 0.50), deepTeak);
        leg.position.set(lx, gFloorY + 0.305, zRel(-47.76));
        altarGroup.add(leg);
      }
    }
  }
  altarGroup.add(altarTier1, altarTier1Trim, altarTier2, altarTier2Trim, frontalCloth);
  markSubtreeNonCollidable(altarGroup);
  staticGroup.add(altarGroup);

  // =========================================================================
  // 9. CEREMONIAL HAMMERED BRONZE SINGING BOWL ALTAR TABLE
  // =========================================================================
  const bowlTableZ = zRel(-46.8);
  const bowlTableH = 0.78;
  const bowlTableGroup = new THREE.Group();
  bowlTableGroup.position.set(0, gFloorY, bowlTableZ);

  const btCore = new THREE.Mesh(createUvScaledBox(1.88, bowlTableH - 0.15, 0.82, 1.4, 0.5), vermilion);
  btCore.position.y = (bowlTableH - 0.15) * 0.5 + 0.075;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, bowlTableH - 0.10, 0.11), deepTeak);
      leg.position.set(sx * 0.94, 0.055 + (bowlTableH - 0.10) * 0.5, sz * 0.40);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.14), bronze);
      shoe.position.set(sx * 0.94, 0.0275, sz * 0.40);
      bowlTableGroup.add(leg, shoe);
    }
  }
  const btGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.020, 0.98), gold);
  btGoldTrim.position.y = bowlTableH - 0.068; // y in [0.702 .. 0.722]
  const btTop = new THREE.Mesh(createUvScaledBox(2.14, 0.058, 1.02, 1.8, 0.8), teak);
  btTop.position.y = bowlTableH - 0.029; // y in [0.722 .. 0.780] -> zero overlap!
  btTop.castShadow = true;
  btTop.receiveShadow = true;
  const btRunner = new THREE.Mesh(createUvScaledBox(1.58, 0.014, 1.05, 1.2, 1.0), brocade);
  btRunner.position.y = bowlTableH + 0.007;
  for (const sz of [-1, 1]) {
    const btFlap = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.055, 0.008), brocade);
    btFlap.position.set(0, bowlTableH - 0.026, sz * 0.525);
    const btFlapTrim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.010, 0.010), brightGold);
    btFlapTrim.position.set(0, bowlTableH - 0.055, sz * 0.525);
    bowlTableGroup.add(btFlap, btFlapTrim);
  }
  const btFrontMed = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20), brightGold);
  btFrontMed.position.set(0, bowlTableH * 0.52, 0.425);
  const btFrontGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), turq);
  btFrontGem.scale.set(1, 1, 0.5);
  btFrontGem.position.set(0, bowlTableH * 0.52, 0.435);
  bowlTableGroup.add(btCore, btGoldTrim, btTop, btRunner, btFrontMed, btFrontGem);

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
  ghanta.position.set(-0.62, bowlTableH + 0.014, -0.05);
  const tableDorje = buildDetailedDorjeVajra(mats, 1.05);
  tableDorje.position.set(-0.56, bowlTableH + 0.032, 0.22);
  tableDorje.rotation.y = 0.42;
  const tableLamp = buildDetailedChoemeButterLamp(mats, 0.95);
  tableLamp.position.set(0.68, bowlTableH + 0.014, -0.18);

  bowlTableGroup.add(cushionRing, singingBowl, malletWrap, ghanta, tableDorje, tableLamp);
  markSubtreeNonCollidable(bowlTableGroup);
  staticGroup.add(bowlTableGroup);

  // =========================================================================
  // 10. WEST WING MONASTIC ASSEMBLY & CHANTING BAY (x in [-9.8 .. -7.45])
  // =========================================================================
  const westWing = new THREE.Group();
  for (let row = 0; row < 4; row++) {
    const cz = zRel(-48.0 + row * 2.45);
    const cushion = buildMonkMeditationCushion(mats);
    cushion.position.set(-8.95, gFloorY, cz);

    // Carved Tibetan Choktse Scripture Desk placed cleanly in front of cushion (east side facing altar/aisle)
    const desk = buildChoktseScriptureDesk(mats, 0.92, 0.42, 0.56, row);
    desk.position.set(-7.96, gFloorY, cz);
    desk.rotation.y = -Math.PI * 0.5;
    westWing.add(cushion, desk);
  }

  // Ceremonial Standing Nga Monastery Frame Drum with Yak-Hide Heads, Tension Lacings & Brass Studs
  const ngaStand = buildNgaMonasteryDrum(mats);
  ngaStand.position.set(-9.68, gFloorY, gz);
  westWing.add(ngaStand);
  markSubtreeNonCollidable(westWing);
  staticGroup.add(westWing);

  // =========================================================================
  // 11. EAST WING GIANT FLOOR-TO-CEILING PRAYER WHEEL PAVILION
  // =========================================================================
  // Stationary 4-Post Carved Vermilion Canopy Housing strictly inside r <= 1.48m!
  const wheelHousing = new THREE.Group();
  wheelHousing.position.set(7.6, gFloorY, zRel(-43.0));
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
  giantWheelGroup.position.set(7.6, gFloorY, zRel(-43.0));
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
  // 12. 108 VOLUMETRIC SHADER-ANIMATED BUTTER LAMPS + INTERIOR LIGHTING + HIT TARGET
  // =========================================================================
  const lampCount = 108;
  const cupScale = 0.72;
  const fireParts = getSharedFlameRigParts();
  const teardropGeo = getSacredTeardropFlameGeo();

  const lampCupsInst = new THREE.InstancedMesh(
    gCache.choemeLampGeo,
    mats.prayerWheelBrassMat,
    lampCount,
  );
  const lampGheeInst = new THREE.InstancedMesh(
    getConcaveGheeMeniscusGeo(),
    getRealisticMoltenGheeMat(),
    lampCount,
  );
  const lampWicksInst = new THREE.InstancedMesh(
    fireParts.wickStalkGeo,
    fireParts.wickCottonMat,
    lampCount,
  );
  const lampCharInst = new THREE.InstancedMesh(
    fireParts.wickCharGeo,
    fireParts.wickCharMat,
    lampCount,
  );
  const lampEmberInst = new THREE.InstancedMesh(
    fireParts.wickEmberGeo,
    fireParts.wickEmberMat,
    lampCount,
  );
  const lampFlamesInst = new THREE.InstancedMesh(
    teardropGeo,
    getFlameBodyShaderMat(),
    lampCount,
  );
  lampFlamesInst.renderOrder = 4;

  const lampCoreFlamesInst = new THREE.InstancedMesh(
    teardropGeo,
    getFlameCoreShaderMat(),
    lampCount,
  );
  lampCoreFlamesInst.renderOrder = 5;

  const lampHalosInst = new THREE.InstancedMesh(
    fireParts.haloSphereGeo,
    fireParts.haloMat,
    lampCount,
  );
  lampHalosInst.renderOrder = 6;

  for (const inst of [
    lampCupsInst,
    lampGheeInst,
    lampWicksInst,
    lampCharInst,
    lampEmberInst,
    lampFlamesInst,
    lampCoreFlamesInst,
    lampHalosInst,
  ]) {
    inst.userData.noMerge = true;
    inst.userData.nonCollidable = true;
  }

  const dummy = new THREE.Object3D();
  const flameOrigins: Array<{ x: number; y: number; z: number; phase: number }> = [];
  const gheeRadius = 0.044;
  const flameSx = 0.0175 / 0.49;
  const flameSy = 0.078 / 1.48;

  for (let i = 0; i < lampCount; i++) {
    const row = Math.floor(i / 36);
    const col = i % 36;
    const lx = -4.2 + (col / 35) * 8.4;
    const ly = gFloorY + 0.635 + row * 0.14;
    const lz = zRel(-47.60 - row * 0.16);

    // 1. Turned Choeme Chalice Cup
    dummy.position.set(lx, ly, lz);
    dummy.scale.set(cupScale, cupScale, cupScale);
    dummy.rotation.set(0, (i * 0.7) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    lampCupsInst.setMatrixAt(i, dummy.matrix);

    // 2. Concave Clearcoated Molten Ghee Pool inside Chalice Rim (rim y = 0.151 * 0.72 = 0.109)
    const gheeY = ly + 0.108;
    dummy.position.set(lx, gheeY, lz);
    dummy.scale.set(gheeRadius, 1.0, gheeRadius);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampGheeInst.setMatrixAt(i, dummy.matrix);

    // 3. Charred Cotton Wick + Glowing Ember Coal Tip
    const wickScale = 0.66;
    dummy.position.set(lx, gheeY, lz);
    dummy.scale.set(wickScale, wickScale, wickScale);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0.05);
    dummy.updateMatrix();
    lampWicksInst.setMatrixAt(i, dummy.matrix);
    lampCharInst.setMatrixAt(i, dummy.matrix);
    lampEmberInst.setMatrixAt(i, dummy.matrix);

    // 4. Turbulent Translucent Crimson-Orange-Blue Outer Flame & Incandescent Core
    const flameY = gheeY + 0.006;
    dummy.position.set(lx, flameY, lz);
    dummy.scale.set(flameSx, flameSy, flameSx);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampFlamesInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, flameY + 0.002, lz);
    dummy.scale.set(flameSx * 0.36, flameSy * 0.44, flameSx * 0.36);
    dummy.updateMatrix();
    lampCoreFlamesInst.setMatrixAt(i, dummy.matrix);

    // 5. Edge-free Fresnel Warm Fire Corona Glow
    dummy.position.set(lx, flameY + 0.024, lz);
    dummy.scale.set(0.095, 0.115, 0.095);
    dummy.updateMatrix();
    lampHalosInst.setMatrixAt(i, dummy.matrix);

    flameOrigins.push({ x: lx, y: flameY, z: lz, phase: i * 0.37 });
  }

  for (const inst of [
    lampCupsInst,
    lampGheeInst,
    lampWicksInst,
    lampCharInst,
    lampEmberInst,
    lampFlamesInst,
    lampCoreFlamesInst,
    lampHalosInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  }

  const gompaLight = new THREE.PointLight(0xffb45a, 4.2, 24, 1.5);
  gompaLight.position.set(0, gFloorY + 4.4, zRel(-44.2));

  const gompaBowlHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  gompaBowlHitTarget.position.set(0, gFloorY + 1.05, zRel(-46.8));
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
    lampCoreFlamesInst,
    lampExtraInsts: [lampGheeInst, lampWicksInst, lampCharInst, lampEmberInst, lampHalosInst],
    flameOrigins,
    gompaLight,
    gompaBowlHitTarget,
    smokeNodes,
  };
}
