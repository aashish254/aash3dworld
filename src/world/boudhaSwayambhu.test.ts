import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LANDMARKS } from '../data/portfolioData';
import { HERITAGE_GROUP_IDS } from '../data/achievementsData';
import {
  BOUDHA_COMPLEX,
  BOUDHA_INTERACTIVE_SPOTS,
  getBoudha108PrayerWheelPlacements,
  getBoudhaSeparationMetrics,
  getBoudhanathSurfaceY,
  isBoudhanathWalkable,
  isInsideBoudhaMandalaTier,
} from './boudhanathData';
import { StaticPhysicsWorld, sanitizeSceneGeometry } from './physicsBvh';
import {
  WORLD_RADIUS,
  clampToWalkable,
  computeContextualWorldAction,
  getFootstepSurfaceKind,
  getLandmarkApproachPoint,
  getSurfaceHeightAt,
  groundHeightAt,
  isWalkablePosition,
} from './worldLogic';
import { createBoudhanathComplex } from './boudhanathComplex';
import { createExplorerCharacter } from './proceduralModels';
import { ProceduralTextureSet } from './proceduralTextures';

function makeMockTextureSet(): ProceduralTextureSet {
  const dummyTex = new THREE.Texture();
  const janakiProxy = new Proxy({}, { get: () => dummyTex });
  return new Proxy(
    { janaki: janakiProxy },
    {
      get(target, prop) {
        if (prop === 'janaki') return target.janaki;
        return dummyTex;
      },
    },
  ) as unknown as ProceduralTextureSet;
}

test('Only Boudhanath Stupa & Kora Plaza exists among stupa landmarks, separated >= 170m, and former Monkey Temple terrain is restored to flat natural valley ground', () => {
  const boudha = LANDMARKS.find((l) => l.id === 'boudhanath-stupa')!;
  const swayambhu = LANDMARKS.find((l) => l.id === 'swayambhunath-stupa');
  assert.ok(boudha, 'Boudhanath Stupa & Kora Plaza must exist in LANDMARKS');
  assert.equal(swayambhu, undefined, 'Swayambhunath Monkey Hilltop Temple must be removed');
  assert.ok(HERITAGE_GROUP_IDS.includes('boudhanath-stupa'));
  assert.equal(HERITAGE_GROUP_IDS.includes('swayambhunath-stupa'), false);

  const bMetrics = getBoudhaSeparationMetrics(LANDMARKS);
  assert.ok(bMetrics.toLumbiniMeters >= 190, `Boudha->Lumbini ${bMetrics.toLumbiniMeters}m < 190m`);
  assert.ok(bMetrics.toPashupatiMeters >= 260, `Boudha->Pashupati ${bMetrics.toPashupatiMeters}m < 260m`);
  assert.ok(bMetrics.toJanakiMeters >= 260, `Boudha->Janaki ${bMetrics.toJanakiMeters}m < 260m`);
  assert.ok(Math.hypot(boudha.position.x, boudha.position.z) < WORLD_RADIUS - 65);

  const bApproach = getLandmarkApproachPoint(boudha);
  assert.equal(isWalkablePosition(bApproach.x, bApproach.z), true, 'Boudhanath South Gate approach walkable');

  // Verify open land outside Open Source Commons (262, 96) sits at natural low valley terrain (no 20m Swayambhunath hill, no spur road)
  for (const [tx, tz] of [
    [208, 128],
    [304, 120],
    [318, 134],
    [220, 108],
    [252, 136],
  ]) {
    const h = groundHeightAt(tx, tz);
    const s = getSurfaceHeightAt(tx, tz);
    assert.ok(h > -2.0 && h < 3.0, `Restored terrain height at (${tx}, ${tz}) should be gentle natural ground, got ${h}`);
    assert.ok(Math.abs(s - h) < 0.05, `Surface height at (${tx}, ${tz}) should match natural terrain, got s=${s}, h=${h}`);
    assert.equal(getFootstepSurfaceKind(tx, tz), 'grass', `Surface at (${tx}, ${tz}) restored to natural grass`);
    assert.equal(isWalkablePosition(tx, tz), true, `Restored valley terrain at (${tx}, ${tz}) freely walkable`);
  }
});

