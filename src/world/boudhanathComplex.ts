import * as THREE from 'three';
import {
  BOUDHA_COMPLEX,
  BOUDHA_HIGHLIGHTS,
  getBoudha108PrayerWheelPlacements,
} from './boudhanathData';
import {
  buildDetailedVotiveChaitya,
  buildSculptedTibetanSnowLion,
} from './boudhanathGateCraft';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import {
  addMandalaTierMoldings,
  buildBoudhanathAndaDome,
  buildBoudhanathBhumiSpire,
  buildBoudhanathChhatraAndGajur,
  buildBoudhanathHarmika,
  buildBoudhanathPerimeterMast,
  createNicheDhyaniGeometries,
} from './boudhanathStupaCraft';
import { buildBoudhanathPlazaAndGompa } from './boudhanathPlazaAndGompa';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { createWavingPrayerFlagGarland } from './prayerFlags';
import { LandmarkBuildResult } from './proceduralModels';
import { ProceduralTextureSet } from './proceduralTextures';
import { getStupaPbrMaterials, StupaPbrMaterials } from './stupaTextures';

/**
 * Creates a watertight CCW curved ring-sector or trapezoidal coping arc BufferGeometry in XZ
 * matching Math.cos(ang), Math.sin(ang) directly (zero CylinderGeometry axis mismatch, positive determinant).
 */
