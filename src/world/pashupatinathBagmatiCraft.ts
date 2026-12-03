import * as THREE from 'three';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { PASHUPATI_COMPLEX } from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  buildCarvedAnkhiJhyaWindow,
  buildCarvedTundalStrut,
} from './pashupatinathTempleCraft';
import {
  BagmatiPrecinctMaterials,
  buildDetailedMarigoldWreath,
  buildDetailedShivaLingamWithYoniPeeth,
  getBagmatiPrecinctMaterials,
} from './pashupatinathBagmatiBridgeCraft';
import {
  buildAshtamangalaRosetteMedallion,
  buildDetailedGwakhapDiyoNiche,
  buildDetailedHangingTempleLantern,
  buildSculptedPadmaDiyoLamp,
} from './pashupatinathTempleDetails';

/**
 * Scales BoxGeometry UVs per face according to world dimensions (in meters)
 * so RepeatWrapping textures (Dachi Appa brick, white plaster, granite flagstones,
 * Jhingati tiles, Sal wood) render at true life-size physical scale instead of stretching.
 */
function createUvScaledBox(
  w: number,
  h: number,
  d: number,
  tileU = 1.2,
  tileV = 1.2,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv');
  const norm = geo.getAttribute('normal');
  if (!uv || !norm) return geo;

  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let su = 1;
    let sv = 1;
    if (nx > 0.5) {
      // ±X faces: span Z (d) by Y (h)
      su = d / tileU;
      sv = h / tileV;
    } else if (ny > 0.5) {
      // ±Y faces: span X (w) by Z (d)
      su = w / tileU;
      sv = d / tileV;
    } else {
      // ±Z faces: span X (w) by Y (h)
      su = w / tileU;
      sv = h / tileV;
    }
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

interface PatiSharedGeos {
  colShaftGeo: THREE.BufferGeometry;
  methaWingGeo: THREE.BufferGeometry;
  balusterGeo: THREE.BufferGeometry;
  gajurFinialGeo: THREE.BufferGeometry;
  kinkiniBellGeo: THREE.BufferGeometry;
  bollardDrumGeo: THREE.BufferGeometry;
  parapetMerlonCapGeo: THREE.BufferGeometry;
  parapetKalashGeo: THREE.BufferGeometry;
  parapetCuspedArchGeo: THREE.BufferGeometry;
}

let cachedPatiGeos: PatiSharedGeos | null = null;

function getPatiSharedGeos(): PatiSharedGeos {
  if (cachedPatiGeos) return cachedPatiGeos;

  // 1. Turned 20-segment Sal-wood Thamba shaft (normalized Y in [0..1])
  const shaftPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.128, 0.04),
    new THREE.Vector2(0.104, 0.08),
    new THREE.Vector2(0.106, 0.35),
    new THREE.Vector2(0.126, 0.39),
    new THREE.Vector2(0.126, 0.53),
    new THREE.Vector2(0.098, 0.57),
    new THREE.Vector2(0.092, 0.88),
    new THREE.Vector2(0.122, 0.94),
    new THREE.Vector2(0.110, 1.0),
    new THREE.Vector2(0.0, 1.0),
  ];
  const colShaftGeo = weldLatheSeamNormals(new THREE.LatheGeometry(shaftPts, 20), 20);

  // 2. Sculpted Newari Winged Metha Bracket Capital
  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.14, 0);
  wingShape.lineTo(0.14, 0);
  wingShape.lineTo(0.38, 0.13);
  wingShape.bezierCurveTo(0.44, 0.19, 0.35, 0.24, 0.26, 0.24);
  wingShape.lineTo(-0.26, 0.24);
  wingShape.bezierCurveTo(-0.35, 0.24, -0.44, 0.19, -0.38, 0.13);
  wingShape.closePath();
  const methaWingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  methaWingGeo.translate(0, 0, -0.12);
  methaWingGeo.computeVertexNormals();

  // 3. Turned Lathe Baluster for Phalcha benches & railings (normalized Y in [0..1])
  const balPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.036, 0.12),
    new THREE.Vector2(0.022, 0.24),
    new THREE.Vector2(0.048, 0.44),
    new THREE.Vector2(0.048, 0.56),
    new THREE.Vector2(0.024, 0.74),
    new THREE.Vector2(0.038, 0.88),
    new THREE.Vector2(0.044, 1.0),
    new THREE.Vector2(0.0, 1.0),
  ];
  const balusterGeo = weldLatheSeamNormals(new THREE.LatheGeometry(balPts, 14), 14);

  // 4. Multi-tier Turned Brass Gajur Roof Finial (height ~0.58m)
  const gajurPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.140, 0.045),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.135, 0.15),
    new THREE.Vector2(0.130, 0.22),
    new THREE.Vector2(0.068, 0.29),
    new THREE.Vector2(0.108, 0.32),
    new THREE.Vector2(0.052, 0.36),
    new THREE.Vector2(0.032, 0.44),
    new THREE.Vector2(0.044, 0.47),
    new THREE.Vector2(0.012, 0.56),
    new THREE.Vector2(0.0, 0.60),
  ];
  const gajurFinialGeo = weldLatheSeamNormals(new THREE.LatheGeometry(gajurPts, 18), 18);

  // 5. Turned Hanging Brass Kinkini Eave Bell (height ~0.16m)
  const bellPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.046, 0.028),
    new THREE.Vector2(0.036, 0.075),
    new THREE.Vector2(0.028, 0.115),
    new THREE.Vector2(0.014, 0.145),
    new THREE.Vector2(0.0, 0.155),
  ];
  const kinkiniBellGeo = weldLatheSeamNormals(new THREE.LatheGeometry(bellPts, 12), 12);

  // 6. Carved Granite Stair Newel Lotus Bollard (height ~0.52m)
  const bollardPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.17, 0.13),
    new THREE.Vector2(0.21, 0.22),
    new THREE.Vector2(0.19, 0.30),
    new THREE.Vector2(0.12, 0.38),
    new THREE.Vector2(0.15, 0.43),
    new THREE.Vector2(0.08, 0.49),
    new THREE.Vector2(0.0, 0.52),
  ];
  const bollardDrumGeo = weldLatheSeamNormals(new THREE.LatheGeometry(bollardPts, 16), 16);

  // 7. Parapet Pier Chamfered Cap & Brass Kalash Finial
  const parapetMerlonCapGeo = new THREE.CylinderGeometry(0.18, 0.31, 0.12, 4);
  parapetMerlonCapGeo.rotateY(Math.PI * 0.25);

  const pKalashPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.052, 0.035),
    new THREE.Vector2(0.072, 0.075),
    new THREE.Vector2(0.038, 0.115),
    new THREE.Vector2(0.048, 0.135),
    new THREE.Vector2(0.012, 0.19),
    new THREE.Vector2(0.0, 0.21),
  ];
  const parapetKalashGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pKalashPts, 14), 14);

  // 8. Extruded Carved Newari Cusped Blind-Arch Frame for Recessed Parapet Dado Bays
  const archOuter = new THREE.Shape();
  archOuter.moveTo(-0.36, -0.185);
  archOuter.lineTo(0.36, -0.185);
  archOuter.lineTo(0.36, 0.09);
  archOuter.quadraticCurveTo(0.22, 0.185, 0, 0.185);
  archOuter.quadraticCurveTo(-0.22, 0.185, -0.36, 0.09);
  archOuter.closePath();

  const archHole = new THREE.Path();
  archHole.moveTo(-0.28, -0.155);
  archHole.lineTo(0.28, -0.155);
  archHole.lineTo(0.28, -0.01);
  archHole.quadraticCurveTo(0.27, 0.072, 0.13, 0.058);
  archHole.quadraticCurveTo(0.11, 0.140, 0, 0.146);
  archHole.quadraticCurveTo(-0.11, 0.140, -0.13, 0.058);
  archHole.quadraticCurveTo(-0.27, 0.072, -0.28, -0.01);
  archHole.closePath();
  archOuter.holes.push(archHole);

  const parapetCuspedArchGeo = new THREE.ExtrudeGeometry(archOuter, {
    depth: 0.030,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: 6,
  });
  parapetCuspedArchGeo.translate(0, 0, -0.015);
  parapetCuspedArchGeo.computeVertexNormals();

  cachedPatiGeos = {
    colShaftGeo,
    methaWingGeo,
    balusterGeo,
    gajurFinialGeo,
    kinkiniBellGeo,
    bollardDrumGeo,
    parapetMerlonCapGeo,
    parapetKalashGeo,
    parapetCuspedArchGeo,
  };
  return cachedPatiGeos;
}

/**
 * Builds an ornate Newari carved Sal-Wood Thamba veranda column with stepped
 * black basalt & granite Ilaka shoe, 20-seg Lathe shaft, carved Kumbha block,
 * cast-gold & aged-bronze collars, and dual-axis winged Metha bracket capital.
 */
