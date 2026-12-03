import * as THREE from 'three';
import { createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import { PASHUPATI_COMPLEX } from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  BagmatiPrecinctMaterials,
  buildDetailedShivaLingamWithYoniPeeth,
  makeWorldScaledBox,
} from './pashupatinathBagmatiBridgeCraft';
import { buildSculptedPadmaDiyoLamp } from './pashupatinathTempleDetails';
import { buildEastBankBotanicalPlanters } from './pashupatinathPlanterBotany';

// =============================================================================
// 1. ULTRA-DETAILED EAST BANK GHAT STEPS, TERRACE & PROCESSIONAL WALKWAYS
// =============================================================================

export function buildDetailedEastBankGhatAndTerrace(
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
): THREE.Group {
  const c = PASHUPATI_COMPLEX;
  const cx = c.centerX;
  const cz = c.centerZ;
  const g = new THREE.Group();
  g.name = 'BagmatiEastBankGhatAndTerrace';

  const ebMinX = c.eastBankMinX - cx; // 69.5
  const ebMaxX = c.eastBankMaxX - cx; // 90.0
  const ebMinZ = c.eastBankMinZ - cz; // -62.0
  const ebMaxZ = c.eastBankMaxZ - cz; // +62.0
  const terraceW = ebMaxX - ebMinX; // 20.5
  const terraceL = ebMaxZ - ebMinZ; // 124.0
  const midX = (ebMinX + ebMaxX) * 0.5;
  const midZ = (ebMinZ + ebMaxZ) * 0.5;

  // 1. Main Granite Retaining Foundation (top at 0.32m < bridgeBaseY=0.34m) & Notched Dressed Flagstone Top Terrace
  const foundation = new THREE.Mesh(
    makeWorldScaledBox(terraceW, 1.70, terraceL, 2.2, 1.6),
    mats.granitePlinthMat,
  );
  foundation.position.set(midX, c.eastBankY - 0.10 - 0.85, midZ);
  foundation.receiveShadow = true;

  // Split topSlab cleanly around East Bridge landing notch (x in [ebMinX..ebMinX+0.42], |z| <= 2.75)
  const notchX = 0.42;
  const topSlabMain = new THREE.Mesh(
    makeWorldScaledBox(terraceW - notchX, 0.10, terraceL, 1.8, 1.8),
    mats.graniteFlagstoneMat,
  );
  topSlabMain.position.set(ebMinX + notchX + (terraceW - notchX) * 0.5, c.eastBankY - 0.05, midZ);
  topSlabMain.receiveShadow = true;

  const sideBandNorthLen = -c.bridgeHalfZ - ebMinZ;
  const sideBandSouthLen = ebMaxZ - c.bridgeHalfZ;
  const topSlabNorth = new THREE.Mesh(
    makeWorldScaledBox(notchX, 0.10, sideBandNorthLen, 1.4, 1.8),
    mats.graniteFlagstoneMat,
  );
  topSlabNorth.position.set(ebMinX + notchX * 0.5, c.eastBankY - 0.05, ebMinZ + sideBandNorthLen * 0.5);
  topSlabNorth.receiveShadow = true;

  const topSlabSouth = new THREE.Mesh(
    makeWorldScaledBox(notchX, 0.10, sideBandSouthLen, 1.4, 1.8),
    mats.graniteFlagstoneMat,
  );
  topSlabSouth.position.set(ebMinX + notchX * 0.5, c.eastBankY - 0.05, c.bridgeHalfZ + sideBandSouthLen * 0.5);
  topSlabSouth.receiveShadow = true;

  g.add(foundation, topSlabMain, topSlabNorth, topSlabSouth);

  // Sculpted Riverfront Coping Border sitting cleanly atop topSlab (y = eastBankY .. +0.025, clear of bridge & bollard plinths)
  for (const [zStart, zEnd] of [
    [ebMinZ + 0.04, -3.75],
    [3.75, ebMaxZ - 0.04],
  ] as Array<[number, number]>) {
    const segL = zEnd - zStart;
    const segMidZ = (zStart + zEnd) * 0.5;
    const curbLip = new THREE.Mesh(
      makeWorldScaledBox(0.32, 0.025, segL, 1.2, 0.5),
      pMats.carvedStoneWarmMat,
    );
    curbLip.position.set(ebMinX + 0.18, c.eastBankY + 0.0125, segMidZ);
    curbLip.receiveShadow = true;
    curbLip.userData.nonCollidable = true;
    g.add(curbLip);
  }

  // Processional Granite & Basalt-Inlaid Walkways across East Terrace (disjoint X/Z segments, zero Z-fighting!)
  const pathThickness = 0.008;
  const pathCenterY = c.eastBankY + pathThickness * 0.5;
  const addWalkway = (x0: number, x1: number, z0: number, z1: number, mat: THREE.Material = pMats.carvedStoneWarmMat) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const mesh = new THREE.Mesh(makeWorldScaledBox(w, pathThickness, d, 1.4, 1.4), mat);
    mesh.position.set((x0 + x1) * 0.5, pathCenterY, (z0 + z1) * 0.5);
    mesh.receiveShadow = true;
    mesh.userData.nonCollidable = true;
    g.add(mesh);
  };

  // Bridge axial stone path (stopping cleanly before rear axial shrine, resuming behind it through East Sleshmantak gate)
  const axisWestEnd = 86.85;
  addWalkway(ebMinX + notchX, axisWestEnd, -1.90, 1.90);
  addWalkway(89.75, ebMaxX, -1.90, 1.90);

  // Basalt edge runners flanking bridge axis path
  addWalkway(ebMinX + notchX, axisWestEnd, -2.02, -1.90, mats.blackBasaltMat);
  addWalkway(ebMinX + notchX, axisWestEnd, 1.90, 2.02, mats.blackBasaltMat);

  // North-South processional avenues between Shivalaya rows & behind rear shrines (meeting perimeter walks cleanly at ±33.2)
  for (const [ax0, ax1, gapHalf] of [
    [71.60, 73.20, 2.02],
    [78.40, 79.90, 2.02],
    [90.20, 91.40, 1.90],
  ] as Array<[number, number, number]>) {
    addWalkway(ax0, ax1, -33.20, -gapHalf);
    addWalkway(ax0, ax1, gapHalf, 33.20);
  }

  // North & South East-West Perimeter Promenade Walkways inside fence (z in [-34.6..-33.2] and [+33.2..+34.6])
  addWalkway(70.60, 91.40, -34.60, -33.20);
  addWalkway(70.60, 91.40, 33.20, 34.60);

  // East Ghat Stair Access Aprons bridging riverfront openings to West Avenue
  addWalkway(ebMinX + notchX, 71.60, -20.40, -15.60);
  addWalkway(ebMinX + notchX, 71.60, 15.60, 20.40);

  // 4 Brick-Curbed Botanical Sacred Jasmine, Hibiscus, Fern & Sayapatri Marigold Garden Beds
  const planterSectors = [
    { x0: 73.80, x1: 77.80, z0: -32.00, z1: -28.80 },
    { x0: 80.80, x1: 89.20, z0: -32.00, z1: -28.80 },
    { x0: 73.80, x1: 77.80, z0: 28.80, z1: 32.00 },
    { x0: 80.80, x1: 89.20, z0: 28.80, z1: 32.00 },
  ] as const;
  g.add(buildEastBankBotanicalPlanters(planterSectors, c.eastBankY, mats, pMats));

  // 2. Stepped 10-Tier Chiseled Granite East Bank Ghat Descending into Bagmati River (x = 38.7 .. 41.5 -> local 66.7 .. 69.5)
  //    10 steps across 1.10m drop = 0.11m per step (0.28m tread -> 2-step reach = 0.22m < 0.26m maxStepUp)
  const eastSpanW = 2.8;
  const stepCount = 10;
  const stepWidth = eastSpanW / stepCount; // 0.28m tread depth
  const totalEastDrop = c.eastBankY + 0.68; // 1.10m
  const slabThickness = 0.048;
  const blockLen = 2.25;
  const jointGap = 0.016;
  const slabLen = blockLen - jointGap;
  const slabGeo = makeWorldScaledBox(stepWidth + 0.018, slabThickness, slabLen, 1.1, 1.1);
  const bullnoseR = 0.020;
  const noseGeo = new THREE.CylinderGeometry(bullnoseR, bullnoseR, slabLen - 0.004, 8);
  noseGeo.rotateX(Math.PI * 0.5);

  for (const [zMin, zMax] of [
    [ebMinZ, -c.bridgeHalfZ],
    [c.bridgeHalfZ, ebMaxZ],
  ] as Array<[number, number]>) {
    const reachLen = zMax - zMin;
    const reachMidZ = (zMin + zMax) * 0.5;

    for (let es = 0; es < stepCount; es++) {
      const stepMaxX = ebMinX - es * stepWidth;
      const stepMidX = stepMaxX - stepWidth * 0.5;
      const stepTopY = c.eastBankY - (es / stepCount) * totalEastDrop;
      const isWaterline = es >= 7;
      const riserMat = isWaterline ? pMats.dampMossGraniteMat : pMats.weatheredGraniteDarkMat;
      const treadMat = isWaterline ? pMats.dampMossGraniteMat : pMats.carvedStoneWarmMat;
      const noseMat = isWaterline ? pMats.dampMossGraniteMat : mats.granitePlinthMat;

      const riserH = stepTopY - slabThickness + 1.65;
      const riser = new THREE.Mesh(
        makeWorldScaledBox(stepWidth, riserH, reachLen, 1.4, 1.2),
        riserMat,
      );
      riser.position.set(stepMidX, stepTopY - slabThickness - riserH * 0.5, reachMidZ);
      riser.receiveShadow = true;

      const mortarBed = new THREE.Mesh(
        makeWorldScaledBox(stepWidth, 0.042, reachLen - 0.006, 1.2, 1.0),
        pMats.weatheredGraniteDarkMat,
      );
      mortarBed.position.set(stepMidX - 0.004, stepTopY - 0.029, reachMidZ);
      mortarBed.receiveShadow = true;
      g.add(riser, mortarBed);

      const stagger = (es % 2) * (blockLen * 0.5);
      for (let cursor = zMin - stagger; cursor < zMax; cursor += blockLen) {
        const bStart = Math.max(zMin, cursor + jointGap * 0.5);
        const bEnd = Math.min(zMax, cursor + blockLen - jointGap * 0.5);
        const bLen = bEnd - bStart;
        if (bLen < 0.08) continue;
        const bMidZ = (bStart + bEnd) * 0.5;
        const isFull = Math.abs(bLen - slabLen) < 0.01;

        const blockMesh = new THREE.Mesh(
          isFull ? slabGeo : makeWorldScaledBox(stepWidth + 0.018, slabThickness, bLen, 1.1, 1.1),
          treadMat,
        );
        blockMesh.position.set(stepMidX - 0.009, stepTopY - slabThickness * 0.5, bMidZ);
        blockMesh.receiveShadow = true;
        blockMesh.castShadow = true;

        const bullnose = new THREE.Mesh(
          isFull ? noseGeo : (() => {
            const ng = new THREE.CylinderGeometry(bullnoseR, bullnoseR, Math.max(0.06, bLen - 0.004), 8);
            ng.rotateX(Math.PI * 0.5);
            return ng;
          })(),
          noseMat,
        );
        bullnose.position.set(stepMaxX - stepWidth - 0.014, stepTopY - bullnoseR, bMidZ);
        bullnose.receiveShadow = true;
        g.add(blockMesh, bullnose);
      }
    }
  }

  // Stepped Masonry Cheek Buttresses Dividing the East Ghat along North & South Reaches
  for (const bz of [-35.8, -24, -12, 12, 24, 35.8]) {
    const tierCount = 5; // 2 steps per tier (0.56m)
    const tierW = eastSpanW / tierCount;
    for (let k = 0; k < tierCount; k++) {
      const bx = ebMinX - (k + 0.5) * tierW;
      const stepSurfaceY = c.eastBankY - ((k * 2) / stepCount) * totalEastDrop;
      const wallTopY = stepSurfaceY + 0.24;
      const wallBotY = stepSurfaceY - 0.52;
      const wallH = wallTopY - wallBotY;
      const cheek = new THREE.Mesh(
        makeWorldScaledBox(tierW - 0.012, wallH, 0.36, 0.8, 0.8),
        k >= 4 ? pMats.dampMossGraniteMat : pMats.weatheredGraniteDarkMat,
      );
      cheek.position.set(bx - (k === 0 ? 0.004 : 0), wallBotY + wallH * 0.5, bz);
      cheek.castShadow = true;
      cheek.receiveShadow = true;

      const cheekCap = new THREE.Mesh(
        makeWorldScaledBox(tierW + 0.026, 0.048, 0.42, 0.8, 0.5),
        pMats.carvedStoneWarmMat,
      );
      cheekCap.position.set(bx - (k === 0 ? 0.004 : 0), wallTopY + 0.024, bz);
      cheekCap.castShadow = true;
      g.add(cheek, cheekCap);
    }
  }

  // 3. Sculpted East Bridge Landing Gate Bollards & Padma-Diyo Lamps (outside bridgeHalfZ = 2.75)
  const bollardGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.24, 0.07),
        new THREE.Vector2(0.18, 0.13),
        new THREE.Vector2(0.22, 0.24),
        new THREE.Vector2(0.19, 0.34),
        new THREE.Vector2(0.12, 0.42),
        new THREE.Vector2(0.15, 0.47),
        new THREE.Vector2(0.09, 0.53),
        new THREE.Vector2(0.0, 0.56),
      ],
      16,
    ),
    16,
  );
  for (const bz of [-3.35, 3.35]) {
    const plinth = new THREE.Mesh(
      makeWorldScaledBox(0.56, 0.09, 0.56, 0.8, 0.6),
      mats.blackBasaltMat,
    );
    plinth.position.set(ebMinX + 0.45, c.eastBankY + 0.045, bz);
    plinth.castShadow = true;

    const bollard = new THREE.Mesh(bollardGeo, pMats.carvedStoneWarmMat);
    bollard.position.set(ebMinX + 0.45, c.eastBankY + 0.09, bz);
    bollard.castShadow = true;

    const diyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.78,
      includeHandle: false,
      flameHeight: 0.11,
      flameRadius: 0.022,
      haloScale: 0.34,
    });
    diyo.position.set(ebMinX + 0.45, c.eastBankY + 0.64, bz);
    diyo.userData.noMerge = true;
    diyo.userData.nonCollidable = true;
    g.add(plinth, bollard, diyo);
  }

  return g;
}