test('Boudhanath 3-tier climbable Mandala, 4 cardinal stairs, 108 Kora wheels, and walkable Gompa work accurately', () => {
  const cx = BOUDHA_COMPLEX.centerX;
  const cz = BOUDHA_COMPLEX.centerZ;

  // Perimeter fence blocks outside gates, while South/East/North gates allow passage
  assert.equal(isBoudhanathWalkable(cx, cz + BOUDHA_COMPLEX.halfSize), true, 'South Kora Dwar open');
  assert.equal(isBoudhanathWalkable(cx + BOUDHA_COMPLEX.halfSize, cz), true, 'East Kora Gate open');
  assert.equal(isBoudhanathWalkable(cx, cz - BOUDHA_COMPLEX.halfSize), true, 'North Gate open');
  assert.equal(isBoudhanathWalkable(cx + 22, cz + BOUDHA_COMPLEX.halfSize), false, 'South fence solid');
  assert.equal(isBoudhanathWalkable(cx - BOUDHA_COMPLEX.halfSize, cz + 14), false, 'West fence solid');

  // 3-step entrance ramp smoothly climbs groundY -> plazaY
  const yRampOuter = getBoudhanathSurfaceY(cx, cz + BOUDHA_COMPLEX.halfSize + 7.5)!;
  const yApronMid = getBoudhanathSurfaceY(cx, cz + BOUDHA_COMPLEX.halfSize + 3.5)!;
  assert.ok(yRampOuter >= BOUDHA_COMPLEX.groundY && yRampOuter <= BOUDHA_COMPLEX.plazaY);
  assert.ok(Math.abs(yApronMid - BOUDHA_COMPLEX.plazaY) < 0.01);

  // Plaza sits cleanly at 0.35m and South cardinal stairs climb smoothly up Tiers 1 -> 2 -> 3
  assert.ok(Math.abs((getBoudhanathSurfaceY(cx, cz + 35) ?? 0) - BOUDHA_COMPLEX.plazaY) < 0.01);
  const yMid1 = getBoudhanathSurfaceY(cx, cz + 23.9)!;
  const yTier1 = getBoudhanathSurfaceY(cx, cz + 21.6)!;
  const yTier2 = getBoudhanathSurfaceY(cx, cz + 18.45)!;
  const yTier3 = getBoudhanathSurfaceY(cx, cz + 15.1)!;
  assert.ok(yMid1 > BOUDHA_COMPLEX.plazaY && yMid1 < BOUDHA_COMPLEX.tier1Y);
  assert.ok(Math.abs(yTier1 - BOUDHA_COMPLEX.tier1Y) < 0.05);
  assert.ok(Math.abs(yTier2 - BOUDHA_COMPLEX.tier2Y) < 0.05);
  assert.ok(Math.abs(yTier3 - BOUDHA_COMPLEX.tier3Y) < 0.05);
  assert.equal(isBoudhanathWalkable(cx, cz + 23.9), true);
  assert.equal(isBoudhanathWalkable(cx + 8, cz + 20.5), true, 'Upper Tier 1 terrace walkable');
  assert.equal(isBoudhanathWalkable(cx + 6, cz + 17.2), true, 'Upper Tier 2 terrace walkable');
  assert.equal(isBoudhanathWalkable(cx, cz + 15.1), true, 'Tier 3 circumambulation deck walkable');
  assert.equal(isInsideBoudhaMandalaTier(0, 15.1, BOUDHA_COMPLEX.tier3Radius), true);

  // Monumental Anda dome blocks pass-through at center
  assert.equal(isBoudhanathWalkable(cx, cz), false, 'Dome interior solid');
  assert.equal(isBoudhanathWalkable(cx + 5, cz + 5), false, 'Dome slope solid');

  // 108 spinning brass Kora prayer wheels exact count
  const koraWheels = getBoudha108PrayerWheelPlacements();
  assert.equal(koraWheels.length, 108);

  // Walkable Northern Gompa doorway & interior vs solid brick walls
  assert.equal(isBoudhanathWalkable(cx, cz + BOUDHA_COMPLEX.gompaMaxZ), true, 'Gompa South doorway open');
  assert.equal(isBoudhanathWalkable(cx, cz + BOUDHA_COMPLEX.gompaCenterZ + 1.5), true, 'Gompa hall interior walkable');
  assert.equal(isBoudhanathWalkable(cx + 8.0, cz + BOUDHA_COMPLEX.gompaMaxZ), false, 'Gompa facade wall solid');
  assert.ok(Math.abs(getSurfaceHeightAt(cx, cz + BOUDHA_COMPLEX.gompaCenterZ + 1.5) - BOUDHA_COMPLEX.gompaFloorY) < 0.01);
});

