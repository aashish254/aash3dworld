import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LANDMARKS } from '../data/portfolioData';
import {
  PUMDIKOT_COMPLEX,
  PUMDIKOT_INTERACTIVE_SPOTS,
  getPumdikot108LingamPlacements,
  getPumdikotSeparationMetrics,
  getPumdikotSurfaceY,
  isInPumdikotInnerSanctum,
  isInPumdikotPrecinct,
  isPumdikotWalkable,
} from './pumdikotData';
import { createPumdikotComplex } from './pumdikotComplex';
import {
  ROAD_LANTERN_COORDS,
  ROAD_PATHS,
  clampToWalkable,
  computeContextualWorldAction,
  getFootstepSurfaceKind,
  getLandmarkApproachPoint,
  getRiverCenterX,
  getSurfaceHeightAt,
  groundHeightAt,
  isWalkablePosition,
} from './worldLogic';

test('River separation keeps all 5 Nepal heritage complexes West and all 6 portfolio campuses East', () => {
  const westHeritageIds = [
    'kathmandu-stupa',
    'boudhanath-stupa',
    'pumdikot-shiva',
    'janaki-mandir',
    'lumbini-buddha',
  ];
  const eastPortfolioIds = [
    'vit-vellore-tower',
    'aniflow-studio',
    'breath-sensor-lab',
    'agent-infra-monolith',
    'nova-experience-campus',
    'recruiter-beacon',
  ];

  for (const id of westHeritageIds) {
    const lm = LANDMARKS.find((l) => l.id === id);
    assert.ok(lm, `Missing heritage landmark ${id}`);
    const riverX = getRiverCenterX(lm.position.z);
    assert.ok(
      lm.position.x < riverX - 20,
      `Heritage complex ${id} (x=${lm.position.x}) must sit strictly West of river (riverX=${riverX.toFixed(1)})`,
    );
  }

  for (const id of eastPortfolioIds) {
    const lm = LANDMARKS.find((l) => l.id === id);
    assert.ok(lm, `Missing portfolio landmark ${id}`);
    const riverX = getRiverCenterX(lm.position.z);
    assert.ok(
      lm.position.x > riverX + 40,
      `Portfolio campus ${id} (x=${lm.position.x}) must sit strictly East of river (riverX=${riverX.toFixed(1)})`,
    );
  }
});

test('Pumdikot Mahadev precinct anchors at y=0, clears all existing monuments by >= 175m, and connects cleanly at South Gate', () => {
  const pumdikot = LANDMARKS.find((l) => l.id === 'pumdikot-shiva')!;
  assert.ok(pumdikot);
  assert.equal(pumdikot.position.x, -50);
  assert.equal(pumdikot.position.z, -88);

  const metrics = getPumdikotSeparationMetrics(LANDMARKS);
  assert.ok(
    metrics.minMonumentDist >= 175,
    `Pumdikot must stay >= 175m from every other heritage monument, got ${metrics.minMonumentDist.toFixed(1)}m`,
  );

  // Main ground plane outside perimeter sits flat near y = 0.0
  assert.ok(Math.abs(groundHeightAt(-50, -24)) < 0.04, 'South Gate road apron should sit on main ground y=0');
  assert.ok(Math.abs(groundHeightAt(-50, -88)) < 0.02, 'Ground plane beneath Pumdikot plaza should sit level at y=0');

  // Atlas teleport approach point sits cleanly just outside the Crimson South Gate facing North
  const approach = getLandmarkApproachPoint(pumdikot);
  assert.equal(approach.x, -50);
  assert.equal(approach.z, -22);
  assert.equal(isWalkablePosition(approach.x, approach.z), true);
  assert.equal(getFootstepSurfaceKind(approach.x, approach.z), 'stone');

  // Verify no stray road lanterns or segments overlap inside Pumdikot plaza walls
  for (const [lx, lz] of ROAD_LANTERN_COORDS) {
    assert.equal(
      isInPumdikotPrecinct(lx, lz, -1.0),
      false,
      `Road lantern at (${lx}, ${lz}) must not sit inside Pumdikot precinct`,
    );
  }
  assert.ok(
    ROAD_PATHS.some((seg) => seg.some(([rx, rz]) => Math.hypot(rx - -50, rz - -24) < 6)),
    'Road network must connect smoothly to the Pumdikot South Gate approach',
  );
});