function buildPatiThambaColumn(
  columnHeight: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const geos = getPatiSharedGeos();
  const col = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const bronze = mats.agedBronzeMat;
  const gold = mats.castGoldSculptureMat;

  // 1. Stepped Stone Ilaka Shoe (0 .. 0.24m)
  const shoeFoot = new THREE.Mesh(
    createUvScaledBox(0.42, 0.14, 0.42, 0.8, 0.8),
    mats.blackBasaltMat,
  );
  shoeFoot.position.y = 0.07;
  shoeFoot.castShadow = true;
  shoeFoot.receiveShadow = true;

  const shoeCap = new THREE.Mesh(
    createUvScaledBox(0.34, 0.08, 0.34, 0.8, 0.8),
    mats.granitePlinthMat,
  );
  shoeCap.position.y = 0.18;
  shoeCap.receiveShadow = true;

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.016, 8, 18), bronze);
  baseRing.rotation.x = Math.PI * 0.5;
  baseRing.position.y = 0.23;
  col.add(shoeFoot, shoeCap, baseRing);

  // 2. Lathe-Turned Sal-Wood Shaft (0.22 .. columnHeight - 0.34)
  const shaftTop = columnHeight - 0.34;
  const shaftSpan = Math.max(1.2, shaftTop - 0.22);
  const shaft = new THREE.Mesh(geos.colShaftGeo, wood);
  shaft.scale.set(1, shaftSpan, 1);
  shaft.position.y = 0.22;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  col.add(shaft);

  // Carved square Kumbha mid-relief block + bronze & gold lotus bands
  const kumbha = new THREE.Mesh(
    createUvScaledBox(0.255, 0.32, 0.255, 0.6, 0.6),
    wood,
  );
  kumbha.position.y = 0.22 + 0.46 * shaftSpan;
  kumbha.castShadow = true;

  const midBand = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.013, 8, 18), gold);
  midBand.rotation.x = Math.PI * 0.5;
  midBand.position.y = 0.22 + 0.565 * shaftSpan;

  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 8, 18), bronze);
  neckRing.rotation.x = Math.PI * 0.5;
  neckRing.position.y = shaftTop - 0.06;
  col.add(kumbha, midBand, neckRing);

  // 3. Dual-Axis Winged Metha Bracket Capital (shaftTop .. columnHeight)
  const capNeck = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.085, 0.29), wood);
  capNeck.position.y = shaftTop + 0.0425;

  const methaZ = new THREE.Mesh(geos.methaWingGeo, wood);
  methaZ.rotation.y = Math.PI * 0.5; // wings span longitudinally along Z
  methaZ.position.y = shaftTop + 0.085;
  methaZ.castShadow = true;

  const methaX = new THREE.Mesh(geos.methaWingGeo, wood);
  methaX.scale.set(0.76, 0.90, 0.76);
  methaX.position.y = shaftTop + 0.105;

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), wood);
  abacus.position.y = columnHeight - 0.025;

  col.add(capNeck, methaZ, methaX, abacus);
  return col;
}

/**
 * Builds an ornate circular Newari Gaa-Jhya / Ashtamangala Mandala gable window
 * with turned timber torus frame, diagonal lattice spokes, bronze lotus boss, and Surya-Chandra crest.
 */
function buildCircularGaaJhyaWindow(mats: PashupatinathPbrMaterials): THREE.Group {
  const win = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const lattice = mats.salLatticeMat;
  const bronze = mats.agedBronzeMat;
  const gold = mats.castGoldSculptureMat;

  // Deep recessed shadow backing
  const backDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), mats.blackBasaltMat);
  backDisc.rotation.x = Math.PI * 0.5;
  backDisc.position.z = 0.02;

  // Stepped circular outer wooden frame rings
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.068, 10, 28), wood);
  outerRing.position.z = 0.07;
  outerRing.castShadow = true;

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 8, 24), wood);
  innerRing.position.z = 0.075;

  const bronzeFiligree = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.014, 8, 24), bronze);
  bronzeFiligree.position.z = 0.105;

  win.add(backDisc, outerRing, innerRing, bronzeFiligree);

  // 8 radial & diagonal lattice bars inside circular opening
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.68, 0.038), lattice);
    bar.rotation.z = (i * Math.PI) / 4;
    bar.position.z = 0.065;
    win.add(bar);
  }

  // Central carved lotus rosette medallion
  const rosette = buildAshtamangalaRosetteMedallion(mats, 1.05);
  rosette.position.z = 0.09;
  win.add(rosette);

  // Crowned miniature Surya-Kalash crest above circular frame
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 10), gold);
  crest.position.set(0, 0.58, 0.08);
  const crestNeck = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 14), bronze);
  crestNeck.rotation.x = Math.PI * 0.5;
  crestNeck.position.set(0, 0.49, 0.08);
  win.add(crest, crestNeck);

  return win;
}

/**
 * Builds an authentic Newari Phalcha sloped-back resting bench + openwork balustrade
 * with turned Lathe balusters, diagonal Tikijhya lattice framing & brass handrail finials.
 */
function buildNewariPhalchaBenchBay(
  bayLen: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const geos = getPatiSharedGeos();
  const bay = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const lattice = mats.salLatticeMat;
  const bronze = mats.agedBronzeMat;

  // 1. Molded bench seat plank (resting at y = 0.42 above deck -> top at y = 0.46)
  const seat = new THREE.Mesh(
    createUvScaledBox(0.60, 0.08, bayLen, 0.8, 0.8),
    wood,
  );
  seat.position.set(-0.26, 0.42, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;

  // Carved front seat apron trim
  const apron = new THREE.Mesh(
    createUvScaledBox(0.06, 0.09, bayLen - 0.14, 0.6, 0.6),
    wood,
  );
  apron.position.set(-0.54, 0.34, 0);
  bay.add(seat, apron);

  // 3 pairs of carved bench legs + cross-stretchers (well clear of flanking column bases)
  const legCount = 3;
  for (let i = 0; i < legCount; i++) {
    const lz = -bayLen * 0.38 + (i / (legCount - 1)) * (bayLen * 0.76);
    for (const lx of [-0.46, -0.06]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.11), wood);
      leg.position.set(lx, 0.19, lz);
      leg.castShadow = true;
      bay.add(leg);
    }
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.09), wood);
    stretcher.position.set(-0.26, 0.14, lz);
    bay.add(stretcher);
  }

  // 2. Crisp Upright Framed Phalcha Backrest Balustrade (aligned cleanly between Thamba columns)
  const railGroup = new THREE.Group();
  railGroup.position.set(0, 0.46, 0);

  const bottomRail = new THREE.Mesh(
    createUvScaledBox(0.11, 0.07, bayLen, 0.6, 0.6),
    wood,
  );
  bottomRail.position.set(0, 0.035, 0);

  const topHandrail = new THREE.Mesh(
    createUvScaledBox(0.14, 0.08, bayLen, 0.6, 0.6),
    wood,
  );
  topHandrail.position.set(0, 0.50, 0);
  topHandrail.castShadow = true;
  railGroup.add(bottomRail, topHandrail);

  // Vertical mortised end-stiles framing both ends cleanly short of adjacent columns
  const stileCenterZ = bayLen * 0.5 - 0.0425;
  for (const sz of [-1, 1] as const) {
    const stile = new THREE.Mesh(
      createUvScaledBox(0.09, 0.39, 0.085, 0.6, 0.6),
      wood,
    );
    stile.position.set(0, 0.265, sz * stileCenterZ);
    stile.castShadow = true;
    railGroup.add(stile);
  }

  // 3 inner turned Lathe balusters + 4 bounded diagonal X-lattice cells
  const innerSpan = bayLen - 0.17;
  const cellCount = 4;
  const cellW = innerSpan / cellCount;

  for (let p = 1; p < cellCount; p++) {
    const pz = -innerSpan * 0.5 + p * cellW;
    const bal = new THREE.Mesh(geos.balusterGeo, wood);
    bal.scale.set(0.95, 0.39, 0.95);
    bal.position.set(0, 0.07, pz);
    bal.castShadow = true;

    // Collar ring wraps cleanly outside 0.0456m max baluster radius without z-clipping
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.0065, 8, 20), bronze);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, 0.265, pz);
    railGroup.add(bal, ring);
  }

  const diagSpanZ = cellW - 0.08;
  const diagSpanY = 0.36;
  const diagLen = Math.hypot(diagSpanZ, diagSpanY) - 0.02;
  const diagAng = Math.atan2(diagSpanZ, diagSpanY);

  for (let c = 0; c < cellCount; c++) {
    const midZ = -innerSpan * 0.5 + (c + 0.5) * cellW;
    for (const sgn of [-1, 1] as const) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.026, diagLen, 0.022), lattice);
      bar.position.set(0, 0.265, midZ);
      bar.rotation.x = sgn * diagAng;
      railGroup.add(bar);
    }
    const centerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bronze);
    centerBoss.scale.set(1.35, 1.0, 1.0);
    centerBoss.position.set(0, 0.265, midZ);
    railGroup.add(centerBoss);
  }

  bay.add(railGroup);
  return bay;
}

/**
 * Builds a hanging sculpted brass veranda oil lantern suspended from a Dhalin rafter.
 */
function buildHangingBrassLantern(
  dropLen: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  return buildDetailedHangingTempleLantern(dropLen, mats, { scale: 0.78 });
}

/**
 * Builds the hyper-detailed Newari Colonnaded Brick-and-Timber Pati / Sattal Resting House
 * overlooking Pashupatinath Aryaghat & Surya Ghat with mathematically watertight sloped roof,
 * overlapping Jhingati tile courses, turned Thamba columns, Metha bracket capitals,
 * carved Phalcha benches, Ankhi-Jhya & Gaa-Jhya windows, and Gwakhap oil-lamp niches.
 */
