import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  DiscreteHudState,
  ShadowUpdateCheckInput,
  formatClockHour,
  hasDiscreteHudChanged,
  isWithinSleepDistanceSq,
  raySegmentHitsSphere,
  selectClosestIndicesZeroAlloc,
  shouldUpdateShadowMap,
  stepSmoothCameraOcclusionDistance,
  stepSmoothElevation,
  stepSmoothHorizontalVelocity,
  writeDirtyDatasetAttr,
} from './perfLogic';
import {
  getCachedMaterial,
  mergeStaticMeshesByMaterial,
} from './meshOptimization';
import { forEachNearbyTreeSpot, getWorldTreeSpots } from './worldLogic';
import {
  getCachedPalmAssetBundle,
  getGroundedShrubPrototype,
} from './botanicalCraft';

test('shouldUpdateShadowMap caches static frames and triggers on movement, sun shift, prop motion, or forceDirty', () => {
  const base: ShadowUpdateCheckInput = {
    targetX: 10,
    targetZ: 20,
    sunDirX: 0.4,
    sunDirY: 0.8,
    sunDirZ: 0.4472136,
  };
  assert.equal(shouldUpdateShadowMap(null, base, false, 0), true);
  assert.equal(shouldUpdateShadowMap(base, { ...base }, true, 0), true);
  assert.equal(shouldUpdateShadowMap(base, { ...base, targetX: 10.8, targetZ: 20.8 }, false, 0), false);
  assert.equal(shouldUpdateShadowMap(base, { ...base, targetX: 11.7, targetZ: 20 }, false, 0), true);
  assert.equal(shouldUpdateShadowMap(base, { ...base }, false, 0.2), true);
  assert.equal(
    shouldUpdateShadowMap(
      base,
      { targetX: 10, targetZ: 20, sunDirX: 0.45, sunDirY: 0.78, sunDirZ: 0.435 },
      false,
      0,
    ),
    true,
  );
});

test('isWithinSleepDistanceSq compares squared XZ distance without sqrt', () => {
  assert.equal(isWithinSleepDistanceSq(0, 0, 90, 0, 8100), true);
  assert.equal(isWithinSleepDistanceSq(0, 0, 91, 0, 8100), false);
  assert.equal(isWithinSleepDistanceSq(-210, 74, -150, 120, 8100), true);
});

test('selectClosestIndicesZeroAlloc picks K closest eligible lights in sorted distance order', () => {
  const posX = new Float64Array([100, 10, 30, 5, 50, 2]);
  const posZ = new Float64Array([0, 0, 0, 0, 0, 0]);
  const eligible = new Uint8Array([1, 1, 1, 0, 1, 1]); // index 3 (dist 5) ineligible
  const outIdx = new Int32Array(3);
  const outDistSq = new Float64Array(3);

  const count = selectClosestIndicesZeroAlloc(
    posX,
    posZ,
    eligible,
    posX.length,
    0,
    0,
    outIdx,
    outDistSq,
    3,
  );

  assert.equal(count, 3);
  assert.deepEqual(Array.from(outIdx), [5, 1, 2]);
  assert.deepEqual(Array.from(outDistSq), [4, 100, 900]);
});

test('hasDiscreteHudChanged ignores continuous coords/distance and fires on zone, landmark, action, meditation, or lumbini presets', () => {
  const base: DiscreteHudState = {
    zoneName: 'Kathmandu Valley',
    nearestLandmarkId: null,
    actionKind: null,
    actionIndex: null,
    actionLabel: null,
    isMeditating: false,
    showLumbiniPresets: false,
  };
  assert.equal(hasDiscreteHudChanged(null, base), true);
  assert.equal(hasDiscreteHudChanged(base, { ...base }), false);
  assert.equal(hasDiscreteHudChanged(base, { ...base, zoneName: 'Lumbini Sacred Garden' }), true);
  assert.equal(hasDiscreteHudChanged(base, { ...base, nearestLandmarkId: 'janaki-mandir' }), true);
  assert.equal(
    hasDiscreteHudChanged(base, {
      ...base,
      actionKind: 'spin-prayer-wheel',
      actionIndex: 2,
      actionLabel: 'Spin Prayer Wheel',
    }),
    true,
  );
  assert.equal(hasDiscreteHudChanged(base, { ...base, isMeditating: true }), true);
  assert.equal(hasDiscreteHudChanged(base, { ...base, showLumbiniPresets: true }), true);
});

test('formatClockHour and writeDirtyDatasetAttr behave cleanly', () => {
  assert.equal(formatClockHour(0.25), '12:15 AM');
  assert.equal(formatClockHour(13.5), '1:30 PM');

  const ds: Record<string, string | undefined> = {};
  const cache: Record<string, string> = {};
  assert.equal(writeDirtyDatasetAttr(ds, cache, 'weather', 'clear'), true);
  assert.equal(writeDirtyDatasetAttr(ds, cache, 'weather', 'clear'), false);
  assert.equal(ds.weather, 'clear');
  assert.equal(writeDirtyDatasetAttr(ds, cache, 'weather', 'mist'), true);
  assert.equal(ds.weather, 'mist');
});

test('raySegmentHitsSphere culls distant occluder spheres and catches intersecting ones', () => {
  // Segment from (0,2,0) -> (0,2,10) along +Z
  assert.equal(raySegmentHitsSphere(0, 2, 0, 0, 0, 1, 10, 0, 2, 5, 1.0, 0.5), true);
  assert.equal(raySegmentHitsSphere(0, 2, 0, 0, 0, 1, 10, 25, 2, 5, 2.0, 0.5), false);
  assert.equal(raySegmentHitsSphere(0, 2, 0, 0, 0, 1, 10, 0, 2, 18, 1.0, 0.5), false);
});