function createCurvedRingTrapezoidGeo(
  rInBot: number,
  rOutBot: number,
  rInTop: number,
  rOutTop: number,
  yBot: number,
  yTop: number,
  startAng: number,
  endAng: number,
  segs: number,
  uvMetersPerTile = 2.0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushTriQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uv0: [number, number],
    uv1: [number, number],
    uv2: [number, number],
    uv3: [number, number],
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    uvs.push(...uv0, ...uv1, ...uv2, ...uv3);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const midR = (rInBot + rOutBot) * 0.5;
  const hSpan = Math.max(0.1, yTop - yBot);

  for (let i = 0; i < segs; i++) {
    const a0 = THREE.MathUtils.lerp(startAng, endAng, i / segs);
    const a1 = THREE.MathUtils.lerp(startAng, endAng, (i + 1) / segs);
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);

    const u0 = (a0 * midR) / uvMetersPerTile;
    const u1 = (a1 * midR) / uvMetersPerTile;
    const vH = hSpan / uvMetersPerTile;

    const IB0: [number, number, number] = [c0 * rInBot, yBot, s0 * rInBot];
    const IT0: [number, number, number] = [c0 * rInTop, yTop, s0 * rInTop];
    const OB0: [number, number, number] = [c0 * rOutBot, yBot, s0 * rOutBot];
    const OT0: [number, number, number] = [c0 * rOutTop, yTop, s0 * rOutTop];

    const IB1: [number, number, number] = [c1 * rInBot, yBot, s1 * rInBot];
    const IT1: [number, number, number] = [c1 * rInTop, yTop, s1 * rInTop];
    const OB1: [number, number, number] = [c1 * rOutBot, yBot, s1 * rOutBot];
    const OT1: [number, number, number] = [c1 * rOutTop, yTop, s1 * rOutTop];

    // Outer face (+R): OB0 (u0,0) -> OT0 (u0,1) -> OT1 (u1,1) -> OB1 (u1,0)
    pushTriQuad(OB0, OT0, OT1, OB1, [u0, 0], [u0, 1], [u1, 1], [u1, 0]);
    // Inner face (-R): IB0 (u0,0) -> IB1 (u1,0) -> IT1 (u1,1) -> IT0 (u0,1)
    pushTriQuad(IB0, IB1, IT1, IT0, [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
    // Top face (+Y): IT0 -> IT1 -> OT1 -> OT0
    pushTriQuad(IT0, IT1, OT1, OT0, [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
    // Bottom face (-Y): IB0 -> OB0 -> OB1 -> IB1
    pushTriQuad(IB0, OB0, OB1, IB1, [u0, 0], [u0, 1], [u1, 1], [u1, 0]);

    if (i === 0) {
      // Start cap (-T)
      pushTriQuad(IB0, IT0, OT0, OB0, [0, 0], [0, vH], [1, vH], [1, 0]);
    }
    if (i === segs - 1) {
      // End cap (+T)
      pushTriQuad(IB1, OB1, OT1, IT1, [0, 0], [1, 0], [1, vH], [0, vH]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addMandalaTierGeometry(
  group: THREE.Group,
  outerR: number,
  yBottom: number,
  yTop: number,
  mats: StupaPbrMaterials,
  stairHalfW: number,
  stairNotchDepth = 0,
): void {
  const whiteMat = mats.whiteStuccoMat;
  const height = yTop - yBottom;
  const a = outerR * 0.54;
  const b = outerR * 0.74;
  const c = outerR * 0.82;
  const nw = stairHalfW + 0.06;

  // Authentic 3-projection indented Mandala plinth polygon (with cardinal stair alcove notches on upper tiers for open walkway spacing)
  const shape = new THREE.Shape();
  shape.moveTo(outerR, -a);
  if (stairNotchDepth > 0) {
    shape.lineTo(outerR, -nw);
    shape.lineTo(outerR - stairNotchDepth, -nw);
    shape.lineTo(outerR - stairNotchDepth, nw);
    shape.lineTo(outerR, nw);
  }
  shape.lineTo(outerR, a);
  shape.lineTo(c, a);
  shape.lineTo(c, b);
  shape.lineTo(b, b);
  shape.lineTo(b, c);
  shape.lineTo(a, c);
  shape.lineTo(a, outerR);
  if (stairNotchDepth > 0) {
    shape.lineTo(nw, outerR);
    shape.lineTo(nw, outerR - stairNotchDepth);
    shape.lineTo(-nw, outerR - stairNotchDepth);
    shape.lineTo(-nw, outerR);
  }
  shape.lineTo(-a, outerR);
  shape.lineTo(-a, c);
  shape.lineTo(-b, c);
  shape.lineTo(-b, b);
  shape.lineTo(-c, b);
  shape.lineTo(-c, a);
  shape.lineTo(-outerR, a);
  if (stairNotchDepth > 0) {
    shape.lineTo(-outerR, nw);
    shape.lineTo(-outerR + stairNotchDepth, nw);
    shape.lineTo(-outerR + stairNotchDepth, -nw);
    shape.lineTo(-outerR, -nw);
  }
  shape.lineTo(-outerR, -a);
  shape.lineTo(-c, -a);
  shape.lineTo(-c, -b);
  shape.lineTo(-b, -b);
  shape.lineTo(-b, -c);
  shape.lineTo(-a, -c);
  shape.lineTo(-a, -outerR);
  if (stairNotchDepth > 0) {
    shape.lineTo(-nw, -outerR);
    shape.lineTo(-nw, -outerR + stairNotchDepth);
    shape.lineTo(nw, -outerR + stairNotchDepth);
    shape.lineTo(nw, -outerR);
  }
  shape.lineTo(a, -outerR);
  shape.lineTo(a, -c);
  shape.lineTo(b, -c);
  shape.lineTo(b, -b);
  shape.lineTo(c, -b);
  shape.lineTo(c, -a);
  shape.closePath();

  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  slabGeo.rotateX(-Math.PI * 0.5);
  const uv = slabGeo.getAttribute('uv');
  if (uv) {
    const uvScale = 1 / 14;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uvScale, uv.getY(i) * uvScale);
    }
    uv.needsUpdate = true;
  }
  slabGeo.computeVertexNormals();
  const slab = new THREE.Mesh(slabGeo, whiteMat);
  slab.position.set(0, yBottom, 0);
  slab.castShadow = true;
  slab.receiveShadow = true;
  group.add(slab);

  addMandalaTierMoldings(group, shape, yBottom, yTop, mats);

  // Authentic Boudhanath weathered red-ochre / terracotta terrace floor deck with whitewashed monsoon lime streaks
  const deckGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: false });
  deckGeo.rotateX(-Math.PI * 0.5);
  const deckPos = deckGeo.getAttribute('position');
  const deckUv = deckGeo.getAttribute('uv');
  if (deckPos && deckUv) {
    for (let i = 0; i < deckPos.count; i++) {
      deckUv.setXY(
        i,
        deckPos.getX(i) / (outerR * 1.12) + 0.5,
        deckPos.getZ(i) / (outerR * 1.12) + 0.5,
      );
    }
    deckUv.needsUpdate = true;
  }
  deckGeo.computeVertexNormals();
  const deckCap = new THREE.Mesh(deckGeo, mats.mandalaTerraceFloorMat);
  deckCap.position.set(0, yTop - 0.022, 0);
  deckCap.receiveShadow = true;
  deckCap.userData.nonCollidable = true;
  group.add(deckCap);

  // Low whitewashed terrace parapet curbs along outer rim (slim 0.22m profile leaving wide walkway clearance!)
  const parapetH = 0.42;
  const parapetY = yTop + parapetH * 0.5;
  const wingSpan = outerR * 0.54 - stairHalfW - 0.15;
  if (wingSpan > 0.6) {
    for (const side of [-1, 1]) {
      for (const dir of [-1, 1]) {
        const segZ = new THREE.Mesh(
          new THREE.BoxGeometry(wingSpan, parapetH, 0.22),
          whiteMat,
        );
        segZ.position.set(side * (stairHalfW + wingSpan * 0.5 + 0.12), parapetY, dir * (outerR - 0.12));
        const copeZ = new THREE.Mesh(
          new THREE.BoxGeometry(wingSpan + 0.08, 0.08, 0.28),
          whiteMat,
        );
        copeZ.position.set(side * (stairHalfW + wingSpan * 0.5 + 0.12), yTop + parapetH + 0.04, dir * (outerR - 0.12));
        const newelZ = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, parapetH + 0.14, 0.28),
          whiteMat,
        );
        newelZ.position.set(side * (stairHalfW + 0.22), yTop + (parapetH + 0.14) * 0.5, dir * (outerR - 0.14));

        const segX = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, parapetH, wingSpan),
          whiteMat,
        );
        segX.position.set(dir * (outerR - 0.12), parapetY, side * (stairHalfW + wingSpan * 0.5 + 0.12));
        const copeX = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.08, wingSpan + 0.08),
          whiteMat,
        );
        copeX.position.set(dir * (outerR - 0.12), yTop + parapetH + 0.04, side * (stairHalfW + wingSpan * 0.5 + 0.12));
        const newelX = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, parapetH + 0.14, 0.28),
          whiteMat,
        );
        newelX.position.set(dir * (outerR - 0.14), yTop + (parapetH + 0.14) * 0.5, side * (stairHalfW + 0.22));

        group.add(segZ, copeZ, newelZ, segX, copeX, newelX);
      }
    }
  }

  // Pure whitewashed Votive Chaitya finials seated cleanly on diagonal Mandala corners
  const diag = outerR * 0.74 - 0.52;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const chaitya = buildDetailedVotiveChaitya(mats, 1.06, { allWhitewashed: true });
      chaitya.position.set(sx * diag, yTop, sz * diag);
      group.add(chaitya);
    }
  }
}