export function buildDetailedBagmatiPatiSattal(
  pz: number,
  pLen: number,
  courtyardY: number,
  mats: PashupatinathPbrMaterials,
  beaconLights: THREE.PointLight[],
): THREE.Group {
  const geos = getPatiSharedGeos();
  const pati = new THREE.Group();
  pati.position.set(46.20, courtyardY, pz);

  const roofSlope = -0.22; // pitches down cleanly toward +X (Bagmati River)
  const roofPivotY = 4.32;
  const wallX = -2.18;
  // Exact vertical Y of the rotated roofGroup origin plane (ly = 0) at horizontal offset lx:
  const roofSoffitAtX = (lx: number): number => roofPivotY + lx * Math.tan(roofSlope);

  // =========================================================================
  // 1. MULTI-TIERED GRANITE & DACHI APPA BRICK PLINTH + CEREMONIAL STAIRS
  // =========================================================================
  const pBaseCurb = new THREE.Mesh(
    createUvScaledBox(5.24, 0.16, pLen + 0.32, 1.4, 1.0),
    mats.granitePlinthMat,
  );
  pBaseCurb.position.y = 0.08;
  pBaseCurb.receiveShadow = true;

  const pMidStep = new THREE.Mesh(
    createUvScaledBox(5.10, 0.08, pLen + 0.18, 1.4, 1.0),
    mats.granitePlinthMat,
  );
  pMidStep.position.y = 0.20;
  pMidStep.receiveShadow = true;

  const pBrickPlinth = new THREE.Mesh(
    createUvScaledBox(4.96, 0.34, pLen, 1.1, 0.9),
    mats.dachiAppaBrickMat,
  );
  pBrickPlinth.position.y = 0.41;
  pBrickPlinth.receiveShadow = true;

  const pCapBorder = new THREE.Mesh(
    createUvScaledBox(5.14, 0.09, pLen + 0.16, 1.4, 1.0),
    mats.granitePlinthMat,
  );
  pCapBorder.position.y = 0.625;
  pCapBorder.receiveShadow = true;

  const pFlagstoneDeck = new THREE.Mesh(
    createUvScaledBox(4.94, 0.05, pLen - 0.06, 1.35, 1.35),
    mats.graniteFlagstoneMat,
  );
  pFlagstoneDeck.position.y = 0.695;
  pFlagstoneDeck.receiveShadow = true;

  pati.add(pBaseCurb, pMidStep, pBrickPlinth, pCapBorder, pFlagstoneDeck);

  // Recessed carved brick dado panels along the front (+X) plinth wall flanking the stairs
  for (const bz of [-6.0, -3.7, 3.7, 6.0]) {
    const dadoFrame = new THREE.Mesh(
      createUvScaledBox(0.05, 0.24, 1.75, 0.9, 0.9),
      mats.dachiAppaSootMat,
    );
    dadoFrame.position.set(2.495, 0.41, bz);
    pati.add(dadoFrame);
  }

  // Front ceremonial granite steps descending onto courtyard flagstones + smooth walkable ramp collider
  const visualStairs = new THREE.Group();
  visualStairs.userData.nonCollidable = true;
  for (let st = 0; st < 3; st++) {
    const stepTopY = 0.54 - st * 0.18;
    const stepCenterX = 2.68 + st * 0.36;
    const stepZLen = 4.26 - st * 0.02;
    const tread = new THREE.Mesh(
      createUvScaledBox(0.42, stepTopY - 0.004, stepZLen, 1.1, 1.1),
      mats.graniteFlagstoneMat,
    );
    tread.position.set(stepCenterX, (stepTopY - 0.004) * 0.5 + 0.002, 0);
    tread.receiveShadow = true;

    const nosing = new THREE.Mesh(
      createUvScaledBox(0.07, 0.048, stepZLen + 0.03, 1.0, 1.0),
      mats.granitePlinthMat,
    );
    nosing.position.set(stepCenterX + 0.19, stepTopY - 0.020, 0);
    visualStairs.add(tread, nosing);
  }
  pati.add(visualStairs);

  // Invisible continuous stair ramp collider (100% floorTris, ny >= 0.81, zero riser walls)
  const rampHalfW = 2.12;
  const rampPositions = new Float32Array([
    // Sloped ramp from courtyard (3.66, -0.02) up to top knee (2.62, 0.72)
    2.62, 0.72, -rampHalfW,
    3.66, -0.02, -rampHalfW,
    3.66, -0.02, rampHalfW,
    2.62, 0.72, rampHalfW,
    // Flat threshold bridge into flagstone deck (2.62 -> 2.40 at y=0.72)
    2.40, 0.72, -rampHalfW,
    2.62, 0.72, -rampHalfW,
    2.62, 0.72, rampHalfW,
    2.40, 0.72, rampHalfW,
  ]);
  const rampGeo = new THREE.BufferGeometry();
  rampGeo.setAttribute('position', new THREE.BufferAttribute(rampPositions, 3));
  rampGeo.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]);
  rampGeo.computeVertexNormals();
  const rampCollider = new THREE.Mesh(
    rampGeo,
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  rampCollider.name = `BagmatiPatiStairRamp_${pz >= 0 ? 'S' : 'N'}`;
  rampCollider.visible = false;
  rampCollider.userData.forceCollidable = true;
  rampCollider.userData.noMerge = true;
  pati.add(rampCollider);

  for (const sz of [-1, 1] as const) {
    const cheek = new THREE.Mesh(
      createUvScaledBox(1.16, 0.48, 0.34, 1.0, 1.0),
      mats.granitePlinthMat,
    );
    cheek.position.set(3.04, 0.244, sz * 2.32);
    cheek.castShadow = true;
    cheek.receiveShadow = true;

    const bollard = new THREE.Mesh(geos.bollardDrumGeo, mats.granitePlinthMat);
    bollard.scale.setScalar(0.82);
    bollard.position.set(3.38, 0.47, sz * 2.32);
    bollard.castShadow = true;

    const stairDiyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.72,
      includeHandle: false,
      flameHeight: 0.11,
      flameRadius: 0.022,
      haloScale: 0.36,
    });
    stairDiyo.position.set(2.74, 0.48, sz * 2.32);
    pati.add(cheek, bollard, stairDiyo);
  }

  // =========================================================================
  // 2. SEALED BACK WALL (COURTYARD & VERANDA FACES) + ANKHI-JHYA + GWAKHAP
  // =========================================================================
  const backWallTopY = roofSoffitAtX(wallX) + 0.06; // ~4.87m
  const backWallBotY = 1.82;
  const backWallH = backWallTopY - backWallBotY;
  const backWall = new THREE.Mesh(
    createUvScaledBox(0.44, backWallH, pLen - 0.44, 1.5, 1.5),
    mats.whitePlasterMat,
  );
  backWall.position.set(wallX, backWallBotY + backWallH * 0.5, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  // Lower terracotta Dachi Appa brick dado + projecting brick belt + carved Sal-wood Kapaas cornice
  const backDado = new THREE.Mesh(
    createUvScaledBox(0.50, 1.12, pLen - 0.36, 1.1, 0.9),
    mats.dachiAppaBrickMat,
  );
  backDado.position.set(wallX, 1.28, 0);
  backDado.castShadow = true;
  backDado.receiveShadow = true;

  const brickBelt = new THREE.Mesh(
    createUvScaledBox(0.54, 0.09, pLen - 0.34, 1.0, 0.6),
    mats.dachiAppaSootMat,
  );
  brickBelt.position.set(wallX, 1.84, 0);

  const backBelt = new THREE.Mesh(
    createUvScaledBox(0.58, 0.13, pLen - 0.32, 1.0, 0.5),
    mats.carvedSalWoodMat,
  );
  backBelt.position.set(wallX, 1.94, 0);

  // Top timber wall-plate beam cleanly tucked under sloped roof soffit
  const backWallPlate = new THREE.Mesh(
    createUvScaledBox(0.56, 0.20, pLen - 0.34, 1.0, 0.5),
    mats.carvedSalWoodMat,
  );
  backWallPlate.position.set(wallX, roofSoffitAtX(wallX) - 0.06, 0);
  pati.add(backWall, backDado, brickBelt, backBelt, backWallPlate);

  // Carved dentil blocks running under the back belt cornice on both sides
  for (let di = 0; di < 34; di++) {
    const dz = -pLen * 0.46 + (di / 33) * (pLen * 0.92);
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.055, 0.085), mats.carvedSalWoodMat);
    dentil.position.set(wallX, 1.855, dz);
    pati.add(dentil);
  }

  // 6 Vertical Carved Sal-Wood Wall Pilasters with basalt bases & winged bracket capitals
  for (let pi = 0; pi < 6; pi++) {
    const pilZ = -pLen * 0.45 + (pi / 5) * (pLen * 0.90);
    const pilBase = new THREE.Mesh(
      createUvScaledBox(0.60, 0.16, 0.30, 0.6, 0.6),
      mats.blackBasaltMat,
    );
    pilBase.position.set(wallX, 0.805, pilZ);

    const pilH = roofSoffitAtX(wallX) - 0.24 - 0.88;
    const pil = new THREE.Mesh(
      createUvScaledBox(0.51, pilH, 0.22, 0.8, 1.2),
      mats.carvedSalWoodMat,
    );
    pil.position.set(wallX, 0.88 + pilH * 0.5, pilZ);

    const pilCap = new THREE.Mesh(geos.methaWingGeo, mats.carvedSalWoodMat);
    pilCap.rotation.y = Math.PI * 0.5;
    pilCap.scale.set(0.85, 0.82, 2.25);
    pilCap.position.set(wallX, roofSoffitAtX(wallX) - 0.30, pilZ);

    pati.add(pilBase, pil, pilCap);

    // Recessed carved terracotta dado panel in each bay between pilasters
    if (pi < 5) {
      const nextPilZ = -pLen * 0.45 + ((pi + 1) / 5) * (pLen * 0.90);
      const bayMidZ = (pilZ + nextPilZ) * 0.5;
      const bayPanelW = nextPilZ - pilZ - 0.68;
      if (bayPanelW > 0.5) {
        const recessedDado = new THREE.Mesh(
          createUvScaledBox(0.53, 0.72, bayPanelW, 0.9, 0.9),
          mats.dachiAppaSootMat,
        );
        recessedDado.position.set(wallX, 1.32, bayMidZ);
        pati.add(recessedDado);
      }
    }
  }

  // 3 Museum-Grade Ankhi-Jhya Lattice Windows along Back Wall (facing both Veranda +X & Courtyard -X)
  for (const wz of [-5.2, 0, 5.2]) {
    const winIn = buildCarvedAnkhiJhyaWindow(mats);
    winIn.scale.setScalar(0.84);
    winIn.rotation.y = Math.PI * 0.5;
    winIn.position.set(wallX + 0.23, 2.94, wz);

    const winOut = buildCarvedAnkhiJhyaWindow(mats);
    winOut.scale.setScalar(0.84);
    winOut.rotation.y = -Math.PI * 0.5;
    winOut.position.set(wallX - 0.23, 2.94, wz);
    pati.add(winIn, winOut);
  }

  // 2 Interior Recessed Gwakhap Brass Oil-Lamp Niches on piers between windows
  for (const nz of [-2.6, 2.6]) {
    const niche = buildDetailedGwakhapDiyoNiche(mats);
    niche.scale.setScalar(0.74);
    niche.rotation.y = Math.PI * 0.5;
    niche.position.set(wallX + 0.23, 2.74, nz);
    pati.add(niche);
  }

  // =========================================================================
  // 3. SEALED SLOPED END-GABLE WALLS (MATCHING EXACT ROOF PITCH) + GAA-JHYA
  // =========================================================================
  const frontBeamX = 2.15;
  const gableBackX = wallX - 0.16;
  const gableFrontX = frontBeamX;

  const gableShape = new THREE.Shape();
  gableShape.moveTo(gableBackX, 0.72);
  gableShape.lineTo(gableBackX, roofSoffitAtX(gableBackX) + 0.04);
  gableShape.lineTo(gableFrontX, roofSoffitAtX(gableFrontX) + 0.04);
  gableShape.lineTo(gableFrontX, 0.72);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.34, bevelEnabled: false });

  const sideDadoShape = new THREE.Shape();
  sideDadoShape.moveTo(gableBackX - 0.03, 0.72);
  sideDadoShape.lineTo(gableBackX - 0.03, 1.84);
  sideDadoShape.lineTo(gableFrontX + 0.03, 1.84);
  sideDadoShape.lineTo(gableFrontX + 0.03, 0.72);
  sideDadoShape.closePath();
  const sideDadoGeo = new THREE.ExtrudeGeometry(sideDadoShape, { depth: 0.40, bevelEnabled: false });

  const gableSpanX = gableFrontX - gableBackX;
  const gableMidX = (gableBackX + gableFrontX) * 0.5;
  const slopedLen = gableSpanX / Math.cos(roofSlope);

  for (const sz of [-1, 1] as const) {
    const endZ = sz * (pLen * 0.5 - 0.41);
    const endWall = new THREE.Mesh(gableGeo, mats.whitePlasterMat);
    endWall.position.set(0, 0, endZ - 0.17);
    endWall.castShadow = true;
    endWall.receiveShadow = true;

    const endDado = new THREE.Mesh(sideDadoGeo, mats.dachiAppaBrickMat);
    endDado.position.set(0, 0, endZ - 0.20);
    endDado.receiveShadow = true;

    const endBelt = new THREE.Mesh(
      createUvScaledBox(gableSpanX + 0.10, 0.13, 0.46, 0.9, 0.5),
      mats.carvedSalWoodMat,
    );
    endBelt.position.set(gableMidX, 1.90, endZ);

    // Stepped Dachi Appa brick corner quoins ascending back edge
    for (let qi = 0; qi < 7; qi++) {
      const qy = 2.12 + qi * 0.36;
      if (qy > roofSoffitAtX(gableBackX) - 0.25) break;
      const quoin = new THREE.Mesh(
        createUvScaledBox(qi % 2 === 0 ? 0.34 : 0.22, 0.18, 0.39, 0.7, 0.7),
        mats.dachiAppaBrickMat,
      );
      quoin.position.set(gableBackX + (qi % 2 === 0 ? 0.14 : 0.08), qy, endZ);
      pati.add(quoin);
    }

    // Sloped Sal-wood barge-beam + dentils tucked seamlessly under roof soffit
    const gableBeam = new THREE.Mesh(
      createUvScaledBox(slopedLen + 0.12, 0.18, 0.44, 1.0, 0.5),
      mats.carvedSalWoodMat,
    );
    gableBeam.position.set(gableMidX, roofSoffitAtX(gableMidX) - 0.05, endZ);
    gableBeam.rotation.z = roofSlope;

    for (let di = 0; di < 11; di++) {
      const dx = THREE.MathUtils.lerp(gableBackX + 0.25, gableFrontX - 0.25, di / 10);
      const gd = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.48), mats.carvedSalWoodMat);
      gd.position.set(dx, roofSoffitAtX(dx) - 0.16, endZ);
      gd.rotation.z = roofSlope;
      pati.add(gd);
    }

    // Ornate Circular Carved Wood Gaa-Jhya Mandala Window on outer gable facade
    const gaaJhya = buildCircularGaaJhyaWindow(mats);
    gaaJhya.rotation.y = sz < 0 ? Math.PI : 0;
    gaaJhya.position.set(-0.08, 3.04, endZ + sz * 0.18);

    // Recessed Gwakhap oil-lamp niche in outer gable dado + flanking carved brick panels
    const gableNiche = buildDetailedGwakhapDiyoNiche(mats);
    gableNiche.scale.setScalar(0.68);
    gableNiche.rotation.y = sz < 0 ? Math.PI : 0;
    gableNiche.position.set(-0.08, 1.32, endZ + sz * 0.21);

    for (const bx of [-1.25, 1.15]) {
      const brickRecess = new THREE.Mesh(
        createUvScaledBox(1.10, 0.68, 0.05, 0.8, 0.8),
        mats.dachiAppaSootMat,
      );
      brickRecess.position.set(bx, 1.30, endZ + sz * 0.205);
      pati.add(brickRecess);
    }

    pati.add(endWall, endDado, endBelt, gableBeam, gaaJhya, gableNiche);
  }

  // =========================================================================
  // 4. CARVED THAMBA COLONNADE, NINA ARCHITRAVE, PHALCHA BENCHES & TUNDAL STRUTS
  // =========================================================================
  const frontBeamSoffitY = roofSoffitAtX(frontBeamX); // ~3.839m
  const frontColTopY = frontBeamSoffitY - 0.20; // ~3.639m
  const frontColH = frontColTopY - 0.72; // ~2.919m

  for (let ci = 0; ci < 7; ci++) {
    const cz = -pLen * 0.44 + (ci / 6) * (pLen * 0.88);
    const thamba = buildPatiThambaColumn(frontColH, mats);
    thamba.position.set(frontBeamX, 0.72, cz);
    pati.add(thamba);

    // Aged-bronze lotus rosette medallion on the longitudinal Nina frieze over each column
    const rosette = buildAshtamangalaRosetteMedallion(mats, 0.86);
    rosette.rotation.y = Math.PI * 0.5;
    rosette.position.set(frontBeamX + 0.165, frontColTopY + 0.095, cz);
    pati.add(rosette);

    // Mathematically exact Sloped Tundal Strut bracing overhanging front eave soffit
    // Anchor 1: Column capital shoulder (frontBeamX + 0.06, frontColTopY - 0.22)
    // Anchor 2: Underside of front eave soffit (frontBeamX + 0.90, roofSoffitAtX(frontBeamX + 0.90) - 0.06)
    if (ci > 0 && ci < 6) {
      const ax = frontBeamX + 0.06;
      const ay = frontColTopY - 0.22;
      const bx = frontBeamX + 0.90;
      const by = roofSoffitAtX(bx) - 0.06;
      const dx = bx - ax;
      const dy = by - ay;
      const targetLen = Math.hypot(dx, dy);
      const angleFromVertical = Math.atan2(dx, dy);

      const strut = buildCarvedTundalStrut(1.12, false, mats);
      const sc = targetLen / 1.15;
      strut.scale.setScalar(sc);
      strut.position.set((ax + bx) * 0.5, (ay + by) * 0.5, cz);
      strut.rotation.order = 'YXZ';
      strut.rotation.y = Math.PI * 0.5;
      strut.rotation.x = angleFromVertical;
      pati.add(strut);
    }
  }

  // Stepped longitudinal front architrave beam (Nina) + carved dentils tucked cleanly under sloped soffit
  const ninaBeam = new THREE.Mesh(
    createUvScaledBox(0.31, 0.19, pLen - 0.48, 1.0, 0.5),
    mats.carvedSalWoodMat,
  );
  ninaBeam.position.set(frontBeamX, frontColTopY + 0.095, 0);
  ninaBeam.castShadow = true;

  const upperWallPlate = new THREE.Mesh(
    createUvScaledBox(0.26, 0.14, pLen - 0.50, 1.0, 0.5),
    mats.carvedSalWoodMat,
  );
  upperWallPlate.position.set(frontBeamX, frontBeamSoffitY - 0.05, 0);
  upperWallPlate.rotation.z = roofSlope;
  pati.add(ninaBeam, upperWallPlate);

  // Carved wooden dentil blocks along the front Nina frieze
  for (let di = 0; di < 32; di++) {
    const dz = -pLen * 0.45 + (di / 31) * (pLen * 0.90);
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.08), mats.carvedSalWoodMat);
    dentil.position.set(frontBeamX + 0.16, frontColTopY + 0.175, dz);
    pati.add(dentil);
  }

  // Authentic Newari Phalcha Benches & Openwork Balustrades centered inside side bays 0, 1, 4, 5
  // (keeps columns clear and central entrance bays 2, 3 around z=0 wide open for stairs)
  const colBaySpan = (pLen * 0.88) / 6;
  const colZ = (ci: number): number => -pLen * 0.44 + ci * colBaySpan;
  const benchBayLen = colBaySpan - 0.36;
  for (const ci of [0, 1, 4, 5]) {
    const bayMidZ = (colZ(ci) + colZ(ci + 1)) * 0.5;
    const benchBay = buildNewariPhalchaBenchBay(benchBayLen, mats);
    benchBay.position.set(frontBeamX, 0.72, bayMidZ);
    pati.add(benchBay);
  }

  // =========================================================================
  // 5. WARM HANGING VERANDA BRASS LANTERNS & NIGHTTIME POINT LIGHTS
  // =========================================================================
  for (const lz of [-4.8, 0, 4.8]) {
    const lanternX = 0.35;
    const soffitY = roofSoffitAtX(lanternX) - 0.12;
    const lantern = buildHangingBrassLantern(0.56, mats);
    lantern.position.set(lanternX, soffitY, lz);
    pati.add(lantern);
  }

  for (const plz of [-4.2, 4.2]) {
    const pLight = new THREE.PointLight(0xffb454, 1.45, 11.5, 1.6);
    pLight.position.set(0.35, 3.15, plz);
    pLight.userData.warmFlicker = true;
    pLight.userData.flickerAmp = 0.10;
    pLight.userData.intensityScale = 1.35;
    pati.add(pLight);
    beaconLights.push(pLight);
  }

  // =========================================================================
  // 6. MULTI-COURSE JHINGATI CLAY TILE ROOF, DHALIN RAFTERS, KINKINI BELLS & GAJURS
  // =========================================================================
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, roofPivotY, 0);
  roofGroup.rotation.z = roofSlope;

  const roofSpanX = 6.72;
  const roofSpanZ = pLen + 1.24;

  // Downward-facing Carved Sal-Wood Plank Soffit
  const pSoffit = new THREE.Mesh(
    createUvScaledBox(roofSpanX - 0.08, 0.07, roofSpanZ - 0.08, 1.2, 1.2),
    mats.carvedSalWoodMat,
  );
  pSoffit.position.y = -0.025;
  roofGroup.add(pSoffit);

  // 17 Exposed Sloped Timber Dhalin Rafters with beveled outer tails
  for (let ri = 0; ri < 17; ri++) {
    const rz = -roofSpanZ * 0.47 + (ri / 16) * (roofSpanZ * 0.94);
    const rafter = new THREE.Mesh(
      createUvScaledBox(roofSpanX - 0.04, 0.105, 0.105, 0.8, 0.8),
      mats.carvedSalWoodMat,
    );
    rafter.position.set(0, -0.095, rz);
    roofGroup.add(rafter);
  }

  // Carved wooden eave fascia trim framing all 4 edges + scalloped pendant drops along front eave
  for (const fx of [-roofSpanX * 0.5, roofSpanX * 0.5]) {
    const fBoard = new THREE.Mesh(
      createUvScaledBox(0.09, 0.17, roofSpanZ + 0.06, 0.8, 0.5),
      mats.carvedSalWoodMat,
    );
    fBoard.position.set(fx, 0.035, 0);
    roofGroup.add(fBoard);
  }
  for (const fz of [-roofSpanZ * 0.5, roofSpanZ * 0.5]) {
    const bBoard = new THREE.Mesh(
      createUvScaledBox(roofSpanX + 0.06, 0.17, 0.09, 0.8, 0.5),
      mats.carvedSalWoodMat,
    );
    bBoard.position.set(0, 0.035, fz);
    roofGroup.add(bBoard);
  }

  // Hanging Brass Kinkini Wind-Bells along the front overhanging eave
  const bellCount = 22;
  for (let bi = 0; bi < bellCount; bi++) {
    const bz = -roofSpanZ * 0.46 + (bi / (bellCount - 1)) * (roofSpanZ * 0.92);
    const bell = new THREE.Mesh(geos.kinkiniBellGeo, mats.agedBronzeMat);
    bell.rotation.z = -roofSlope; // hang plumb vertically under sloped eave
    bell.position.set(roofSpanX * 0.5 - 0.10, -0.212, bz);
    roofGroup.add(bell);
  }

  // Top Clay Jhingati Base Deck + 11 Overlapping Stepped Horizontal Tile Courses + 23 Barrel Ribs
  const pRoof = new THREE.Mesh(
    createUvScaledBox(roofSpanX, 0.12, roofSpanZ, 1.35, 1.35),
    mats.jhingatiTileMat,
  );
  pRoof.position.y = 0.07;
  pRoof.castShadow = true;
  pRoof.receiveShadow = true;
  roofGroup.add(pRoof);

  const courseCount = 11;
  const courseSpan = (roofSpanX - 0.25) / courseCount;
  for (let ci = 0; ci < courseCount; ci++) {
    const cxCourse = -roofSpanX * 0.48 + (ci + 0.5) * courseSpan;
    const tileCourse = new THREE.Mesh(
      createUvScaledBox(courseSpan + 0.06, 0.035, roofSpanZ - 0.04, 1.1, 1.1),
      mats.jhingatiTileMat,
    );
    tileCourse.position.set(cxCourse, 0.142, 0);
    tileCourse.rotation.z = 0.032; // pitched slightly so overlapping bottom lips catch crisp light
    tileCourse.castShadow = true;
    roofGroup.add(tileCourse);
  }

  for (let ti = 0; ti < 23; ti++) {
    const tz = -roofSpanZ * 0.47 + (ti / 22) * (roofSpanZ * 0.94);
    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.048, roofSpanX - 0.08, 6),
      mats.dachiAppaBrickMat,
    );
    rib.rotation.z = Math.PI * 0.5;
    rib.position.set(0, 0.165, tz);
    roofGroup.add(rib);
  }

  // Carved Terracotta Ridge Coping Beam & Stepped Plinths + 3 Sculpted Multi-Tier Brass Gajurs
  const ridgeBeam = new THREE.Mesh(
    createUvScaledBox(0.32, 0.18, roofSpanZ + 0.06, 0.9, 0.6),
    mats.dachiAppaBrickMat,
  );
  ridgeBeam.position.set(-roofSpanX * 0.48, 0.21, 0);

  const ridgeCap = new THREE.Mesh(
    createUvScaledBox(0.22, 0.08, roofSpanZ + 0.08, 0.9, 0.5),
    mats.dachiAppaSootMat,
  );
  ridgeCap.position.set(-roofSpanX * 0.48, 0.33, 0);
  roofGroup.add(ridgeBeam, ridgeCap);

  for (const gz of [-6.0, 0, 6.0]) {
    const plinth = new THREE.Mesh(
      createUvScaledBox(0.38, 0.12, 0.38, 0.6, 0.6),
      mats.dachiAppaBrickMat,
    );
    plinth.position.set(-roofSpanX * 0.48, 0.39, gz);
    plinth.rotation.z = -roofSlope;

    const gajur = new THREE.Mesh(geos.gajurFinialGeo, mats.gildedTrimMat);
    gajur.position.set(-roofSpanX * 0.48, 0.44, gz);
    gajur.rotation.z = -roofSlope; // stand plumb vertically
    gajur.castShadow = true;
    roofGroup.add(plinth, gajur);
  }

  pati.add(roofGroup);
  return pati;
}