// =============================================================================
// 2. MUSEUM-GRADE PANDRA SHIVALAYA (15 ASHlar STONE & 3-TIER WHITE PAGODA SHRINES)
// =============================================================================

interface ShivalayaSharedGeos {
  // Stepped Plinth
  step1: THREE.BoxGeometry;
  step2: THREE.BoxGeometry;
  step3: THREE.BoxGeometry;
  moonstone: THREE.CylinderGeometry;
  // Weathered Ashlar Masonry Sanctum & Arched Doorways
  wallZ: THREE.BoxGeometry;
  wallX: THREE.BoxGeometry;
  cornerQuoin: THREE.BoxGeometry;
  doorSillNS: THREE.BoxGeometry;
  doorSillEW: THREE.BoxGeometry;
  doorSpandrelNS: THREE.BoxGeometry;
  doorSpandrelEW: THREE.BoxGeometry;
  jambPilaster: THREE.BoxGeometry;
  sanctumFloor: THREE.CylinderGeometry;
  toranaArch: THREE.ExtrudeGeometry;
  chepuBoss: THREE.SphereGeometry;
  // Interior brass Diyo offering cup
  diyoCup: THREE.CylinderGeometry;
  // Molded Stone Cornice & Tier Shadow Soffits
  corniceLower: THREE.BoxGeometry;
  corniceSlab: THREE.BoxGeometry;
  soffitUnder: THREE.BoxGeometry;
  soffitMid1: THREE.BoxGeometry;
  soffitMid2: THREE.BoxGeometry;
  // 3-Tiered Concave White Limewashed Pagoda-Shikhara Superstructure
  roofTier1: THREE.LatheGeometry;
  roofTier2: THREE.LatheGeometry;
  roofTier3: THREE.LatheGeometry;
  rathaRib: THREE.ExtrudeGeometry;
  roofCap: THREE.LatheGeometry;
  kalashGajur: THREE.LatheGeometry;
}

