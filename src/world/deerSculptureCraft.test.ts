import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDetailedKneelingDeer } from './deerSculptureCraft';
import { buildMuseumToranaGate } from './lumbiniBridgeAndToranaCraft';

function assertFiniteMesh(mesh: THREE.Mesh, label: string) {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const uv = geo.getAttribute('uv');
  assert.ok(pos && pos.count >= 3, `${label} must have >=3 vertices`);
  assert.ok(norm && norm.count === pos.count, `${label} must have matching normals`);
  assert.ok(uv && uv.count === pos.count, `${label} must have matching uvs`);
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)), `${label} pos.x finite`);
    assert.ok(Number.isFinite(pos.getY(i)), `${label} pos.y finite`);
    assert.ok(Number.isFinite(pos.getZ(i)), `${label} pos.z finite`);
    assert.ok(Number.isFinite(norm.getX(i)), `${label} norm.x finite`);
    assert.ok(Number.isFinite(norm.getY(i)), `${label} norm.y finite`);
    assert.ok(Number.isFinite(norm.getZ(i)), `${label} norm.z finite`);
  }
}

test('createDetailedKneelingDeer constructs museum-grade multi-part anatomy facing inward', () => {
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9e8b70 });

  for (const side of [-1, 1] as const) {
    const deer = createDetailedKneelingDeer(side, stoneMat);
    deer.updateMatrixWorld(true);

    let meshCount = 0;
    let vertCount = 0;
    deer.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        meshCount++;
        vertCount += mesh.geometry.getAttribute('position').count;
        assertFiniteMesh(mesh, `Deer(side=${side})#${meshCount}`);
      }
    });

    assert.ok(meshCount >= 70, `Expected >=70 detailed parts on deer, got ${meshCount}`);
    assert.ok(vertCount >= 12000, `Expected >=12000 sculpted vertices per deer, got ${vertCount}`);

    const box = new THREE.Box3().setFromObject(deer);
    assert.ok(box.min.y < 0 && box.min.y > -0.05, `Plinth anchors into cornice cleanly (${box.min.y.toFixed(3)})`);
    assert.ok(box.max.y > 0.80, `Royal stag antlers should rise above 0.80m (${box.max.y.toFixed(3)})`);

    // Head/muzzle should extend further inward (-side * X) than rump
    if (side < 0) {
      assert.ok(box.max.x > 0.35, `Left deer muzzle should face +X toward center (${box.max.x.toFixed(3)})`);
    } else {
      assert.ok(box.min.x < -0.35, `Right deer muzzle should face -X toward center (${box.min.x.toFixed(3)})`);
    }
  }
});

test('buildMuseumToranaGate seats both sculpted deer atop cornice without clipping Dharmachakra', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9cdb8 });
  const gate = buildMuseumToranaGate(mat, mat, mat, mat);
  gate.updateMatrixWorld(true);

  const leftDeer = gate.getObjectByName('MrigadavaDeerLeft');
  const rightDeer = gate.getObjectByName('MrigadavaDeerRight');
  assert.ok(leftDeer && rightDeer, 'Torana gate must contain both MrigadavaDeerLeft and MrigadavaDeerRight');

  const leftBox = new THREE.Box3().setFromObject(leftDeer);
  const rightBox = new THREE.Box3().setFromObject(rightDeer);

  assert.ok(leftBox.max.x < -0.74, `Left deer must keep clean clearance from Dharmachakra (${leftBox.max.x.toFixed(3)})`);
  assert.ok(rightBox.min.x > 0.74, `Right deer must keep clean clearance from Dharmachakra (${rightBox.min.x.toFixed(3)})`);
  assert.ok(leftBox.min.y > 6.26 && leftBox.min.y < 6.32, `Deer plinth sits atop cornice (${leftBox.min.y.toFixed(3)})`);
});