/**
 * Builds the ultra-detailed Bagmati Overlook Crenellated Newari Parapet Wall with:
 * - Multi-stepped granite & black-basalt plinths with stone ashlar joint ribs
 * - Molded Dachi-Appa brick & carved Sal-wood cornered structural piers aligned at segment ends
 * - Deep 3D recessed dado bays divided into twin extruded Newari cusped blind arches with
 *   Tikijhya diagonal lattice filigree, gilded lotus bosses, and finial crests on both faces
 * - Continuous carved Sal-wood lotus dentil corbels supporting stepped sandstone drip coping
 * - Pagoda-capped crenellated brick merlons with hanging Kinkini bells & golden Kalash finials
 * - Mid-bay carved balustrade posts & openwork granite baluster + wrought-iron Mandala panels
 */
export function buildDetailedBagmatiOverlookParapet(
  ghatStartLocalX: number,
  courtyardY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const geos = getPatiSharedGeos();
  const parapet = new THREE.Group();
  const wallX = ghatStartLocalX - 0.2;

  const dentilGeo = new THREE.BoxGeometry(0.54, 0.046, 0.075);
  const ashlarRibGeo = new THREE.BoxGeometry(0.635, 0.088, 0.055);
  const pierCornerTrimGeo = new THREE.BoxGeometry(0.052, 0.62, 0.052);
  const merlonCornerStileGeo = new THREE.BoxGeometry(0.042, 0.24, 0.042);
  const merlonPlaqueGeo = new THREE.BoxGeometry(0.024, 0.16, 0.22);
  const rosetteRingGeo = new THREE.TorusGeometry(0.072, 0.011, 6, 12);
  const smallRosetteRingGeo = new THREE.TorusGeometry(0.052, 0.009, 6, 12);
  const bossGeo = new THREE.SphereGeometry(0.028, 8, 6);
  const smallBossGeo = new THREE.SphereGeometry(0.022, 8, 6);
  const archCrestGeo = new THREE.ConeGeometry(0.020, 0.052, 8);
  const balRingGeo = new THREE.TorusGeometry(0.050, 0.008, 6, 12);
  const dharmaRingGeo = new THREE.TorusGeometry(0.086, 0.011, 6, 14);
  const ironSpearGeo = new THREE.BoxGeometry(0.022, 0.204, 0.022);
  const midCollarGeo = new THREE.TorusGeometry(0.106, 0.013, 6, 12);

  for (const [zStart, zEnd] of [
    [-61.75, -41.0],
    [-31.0, -8.2],
    [8.2, 31.0],
    [41.0, 61.75],
  ] as Array<[number, number]>) {
    const segLen = zEnd - zStart;
    const zMid = (zStart + zEnd) * 0.5;

    // 1. Multi-Stepped Granite & Black-Basalt Plinth Base (y = 0.00 .. 0.25)
    const basePlinth = new THREE.Mesh(
      createUvScaledBox(0.62, 0.10, segLen + 0.04, 1.2, 1.0),
      mats.granitePlinthMat,
    );
    basePlinth.position.set(wallX, courtyardY + 0.05, zMid);
    basePlinth.receiveShadow = true;

    const basaltMolding = new THREE.Mesh(
      createUvScaledBox(0.56, 0.07, segLen + 0.02, 1.2, 1.0),
      mats.blackBasaltMat,
    );
    basaltMolding.position.set(wallX, courtyardY + 0.135, zMid);
    basaltMolding.receiveShadow = true;

    const upperPlinth = new THREE.Mesh(
      createUvScaledBox(0.50, 0.08, segLen, 1.2, 1.0),
      mats.granitePlinthMat,
    );
    upperPlinth.position.set(wallX, courtyardY + 0.21, zMid);
    upperPlinth.receiveShadow = true;

    // 2. Recessed Cream-Plaster Core + Terracotta Dado Bands + Stepped Coping (y = 0.25 .. 1.14)
    const lowWall = new THREE.Mesh(
      createUvScaledBox(0.32, 0.65, segLen - 0.04, 1.2, 1.0),
      mats.whitePlasterMat,
    );
    lowWall.position.set(wallX, courtyardY + 0.575, zMid);
    lowWall.castShadow = true;
    lowWall.receiveShadow = true;

    const brickBaseDado = new THREE.Mesh(
      createUvScaledBox(0.44, 0.16, segLen - 0.02, 1.0, 0.8),
      mats.dachiAppaBrickMat,
    );
    brickBaseDado.position.set(wallX, courtyardY + 0.33, zMid);

    const basaltSill = new THREE.Mesh(
      createUvScaledBox(0.46, 0.04, segLen - 0.01, 1.0, 0.6),
      mats.blackBasaltMat,
    );
    basaltSill.position.set(wallX, courtyardY + 0.43, zMid);

    const sootFrieze = new THREE.Mesh(
      createUvScaledBox(0.45, 0.085, segLen, 1.0, 0.6),
      mats.dachiAppaSootMat,
    );
    sootFrieze.position.set(wallX, courtyardY + 0.9425, zMid);

    const redNeck = new THREE.Mesh(
      createUvScaledBox(0.51, 0.045, segLen + 0.02, 1.0, 0.6),
      mats.dachiAppaBrickMat,
    );
    redNeck.position.set(wallX, courtyardY + 1.0075, zMid);

    // Chamfered Sandstone Drip Coping (< courtyardY + 1.6m) + Upper Basalt Rail Plinth
    const sandstoneCoping = new THREE.Mesh(
      createUvScaledBox(0.60, 0.07, segLen + 0.06, 1.2, 0.8),
      mats.sandstoneCopingMat,
    );
    sandstoneCoping.position.set(wallX, courtyardY + 1.065, zMid);
    sandstoneCoping.castShadow = true;
    sandstoneCoping.receiveShadow = true;

    const topPlinthRail = new THREE.Mesh(
      createUvScaledBox(0.48, 0.04, segLen + 0.01, 1.0, 0.6),
      mats.blackBasaltMat,
    );
    topPlinthRail.position.set(wallX, courtyardY + 1.12, zMid);

    parapet.add(
      basePlinth,
      basaltMolding,
      upperPlinth,
      lowWall,
      brickBaseDado,
      basaltSill,
      sootFrieze,
      redNeck,
      sandstoneCoping,
      topPlinthRail,
    );

    // Continuous carved Sal-wood lotus dentil corbels & granite ashlar block ribs
    const dentilCount = Math.floor(segLen / 0.30);
    for (let di = 0; di <= dentilCount; di++) {
      const dz = zStart + 0.16 + (di / Math.max(1, dentilCount)) * (segLen - 0.32);
      const dentil = new THREE.Mesh(dentilGeo, mats.carvedSalWoodMat);
      dentil.position.set(wallX, courtyardY + 0.99, dz);
      parapet.add(dentil);

      if (di % 3 === 0) {
        const rib = new THREE.Mesh(ashlarRibGeo, mats.blackBasaltMat);
        rib.position.set(wallX, courtyardY + 0.052, dz);
        parapet.add(rib);
      }
    }

    // 3. Structural Piers (anchored cleanly at both ends) + Deep Recessed Cusped-Arch Dado Bays
    const firstZ = zStart + 0.30;
    const lastZ = zEnd - 0.30;
    const bayCount = Math.max(4, Math.round((lastZ - firstZ) / 2.25));
    const pierPitch = (lastZ - firstZ) / bayCount;
    const bayClear = pierPitch - 0.38;
    const subBayW = (bayClear - 0.12) * 0.5;
    const archScaleZ = Math.max(0.75, (subBayW - 0.06) / 0.72);

    const bayTopRailGeo = createUvScaledBox(0.41, 0.045, bayClear - 0.02, 0.8, 0.6);
    const bayMullionGeo = createUvScaledBox(0.42, 0.40, 0.12, 0.8, 0.8);
    const subSootPlateGeo = createUvScaledBox(0.024, 0.385, subBayW - 0.04, 0.8, 0.8);
    const subSpan = pierPitch * 0.5 - 0.285;
    const subBotRailGeo = createUvScaledBox(0.15, 0.044, subSpan, 0.6, 0.6);
    const subTopRailGeo = createUvScaledBox(0.17, 0.052, subSpan, 0.6, 0.6);
    const subCapStripGeo = createUvScaledBox(0.12, 0.024, subSpan, 0.6, 0.6);

    const archDiagSpanZ = Math.max(0.24, (subBayW - 0.16) * 0.78);
    const archDiagLen = Math.hypot(archDiagSpanZ, 0.22);
    const archDiagAng = Math.atan2(archDiagSpanZ, 0.22);
    const archLatticeBarGeo = new THREE.BoxGeometry(0.016, archDiagLen, 0.018);

    const scrollSpanZ = Math.max(0.24, subSpan * 0.44);
    const scrollLen = Math.hypot(scrollSpanZ, 0.210);
    const scrollAng = Math.atan2(scrollSpanZ, 0.210);
    const scrollBarGeo = new THREE.BoxGeometry(0.018, scrollLen, 0.018);

    for (let p = 0; p <= bayCount; p++) {
      const pz = firstZ + p * pierPitch;

      // Stepped lower pier shoe, brick pier shaft, Sal-wood corner stiles & basalt capital
      const pierShoe = new THREE.Mesh(
        createUvScaledBox(0.54, 0.08, 0.44, 0.8, 0.8),
        mats.blackBasaltMat,
      );
      pierShoe.position.set(wallX, courtyardY + 0.29, pz);

      const pierShaft = new THREE.Mesh(
        createUvScaledBox(0.48, 0.642, 0.38, 0.8, 0.8),
        mats.dachiAppaBrickMat,
      );
      pierShaft.position.set(wallX, courtyardY + 0.651, pz);
      pierShaft.castShadow = true;

      const pierCapBand = new THREE.Mesh(
        createUvScaledBox(0.52, 0.054, 0.42, 0.8, 0.6),
        mats.blackBasaltMat,
      );
      pierCapBand.position.set(wallX, courtyardY + 0.999, pz);
      parapet.add(pierShoe, pierShaft, pierCapBand);

      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          const trim = new THREE.Mesh(pierCornerTrimGeo, mats.carvedSalWoodMat);
          trim.position.set(wallX + sx * 0.222, courtyardY + 0.651, pz + sz * 0.172);
          parapet.add(trim);
        }
      }

      // Alternating glowing Diyo corbels (p % 3 === 1) & Ashtamangala Rosette Medallions on BOTH faces
      for (const dir of [-1, 1] as const) {
        const rotY = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        if (p % 3 === 1) {
          const lampShelf = new THREE.Mesh(
            new THREE.BoxGeometry(0.09, 0.045, 0.22),
            mats.blackBasaltMat,
          );
          lampShelf.position.set(wallX + dir * 0.255, courtyardY + 0.59, pz);

          const archHood = new THREE.Mesh(
            new THREE.BoxGeometry(0.04, 0.04, 0.26),
            mats.carvedSalWoodMat,
          );
          archHood.position.set(wallX + dir * 0.248, courtyardY + 0.86, pz);

          const wallDiyo = buildSculptedPadmaDiyoLamp(mats, {
            scale: 0.46,
            includeHandle: false,
            flameHeight: 0.08,
            flameRadius: 0.016,
            haloScale: 0.26,
          });
          wallDiyo.position.set(wallX + dir * 0.245, courtyardY + 0.613, pz);
          parapet.add(lampShelf, archHood, wallDiyo);
        } else {
          const plaque = new THREE.Mesh(merlonPlaqueGeo, mats.dachiAppaSootMat);
          plaque.position.set(wallX + dir * 0.248, courtyardY + 0.65, pz);

          const rosRing = new THREE.Mesh(rosetteRingGeo, mats.agedBronzeMat);
          rosRing.rotation.y = rotY;
          rosRing.position.set(wallX + dir * 0.262, courtyardY + 0.65, pz);

          const rosBoss = new THREE.Mesh(bossGeo, mats.castGoldSculptureMat);
          rosBoss.scale.set(0.55, 1.0, 1.0);
          rosBoss.position.set(wallX + dir * 0.264, courtyardY + 0.65, pz);
          parapet.add(plaque, rosRing, rosBoss);
        }
      }

      // 4. Stepped Sandstone Pyramid-Capped Brick Merlon aligned directly above every Pier
      const merlonShoe = new THREE.Mesh(
        createUvScaledBox(0.46, 0.04, 0.46, 0.8, 0.8),
        mats.blackBasaltMat,
      );
      merlonShoe.position.set(wallX, courtyardY + 1.16, pz);

      const merlonBody = new THREE.Mesh(
        createUvScaledBox(0.38, 0.26, 0.38, 0.8, 0.8),
        mats.dachiAppaBrickMat,
      );
      merlonBody.position.set(wallX, courtyardY + 1.31, pz);
      merlonBody.castShadow = true;

      const merlonCornice = new THREE.Mesh(
        createUvScaledBox(0.45, 0.038, 0.45, 0.8, 0.6),
        mats.sandstoneCopingMat,
      );
      merlonCornice.position.set(wallX, courtyardY + 1.459, pz);

      const mCap = new THREE.Mesh(geos.parapetMerlonCapGeo, mats.sandstoneCopingMat);
      mCap.scale.set(0.94, 0.75, 0.94);
      mCap.position.set(wallX, courtyardY + 1.523, pz);
      mCap.castShadow = true;

      const lotusPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.19, 0.026, 0.19),
        mats.agedBronzeMat,
      );
      lotusPad.position.set(wallX, courtyardY + 1.581, pz);

      const kalash = new THREE.Mesh(geos.parapetKalashGeo, mats.castGoldSculptureMat);
      kalash.scale.setScalar(0.86);
      kalash.position.set(wallX, courtyardY + 1.594, pz);

      parapet.add(merlonShoe, merlonBody, merlonCornice, mCap, lotusPad, kalash);

      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          const stile = new THREE.Mesh(merlonCornerStileGeo, mats.carvedSalWoodMat);
          stile.position.set(wallX + sx * 0.174, courtyardY + 1.31, pz + sz * 0.174);
          parapet.add(stile);
        }
      }

      for (const dir of [-1, 1] as const) {
        const rotY = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        const mPlaque = new THREE.Mesh(merlonPlaqueGeo, mats.dachiAppaSootMat);
        mPlaque.position.set(wallX + dir * 0.195, courtyardY + 1.31, pz);

        const mRing = new THREE.Mesh(smallRosetteRingGeo, mats.agedBronzeMat);
        mRing.rotation.y = rotY;
        mRing.position.set(wallX + dir * 0.209, courtyardY + 1.31, pz);

        const mBoss = new THREE.Mesh(smallBossGeo, mats.castGoldSculptureMat);
        mBoss.scale.set(0.55, 1.0, 1.0);
        mBoss.position.set(wallX + dir * 0.211, courtyardY + 1.31, pz);
        parapet.add(mPlaque, mRing, mBoss);
      }

      // 5. Recessed Dado Sub-Bays + Twin Cusped Newari Arches + Openwork Balustrades
      if (p < bayCount) {
        const bayMidZ = pz + pierPitch * 0.5;

        const bayTopRail = new THREE.Mesh(bayTopRailGeo, mats.carvedSalWoodMat);
        bayTopRail.position.set(wallX, courtyardY + 0.8725, bayMidZ);

        const bayMullion = new THREE.Mesh(bayMullionGeo, mats.carvedSalWoodMat);
        bayMullion.position.set(wallX, courtyardY + 0.65, bayMidZ);
        parapet.add(bayTopRail, bayMullion);

        // Twin recessed Newari cusped blind arches with lattice filigree & lotus medallions
        for (const sideSgn of [-1, 1] as const) {
          const subMidZ = bayMidZ + sideSgn * (subBayW * 0.5 + 0.06);
          for (const dir of [-1, 1] as const) {
            const rotY = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
            const sootPlate = new THREE.Mesh(subSootPlateGeo, mats.dachiAppaSootMat);
            sootPlate.position.set(wallX + dir * 0.170, courtyardY + 0.652, subMidZ);

            const archFrame = new THREE.Mesh(geos.parapetCuspedArchGeo, mats.carvedSalWoodMat);
            archFrame.rotation.y = rotY;
            archFrame.scale.set(archScaleZ, 1.0, 1.0);
            archFrame.position.set(wallX + dir * 0.188, courtyardY + 0.655, subMidZ);

            for (const xSgn of [-1, 1] as const) {
              const diagBar = new THREE.Mesh(archLatticeBarGeo, mats.salLatticeMat);
              diagBar.position.set(wallX + dir * 0.186, courtyardY + 0.625, subMidZ);
              diagBar.rotation.x = xSgn * archDiagAng;
              parapet.add(diagBar);
            }

            const archRing = new THREE.Mesh(smallRosetteRingGeo, mats.agedBronzeMat);
            archRing.rotation.y = rotY;
            archRing.position.set(wallX + dir * 0.194, courtyardY + 0.625, subMidZ);

            const archBoss = new THREE.Mesh(smallBossGeo, mats.castGoldSculptureMat);
            archBoss.scale.set(0.55, 1.0, 1.0);
            archBoss.position.set(wallX + dir * 0.196, courtyardY + 0.625, subMidZ);

            const archCrest = new THREE.Mesh(archCrestGeo, mats.castGoldSculptureMat);
            archCrest.position.set(wallX + dir * 0.190, courtyardY + 0.836, subMidZ);

            parapet.add(sootPlate, archFrame, archRing, archBoss, archCrest);
          }
        }

        // Mid-bay carved Sal-wood Balustrade Post + Bronze Finial
        const midShoe = new THREE.Mesh(
          createUvScaledBox(0.26, 0.04, 0.26, 0.8, 0.8),
          mats.blackBasaltMat,
        );
        midShoe.position.set(wallX, courtyardY + 1.16, bayMidZ);

        const midPost = new THREE.Mesh(
          createUvScaledBox(0.19, 0.26, 0.19, 0.8, 0.8),
          mats.carvedSalWoodMat,
        );
        midPost.position.set(wallX, courtyardY + 1.31, bayMidZ);
        midPost.castShadow = true;

        const midCollar = new THREE.Mesh(midCollarGeo, mats.agedBronzeMat);
        midCollar.rotation.x = Math.PI * 0.5;
        midCollar.position.set(wallX, courtyardY + 1.31, bayMidZ);

        const midCap = new THREE.Mesh(
          createUvScaledBox(0.24, 0.036, 0.24, 0.8, 0.6),
          mats.sandstoneCopingMat,
        );
        midCap.position.set(wallX, courtyardY + 1.458, bayMidZ);

        const midFinial = new THREE.Mesh(geos.parapetKalashGeo, mats.agedBronzeMat);
        midFinial.scale.setScalar(0.62);
        midFinial.position.set(wallX, courtyardY + 1.475, bayMidZ);
        parapet.add(midShoe, midPost, midCollar, midCap, midFinial);

        // Twin Openwork Heritage Balustrade Sub-Spans flanking Mid-Bay Post
        for (const subSgn of [-1, 1] as const) {
          const subCenterZ = bayMidZ + subSgn * (0.095 + subSpan * 0.5);

          const subBotRail = new THREE.Mesh(subBotRailGeo, mats.carvedSalWoodMat);
          subBotRail.position.set(wallX, courtyardY + 1.162, subCenterZ);

          const subTopRail = new THREE.Mesh(subTopRailGeo, mats.carvedSalWoodMat);
          subTopRail.position.set(wallX, courtyardY + 1.414, subCenterZ);
          subTopRail.castShadow = true;

          const subCapStrip = new THREE.Mesh(subCapStripGeo, mats.carvedSalWoodMat);
          subCapStrip.position.set(wallX, courtyardY + 1.452, subCenterZ);

          parapet.add(subBotRail, subTopRail, subCapStrip);

          // 2 Turned Granite Lathe Balusters with Bronze Waist Collars
          for (const bOff of [-0.30, 0.30]) {
            const bz = subCenterZ + bOff * subSpan;
            const bal = new THREE.Mesh(geos.balusterGeo, mats.granitePlinthMat);
            bal.scale.set(1.05, 0.204, 1.05);
            bal.position.set(wallX, courtyardY + 1.184, bz);

            const balRing = new THREE.Mesh(balRingGeo, mats.agedBronzeMat);
            balRing.rotation.x = Math.PI * 0.5;
            balRing.position.set(wallX, courtyardY + 1.286, bz);
            parapet.add(bal, balRing);
          }

          // Central Wrought-Iron Spear + Gilded Dharma Ring + Diagonal Scrollwork
          const ironSpear = new THREE.Mesh(ironSpearGeo, mats.wroughtIronMat);
          ironSpear.position.set(wallX, courtyardY + 1.286, subCenterZ);

          const dharmaRing = new THREE.Mesh(dharmaRingGeo, mats.castGoldSculptureMat);
          dharmaRing.rotation.y = Math.PI * 0.5;
          dharmaRing.position.set(wallX, courtyardY + 1.286, subCenterZ);

          const dharmaBoss = new THREE.Mesh(smallBossGeo, mats.castGoldSculptureMat);
          dharmaBoss.position.set(wallX, courtyardY + 1.286, subCenterZ);

          for (const dSgn of [-1, 1] as const) {
            const sBar = new THREE.Mesh(scrollBarGeo, mats.wroughtIronMat);
            sBar.position.set(wallX, courtyardY + 1.286, subCenterZ);
            sBar.rotation.x = dSgn * scrollAng;
            parapet.add(sBar);
          }

          parapet.add(ironSpear, dharmaRing, dharmaBoss);
        }
      }
    }

    // Close the upper rail gap cleanly into the NE/SE corner perimeter fence pillars (z = ±62.0)
    if (Math.abs(zStart) > 61.0 || Math.abs(zEnd) > 61.0) {
      const endSign = Math.abs(zStart) > 61.0 ? -1 : 1;
      const termPierZ = endSign < 0 ? firstZ : lastZ;
      const linkZStart = termPierZ + endSign * 0.19;
      const linkZEnd = endSign * 61.82;
      const linkLen = Math.abs(linkZEnd - linkZStart);
      if (linkLen > 0.04) {
        const linkMidZ = (linkZStart + linkZEnd) * 0.5;
        const endBotRail = new THREE.Mesh(
          createUvScaledBox(0.15, 0.044, linkLen, 0.6, 0.6),
          mats.carvedSalWoodMat,
        );
        endBotRail.position.set(wallX, courtyardY + 1.162, linkMidZ);
        const endTopRail = new THREE.Mesh(
          createUvScaledBox(0.17, 0.052, linkLen, 0.6, 0.6),
          mats.carvedSalWoodMat,
        );
        endTopRail.position.set(wallX, courtyardY + 1.414, linkMidZ);
        const endCapStrip = new THREE.Mesh(
          createUvScaledBox(0.12, 0.024, linkLen, 0.6, 0.6),
          mats.carvedSalWoodMat,
        );
        endCapStrip.position.set(wallX, courtyardY + 1.452, linkMidZ);
        parapet.add(endBotRail, endTopRail, endCapStrip);
      }
    }
  }

  return parapet;
}