function createExtrudedCuspedArchGeo(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const hw = outerW * 0.5;
  const ihw = innerW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, outerH * 0.52);
  shape.quadraticCurveTo(hw * 0.66, outerH, 0, outerH);
  shape.quadraticCurveTo(-hw * 0.66, outerH, -hw, outerH * 0.52);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-ihw, 0.01);
  hole.lineTo(ihw, 0.01);
  hole.lineTo(ihw, innerH * 0.42);
  hole.quadraticCurveTo(ihw * 0.85, innerH * 0.74, ihw * 0.42, innerH * 0.72);
  hole.quadraticCurveTo(ihw * 0.34, innerH, 0, innerH);
  hole.quadraticCurveTo(-ihw * 0.34, innerH, -ihw * 0.42, innerH * 0.72);
  hole.quadraticCurveTo(-ihw * 0.85, innerH * 0.74, -ihw, innerH * 0.42);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a crisp square-section pagoda roof tier with chamfered corners
 * while remaining a genuine `THREE.LatheGeometry` instance.
 */
function createSquareConcaveTierLathe(
  pts: THREE.Vector2[],
  radSegs = 32,
  chamferK = 0.56,
  cushionLobeAmp = 0,
): THREE.LatheGeometry {
  const geo = new THREE.LatheGeometry(pts, radSegs);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.002) {
      const nx = x / r;
      const nz = z / r;
      const maxAxis = Math.max(Math.abs(nx), Math.abs(nz));
      const diagSum = (Math.abs(nx) + Math.abs(nz)) * chamferK;
      const denom = Math.max(maxAxis, diagSum);
      let scale = 1.0 / denom;
      if (cushionLobeAmp !== 0) {
        const ang = Math.atan2(nz, nx);
        scale *= 1.0 + cushionLobeAmp * Math.cos(ang * 4.0);
      }
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
  }
  geo.computeVertexNormals();
  return weldLatheSeamNormals(geo, radSegs);
}