test('108 Shiva Lingam ring populates all 108 placements without clipping stair mouths', () => {
  const lingams = getPumdikot108LingamPlacements();
  assert.equal(lingams.length, 108);

  const c = PUMDIKOT_COMPLEX;
  for (const l of lingams) {
    const ax = Math.abs(l.localX);
    const inLeftOrRightStairMouth =
      ax >= 5.2 && ax <= 14.5 && l.localZ >= c.stairUpperMinZ - 0.5 && l.localZ <= c.stairUpperMaxZ + 0.5;
    assert.equal(
      inLeftOrRightStairMouth,
      false,
      `Lingam #${l.index} at (${l.localX.toFixed(2)}, ${l.localZ.toFixed(2)}) overlaps upper stair arrival mouth`,
    );
  }
});

test('Pumdikot multi-level walkability covers South Gate, Diamond Plaza, Shivakunda rail, Nandi, Garbhagriha, Twin Stairs, and Upper 108-Lingam Terrace', () => {
  const c = PUMDIKOT_COMPLEX;

  // Walk through Crimson South Gate onto diamond plaza (0.28m)
  assert.equal(isPumdikotWalkable(-50, -28, 0.1), true);
  assert.equal(isWalkablePosition(-50, -34, 0.28), true);
  assert.ok(Math.abs((getPumdikotSurfaceY(-50, -34, 0.28) ?? 0) - 0.28) < 0.01);
  assert.equal(getFootstepSurfaceKind(-50, -34), 'stone');

  // Outer perimeter walls & side fences block pass-through
  assert.equal(isWalkablePosition(-98, -88, 0.28), false);
  assert.equal(isWalkablePosition(-2, -88, 0.28), false);
  assert.equal(isWalkablePosition(-70, -28, 0.28), false);

  // Sunken Turquoise Shivakunda pond + stainless safety rail block walking into water
  assert.equal(
    isWalkablePosition(PUMDIKOT_INTERACTIVE_SPOTS.shivakundaCenter.x, PUMDIKOT_INTERACTIVE_SPOTS.shivakundaCenter.z, 0.28),
    false,
  );
  // Brass Nandi plinth & Ceremonial Trishul block walking through
  assert.equal(
    isWalkablePosition(PUMDIKOT_INTERACTIVE_SPOTS.nandiCenter.x, PUMDIKOT_INTERACTIVE_SPOTS.nandiCenter.z, 0.28),
    false,
  );
  assert.equal(
    isWalkablePosition(c.centerX + c.trishulLocalX, c.centerZ + c.trishulLocalZ, 0.28),
    false,
  );

  // Walk through Emerald Portico into Garbhagriha perimeter walkway (y = 0.48m), while central Sphatik Lingam altar blocks pass-through
  const innerWalkSpotZ = c.centerZ + c.rotundaCenterLocalZ + 5.2;
  assert.equal(isInPumdikotInnerSanctum(-50, innerWalkSpotZ, 0.48), true);
  assert.equal(isWalkablePosition(-50, innerWalkSpotZ, 0.48), true);
  assert.ok(Math.abs(getSurfaceHeightAt(-50, innerWalkSpotZ, 0.48) - c.garbhagrihaY) < 0.02);
  assert.equal(
    isWalkablePosition(PUMDIKOT_INTERACTIVE_SPOTS.innerLingamCenter.x, PUMDIKOT_INTERACTIVE_SPOTS.innerLingamCenter.z, 0.48),
    false,
    'Central Garbhagriha Sphatik Lingam altar must block walking directly through center',
  );

  // Twin symmetrical curved staircases climb cleanly: 0.28 -> 2.45 -> 6.25
  const rightStairX = c.centerX + 16.2;
  const lowerStartH = getSurfaceHeightAt(rightStairX, c.centerZ - 1.8, 0.3);
  const lowerMidH = getSurfaceHeightAt(rightStairX, c.centerZ - 4.2, 1.4);
  const midLandingH = getSurfaceHeightAt(rightStairX, c.centerZ - 8.8, 2.45);
  const upperFlightH = getSurfaceHeightAt(c.centerX + 9.8, c.centerZ - 8.7, 4.35);
  assert.ok(lowerStartH < lowerMidH && lowerMidH < midLandingH && midLandingH < upperFlightH);
  assert.ok(Math.abs(midLandingH - c.stairMidY) < 0.05);

  for (const side of [-1, 1]) {
    let sx = c.centerX + side * 16.2;
    let sz = c.centerZ - 1.2;
    let sy = getSurfaceHeightAt(sx, sz, 0.28);
    for (let i = 0; i < 40 && sz > c.centerZ - 8.8; i++) {
      const next = clampToWalkable(sx, sz, sx, sz - 0.22, sy);
      assert.ok(Math.hypot(next.x - sx, next.z - sz) > 0.1, `Lower stair blocked at side=${side} lz=${sz - c.centerZ}`);
      sx = next.x;
      sz = next.z;
      sy = getSurfaceHeightAt(sx, sz, sy);
    }
    assert.ok(Math.abs(sy - c.stairMidY) < 0.08);
    for (let i = 0; i < 65 && side * (sx - c.centerX) > 5.0; i++) {
      const next = clampToWalkable(sx, sz, sx - side * 0.22, sz, sy);
      assert.ok(Math.hypot(next.x - sx, next.z - sz) > 0.1, `Upper stair blocked at side=${side} lx=${sx - c.centerX}`);
      sx = next.x;
      sz = next.z;
      sy = getSurfaceHeightAt(sx, sz, sy);
    }
    assert.ok(Math.abs(sy - c.upperTerraceY) < 0.08, `Expected to reach upper terrace height at side=${side}`);
  }

  // Upper 108-Lingam Pradakshina terrace (refY = 6.25) is walkable all around the dome while dome core blocks pass-through
  const upperEastX = c.centerX + 12.0;
  const upperNorthZ = c.centerZ + c.rotundaCenterLocalZ - 12.0;
  assert.equal(isWalkablePosition(upperEastX, c.centerZ + c.rotundaCenterLocalZ, 6.25), true);
  assert.equal(isWalkablePosition(c.centerX, upperNorthZ, 6.25), true);
  assert.ok(Math.abs(getSurfaceHeightAt(c.centerX, upperNorthZ, 6.25) - c.upperTerraceY) < 0.02);
  assert.equal(
    isWalkablePosition(c.centerX, c.centerZ + c.rotundaCenterLocalZ, 6.25),
    false,
    'White ribbed dome core on upper deck must block pass-through',
  );

  // clampToWalkable preserves upper deck elevation when refY is on terrace
  const clampedUpper = clampToWalkable(c.centerX, c.centerZ + c.rotundaCenterLocalZ, upperEastX, c.centerZ + c.rotundaCenterLocalZ, 6.25);
  assert.ok(isWalkablePosition(clampedUpper.x, clampedUpper.z, 6.25));

  // Full 360-degree circumambulation around upper terrace from South Balcony past stair arrivals & East/North/West loop
  const loopWaypoints: Array<[number, number]> = [[0, -8.35], [4.2, -9.0], [5.4, -10.25]];
  for (let deg = 34; deg <= 326; deg += 6) {
    const rad = (deg * Math.PI) / 180;
    loopWaypoints.push([Math.sin(rad) * 11.85, c.rotundaCenterLocalZ + Math.cos(rad) * 11.85]);
  }
  loopWaypoints.push([-5.4, -10.25], [-4.2, -9.0], [0, -8.35]);

  let wx = c.centerX + loopWaypoints[0][0];
  let wz = c.centerZ + loopWaypoints[0][1];
  let wy: number = c.upperTerraceY;
  for (let k = 1; k < loopWaypoints.length; k++) {
    const tx = c.centerX + loopWaypoints[k][0];
    const tz = c.centerZ + loopWaypoints[k][1];
    const segSteps = Math.max(1, Math.ceil(Math.hypot(tx - wx, tz - wz) / 0.25));
    for (let s = 0; s < segSteps; s++) {
      const nx = wx + (tx - wx) / (segSteps - s);
      const nz = wz + (tz - wz) / (segSteps - s);
      const next = clampToWalkable(wx, wz, nx, nz, wy);
      assert.ok(
        Math.hypot(next.x - wx, next.z - wz) > 0.08,
        `Upper 360-degree walk blocked near waypoint ${k} (${(nx - c.centerX).toFixed(2)}, ${(nz - c.centerZ).toFixed(2)})`,
      );
      wx = next.x;
      wz = next.z;
      wy = getSurfaceHeightAt(wx, wz, wy);
      assert.ok(Math.abs(wy - c.upperTerraceY) < 0.02);
    }
  }

  // Physical obstacle collisions: swung-open South Gate doors, Lions, Kalashes, Lanterns, Black-Stone Benches, Deepstambhas, Planters, and 108 Lingams
  assert.equal(isWalkablePosition(c.centerX + 3.10, c.centerZ + 58.0, 0.28), false, 'Swung-open South Gate leaf must block pass-through');
  assert.equal(isWalkablePosition(c.centerX - 3.10, c.centerZ + 58.0, 0.28), false, 'Swung-open West Gate leaf must block pass-through');
  assert.equal(isWalkablePosition(c.centerX + 4.46, c.centerZ + 61.48, 0.05), false, 'Gate Guardian Lion plinth must block pass-through');
  assert.equal(isWalkablePosition(c.centerX + 3.50, c.centerZ + 61.06, 0.05), false, 'Gate Kalash plinth must block pass-through');
  assert.equal(isWalkablePosition(c.centerX + 4.72, c.centerZ + 65.38, 0.0), false, 'Gate Chaitya lantern plinth must block pass-through');
  assert.equal(isWalkablePosition(c.centerX - 26, c.centerZ + 16, 0.28), false, 'Black-basalt & granite bench must block pass-through');
  assert.equal(isWalkablePosition(c.centerX - 9.2, c.centerZ + 26.0, 0.28), false, 'Deepstambha black-stone plinth must block pass-through');
  assert.equal(isWalkablePosition(c.centerX - 14.5, c.centerZ + 32.0, 0.28), false, 'Botanical planter must block pass-through');
  assert.equal(isWalkablePosition(c.centerX - 5.6, c.centerZ - 2.8, 0.28), false, 'Copper Kalash cluster must block pass-through');

  // Every single one of the 108 upper-terrace Lingams blocks walking directly through it
  for (const l of getPumdikot108LingamPlacements()) {
    assert.equal(
      isWalkablePosition(l.worldX, l.worldZ, c.upperTerraceY),
      false,
      `Upper terrace Lingam #${l.index} at (${l.localX.toFixed(2)}, ${l.localZ.toFixed(2)}) must block pass-through`,
    );
  }
});

