import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PIGEON_FLOCK_STARTLE_RADIUS,
  PIGEON_FLUSH_RADIUS,
  PIGEON_PROXIMITY_COO_RADIUS,
  PigeonFlockCoordinator,
  PigeonNestFlightPathManager,
  PigeonNestSite,
  PigeonSpatialCooTrigger,
  PigeonSpatialSoundEmitter,
  PigeonSpatialWingFlapTrigger,
  computeStereoPanAndGain,
  createPigeonBehaviorState,
  lerp,
  normalizeAngleDiff,
  stepPigeonBehavior,
  triggerPigeonNesting,
} from './pigeonBehavior';

test('pigeon foraging stays near grain cluster, faces travel direction (no sliding), and never hops vertically', () => {
  const st = createPigeonBehaviorState(-28.0, 0.28, 8.0, 1.2);
  assert.equal(st.pigeonState, 'pecking/idle');
  st.subState = 'walk';
  st.subTimer = 0;
  st.subDuration = 2.5;
  st.seedTargetX = -27.72;
  st.seedTargetZ = 8.24;
  st.yaw = Math.atan2(st.seedTargetX - st.x, st.seedTargetZ - st.z);

  let prevX = st.x;
  let prevZ = st.z;
  let maxLegSwing = 0;
  let maxHeadBob = 0;

  for (let step = 1; step <= 40; step++) {
    const t = step * 0.016;
    stepPigeonBehavior(st, { dt: 0.016, elapsed: t, isPlaying: true, playerX: 0, playerZ: 0 });
    assert.equal(st.pigeonState, 'pecking/idle');
    assert.equal(st.y, 0.28, 'Feeding/walking pigeon stays planted on courtyard stone without vertical frog hops');
    assert.ok(
      Math.hypot(st.x - st.homeX, st.z - st.homeZ) <= 0.45,
      'Foraging pigeon remains within its scattered grain cluster',
    );
    const dx = st.x - prevX;
    const dz = st.z - prevZ;
    if (st.subState === 'walk' && Math.hypot(dx, dz) > 0.001) {
      const moveYaw = Math.atan2(dx, dz);
      const yawErr = Math.abs(normalizeAngleDiff(moveYaw, st.yaw));
      assert.ok(yawErr < 0.25, `Expected pigeon facing direction to align with velocity (err=${yawErr.toFixed(3)})`);
      maxLegSwing = Math.max(maxLegSwing, Math.abs(st.leftLegSwing), Math.abs(st.rightLegSwing));
      maxHeadBob = Math.max(maxHeadBob, Math.abs(st.headBobZ));
    }
    prevX = st.x;
    prevZ = st.z;
  }

  assert.ok(maxLegSwing > 0.15, 'Expected alternating leg stride motion while walking');
  assert.ok(maxHeadBob > 0.005, 'Expected iconic pigeon head-bob while walking');
});