function createConcaveTierProfile(
  eaveHalfSide: number,
  lipHeight: number,
  topHalfSide: number,
  totalHeight: number,
  powerExp = 0.66,
  steps = 7,
): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(eaveHalfSide, 0.0),
    new THREE.Vector2(eaveHalfSide, lipHeight),
  ];
  const curveBaseHalf = eaveHalfSide - 0.02;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = THREE.MathUtils.lerp(lipHeight, totalHeight, t);
    const r = THREE.MathUtils.lerp(curveBaseHalf, topHalfSide, Math.pow(t, powerExp));
    pts.push(new THREE.Vector2(r, y));
  }
  pts.push(new THREE.Vector2(0.0, totalHeight));
  return pts;
}

function createConcaveRathaRibGeo(
  baseHalfSide: number,
  topHalfSide: number,
  height: number,
  ribWidth: number,
  powerExp = 0.58,
): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const steps = 10;
  s.moveTo(baseHalfSide - 0.04, 0.03);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = THREE.MathUtils.lerp(0.03, height - 0.02, t);
    const r = THREE.MathUtils.lerp(baseHalfSide, topHalfSide, Math.pow(t, powerExp)) + 0.036;
    s.lineTo(r, y);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const y = THREE.MathUtils.lerp(0.03, height - 0.02, t);
    const r = THREE.MathUtils.lerp(baseHalfSide, topHalfSide, Math.pow(t, powerExp)) - 0.04;
    s.lineTo(Math.max(0.04, r), y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: ribWidth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -ribWidth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function buildShivalayaSharedGeos(): ShivalayaSharedGeos {
  // 1. Stepped Plinth (footprint <= 3.50m, strictly inside ±1.85m collision bounds)
  const step1 = makeWorldScaledBox(2.86, 0.14, 2.86, 1.1, 0.6);
  const step2 = makeWorldScaledBox(2.60, 0.14, 2.60, 1.1, 0.6);
  const step3 = makeWorldScaledBox(2.38, 0.16, 2.38, 1.1, 0.6);
  const moonstone = new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12, 1, false, -Math.PI * 0.5, Math.PI);

  // 2. Solid Weathered Ashlar Masonry Sanctum Cube (outer ±1.12m, inner ±0.80m, y = 0.44..2.20m)
  //    Zero 3D overlap between wallZ and wallX (they meet cleanly at z = ±0.80).
  const wallZ = makeWorldScaledBox(0.68, 1.76, 0.32, 1.0, 1.1);
  const wallX = makeWorldScaledBox(0.32, 1.76, 0.36, 1.0, 1.1);
  const cornerQuoin = makeWorldScaledBox(0.22, 1.66, 0.22, 0.8, 1.0);
  const doorSillNS = makeWorldScaledBox(0.88, 0.10, 0.36, 0.8, 0.4);
  const doorSillEW = makeWorldScaledBox(0.36, 0.10, 0.88, 0.8, 0.4);
  const doorSpandrelNS = makeWorldScaledBox(0.88, 0.44, 0.32, 0.9, 0.6);
  const doorSpandrelEW = makeWorldScaledBox(0.32, 0.44, 0.88, 0.9, 0.6);
  const jambPilaster = makeWorldScaledBox(0.11, 1.28, 0.06, 0.5, 0.9);

  const sanctumFloor = new THREE.CylinderGeometry(0.95, 0.98, 0.03, 8);
  const toranaArch = createExtrudedCuspedArchGeo(1.16, 0.56, 0.86, 0.42, 0.11);
  const chepuBoss = new THREE.SphereGeometry(0.052, 10, 8);

  const diyoCup = new THREE.CylinderGeometry(0.045, 0.026, 0.035, 10);

  // 3. Molded Stone Cornice & Tier Undercut Soffits (strictly disjoint Y bands)
  const corniceLower = makeWorldScaledBox(2.34, 0.08, 2.34, 1.1, 0.5);
  const corniceSlab = makeWorldScaledBox(2.48, 0.08, 2.48, 1.2, 0.5);
  const soffitUnder = makeWorldScaledBox(2.70, 0.04, 2.70, 1.2, 0.4);
  const soffitMid1 = makeWorldScaledBox(2.26, 0.04, 2.26, 1.0, 0.4);
  const soffitMid2 = makeWorldScaledBox(1.86, 0.04, 1.86, 0.9, 0.4);

  // 4. 3-Tiered Concave White Limewashed Pagoda-Shikhara Roofs + Pillowy Harmika Cap + Golden Gajur
  const roofTier1 = createSquareConcaveTierLathe(
    createConcaveTierProfile(1.44, 0.048, 1.10, 0.50, 0.72, 6),
    32,
    0.56,
  );
  const roofTier2 = createSquareConcaveTierLathe(
    createConcaveTierProfile(1.21, 0.044, 0.88, 0.46, 0.70, 6),
    32,
    0.56,
  );
  const roofTier3 = createSquareConcaveTierLathe(
    createConcaveTierProfile(0.99, 0.045, 0.42, 1.02, 0.58, 9),
    32,
    0.56,
  );
  const rathaRib = createConcaveRathaRibGeo(0.95, 0.41, 1.00, 0.54, 0.58);

  const roofCap = createSquareConcaveTierLathe(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.43, 0.0),
      new THREE.Vector2(0.49, 0.08),
      new THREE.Vector2(0.47, 0.19),
      new THREE.Vector2(0.39, 0.29),
      new THREE.Vector2(0.24, 0.36),
      new THREE.Vector2(0.0, 0.38),
    ],
    24,
    0.61,
    0.045,
  );

  const kalashGajur = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.21, 0.0),
        new THREE.Vector2(0.23, 0.04),
        new THREE.Vector2(0.15, 0.08),
        new THREE.Vector2(0.22, 0.12),
        new THREE.Vector2(0.13, 0.16),
        new THREE.Vector2(0.16, 0.24),
        new THREE.Vector2(0.08, 0.32),
        new THREE.Vector2(0.11, 0.38),
        new THREE.Vector2(0.045, 0.47),
        new THREE.Vector2(0.015, 0.56),
        new THREE.Vector2(0.0, 0.62),
      ],
      18,
    ),
    18,
  );

  return {
    step1,
    step2,
    step3,
    moonstone,
    wallZ,
    wallX,
    cornerQuoin,
    doorSillNS,
    doorSillEW,
    doorSpandrelNS,
    doorSpandrelEW,
    jambPilaster,
    sanctumFloor,
    toranaArch,
    chepuBoss,
    diyoCup,
    corniceLower,
    corniceSlab,
    soffitUnder,
    soffitMid1,
    soffitMid2,
    roofTier1,
    roofTier2,
    roofTier3,
    rathaRib,
    roofCap,
    kalashGajur,
  };
}

