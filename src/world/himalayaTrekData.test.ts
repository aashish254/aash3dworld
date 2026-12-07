import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  EVEREST_MASSIF_ANCHORS,
  createEverestMassif,
  evalEverestLayerHeight,
  evalFramingLayerHeight,
  evalNuptseLayerHeight,
  ridgedMultifractalFbm,
} from './himalayaEverestMassif';
import { createMountainClouds } from './mountainAndTerrain';
import { computeTimeLightingState, isWalkablePosition } from './worldLogic';
import { ACHIEVEMENTS } from '../data/achievementsData';
import { LANDMARKS } from '../data/portfolioData';

function makeMockTextures() {
  const tex = new THREE.DataTexture(new Uint8Array([140, 150, 160, 255]), 1, 1);
  tex.needsUpdate = true;
  return {
    meadowMap: tex,
    meadowNormal: tex,
    meadowRough: tex,
    meadowAo: tex,
    pebbleMap: tex,
    pebbleNormal: tex,
    pebbleRough: tex,
    rockMap: tex,
    rockNormal: tex,
    rockRough: tex,
    rockAo: tex,
    woodMap: tex,
    woodNormal: tex,
    stoneMap: tex,
    stoneNormal: tex,
    stuccoMap: tex,
    stuccoNormal: tex,
    brickMap: tex,
    brickNormal: tex,
    goldMap: tex,
    roofTileMap: tex,
    waterRippleNormal: tex,
  };
}

test('Climbable trek route and checkpoints are completely removed; mountain is purely scenic', () => {
  assert.equal(LANDMARKS.some((l) => l.id === 'himalayan-trek'), false);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'himalayan-summit'), false);

  // Moved-back massif lies completely beyond the walkable valley boundary
  assert.ok(EVEREST_MASSIF_ANCHORS.rightFramingPeak.z < -700);
  assert.ok(EVEREST_MASSIF_ANCHORS.nuptseCrest.z < -900);
  assert.ok(EVEREST_MASSIF_ANCHORS.everestApex.z < -1150);
  assert.equal(isWalkablePosition(EVEREST_MASSIF_ANCHORS.everestApex.x, EVEREST_MASSIF_ANCHORS.everestApex.z), false);
  assert.equal(isWalkablePosition(0, -760), false);
});

test('3-layer Everest massif builds 3 distinct >=256x256 depth planes with self-shadow & crevice attributes', () => {
  const prevDoc = (globalThis as { document?: unknown }).document;
  // Provide minimal mock canvas for mountain clouds
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      width: 256,
      height: 128,
      getContext: () => ({
        clearRect() {},
        save() {},
        translate() {},
        scale() {},
        restore() {},
        beginPath() {},
        arc() {},
        fill() {},
        fillStyle: '',
        createRadialGradient: () => ({ addColorStop() {} }),
      }),
    }),
  };

  try {
    const massif = createEverestMassif(makeMockTextures() as never);
    assert.equal(massif.group.userData.nonCollidable, true);
    assert.equal(massif.group.userData.skipNavMesh, true);

    const layers = [massif.everestMesh, massif.nuptseMesh, massif.framingMesh];
    for (const layer of layers) {
      assert.equal(layer.userData.nonCollidable, true);
      assert.equal(layer.userData.skipNavMesh, true);
      const geo = layer.geometry;
      const idx = geo.getIndex()!;
      const triCount = idx.count / 3;
      // Minimum 256x256 grid = 256 * 256 * 2 = 131,072 triangles
      assert.ok(triCount >= 131_072, `${layer.name} must have >= 256x256 triangles, got ${triCount}`);
      assert.ok(geo.getAttribute('aSelfShadow'), `${layer.name} missing aSelfShadow attribute`);
      assert.ok(geo.getAttribute('aCrevice'), `${layer.name} missing aCrevice attribute`);
    }

    // Saddle mist & summit clouds build cleanly
    const clouds = createMountainClouds();
    assert.ok(clouds.group.children.length >= 25);
    clouds.update(1.5, 'clear');
    assert.ok(computeTimeLightingState(12, 'clear').cameraFar >= 2000);
  } finally {
    (globalThis as { document?: unknown }).document = prevDoc;
  }
});