test('Pumdikot contextual world actions trigger correctly across Shivakunda, Portico, Garbhagriha, and Upper Terrace', () => {
  const shivaPondSpot = {
    x: PUMDIKOT_INTERACTIVE_SPOTS.shivakundaCenter.x,
    z: PUMDIKOT_INTERACTIVE_SPOTS.shivakundaCenter.z + 6.9,
  };
  const pondAct = computeContextualWorldAction(shivaPondSpot.x, shivaPondSpot.z, null, [], [], [], [], [], {}, 0.28);
  assert.equal(pondAct?.kind, 'sprinkle-pumdikot-water');

  const porticoSpot = PUMDIKOT_INTERACTIVE_SPOTS.porticoEntrance;
  const porticoAct = computeContextualWorldAction(porticoSpot.x, porticoSpot.z, null, [], [], [], [], [], {}, 0.35);
  assert.equal(porticoAct?.kind, 'enter-pumdikot-sanctum');

  const innerSpot = {
    x: PUMDIKOT_INTERACTIVE_SPOTS.innerLingamCenter.x,
    z: PUMDIKOT_INTERACTIVE_SPOTS.innerLingamCenter.z + 3.2,
  };
  const innerAct = computeContextualWorldAction(innerSpot.x, innerSpot.z, null, [], [], [], [], [], {}, 0.48);
  assert.equal(innerAct?.kind, 'offer-pumdikot-bel-diya');

  const upperAct = computeContextualWorldAction(
    PUMDIKOT_INTERACTIVE_SPOTS.upperTerracePlaque.x,
    PUMDIKOT_INTERACTIVE_SPOTS.upperTerracePlaque.z,
    null,
    [],
    [],
    [],
    [],
    [],
    {},
    6.25,
  );
  assert.equal(upperAct?.kind, 'inspect-pumdikot-shiva');
});