function buildSinglePandraShivalaya(
  geos: ShivalayaSharedGeos,
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
  includeLiveFire: boolean,
): THREE.Group {
  const s = new THREE.Group();
  s.name = 'PandraShivalayaShrine';

  const plinthStone = pMats.weatheredGraniteDarkMat;
  const wallStone = pMats.shivalayaCarvedTrimMat;
  const trimStone = pMats.carvedStoneWarmMat;
  const whiteLime = pMats.shivalayaStoneLightMat;
  const sanctumDark = pMats.shivalayaSanctumDarkMat;
  const basalt = mats.blackBasaltMat;
  const bronze = pMats.antiqueBronzeMat;
  const brass = pMats.castBrassMat;
  const gold = pMats.polishedGoldBrassMat;

  // =========================================================================
  // 1. 3-STEPPED GRANITE & BASALT PITHA PLINTH + MOONSTONES (y = 0 .. 0.44)
  // =========================================================================
  const s1 = new THREE.Mesh(geos.step1, plinthStone);
  s1.position.y = 0.07;
  s1.castShadow = true;
  s1.receiveShadow = true;

  const s2 = new THREE.Mesh(geos.step2, basalt);
  s2.position.y = 0.21;
  s2.castShadow = true;
  s2.receiveShadow = true;

  const s3 = new THREE.Mesh(geos.step3, wallStone);
  s3.position.y = 0.36;
  s3.castShadow = true;
  s3.receiveShadow = true;
  s.add(s1, s2, s3);

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const ms = new THREE.Mesh(geos.moonstone, trimStone);
    ms.position.set(Math.sin(a) * 1.43, 0.04, Math.cos(a) * 1.43);
    ms.rotation.y = a;
    ms.receiveShadow = true;
    s.add(ms);
  }

  // =========================================================================
  // 2. SOLID WEATHERED ASHLAR SANCTUM WALLS WITH 4 ARCHED TORANA PORTALS (y = 0.44 .. 2.20)
  // =========================================================================
  const floorDisc = new THREE.Mesh(geos.sanctumFloor, sanctumDark);
  floorDisc.position.y = 0.455;
  floorDisc.receiveShadow = true;
  s.add(floorDisc);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const wz = new THREE.Mesh(geos.wallZ, wallStone);
      wz.position.set(sx * 0.78, 1.32, sz * 0.96);
      wz.castShadow = true;
      wz.receiveShadow = true;

      const wx = new THREE.Mesh(geos.wallX, wallStone);
      wx.position.set(sx * 0.96, 1.32, sz * 0.62);
      wx.castShadow = true;
      wx.receiveShadow = true;

      const quoin = new THREE.Mesh(geos.cornerQuoin, plinthStone);
      quoin.position.set(sx * 1.04, 1.32, sz * 1.04);
      quoin.castShadow = true;
      quoin.receiveShadow = true;

      s.add(wz, wx, quoin);
    }
  }

  // Doorway sills, upper wall spandrels, flanking jamb pilasters & carved Torana arches
  for (const sz of [-0.96, 0.96]) {
    const sill = new THREE.Mesh(geos.doorSillNS, trimStone);
    sill.position.set(0, 0.49, sz);
    sill.castShadow = true;
    sill.receiveShadow = true;

    const spandrel = new THREE.Mesh(geos.doorSpandrelNS, wallStone);
    spandrel.position.set(0, 1.98, sz);
    spandrel.castShadow = true;
    spandrel.receiveShadow = true;
    s.add(sill, spandrel);
  }
  for (const sx of [-0.96, 0.96]) {
    const sill = new THREE.Mesh(geos.doorSillEW, trimStone);
    sill.position.set(sx, 0.49, 0);
    sill.castShadow = true;
    sill.receiveShadow = true;

    const spandrel = new THREE.Mesh(geos.doorSpandrelEW, wallStone);
    spandrel.position.set(sx, 1.98, 0);
    spandrel.castShadow = true;
    spandrel.receiveShadow = true;
    s.add(sill, spandrel);
  }

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const faceGrp = new THREE.Group();
    faceGrp.rotation.y = a;

    for (const jx of [-0.485, 0.485]) {
      const jamb = new THREE.Mesh(geos.jambPilaster, plinthStone);
      jamb.position.set(jx, 1.18, 1.15);
      jamb.castShadow = true;
      faceGrp.add(jamb);
    }

    const arch = new THREE.Mesh(geos.toranaArch, plinthStone);
    arch.position.set(0, 1.46, 1.155);
    arch.castShadow = true;

    const chepu = new THREE.Mesh(geos.chepuBoss, bronze);
    chepu.scale.set(1.05, 1.05, 0.55);
    chepu.position.set(0, 1.96, 1.21);

    faceGrp.add(arch, chepu);
    s.add(faceGrp);
  }

  // =========================================================================
  // 3. SANCTUM POLISHED SHALIGRAM SHIVA LINGAM, JALAHARI, GARLAND & BRASS DIYO
  // =========================================================================
  const shivaLingam = buildDetailedShivaLingamWithYoniPeeth(pMats, {
    scale: 0.90,
    spoutDirection: 'north',
    tripundraYawOffset: -Math.PI * 0.5, // Tripundra & Kumkum face West (-X) toward the Bagmati River
    includeGarland: true,
  });
  shivaLingam.position.y = 0.47;

  const diyoCup = new THREE.Mesh(geos.diyoCup, brass);
  diyoCup.position.set(-0.34, 0.488, 0.28);
  s.add(shivaLingam, diyoCup);

  if (includeLiveFire) {
    const diyoFire = createRealisticDiyoFireRig({
      flameRadius: 0.018,
      flameHeight: 0.088,
      includeGheeBowlRadius: 0.036,
      includeWick: true,
      haloScale: 0.32,
      wickLeanZ: 0.02,
    });
    diyoFire.position.set(-0.34, 0.506, 0.28);
    diyoFire.userData.noMerge = true;
    diyoFire.userData.nonCollidable = true;
    s.add(diyoFire);
  }

  // =========================================================================
  // 4. CARVED STONE CORNICE MOLDING & SHADOW SOFFIT UNDERHANG (y = 2.20 .. 2.40)
  // =========================================================================
  const cornLo = new THREE.Mesh(geos.corniceLower, plinthStone);
  cornLo.position.y = 2.24;
  cornLo.castShadow = true;

  const cornSlab = new THREE.Mesh(geos.corniceSlab, wallStone);
  cornSlab.position.y = 2.32;
  cornSlab.castShadow = true;
  cornSlab.receiveShadow = true;

  const sofUnder = new THREE.Mesh(geos.soffitUnder, sanctumDark);
  sofUnder.position.y = 2.38;
  s.add(cornLo, cornSlab, sofUnder);

  // =========================================================================
  // 5. 3-TIERED SQUARE CONCAVE WHITE-LIMEWASH PAGODA-SHIKHARA CANOPY,
  //    PILLOWY HARMIKA CAP & GOLDEN KALASH GAJUR SPIRE (y = 2.38 .. 5.28)
  // =========================================================================
  const t1 = new THREE.Mesh(geos.roofTier1, whiteLime);
  t1.position.y = 2.38;
  t1.castShadow = true;
  t1.receiveShadow = true;

  const sofMid1 = new THREE.Mesh(geos.soffitMid1, sanctumDark);
  sofMid1.position.y = 2.86;

  const t2 = new THREE.Mesh(geos.roofTier2, whiteLime);
  t2.position.y = 2.86;
  t2.castShadow = true;
  t2.receiveShadow = true;

  const sofMid2 = new THREE.Mesh(geos.soffitMid2, sanctumDark);
  sofMid2.position.y = 3.30;

  const t3 = new THREE.Mesh(geos.roofTier3, whiteLime);
  t3.position.y = 3.30;
  t3.castShadow = true;
  t3.receiveShadow = true;
  s.add(t1, sofMid1, t2, sofMid2, t3);

  // 4 Cardinal projecting Ratha facets down the sweeping Tier-3 white concave bell
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(geos.rathaRib, whiteLime);
    rib.rotation.y = i * Math.PI * 0.5;
    rib.position.y = 3.30;
    rib.castShadow = true;
    s.add(rib);
  }

  // Pillowy lobed white Harmika cushion cap & Golden Kalash Gajur spire
  const cap = new THREE.Mesh(geos.roofCap, whiteLime);
  cap.position.y = 4.30;
  cap.castShadow = true;
  cap.receiveShadow = true;

  const kalash = new THREE.Mesh(geos.kalashGajur, gold);
  kalash.position.y = 4.66;
  kalash.castShadow = true;

  s.add(cap, kalash);
  return s;
}