test('Contextual [E] actions trigger cleanly around Boudhanath Kora Plaza', () => {
  const boudhaWheels = getBoudha108PrayerWheelPlacements();
  const koraAction = computeContextualWorldAction(
    boudhaWheels[0].worldX,
    boudhaWheels[0].worldZ,
    null,
    [],
    [],
    [],
    [],
    [],
  );
  assert.equal(koraAction?.kind, 'spin-boudha-kora-wheels');

  const bowlAction = computeContextualWorldAction(
    BOUDHA_INTERACTIVE_SPOTS.gompaBowl.x,
    BOUDHA_INTERACTIVE_SPOTS.gompaBowl.z,
    null,
    [],
    [],
    [],
    [],
    [],
  );
  assert.equal(bowlAction?.kind, 'ring-boudha-singing-bowl');
});

test('3D builder createBoudhanathComplex has clean gatehouse geometry, positive determinants, and zero BVH walkthrough obstructions', () => {
  const tex = makeMockTextureSet();
  const boudhaRes = createBoudhanathComplex(tex);
  const cx = BOUDHA_COMPLEX.centerX;
  const cz = BOUDHA_COMPLEX.centerZ;
  boudhaRes.group.position.set(cx, 0, cz);
  boudhaRes.group.updateMatrixWorld(true);

  const bBox = new THREE.Box3().setFromObject(boudhaRes.group);
  assert.ok(bBox.max.y > 37.5, `Boudhanath pinnacle should reach ~38m, got ${bBox.max.y}`);

  assert.ok(boudhaRes.group.userData.boudhaKoraBrassInst instanceof THREE.InstancedMesh);
  assert.equal(boudhaRes.group.userData.boudhaKoraBrassInst.count, 108);
  assert.equal(typeof boudhaRes.group.userData.triggerBoudhaKoraWave, 'function');
  assert.equal(typeof boudhaRes.group.userData.triggerGompaBlessing, 'function');

  // Verify every static & dynamic mesh inside Boudhanath complex has positive determinant (zero inverted normals)
  boudhaRes.group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      assert.ok(
        m.matrixWorld.determinant() > 0,
        `Mesh ${m.name || 'unnamed'} in Boudhanath must have positive world matrix determinant`,
      );
    }
  });

  const fence = boudhaRes.group.getObjectByName('BoudhanathDetailedPerimeterFence');
  assert.ok(fence, 'Expected BoudhanathDetailedPerimeterFence');

  const koraWall = boudhaRes.group.getObjectByName('BoudhaContinuousKoraWall');
  assert.ok(koraWall, 'Expected BoudhaContinuousKoraWall continuous enclosure');
  const koraWallBox = new THREE.Box3().setFromObject(koraWall);
  assert.ok(koraWallBox.max.y > BOUDHA_COMPLEX.plazaY + 2.0, 'Continuous Kora wall ridge + Chaityas should reach > 2.35m');
  assert.ok(koraWallBox.max.x - koraWallBox.min.x > 55, 'Continuous Kora wall should span the ~58m ring diameter');
  const fenceInsts: THREE.InstancedMesh[] = [];
  fence.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      fenceInsts.push(obj as THREE.InstancedMesh);
    }
  });
  assert.ok(fenceInsts.length >= 25, `Expected ornate multi-part instanced fence meshes, got ${fenceInsts.length}`);
  for (const inst of fenceInsts) {
    assert.ok(inst.boundingSphere && inst.boundingSphere.radius > 10, 'Every fence InstancedMesh must have computed boundingSphere');
  }

  // Verify terminal fence pillars clear South/North/East gatehouse piers & bands
  const pillarInst = fenceInsts.find((inst) => inst.count >= 80 && inst.count <= 130);
  assert.ok(pillarInst, 'Expected main perimeter pillar InstancedMesh');
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const hs = BOUDHA_COMPLEX.halfSize;
  for (let i = 0; i < pillarInst.count; i++) {
    pillarInst.getMatrixAt(i, mat4);
    pos.setFromMatrixPosition(mat4);
    if (Math.abs(pos.z - hs) < 0.2) {
      assert.ok(Math.abs(pos.x) >= 5.5, `South fence pillar at x=${pos.x.toFixed(2)} clips South gatehouse`);
    }
    if (Math.abs(pos.z + hs) < 0.2 || Math.abs(pos.x - hs) < 0.2) {
      const gateDist = Math.abs(pos.z + hs) < 0.2 ? Math.abs(pos.x) : Math.abs(pos.z);
      assert.ok(gateDist >= 5.0, `North/East fence pillar at dist=${gateDist.toFixed(2)} clips gatehouse`);
    }
  }

  // Verify sculpted South Kora Dwar and East/North Cardinal Gatehouses exist with clear walkways
  const southGate = boudhaRes.group.getObjectByName('BoudhanathSouthKoraDwar');
  const eastOrNorthGates: THREE.Object3D[] = [];
  boudhaRes.group.traverse((obj) => {
    if (obj.name === 'BoudhanathCardinalGatehouse') eastOrNorthGates.push(obj);
  });
  assert.ok(southGate, 'Expected BoudhanathSouthKoraDwar');
  assert.equal(eastOrNorthGates.length, 2, 'Expected East and North BoudhanathCardinalGatehouse portals');

  for (const gateObj of [southGate, ...eastOrNorthGates]) {
    const localMeshBox = new THREE.Box3();
    gateObj.updateMatrixWorld(true);
    const invGate = new THREE.Matrix4().copy(gateObj.matrixWorld).invert();
    gateObj.traverse((child) => {
      const m = child as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      m.geometry.computeBoundingBox();
      if (!m.geometry.boundingBox) return;
      const matLocalToGate = new THREE.Matrix4().multiplyMatrices(invGate, m.matrixWorld);
      localMeshBox.copy(m.geometry.boundingBox).applyMatrix4(matLocalToGate);
      const inCenterX = localMeshBox.max.x > -2.0 && localMeshBox.min.x < 2.0;
      const inCenterZ = localMeshBox.max.z > -1.0 && localMeshBox.min.z < 1.0;
      const hangsInAirway = localMeshBox.min.y < 3.6 && localMeshBox.max.y > 0.08;
      assert.equal(
        inCenterX && inCenterZ && hangsInAirway,
        false,
        `Gatehouse ${gateObj.name} has hanging obstruction in portal walkway: minY=${localMeshBox.min.y.toFixed(2)}, maxY=${localMeshBox.max.y.toFixed(2)}`,
      );
    });
  }

  // Build real StaticPhysicsWorld BVH over Boudhanath and simulate full player walkthroughs!
  const scene = new THREE.Scene();
  scene.add(boudhaRes.group);
  const sanitizeRep = sanitizeSceneGeometry(scene, { excludeSnapCategories: true });
  const bvh = new StaticPhysicsWorld();
  bvh.setSanitizedBarriers(sanitizeRep.sanitizedBarrierBoxes);
  bvh.buildFromScene(scene, new Set(), { excludeSnapCategories: true });

  const simulateWalk = (
    startLx: number,
    startLz: number,
    endLx: number,
    endLz: number,
    label: string,
  ) => {
    let px = cx + startLx;
    let pz = cz + startLz;
    let py = getSurfaceHeightAt(px, pz, 0);
    const steps = Math.max(20, Math.ceil(Math.hypot(endLx - startLx, endLz - startLz) / 0.32));
    for (let s = 1; s <= steps; s++) {
      const tx = cx + startLx + ((endLx - startLx) * s) / steps;
      const tz = cz + startLz + ((endLz - startLz) * s) / steps;
      const clamped = clampToWalkable(px, pz, tx, tz, py);
      const resolved = bvh.resolveHorizontalCollision(px, pz, clamped.x, clamped.z, py, 1.75, 0.4, 0.26);
      assert.equal(
        resolved.collided,
        false,
        `${label} collided unexpectedly at step ${s} local=(${(resolved.x - cx).toFixed(2)}, ${(resolved.z - cz).toFixed(2)}) py=${py.toFixed(2)}`,
      );
      px = resolved.x;
      pz = resolved.z;
      const bvhFloor = bvh.sampleFloorHeight(px, pz, py + 0.34);
      const surfY = getSurfaceHeightAt(px, pz, py);
      py = bvhFloor !== null ? Math.max(surfY, bvhFloor) : surfY;
    }
    assert.ok(
      Math.hypot(px - (cx + endLx), pz - (cz + endLz)) < 0.5,
      `${label} failed to reach destination (${endLx}, ${endLz}); stopped at (${(px - cx).toFixed(2)}, ${(pz - cz).toFixed(2)})`,
    );
    return py;
  };

  // 1. Walk from outer approach ramps cleanly through South, East, and North gatehouses onto Kora plaza
  const gateWalkStart = BOUDHA_COMPLEX.halfSize + 10;
  simulateWalk(0, gateWalkStart, 0, 42, 'South Kora Dwar entrance');
  simulateWalk(gateWalkStart, 0, 42, 0, 'East Cardinal Gate entrance');
  simulateWalk(0, -gateWalkStart, 0, -61.0, 'North Cardinal Gate entrance');

  // 2. Walk up ALL 4 Cardinal Mandala Stairways onto Tier 3 (y=5.65m) without BVH step blockage!
  const ySouthTop = simulateWalk(0, 29, 0, 15.0, 'South Mandala Stairway');
  const yNorthTop = simulateWalk(0, -29, 0, -15.0, 'North Mandala Stairway');
  const yEastTop = simulateWalk(29, 0, 15.0, 0, 'East Mandala Stairway');
  const yWestTop = simulateWalk(-29, 0, -15.0, 0, 'West Mandala Stairway');
  for (const [name, yTop] of [
    ['South', ySouthTop],
    ['North', yNorthTop],
    ['East', yEastTop],
    ['West', yWestTop],
  ] as const) {
    assert.ok(
      Math.abs(yTop - BOUDHA_COMPLEX.tier3Y) < 0.08,
      `${name} stair climber should stand on Tier 3 (5.65m), got ${yTop.toFixed(3)}m`,
    );
  }

  // 2b. Verify generous spacing between stair flights lets player climb and step sideways onto Tier 1 & Tier 2 terraces
  simulateWalk(0, 29, 0, 21.10, 'Climb South Flight 1 to Tier 1 landing');
  const ySideTier1 = simulateWalk(0, 21.10, -6.0, 21.10, 'Step sideways from Tier 1 landing onto terrace');
  assert.ok(Math.abs(ySideTier1 - BOUDHA_COMPLEX.tier1Y) < 0.08);
  simulateWalk(-6.0, 21.10, 0, 21.10, 'Return to Tier 1 stair landing');
  simulateWalk(0, 21.10, 0, 17.57, 'Climb South Flight 2 to Tier 2 landing');
  const ySideTier2 = simulateWalk(0, 17.57, 6.0, 17.57, 'Step sideways from Tier 2 landing onto terrace');
  assert.ok(Math.abs(ySideTier2 - BOUDHA_COMPLEX.tier2Y) < 0.08);

  // 3. Walk across wide northern promenade, up Gompa steps, and through inward-swung Khaapa doors into monastery hall
  const yGompa = simulateWalk(0, -32, 0, BOUDHA_COMPLEX.gompaCenterZ, 'Northern Gompa entrance');
  assert.ok(Math.abs(yGompa - BOUDHA_COMPLEX.gompaFloorY) < 0.08);
});