test('getCachedMaterial and mergeStaticMeshesByMaterial reduce draw calls while preserving noMerge and occluders', () => {
  const scope = {};
  const m1 = getCachedMaterial(scope, 'stone', () => new THREE.MeshStandardMaterial({ color: 0xccbbaa }));
  const m2 = getCachedMaterial(scope, 'stone', () => new THREE.MeshStandardMaterial({ color: 0x111111 }));
  assert.strictEqual(m1, m2);

  const root = new THREE.Group();
  const occSet = new Set<THREE.Object3D>();
  for (let i = 0; i < 6; i++) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), m1);
    wall.position.set(i * 2, 1, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    occSet.add(wall);
    root.add(wall);
  }

  const interactiveSubtree = new THREE.Group();
  interactiveSubtree.userData.noMerge = true;
  const spinner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 8), m1);
  interactiveSubtree.add(spinner);
  root.add(interactiveSubtree);

  const cameraOccludersOut: THREE.Object3D[] = [];
  const merged = mergeStaticMeshesByMaterial(root, {
    occluderSet: occSet,
    cameraOccludersOut,
  });

  assert.equal(merged.length, 1);
  assert.equal(cameraOccludersOut.length, 1);
  assert.equal(cameraOccludersOut[0].userData.isOccluder, true);
  assert.equal(spinner.parent, interactiveSubtree, 'noMerge subtree must remain intact');

  let meshCount = 0;
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshCount++;
  });
  assert.equal(meshCount, 2, '6 static walls merged to 1 + 1 interactive spinner = 2 meshes');
});

test('stepSmoothHorizontalVelocity smoothly ramps velocity and snaps cleanly to zero', () => {
  const start = stepSmoothHorizontalVelocity(0, 0, 9.4, 0, 0.016);
  assert.ok(start.vx > 0 && start.vx < 9.4, 'horizontal velocity ramps instead of snapping');
  assert.equal(start.vz, 0);

  let vx = 0;
  let vz = 0;
  for (let i = 0; i < 40; i++) {
    ({ vx, vz } = stepSmoothHorizontalVelocity(vx, vz, 0, -9.4, 0.016));
  }
  assert.ok(Math.abs(vz + 9.4) < 0.02, 'converges cleanly to target speed');

  let stopVx = 9.4;
  let stopVz = 0;
  for (let i = 0; i < 60; i++) {
    ({ vx: stopVx, vz: stopVz } = stepSmoothHorizontalVelocity(stopVx, stopVz, 0, 0, 0.016));
  }
  assert.equal(stopVx, 0);
  assert.equal(stopVz, 0);
});

test('stepSmoothElevation smooths gradual slopes and snaps over large teleports/drops', () => {
  const smoothed = stepSmoothElevation(1.0, 1.25, 0.016);
  assert.ok(smoothed > 1.0 && smoothed < 1.25);

  const snapped = stepSmoothElevation(1.0, 6.0, 0.016);
  assert.equal(snapped, 6.0);
});

test('stepSmoothCameraOcclusionDistance snaps inward on wall hit and recovers smoothly outward', () => {
  const occluded = stepSmoothCameraOcclusionDistance(13.8, 13.8, 5.2, 0.016);
  assert.equal(occluded, 5.2, 'snaps inward immediately to keep camera clear of obstacles');

  const recovering = stepSmoothCameraOcclusionDistance(5.2, 13.8, null, 0.016);
  assert.ok(recovering > 5.2 && recovering < 13.8, 'recovers smoothly outward once sightline clears');
});

test('forEachNearbyTreeSpot matches brute-force search over getWorldTreeSpots and supports early exit', () => {
  const spots = getWorldTreeSpots();
  assert.ok(spots.length > 50);
  const sample = spots[Math.floor(spots.length / 2)];

  const radius = 14;
  const brute = spots
    .filter((t) => Math.hypot(t.x - sample.x, t.z - sample.z) <= radius)
    .map((t) => `${t.x.toFixed(3)},${t.z.toFixed(3)}`)
    .sort();

  const spatial: string[] = [];
  forEachNearbyTreeSpot(sample.x, sample.z, radius, (t) => {
    spatial.push(`${t.x.toFixed(3)},${t.z.toFixed(3)}`);
  });
  spatial.sort();

  assert.deepEqual(spatial, brute);

  let earlyCount = 0;
  forEachNearbyTreeSpot(sample.x, sample.z, 30, () => {
    earlyCount++;
    return false;
  });
  assert.equal(earlyCount, 1);
});

test('getGroundedShrubPrototype and getCachedPalmAssetBundle return cached singleton geometries', () => {
  const shrubA = getGroundedShrubPrototype(42, { flowerKind: 'hibiscus', cardCount: 20 });
  const shrubB = getGroundedShrubPrototype(42, { flowerKind: 'hibiscus', cardCount: 20 });
  assert.strictEqual(shrubA, shrubB);
  assert.strictEqual(shrubA.woodGeo.userData.__cachedSingleton, true);
  assert.ok(shrubA.deepLeafGeo && shrubA.deepLeafGeo.getAttribute('position'));

  const palmSpec = {
    height: 5.5,
    leanX: 0.4,
    leanZ: -0.2,
    rBase: 0.18,
    rTop: 0.092,
    seed: 101,
  };
  const palmA = getCachedPalmAssetBundle(palmSpec);
  const palmB = getCachedPalmAssetBundle(palmSpec);
  assert.strictEqual(palmA, palmB);
  assert.strictEqual(palmA.trunkGeo.userData.__cachedSingleton, true);
  assert.ok(palmA.frondsGeo.getAttribute('uv'), 'frond wind shader UV attribute preserved');
});