test('Everest pyramid, fluted Nuptse wall, and dark framing peaks maintain correct depth & geological relief', () => {
  // Depth ordering: framing peaks closer to valley than Nuptse, Nuptse closer than Everest
  assert.ok(EVEREST_MASSIF_ANCHORS.rightFramingPeak.z > EVEREST_MASSIF_ANCHORS.nuptseCrest.z);
  assert.ok(EVEREST_MASSIF_ANCHORS.nuptseCrest.z > EVEREST_MASSIF_ANCHORS.everestApex.z);

  // Everest summit pyramid towers well above Nuptse wall
  const apexH = evalEverestLayerHeight(
    EVEREST_MASSIF_ANCHORS.everestApex.x,
    EVEREST_MASSIF_ANCHORS.everestApex.z,
  );
  const nuptseH = evalNuptseLayerHeight(
    EVEREST_MASSIF_ANCHORS.nuptseCrest.x,
    EVEREST_MASSIF_ANCHORS.nuptseCrest.z,
  );
  assert.ok(apexH > 400, `Expected towering Everest apex > 400m, got ${apexH}`);
  assert.ok(nuptseH > 190 && nuptseH < 290, `Expected Nuptse wall 190-290m, got ${nuptseH}`);
  assert.ok(apexH > nuptseH + 140, 'Everest pyramid should rise clearly above Nuptse wall');

  // Nuptse exhibits coherent structural buttresses across south wall WITHOUT stalagmite vertex spikes on crest
  const wallSamples: number[] = [];
  for (let x = -180; x <= 80; x += 7) {
    wallSamples.push(evalNuptseLayerHeight(x, -900));
  }
  const wallRange = Math.max(...wallSamples) - Math.min(...wallSamples);
  assert.ok(wallRange >= 15, `Expected structural Nuptse wall variation >= 15m, got ${wallRange}`);

  // Ridge crest continuity check: no spiky adjacent-vertex stalagmite jumps along Nuptse or Everest crests
  let prevCrest = evalNuptseLayerHeight(-260, -962);
  let maxCrestStep = 0;
  for (let x = -252; x <= 260; x += 8) {
    const h = evalNuptseLayerHeight(x, -962);
    maxCrestStep = Math.max(maxCrestStep, Math.abs(h - prevCrest));
    prevCrest = h;
  }
  assert.ok(maxCrestStep < 18, `Expected smooth non-spiky Nuptse crest (max step < 18m), got ${maxCrestStep}`);

  // Foreground framing peaks rise on left and right while leaving center viewing gap low
  const leftPeak = evalFramingLayerHeight(
    EVEREST_MASSIF_ANCHORS.leftFramingPeak.x,
    EVEREST_MASSIF_ANCHORS.leftFramingPeak.z,
  );
  const rightPeak = evalFramingLayerHeight(
    EVEREST_MASSIF_ANCHORS.rightFramingPeak.x,
    EVEREST_MASSIF_ANCHORS.rightFramingPeak.z,
  );
  const centerGap = evalFramingLayerHeight(0, -755);
  assert.ok(leftPeak > 115, `Left framing peak too low: ${leftPeak}`);
  assert.ok(rightPeak > 145, `Right framing peak too low: ${rightPeak}`);
  assert.ok(centerGap < 45, `Center framing gap must stay open (<45m), got ${centerGap}`);

  // Ridged Multifractal FBM stays bounded in [0, 1]
  for (let i = -5; i <= 5; i++) {
    const val = ridgedMultifractalFbm(i * 0.27, i * 0.19);
    assert.ok(val >= 0 && val <= 1, `Ridged multifractal out of range: ${val}`);
  }
});