test('PigeonState transitions from pecking/idle to frightened/flying within 3m using a lerp take-off flight path', () => {
  assert.equal(PIGEON_FLUSH_RADIUS, 3.0);
  assert.equal(lerp(10, 20, 0.25), 12.5);

  const st = createPigeonBehaviorState(-28.0, 0.28, 8.0, 0.5);
  assert.equal(st.pigeonState, 'pecking/idle');

  // At 3.25m (> 3m), pigeon remains in 'pecking/idle'
  const outside3m = stepPigeonBehavior(st, {
    dt: 0.016,
    elapsed: 1.0,
    playerX: st.x + 3.25,
    playerY: 0.28,
    playerZ: st.z,
    playerForwardX: -1,
    playerForwardZ: 0,
    isPlaying: true,
  });
  assert.equal(st.pigeonState, 'pecking/idle');
  assert.equal(outside3m.pigeonState, 'pecking/idle');
  assert.equal(outside3m.isNearby, true);
  assert.equal(outside3m.triggeredFlyAway, false);
  assert.equal(st.wingSpread, 0, 'Wings remain folded while pecking/idle');

  // Player steps within 3 meters (2.9m <= 3.0m) -> transitions 'pecking/idle' -> 'frightened/flying'
  const playerCloseX = st.x - 2.9;
  const playerCloseZ = st.z;
  const startX = st.x;
  const startY = st.y;
  const startZ = st.z;
  const flushRes = stepPigeonBehavior(st, {
    dt: 0.05,
    elapsed: 1.05,
    playerX: playerCloseX,
    playerY: 0.28,
    playerZ: playerCloseZ,
    playerForwardX: 1,
    playerForwardZ: 0,
    isPlaying: true,
  });

  assert.equal(flushRes.triggeredFlyAway, true);
  assert.equal(flushRes.pigeonState, 'frightened/flying');
  assert.equal(st.pigeonState, 'frightened/flying');
  assert.equal(st.state, 'taking_off');
  assert.equal(st.takeoffStartX, startX);
  assert.equal(st.takeoffStartY, startY);
  assert.equal(st.takeoffStartZ, startZ);
  assert.ok(st.takeoffTargetY > startY + 2.5, 'Expected elevated lerp take-off target height');

  // Verify lerp take-off flight path monotonically interpolates from takeoffStart -> takeoffTarget
  let elapsed = 1.05;
  let prevProgress = st.takeoffProgress;
  let prevY = st.y;
  let maxWingSpread = st.wingSpread;
  for (let i = 0; i < 10; i++) {
    elapsed += 0.05;
    stepPigeonBehavior(st, {
      dt: 0.05,
      elapsed,
      playerX: playerCloseX,
      playerY: 0.28,
      playerZ: playerCloseZ,
      isPlaying: true,
    });
    if (st.state === 'taking_off') {
      assert.ok(st.takeoffProgress > prevProgress, 'Expected takeoffProgress to advance monotonically');
      assert.ok(st.y > prevY, 'Expected lerped takeoff height to climb monotonically');
      assert.ok(
        st.y <= st.takeoffTargetY + 0.001,
        'Expected lerped takeoff height to stay bounded by takeoffTargetY',
      );
      prevProgress = st.takeoffProgress;
      prevY = st.y;
    }
    maxWingSpread = Math.max(maxWingSpread, st.wingSpread);
  }
  assert.ok(maxWingSpread > 0.9, 'Expected full wingspan during flight');

  // Advance into orbital flight while player remains close
  for (let i = 0; i < 80; i++) {
    elapsed += 0.02;
    stepPigeonBehavior(st, {
      dt: 0.02,
      elapsed,
      playerX: playerCloseX,
      playerY: 0.28,
      playerZ: playerCloseZ,
      isPlaying: true,
    });
  }
  assert.equal(st.pigeonState, 'frightened/flying');
  assert.equal(st.state, 'flying_away');
  assert.ok(st.y > 4.0, `Expected flushed pigeon to climb into the sky, got y=${st.y.toFixed(2)}`);

  // Player moves far away -> pigeon glides back and resets to 'pecking/idle'
  for (let i = 0; i < 500; i++) {
    elapsed += 0.02;
    stepPigeonBehavior(st, {
      dt: 0.02,
      elapsed,
      playerX: -10.0,
      playerY: 0.28,
      playerZ: 25.0,
      isPlaying: true,
    });
  }
  assert.equal(st.pigeonState, 'pecking/idle');
  assert.equal(st.state, 'feeding');
  assert.equal(st.y, 0.28);
  assert.equal(st.wingSpread, 0);
});

test('PigeonSpatialSoundEmitter loops random coos when player is nearby and fires wing-flap at fly-away initiation', () => {
  const st = createPigeonBehaviorState(-28.0, 0.28, 8.0, 0.9);
  const emitter = new PigeonSpatialSoundEmitter('test-pigeon-0', 0.9, st.x, st.y, st.z);

  const coos: PigeonSpatialCooTrigger[] = [];
  const flaps: PigeonSpatialWingFlapTrigger[] = [];

  // Run 10 seconds at 4.5m distance (nearby, > 3m): should trigger multiple random coo loops, 0 wing-flaps
  let elapsed = 0;
  for (let i = 0; i < 200; i++) {
    elapsed += 0.05;
    const res = stepPigeonBehavior(st, {
      dt: 0.05,
      elapsed,
      playerX: st.x + 4.5,
      playerY: 0.28,
      playerZ: st.z,
      playerForwardX: -1,
      playerForwardZ: 0,
      isPlaying: true,
    });
    emitter.update({
      dt: 0.05,
      elapsed,
      pigeonState: res.pigeonState,
      worldX: st.x,
      worldY: st.y,
      worldZ: st.z,
      distToPlayer: res.distToPlayer,
      isNearby: res.isNearby,
      isPlaying: true,
      pan: res.pan,
      distanceGain: res.distanceGain,
      callbacks: {
        onCoo: (evt) => coos.push(evt),
        onWingFlap: (evt) => flaps.push(evt),
      },
    });
  }

  assert.equal(st.pigeonState, 'pecking/idle');
  assert.equal(emitter.cooLoopActive, true);
  assert.ok(coos.length >= 2, `Expected repeated coo loop triggers while nearby, got ${coos.length}`);
  assert.equal(flaps.length, 0, 'Must not trigger wing-flap before player enters 3m radius');

  // Verify random variation across looped coos
  const pitches = new Set(coos.map((c) => c.pitchScale.toFixed(4)));
  assert.ok(pitches.size >= 2, 'Expected randomized pitch variations across coo loop iterations');

  // Player moves within 3m (2.4m) -> exact moment of transition triggers 'wing-flap' & stops coo loop
  elapsed += 0.05;
  const flushRes = stepPigeonBehavior(st, {
    dt: 0.05,
    elapsed,
    playerX: st.x + 2.4,
    playerY: 0.28,
    playerZ: st.z,
    playerForwardX: -1,
    playerForwardZ: 0,
    isPlaying: true,
  });
  const flapEmit = emitter.update({
    dt: 0.05,
    elapsed,
    pigeonState: flushRes.pigeonState,
    worldX: st.x,
    worldY: st.y,
    worldZ: st.z,
    distToPlayer: flushRes.distToPlayer,
    isNearby: flushRes.isNearby,
    isPlaying: true,
    pan: flushRes.pan,
    distanceGain: flushRes.distanceGain,
    callbacks: {
      onCoo: (evt) => coos.push(evt),
      onWingFlap: (evt) => flaps.push(evt),
    },
  });

  assert.equal(flushRes.pigeonState, 'frightened/flying');
  assert.equal(flapEmit.triggeredWingFlap, true);
  assert.equal(emitter.lastTriggeredEffect, 'wing-flap');
  assert.equal(emitter.cooLoopActive, false);
  assert.equal(flaps.length, 1);
  assert.equal(flaps[0].effect, 'wing-flap');
  assert.equal(flaps[0].emitterId, 'test-pigeon-0');
});

