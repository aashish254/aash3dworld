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
  const nw = stairHalfW + (stairNotchDepth > 0 ? 0.43 : 0.06);

  const buildMandalaShape = (edgeInset: number, includeNotch: boolean): THREE.Shape => {
    const rO = outerR - edgeInset;
    const aI = a - edgeInset;
    const bI = b - edgeInset;
    const cI = c - edgeInset;
    const nwI = nw + edgeInset;
    const ndI = stairNotchDepth + 0.01;
    const s = new THREE.Shape();
    s.moveTo(rO, -aI);
    if (includeNotch && stairNotchDepth > 0) {
      s.lineTo(rO, -nwI);
      s.lineTo(rO - ndI, -nwI);
      s.lineTo(rO - ndI, nwI);
      s.lineTo(rO, nwI);
    }
    s.lineTo(rO, aI);
    s.lineTo(cI, aI);
    s.lineTo(cI, bI);
    s.lineTo(bI, bI);
    s.lineTo(bI, cI);
    s.lineTo(aI, cI);
    s.lineTo(aI, rO);
    if (includeNotch && stairNotchDepth > 0) {
      s.lineTo(nwI, rO);
      s.lineTo(nwI, rO - ndI);
      s.lineTo(-nwI, rO - ndI);
      s.lineTo(-nwI, rO);
    }
    s.lineTo(-aI, rO);
    s.lineTo(-aI, cI);
    s.lineTo(-bI, cI);
    s.lineTo(-bI, bI);
    s.lineTo(-cI, bI);
    s.lineTo(-cI, aI);
    s.lineTo(-rO, aI);
    if (includeNotch && stairNotchDepth > 0) {
      s.lineTo(-rO, nwI);
      s.lineTo(-rO + ndI, nwI);
      s.lineTo(-rO + ndI, -nwI);
      s.lineTo(-rO, -nwI);
    }
    s.lineTo(-rO, -aI);
    s.lineTo(-cI, -aI);
    s.lineTo(-cI, -bI);
    s.lineTo(-bI, -bI);
    s.lineTo(-bI, -cI);
    s.lineTo(-aI, -cI);
    s.lineTo(-aI, -rO);
    if (includeNotch && stairNotchDepth > 0) {
      s.lineTo(-nwI, -rO);
      s.lineTo(-nwI, -rO + ndI);
      s.lineTo(nwI, -rO + ndI);
      s.lineTo(nwI, -rO);
    }
    s.lineTo(aI, -rO);
    s.lineTo(aI, -cI);
    s.lineTo(bI, -cI);
    s.lineTo(bI, -bI);
    s.lineTo(cI, -bI);
    s.lineTo(cI, -aI);
    s.closePath();
    return s;
  };

  // Authentic 3-projection indented Mandala plinth polygon (with cardinal stair alcove notches on upper tiers for open walkway spacing)
  const shape = buildMandalaShape(0, true);

  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: height - 0.004, bevelEnabled: false });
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

  // Inset terracotta stone-paver deck so edges tuck cleanly beneath parapet plinths with zero red rim bleed
  const deckShape = buildMandalaShape(0.06, true);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.010, bevelEnabled: false });
  deckGeo.rotateX(-Math.PI * 0.5);
  const deckPos = deckGeo.getAttribute('position');
  const deckUv = deckGeo.getAttribute('uv');
  if (deckPos && deckUv) {
    for (let i = 0; i < deckPos.count; i++) {
      deckUv.setXY(i, deckPos.getX(i) / 1.8, deckPos.getZ(i) / 1.8);
    }
    deckUv.needsUpdate = true;
  }
  deckGeo.computeVertexNormals();
  const deckCap = new THREE.Mesh(deckGeo, mats.mandalaTerraceFloorMat);
  deckCap.position.set(0, yTop - 0.008, 0);
  deckCap.receiveShadow = true;
  deckCap.userData.nonCollidable = true;
  group.add(deckCap);

  // Shared detailed architectural sub-geometries for Mandala parapets, 8-spoke Dharmachakras & Kalasha newels
  const kalashaGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.092, 0.0),
        new THREE.Vector2(0.088, 0.028),
        new THREE.Vector2(0.048, 0.046),
        new THREE.Vector2(0.098, 0.088),
        new THREE.Vector2(0.094, 0.132),
        new THREE.Vector2(0.042, 0.172),
        new THREE.Vector2(0.056, 0.194),
        new THREE.Vector2(0.022, 0.238),
        new THREE.Vector2(0.002, 0.275),
      ],
      16,
    ),
    16,
  );
  const lotusPadGeo = new THREE.CylinderGeometry(0.082, 0.102, 0.024, 16);
  const medallionRingGeo = new THREE.TorusGeometry(0.116, 0.016, 8, 22);
  const medallionInnerRingGeo = new THREE.TorusGeometry(0.068, 0.008, 6, 18);
  const medallionDiscGeo = new THREE.CylinderGeometry(0.108, 0.108, 0.012, 20);
  medallionDiscGeo.rotateX(Math.PI * 0.5);
  const medallionSpokeGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.198, 6);
  const medallionHubGeo = new THREE.CylinderGeometry(0.030, 0.034, 0.018, 12);
  medallionHubGeo.rotateX(Math.PI * 0.5);
  const medallionGemGeo = new THREE.SphereGeometry(0.018, 10, 8);

  const addDharmachakraToWall = (
    parent: THREE.Object3D,
    wallHalfThick: number,
    y: number,
    z: number,
    sides: ReadonlyArray<-1 | 1> = [-1, 1],
    scale = 1.0,
  ) => {
    for (const side of sides) {
      const med = new THREE.Group();
      med.position.set(side * wallHalfThick, y, z);
      med.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      med.scale.setScalar(scale);

      const disc = new THREE.Mesh(medallionDiscGeo, mats.crimsonBrocadeMat);
      disc.position.z = 0.006;
      disc.userData.nonCollidable = true;

      const outerRing = new THREE.Mesh(medallionRingGeo, mats.agedBronzeMat);
      outerRing.position.z = 0.014;
      outerRing.userData.nonCollidable = true;

      const innerRing = new THREE.Mesh(medallionInnerRingGeo, mats.buddhaGoldMat);
      innerRing.position.z = 0.016;
      innerRing.userData.nonCollidable = true;

      med.add(disc, outerRing, innerRing);
      for (let sIdx = 0; sIdx < 4; sIdx++) {
        const spoke = new THREE.Mesh(medallionSpokeGeo, mats.buddhaGoldMat);
        spoke.position.z = 0.014;
        spoke.rotation.z = (sIdx * Math.PI) / 4;
        spoke.userData.nonCollidable = true;
        med.add(spoke);
      }

      const hub = new THREE.Mesh(medallionHubGeo, mats.buddhaGoldMat);
      hub.position.z = 0.018;
      hub.userData.nonCollidable = true;

      const gem = new THREE.Mesh(medallionGemGeo, mats.turquoiseCabochonMat);
      gem.scale.set(1, 1, 0.55);
      gem.position.z = 0.026;
      gem.userData.nonCollidable = true;

      med.add(hub, gem);
      parent.add(med);
    }
  };

  const createChamferedCopingBox = (length: number, width: number, height: number) => {
    const hw = width * 0.5;
    const eavesH = height * 0.56;
    const prof = new THREE.Shape();
    prof.moveTo(-hw, 0);
    prof.lineTo(hw, 0);
    prof.lineTo(hw, eavesH);
    prof.lineTo(hw * 0.42, height);
    prof.lineTo(-hw * 0.42, height);
    prof.lineTo(-hw, eavesH);
    prof.closePath();
    const g = new THREE.ExtrudeGeometry(prof, { depth: length, bevelEnabled: false });
    g.translate(0, 0, -length * 0.5);
    const pos = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    if (pos && uv) {
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + pos.getZ(i)) / 1.4, pos.getY(i) / 0.2);
      }
      uv.needsUpdate = true;
    }
    g.computeVertexNormals();
    return g;
  };

  const addParapetWallRun = (x0: number, z0: number, x1: number, z1: number, includeMedallions = true) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.36) return;
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const angY = Math.atan2(dx, dz);

    // Trim strictly clear of both end newel piers (pBase half 0.152, pShaft half 0.128) + 2mm reveal
    const lenPlinth = len - 0.308;
    const lenBody = len - 0.260;

    const runGroup = new THREE.Group();
    runGroup.position.set(mx, yTop, mz);
    runGroup.rotation.y = angY;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.090, lenPlinth), mats.graniteCurbMat);
    plinth.position.y = 0.045;
    plinth.receiveShadow = true;

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.294, lenBody), whiteMat);
    core.position.y = 0.239;
    core.castShadow = true;
    core.receiveShadow = true;

    const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.232, 0.052, lenBody), mats.dachiBrickMat);
    frieze.position.y = 0.414;
    frieze.userData.nonCollidable = true;

    const coping = new THREE.Mesh(createChamferedCopingBox(lenBody, 0.285, 0.072), mats.sandstoneCopingMat);
    coping.position.y = 0.442;
    coping.castShadow = true;
    coping.receiveShadow = true;
    coping.userData.nonCollidable = true;

    runGroup.add(plinth, core, frieze, coping);

    if (includeMedallions && lenBody >= 1.20) {
      const count = lenBody >= 3.6 ? 2 : 1;
      for (let m = 0; m < count; m++) {
        const tz = count === 1 ? 0 : (m === 0 ? -lenBody * 0.26 : lenBody * 0.26);
        addDharmachakraToWall(runGroup, 0.105, 0.24, tz, [-1, 1], 1.0);
      }
    }
    group.add(runGroup);
  };

  const addParapetNewelPier = (px: number, pz: number, withKalasha: boolean) => {
    const pier = new THREE.Group();
    pier.position.set(px, yTop, pz);

    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.304, 0.104, 0.304), mats.graniteCurbMat);
    pBase.position.y = 0.052;
    pBase.receiveShadow = true;

    // Shaft rises flush past parapet coping (0.514) so pNeck & pCap sit strictly above all joining wall layers
    const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.256, 0.410, 0.256), whiteMat);
    pShaft.position.y = 0.311;
    pShaft.castShadow = true;
    pShaft.receiveShadow = true;

    const pNeck = new THREE.Mesh(new THREE.BoxGeometry(0.284, 0.048, 0.284), mats.dachiBrickMat);
    pNeck.position.y = 0.542;
    pNeck.userData.nonCollidable = true;

    const pCap = new THREE.Mesh(createChamferedCopingBox(0.33, 0.33, 0.072), mats.sandstoneCopingMat);
    pCap.position.y = 0.568;
    pCap.castShadow = true;
    pCap.userData.nonCollidable = true;

    pier.add(pBase, pShaft, pNeck, pCap);
    if (withKalasha) {
      const pad = new THREE.Mesh(lotusPadGeo, mats.agedBronzeMat);
      pad.position.y = 0.652;
      pad.userData.nonCollidable = true;

      const fin = new THREE.Mesh(kalashaGeo, mats.buddhaGoldMat);
      fin.position.y = 0.664;
      fin.userData.nonCollidable = true;
      pier.add(pad, fin);
    }
    group.add(pier);
  };

  // Continuous layered stepped Mandala parapets along ALL 12 perimeter facets per quadrant
  const inset = 0.14;
  const nwIn = nw + 0.14;
  const cheekMatchX = stairHalfW + 0.17;
  const quadPts: Array<[number, number, boolean]> = [
    [nwIn, outerR - inset, true],
    [a - inset, outerR - inset, true],
    [a - inset, c - inset, false],
    [b - inset, c - inset, false],
    [b - inset, b - inset, false],
    [c - inset, b - inset, false],
    [c - inset, a - inset, false],
    [outerR - inset, a - inset, true],
    [outerR - inset, nwIn, true],
  ];

  for (let q = 0; q < 4; q++) {
    const qYaw = q * Math.PI * 0.5;
    const rotXZ = (px: number, pz: number): [number, number] => {
      const cs = Math.cos(qYaw);
      const sn = Math.sin(qYaw);
      return [px * cs + pz * sn, -px * sn + pz * cs];
    };

    for (let k = 0; k < quadPts.length - 1; k++) {
      const [x0, z0] = rotXZ(quadPts[k][0], quadPts[k][1]);
      const [x1, z1] = rotXZ(quadPts[k + 1][0], quadPts[k + 1][1]);
      addParapetWallRun(x0, z0, x1, z1, true);
    }
    for (const [vx, vz, withKalasha] of quadPts) {
      const [rx, rz] = rotXZ(vx, vz);
      addParapetNewelPier(rx, rz, withKalasha);
    }

    // Recessed stairwell side balustrade on upper tiers + dedicated head newel aligned to sloped stair cheek wall
    if (stairNotchDepth > 0) {
      const notchEndZ = outerR - stairNotchDepth + 0.42;
      for (const side of [-1, 1]) {
        const sx = side * nwIn;
        const [rx0, rz0] = rotXZ(sx, outerR - inset);
        const [rx1, rz1] = rotXZ(sx, notchEndZ);
        addParapetWallRun(rx0, rz0, rx1, rz1, false);
        addParapetNewelPier(rx1, rz1, false);

        const [cx1, cz1] = rotXZ(side * cheekMatchX, notchEndZ);
        addParapetWallRun(rx1, rz1, cx1, cz1, false);
        addParapetNewelPier(cx1, cz1, true);
      }
    }

    // Carved Basalt Hiti Water-Spout Gargoyle projecting subtly at diagonal cornice corners
    const [gx, gz] = rotXZ(b + 0.08, c + 0.08);
    const spout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.42), mats.carvedBasaltMat);
    spout.position.set(gx, yTop - 0.11, gz);
    spout.rotation.y = qYaw + Math.PI * 0.25;
    spout.userData.nonCollidable = true;
    group.add(spout);
  }

  // Dressed Granite Cardinal Landing Inlay Runners framing the stair head on each terrace
  for (let dir = 0; dir < 4; dir++) {
    const yaw = dir * Math.PI * 0.5;
    const runnerGroup = new THREE.Group();
    runnerGroup.rotation.y = yaw;
    const runLen = stairNotchDepth > 0 ? 1.05 : 1.55;
    const runZ = outerR - stairNotchDepth - runLen * 0.5 - 0.04;
    const centerPad = new THREE.Mesh(
      new THREE.BoxGeometry(stairHalfW * 2 - 0.18, 0.012, runLen),
      mats.graniteFlagstoneMat,
    );
    centerPad.position.set(0, yTop + 0.002, runZ);
    centerPad.receiveShadow = true;
    centerPad.userData.nonCollidable = true;
    runnerGroup.add(centerPad);

    for (const sx of [-1, 1]) {
      const edgeTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.016, runLen + 0.04),
        mats.sandstoneCopingMat,
      );
      edgeTrim.position.set(sx * (stairHalfW - 0.06), yTop + 0.003, runZ);
      edgeTrim.userData.nonCollidable = true;
      runnerGroup.add(edgeTrim);
    }
    group.add(runnerGroup);
  }

  // Pure whitewashed Votive Chaitya finials seated cleanly on diagonal Mandala corners
  const diag = outerR * 0.74 - 0.56;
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
    1.34,
  );
  addMandalaTierGeometry(
    staticGroup,
    c.tier3Radius,
    c.tier2Y,
    c.tier3Y,
    mats,
    c.stairHalfW,
    1.72,
  );

  // =========================================================================
  // 2. FOUR CARDINAL CEREMONIAL STAIRWAYS + GUARDIAN SNOW LIONS
  // =========================================================================
  const stairKalashaGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.115, 0.0),
        new THREE.Vector2(0.105, 0.035),
        new THREE.Vector2(0.056, 0.056),
        new THREE.Vector2(0.118, 0.112),
        new THREE.Vector2(0.112, 0.165),
        new THREE.Vector2(0.052, 0.215),
        new THREE.Vector2(0.072, 0.242),
        new THREE.Vector2(0.026, 0.295),
        new THREE.Vector2(0.002, 0.34),
      ],
      16,
    ),
    16,
  );
  const stairMedallionRingGeo = new THREE.TorusGeometry(0.128, 0.018, 8, 22);
  const stairMedallionInnerRingGeo = new THREE.TorusGeometry(0.074, 0.009, 6, 18);
  const stairMedallionDiscGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.012, 20);
  stairMedallionDiscGeo.rotateX(Math.PI * 0.5);
  const stairMedallionSpokeGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.220, 6);
  const stairMedallionHubGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.018, 12);
  stairMedallionHubGeo.rotateX(Math.PI * 0.5);
  const stairMedallionGemGeo = new THREE.SphereGeometry(0.020, 10, 8);
  const stairLotusPadGeo = new THREE.CylinderGeometry(0.095, 0.120, 0.028, 16);
  const stepCorbelGeo = new THREE.BoxGeometry(0.075, 0.036, 0.055);
  const riserRosetteRingGeo = new THREE.TorusGeometry(0.046, 0.008, 6, 16);
  const riserRosetteGemGeo = new THREE.SphereGeometry(0.016, 8, 6);

  const buildCardinalStair = (yaw: number) => {
    const stair = new THREE.Group();
    stair.rotation.y = yaw;
    const stairW = c.stairHalfW * 2; // 4.1m wide open stair corridor

    const createSlopedExtrusion = (
      ptsYZ: Array<[number, number]>,
      widthX: number,
      uvScale = 1.4,
    ): THREE.BufferGeometry => {
      const s = new THREE.Shape();
      s.moveTo(ptsYZ[0][0], ptsYZ[0][1]);
      for (let i = 1; i < ptsYZ.length; i++) {
        s.lineTo(ptsYZ[i][0], ptsYZ[i][1]);
      }
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: widthX, bevelEnabled: false });
      geo.translate(0, 0, -widthX * 0.5);
      // Pure right-handed rotation (+1 det): x_shape -> +z_world, y_shape -> +y_world, z_shape -> -x_world
      geo.rotateY(-Math.PI * 0.5);
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      if (pos && uv) {
        for (let i = 0; i < pos.count; i++) {
          uv.setXY(i, (pos.getZ(i) + pos.getX(i)) / uvScale, pos.getY(i) / uvScale);
        }
        uv.needsUpdate = true;
      }
      geo.computeVertexNormals();
      return geo;
    };

    const createBullnoseNosingGeo = (widthX: number): THREE.BufferGeometry => {
      // Sculpted sandstone bullnose lip in YZ (local X=z_world, local Y=y_world), top cleanly at 0.000
      const prof = new THREE.Shape();
      prof.moveTo(-0.068, -0.044);
      prof.lineTo(0.008, -0.044);
      prof.lineTo(0.022, -0.032);
      prof.quadraticCurveTo(0.028, -0.015, 0.020, 0.0);
      prof.lineTo(-0.068, 0.0);
      prof.closePath();
      const geo = new THREE.ExtrudeGeometry(prof, { depth: widthX, bevelEnabled: false });
      geo.translate(0, 0, -widthX * 0.5);
      geo.rotateY(-Math.PI * 0.5);
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      if (pos && uv) {
        for (let i = 0; i < pos.count; i++) {
          uv.setXY(i, pos.getX(i) / 1.4, (pos.getY(i) + pos.getZ(i)) / 0.35);
        }
        uv.needsUpdate = true;
      }
      geo.computeVertexNormals();
      return geo;
    };
    const sharedBullnoseGeo = createBullnoseNosingGeo(stairW + 0.012);

    const buildFlight = (
      zOuter: number,
      zInner: number,
      yLow: number,
      yHigh: number,
      steps: number,
      includeEndPost = false,
      topPierCenterZ: number,
    ) => {
      const span = zOuter - zInner;
      const stepD = span / steps;
      const stepH = (yHigh - yLow) / steps;
      const rise = yHigh - yLow;

      // Ceremonial broad curved first-step granite apron on plaza entrance flight
      if (includeEndPost) {
        const apronBase = new THREE.Mesh(
          new THREE.BoxGeometry(stairW + 0.92, 0.08, 0.42),
          mats.graniteFlagstoneMat,
        );
        apronBase.position.set(0, yLow + 0.03, zOuter + 0.18);
        apronBase.receiveShadow = true;
        apronBase.userData.nonCollidable = true;
        const apronTrim = new THREE.Mesh(
          new THREE.BoxGeometry(stairW + 0.98, 0.045, 0.12),
          mats.sandstoneCopingMat,
        );
        apronTrim.position.set(0, yLow + 0.055, zOuter + 0.36);
        apronTrim.userData.nonCollidable = true;
        stair.add(apronBase, apronTrim);
      }

      // Strictly disjoint multi-slab treads + dark basalt risers + curved sandstone bullnose nosings + step scroll brackets
      const runnerW = 0.28;
      const centerSlabW = stairW - runnerW * 2 - 0.008;
      const treadZLen = stepD - 0.060;
      const treadCenterZOffset = -0.070 - treadZLen * 0.5;
      const bullnoseH = 0.044;

      for (let i = 0; i < steps; i++) {
        const yStepTop = yLow + (i + 1) * stepH;
        const yStepBot = yLow + i * stepH;
        const zFront = zOuter - i * stepD;
        const riserH = stepH + 0.046;

        const riserBlock = new THREE.Mesh(
          new THREE.BoxGeometry(stairW - 0.008, riserH, stepD + 0.025),
          mats.carvedBasaltMat,
        );
        riserBlock.position.set(0, yStepTop - bullnoseH - riserH * 0.5, zFront - (stepD + 0.025) * 0.5);
        riserBlock.receiveShadow = true;
        riserBlock.castShadow = true;
        riserBlock.userData.nonCollidable = true;

        const centerTread = new THREE.Mesh(
          new THREE.BoxGeometry(centerSlabW, bullnoseH, treadZLen),
          mats.graniteFlagstoneMat,
        );
        centerTread.position.set(0, yStepTop - bullnoseH * 0.5, zFront + treadCenterZOffset);
        centerTread.receiveShadow = true;
        centerTread.castShadow = true;
        centerTread.userData.nonCollidable = true;

        for (const sx of [-1, 1]) {
          const borderRunner = new THREE.Mesh(
            new THREE.BoxGeometry(runnerW, bullnoseH, treadZLen),
            mats.sandstoneCopingMat,
          );
          borderRunner.position.set(
            sx * (centerSlabW * 0.5 + 0.004 + runnerW * 0.5),
            yStepTop - bullnoseH * 0.5,
            zFront + treadCenterZOffset,
          );
          borderRunner.receiveShadow = true;
          borderRunner.userData.nonCollidable = true;

          const corbel = new THREE.Mesh(stepCorbelGeo, mats.sandstoneCopingMat);
          corbel.position.set(sx * (stairW * 0.5 - 0.042), yStepTop - bullnoseH - 0.018, zFront - 0.006);
          corbel.userData.nonCollidable = true;

          stair.add(borderRunner, corbel);
        }

        const nosingFront = new THREE.Mesh(sharedBullnoseGeo, mats.sandstoneCopingMat);
        nosingFront.position.set(0, yStepTop, zFront);
        nosingFront.castShadow = true;
        nosingFront.receiveShadow = true;
        nosingFront.userData.nonCollidable = true;

        // Carved central bronze-and-turquoise Dharma rosette on top & bottom risers of each flight
        if (i === 0 || i === steps - 1) {
          const rY = (yStepBot + (yStepTop - bullnoseH)) * 0.5;
          for (const rx of [-0.95, 0, 0.95]) {
            const rRing = new THREE.Mesh(riserRosetteRingGeo, mats.agedBronzeMat);
            rRing.position.set(rx, rY, zFront + 0.004);
            rRing.userData.nonCollidable = true;
            const rGem = new THREE.Mesh(riserRosetteGemGeo, mats.buddhaGoldMat);
            rGem.scale.set(1, 1, 0.55);
            rGem.position.set(rx, rY, zFront + 0.006);
            rGem.userData.nonCollidable = true;
            stair.add(rRing, rGem);
          }
        }

        stair.add(riserBlock, centerTread, nosingFront);
      }

      // Smooth continuous stair ramp collider (100% floorTris with ny >= 0.72 and +0.44m top landing clearing notch wall for 0.40m capsule!)
      const hw = c.stairHalfW;
      const topLandingZ = zInner + 0.44;
      const startZ = Math.max(zOuter + 0.02, topLandingZ + rise * 1.11);
      const rampPositions = new Float32Array([
        -hw, yHigh, zInner - 0.14,
        hw, yHigh, zInner - 0.14,
        hw, yHigh, topLandingZ,
        -hw, yHigh, topLandingZ,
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

      // Sloped sculpted cheek balustrades cleanly terminated OUTSIDE bottom & top newel piers (zero clipping!)
      const cheekXRadius = includeEndPost ? c.stairHalfW + 0.19 : c.stairHalfW + 0.17;
      const botNewelW = includeEndPost ? 0.36 : 0.30;
      const botNewelZ = includeEndPost ? zOuter - 0.12 : zOuter - 0.16;
      const zBot = botNewelZ - botNewelW * 0.5 - 0.002;
      const zTop = topPierCenterZ + 0.130; // 2mm strictly down-stair of upper pier shaft (half 0.128)
      const evalSlopeY = (zVal: number) => {
        const t = THREE.MathUtils.clamp((zOuter - zVal) / span, 0, 1);
        return yLow + rise * t;
      };
      const yBotSlope = evalSlopeY(zBot);
      const yTopSlope = evalSlopeY(zTop);

      for (const side of [-1, 1]) {
        const cheekX = side * cheekXRadius;

        // 1) Solid sloped whitewashed stucco balustrade body (disjoint vertically from plinth top & frieze bottom)
        const wallGeo = createSlopedExtrusion(
          [
            [zBot, yLow + 0.002],
            [zTop, yLow + 0.002],
            [zTop, yTopSlope + 0.386],
            [zBot, yBotSlope + 0.386],
          ],
          0.24,
          1.8,
        );
        const cheekWall = new THREE.Mesh(wallGeo, mats.whiteStuccoMat);
        cheekWall.position.x = cheekX;
        cheekWall.castShadow = true;
        cheekWall.receiveShadow = true;

        // Narrow clean masonry reveal spandrel sealing notch gap on upper flights without touching upper moldings
        if (!includeEndPost) {
          const spandrelTopBot = Math.min(yHigh - 0.30, yBotSlope + 0.32);
          const spandrelTopEnd = Math.min(yHigh - 0.30, yTopSlope + 0.32);
          const spandrelGeo = createSlopedExtrusion(
            [
              [zBot, yLow + 0.002],
              [zTop, yLow + 0.002],
              [zTop, spandrelTopEnd],
              [zBot, spandrelTopBot],
            ],
            0.145,
            1.8,
          );
          const spandrel = new THREE.Mesh(spandrelGeo, mats.whiteStuccoMat);
          spandrel.position.x = side * (cheekXRadius + 0.185);
          spandrel.receiveShadow = true;
          stair.add(spandrel);
        }

        // 2) Sloped granite plinth stringer along step edges (strictly wider than cheekWall so zero coplanar faces)
        const plinthGeo = createSlopedExtrusion(
          [
            [zBot, yLow],
            [zTop, yLow],
            [zTop, yTopSlope + 0.090],
            [zBot, yBotSlope + 0.090],
          ],
          0.295,
          1.6,
        );
        const cheekPlinth = new THREE.Mesh(plinthGeo, mats.graniteCurbMat);
        cheekPlinth.position.x = cheekX;
        cheekPlinth.receiveShadow = true;
        cheekPlinth.userData.nonCollidable = true;

        // 3) Sloped Dachi brick-red terracotta stringcourse strip (0.388 .. 0.440, 2mm gaps!)
        const friezeGeo = createSlopedExtrusion(
          [
            [zBot, yBotSlope + 0.388],
            [zTop, yTopSlope + 0.388],
            [zTop, yTopSlope + 0.440],
            [zBot, yBotSlope + 0.440],
          ],
          0.264,
          1.5,
        );
        const cheekFrieze = new THREE.Mesh(friezeGeo, mats.dachiBrickMat);
        cheekFrieze.position.x = cheekX;
        cheekFrieze.userData.nonCollidable = true;

        // 4) Sloped beveled sandstone coping cap (0.442 .. 0.514, 2mm above frieze!)
        const copingGeo = createSlopedExtrusion(
          [
            [zBot, yBotSlope + 0.442],
            [zTop, yTopSlope + 0.442],
            [zTop, yTopSlope + 0.514],
            [zBot, yBotSlope + 0.514],
          ],
          0.315,
          1.5,
        );
        const cheekCoping = new THREE.Mesh(copingGeo, mats.sandstoneCopingMat);
        cheekCoping.position.x = cheekX;
        cheekCoping.castShadow = true;
        cheekCoping.receiveShadow = true;
        cheekCoping.userData.nonCollidable = true;

        stair.add(cheekWall, cheekPlinth, cheekFrieze, cheekCoping);

        // 5) Ornate 8-spoke Bronze & Gold Dharmachakra medallions with turquoise jewels on outer & inner stair cheek walls
        const medCount = includeEndPost ? 3 : 2;
        for (let m = 0; m < medCount; m++) {
          const mt = (m + 0.5) / medCount;
          const mz = THREE.MathUtils.lerp(zBot - 0.24, zTop + 0.24, mt);
          const my = evalSlopeY(mz) + 0.235;
          for (const faceDir of [-1, 1] as const) {
            const med = new THREE.Group();
            med.position.set(cheekX + faceDir * 0.120, my, mz);
            med.rotation.y = faceDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

            const disc = new THREE.Mesh(stairMedallionDiscGeo, mats.crimsonBrocadeMat);
            disc.position.z = 0.006;
            disc.userData.nonCollidable = true;

            const outerRing = new THREE.Mesh(stairMedallionRingGeo, mats.agedBronzeMat);
            outerRing.position.z = 0.015;
            outerRing.userData.nonCollidable = true;

            const innerRing = new THREE.Mesh(stairMedallionInnerRingGeo, mats.buddhaGoldMat);
            innerRing.position.z = 0.017;
            innerRing.userData.nonCollidable = true;

            med.add(disc, outerRing, innerRing);
            for (let sIdx = 0; sIdx < 4; sIdx++) {
              const spoke = new THREE.Mesh(stairMedallionSpokeGeo, mats.buddhaGoldMat);
              spoke.position.z = 0.015;
              spoke.rotation.z = (sIdx * Math.PI) / 4;
              spoke.userData.nonCollidable = true;
              med.add(spoke);
            }

            const hub = new THREE.Mesh(stairMedallionHubGeo, mats.buddhaGoldMat);
            hub.position.z = 0.019;
            hub.userData.nonCollidable = true;

            const gem = new THREE.Mesh(stairMedallionGemGeo, mats.turquoiseCabochonMat);
            gem.scale.set(1, 1, 0.55);
            gem.position.z = 0.027;
            gem.userData.nonCollidable = true;

            med.add(hub, gem);
            stair.add(med);
          }
        }

        // 6) Sculpted Gooseneck Curved Aged-Bronze Handrail bolted cleanly into coping flanges (ZERO Kalasha piercing!)
        const zRailStart = zBot - 0.16;
        const zRailEnd = zTop + 0.16;
        const railOffsetY = 0.23;
        const evalCopingTopY = (zVal: number) => evalSlopeY(zVal) + 0.514;

        if (zRailStart - zRailEnd > 0.45) {
          const curvePts: THREE.Vector3[] = [
            new THREE.Vector3(cheekX, evalCopingTopY(zRailStart) - 0.012, zRailStart),
            new THREE.Vector3(cheekX, evalCopingTopY(zRailStart - 0.02) + 0.15, zRailStart - 0.015),
            new THREE.Vector3(cheekX, evalCopingTopY(zRailStart - 0.13) + railOffsetY, zRailStart - 0.13),
            new THREE.Vector3(
              cheekX,
              evalCopingTopY((zRailStart + zRailEnd) * 0.5) + railOffsetY,
              (zRailStart + zRailEnd) * 0.5,
            ),
            new THREE.Vector3(cheekX, evalCopingTopY(zRailEnd + 0.13) + railOffsetY, zRailEnd + 0.13),
            new THREE.Vector3(cheekX, evalCopingTopY(zRailEnd + 0.02) + 0.15, zRailEnd + 0.015),
            new THREE.Vector3(cheekX, evalCopingTopY(zRailEnd) - 0.012, zRailEnd),
          ];
          const railCurve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.35);
          const railGeo = new THREE.TubeGeometry(railCurve, 34, 0.021, 10, false);
          const railMesh = new THREE.Mesh(railGeo, mats.agedBronzeMat);
          railMesh.castShadow = true;
          railMesh.userData.nonCollidable = true;
          stair.add(railMesh);

          // Cast-bronze coping anchor flanges at both handrail ends
          for (const az of [zRailStart, zRailEnd]) {
            const baseFlange = new THREE.Mesh(
              new THREE.CylinderGeometry(0.038, 0.048, 0.032, 12),
              mats.agedBronzeMat,
            );
            baseFlange.position.set(cheekX, evalCopingTopY(az) + 0.014, az);
            baseFlange.userData.nonCollidable = true;

            const goldCollar = new THREE.Mesh(
              new THREE.TorusGeometry(0.028, 0.008, 6, 14),
              mats.buddhaGoldMat,
            );
            goldCollar.rotation.x = Math.PI * 0.5;
            goldCollar.position.set(cheekX, evalCopingTopY(az) + 0.030, az);
            goldCollar.userData.nonCollidable = true;

            stair.add(baseFlange, goldCollar);
          }

          // Turned intermediate bronze balusters & golden cradle saddles
          const innerSpan = zRailStart - 0.18 - (zRailEnd + 0.18);
          const postCount = innerSpan >= 1.5 ? 3 : 2;
          for (let p = 0; p < postCount; p++) {
            const pt = p / (postCount - 1);
            const pz = THREE.MathUtils.lerp(zRailStart - 0.24, zRailEnd + 0.24, pt);
            const baseCopingY = evalCopingTopY(pz);

            const balFoot = new THREE.Mesh(
              new THREE.CylinderGeometry(0.030, 0.040, 0.026, 10),
              mats.agedBronzeMat,
            );
            balFoot.position.set(cheekX, baseCopingY + 0.012, pz);
            balFoot.userData.nonCollidable = true;

            const stanchion = new THREE.Mesh(
              new THREE.CylinderGeometry(0.017, 0.024, railOffsetY, 10),
              mats.agedBronzeMat,
            );
            stanchion.position.set(cheekX, baseCopingY + railOffsetY * 0.5, pz);
            stanchion.userData.nonCollidable = true;

            const collar = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.buddhaGoldMat);
            collar.position.set(cheekX, baseCopingY + railOffsetY, pz);
            collar.userData.nonCollidable = true;

            stair.add(balFoot, stanchion, collar);
          }
        }

        // 7) Sculpted Bottom Newel Pillar seated proudly ABOVE sloped coping & frieze (zero overlap!)
        const shaftLocalTop = yBotSlope - yLow + 0.520;
        const botNewelH = shaftLocalTop - 0.104;
        const nGroup = new THREE.Group();
        nGroup.position.set(cheekX, yLow, botNewelZ);

        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(botNewelW + 0.056, 0.104, botNewelW + 0.056),
          mats.graniteCurbMat,
        );
        foot.position.y = 0.052;
        foot.receiveShadow = true;

        const shaft = new THREE.Mesh(
          new THREE.BoxGeometry(botNewelW, botNewelH, botNewelW),
          mats.whiteStuccoMat,
        );
        shaft.position.y = 0.104 + botNewelH * 0.5;
        shaft.castShadow = true;
        shaft.receiveShadow = true;

        const band = new THREE.Mesh(
          new THREE.BoxGeometry(botNewelW + 0.032, 0.048, botNewelW + 0.032),
          mats.dachiBrickMat,
        );
        band.position.y = shaftLocalTop + 0.026;
        band.userData.nonCollidable = true;

        const abacus = new THREE.Mesh(
          new THREE.BoxGeometry(botNewelW + 0.078, 0.072, botNewelW + 0.078),
          mats.sandstoneCopingMat,
        );
        abacus.position.y = shaftLocalTop + 0.088;
        abacus.castShadow = true;
        abacus.userData.nonCollidable = true;

        const finPad = new THREE.Mesh(stairLotusPadGeo, mats.agedBronzeMat);
        finPad.scale.setScalar(includeEndPost ? 1.0 : 0.84);
        finPad.position.y = shaftLocalTop + 0.136;
        finPad.userData.nonCollidable = true;

        const fin = new THREE.Mesh(stairKalashaGeo, mats.buddhaGoldMat);
        fin.scale.setScalar(includeEndPost ? 1.0 : 0.84);
        fin.position.y = shaftLocalTop + 0.148;
        fin.userData.nonCollidable = true;

        nGroup.add(foot, shaft, band, abacus, finPad, fin);
        stair.add(nGroup);
      }
    };

    buildFlight(26.20, 23.00, c.plazaY, c.tier1Y, 10, true, c.tier1Radius - 0.14);
    buildFlight(20.66, 18.26, c.tier1Y, c.tier2Y, 9, false, c.tier2Radius - 1.34 + 0.42);
    buildFlight(17.14, 15.08, c.tier2Y, c.tier3Y, 9, false, c.tier3Radius - 1.72 + 0.42);

    // Sculpted Tibetan Guardian Snow Lions flanking the ground plaza stair portal
    for (const side of [-1, 1]) {
      const lion = buildSculptedTibetanSnowLion(mats, { scale: 0.78, compactPedestal: true });
      lion.position.set(side * (c.stairHalfW + 0.56), c.plazaY, 26.62);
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

  const dummy = new THREE.Object3D();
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