test('Explorer character rig has gap-free pelvis-to-leg joints and grounded boot soles', () => {
  const tex = makeMockTextureSet();
  const rig = createExplorerCharacter(tex);
  rig.root.updateMatrixWorld(true);

  const leftLegBox = new THREE.Box3().setFromObject(rig.leftLeg);
  assert.ok(Math.abs(leftLegBox.min.y) < 0.05, `Boot sole should touch y=0, got min.y=${leftLegBox.min.y.toFixed(3)}`);

  // Pelvis/jacket meshes inside bodyGroup (excluding legs/arms/head) must overlap leftLeg top cleanly
  let torsoMinY = Infinity;
  for (const child of rig.bodyGroup.children) {
    if (child === rig.leftLeg || child === rig.rightLeg || child === rig.leftArm || child === rig.rightArm || child === rig.headGroup) {
      continue;
    }
    const childBox = new THREE.Box3().setFromObject(child);
    if (!childBox.isEmpty()) torsoMinY = Math.min(torsoMinY, childBox.min.y);
  }
  assert.ok(
    torsoMinY <= leftLegBox.max.y - 0.1,
    `Torso/pelvis min.y (${torsoMinY.toFixed(3)}) must overlap leg max.y (${leftLegBox.max.y.toFixed(3)}) with zero daylight gap`,
  );
});