test('computeStereoPanAndGain accurately pans left/right relative to listener forward vector', () => {
  // Listener at origin facing -Z (0, -1): right ear is +X, left ear is -X
  const right = computeStereoPanAndGain(0, 0, 0, -1, 4, 0, 12);
  const left = computeStereoPanAndGain(0, 0, 0, -1, -4, 0, 12);
  assert.ok(right.pan > 0.8, `Expected right pan > 0.8, got ${right.pan}`);
  assert.ok(left.pan < -0.8, `Expected left pan < -0.8, got ${left.pan}`);
  assert.ok(PIGEON_FLUSH_RADIUS < PIGEON_PROXIMITY_COO_RADIUS);
});

test('PigeonFlockCoordinator flushes nearby flockmates simultaneously when one bird is startled', () => {
  const b0 = createPigeonBehaviorState(-28.0, 0.28, 8.2, 0.4);
  const b1 = createPigeonBehaviorState(-28.4, 0.28, 8.5, 1.1);
  // 4.2m away from b0 -> outside 3.0m player flush radius, inside 5.5m flock startle radius
  const b2 = createPigeonBehaviorState(-28.0, 0.28, 12.2, 2.0);
  // 14m away -> completely outside flock startle radius
  const farBird = createPigeonBehaviorState(-14.0, 0.28, 12.2, 3.1);

  const members = [b0, b1, b2, farBird];
  const coordinator = new PigeonFlockCoordinator({ flockStartleRadius: PIGEON_FLOCK_STARTLE_RADIUS });

  // Place player 2.5m from b0 (only b0 & b1 are within 3m of player; b2 is > 6m from player!)
  const playerX = b0.x;
  const playerZ = b0.z - 2.5;
  const startledIndices: number[] = [];
  for (let i = 0; i < members.length; i++) {
    const res = stepPigeonBehavior(members[i], {
      dt: 0.016,
      elapsed: 1.0,
      playerX,
      playerY: 0.28,
      playerZ,
      isPlaying: true,
    });
    if (res.triggeredFlyAway) startledIndices.push(i);
  }
  assert.ok(startledIndices.includes(0));
  assert.equal(b2.pigeonState, 'pecking/idle', 'b2 alone is outside player flush radius before flock propagation');

  const newlyFlushed = coordinator.propagateSimultaneousStartle(members, startledIndices, playerX, playerZ);
  assert.ok(newlyFlushed.includes(2), 'Expected b2 within flock radius to take flight on exact same tick');
  assert.equal(b0.state, 'taking_off');
  assert.equal(b1.state, 'taking_off');
  assert.equal(b2.state, 'taking_off');
  assert.equal(b2.pigeonState, 'frightened/flying');
  assert.equal(farBird.pigeonState, 'pecking/idle', 'Distant unrelated bird stays grounded');
});