/**
 * Assembles the complete monumental 116m x 116m Boudhanath Stupa & Kora Plaza UNESCO precinct:
 * - Matching perimeter boundary fencing, South Kora Dwar entrance archway, Newari townhouses & Ajima Pagoda
 * - Three-tier climbable Mandala Plinth (Medhi) with 108 niche Dhyani Buddhas & 4 cardinal stairways
 * - Massive white hemisphere (Anda) with saffron Chhyon lotus wash & 108 spinning brass Kora prayer wheels
 * - Tall gilded Harmika with 1024x1024 Wisdom Eyes & Nepali "१", 13-step spire, Chhatra & 64 Lungta garlands
 * - Walkable Northern Tibetan Monastery (Gompa) with 108 butter lamps & singing bowl
 */
export function createBoudhanathComplex(textures: ProceduralTextureSet): LandmarkBuildResult {
  const c = BOUDHA_COMPLEX;
  const mats = getStupaPbrMaterials(textures);
  const group = new THREE.Group();
  group.name = 'BoudhanathStupaComplex';

  const plazaAndGompa = buildBoudhanathPlazaAndGompa(mats);
  const staticGroup = new THREE.Group();
  const dynamicGroup = new THREE.Group();
  staticGroup.add(plazaAndGompa.staticGroup);
  dynamicGroup.add(plazaAndGompa.dynamicGroup);

  const beaconLights: THREE.PointLight[] = [...plazaAndGompa.beaconLights];
  const animatedNodes: THREE.Object3D[] = [...plazaAndGompa.animatedNodes];
  const cameraOccluders: THREE.Object3D[] = [];

  // =========================================================================
  // 1. THREE-TIER CLIMBABLE MANDALA PLINTH (MEDHI) + 108 NICHE DHYANI BUDDHAS
  // =========================================================================
  addMandalaTierGeometry(
    staticGroup,
    c.tier1Radius,
    c.plazaY,
    c.tier1Y,
    mats,
    c.stairHalfW,
    0,
  );
  addMandalaTierGeometry(
    staticGroup,
    c.tier2Radius,
    c.tier1Y,
    c.tier2Y,
    mats,
    c.stairHalfW,
    0.76,
  );
  addMandalaTierGeometry(
    staticGroup,
    c.tier3Radius,
    c.tier2Y,
    c.tier3Y,
    mats,
    c.stairHalfW,
    1.32,
  );

  // 108 Recessed Stone Niche Dhyani Buddha Reliefs mounted around Tier 1 perimeter bays
  const nichePositions: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  const addNicheRow = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    y: number,
    rotY: number,
    count: number,
  ) => {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      nichePositions.push({
        x: x1 + (x2 - x1) * t,
        y,
        z: z1 + (z2 - z1) * t,
        rotY,
      });
    }
  };
  // 4 cardinal faces x 2 wings x 10 + 8 diagonal outer projections -> 108 Dhyani Buddha reliefs
  const ny = c.plazaY + 1.05;
  for (const dir of [-1, 1]) {
    const faceZ = dir * (c.tier1Radius + 0.04);
    const faceRotZ = dir > 0 ? 0 : Math.PI;
    addNicheRow(-11.4, faceZ, -3.1, faceZ, ny, faceRotZ, 7);
    addNicheRow(3.1, faceZ, 11.4, faceZ, ny, faceRotZ, 7);

    const faceX = dir * (c.tier1Radius + 0.04);
    const faceRotX = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    addNicheRow(faceX, -11.4, faceX, -3.1, ny, faceRotX, 7);
    addNicheRow(faceX, 3.1, faceX, 11.4, ny, faceRotX, 7);
  }
  // Remaining 52 niches around Tier 2 outer faces & diagonal corners
  const ny2 = c.tier1Y + 0.92;
  for (const dir of [-1, 1]) {
    const fz = dir * (c.tier2Radius + 0.04);
    const rZ = dir > 0 ? 0 : Math.PI;
    addNicheRow(-9.6, fz, -2.8, fz, ny2, rZ, 6);
    addNicheRow(2.8, fz, 9.6, fz, ny2, rZ, 7);

    const fx = dir * (c.tier2Radius + 0.04);
    const rX = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    addNicheRow(fx, -9.6, fx, -2.8, ny2, rX, 6);
    addNicheRow(fx, 2.8, fx, 9.6, ny2, rX, 7);
  }

  const dummy = new THREE.Object3D();
  const nicheGeos = createNicheDhyaniGeometries();
  const nicheFrameInst = new THREE.InstancedMesh(
    nicheGeos.frameGeo,
    mats.sandstoneCopingMat,
    nichePositions.length,
  );
  const nicheRecessInst = new THREE.InstancedMesh(
    nicheGeos.recessGeo,
    mats.tibetanVermilionWoodMat,
    nichePositions.length,
  );
  const nicheArchInst = new THREE.InstancedMesh(
    nicheGeos.archGeo,
    mats.harmikaGoldMat,
    nichePositions.length,
  );
  const nicheLotusInst = new THREE.InstancedMesh(
    nicheGeos.lotusPadGeo,
    mats.buddhaPedestalGrooveMat,
    nichePositions.length,
  );
  const nicheBuddhaInst = new THREE.InstancedMesh(
    nicheGeos.bodyGeo,
    mats.buddhaGoldMat,
    nichePositions.length,
  );
  const nicheHeadInst = new THREE.InstancedMesh(
    nicheGeos.headGeo,
    mats.buddhaGoldMat,
    nichePositions.length,
  );
  for (const inst of [
    nicheFrameInst,
    nicheRecessInst,
    nicheArchInst,
    nicheLotusInst,
    nicheBuddhaInst,
    nicheHeadInst,
  ]) {
    inst.userData.nonCollidable = true;
  }
  for (let i = 0; i < nichePositions.length; i++) {
    const n = nichePositions[i];
    const sn = Math.sin(n.rotY);
    const cs = Math.cos(n.rotY);
    dummy.position.set(n.x, n.y, n.z);
    dummy.rotation.set(0, n.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    nicheFrameInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(n.x + sn * 0.06, n.y - 0.02, n.z + cs * 0.06);
    dummy.updateMatrix();
    nicheRecessInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(n.x + sn * 0.05, n.y + 0.41, n.z + cs * 0.05);
    dummy.updateMatrix();
    nicheArchInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(n.x + sn * 0.09, n.y - 0.34, n.z + cs * 0.09);
    dummy.updateMatrix();
    nicheLotusInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(n.x + sn * 0.09, n.y - 0.21, n.z + cs * 0.09);
    dummy.updateMatrix();
    nicheBuddhaInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(n.x + sn * 0.10, n.y + 0.23, n.z + cs * 0.10);
    dummy.updateMatrix();
    nicheHeadInst.setMatrixAt(i, dummy.matrix);
  }
  for (const inst of [
    nicheFrameInst,
    nicheRecessInst,
    nicheArchInst,
    nicheLotusInst,
    nicheBuddhaInst,
    nicheHeadInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  }
  dynamicGroup.add(
    nicheFrameInst,
    nicheRecessInst,
    nicheArchInst,
    nicheLotusInst,
    nicheBuddhaInst,
    nicheHeadInst,
  );

  // =========================================================================
  // 2. FOUR CARDINAL CEREMONIAL STAIRWAYS + GUARDIAN SNOW LIONS
  // =========================================================================
  const buildCardinalStair = (yaw: number) => {
    const stair = new THREE.Group();
    stair.rotation.y = yaw;
    const stairW = c.stairHalfW * 2; // 4.1m wide open stair corridor

    const buildFlight = (
      zOuter: number,
      zInner: number,
      yLow: number,
      yHigh: number,
      steps: number,
      includeEndPost = false,
    ) => {
      const span = zOuter - zInner;
      const stepD = span / steps;
      const stepH = (yHigh - yLow) / steps;
      for (let i = 0; i < steps; i++) {
        const sy = yLow + (i + 0.5) * stepH - 0.04;
        const sz = zOuter - (i + 0.5) * stepD;
        const tread = new THREE.Mesh(
          new THREE.BoxGeometry(stairW, stepH + 0.08, stepD + 0.05),
          mats.graniteFlagstoneMat,
        );
        tread.position.set(0, sy, sz);
        tread.receiveShadow = true;
        tread.castShadow = true;
        tread.userData.nonCollidable = true;
        const nosing = new THREE.Mesh(
          new THREE.BoxGeometry(stairW + 0.02, 0.045, 0.075),
          mats.sandstoneCopingMat,
        );
        nosing.position.set(0, sy + stepH * 0.5 + 0.02, sz + stepD * 0.46);
        nosing.userData.nonCollidable = true;
        stair.add(tread, nosing);
      }
      // Smooth continuous stair ramp collider (100% floorTris with ny >= 0.72 + 0.44m flat top landing clearing upper tier wall)
      const hw = c.stairHalfW;
      const rise = yHigh - yLow;
      const topLandingZ = zInner + 0.44;
      const startZ = Math.max(zOuter + 0.02, topLandingZ + rise * 1.11);
      const rampPositions = new Float32Array([
        // Flat top landing into tier terrace (zInner - 0.10 .. topLandingZ)
        -hw, yHigh, zInner - 0.10,
        hw, yHigh, zInner - 0.10,
        hw, yHigh, topLandingZ,
        -hw, yHigh, topLandingZ,
        // Sloped ramp (topLandingZ .. startZ) with ny >= 0.72
        hw, yLow, startZ,
        -hw, yLow, startZ,
      ]);
      const rampGeo = new THREE.BufferGeometry();
      rampGeo.setAttribute('position', new THREE.BufferAttribute(rampPositions, 3));
      rampGeo.setIndex([0, 3, 2, 0, 2, 1, 3, 5, 4, 3, 4, 2]);
      rampGeo.computeVertexNormals();
      const rampCollider = new THREE.Mesh(
        rampGeo,
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      rampCollider.visible = false;
      rampCollider.userData.forceCollidable = true;
      rampCollider.userData.noMerge = true;
      stair.add(rampCollider);
      // Cheek walls tightly matching exact flight span (so Tier 1 & Tier 2 sideways landings stay wide open!)
      for (const side of [-1, 1]) {
        const cheekX = side * (c.stairHalfW + 0.30);
        const cheek = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, yHigh - yLow + 0.45, span),
          mats.whiteStuccoMat,
        );
        cheek.position.set(cheekX, (yLow + yHigh) * 0.5 + 0.12, (zOuter + zInner) * 0.5);
        cheek.castShadow = true;
        const cheekPlinth = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.20, span + 0.04),
          mats.graniteCurbMat,
        );
        cheekPlinth.position.set(cheekX, yLow + 0.10, (zOuter + zInner) * 0.5);
        cheekPlinth.userData.nonCollidable = true;
        const cheekCap = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.10, span + 0.04),
          mats.whiteStuccoMat,
        );
        cheekCap.position.set(cheekX, yHigh + 0.36, (zOuter + zInner) * 0.5);
        stair.add(cheek, cheekPlinth, cheekCap);

        if (includeEndPost) {
          const endPost = new THREE.Mesh(
            new THREE.BoxGeometry(0.58, (yHigh - yLow) * 0.45 + 0.48, 0.44),
            mats.whiteStuccoMat,
          );
          endPost.position.set(cheekX, yLow + ((yHigh - yLow) * 0.45 + 0.48) * 0.5, zOuter + 0.06);
          endPost.userData.nonCollidable = true;
          stair.add(endPost);
        }
      }
    };

    buildFlight(25.8, 22.0, c.plazaY, c.tier1Y, 10, true);
    buildFlight(20.46, 18.04, c.tier1Y, c.tier2Y, 9, false);
    buildFlight(17.10, 14.68, c.tier2Y, c.tier3Y, 9, false);

    // Sculpted Tibetan Guardian Snow Lions flanking the ground plaza stair portal
    for (const side of [-1, 1]) {
      const lion = buildSculptedTibetanSnowLion(mats, { scale: 0.78, compactPedestal: true });
      lion.position.set(side * (c.stairHalfW + 0.52), c.plazaY, 26.2);
      stair.add(lion);
    }

    staticGroup.add(stair);
  };
  buildCardinalStair(0); // South
  buildCardinalStair(Math.PI); // North
  buildCardinalStair(Math.PI * 0.5); // East
  buildCardinalStair(-Math.PI * 0.5); // West

  // =========================================================================
  // 3. CONTINUOUS CURVED WHITEWASHED KORA ENCLOSURE WALL & 108 SPINNING MANI WHEELS (r = 28.4m)
  // =========================================================================
  const koraPlacements = getBoudha108PrayerWheelPlacements();
  const koraWallGroup = new THREE.Group();
  koraWallGroup.name = 'BoudhaContinuousKoraWall';
  koraWallGroup.userData.noMerge = true;

  const arcHalf = Math.PI * 0.25 - 0.14;
  const wallPad = 0.016;
  const arcSegs = 36;
  const pilasterGeo = new THREE.BoxGeometry(0.22, 0.80, 0.50);
  const outerSlotFrameGeo = new THREE.BoxGeometry(1.75, 0.42, 0.07);
  const outerSlotCurtainGeo = new THREE.BoxGeometry(1.70, 0.14, 0.085);

  for (let b = 0; b < 4; b++) {
    const centerAng = Math.PI * 0.25 + b * Math.PI * 0.5;
    const a0 = centerAng - arcHalf - wallPad;
    const a1 = centerAng + arcHalf + wallPad;

    // 1) Granite foot curb around continuous Kora wall
    const curb = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(28.02, 29.08, 28.04, 29.06, c.plazaY, c.plazaY + 0.16, a0, a1, arcSegs, 2.5),
      mats.graniteCurbMat,
    );
    curb.receiveShadow = true;

    // 2) Continuous lower solid whitewashed dado wall
    const lowerDado = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(28.08, 29.00, 28.08, 29.00, c.plazaY + 0.16, c.plazaY + 0.72, a0, a1, arcSegs, 2.2),
      mats.whiteStuccoMat,
    );
    lowerDado.castShadow = true;
    lowerDado.receiveShadow = true;

    // 3) Continuous inner sill ledge below recessed Mani wheel bays
    const innerSill = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(28.04, 28.58, 28.04, 28.58, c.plazaY + 0.69, c.plazaY + 0.75, a0, a1, arcSegs, 2.0),
      mats.whiteStuccoMat,
    );
    innerSill.receiveShadow = true;

    // 4) Continuous solid rear whitewashed masonry wall (outer Kora street side clean masonry, zero boxes!)
    const rearSpine = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(28.56, 29.00, 28.56, 29.00, c.plazaY + 0.72, c.plazaY + 1.48, a0, a1, arcSegs, 2.2),
      mats.whiteStuccoMat,
    );
    rearSpine.castShadow = true;
    rearSpine.receiveShadow = true;

    // 5) Continuous recessed dark shadow slot wall behind the 27 spinning wheels
    const recessBack = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(28.51, 28.565, 28.51, 28.565, c.plazaY + 0.74, c.plazaY + 1.46, a0 + 0.008, a1 - 0.008, arcSegs, 1.5),
      mats.darkVelvetLinerMat,
    );

    // 6) Continuous draped saffron-gold pleated prayer curtain valance tucked cleanly along top bay lintel
    const curtainValance = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(28.09, 28.18, 28.07, 28.20, c.plazaY + 1.32, c.plazaY + 1.49, a0 + 0.01, a1 - 0.01, arcSegs, 1.4),
      mats.koraCurtainClothMat,
    );
    curtainValance.castShadow = true;

    // 7) Continuous overhanging whitewashed cornice eave + sloped gable ridge coping crown
    const copingEave = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(27.99, 29.09, 28.02, 29.06, c.plazaY + 1.47, c.plazaY + 1.64, a0 - 0.004, a1 + 0.004, arcSegs, 2.2),
      mats.whiteStuccoMat,
    );
    copingEave.castShadow = true;
    copingEave.receiveShadow = true;

    const copingRidge = new THREE.Mesh(
      createCurvedRingTrapezoidGeo(28.08, 29.00, 28.34, 28.74, c.plazaY + 1.64, c.plazaY + 1.81, a0 - 0.002, a1 + 0.002, arcSegs, 2.2),
      mats.whiteStuccoMat,
    );
    copingRidge.castShadow = true;
    copingRidge.receiveShadow = true;

    koraWallGroup.add(curb, lowerDado, innerSill, rearSpine, recessBack, curtainValance, copingEave, copingRidge);

    // 8) 10 Whitewashed dividing pilasters per quadrant + 9 outer street recessed red/gold slot reliefs + 10 mini Chaitya finials!
    const baySegments = 9; // 27 wheels / 3 wheels per bay = 9 window bays
    for (let k = 0; k <= baySegments; k++) {
      const pAng = THREE.MathUtils.lerp(centerAng - arcHalf, centerAng + arcHalf, k / baySegments);
      const cx = Math.cos(pAng);
      const sz = Math.sin(pAng);

      const pilaster = new THREE.Mesh(pilasterGeo, mats.whiteStuccoMat);
      pilaster.position.set(cx * 28.33, c.plazaY + 1.11, sz * 28.33);
      pilaster.rotation.y = -pAng + Math.PI * 0.5;
      pilaster.castShadow = true;
      pilaster.receiveShadow = true;
      koraWallGroup.add(pilaster);

      // Sculpted pure whitewashed mini Chaitya finial perched solidly atop the sloped whitewashed ridge
      const ridgeChaitya = buildDetailedVotiveChaitya(mats, 0.36, { allWhitewashed: true });
      ridgeChaitya.position.set(cx * 28.54, c.plazaY + 1.80, sz * 28.54);
      ridgeChaitya.rotation.y = -pAng + Math.PI * 0.5;
      ridgeChaitya.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.nonCollidable = true;
        }
      });
      koraWallGroup.add(ridgeChaitya);

      // Outer street-facing horizontal recessed dark window slots & golden curtain strips matching real Kora facade
      if (k < baySegments) {
        const midAng = THREE.MathUtils.lerp(centerAng - arcHalf, centerAng + arcHalf, (k + 0.5) / baySegments);
        const mx = Math.cos(midAng);
        const mz = Math.sin(midAng);
        const slotFrame = new THREE.Mesh(outerSlotFrameGeo, mats.darkVelvetLinerMat);
        slotFrame.position.set(mx * 29.01, c.plazaY + 1.06, mz * 29.01);
        slotFrame.rotation.y = -midAng + Math.PI * 0.5;
        slotFrame.userData.nonCollidable = true;

        const slotCurtain = new THREE.Mesh(outerSlotCurtainGeo, mats.koraCurtainClothMat);
        slotCurtain.position.set(mx * 29.02, c.plazaY + 1.24, mz * 29.02);
        slotCurtain.rotation.y = -midAng + Math.PI * 0.5;
        slotCurtain.userData.nonCollidable = true;

        koraWallGroup.add(slotFrame, slotCurtain);
      }
    }
  }
  mergeStaticMeshesByMaterial(koraWallGroup, { minBucketSize: 2, preserveCustomShaderMaterials: true });
  staticGroup.add(koraWallGroup);

  const koraBrassInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.44, 16),
    mats.engravedManiBrassMat,
    koraPlacements.length,
  );
  const koraTopCapGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, -0.055),
        new THREE.Vector2(0.195, -0.055),
        new THREE.Vector2(0.205, -0.03),
        new THREE.Vector2(0.135, 0.005),
        new THREE.Vector2(0.068, 0.035),
        new THREE.Vector2(0.085, 0.052),
        new THREE.Vector2(0.025, 0.082),
        new THREE.Vector2(0.002, 0.095),
      ],
      14,
    ),
    14,
  );
  const koraTopCapInst = new THREE.InstancedMesh(
    koraTopCapGeo,
    mats.gildedCopperMat,
    koraPlacements.length,
  );
  const koraBotCapInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.14, 0.08, 0.09, 12),
    mats.agedBronzeMat,
    koraPlacements.length,
  );
  koraBrassInst.userData.noMerge = true;
  koraTopCapInst.userData.noMerge = true;
  koraBotCapInst.userData.noMerge = true;

  const koraWheelStates = koraPlacements.map((p, idx) => ({
    ...p,
    angle: idx * 0.35,
    velocity: 0.22,
  }));

  for (let i = 0; i < koraPlacements.length; i++) {
    const w = koraPlacements[i];
    const lenR = Math.hypot(w.localX, w.localZ) || 1;
    const ux = w.localX / lenR;
    const uz = w.localZ / lenR;

    dummy.position.set(w.localX - ux * 0.08, w.localY, w.localZ - uz * 0.08);
    dummy.rotation.set(0, w.yaw + koraWheelStates[i].angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    koraBrassInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(w.localX - ux * 0.08, w.localY + 0.26, w.localZ - uz * 0.08);
    dummy.updateMatrix();
    koraTopCapInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(w.localX - ux * 0.08, w.localY - 0.26, w.localZ - uz * 0.08);
    dummy.updateMatrix();
    koraBotCapInst.setMatrixAt(i, dummy.matrix);
  }
  koraBrassInst.instanceMatrix.needsUpdate = true;
  koraTopCapInst.instanceMatrix.needsUpdate = true;
  koraBotCapInst.instanceMatrix.needsUpdate = true;
  koraBrassInst.computeBoundingSphere();
  koraTopCapInst.computeBoundingSphere();
  koraBotCapInst.computeBoundingSphere();
  dynamicGroup.add(koraBrassInst, koraTopCapInst, koraBotCapInst);

  // Cascading wave spin across neighboring Kora wheels when interacted with
  let waveCenterIdx = -1;
  let waveUntil = -10;
  const triggerBoudhaKoraWave = (startIdx = 0) => {
    waveCenterIdx = startIdx;
    waveUntil = performance.now() / 1000 + 4.8;
    for (let offset = -5; offset <= 5; offset++) {
      const idx = (startIdx + offset + koraWheelStates.length) % koraWheelStates.length;
      const distFactor = Math.max(0.35, 1.0 - Math.abs(offset) * 0.12);
      koraWheelStates[idx].velocity = Math.max(koraWheelStates[idx].velocity, 16.5 * distFactor);
    }
  };

  const koraAnimNode = new THREE.Object3D();
  koraAnimNode.userData.noMerge = true;
  koraAnimNode.userData.onEnvironmentUpdate = (env: { dt?: number }) => {
    const dt = Math.min(0.05, env.dt ?? 0.016);
    const nowSec = performance.now() / 1000;
    let dirty = false;
    for (let i = 0; i < koraWheelStates.length; i++) {
      const st = koraWheelStates[i];
      if (st.velocity > 0.24 || nowSec < waveUntil) {
        dirty = true;
      }
      st.angle += st.velocity * dt;
      st.velocity = Math.max(0.22, st.velocity - dt * 2.8);
      if (dirty || i % 2 === 0) {
        const lenR = Math.hypot(st.localX, st.localZ) || 1;
        const ux = st.localX / lenR;
        const uz = st.localZ / lenR;
        dummy.position.set(st.localX - ux * 0.08, st.localY, st.localZ - uz * 0.08);
        dummy.rotation.set(0, st.yaw + st.angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        koraBrassInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.localX - ux * 0.08, st.localY + 0.26, st.localZ - uz * 0.08);
        dummy.updateMatrix();
        koraTopCapInst.setMatrixAt(i, dummy.matrix);
      }
    }
    if (dirty || waveCenterIdx >= 0) {
      koraBrassInst.instanceMatrix.needsUpdate = true;
      koraTopCapInst.instanceMatrix.needsUpdate = true;
    }
  };
  dynamicGroup.add(koraAnimNode);
  animatedNodes.push(koraAnimNode);

  // =========================================================================
  // 4. MONUMENTAL WHITE ANDA DOME (CHHYON), HARMIKA (WISDOM EYES), 13-STEP SPIRE & BUNDLED LUNGTA CANOPY
  // =========================================================================
  buildBoudhanathAndaDome(staticGroup, mats);
  buildBoudhanathHarmika(staticGroup, mats);
  buildBoudhanathBhumiSpire(staticGroup, mats);
  buildBoudhanathChhatraAndGajur(staticGroup, mats);

  // 48 Tightly Bundled Radial Lungta Prayer-Flag Strands (3 clustered cables per mast -> 16 Heritage Masts)
  const mastCount = 16;
  const strandsPerMast = 3;
  const spireAnchorY = 32.82;
  const mastOffsets: Array<{ x: number; z: number; y: number; angle: number }> = [];
  for (let m = 0; m < mastCount; m++) {
    // Offset by half-step (11.25 deg) so ZERO masts sit on cardinal stairways (0, 90, 180, 270 deg)
    const mastAngle = ((m + 0.5) / mastCount) * Math.PI * 2;
    const mx = Math.cos(mastAngle) * 30.8;
    const mz = Math.sin(mastAngle) * 30.8;
    const my = 5.65;
    mastOffsets.push({ x: mx, z: mz, y: my, angle: mastAngle });
    buildBoudhanathPerimeterMast(staticGroup, mats, mx, mz, c.plazaY, my);
  }

  let cableIdx = 0;
  for (let m = 0; m < mastCount; m++) {
    const mast = mastOffsets[m];
    const perpX = -Math.sin(mast.angle);
    const perpZ = Math.cos(mast.angle);
    for (let k = 0; k < strandsPerMast; k++) {
      const spread = (k - 1) * 0.14;
      const topAngle = mast.angle + (k - 1) * 0.045;
      const start = new THREE.Vector3(Math.cos(topAngle) * 1.07, spireAnchorY + (k === 1 ? 0.04 : 0), Math.sin(topAngle) * 1.07);
      const end = new THREE.Vector3(mast.x + perpX * spread, mast.y - 0.32 - k * 0.08, mast.z + perpZ * spread);

      const garland = createWavingPrayerFlagGarland(start, end, {
        flagCount: 24,
        flagWidth: 0.54,
        flagHeight: 0.66,
        sag: 1.72 + k * 0.22,
        ropeRadius: 0.022,
        colorOffset: cableIdx,
        includePoles: false,
      });
      garland.group.userData.noMerge = true;
      dynamicGroup.add(garland.group);
      cableIdx++;
    }
  }

  // Merge static masonry, roofs, houses, and dome cleanly by material
  mergeStaticMeshesByMaterial(staticGroup, {
    minBucketSize: 2,
    preserveCustomShaderMaterials: true,
    cameraOccludersOut: cameraOccluders,
  });

  group.add(staticGroup, dynamicGroup);

  // Balanced Night & Dusk Architectural Floodlight Ring illuminating Harmika, 13-Step Spire, Chhatra & Anda Crown
  const harmikaFloodPositions: Array<[number, number, number, number, number]> = [
    [0, 22.8, 8.6, 58, 1.75],
    [0, 22.8, -8.6, 58, 1.75],
    [8.6, 22.8, 0, 58, 1.75],
    [-8.6, 22.8, 0, 58, 1.75],
    [0, 32.0, 5.6, 48, 1.65],
    [0, 32.0, -5.6, 48, 1.65],
  ];
  for (const [fx, fy, fz, dist, scale] of harmikaFloodPositions) {
    const flood = new THREE.PointLight(0xffd27a, scale, dist, 1.25);
    flood.position.set(fx, fy, fz);
    flood.userData.intensityScale = scale;
    beaconLights.push(flood);
    group.add(flood);
  }

  // Invisible Layer-1 landmark click bounding volume
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(116.0, 38.5, 116.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 19.25, 0);
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  hitMesh.userData.nonCollidable = true;
  group.add(hitMesh);

  // Expose interactive state & callbacks cleanly to WorldEngine
  group.userData.templeBells = plazaAndGompa.templeBells;
  group.userData.prayerWheelSpinners = plazaAndGompa.prayerWheelSpinners;
  group.userData.boudhaKoraBrassInst = koraBrassInst;
  group.userData.triggerBoudhaKoraWave = triggerBoudhaKoraWave;
  group.userData.gompaBowlHitTarget = plazaAndGompa.gompaBowlHitTarget;
  group.userData.ajimaHitTarget = plazaAndGompa.ajimaHitTarget;
  group.userData.triggerGompaBlessing = plazaAndGompa.triggerGompaBlessing;
  group.userData.triggerAjimaOffering = plazaAndGompa.triggerAjimaOffering;
  group.userData.boudhaHighlights = BOUDHA_HIGHLIGHTS;

  return {
    group,
    hitMesh,
    beaconLights,
    animatedNodes,
    cameraOccluders,
  };
}