export function buildPandraShivalayaRow(
  mats: PashupatinathPbrMaterials,
  pMats: BagmatiPrecinctMaterials,
): THREE.Group {
  const c = PASHUPATI_COMPLEX;
  const cx = c.centerX;
  const cz = c.centerZ;
  const rowGroup = new THREE.Group();
  rowGroup.name = 'BagmatiPandraShivalayaRow';

  const geos = buildShivalayaSharedGeos();

  const shivalayaCoords: ReadonlyArray<[number, number]> = [
    [48.0, 274], [48.0, 282], [48.0, 290], [48.0, 310], [48.0, 318], [48.0, 326],
    [54.3, 274], [54.3, 282], [54.3, 290], [54.3, 310], [54.3, 318], [54.3, 326],
    [60.3, 282], [60.3, 300], [60.3, 318],
  ];

  shivalayaCoords.forEach(([wx, wz], idx) => {
    const sx = wx - cx;
    const sz = wz - cz;
    // Live shader flames inside the front river-facing row + center axial Shivalaya (9 hero shrines)
    const includeLiveFire = wx === 48.0 || (wx === 60.3 && wz === 300) || idx === 8 || idx === 9;
    const shrine = buildSinglePandraShivalaya(geos, mats, pMats, includeLiveFire);
    shrine.position.set(sx, c.eastBankY, sz);
    rowGroup.add(shrine);
  });

  return rowGroup;
}