test('pigeons periodically fly to marked nesting sites, settle to rest, and return to forage', () => {
  const nestSites: PigeonNestSite[] = [
    { id: 'nest-a', label: 'Pagoda Ledge Nest', x: -10.65, y: 1.54, z: 6.2, yaw: -Math.PI * 0.5 },
  ];
  const coordinator = new PigeonFlockCoordinator({ nestSites });
  const bird = createPigeonBehaviorState(-15.0, 0.28, 12.0, 0.7);
  bird.nestCooldown = 0;

  const dispatched = coordinator.updateNestingCycle([bird], 15.0, 20.0, 20.0, 2);
  assert.equal(dispatched, 1);
  assert.equal(bird.state, 'nesting');
  assert.equal(bird.nestingPhase, 'inbound');
  assert.equal(bird.pigeonState, 'frightened/flying');

  // Fly smoothly inbound to the marked nest site
  let elapsed = 15.0;
  for (let step = 0; step < 80; step++) {
    elapsed += 0.05;
    const res = stepPigeonBehavior(bird, { dt: 0.05, elapsed, playerX: 20.0, playerY: 0.28, playerZ: 20.0, isPlaying: true });
    if (res.pigeonState === 'pecking/idle') break;
  }
  assert.equal(bird.state, 'nesting');
  assert.equal(bird.nestingPhase, 'settled');
  assert.equal(bird.pigeonState, 'pecking/idle');
  assert.ok(Math.hypot(bird.x - nestSites[0].x, bird.z - nestSites[0].z) < 0.05);
  assert.ok(Math.abs(bird.y - nestSites[0].y) < 0.05);
  assert.equal(bird.wingSpread, 0);
  assert.ok(bird.bodyYOffset < 0, 'Settled nesting pigeon should tuck gently into nest cup');

  // After rest duration completes, bird leaves nest and returns cleanly to foraging
  bird.nestRestTimer = bird.nestRestDuration - 0.02;
  elapsed += 0.05;
  stepPigeonBehavior(bird, { dt: 0.05, elapsed, playerX: 20.0, playerY: 0.28, playerZ: 20.0, isPlaying: true });
  assert.equal(bird.state, 'returning');

  for (let step = 0; step < 60; step++) {
    elapsed += 0.05;
    stepPigeonBehavior(bird, { dt: 0.05, elapsed, playerX: 20.0, playerY: 0.28, playerZ: 20.0, isPlaying: true });
  }
  assert.equal(bird.state, 'feeding');
  assert.equal(bird.y, 0.28);

  // Verify direct triggerPigeonNesting(immediate=true) also seats cleanly
  triggerPigeonNesting(bird, nestSites[0], true);
  assert.equal(bird.state, 'nesting');
  assert.equal(bird.nestingPhase, 'settled');
});

test('PigeonNestFlightPathManager sweeps brief indicators across duration and expires cleanly', () => {
  const manager = new PigeonNestFlightPathManager(3);
  const slot = manager.spawnPath(-15.0, 16.0, -10.65, 6.2, 'nest-pagoda-sw', 3.6, 0.65);
  assert.ok(slot);
  assert.equal(manager.totalTriggeredCount, 1);

  manager.update(0.16);
  manager.update(0.165);
  assert.equal(slot.active, true);
  assert.ok(slot.progress > 0.6 && slot.progress < 0.9, `Expected mid-sweep progress, got ${slot.progress}`);
  assert.ok(slot.opacity > 0.8);
  assert.equal(manager.getActiveCount(), 1);

  for (let i = 0; i < 8; i++) manager.update(0.15);
  assert.equal(slot.progress, 1);
  assert.equal(slot.opacity, 1);

  for (let i = 0; i < 15; i++) manager.update(0.16);
  assert.equal(slot.active, false);
  assert.equal(slot.opacity, 0);
  assert.equal(manager.getActiveCount(), 0);
});

test('PigeonFlockCoordinator launches nearby feeding flockmates together into nesting flights', () => {
  const nestSites: PigeonNestSite[] = [
    { id: 'nest-a', label: 'South Nest', x: -10.65, y: 1.54, z: 6.2, yaw: -Math.PI * 0.5 },
    { id: 'nest-b', label: 'North Nest', x: -10.65, y: 1.54, z: -6.2, yaw: -Math.PI * 0.5 },
  ];
  const coordinator = new PigeonFlockCoordinator({ nestSites });
  const b0 = createPigeonBehaviorState(-15.0, 0.28, 16.0, 0.2);
  const b1 = createPigeonBehaviorState(-15.4, 0.28, 16.2, 1.3);
  b0.nestCooldown = 0;
  b1.nestCooldown = 0.2;

  const dispatched = coordinator.updateNestingCycle([b0, b1], 5.0, 20.0, 20.0, 4);
  assert.equal(dispatched, 2);
  assert.equal(coordinator.lastDispatchedFlights.length, 2);
  assert.equal(b0.state, 'nesting');
  assert.equal(b0.nestingPhase, 'inbound');
  assert.equal(b1.state, 'nesting');
  assert.equal(b1.nestingPhase, 'inbound');
});