test('createPumdikotComplex constructs monumental 96m x 120m complex with Layer-2 hit targets, bell, and 108-ft Shiva', () => {
  const tex = new THREE.Texture();
  const mockTextures = new Proxy(
    { plazaStoneMap: tex, stoneNormal: tex, roofTileMap: tex },
    { get: (target, prop) => (prop in target ? (target as Record<string | symbol, unknown>)[prop] : tex) },
  ) as unknown as import('./proceduralTextures').ProceduralTextureSet;

  const result = createPumdikotComplex(mockTextures);
  assert.ok(result.group);
  assert.equal(result.group.name, 'PumdikotMahadevComplex');
  const bells = result.group.userData.templeBells as THREE.Group[] | undefined;
  assert.ok(bells && bells.length >= 1, 'Expected hanging bronze temple bell');
  assert.ok(result.group.userData.shivakundaHitTarget);
  assert.ok(result.group.userData.nandiBellHitTarget);
  assert.ok(result.group.userData.porticoHitTarget);
  assert.ok(result.group.userData.innerLingamHitTarget);
  assert.ok(result.group.userData.domeShivaHitTarget);
  assert.equal(typeof result.group.userData.triggerInnerOffering, 'function');

  const box = new THREE.Box3().setFromObject(result.group);
  const size = new THREE.Vector3();
  box.getSize(size);
  assert.ok(size.x >= 95 && size.x <= 99, `Expected ~96m width, got ${size.x.toFixed(2)}m`);
  assert.ok(size.z >= 119 && size.z <= 127, `Expected ~120m precinct + south gate ramp (~125.8m), got ${size.z.toFixed(2)}m`);
  assert.ok(size.y >= 32, `Expected monumental >=32m total height including 108-ft Shiva Trishul, got ${size.y.toFixed(2)}m`);

  // Verify every hanging temple bell has both outward exterior normals and inward interior cavity normals
  for (const bellGroup of bells) {
    let bellBodyMesh: THREE.Mesh | null = null;
    bellGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && (obj as THREE.Mesh).geometry instanceof THREE.LatheGeometry) {
        bellBodyMesh = obj as THREE.Mesh;
      }
    });
    assert.ok(bellBodyMesh, 'Bell group must contain LatheGeometry body');
    const pos = (bellBodyMesh as THREE.Mesh).geometry.attributes.position;
    const norm = (bellBodyMesh as THREE.Mesh).geometry.attributes.normal;
    let outwardCount = 0;
    let inwardCount = 0;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getZ(i));
      if (r < 0.05) continue;
      const radialDot = pos.getX(i) * norm.getX(i) + pos.getZ(i) * norm.getZ(i);
      if (radialDot > 0.01) outwardCount++;
      if (radialDot < -0.01) inwardCount++;
    }
    assert.ok(outwardCount > 10, `Bell must have outward exterior normals (got ${outwardCount})`);
    assert.ok(inwardCount > 10, `Bell must have inward interior cavity normals (got ${inwardCount})`);
  }

  // Verify copied Pashupatinath Trishul + ultra-detailed Maha-Ghanta Bell Pavilion & non-overlapping walkway clearance
  const copiedTrishul = result.group.getObjectByName('PashupatiColossalTrishul');
  assert.ok(copiedTrishul, 'Expected copied PashupatiColossalTrishul inside Pumdikot complex');
  const bellPavilion = result.group.getObjectByName('PumdikotDetailedBellPavilion');
  assert.ok(bellPavilion, 'Expected PumdikotDetailedBellPavilion inside Pumdikot complex');
  const mahaGhanta = bells[0];
  assert.equal(mahaGhanta.name, 'PumdikotMahaGhantaBell');
  assert.ok(mahaGhanta.userData.bellSwingPivot, 'Maha-Ghanta must expose bellSwingPivot');
  assert.ok(mahaGhanta.userData.bellClapperPivot, 'Maha-Ghanta must expose bellClapperPivot');
  assert.ok(
    result.animatedNodes.some((n) => n.name === 'PumdikotTrishulBannerWindDriver'),
    'Expected wind animation driver for copied Trishul banners',
  );
  // Walkway gap between Trishul plinth and Bell Pavilion remains walkable
  const midX = PUMDIKOT_COMPLEX.centerX + (PUMDIKOT_COMPLEX.trishulLocalX + PUMDIKOT_COMPLEX.bellLocalX) * 0.5;
  const midZ = PUMDIKOT_COMPLEX.centerZ + (PUMDIKOT_COMPLEX.trishulLocalZ + PUMDIKOT_COMPLEX.bellLocalZ) * 0.5;
  assert.equal(isWalkablePosition(midX, midZ, 0.28), true, 'Walkway between Trishul and Bell Pavilion must stay open');
  assert.equal(
    isWalkablePosition(
      PUMDIKOT_COMPLEX.centerX + PUMDIKOT_COMPLEX.bellLocalX,
      PUMDIKOT_COMPLEX.centerZ + PUMDIKOT_COMPLEX.bellLocalZ,
      0.28,
    ),
    false,
    'Bell Pavilion plinth must block walking through pillars',
  );

  const fence = result.group.getObjectByName('PumdikotDetailedPerimeterFence');
  assert.ok(fence, 'Expected PumdikotDetailedPerimeterFence');
  const fenceInsts: THREE.InstancedMesh[] = [];
  fence.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      fenceInsts.push(obj as THREE.InstancedMesh);
    }
  });
  assert.ok(fenceInsts.length >= 25, `Expected ornate multi-part Pumdikot fence InstancedMeshes, got ${fenceInsts.length}`);
  for (const inst of fenceInsts) {
    assert.ok(inst.boundingSphere && inst.boundingSphere.radius > 10, 'Every Pumdikot fence InstancedMesh must have computed boundingSphere');
  }

  const pillarInst = fenceInsts.find((inst) => inst.count >= 80 && inst.count <= 130);
  assert.ok(pillarInst, 'Expected main Pumdikot perimeter pillar InstancedMesh');
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  for (let i = 0; i < pillarInst.count; i++) {
    pillarInst.getMatrixAt(i, mat4);
    pos.setFromMatrixPosition(mat4);
    if (Math.abs(pos.z - PUMDIKOT_COMPLEX.halfZ) < 0.2) {
      assert.ok(Math.abs(pos.x) >= 5.0, `South fence pillar at x=${pos.x.toFixed(2)} clips South gatehouse piers`);
    }
  }
});