/**
 * Builds the 10-step chiseled granite Aryaghat & Surya Ghat riverfront tiers with overhanging
 * bullnose stone tread blocks, recessed ashlar mortar reveals, damp mossy waterline courses,
 * true stepped granite Pakhura cheek walls & lotus bollards, and 4 sculpted multi-tiered
 * Aryaghat Ritual / Chita Stone Platforms with polished Shaligram Shiva Lingams & 3D marigold wreaths.
 */
export function buildDetailedAryaghatStepsAndPlatforms(
  ghatStartLocalX: number,
  courtyardY: number,
  mats: PashupatinathPbrMaterials,
  pMatsIn?: BagmatiPrecinctMaterials,
): THREE.Group {
  const pMats = pMatsIn ?? getBagmatiPrecinctMaterials(mats);
  const geos = getPatiSharedGeos();
  const ghat = new THREE.Group();
  const spanW = 3.6;
  const stepCount = 10;
  const treadW = spanW / stepCount; // 0.36m authentic outdoor stone step depth
  const totalDrop = courtyardY + 0.62; // 0.90m -> crisp 0.09m rise per step

  // 1. 10 Stepped Granite Ghat Tiers Split Cleanly Around Bagmati Sandhya Aarati Terrace ([-7.65, +7.65])
  const reaches: Array<[number, number]> = [
    [-62.0, -7.65],
    [7.65, 62.0],
  ];

  // Cached rounded stone bullnose lip geometry (8-seg half-round chamfered edge)
  const bullnoseR = 0.022;
  const blockLen = 2.25;
  const jointGap = 0.016;
  const slabLen = blockLen - jointGap;
  const slabThickness = 0.048;
  const slabGeo = createUvScaledBox(treadW + 0.022, slabThickness, slabLen, 1.1, 1.1);
  const noseGeo = new THREE.CylinderGeometry(bullnoseR, bullnoseR, slabLen - 0.004, 8);
  noseGeo.rotateX(Math.PI * 0.5);

  for (const [zMin, zMax] of reaches) {
    const reachLen = zMax - zMin;
    const reachMidZ = (zMin + zMax) * 0.5;

    for (let s = 0; s < stepCount; s++) {
      const stepMinX = ghatStartLocalX + s * treadW;
      const stepMidX = stepMinX + treadW * 0.5;
      const stepTopY = courtyardY - (s / stepCount) * totalDrop;
      const isWaterline = s >= 8;
      const riserMat = isWaterline ? pMats.dampMossGraniteMat : pMats.weatheredGraniteDarkMat;
      const treadMat = isWaterline ? pMats.dampMossGraniteMat : mats.graniteFlagstoneMat;
      const noseMat = isWaterline ? pMats.dampMossGraniteMat : mats.granitePlinthMat;

      // Solid foundation & recessed mortar bedding core (stays 5.5cm below tread surface -> natural recessed shadow joints)
      const riserH = stepTopY - slabThickness + 1.65;
      const riser = new THREE.Mesh(
        createUvScaledBox(treadW, riserH, reachLen, 1.4, 1.2),
        riserMat,
      );
      riser.position.set(stepMidX, stepTopY - slabThickness - riserH * 0.5, reachMidZ);
      riser.receiveShadow = true;

      // Recessed dark mortar joint bed sitting 8mm below dressed stone tread blocks (zero coplanar faces)
      const mortarBed = new THREE.Mesh(
        createUvScaledBox(treadW, 0.042, reachLen - 0.006, 1.2, 1.0),
        pMats.weatheredGraniteDarkMat,
      );
      mortarBed.position.set(stepMidX + 0.004, stepTopY - 0.029, reachMidZ);
      mortarBed.receiveShadow = true;
      ghat.add(riser, mortarBed);

      // Staggered ashlar granite tread slabs with rounded bullnose overhangs
      const stagger = (s % 2) * (blockLen * 0.5);
      for (let cursor = zMin - stagger; cursor < zMax; cursor += blockLen) {
        const bStart = Math.max(zMin, cursor + jointGap * 0.5);
        const bEnd = Math.min(zMax, cursor + blockLen - jointGap * 0.5);
        const bLen = bEnd - bStart;
        if (bLen < 0.08) continue;
        const bMidZ = (bStart + bEnd) * 0.5;
        const isFull = Math.abs(bLen - slabLen) < 0.01;

        const blockMesh = new THREE.Mesh(
          isFull ? slabGeo : createUvScaledBox(treadW + 0.022, slabThickness, bLen, 1.1, 1.1),
          treadMat,
        );
        blockMesh.position.set(stepMidX + 0.011, stepTopY - slabThickness * 0.5, bMidZ);
        blockMesh.receiveShadow = true;
        blockMesh.castShadow = true;

        const bullnose = new THREE.Mesh(
          isFull ? noseGeo : (() => {
            const g = new THREE.CylinderGeometry(bullnoseR, bullnoseR, Math.max(0.06, bLen - 0.004), 8);
            g.rotateX(Math.PI * 0.5);
            return g;
          })(),
          noseMat,
        );
        bullnose.position.set(stepMinX + treadW + 0.018, stepTopY - bullnoseR, bMidZ);
        bullnose.receiveShadow = true;

        ghat.add(blockMesh, bullnose);
      }
    }
  }

  // 2. Stepped Granite Masonry Cheek Walls (Pakhura) & Sculpted Lotus Bollards flanking Ghat Openings
  for (const cheekZ of [-41.0, -31.0, -8.2, 8.2, 31.0, 41.0]) {
    const tierCount = 5; // 2 steps per masonry tier (0.72m wide) -> crisp stepped stone balustrade!
    const tierW = spanW / tierCount;
    for (let k = 0; k < tierCount; k++) {
      const tx = ghatStartLocalX + (k + 0.5) * tierW;
      const stepSurfaceY = courtyardY - ((k * 2) / stepCount) * totalDrop;
      const wallTopY = stepSurfaceY + 0.34;
      const wallBotY = stepSurfaceY - 0.52;
      const wallH = wallTopY - wallBotY;

      const cheekBlock = new THREE.Mesh(
        createUvScaledBox(tierW - 0.012, wallH, 0.42, 0.9, 0.9),
        k >= 4 ? pMats.dampMossGraniteMat : pMats.weatheredGraniteDarkMat,
      );
      cheekBlock.position.set(tx + (k === 0 ? 0.004 : 0), wallBotY + wallH * 0.5, cheekZ);
      cheekBlock.castShadow = true;
      cheekBlock.receiveShadow = true;

      const cheekCap = new THREE.Mesh(
        createUvScaledBox(tierW + 0.026, 0.055, 0.48, 0.9, 0.5),
        pMats.carvedStoneWarmMat,
      );
      cheekCap.position.set(tx + (k === 0 ? 0.004 : 0), wallTopY + 0.0275, cheekZ);
      cheekCap.castShadow = true;
      cheekCap.receiveShadow = true;

      ghat.add(cheekBlock, cheekCap);
    }

    const topBollard = new THREE.Mesh(geos.bollardDrumGeo, pMats.carvedStoneWarmMat);
    topBollard.position.set(ghatStartLocalX + 0.24, courtyardY + 0.395, cheekZ);
    topBollard.castShadow = true;

    const botStepY = courtyardY - (8 / stepCount) * totalDrop + 0.395; // cleanly seated atop tier 4 cap
    const botBollard = new THREE.Mesh(geos.bollardDrumGeo, pMats.carvedStoneWarmMat);
    botBollard.scale.setScalar(0.82);
    botBollard.position.set(ghatStartLocalX + spanW - 0.36, botStepY, cheekZ);
    botBollard.castShadow = true;

    const topDiyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.68,
      includeHandle: false,
      flameHeight: 0.10,
      flameRadius: 0.020,
      haloScale: 0.32,
    });
    topDiyo.position.set(ghatStartLocalX + 0.24, courtyardY + 0.915, cheekZ);

    ghat.add(topBollard, botBollard, topDiyo);
  }

  // 3. 4 Multi-Tiered Carved Aryaghat Stone Ritual / Chita Platforms with Polished Shaligram Shiva Lingams & 3D Garlands
  for (const gz of [-46.0, -21.0, 21.0, 46.0]) {
    const plat = new THREE.Group();
    plat.position.set(ghatStartLocalX + 1.08, courtyardY - 0.04, gz);

    // Deep granite foundation skirt reaching well beneath submerged ghat steps
    const foundationSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.56, 1.15, 20),
      mats.granitePlinthMat,
    );
    foundationSkirt.position.y = -0.58;
    foundationSkirt.receiveShadow = true;

    // Stepped granite Pitha base ring
    const pithaRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.46, 0.16, 20),
      mats.granitePlinthMat,
    );
    pithaRing.position.y = -0.02;
    pithaRing.receiveShadow = true;

    // Carved Dachi Appa terracotta brick waist drum
    const brickDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(1.26, 1.28, 0.16, 20),
      mats.dachiAppaBrickMat,
    );
    brickDrum.position.y = 0.12;
    brickDrum.receiveShadow = true;

    // 8 Carved Granite Lotus Brackets around the drum rim
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * Math.PI * 2;
      const brk = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.14, 0.16),
        mats.granitePlinthMat,
      );
      brk.position.set(Math.cos(ba) * 1.29, 0.12, Math.sin(ba) * 1.29);
      brk.rotation.y = -ba;
      plat.add(brk);
    }

    // Chamfered granite flagstone top deck + raised coping rim + inlaid basalt mandala ring (no crossing stick bars!)
    const topDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.35, 0.08, 24),
      mats.graniteFlagstoneMat,
    );
    topDeck.position.y = 0.24;
    topDeck.receiveShadow = true;

    const copingRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.26, 0.055, 8, 24),
      pMats.carvedStoneWarmMat,
    );
    copingRing.rotation.x = Math.PI * 0.5;
    copingRing.position.y = 0.285;

    const inlayRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.016, 6, 28),
      mats.blackBasaltMat,
    );
    inlayRing.rotation.x = Math.PI * 0.5;
    inlayRing.position.y = 0.281;

    plat.add(foundationSkirt, pithaRing, brickDrum, topDeck, copingRing, inlayRing);

    const isOuterChita = Math.abs(gz) > 35;
    if (isOuterChita) {
      // Aryaghat / Surya Ghat Sacred Chita Hearth Stone Rails + Dense 3D Marigold Wreath + Brass Kalash
      for (const rz of [-0.42, 0.42]) {
        const rail = new THREE.Mesh(
          createUvScaledBox(1.36, 0.14, 0.18, 0.7, 0.7),
          mats.blackBasaltMat,
        );
        rail.position.set(0, 0.35, rz);
        rail.castShadow = true;
        plat.add(rail);
      }
      for (const rx of [-0.52, 0.52]) {
        const cross = new THREE.Mesh(
          createUvScaledBox(0.16, 0.10, 0.76, 0.7, 0.7),
          mats.granitePlinthMat,
        );
        cross.position.set(rx, 0.33, 0);
        plat.add(cross);
      }
      const chitaWreath = buildDetailedMarigoldWreath(0.24, 24, pMats, 1.05);
      chitaWreath.position.set(0, 0.288, 0);
      const kalash = new THREE.Mesh(geos.parapetKalashGeo, pMats.castBrassMat);
      kalash.scale.setScalar(1.35);
      kalash.position.set(0.86, 0.28, 0.56);
      plat.add(chitaWreath, kalash);
    } else {
      // Inner Ghat Puja Platform: Museum-Grade Polished Black Shaligram Shiva Lingam + Channeled Jalahari Som-Sutra + Marigold Wreath
      const shivaLingam = buildDetailedShivaLingamWithYoniPeeth(pMats, {
        scale: 1.04,
        spoutDirection: 'north',
        tripundraYawOffset: Math.PI * 0.5, // Tripundra & red Kumkum dot face East (+X) toward the Bagmati River
        includeGarland: true,
      });
      shivaLingam.position.set(0, 0.28, 0);

      const kalash = new THREE.Mesh(geos.parapetKalashGeo, pMats.castBrassMat);
      kalash.scale.setScalar(1.25);
      kalash.position.set(-0.74, 0.28, 0.52);

      plat.add(shivaLingam, kalash);
    }

    // Warm Padma-Diyo oil lamp on river-facing rim of every ghat platform
    const rimDiyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.72,
      includeHandle: false,
      flameHeight: 0.11,
      flameRadius: 0.022,
      haloScale: 0.35,
    });
    rimDiyo.position.set(0.92, 0.28, -0.42);
    plat.add(rimDiyo);

    ghat.add(plat);
  }

  return ghat;
}