test('Pumdikot dome drum, rotunda walls, and portico block camera see-through and player clipping', async () => {
  const { StaticPhysicsWorld } = await import('./physicsBvh');
  const tex = new THREE.DataTexture(new Uint8Array([200, 180, 160, 255]), 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  const mockTextures = new Proxy(
    { plazaStoneMap: tex, stoneNormal: tex, roofTileMap: tex },
    { get: (target, prop) => (prop in target ? (target as Record<string | symbol, unknown>)[prop] : tex) },
  ) as unknown as import('./proceduralTextures').ProceduralTextureSet;

  const built = createPumdikotComplex(mockTextures, true);
  const c = PUMDIKOT_COMPLEX;
  built.group.position.set(c.centerX, 0, c.centerZ);
  const scene = new THREE.Scene();
  scene.add(built.group);
  scene.updateMatrixWorld(true);

  const liveOccluders: THREE.Object3D[] = [];
  const seen = new Set<THREE.Object3D>();
  for (const entry of built.cameraOccluders ?? []) {
    entry.traverse((ch) => {
      if (seen.has(ch)) return;
      if ((ch as THREE.Mesh).isMesh && ch.visible && !ch.userData?.nonCollidable) {
        seen.add(ch);
        liveOccluders.push(ch);
      }
    });
  }
  assert.ok(liveOccluders.length >= 4, `Expected >=4 live collidable cameraOccluders, got ${liveOccluders.length}`);

  const rc = new THREE.Raycaster();
  rc.layers.set(0);
  rc.near = 0.12;
  const cx = c.centerX;
  const cz = c.centerZ + c.rotundaCenterLocalZ;

  for (let deg = 0; deg < 360; deg += 45) {
    const rad = (deg * Math.PI) / 180;
    const lookAt = new THREE.Vector3(cx + Math.sin(rad) * 11.0, c.upperTerraceY + 1.5, cz + Math.cos(rad) * 11.0);
    const camDir = new THREE.Vector3(-Math.sin(rad), 0, -Math.cos(rad));
    rc.far = 5.0;
    rc.set(lookAt, camDir);
    const hits = rc.intersectObjects(liveOccluders, true);
    assert.ok(
      hits.length > 0 && hits[0].distance < 1.2,
      `Upper terrace ray into dome drum at deg=${deg} must hit live occluder`,
    );
  }

  for (const deg of [45, 135, 225, 315]) {
    const rad = (deg * Math.PI) / 180;
    const lookAt = new THREE.Vector3(cx + Math.sin(rad) * 9.5, c.garbhagrihaY + 1.5, cz + Math.cos(rad) * 9.5);
    const camDir = new THREE.Vector3(Math.sin(rad), 0, Math.cos(rad));
    rc.far = 5.0;
    rc.set(lookAt, camDir);
    const hits = rc.intersectObjects(liveOccluders, true);
    assert.ok(
      hits.length > 0 && hits[0].distance < 2.2,
      `Garbhagriha outward ray at deg=${deg} must hit rotunda wall occluder`,
    );
  }

  const pBvh = new StaticPhysicsWorld();
  pBvh.buildFromScene(scene, new Set(), { excludeSnapCategories: true });

  for (let deg = 0; deg < 360; deg += 45) {
    const rad = (deg * Math.PI) / 180;
    let bx = cx + Math.sin(rad) * 11.8;
    let bz = cz + Math.cos(rad) * 11.8;
    for (let s = 0; s < 25; s++) {
      const cl = clampToWalkable(bx, bz, bx - Math.sin(rad) * 0.2, bz - Math.cos(rad) * 0.2, c.upperTerraceY);
      const rs = pBvh.resolveHorizontalCollision(bx, bz, cl.x, cl.z, c.upperTerraceY, 1.75, 0.4, 0.26);
      bx = rs.x;
      bz = rs.z;
    }
    const finalR = Math.hypot(bx - cx, bz - cz);
    assert.ok(finalR >= c.domeRadius + 0.85, `Player clipped into dome drum at deg=${deg}: r=${finalR.toFixed(3)}`);
  }
});

test('Interactive terracotta Gagri pots have closed inner cavities with outward exterior and inward interior normals', async () => {
  const { createInteractiveProps } = await import('./proceduralModels');
  const tex = new THREE.Texture();
  const mockTextures = new Proxy(
    { crateFaceMap: tex, crateNormal: tex, brickNormal: tex },
    { get: (target, prop) => (prop in target ? (target as Record<string | symbol, unknown>)[prop] : tex) },
  ) as unknown as import('./proceduralTextures').ProceduralTextureSet;

  const props = createInteractiveProps(mockTextures);
  const pots = props.filter((p) => p.kind === 'pot');
  assert.ok(pots.length >= 4);

  let potMesh: THREE.Mesh | null = null;
  pots[0].mesh.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && (obj as THREE.Mesh).geometry instanceof THREE.LatheGeometry) {
      potMesh = obj as THREE.Mesh;
    }
  });
  assert.ok(potMesh, 'Pot prop must contain LatheGeometry mesh');
  const pos = (potMesh as THREE.Mesh).geometry.attributes.position;
  const norm = (potMesh as THREE.Mesh).geometry.attributes.normal;
  let outwardCount = 0;
  let inwardCount = 0;
  let hasClosedInnerBase = false;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i));
    if (r < 0.01 && pos.getY(i) > -0.28 && pos.getY(i) < -0.20) {
      hasClosedInnerBase = true;
    }
    if (r < 0.05) continue;
    const radialDot = pos.getX(i) * norm.getX(i) + pos.getZ(i) * norm.getZ(i);
    if (radialDot > 0.01) outwardCount++;
    if (radialDot < -0.01) inwardCount++;
  }
  assert.equal(hasClosedInnerBase, true, 'Terracotta pot must close at an inner base so bottom is not transparent');
  assert.ok(outwardCount > 10, `Pot must have outward exterior normals (got ${outwardCount})`);
  assert.ok(inwardCount > 10, `Pot must have inward interior cavity normals (got ${inwardCount})`);
});

test('Pumdikot Shiva left hand and Trishul retain distinct non-overlapping collision boxes and zero shaft clipping', async () => {
  const { reconcileHandAndTrishulCollisionBounds, sanitizeSceneGeometry } = await import('./physicsBvh');
  const tex = new THREE.DataTexture(new Uint8Array([200, 180, 160, 255]), 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  const mockTextures = new Proxy(
    { plazaStoneMap: tex, stoneNormal: tex, roofTileMap: tex },
    { get: (target, prop) => (prop in target ? (target as Record<string | symbol, unknown>)[prop] : tex) },
  ) as unknown as import('./proceduralTextures').ProceduralTextureSet;

  const built = createPumdikotComplex(mockTextures, true);
  built.group.position.set(PUMDIKOT_COMPLEX.centerX, 0, PUMDIKOT_COMPLEX.centerZ);
  const scene = new THREE.Scene();
  scene.add(built.group);
  scene.updateMatrixWorld(true);

  const shiva = built.group.getObjectByName('PumdikotShivaColossus');
  assert.ok(shiva, 'Expected PumdikotShivaColossus group');
  const leftHand = shiva.getObjectByName('ShivaLeftHand');
  const leftPalm = shiva.getObjectByName('ShivaLeftPalm') as THREE.Mesh | undefined;
  const leftThumb = shiva.getObjectByName('ShivaLeftThumb') as THREE.Mesh | undefined;
  const staff = shiva.getObjectByName('ShivaTrishulStaff') as THREE.Mesh | undefined;
  assert.ok(leftHand && leftPalm && leftThumb && staff, 'Hand and Trishul nodes must stay unmerged and named');

  const report = sanitizeSceneGeometry(scene, { excludeSnapCategories: true });
  const bounds = reconcileHandAndTrishulCollisionBounds(scene, report);
  assert.ok(bounds.handBoxes.length >= 4, `Expected >=4 distinct hand collision boxes, got ${bounds.handBoxes.length}`);
  assert.ok(bounds.trishulBoxes.length >= 4, `Expected >=4 distinct Trishul collision boxes, got ${bounds.trishulBoxes.length}`);
  assert.equal(bounds.overlaps, 0, 'Hand collision boxes must never overlap any Trishul bounding volume');

  for (const hb of bounds.handBoxes) {
    for (const tb of bounds.trishulBoxes) {
      assert.equal(
        hb.box.intersectsBox(tb.box),
        false,
        `${hb.name} collision box must not overlap ${tb.name}`,
      );
    }
  }

  const handBarriers = report.sanitizedBarrierBoxes.filter((b) => b.collisionRole === 'shiva-hand');
  const trishulBarriers = report.sanitizedBarrierBoxes.filter((b) => b.collisionRole === 'shiva-trishul');
  assert.ok(handBarriers.length >= 4 && trishulBarriers.length >= 4);
  for (const hb of handBarriers) {
    const hBox = new THREE.Box3(
      new THREE.Vector3(hb.minX, hb.minY, hb.minZ),
      new THREE.Vector3(hb.maxX, hb.maxY, hb.maxZ),
    );
    for (const tb of trishulBarriers) {
      const tBox = new THREE.Box3(
        new THREE.Vector3(tb.minX, tb.minY, tb.minZ),
        new THREE.Vector3(tb.maxX, tb.maxY, tb.maxZ),
      );
      assert.equal(hBox.intersectsBox(tBox), false, `Barrier ${hb.name} must not intersect ${tb.name}`);
    }
  }

  const staffWorld = new THREE.Vector3();
  staff.getWorldPosition(staffWorld);
  const v = new THREE.Vector3();
  for (const partName of ['ShivaLeftPalm', 'ShivaLeftThumb', 'ShivaLeftFinger_0', 'ShivaLeftFinger_1', 'ShivaLeftFinger_2', 'ShivaLeftFinger_3']) {
    const mesh = shiva.getObjectByName(partName) as THREE.Mesh;
    assert.ok(mesh, `Missing mesh ${partName}`);
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    let minShaftDist = Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      const d = Math.hypot(v.x - staffWorld.x, v.z - staffWorld.z);
      if (d < minShaftDist) minShaftDist = d;
    }
    assert.ok(
      minShaftDist >= 0.133,
      `${partName} clipped Trishul shaft: min radial distance ${minShaftDist.toFixed(4)}m < 0.133m`,
    );
  }

  // Verify reconcileHandAndTrishulCollisionBounds actively separates an intentionally overlapping collider
  const synthScene = new THREE.Scene();
  const synthStaff = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.0, 0.3), new THREE.MeshBasicMaterial());
  synthStaff.name = 'ShivaTrishulStaff';
  synthStaff.position.set(2, 2, 2);
  const synthHand = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), new THREE.MeshBasicMaterial());
  synthHand.name = 'ShivaLeftHand';
  synthHand.position.set(2, 2, 1.9);
  synthScene.add(synthStaff, synthHand);
  const synthRep = sanitizeSceneGeometry(synthScene);
  const reconciled = reconcileHandAndTrishulCollisionBounds(synthScene, synthRep);
  assert.ok(reconciled.adjustedCount >= 1);
  assert.equal(reconciled.overlaps, 0);
});


